import type { CameraMotionConfig, CameraOperatorOptions, DirectorSceneScript } from "./types";
import { estimateVoiceDurationSec } from "./voicePacingUtils";
import type { WhisperWordTimestamp } from "./whisperWorker";
import { alignDialoguesToWhisperWords } from "./whisperAligner";

/**
 * LOCAL VOICEOVER UPLOAD, SILENCE SPLITTING & TIMELINE SYNC ENGINE
 * - Supports uploading 1 full audio file (auto-split by silence & dialogue) or per-scene audio
 * - Silence-aware AudioBuffer splitting + proportional JSON keyframe rescaling
 */

export const DEFAULT_TTS_VOICE = "Charon";

export const VOICE_LEAD_IN_SEC = 0.35;
export const VOICE_LEAD_OUT_SEC = 0.55;

export interface CachedVoiceEntry {
  buffer: AudioBuffer;
  durationSec: number;
  voiceName: string;
  cacheKey: string;
}

const voiceCache = new Map<string, CachedVoiceEntry>();
const customSceneVoiceCache = new Map<string, CachedVoiceEntry>();
let sharedDecodeCtx: AudioContext | null = null;

interface FullAudioSplitSession {
  fullBuffer: AudioBuffer;
  targetIndices: number[];
  splitSamples: number[];
  silencePointsSamples: number[];
  voiceName: string;
}

let activeSplitSession: FullAudioSplitSession | null = null;

export function hasActiveFullAudioSession(): boolean {
  return Boolean(activeSplitSession && activeSplitSession.targetIndices.length > 1);
}

function getDecodeContext(): AudioContext {
  if (!sharedDecodeCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedDecodeCtx = new AudioCtx();
  }
  return sharedDecodeCtx;
}

export function buildVoiceCacheKey(dialogue: string, voiceName = DEFAULT_TTS_VOICE): string {
  return `${voiceName}::${dialogue.trim()}`;
}

export function getCachedVoiceEntry(
  scene: Pick<DirectorSceneScript, "dialogue"> & { scene_id?: string },
  voiceName = DEFAULT_TTS_VOICE
): CachedVoiceEntry | null {
  if (scene.scene_id && customSceneVoiceCache.has(scene.scene_id)) {
    return customSceneVoiceCache.get(scene.scene_id) ?? null;
  }
  const text = scene.dialogue?.trim();
  if (!text) return null;
  return voiceCache.get(buildVoiceCacheKey(text, voiceName)) ?? null;
}

export function hasAllScenesVoiceCached(
  scenes: DirectorSceneScript[],
  voiceName = DEFAULT_TTS_VOICE
): boolean {
  return scenes.every((sc) => {
    if (sc.scene_id && customSceneVoiceCache.has(sc.scene_id)) return true;
    const text = sc.dialogue?.trim();
    if (!text) return true;
    return voiceCache.has(buildVoiceCacheKey(text, voiceName));
  });
}

export function clearCustomSceneVoice(scene: DirectorSceneScript, voiceName = DEFAULT_TTS_VOICE) {
  if (scene.scene_id) {
    customSceneVoiceCache.delete(scene.scene_id);
  }
  const text = scene.dialogue?.trim();
  if (text) {
    const key = buildVoiceCacheKey(text, voiceName);
    const entry = voiceCache.get(key);
    if (entry?.voiceName === "custom_upload") {
      voiceCache.delete(key);
    }
  }
}

export async function uploadCustomAudioForScene(
  scene: DirectorSceneScript,
  file: File,
  voiceName = DEFAULT_TTS_VOICE
): Promise<DirectorSceneScript> {
  const ctx = getDecodeContext();
  const raw = await file.arrayBuffer();
  const buffer = await ctx.decodeAudioData(raw.slice(0));

  const cacheKey = `custom::${scene.scene_id}`;
  const entry: CachedVoiceEntry = {
    buffer,
    durationSec: buffer.duration,
    voiceName: "custom_upload",
    cacheKey,
  };

  if (scene.scene_id) {
    customSceneVoiceCache.set(scene.scene_id, entry);
  }
  const text = scene.dialogue?.trim();
  if (text) {
    voiceCache.set(buildVoiceCacheKey(text, voiceName), entry);
  }

  return rescaleSceneToVoiceDuration(scene, buffer.duration);
}

