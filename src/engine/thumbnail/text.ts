import { FONTS, THUMB_H, type ThumbnailSpec } from "./spec";

export interface TextLine { size: number; y: number; words: { text: string; x: number; hot: boolean }[] }
export interface TextLayout { lines: TextLine[]; box: { x: number; y: number; w: number; h: number }; align: "left" | "center" }

const plain = (s: string) => s.toLocaleUpperCase("vi").normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Từ nào trong câu được đổi màu. Không chỉ ra thì mọi chữ cùng một màu nhấn */
export function hotWords(text: string, highlight: string): boolean[] {
  const words = text.split(/\s+/).filter(Boolean);
  const want = plain(highlight).split(" ").filter(Boolean);
  if (!want.length) return words.map(() => true);
  const have = words.map(plain);
  for (let i = 0; i + want.length <= have.length; i++) if (want.every((w, k) => have[i + k] === w)) return words.map((_, k) => k >= i && k < i + want.length);
  const some = have.map((w) => want.includes(w));
  return some.some(Boolean) ? some : words.map(() => true);
}

export interface TextArea { x: number; y: number; w: number; h: number; lines: number }
/** Vùng dành cho chữ, chừa góc phải dưới vì YouTube đè thời lượng phim lên đó */
const AREA: Record<ThumbnailSpec["textSide"], TextArea> = {
  left: { x: 60, y: 70, w: 860, h: 930, lines: 4 },
  right: { x: 1000, y: 70, w: 860, h: 830, lines: 4 },
  // Thấp hơn phía dưới, vì ngay bên dưới là khuôn mặt
  top: { x: 70, y: 36, w: 1780, h: 270, lines: 2 },
  bottom: { x: 90, y: 640, w: 1740, h: 400, lines: 2 },
};

/** Nhãn "TẬP 3" thì nhỏ. Nhãn từ ba tiếng là tầng chữ thứ hai của ảnh, phải đọc được trên điện thoại */
export const badgeSize = (badge: string) => (badge.trim().split(/\s+/).length >= 3 ? { font: 88, height: 126, room: 150 } : { font: 54, height: 84, room: 104 });

/**
 * Tự ngắt dòng và chọn cỡ chữ lớn nhất còn vừa chỗ. Thử mọi cách ngắt, vì ảnh bìa chỉ có vài từ.
 * Dòng ngắn được phóng to hơn dòng dài, để khối chữ đầy đặn và chữ quan trọng thật to.
 */
export function layoutText(spec: Pick<ThumbnailSpec, "text" | "highlight" | "textSide" | "font" | "badge">, measure: (text: string, size: number) => number, area: TextArea = AREA[spec.textSide]): TextLayout | undefined {
  const chunks = spec.text.toLocaleUpperCase("vi").normalize("NFC").split(/\s*(?:\n|\|)\s*/).map((c) => c.split(/\s+/).filter(Boolean)).filter((c) => c.length);
  const words = chunks.flat();
  if (!words.length) return undefined;
  const hot = hotWords(words.join(" "), spec.highlight);
  const beside = spec.textSide === "left" || spec.textSide === "right";
  const badge = beside && spec.badge.trim() ? badgeSize(spec.badge).room : 0;
  const { lineHeight } = FONTS[spec.font];
  const room = area.h - badge;

  const splits: number[][] = [];
  if (chunks.length > 1) splits.push(chunks.slice(0, -1).reduce<number[]>((at, c) => [...at, (at.at(-1) ?? 0) + c.length], []));
  else {
    const grow = (from: number, cuts: number[]) => {
      splits.push(cuts);
      if (cuts.length + 1 < area.lines) for (let i = from; i < Math.min(words.length, 14); i++) grow(i + 1, [...cuts, i]);
    };
    grow(1, []);
  }
  let best: { score: number; cuts: number[]; sizes: number[] } | undefined;
  for (const cuts of splits) {
    const edges = [0, ...cuts, words.length];
    const widths = edges.slice(1).map((end, i) => measure(words.slice(edges[i], end).join(" "), 100) / 100);
    let sizes = widths.map((w) => area.w / w);
    const least = Math.min(...sizes);
    sizes = sizes.map((s) => Math.min(s, least * 1.45));
    const tall = sizes.reduce((sum, s) => sum + s * lineHeight, 0);
    const k = Math.min(1, room / tall);
    sizes = sizes.map((s) => s * k);
    // Ngắt giữa cụm chữ nhấn thì mất sức, nên chỉ làm khi chữ to hơn hẳn
    const broken = cuts.filter((c) => hot[c] && hot[c - 1] && !hot.every(Boolean)).length;
    const score = (Math.min(...sizes) + sizes.reduce((a, b) => a + b, 0) / sizes.length * 0.35) * 0.9 ** broken;
    if (!best || score > best.score) best = { score, cuts, sizes };
  }
  const { cuts, sizes } = best!;
  const edges = [0, ...cuts, words.length];
  const total = sizes.reduce((sum, s) => sum + s * lineHeight, 0);
  let y = spec.textSide === "top" ? area.y : spec.textSide === "bottom" ? area.y + area.h - total : area.y + badge + (room - total) / 2;
  const top = y;
  let [left, right] = [Infinity, -Infinity];
  const lines = sizes.map((size, i): TextLine => {
    const own = words.slice(edges[i], edges[i + 1]);
    const width = measure(own.join(" "), size);
    let x = beside ? area.x + (spec.textSide === "right" ? area.w - width : 0) : area.x + area.w / 2 - width / 2;
    [left, right] = [Math.min(left, x), Math.max(right, x + width)];
    const space = measure(" ", size);
    const placed = own.map((text, k) => { const at = x; x += measure(text, size) + space; return { text, x: at, hot: hot[edges[i] + k] }; });
    // Chừa phía trên cho dấu mũ và dấu thanh chồng nhau
    const line = { size, y: y + size * (lineHeight - 0.14), words: placed };
    y += size * lineHeight;
    return line;
  });
  return { lines, box: { x: left, y: Math.max(0, top), w: right - left, h: Math.min(Math.max(THUMB_H, area.y + area.h), y) - Math.max(0, top) }, align: beside ? "left" : "center" };
}
