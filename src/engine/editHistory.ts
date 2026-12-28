import type { DirectorSceneScript, NamedCharacterPreset, NamedEnvironmentPreset } from "./types";
import type { IntroSpec } from "./intro/spec";
import type { ThumbnailSpec } from "./thumbnail/spec";

export interface Step {
  scenes: DirectorSceneScript[];
  thumbnails: ThumbnailSpec[];
  intros: IntroSpec[];
  placeholder: boolean;
  /** Việc đã làm ngay sau bản này, viết để người dùng đọc */
  label: string;
  /** Đặt lại giọng đọc như lúc đó. Chỉ có khi việc đó đụng tới giọng */
  voices?: () => void;
  /** Rắc-co lúc đó. Chỉ có khi việc đó đổi cả nhân vật trong rắc-co */
  raccord?: { characters: NamedCharacterPreset[]; environments: NamedEnvironmentPreset[] };
}
export interface History { past: Step[]; future: Step[]; key: string; at: number }

const LIMIT = 100;
/** Kéo thanh trượt hay gõ chữ liên tục thì gộp thành một bước */
const MERGE_MS = 900;
export const emptyHistory = (): History => ({ past: [], future: [], key: "", at: 0 });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
/** Đường dẫn tới chỗ vừa đổi, sâu tối đa 4 tầng. Hai lần sửa cùng một chỗ có cùng đường dẫn */
function changedPath(a: unknown, b: unknown, depth = 4): string {
  if (Object.is(a, b)) return "";
  if (!depth || !isObject(a) || !isObject(b) || Array.isArray(a) !== Array.isArray(b)) return "*";
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map((k): [string, string] => [k, k in a && k in b ? changedPath(a[k], b[k], depth - 1) : Object.is(a[k], b[k]) ? "" : "+"])
    .filter(([, p]) => p)
    .map(([k, p]) => `${k}.${p}`)
    .join("|");
}
export function changeKey(before: DirectorSceneScript[], after: DirectorSceneScript[]): string {
  if (before.length !== after.length) return "";
  const changed = after.flatMap((s, k) => (s === before[k] ? [] : [k]));
  if (changed.length !== 1) return "";
  const [k] = changed;
  const path = changedPath(before[k], after[k]);
  return path.includes("+") ? "" : `${after[k].scene_id}:${path}`;
}

/** Giống changeKey, cho việc sửa một ảnh bìa hoặc một intro */
export function thumbKey(before: { id: string }[], after: { id: string }[]): string {
  if (before.length !== after.length) return "";
  const changed = after.flatMap((t, k) => (t === before[k] ? [] : [k]));
  if (changed.length !== 1 || before[changed[0]].id !== after[changed[0]].id) return "";
  const path = changedPath(before[changed[0]], after[changed[0]]);
  return path.includes("+") ? "" : `${after[changed[0]].id}:${path}`;
}

/** Ghi một bước. Trả về lịch sử mới */
export function record(h: History, before: Step, after: DirectorSceneScript[], now = Date.now(), thumbnails = before.thumbnails, intros = before.intros): History {
  const key = before.voices || before.raccord ? "" : thumbnails !== before.thumbnails ? thumbKey(before.thumbnails, thumbnails) : intros !== before.intros ? thumbKey(before.intros, intros) : changeKey(before.scenes, after);
  if (key && key === h.key && now - h.at < MERGE_MS && h.past.length) return { ...h, future: [], at: now };
  return { past: [...h.past, before].slice(-LIMIT), future: [], key, at: now };
}

/** Cảnh đầu tiên khác nhau giữa hai bản, để mở đúng cảnh vừa hoàn tác */
export function firstDifference(a: DirectorSceneScript[], b: DirectorSceneScript[], viewing = -1): number {
  // Đổi nhiều cảnh một lượt mà cảnh đang xem nằm trong đó thì ở yên, đừng nhảy về cảnh đầu
  if (a.length === b.length && a[viewing] !== b[viewing]) return viewing;
  const n = Math.max(a.length, b.length);
  for (let k = 0; k < n; k++) if (a[k] !== b[k]) return Math.min(k, Math.max(0, b.length - 1));
  return -1;
}