export async function uploadCustomAudioBatch(
  scenes: DirectorSceneScript[],
  files: File[],
  voiceName = DEFAULT_TTS_VOICE
): Promise<{ scenes: DirectorSceneScript[]; matchedCount: number }> {
  const sorted = [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
  );

  const nextScenes = [...scenes];
  const assignedIdx = new Set<number>();
  let matchedCount = 0;

  // First pass: match by scene_id in filename (e.g., scene_01.mp3, scene_02.wav)
  const unmatchedFiles: File[] = [];
  for (const file of sorted) {
    const lowerName = file.name.toLowerCase();
    const byIdIdx = nextScenes.findIndex(
      (sc, idx) => !assignedIdx.has(idx) && sc.scene_id && lowerName.includes(sc.scene_id.toLowerCase())
    );
    if (byIdIdx >= 0) {
      assignedIdx.add(byIdIdx);
      nextScenes[byIdIdx] = await uploadCustomAudioForScene(nextScenes[byIdIdx], file, voiceName);
      matchedCount++;
    } else {
      unmatchedFiles.push(file);
    }
  }

  // Second pass: assign remaining files sequentially to unassigned scenes
  let cursor = 0;
  for (const file of unmatchedFiles) {
    while (cursor < nextScenes.length && assignedIdx.has(cursor)) {
      cursor++;
    }
    if (cursor >= nextScenes.length) break;
    assignedIdx.add(cursor);
    nextScenes[cursor] = await uploadCustomAudioForScene(nextScenes[cursor], file, voiceName);
    matchedCount++;
    cursor++;
  }

  return { scenes: nextScenes, matchedCount };
}

/**
 * Resamples any decoded AudioBuffer to 16kHz Mono Float32Array required by Whisper.
 */
async function resampleAudioBufferTo16kMono(buffer: AudioBuffer): Promise<Float32Array> {
  const targetSr = 16000;
  if (buffer.sampleRate === targetSr && buffer.numberOfChannels === 1) {
    return buffer.getChannelData(0);
  }
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  const targetLen = Math.max(1, Math.ceil(buffer.duration * targetSr));
  const offline = new OfflineCtx(1, targetLen, targetSr);
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

/**
 * Runs Whisper ASR inside a dedicated Web Worker so React UI stays responsive.
 */
function transcribeWithWhisperWorker(
  audio16k: Float32Array,
  onProgress?: (msg: string) => void
): Promise<WhisperWordTimestamp[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./whisperWorker.ts", import.meta.url), {
      type: "module",
    });

    worker.onmessage = (e: MessageEvent<any>) => {
      const data = e.data;
      if (!data) return;
      if (data.type === "progress") {
        onProgress?.(data.message);
      } else if (data.type === "result") {
        worker.terminate();
        resolve(data.words || []);
      } else if (data.type === "error") {
        worker.terminate();
        reject(new Error(data.error || "Whisper transcription failed"));
      }
    };

    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || "Whisper worker error"));
    };

    // Transfer copy of buffer so main thread remains clean
    const copy = new Float32Array(audio16k);
    worker.postMessage({ type: "transcribe", audio16k: copy, language: "vietnamese" }, [
      copy.buffer,
    ]);
  });
}

/**
 * Uploads ONE single full narration audio file for the entire film,
 * transcribes word timestamps via Whisper Web Worker + aligns to script dialogues
 * (with automatic DP silence fallback), caches every scene's voice, and rescales timelines.
 */
