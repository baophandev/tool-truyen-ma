import type { WhisperWordTimestamp } from "./whisperWorker";

/**
 * Giữ một bộ nghe Whisper chạy nền để các lần sau khỏi nạp lại mô hình.
 * Để không quá 3 phút không dùng thì tắt, trả lại bộ nhớ cho máy.
 */
const IDLE_MS = 3 * 60 * 1000;

type Reply = { words: WhisperWordTimestamp[] };
interface Job {
  resolve: (r: Reply) => void;
  reject: (e: Error) => void;
  onProgress?: (msg: string) => void;
}

let worker: Worker | null = null;
let idleTimer = 0;
let nextId = 1;
const jobs = new Map<number, Job>();

function stopWorker(reason?: Error) {
  window.clearTimeout(idleTimer);
  worker?.terminate();
  worker = null;
  const waiting = [...jobs.values()];
  jobs.clear();
  if (reason) waiting.forEach((j) => j.reject(reason));
}

function restIfIdle() {
  window.clearTimeout(idleTimer);
  if (jobs.size === 0) idleTimer = window.setTimeout(() => stopWorker(), IDLE_MS);
}

function getWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL("./whisperWorker.ts", import.meta.url), { type: "module" });
  w.onmessage = (e: MessageEvent<any>) => {
    const job = jobs.get(e.data?.id);
    if (!job) return;
    if (e.data.type === "progress") {
      job.onProgress?.(e.data.message);
      return;
    }
    jobs.delete(e.data.id);
    if (e.data.type === "result") job.resolve({ words: e.data.words || [] });
    else job.reject(new Error(e.data.error || "Whisper transcription failed"));
    restIfIdle();
  };
  w.onerror = (err) => stopWorker(new Error(err.message || "Whisper worker error"));
  worker = w;
  return w;
}

function send(message: Record<string, unknown>, transfer: Transferable[], onProgress?: (msg: string) => void): Promise<Reply> {
  window.clearTimeout(idleTimer);
  return new Promise((resolve, reject) => {
    const id = nextId++;
    jobs.set(id, { resolve, reject, onProgress });
    getWorker().postMessage({ ...message, id }, transfer);
  });
}

/** Nạp sẵn mô hình trong lúc người dùng còn đang chọn file. Hỏng thì thôi, lúc nghe thật sẽ báo */
export function warmUpWhisper() {
  if (!worker) send({ type: "warmup" }, []).catch(() => {});
}

/** Nghe một đoạn âm thanh 16kHz, trả về từng chữ kèm mốc giờ tính từ đầu đoạn */
export async function transcribe16k(audio16k: Float32Array, onProgress?: (msg: string) => void): Promise<WhisperWordTimestamp[]> {
  const copy = new Float32Array(audio16k);
  return (await send({ type: "transcribe", audio16k: copy }, [copy.buffer], onProgress)).words;
}
