import type { DirectorSceneScript, FootageConfig } from "./types";

/**
 * Video và ảnh của người dùng trong phim.
 * - Đoạn chèn: một cảnh mới chỉ có video hoặc ảnh, dùng tiếng của chính video.
 * - Thay hình: cảnh vẽ vẫn còn nguyên bên dưới, chỉ hình là lấy từ video hoặc ảnh.
 * File gốc nằm trong `kho-phim/<mã phim>/hinh/`, cảnh chỉ ghi tên file.
 */

type Heard = Pick<DirectorSceneScript, "footage">;
export const isInserted = (scene: Heard) => Boolean(scene.footage?.inserted);
/** Các cảnh kể chuyện, không tính đoạn chèn */
export const storyScenes = <T extends Heard>(scenes: T[]): T[] => (scenes.some(isInserted) ? scenes.filter((s) => !isInserted(s)) : scenes);

/** Cảnh dưới tai người xem. Chỉ dùng tiếng của video, hoặc tắt tiếng, thì không còn giọng đọc, nhạc, tiếng động và phụ đề */
export function heardScene<T extends Partial<DirectorSceneScript>>(scene: T): T {
  if (!scene.footage || scene.footage.sound === "scene") return scene;
  return { ...scene, scene_id: "", dialogue: "", actors: [], audio: { ambience: "none", music: "none" } };
}

/** Giây trong video ứng với giây `time` của cảnh. Video hết trước thì đứng ở hình cuối */
export const footageTime = (f: FootageConfig, time: number) => Math.max(0, Math.min((f.startSec ?? 0) + time, (f.lengthSec ?? Infinity) - 0.01));

/** Khớp khung hình 30 hình/giây, giống lúc xuất */
const onFrame = (sec: number) => Math.round(sec * 30) / 30;
export const MIN_CLIP_SEC = 0.5;
export const IMAGE_SEC = 5;
/** Đoạn chèn dài được tối đa bao lâu khi bắt đầu từ giây `startSec`. Ảnh thì muốn dài bao nhiêu cũng được */
export const longestClip = (f: FootageConfig, startSec = f.startSec ?? 0) => (f.kind === "image" ? 600 : Math.max(MIN_CLIP_SEC, onFrame((f.lengthSec ?? 0) - startSec)));

/** Cắt đoạn chèn: đổi chỗ bắt đầu, độ dài, luôn nằm trong video */
export function trimClip(scene: DirectorSceneScript, startSec: number, seconds: number): DirectorSceneScript {
  const footage = scene.footage!;
  const start = footage.kind === "image" ? 0 : Math.max(0, Math.min(startSec, (footage.lengthSec ?? 0) - MIN_CLIP_SEC));
  return { ...scene, footage: { ...footage, startSec: start }, duration_sec: Math.max(MIN_CLIP_SEC, Math.min(longestClip(footage, start), onFrame(seconds))) };
}

export function insertedScene(footage: FootageConfig): DirectorSceneScript {
  return {
    scene_id: `chen_${footage.file.replace(/\.[^.]*$/, "")}`,
    title: footage.name.replace(/\.[^.]*$/, ""),
    duration_sec: footage.kind === "image" ? IMAGE_SEC : longestClip(footage, 0),
    theme: "modern_indoor", lighting: { sky_preset: "foggy_night", fog_density: 0 }, environment_items: [], actors: [], details: [],
    audio: { ambience: "none", music: "none" },
    footage: { ...footage, inserted: true, sound: "own" },
  };
}

/* ---------- File gốc của phim đang mở ---------- */
let files = new Map<string, { blob: Blob; saved: boolean }>();
export const clearFootage = () => { files = new Map(); };
export const footageFile = (name: string): Blob | undefined => files.get(name)?.blob;
const usedFiles = (scenes: Heard[]) => [...new Set(scenes.flatMap((s) => (s.footage ? [s.footage.file] : [])))];
export const unsavedFootage = (scenes: Heard[]) => usedFiles(scenes).flatMap((name) => { const f = files.get(name); return f && !f.saved ? [{ name, blob: f.blob }] : []; });
export const markFootageSaved = (name: string) => { const f = files.get(name); if (f) f.saved = true; };
export const markAllFootageUnsaved = () => files.forEach((f) => { f.saved = false; });
/** Số thứ tự các cảnh cần file mà file không còn, bắt đầu từ 0 */
export const missingFootage = (scenes: Heard[]): number[] => scenes.flatMap((s, i) => (s.footage && !files.has(s.footage.file) ? [i] : []));

const TYPES: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/mp4", webm: "video/webm", mkv: "video/webm", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", bmp: "image/bmp", svg: "image/svg+xml" };
const extensionOf = (name: string) => /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toLowerCase() ?? "";

/** Nạp lại file của một phim đã lưu, thay cho file của phim trước. Trả về tên các file không đọc được */
export async function restoreFootage(scenes: Heard[], load: (name: string) => Promise<Blob>): Promise<string[]> {
  const next: typeof files = new Map();
  const lost: string[] = [];
  await Promise.all(usedFiles(scenes).map(async (name) => {
    try {
      const blob = await load(name);
      next.set(name, { blob: blob.slice(0, blob.size, TYPES[extensionOf(name)] ?? ""), saved: true });
    } catch (err) {
      console.warn(`Không đọc lại được ${name}:`, err);
      lost.push(name);
    }
  }));
  files = next;
  return lost;
}

/* ---------- Đọc hình ---------- */
const event = (el: EventTarget, name: string, ms: number, problem: string) =>
  new Promise<void>((resolve, reject) => {
    const end = (err?: Error) => { window.clearTimeout(timer); el.removeEventListener(name, ok); el.removeEventListener("error", bad); if (err) reject(err); else resolve(); };
    const ok = () => end();
    const bad = () => end(new Error(problem));
    const timer = window.setTimeout(bad, ms);
    el.addEventListener(name, ok);
    el.addEventListener("error", bad);
  });