export async function uploadSingleFullAudioForAllScenes(
  scenes: DirectorSceneScript[],
  file: File,
  voiceName = DEFAULT_TTS_VOICE,
  options?: {
    useWhisper?: boolean;
    onProgress?: (msg: string) => void;
  }
): Promise<{ scenes: DirectorSceneScript[]; matchedCount: number; method: "whisper" | "silence_dp" }> {
  const ctx = getDecodeContext();
  const raw = await file.arrayBuffer();
  const fullBuffer = await ctx.decodeAudioData(raw.slice(0));

  const targetIndices: number[] = [];
  const dialogues: string[] = [];

  scenes.forEach((sc, idx) => {
    const text = sc.dialogue?.trim();
    if (text) {
      targetIndices.push(idx);
      dialogues.push(text);
    }
  });

  // Fallback if no scene has dialogue: split equally across all scenes
  const hasRealDialogue = targetIndices.length > 0;
  if (!hasRealDialogue) {
    scenes.forEach((sc, idx) => {
      targetIndices.push(idx);
      dialogues.push(`scene ${idx + 1} ${"x".repeat(Math.max(10, Math.round((sc.duration_sec || 5) * 8)))}`);
    });
  }

  const dpResult = splitBatchAudioBySilenceWithMeta(fullBuffer, dialogues);
  let splitSamples = dpResult.splitSamples;
  const silencePointsSamples = dpResult.silencePointsSamples;
  let method: "whisper" | "silence_dp" = "silence_dp";

  if (options?.useWhisper !== false && hasRealDialogue && dialogues.length > 1) {
    try {
      options?.onProgress?.("Đang chuẩn bị âm thanh 16kHz cho Whisper...");
      const audio16k = await resampleAudioBufferTo16kMono(fullBuffer);
      const words = await transcribeWithWhisperWorker(audio16k, options?.onProgress);

      if (words.length > 0) {
        options?.onProgress?.("Đang so khớp lời đọc với kịch bản JSON...");
        const sr = fullBuffer.sampleRate;
        const silencePointsSec = silencePointsSamples.map((s) => s / sr);
        const ranges = alignDialoguesToWhisperWords(
          dialogues,
          words,
          fullBuffer.duration,
          silencePointsSec
        );
        const alignedSamples = [0];
        for (let i = 0; i < ranges.length - 1; i++) {
          alignedSamples.push(Math.round(ranges[i].endSec * sr));
        }
        alignedSamples.push(fullBuffer.length);
        splitSamples = alignedSamples;
        method = "whisper";
      }
    } catch (err) {
      console.warn("Whisper alignment failed, falling back to DP silence split:", err);
      options?.onProgress?.("Whisper không khả dụng, chuyển sang cắt khoảng lặng DP...");
    }
  }

  activeSplitSession = {
    fullBuffer,
    targetIndices,
    splitSamples: [...splitSamples],
    silencePointsSamples,
    voiceName,
  };

  const nextScenes = [...scenes];
  let matchedCount = 0;

  for (let i = 0; i < targetIndices.length; i++) {
    const scIdx = targetIndices[i];
    const buf = sliceAndTrimAudioBuffer(fullBuffer, splitSamples[i], splitSamples[i + 1]);
    nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, voiceName);
    matchedCount++;
  }

  return { scenes: nextScenes, matchedCount, method };
}

function applyBufferToScene(
  scene: DirectorSceneScript,
  buf: AudioBuffer,
  voiceName: string
): DirectorSceneScript {
  const entry: CachedVoiceEntry = {
    buffer: buf,
    durationSec: buf.duration,
    voiceName: "custom_upload",
    cacheKey: `custom::${scene.scene_id}`,
  };
  if (scene.scene_id) {
    customSceneVoiceCache.set(scene.scene_id, entry);
  }
  const text = scene.dialogue?.trim();
  if (text) {
    voiceCache.set(buildVoiceCacheKey(text, voiceName), entry);
  }
  return rescaleSceneToVoiceDuration(scene, buf.duration);
}

/**
 * Shifts the start or end cut point of a scene in the active full-audio session
 * to the previous (-1) or next (+1) detected silence boundary, keeping adjacent scenes seamless.
 */
