import type { VideoExportFormat, VideoExportSegment } from "./exportUtils";

/**
 * TỪNG ĐOẠN HÌNH ĐÃ XUẤT
 * Phim trăm cảnh xuất mất hàng giờ. Mỗi cảnh là một đoạn hình riêng, xong đoạn nào giữ đoạn đó trong trình duyệt,
 * nên lỗi giữa chừng, lỡ đóng tab hay sửa một cảnh thì lần sau chỉ phải làm những đoạn còn thiếu.
 * Tiếng không nằm ở đây: cả phim trộn lại mỗi lần xuất, vì chỉ mất vài giây.
 */
export interface VideoPart {
  key: string;
  /** Các khung hình đã nén, xếp liền nhau */
  data: Blob;
  /** Mỗi khung bao nhiêu byte */
  sizes: number[];
  /** Khung nào tự đứng được, không cần khung trước */
  keys: boolean[];
  /** Thông số bộ nén, mọi đoạn trong một file phải giống nhau */
  description: Uint8Array;
  savedAt: number;
}

const DB = "phim-xuat-do", STORE = "doan", INDEX = "muc-luc";
/** Ngoài phim đang xuất, giữ thêm nhiều nhất chừng này để máy không đầy */
const KEEP_OTHERS = 1.5e9;
interface Listed { key: string; bytes: number; savedAt: number }

let opening: Promise<IDBDatabase> | null = null;
const open = () => (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: "key" }); req.result.createObjectStore(INDEX, { keyPath: "key" }); };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => { opening = null; reject(req.error); };
}));
const ask = <T>(req: IDBRequest<T>) => new Promise<T>((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
async function change(work: (parts: IDBObjectStore, index: IDBObjectStore) => void): Promise<void> {
  const tx = (await open()).transaction([STORE, INDEX], "readwrite");
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
    work(tx.objectStore(STORE), tx.objectStore(INDEX));
  });
}
const listParts = async (): Promise<Listed[]> => ask((await open()).transaction(INDEX).objectStore(INDEX).getAll());

export async function loadPart(key: string): Promise<VideoPart | null> {
  try {
    const part = (await ask((await open()).transaction(STORE).objectStore(STORE).get(key))) as VideoPart | undefined;
    return part && part.data.size === part.sizes.reduce((a, b) => a + b, 0) ? part : null;
  } catch { return null; }
}
/** Cất một đoạn. false là không cất được, thường vì ổ đĩa gần đầy */
export async function savePart(part: VideoPart): Promise<boolean> {
  try {
    await change((parts, index) => { parts.put(part); index.put({ key: part.key, bytes: part.data.size, savedAt: part.savedAt } satisfies Listed); });
    return true;
  } catch (err) {
    console.warn("Không cất được đoạn hình đã xuất:", err);
    return false;
  }
}
/** Bỏ bớt đoạn cũ. `using` là các đoạn của phim đang xuất, luôn giữ */
export async function tidyParts(using: ReadonlySet<string>): Promise<void> {
  try {
    let kept = 0;
    const old = (await listParts()).filter((p) => !using.has(p.key)).sort((a, b) => b.savedAt - a.savedAt).filter((p) => (kept += p.bytes) > KEEP_OTHERS);
    if (old.length) await change((parts, index) => old.forEach(({ key }) => { parts.delete(key); index.delete(key); }));
  } catch { /* không dọn được thì thôi, lần sau dọn tiếp */ }
}
export const clearParts = () => change((parts, index) => { parts.clear(); index.clear(); });
/** Đang giữ bao nhiêu byte */
export const partsSize = async (): Promise<number> => { try { return (await listParts()).reduce((n, p) => n + p.bytes, 0); } catch { return 0; } };
export async function whichSaved(keys: (string | null)[]): Promise<number> {
  try { const have = new Set((await listParts()).map((p) => p.key)); return keys.filter((k) => k && have.has(k)).length; } catch { return 0; }
}

/** Công cụ vừa cập nhật thì hình vẽ có thể đã khác, nên đoạn cũ không dùng lại được. null là không biết bản nào: đừng dùng lại gì */
async function toolVersion(): Promise<string | null> {
  try {
    const res = await fetch("/api/ban-cong-cu", { cache: "no-store" });
    const { version } = res.ok ? await res.json() : { version: null };
    return typeof version === "string" ? version : null;
  } catch { return null; }
}

/** Mã của từng đoạn: hai đoạn cùng mã thì hình giống hệt nhau. null là đoạn không cất được */
export async function partKeys(segments: Pick<VideoExportSegment, "scene" | "durationSec" | "draw" | "sameAs">[], format: VideoExportFormat, showVignette: boolean): Promise<(string | null)[]> {
  const version = globalThis.crypto?.subtle ? await toolVersion() : null;
  if (!version) return segments.map(() => null);
  return Promise.all(segments.map(async ({ scene, durationSec, draw, sameAs }) => {
    // Intro tự vẽ hình, phải tự nói nó giống cái gì
    if (draw && !sameAs && !scene.footage) return null;
    // Tiếng và dấu sửa tay không hiện lên hình
    const { audio: _a, by_hand: _b, ...picture } = scene as Record<string, unknown>;
    const text = JSON.stringify([version, format, showVignette, Math.round(durationSec * 30), sameAs ?? picture]);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
    return Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
  }));
}
