import type { DirectorSceneScript } from "./types";
import { getStoredApiKey } from "./geminiDirector";
import { countWords } from "./voicePacingUtils";

/**
 * GEMINI TTS AUTOMATIC VOICEOVER & TIMELINE SYNC ENGINE
 * - Male Vietnamese horror narration voice (default: Charon)
 * - Single-Pass Batching (up to 15 scenes/request) for 100% consistent voice
 * - Audio Anchor conditioning across batches when scripts exceed 15 scenes
 * - Silence-aware AudioBuffer splitting + proportional JSON keyframe rescaling
 */

export const DEFAULT_TTS_VOICE = "Charon";
export const TTS_MODELS = [
  "gemini-2.5-flash-preview-tts",
  "gemini-2.5-pro-preview-tts",
];

export const MALE_VIETNAMESE_VOICES = [
  { id: "Charon", label: "Charon (Nam trầm, kể chuyện ma chậm rãi)" },
  { id: "Fenrir", label: "Fenrir (Nam mạnh mẽ, kịch tính)" },
  { id: "Orus", label: "Orus (Nam ấm, tự sự truyền cảm)" },
  { id: "Puck", label: "Puck (Nam trung, rõ chữ)" },
  { id: "Alnilam", label: "Alnilam (Nam sâu, huyền bí)" },
] as const;

export const VOICE_LEAD_IN_SEC = 0.35;
export const VOICE_LEAD_OUT_SEC = 0.55;

export interface CachedVoiceEntry {
  buffer: AudioBuffer;
  durationSec: number;
  voiceName: string;
  cacheKey: string;
}

const voiceCache = new Map<string, CachedVoiceEntry>();
let sharedDecodeCtx: AudioContext | null = null;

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
  scene: Pick<DirectorSceneScript, "dialogue">,
  voiceName = DEFAULT_TTS_VOICE
): CachedVoiceEntry | null {
  const text = scene.dialogue?.trim();
  if (!text) return null;
  return voiceCache.get(buildVoiceCacheKey(text, voiceName)) ?? null;
}