export function shiftSceneSplitBoundary(
  scenes: DirectorSceneScript[],
  sceneIndex: number,
  boundary: "start" | "end",
  direction: -1 | 1
): DirectorSceneScript[] | null {
  if (!activeSplitSession) return null;
  const { fullBuffer, targetIndices, splitSamples, silencePointsSamples, voiceName } =
    activeSplitSession;

  const targetPos = targetIndices.indexOf(sceneIndex);
  if (targetPos === -1) return null;

  const splitIdx = boundary === "start" ? targetPos : targetPos + 1;
  // Cannot move the very beginning (0) or very end (N) outside valid neighbor bounds
  if (splitIdx <= 0 || splitIdx >= splitSamples.length - 1) return null;

  const sr = fullBuffer.sampleRate;
  const minGap = Math.floor(sr * 0.25);
  const loBound = splitSamples[splitIdx - 1] + minGap;
  const hiBound = splitSamples[splitIdx + 1] - minGap;
  if (loBound >= hiBound) return null;

  const curSample = splitSamples[splitIdx];
  const minStep = Math.floor(sr * 0.12);
  let nextSample: number | null = null;

  if (direction < 0) {
    for (let i = silencePointsSamples.length - 1; i >= 0; i--) {
      const sp = silencePointsSamples[i];
      if (sp < curSample - minStep && sp >= loBound) {
        nextSample = sp;
        break;
      }
    }
    if (nextSample === null) {
      nextSample = Math.max(loBound, curSample - Math.floor(sr * 0.35));
    }
  } else {
    for (let i = 0; i < silencePointsSamples.length; i++) {
      const sp = silencePointsSamples[i];
      if (sp > curSample + minStep && sp <= hiBound) {
        nextSample = sp;
        break;
      }
    }
    if (nextSample === null) {
      nextSample = Math.min(hiBound, curSample + Math.floor(sr * 0.35));
    }
  }

  if (nextSample === curSample) return null;
  splitSamples[splitIdx] = nextSample;

  const nextScenes = [...scenes];
  // Re-slice the two scenes sharing this boundary (splitIdx - 1 and splitIdx)
  for (const segIdx of [splitIdx - 1, splitIdx]) {
    const scIdx = targetIndices[segIdx];
    if (scIdx >= 0 && scIdx < nextScenes.length) {
      const buf = sliceAndTrimAudioBuffer(
        fullBuffer,
        splitSamples[segIdx],
        splitSamples[segIdx + 1]
      );
      nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, voiceName);
    }
  }

  return nextScenes;
}

/**
 * Slices an AudioBuffer from startSample to endSample and trims leading/trailing silence.
 */
