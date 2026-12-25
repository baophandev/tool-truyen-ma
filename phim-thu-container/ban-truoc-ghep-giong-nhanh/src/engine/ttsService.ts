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

/** File giọng gốc và khúc của file đó dành cho một cảnh. Không có mốc thì dùng cả file */
interface VoiceSource {
  audio: string;
  startSec?: number;
  endSec?: number;
}

/** Phần giọng đọc được lưu cùng phim: file nào, cắt ở đâu. Âm thanh nằm riêng trong các file gốc */
export interface FilmVoice {
  scenes: Record<string, VoiceSource>;
  /** Lần cắt "1 Audio Chung" gần nhất, để còn dời được điểm cắt sau khi mở lại phim */
  session?: { audio: string; sceneIds: string[]; cutsSec: number[]; silencesSec: number[] };
}

// Giọng gắn theo mã cảnh và chỉ thuộc về phim đang mở. Trước đây còn gắn theo lời thoại,
// nên hai cảnh trùng câu, hoặc hai phim trùng câu, lấy nhầm giọng của nhau.
const sceneVoices = new Map<string, CachedVoiceEntry>();
const voiceSources = new Map<string, VoiceSource>();
const audioFiles = new Map<string, { blob: Blob; saved: boolean }>();
let sharedDecodeCtx: AudioContext | null = null;

interface FullAudioSplitSession {
  audio: string;
  fullBuffer: AudioBuffer;
  sceneIds: string[];
  splitSamples: number[];
  silencePointsSamples: number[];
}

let activeSplitSession: FullAudioSplitSession | null = null;
/** Tăng mỗi lần đổi phim, để giọng đang xử lý dở của phim trước không rơi vào phim sau */
let filmGeneration = 0;
const stillSameFilm = (generation: number) => {
  if (generation !== filmGeneration) throw new Error("Đã chuyển sang phim khác nên bỏ file giọng này");
};

export function hasActiveFullAudioSession(): boolean {
  return Boolean(activeSplitSession && activeSplitSession.sceneIds.length > 1);
}

/** Giọng của từng cảnh ngay lúc này. Gọi hàm trả về để đặt lại đúng như vậy, dùng khi hoàn tác việc nạp JSON */
export function rememberVoices(): () => void {
  const voices = new Map(sceneVoices), sources = new Map(voiceSources);
  return () => {
    sceneVoices.clear();
    voiceSources.clear();
    voices.forEach((v, id) => sceneVoices.set(id, v));
    sources.forEach((v, id) => voiceSources.set(id, v));
  };
}

/** Bỏ hết giọng đang giữ, trước khi mở phim khác */
export function clearAllVoices() {
  filmGeneration++;
  sceneVoices.clear();
  voiceSources.clear();
  audioFiles.clear();
  activeSplitSession = null;
}

