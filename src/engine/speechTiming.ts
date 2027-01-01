/**
 * CANH GIỜ THEO LỜI KỂ
 * JSON được ghi "onWords": "vài chữ trong dialogue" thay cho số giây. Công cụ ước lượng lúc chữ đó được đọc tới,
 * dùng cùng công thức nhịp đọc với phần tính duration_sec trong skill.
 */
const LEAD_IN = 0.5;

const clean = (w: string) => w.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "");

/** Từng chữ của lời kể, đã bỏ dấu câu, kèm dạng viết gốc */
export const spokenWords = (text: string): { word: string; raw: string }[] => text.split(/\s+/).map((raw) => ({ word: clean(raw), raw })).filter((w) => w.word);

/** Từng chữ của lời kể và giây nó được đọc tới */
export function wordTimes(dialogue: string, duration: number): { word: string; raw: string; at: number }[] {
  const tokens = dialogue.split(/\s+/).filter((w) => clean(w));
  if (!tokens.length) return [];
  const cost = tokens.map((w) => 1 / 2.4 + (/[.?!…]["”')]*$/.test(w) ? 0.55 : /[,;:]["”')]*$/.test(w) ? 0.35 : 0));
  const scale = Math.min(1, Math.max(0.5, duration - LEAD_IN - 0.5) / cost.reduce((a, b) => a + b, 0));
  let before = 0;
  return tokens.map((raw, i) => {
    const at = Math.round((LEAD_IN + before * scale) * 100) / 100;
    before += cost[i];
    return { word: clean(raw), raw, at };
  });
}

/** Giây mà `phrase` bắt đầu được đọc. undefined nếu không có trong lời kể. */
export function timeOfWords(dialogue: string, phrase: string, duration: number): number | undefined {
  const words = wordTimes(dialogue, duration);
  const wanted = phrase.split(/\s+/).map(clean).filter(Boolean);
  if (!words.length || !wanted.length) return undefined;
  return words.find((_, i) => wanted.every((w, k) => words[i + k]?.word === w))?.at;
}

/** Đổi mọi "onWords" trong một cảnh thô thành giờ thật. Trả về các cụm không tìm thấy. */
export function resolveOnWords(script: any, duration: number): string[] {
  const missing: string[] = [];
  const dialogue = typeof script.dialogue === "string" ? script.dialogue : "";
  const fix = (list: unknown, field: string): any =>
    Array.isArray(list)
      ? list.map((raw) => {
          if (!raw || typeof raw !== "object" || typeof (raw as any).onWords !== "string") return raw;
          const { onWords, ...rest } = raw as any;
          const at = timeOfWords(dialogue, onWords, duration);
          if (at === undefined) {
            missing.push(onWords);
            return rest;
          }
          // Có cả hai thì số giây là độ lệch so với chữ: -0.3 là sớm hơn 0,3 giây
          const shift = Number((raw as any).shiftSec) || 0;
          return { ...rest, [field]: Math.max(0, Math.round((at + shift) * 100) / 100) };
        })
      : list;
  if (Array.isArray(script.actors)) script.actors = script.actors.map((a: any) => (a && typeof a === "object" && a.actions ? { ...a, actions: fix(a.actions, "atSec") } : a));
  if (script.events) script.events = fix(script.events, "atSec");
  if (script.notes) script.notes = fix(script.notes, "atSec");
  if (script.car?.events) script.car = { ...script.car, events: fix(script.car.events, "atSec") };
  if (script.camera?.keyframes) script.camera = { ...script.camera, keyframes: fix(script.camera.keyframes, "startTimeSec") };
  if (script.audio?.sfx) script.audio = { ...script.audio, sfx: fix(script.audio.sfx, "atTimeSec") };
  return missing;
}