function sliceAndTrimAudioBuffer(
  source: AudioBuffer,
  startSample: number,
  endSample: number
): AudioBuffer {
  const ctx = getDecodeContext();
  const sr = source.sampleRate;
  const data = source.getChannelData(0);
  const safeStart = Math.max(0, Math.min(data.length - 1, startSample));
  const safeEnd = Math.max(safeStart + 1, Math.min(data.length, endSample));

  // Trim leading/trailing near-silence while keeping 60ms natural breath padding
  const padSamples = Math.floor(sr * 0.06);
  const trimThresh = 0.006;

  let firstActive = safeStart;
  while (firstActive < safeEnd - 1 && Math.abs(data[firstActive]) < trimThresh) {
    firstActive++;
  }
  let lastActive = safeEnd - 1;
  while (lastActive > firstActive && Math.abs(data[lastActive]) < trimThresh) {
    lastActive--;
  }

  const trimmedStart = Math.max(safeStart, firstActive - padSamples);
  const trimmedEnd = Math.min(safeEnd, lastActive + padSamples);
  const len = Math.max(Math.floor(sr * 0.25), trimmedEnd - trimmedStart);

  const out = ctx.createBuffer(1, len, sr);
  const outData = out.getChannelData(0);
  const copyLen = Math.min(len, data.length - trimmedStart);
  if (copyLen > 0) {
    outData.set(data.subarray(trimmedStart, trimmedStart + copyLen));
  }

  // Apply 15ms micro-fade at edges to prevent click artifacts
  const fadeSamples = Math.min(Math.floor(sr * 0.015), Math.floor(len / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const gain = i / fadeSamples;
    outData[i] *= gain;
    outData[len - 1 - i] *= gain;
  }

  return out;
}

/**
 * Computes an adaptive RMS silence threshold using low-energy noise floor (8th percentile)
 * and typical speech energy (70th percentile), robust against loud outlier peaks.
 */
function computeAdaptiveSilenceThreshold(rms: Float32Array): number {
  if (rms.length === 0) return 0.005;
  const sorted = Float32Array.from(rms).sort();
  const noiseFloor = sorted[Math.floor(sorted.length * 0.08)] || 0;
  const speechLevel = sorted[Math.floor(sorted.length * 0.70)] || 0.05;
  return Math.max(0.003, noiseFloor + Math.max(0, speechLevel - noiseFloor) * 0.08);
}

/**
 * Splits a single-pass AudioBuffer into N segments using Global Dynamic Programming
 * over detected silence gaps, returning both split sample offsets and all silence candidates.
 */
function splitBatchAudioBySilenceWithMeta(
  batchBuffer: AudioBuffer,
  dialogues: string[]
): { splitSamples: number[]; silencePointsSamples: number[] } {
  const sr = batchBuffer.sampleRate;
  const data = batchBuffer.getChannelData(0);
  if (dialogues.length <= 1) {
    return { splitSamples: [0, data.length], silencePointsSamples: [] };
  }

  const winSize = Math.max(1, Math.floor(sr * 0.02)); // 20ms windows
  const numWins = Math.floor(data.length / winSize);
  if (numWins < dialogues.length * 4) {
    const even: number[] = [0];
    for (let i = 1; i < dialogues.length; i++) {
      even.push(Math.floor((i / dialogues.length) * data.length));
    }
    even.push(data.length);
    return { splitSamples: even, silencePointsSamples: [] };
  }

  const rms = new Float32Array(numWins);
  for (let w = 0; w < numWins; w++) {
    let sumSq = 0;
    const base = w * winSize;
    for (let j = 0; j < winSize; j++) {
      const v = data[base + j];
      sumSq += v * v;
    }
    rms[w] = Math.sqrt(sumSq / winSize);
  }

  const silenceThresh = computeAdaptiveSilenceThreshold(rms);

  // Trim leading and trailing global silence before proportional DP alignment
  let activeStartWin = 0;
  while (activeStartWin < numWins - 1 && rms[activeStartWin] <= silenceThresh) {
    activeStartWin++;
  }
  let activeEndWin = numWins;
  while (activeEndWin > activeStartWin + 1 && rms[activeEndWin - 1] <= silenceThresh) {
    activeEndWin--;
  }
  const activeSpanWins = Math.max(1, activeEndWin - activeStartWin);

  // Collect all silence gaps inside the active speech span (>= 260ms)
  const minCandidateWins = Math.floor(0.26 / 0.02);
  // Cảnh kết thúc ở dấu phẩy thì người đọc chỉ ngắt rất ngắn, nên quãng nghỉ từ 80ms cũng được xét làm chỗ cắt
  const minBreathWins = 4;
  const candidates: Array<{ midWin: number; lenWins: number }> = [];
  let runStart = -1;
  for (let w = activeStartWin; w < activeEndWin; w++) {
    if (rms[w] <= silenceThresh) {
      if (runStart === -1) runStart = w;
    } else if (runStart !== -1) {
      const len = w - runStart;
      if (len >= minBreathWins && runStart > activeStartWin && w < activeEndWin) {
        candidates.push({ midWin: Math.floor((runStart + w) / 2), lenWins: len });
      }
      runStart = -1;
    }
  }
  const silencePointsSamples = candidates.filter((c) => c.lenWins >= minCandidateWins).map((c) => c.midWin * winSize);

  const N = dialogues.length;
  const estDurations = dialogues.map((d) =>
    Math.max(0.6, estimateVoiceDurationSec(d, "slow_horror", { minDuration: 0.6, includePunctuationPauses: true }))
  );
  const totalEstDur = estDurations.reduce((a, b) => a + b, 0);

  // Tiếng Việt mỗi chữ một âm tiết, nên thời gian có tiếng (không tính quãng nghỉ) đi sát với số chữ, dù người đọc nghỉ dài ngắn thế nào
  const voicedUpTo = new Float32Array(numWins + 1);
  for (let w = 0; w < numWins; w++) {
    voicedUpTo[w + 1] = voicedUpTo[w] + (w >= activeStartWin && w < activeEndWin && rms[w] > silenceThresh ? 1 : 0);
  }
  const syllables = dialogues.map((d) => Math.max(1, d.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length));
  const winsPerSyllable = voicedUpTo[numWins] / syllables.reduce((a, b) => a + b, 0);
  const endsSentence = dialogues.map((d) => /[.!?…]["”')\]]*\s*$/.test(d));
  const estRatios = estDurations.map((d) => d / totalEstDur);

  // Add synthetic proportional fallback anchors if silence candidates are too sparse
  if (candidates.length < N - 1) {
    let cum = 0;
    for (let k = 0; k < N - 1; k++) {
      cum += estRatios[k];
      const targetW = activeStartWin + Math.round(cum * activeSpanWins);
      // Pick lowest energy window near targetW
      const lo = Math.max(activeStartWin + 5, targetW - 20);
      const hi = Math.min(activeEndWin - 5, targetW + 20);
      let minE = Infinity;
      let bestW = targetW;
      for (let w = lo; w <= hi; w++) {
        if (rms[w] < minE) {
          minE = rms[w];
          bestW = w;
        }
      }
      if (!candidates.some((c) => Math.abs(c.midWin - bestW) < 8)) {
        candidates.push({ midWin: bestW, lenWins: 4 });
      }
    }
    candidates.sort((a, b) => a.midWin - b.midWin);
  }

  // Build DP node list: node 0 = activeStartWin, nodes 1..M = candidates, node M+1 = activeEndWin
  const nodes = [
    { win: activeStartWin, lenWins: 0 },
    ...candidates.map((c) => ({ win: c.midWin, lenWins: c.lenWins })),
    { win: activeEndWin, lenWins: 0 },
  ];
  const M = nodes.length; // >= N + 1

  // dp[k][j] = min global cost to assign first k segments ending at node j
  const INF = 1e12;
  const dp: number[][] = Array.from({ length: N + 1 }, () => new Array(M).fill(INF));
  const parent: number[][] = Array.from({ length: N + 1 }, () => new Array(M).fill(-1));
  dp[0][0] = 0;

  const minSegWins = Math.floor(0.3 / 0.02); // >= 300ms per scene

  for (let k = 1; k <= N; k++) {
    const expected = syllables[k - 1] * winsPerSyllable;
    // Câu ngắn lệch vài phần mười giây là thường, câu dài thì cho lệch theo tỉ lệ
    const tolerance = 0.12 * expected + 0.3 / 0.02;
    const jMin = k;
    const jMax = k === N ? M - 1 : M - 1 - (N - k);
    const jStart = k === N ? M - 1 : jMin;

    for (let j = jStart; j <= jMax; j++) {
      // Cắt ở cuối câu thì ưu tiên quãng nghỉ dài. Chỉ để phân xử khi hai chỗ hợp số chữ ngang nhau
      const pauseBonus = k < N && endsSentence[k - 1] ? Math.min(1.6, nodes[j].lenWins * 0.04) : 0;

      for (let p = j - 1; p >= k - 1; p--) {
        const voiced = voicedUpTo[nodes[j].win] - voicedUpTo[nodes[p].win];
        // Dài gấp ba số chữ thì chắc chắn sai, càng lùi càng dài thêm nên dừng luôn cho phim dài khỏi chậm
        if (voiced > expected * 3 + 100 && dp[k][j] < INF) break;
        if (dp[k - 1][p] >= INF) continue;
        const segWins = nodes[j].win - nodes[p].win;
        if (segWins < minSegWins) continue;

        const miss = (voiced - expected) / tolerance;
        const segCost = miss * miss - pauseBonus;
        const totalCost = dp[k - 1][p] + segCost;

        if (totalCost < dp[k][j]) {
          dp[k][j] = totalCost;
          parent[k][j] = p;
        }
      }
    }
  }

  // Backtrack optimal split points
  const splitWins = new Array(N + 1).fill(0);
  splitWins[N] = activeEndWin;
  let curNode = M - 1;
  for (let k = N; k >= 1; k--) {
    const prevNode = parent[k][curNode];
    if (prevNode === -1) {
      // Safe proportional fallback if DP had no valid path
      let cum = 0;
      for (let i = 0; i <= N; i++) {
        splitWins[i] = i === 0 ? 0 : i === N ? numWins : activeStartWin + Math.round(cum * activeSpanWins);
        if (i < N) cum += estRatios[i];
      }
      break;
    }
    splitWins[k - 1] = k - 1 === 0 ? 0 : nodes[prevNode].win;
    curNode = prevNode;
  }
  splitWins[N] = numWins;

  return {
    splitSamples: splitWins.map((w, i) => (i === N ? data.length : w * winSize)),
    silencePointsSamples,
  };
}

/**
 * Rescales a scene's duration_sec, actor motions, camera keyframes, and SFX timestamps
 * proportionally so the entire 2-beat choreography & camera motion fits the uploaded voice audio.
 */
export function rescaleSceneToVoiceDuration(
  scene: DirectorSceneScript,
  actualAudioSec: number
): DirectorSceneScript {
  const oldDuration = Math.max(0.5, Number(scene.duration_sec) || 6);
  const rawNewDuration = Math.max(2.0, actualAudioSec + VOICE_LEAD_IN_SEC + VOICE_LEAD_OUT_SEC);
  // Quantize to exact 30fps frame boundary to eliminate video/audio frame drift
  const newDuration = Math.round(rawNewDuration * 30) / 30;
  const ratio = newDuration / oldDuration;

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const rescaleTransition = (sec: number) => round2(Math.min(2.0, Math.max(0.2, sec * ratio)));

  /** Lấy nét và rung máy cũng phải dời theo, nếu không sẽ lệch khỏi câu đọc và tiếng động */
  const rescaleOperatorTimes = (shot: CameraOperatorOptions): CameraOperatorOptions => {
    const { focus, shakeAtSec, shakeDurationSec } = shot;
    const newShakeAt = shakeAtSec !== undefined ? round2(Math.min(newDuration - 0.1, shakeAtSec * ratio)) : undefined;
    return {
      ...(focus
        ? {
            focus: {
              ...focus,
              ...(focus.shiftAtSec !== undefined ? { shiftAtSec: round2(Math.min(newDuration, focus.shiftAtSec * ratio)) } : {}),
              ...(focus.shiftDurationSec !== undefined ? { shiftDurationSec: rescaleTransition(focus.shiftDurationSec) } : {}),
            },
          }
        : {}),
      ...(newShakeAt !== undefined ? { shakeAtSec: newShakeAt } : {}),
      // Một cú rung dài bao nhiêu là do tiếng động gây ra nó, nên giữ nguyên độ dài như SFX
      ...(shakeDurationSec !== undefined
        ? { shakeDurationSec: round2(Math.min(shakeDurationSec, Math.max(0.2, newDuration - (newShakeAt ?? 0)))) }
        : {}),
    };
  };
  const rescaleCameraMotion = (motion: CameraMotionConfig): CameraMotionConfig => ({
    ...motion,
    ...(motion.startTimeSec !== undefined ? { startTimeSec: round2(motion.startTimeSec * ratio) } : {}),
    ...(motion.endTimeSec !== undefined ? { endTimeSec: round2(Math.min(newDuration, motion.endTimeSec * ratio)) } : {}),
  });

  /** Động tác và sự kiện dời theo lời đọc. Một cú giật mình dài bao lâu là do cơ thể, nên chỉ kéo dãn động tác trên 2 giây */
  const rescaleBeats = <T extends { atSec: number; lastsSec?: number }>(beats: T[]): T[] =>
    beats.map((b) => ({
      ...b,
      atSec: round2(Math.min(newDuration - 0.1, b.atSec * ratio)),
      ...(b.lastsSec !== undefined ? { lastsSec: b.lastsSec > 2 ? round2(b.lastsSec * ratio) : b.lastsSec } : {}),
    }));

  const rescaledActors = (scene.actors || []).map((scriptedActor) => {
    const actor = scriptedActor.actions ? { ...scriptedActor, actions: rescaleBeats(scriptedActor.actions) } : scriptedActor;
    if (!actor.motion) return actor;
    const mStart = round2(Math.max(0, (actor.motion.startTimeSec ?? 0.2) * ratio));
    const rawEnd = round2((actor.motion.endTimeSec ?? Math.max(0.5, oldDuration - 1.5)) * ratio);
    // Đang đi cho tới hết cảnh (rượt đuổi, đi ra khỏi khung) thì cứ đi tiếp, không khựng lại giữa đường.
    const movesUntilCut = (actor.motion.endTimeSec ?? 0) >= oldDuration - 0.35;
    // Còn lại: đi tới nơi rồi mới diễn, nên chừa ít nhất 1.2s cho tư thế ở điểm đến
    const maxEnd = movesUntilCut ? newDuration : newDuration > 2.2 ? newDuration - 1.2 : newDuration - 0.3;
    const mEnd = round2(Math.max(mStart + 0.25, Math.min(maxEnd, rawEnd)));
    return {
      ...actor,
      motion: {
        ...actor.motion,
        startTimeSec: mStart,
        endTimeSec: mEnd,
      },
    };
  });

  const rescaledCamera = scene.camera
    ? {
        ...scene.camera,
        ...rescaleOperatorTimes(scene.camera),
        ...(scene.camera.motion ? { motion: rescaleCameraMotion(scene.camera.motion) } : {}),
        keyframes: scene.camera.keyframes?.map((kf) => ({
          ...kf,
          startTimeSec: round2(Math.min(newDuration - 0.2, Math.max(0, kf.startTimeSec * ratio))),
          ...(kf.transitionDurationSec !== undefined
            ? { transitionDurationSec: rescaleTransition(kf.transitionDurationSec) }
            : {}),
          ...rescaleOperatorTimes(kf),
          ...(kf.motion ? { motion: rescaleCameraMotion(kf.motion) } : {}),
        })),
      }
    : undefined;

  const rescaledAudio = scene.audio
    ? {
        ...scene.audio,
        sfx: scene.audio.sfx?.map((cue) => {
          const scaledAt = round2(Math.min(newDuration - 0.1, Math.max(0, cue.atTimeSec * ratio)));
          return {
            ...cue,
            atTimeSec: scaledAt,
            ...(cue.durationSec !== undefined
              ? { durationSec: round2(Math.min(cue.durationSec, Math.max(0.2, newDuration - scaledAt))) }
              : {}),
          };
        }),
      }
    : undefined;

  return {
    ...scene,
    duration_sec: newDuration,
    actors: rescaledActors,
    ...(scene.events ? { events: rescaleBeats(scene.events) } : {}),
    ...(rescaledCamera ? { camera: rescaledCamera } : {}),
    ...(rescaledAudio ? { audio: rescaledAudio } : {}),
  };
}