export function hasAllScenesVoiceCached(
  scenes: DirectorSceneScript[],
  voiceName = DEFAULT_TTS_VOICE
): boolean {
  return scenes.every((sc) => {
    const text = sc.dialogue?.trim();
    if (!text) return true;
    return voiceCache.has(buildVoiceCacheKey(text, voiceName));
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Decodes Gemini TTS inlineData (raw 16-bit PCM L16@24kHz or encoded WAV/MP3) into an AudioBuffer.
 */
async function decodeGeminiAudio(base64Data: string, mimeType: string): Promise<AudioBuffer> {
  const bytes = base64ToUint8Array(base64Data);
  const ctx = getDecodeContext();
  const lowerMime = (mimeType || "").toLowerCase();

  // Raw PCM L16 (default from Gemini TTS: audio/L16;codec=pcm;rate=24000)
  if (lowerMime.includes("l16") || lowerMime.includes("pcm")) {
    const rateMatch = lowerMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const sampleCount = Math.floor(bytes.byteLength / 2);
    const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
    const audioBuffer = ctx.createBuffer(1, sampleCount, sampleRate);
    const channel = audioBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = view.getInt16(i * 2, true) / 32768;
    }
    return audioBuffer;
  }

  // Encoded container (wav, mp3, ogg)
  const copy = bytes.slice().buffer;
  return await ctx.decodeAudioData(copy);
}

/**
 * Encodes an AudioBuffer tail (e.g. last 4s) into base64 WAV for multi-batch voice anchoring.
 */
function encodeTailAsWavBase64(buffer: AudioBuffer, tailSeconds = 4.0): string {
  const sampleRate = buffer.sampleRate;
  const src = buffer.getChannelData(0);
  const tailSamples = Math.min(src.length, Math.floor(tailSeconds * sampleRate));
  const startOffset = src.length - tailSamples;

  const wavBytes = new Uint8Array(44 + tailSamples * 2);
  const view = new DataView(wavBytes.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) wavBytes[offset + i] = s.charCodeAt(i);
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + tailSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, tailSamples * 2, true);

  for (let i = 0; i < tailSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, src[startOffset + i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return uint8ArrayToBase64(wavBytes);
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
 * Splits a single-pass batch AudioBuffer into N segments using silence gaps
 * guided by expected word-count proportions.
 */
function splitBatchAudioBySilence(
  batchBuffer: AudioBuffer,
  dialogues: string[]
): AudioBuffer[] {
  if (dialogues.length <= 1) {
    return [sliceAndTrimAudioBuffer(batchBuffer, 0, batchBuffer.length)];
  }

  const sr = batchBuffer.sampleRate;
  const data = batchBuffer.getChannelData(0);
  const winSize = Math.max(1, Math.floor(sr * 0.02)); // 20ms windows
  const numWins = Math.floor(data.length / winSize);

  const rms = new Float32Array(numWins);
  let peakRms = 0;
  for (let w = 0; w < numWins; w++) {
    let sumSq = 0;
    const base = w * winSize;
    for (let j = 0; j < winSize; j++) {
      const v = data[base + j];
      sumSq += v * v;
    }
    const val = Math.sqrt(sumSq / winSize);
    rms[w] = val;
    if (val > peakRms) peakRms = val;
  }

  // Detect contiguous silent regions (>= 380ms)
  const silenceThresh = Math.max(0.004, peakRms * 0.045);
  const minSilentWins = Math.max(8, Math.floor(0.38 / 0.02));
  const silentRegions: Array<{ midWin: number; lenWins: number }> = [];

  let runStart = -1;
  for (let w = 0; w < numWins; w++) {
    if (rms[w] <= silenceThresh) {
      if (runStart === -1) runStart = w;
    } else if (runStart !== -1) {
      const len = w - runStart;
      if (len >= minSilentWins) {
        silentRegions.push({ midWin: Math.floor((runStart + w) / 2), lenWins: len });
      }
      runStart = -1;
    }
  }

  // Expected proportional split points from word counts
  const wordCounts = dialogues.map((d) => Math.max(1, countWords(d)));
  const totalWords = wordCounts.reduce((a, b) => a + b, 0);

  const splitSamples: number[] = [0];
  let cumWords = 0;
  let lastSplitWin = Math.floor(0.25 / 0.02);

  for (let i = 0; i < dialogues.length - 1; i++) {
    cumWords += wordCounts[i];
    const expectedWin = Math.round((cumWords / totalWords) * numWins);
    const remainingSplits = dialogues.length - 1 - i;
    const maxAllowedWin = numWins - remainingSplits * Math.floor(0.4 / 0.02);
    const searchRadiusWins = Math.max(25, Math.floor(numWins * 0.16));

    // Find best silence region near expectedWin
    let bestWin = -1;
    let bestScore = Infinity;

    for (const region of silentRegions) {
      if (region.midWin <= lastSplitWin + 12 || region.midWin >= maxAllowedWin) continue;
      const dist = Math.abs(region.midWin - expectedWin);
      if (dist <= searchRadiusWins) {
        // Prefer closer to expected position and longer silence
        const score = dist - region.lenWins * 0.5;
        if (score < bestScore) {
          bestScore = score;
          bestWin = region.midWin;
        }
      }
    }

    // Fallback: lowest energy window near expectedWin
    if (bestWin === -1) {
      const lo = Math.max(lastSplitWin + 12, expectedWin - searchRadiusWins);
      const hi = Math.min(maxAllowedWin, expectedWin + searchRadiusWins);
      let minEnergy = Infinity;
      bestWin = Math.max(lo, Math.min(hi, expectedWin));
      for (let w = lo; w <= hi; w++) {
        if (rms[w] < minEnergy) {
          minEnergy = rms[w];
          bestWin = w;
        }
      }
    }

    lastSplitWin = bestWin;
    splitSamples.push(bestWin * winSize);
  }
  splitSamples.push(data.length);

  const segments: AudioBuffer[] = [];
  for (let i = 0; i < dialogues.length; i++) {
    segments.push(sliceAndTrimAudioBuffer(batchBuffer, splitSamples[i], splitSamples[i + 1]));
  }
  return segments;
}

/**
 * Calls Gemini TTS REST API for a single or batched text payload.
 */
async function callGeminiTtsApi(
  promptText: string,
  voiceName: string,
  anchorAudioWavBase64?: string
): Promise<AudioBuffer> {
  const apiKey = getStoredApiKey();
  if (!apiKey) {
    throw new Error("Thiếu Gemini API Key. Vui lòng kiểm tra file .env hoặc cài đặt API Key.");
  }

  const parts: Array<Record<string, unknown>> = [];
  if (anchorAudioWavBase64) {
    parts.push({
      text: "Đây là đoạn giọng đọc mẫu của cùng người kể chuyện từ phần trước. Hãy giữ nguyên hoàn toàn âm sắc, cao độ, tốc độ và chất giọng nam này để đọc tiếp phần dưới đây:",
    });
    parts.push({
      inlineData: {
        mimeType: "audio/wav",
        data: anchorAudioWavBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  };

  let lastError: Error | null = null;
  for (const model of TTS_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastError = new Error(`Gemini TTS (${model}) HTTP ${res.status}: ${errText.slice(0, 220)}`);
        continue;
      }

      const json = await res.json();
      const candidateParts = json?.candidates?.[0]?.content?.parts || [];
      const audioPart = candidateParts.find((p: any) => p?.inlineData?.data);
      if (!audioPart) {
        lastError = new Error(`Gemini TTS (${model}) không trả về dữ liệu audio.`);
        continue;
      }

      return await decodeGeminiAudio(
        audioPart.inlineData.data,
        audioPart.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000"
      );
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError || new Error("Không thể kết nối Gemini TTS API.");
}

/**
 * Rescales a scene's duration_sec, actor motions, camera keyframes, and SFX timestamps
 * proportionally so the entire 2-beat choreography & camera motion fits the real TTS audio.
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

  const rescaledActors = (scene.actors || []).map((actor) => {
    if (!actor.motion) return actor;
    const mStart = round2(Math.max(0, (actor.motion.startTimeSec ?? 0.2) * ratio));
    const rawEnd = round2((actor.motion.endTimeSec ?? Math.max(0.5, oldDuration - 1.5)) * ratio);
    // Preserve at least 1.2s at the end for the 2-beat destination pose when possible
    const maxEnd = newDuration > 2.2 ? newDuration - 1.2 : newDuration - 0.3;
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
        keyframes: scene.camera.keyframes?.map((kf) => ({
          ...kf,
          startTimeSec: round2(Math.min(newDuration - 0.2, Math.max(0, kf.startTimeSec * ratio))),
          ...(kf.transitionDurationSec !== undefined
            ? {
                transitionDurationSec: round2(
                  Math.min(2.0, Math.max(0.2, kf.transitionDurationSec * ratio))
                ),
              }
            : {}),
          ...(kf.motion
            ? {
                motion: {
                  ...kf.motion,
                  ...(kf.motion.startTimeSec !== undefined
                    ? { startTimeSec: round2(kf.motion.startTimeSec * ratio) }
                    : {}),
                  ...(kf.motion.endTimeSec !== undefined
                    ? { endTimeSec: round2(Math.min(newDuration, kf.motion.endTimeSec * ratio)) }
                    : {}),
                },
              }
            : {}),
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
    ...(rescaledCamera ? { camera: rescaledCamera } : {}),
    ...(rescaledAudio ? { audio: rescaledAudio } : {}),
  };
}

/**
 * Automatically generates consistent male Vietnamese Gemini TTS voiceovers
 * for all scenes needing audio (using Single-Pass Batching + Silence Splitting),
 * caches the AudioBuffers, and returns rescaled scenes with exact frame-locked durations.
 */
export async function autoDubAndSyncScenes(
  scenes: DirectorSceneScript[],
  options: {
    voiceName?: string;
    onProgress?: (message: string) => void;
  } = {}
): Promise<DirectorSceneScript[]> {
  const voiceName = options.voiceName || DEFAULT_TTS_VOICE;
  const scenesToDub = scenes.filter((sc) => {
    const text = sc.dialogue?.trim();
    return Boolean(text) && !voiceCache.has(buildVoiceCacheKey(text!, voiceName));
  });

  if (scenesToDub.length > 0) {
    const MAX_SCENES_PER_BATCH = 15;
    const MAX_CHARS_PER_BATCH = 3200;

    // Partition uncached scenes into sweet-spot batches
    const batches: DirectorSceneScript[][] = [];
    let currentBatch: DirectorSceneScript[] = [];
    let currentChars = 0;

    for (const sc of scenesToDub) {
      const textLen = sc.dialogue!.trim().length;
      if (
        currentBatch.length >= MAX_SCENES_PER_BATCH ||
        (currentBatch.length > 0 && currentChars + textLen > MAX_CHARS_PER_BATCH)
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentChars = 0;
      }
      currentBatch.push(sc);
      currentChars += textLen;
    }
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    let anchorAudioBase64: string | undefined;

    for (let bIdx = 0; bIdx < batches.length; bIdx++) {
      const batch = batches[bIdx];
      options.onProgress?.(
        batches.length > 1
          ? `Đang tự động lồng tiếng giọng nam (Đợt ${bIdx + 1}/${batches.length}, ${batch.length} cảnh)...`
          : `Đang tự động lồng tiếng giọng nam (${batch.length} cảnh)...`
      );

      const dialogues = batch.map((s) => s.dialogue!.trim());
      const joinedScript = dialogues
        .map((line) => `${line}`)
        .join("\n\n[pause 1.5s]\n\n");

      const prompt = [
        "Hãy đọc đoạn kể chuyện kinh dị tiếng Việt sau bằng giọng nam trầm, ấm, truyền cảm, rõ chữ, nhịp kể tự nhiên rùng rợn.",
        "Giữ nguyên 100% âm sắc và cao độ đồng nhất từ đầu đến cuối.",
        "Mỗi khi gặp ký hiệu [pause 1.5s], hãy ngừng nghỉ rõ ràng khoảng 1.5 giây rồi mới đọc câu tiếp theo (không đọc to chữ pause).",
        "",
        joinedScript,
      ].join("\n");

      const batchBuffer = await callGeminiTtsApi(prompt, voiceName, anchorAudioBase64);
      const slicedBuffers = splitBatchAudioBySilence(batchBuffer, dialogues);

      for (let i = 0; i < batch.length; i++) {
        const text = dialogues[i];
        const buf = slicedBuffers[i];
        const key = buildVoiceCacheKey(text, voiceName);
        voiceCache.set(key, {
          buffer: buf,
          durationSec: buf.duration,
          voiceName,
          cacheKey: key,
        });
      }

      // Save tail of this batch as audio anchor for the next batch
      anchorAudioBase64 = encodeTailAsWavBase64(batchBuffer, 4.0);
    }
  }

  // Rescale all scenes that have cached voice audio
  return scenes.map((sc) => {
    const cached = getCachedVoiceEntry(sc, voiceName);
    if (!cached) return sc;
    return rescaleSceneToVoiceDuration(sc, cached.durationSec);
  });
}