function keepAudioFile(file: Blob & { name?: string }): string {
  const ext = /\.([a-z0-9]{1,5})$/i.exec(file.name ?? "")?.[1].toLowerCase();
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}${ext ? `.${ext}` : ""}`;
  audioFiles.set(name, { blob: file, saved: false });
  return name;
}

/** Tình trạng giọng để ghi vào phim, chỉ gồm các cảnh còn trong phim */
export function describeVoices(scenes: Pick<DirectorSceneScript, "scene_id">[]): FilmVoice {
  const out: FilmVoice = { scenes: {} };
  for (const { scene_id } of scenes) {
    const source = voiceSources.get(scene_id);
    if (source) out.scenes[scene_id] = source;
  }
  if (activeSplitSession) {
    const { audio, fullBuffer, sceneIds, splitSamples, silencePointsSamples } = activeSplitSession;
    const sec = (n: number) => n / fullBuffer.sampleRate;
    out.session = { audio, sceneIds, cutsSec: splitSamples.map(sec), silencesSec: silencePointsSamples.map(sec) };
  }
  return out;
}

/** Các file giọng phim đang dùng mà chưa ghi xuống đĩa */
export function unsavedAudio(voice: FilmVoice): Array<{ name: string; blob: Blob }> {
  const used = new Set([...Object.values(voice.scenes).map((s) => s.audio), ...(voice.session ? [voice.session.audio] : [])]);
  return [...used].flatMap((name) => {
    const f = audioFiles.get(name);
    return f && !f.saved ? [{ name, blob: f.blob }] : [];
  });
}
/** Phim chuyển sang thư mục mới thì mọi file giọng phải ghi lại ở đó */
export function markAllAudioUnsaved() {
  audioFiles.forEach((f) => { f.saved = false; });
}
export function markAudioSaved(name: string) {
  const f = audioFiles.get(name);
  if (f) f.saved = true;
}

/** Nạp lại giọng của một phim đã lưu. Trả về mã các cảnh có giọng mà không đọc lại được file */
export async function restoreVoices(voice: FilmVoice | undefined, load: (name: string) => Promise<Blob>): Promise<string[]> {
  clearAllVoices();
  if (!voice) return [];
  const buffers = new Map<string, AudioBuffer | null>();
  const open = async (name: string) => {
    if (!buffers.has(name)) {
      try {
        const blob = await load(name);
        buffers.set(name, await getDecodeContext().decodeAudioData(await blob.arrayBuffer()));
        audioFiles.set(name, { blob, saved: true });
      } catch (err) {
        console.warn(`Không đọc lại được giọng ${name}:`, err);
        buffers.set(name, null);
      }
    }
    return buffers.get(name) ?? null;
  };
  const generation = filmGeneration;
  await Promise.all([...new Set([...Object.values(voice.scenes).map((s) => s.audio), ...(voice.session ? [voice.session.audio] : [])])].map(open));
  stillSameFilm(generation);
  const lost: string[] = [];
  for (const [sceneId, source] of Object.entries(voice.scenes)) {
    const full = await open(source.audio);
    // Vẫn giữ nguồn, để lần lưu sau không xoá mất dấu của giọng trên đĩa
    voiceSources.set(sceneId, source);
    if (!full) { lost.push(sceneId); continue; }
    const sr = full.sampleRate;
    const buffer = source.startSec === undefined ? full : sliceAndTrimAudioBuffer(full, Math.round(source.startSec * sr), Math.round((source.endSec ?? full.duration) * sr));
    sceneVoices.set(sceneId, { buffer, durationSec: buffer.duration, voiceName: "custom_upload", cacheKey: `custom::${sceneId}` });
  }
  if (voice.session) {
    const full = await open(voice.session.audio);
    if (full) {
      const samples = (list: number[]) => list.map((t) => Math.min(full.length, Math.round(t * full.sampleRate)));
      activeSplitSession = {
        audio: voice.session.audio, fullBuffer: full, sceneIds: [...voice.session.sceneIds],
        splitSamples: samples(voice.session.cutsSec), silencePointsSamples: samples(voice.session.silencesSec),
      };
    }
  }
  return lost;
}

function moveVoice(fromId: string, toId: string, keepOriginal: boolean) {
  const entry = sceneVoices.get(fromId), source = voiceSources.get(fromId);
  if (entry) sceneVoices.set(toId, { ...entry, cacheKey: `custom::${toId}` });
  if (source) voiceSources.set(toId, source);
  if (keepOriginal || fromId === toId) return;
  sceneVoices.delete(fromId);
  voiceSources.delete(fromId);
  if (activeSplitSession) activeSplitSession.sceneIds = activeSplitSession.sceneIds.map((id) => (id === fromId ? toId : id));
}
/** Cảnh nhân bản dùng chung giọng với cảnh gốc */
export const copyVoice = (fromId: string, toId: string) => moveVoice(fromId, toId, true);

/**
 * Cảnh vừa thay bằng JSON mới: lời kể giữ nguyên thì giữ giọng và kéo mốc giờ theo giọng,
 * lời kể đã đổi thì bỏ giọng cũ vì nó không còn khớp.
 */
export function carryVoices(before: DirectorSceneScript[], after: DirectorSceneScript[]): DirectorSceneScript[] {
  const words = (s: DirectorSceneScript) => (s.dialogue ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const untouched = new Set(before);
  const afterIds = new Set(after.map((s) => s.scene_id));
  const old = new Map(before.map((s) => [s.scene_id, s]));
  const taken = new Set<string>();
  return after.map((s) => {
    if (untouched.has(s)) return s;
    const same = old.get(s.scene_id);
    if (same && words(same) !== words(s)) {
      sceneVoices.delete(s.scene_id);
      voiceSources.delete(s.scene_id);
    } else if (!same) {
      // Mã này từng thuộc về một cảnh đã xoá: giọng còn sót lại là của cảnh cũ
      sceneVoices.delete(s.scene_id);
      voiceSources.delete(s.scene_id);
      const twin = words(s) && before.find((b) => !afterIds.has(b.scene_id) && !taken.has(b.scene_id) && voiceSources.has(b.scene_id) && words(b) === words(s));
      if (twin) { taken.add(twin.scene_id); moveVoice(twin.scene_id, s.scene_id, false); }
    }
    const voice = sceneVoices.get(s.scene_id);
    return voice ? rescaleSceneToVoiceDuration(s, voice.durationSec) : s;
  });
}

function getDecodeContext(): AudioContext {
  if (!sharedDecodeCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedDecodeCtx = new AudioCtx();
  }
  return sharedDecodeCtx;
}

export function getCachedVoiceEntry(
  scene: { scene_id?: string },
  _voiceName = DEFAULT_TTS_VOICE
): CachedVoiceEntry | null {
  return (scene.scene_id && sceneVoices.get(scene.scene_id)) || null;
}

export function clearCustomSceneVoice(scene: DirectorSceneScript, _voiceName = DEFAULT_TTS_VOICE) {
  sceneVoices.delete(scene.scene_id);
  voiceSources.delete(scene.scene_id);
}

export async function uploadCustomAudioForScene(
  scene: DirectorSceneScript,
  file: File,
  _voiceName = DEFAULT_TTS_VOICE
): Promise<DirectorSceneScript> {
  const generation = filmGeneration;
  const ctx = getDecodeContext();
  const raw = await file.arrayBuffer();
  const buffer = await ctx.decodeAudioData(raw.slice(0));

  stillSameFilm(generation);
  return applyBufferToScene(scene, buffer, { audio: keepAudioFile(file) });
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
  _voiceName = DEFAULT_TTS_VOICE,
  options?: {
    useWhisper?: boolean;
    onProgress?: (msg: string) => void;
  }
): Promise<{ scenes: DirectorSceneScript[]; matchedCount: number; method: "whisper" | "silence_dp" }> {
  const generation = filmGeneration;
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

  stillSameFilm(generation);
  const audio = keepAudioFile(file);
  activeSplitSession = {
    audio,
    fullBuffer,
    sceneIds: targetIndices.map((idx) => scenes[idx].scene_id),
    splitSamples: [...splitSamples],
    silencePointsSamples,
  };

  const nextScenes = [...scenes];
  let matchedCount = 0;

  for (let i = 0; i < targetIndices.length; i++) {
    const scIdx = targetIndices[i];
    const buf = sliceAndTrimAudioBuffer(fullBuffer, splitSamples[i], splitSamples[i + 1]);
    nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, sourceOfCut(activeSplitSession, i));
    matchedCount++;
  }

  return { scenes: nextScenes, matchedCount, method };
}

const sourceOfCut = (session: FullAudioSplitSession, k: number): VoiceSource => ({
  audio: session.audio,
  startSec: session.splitSamples[k] / session.fullBuffer.sampleRate,
  endSec: session.splitSamples[k + 1] / session.fullBuffer.sampleRate,
});

function applyBufferToScene(
  scene: DirectorSceneScript,
  buf: AudioBuffer,
  source: VoiceSource
): DirectorSceneScript {
  sceneVoices.set(scene.scene_id, {
    buffer: buf,
    durationSec: buf.duration,
    voiceName: "custom_upload",
    cacheKey: `custom::${scene.scene_id}`,
  });
  voiceSources.set(scene.scene_id, source);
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
  const { fullBuffer, sceneIds, splitSamples, silencePointsSamples } = activeSplitSession;

  // Tìm theo mã cảnh, vì từ lúc cắt tới giờ có thể đã thêm, xoá hoặc đổi chỗ cảnh
  const targetPos = sceneIds.indexOf(scenes[sceneIndex]?.scene_id);
  if (targetPos === -1) return null;
  // Cảnh đã được thay bằng một file giọng riêng thì điểm cắt chung không còn tác dụng
  if (voiceSources.get(sceneIds[targetPos])?.audio !== activeSplitSession.audio) return null;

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
    const scIdx = nextScenes.findIndex((s) => s.scene_id === sceneIds[segIdx]);
    if (scIdx >= 0 && voiceSources.get(sceneIds[segIdx])?.audio === activeSplitSession.audio) {
      const buf = sliceAndTrimAudioBuffer(
        fullBuffer,
        splitSamples[segIdx],
        splitSamples[segIdx + 1]
      );
      nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, sourceOfCut(activeSplitSession, segIdx));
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
    const actor = {
      ...scriptedActor,
      ...(scriptedActor.actions ? { actions: rescaleBeats(scriptedActor.actions) } : {}),
      ...(scriptedActor.speaks ? { speaks: scriptedActor.speaks.map((l) => ({ atSec: round2(l.atSec * ratio), lastsSec: round2(l.lastsSec * ratio) })) } : {}),
    };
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