const CANNOT_OPEN = "Trình duyệt không mở được file này. Hãy đổi sang video MP4 (H.264) hoặc ảnh JPG, PNG rồi thử lại.";

export interface OpenFootage { media: HTMLVideoElement | HTMLImageElement; width: number; height: number; close: () => void }
export async function openFootage(blob: Blob, kind: FootageConfig["kind"]): Promise<OpenFootage> {
  const url = URL.createObjectURL(blob);
  if (kind === "image") {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(CANNOT_OPEN);
    }
    return { media: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  }
  const video = document.createElement("video");
  const close = () => { video.pause(); video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); };
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await event(video, "loadeddata", 30_000, CANNOT_OPEN);
    // File chỉ có tiếng, hoặc hình nén kiểu trình duyệt không đọc được
    if (!video.videoWidth) throw new Error(CANNOT_OPEN);
  } catch (err) {
    close();
    throw err;
  }
  return { media: video, width: video.videoWidth, height: video.videoHeight, close };
}

async function seek(video: HTMLVideoElement, sec: number) {
  if (Math.abs(video.currentTime - sec) < 0.001) return;
  const done = event(video, "seeked", 20_000, "Không đọc được hình trong video đã chèn.");
  video.currentTime = sec;
  await done;
}

let backdrop: HTMLCanvasElement | null = null;
/** Đặt hình vào khung. "contain" giữ đủ hình, chỗ thừa là chính nó làm nhoè. "cover" phủ kín khung và cắt bớt mép */
export function drawFootage(ctx: CanvasRenderingContext2D, media: CanvasImageSource, width: number, height: number, W: number, H: number, fit: FootageConfig["fit"]) {
  const place = (to: CanvasRenderingContext2D, w: number, h: number, scale: number) => to.drawImage(media, (w - width * scale) / 2, (h - height * scale) / 2, width * scale, height * scale);
  const [inside, over] = [Math.min(W / width, H / height), Math.max(W / width, H / height)];
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  if (fit === "contain" && over / inside > 1.01) {
    // Nền nhoè nên vẽ ở cỡ nhỏ rồi phóng lên
    backdrop ??= document.createElement("canvas");
    const [w, h] = [Math.round(W / 8), Math.round(H / 8)];
    if (backdrop.width !== w || backdrop.height !== h) Object.assign(backdrop, { width: w, height: h });
    const small = backdrop.getContext("2d")!;
    small.filter = "blur(5px) brightness(0.45)";
    place(small, w, h, Math.max(w / width, h / height) * 1.15);
    ctx.drawImage(backdrop, 0, 0, W, H);
  }
  place(ctx, W, H, fit === "cover" ? over : inside);
}

/** Vẽ hình của các cảnh dùng video, ảnh. Chỉ mở một file mỗi lúc, vì phim xuất lần lượt từng cảnh. Nhớ gọi `close` */
export function footagePainter() {
  let open: { file: string; source: OpenFootage } | null = null;
  const close = () => { open?.source.close(); open = null; };
  return {
    async paint(ctx: CanvasRenderingContext2D, f: FootageConfig, time: number, W: number, H: number) {
      if (open?.file !== f.file) {
        close();
        const blob = footageFile(f.file);
        if (!blob) throw new Error(`Không tìm thấy file "${f.name}" trong thư mục của phim.`);
        open = { file: f.file, source: await openFootage(blob, f.kind) };
      }
      const { media, width, height } = open.source;
      // Nhắm vào giữa khung hình để làm tròn số không rơi về khung trước
      if (media instanceof HTMLVideoElement) await seek(media, footageTime(f, time + 1 / 120));
      drawFootage(ctx, media, width, height, W, H, f.fit);
    },
    close,
  };
}

/** Một hình của cảnh, để làm hình nhỏ, ảnh bìa và intro */
export async function footageStill(f: FootageConfig, time: number, W: number, H: number): Promise<HTMLCanvasElement> {
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const painter = footagePainter();
  try {
    await painter.paint(canvas.getContext("2d")!, f, time, W, H);
  } finally {
    painter.close();
  }
  return canvas;
}

/* ---------- Tiếng ---------- */
/** Tiếng trong video, hoặc null khi video không có tiếng */
export async function footageAudio(blob: Blob, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
  try {
    const sound = await ctx.decodeAudioData(await blob.arrayBuffer());
    return sound.length ? sound : null;
  } catch {
    return null;
  }
}

/** Nhận một file người dùng vừa chọn */
export async function importFootage(file: File): Promise<FootageConfig> {
  const ext = extensionOf(file.name);
  const type = file.type || TYPES[ext] || "";
  const kind = type.startsWith("image/") ? "image" : "video";
  const source = await openFootage(file, kind);
  let lengthSec: number | undefined;
  try {
    if (source.media instanceof HTMLVideoElement) {
      const video = source.media;
      // Video quay từ màn hình thường không ghi độ dài, phải tua tới cuối mới biết
      if (!Number.isFinite(video.duration)) await seek(video, 1e7);
      lengthSec = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    }
  } finally {
    source.close();
  }
  const hasSound = kind === "video" && (await footageAudio(file, new OfflineAudioContext(2, 1, 44100))) !== null;
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}${ext ? `.${ext}` : ""}`;
  files.set(name, { blob: file, saved: false });
  return { file: name, name: file.name, kind, fit: "contain", sound: "scene", ...(lengthSec ? { lengthSec, hasSound } : {}) };
}
