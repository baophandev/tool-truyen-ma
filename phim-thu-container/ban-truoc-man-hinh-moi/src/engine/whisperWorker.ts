import { pipeline, env } from "@huggingface/transformers";

// Ensure remote HuggingFace models can be fetched and cached in browser storage
env.allowLocalModels = false;
env.useBrowserCache = true;

export interface WhisperWordTimestamp {
  text: string;
  startSec: number;
  endSec: number;
}

interface WorkerRequest {
  type: "transcribe";
  audio16k: Float32Array;
  language?: string;
}

let cachedPipeline: any = null;
let cachedModelId = "";

async function getAsrPipeline(onProgress: (msg: string) => void) {
  const modelId = "Xenova/whisper-base";
  if (cachedPipeline && cachedModelId === modelId) {
    return cachedPipeline;
  }

  const hasWebGpu = typeof navigator !== "undefined" && "gpu" in navigator;
  const devices: Array<"webgpu" | "wasm"> = hasWebGpu ? ["webgpu", "wasm"] : ["wasm"];

  let lastErr: unknown = null;
  for (const device of devices) {
    try {
      onProgress(`Đang tải mô hình Whisper-Base (${device.toUpperCase()})...`);
      const asr = await (pipeline as any)("automatic-speech-recognition", modelId, {
        device,
        dtype: device === "webgpu" ? "fp32" : "q8",
        progress_callback: (info: any) => {
          if (info?.status === "progress" && typeof info.progress === "number") {
            onProgress(
              `Đang tải mô hình Whisper (${Math.round(info.progress)}%)...`
            );
          } else if (info?.status === "ready") {
            onProgress(`Đã sẵn sàng Whisper (${device.toUpperCase()})`);
          }
        },
      });
      cachedPipeline = asr;
      cachedModelId = modelId;
      return asr;
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error("Không thể khởi tạo Whisper trên trình duyệt.");
}

function expandChunksToWords(chunks: any[], totalAudioSec: number): WhisperWordTimestamp[] {
  const words: WhisperWordTimestamp[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    const rawText = String(ch?.text || "").trim();
    if (!rawText) continue;

    const ts = Array.isArray(ch?.timestamp) ? ch.timestamp : [0, null];
    const startSec = typeof ts[0] === "number" && !isNaN(ts[0]) ? Math.max(0, ts[0]) : 0;
    const nextStart =
      i + 1 < chunks.length && Array.isArray(chunks[i + 1]?.timestamp) && typeof chunks[i + 1].timestamp[0] === "number"
        ? chunks[i + 1].timestamp[0]
        : totalAudioSec;
    const endSec =
      typeof ts[1] === "number" && !isNaN(ts[1])
        ? Math.max(startSec + 0.05, ts[1])
        : Math.max(startSec + 0.1, nextStart);

    const tokens = rawText.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    if (tokens.length === 1) {
      words.push({ text: tokens[0], startSec, endSec });
      continue;
    }

    // Proportional word timing within chunk by character weight
    const charWeights = tokens.map((t) => Math.max(1, t.replace(/[^\p{L}\p{N}]/gu, "").length));
    const totalW = charWeights.reduce((a, b) => a + b, 0);
    const span = Math.max(0.05, endSec - startSec);
    let cursor = startSec;

    for (let k = 0; k < tokens.length; k++) {
      const dur = (charWeights[k] / totalW) * span;
      words.push({
        text: tokens[k],
        startSec: cursor,
        endSec: cursor + dur,
      });
      cursor += dur;
    }
  }

  return words;
}

/**
 * Splits long 16kHz audio into ~25s slices at lowest-energy points so Whisper runs fast,
 * never runs out of WASM/WebGPU memory, and reports live per-slice progress.
 */
function sliceAudioIntoFastWindows(audio16k: Float32Array): Array<{ startSec: number; slice: Float32Array }> {
  const sr = 16000;
  const targetSamples = sr * 25; // 25s per slice
  const searchRadius = sr * 3;  // look +/- 3s for quietest split point
  const slices: Array<{ startSec: number; slice: Float32Array }> = [];

  let cursor = 0;
  while (cursor < audio16k.length) {
    if (audio16k.length - cursor <= targetSamples + searchRadius) {
      slices.push({ startSec: cursor / sr, slice: audio16k.subarray(cursor) });
      break;
    }

    const center = cursor + targetSamples;
    const lo = Math.max(cursor + sr * 10, center - searchRadius);
    const hi = Math.min(audio16k.length - sr * 2, center + searchRadius);

    // Find quietest 50ms window
    const win = Math.floor(sr * 0.05);
    let minEnergy = Infinity;
    let bestSplit = center;
    for (let p = lo; p < hi - win; p += win) {
      let sum = 0;
      for (let j = 0; j < win; j++) {
        const v = audio16k[p + j];
        sum += v * v;
      }
      if (sum < minEnergy) {
        minEnergy = sum;
        bestSplit = p + Math.floor(win / 2);
      }
    }

    slices.push({ startSec: cursor / sr, slice: audio16k.subarray(cursor, bestSplit) });
    cursor = bestSplit;
  }

  return slices;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg || msg.type !== "transcribe") return;

  try {
    const asr = await getAsrPipeline((progressMsg) => {
      self.postMessage({ type: "progress", message: progressMsg });
    });

    const windows = sliceAudioIntoFastWindows(msg.audio16k);
    const allWords: WhisperWordTimestamp[] = [];
    const textParts: string[] = [];

    for (let idx = 0; idx < windows.length; idx++) {
      const w = windows[idx];
      const pct = Math.round(((idx + 1) / windows.length) * 100);
      self.postMessage({
        type: "progress",
        message: `Đang phân tích giọng nói: đoạn ${idx + 1}/${windows.length} (${pct}%)...`,
      });

      const result = await asr(w.slice, {
        language: msg.language || "vietnamese",
        task: "transcribe",
        return_timestamps: true,
      });

      const sliceDurSec = w.slice.length / 16000;
      const chunks = Array.isArray(result?.chunks)
        ? result.chunks
        : [{ text: result?.text || "", timestamp: [0, sliceDurSec] }];

      const words = expandChunksToWords(chunks, sliceDurSec);
      for (const wd of words) {
        allWords.push({
          text: wd.text,
          startSec: wd.startSec + w.startSec,
          endSec: wd.endSec + w.startSec,
        });
      }
      if (result?.text) {
        textParts.push(String(result.text).trim());
      }
    }

    self.postMessage({
      type: "result",
      words: allWords,
      rawText: textParts.join(" "),
    });
  } catch (err: any) {
    self.postMessage({
      type: "error",
      error: err?.message || String(err),
    });
  }
};
