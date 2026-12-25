import { hotWords, layoutText, type TextArea, type TextLayout } from "../thumbnail/text";
import { BACKDROPS, FONTS, TEXT_COLORS, THUMB_H, THUMB_W } from "../thumbnail/spec";
import { drawStage } from "../exportUtils";
import { introSeconds, shotAt, type IntroShot, type IntroSpec } from "./spec";

/**
 * Ghép một khung hình của intro từ hình đã có sẵn: chuyển động máy, màu, chữ, thanh đen.
 * Xem thử và xuất phim đi chung hàm này nên giống hệt nhau, chỉ khác độ nét của `picture`.
 */
const W = THUMB_W;
const H = THUMB_H;
/** Thanh đen trên dưới kiểu chiếu rạp, để intro khác hẳn phần phim */
const BAR = 78;
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const easeOut = (p: number) => 1 - (1 - clamp(p)) ** 3;
const smooth = (p: number) => { const q = clamp(p); return q * q * (3 - 2 * q); };
/** Dao động cố định theo số thứ tự, để khung nào cũng vẽ lại y như cũ */
const jitter = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

const WHIP = 0.2;

function drawPicture(ctx: CanvasRenderingContext2D, spec: IntroSpec, shot: IntroShot, picture: CanvasImageSource, t: number, index: number) {
  const p = clamp(t / shot.seconds);
  const isScene = shot.kind === "scene";
  let k = isScene ? shot.scene.size : 1;
  let [dx, dy] = [0, 0];
  if (shot.move === "push_in") k *= 1.02 + 0.13 * smooth(p * 0.9 + 0.1 * p);
  else if (shot.move === "pull_out") k *= 1.16 - 0.13 * smooth(p);
  else if (shot.move === "still") k *= 1.02 + 0.02 * p;
  else if (shot.move === "shake") {
    k *= 1.07;
    const force = 26 * Math.exp(-t * 3.2) + 3;
    dx = Math.sin(t * 61) * force;
    dy = Math.cos(t * 73) * force * 0.7;
  } else {
    k *= 1.13;
    dx = (shot.move === "pan_left" ? 1 : -1) * (0.5 - p) * -W * 0.09;
  }
  // Cú dội lúc hiện tên phim
  if (shot.kind === "title" && spec.font === "block") k *= 1 + 0.05 * Math.exp(-t * 9);
  let blur = 0;
  if (shot.cut === "whip" && index && t < WHIP) {
    const rest = 1 - easeOut(t / WHIP);
    k *= 1 + 0.35 * rest;
    dx += W * 0.12 * rest;
    blur = 16 * rest;
  }
  // Ảnh dựng riêng thì tiến về phía mặt người, để đầu không chạy lên sau thanh đen
  const art = isScene ? undefined : shot.kind === "text" ? undefined : shot.art;
  const focus = isScene ? { x: shot.scene.x, y: shot.scene.y } : { x: art?.figures[0]?.x ?? art?.object?.x ?? 50, y: art?.object ? 55 : 18 };
  const [fx, fy] = [(focus.x / 100) * W, (focus.y / 100) * H];
  // Cảnh phim: điểm nhìn về giữa khung. Ảnh dựng riêng: điểm nhìn đứng yên, mọi thứ phình ra quanh nó
  const x = (isScene ? W / 2 : fx) - fx * k + dx;
  const y = (isScene ? H / 2 : fy) - fy * k + dy;
  ctx.save();
  const filters = [isScene ? "brightness(1.34) contrast(1.16) saturate(1.35)" : "", blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : ""].filter(Boolean).join(" ");
  if (filters) ctx.filter = filters;
  ctx.drawImage(picture, clamp(x, W - W * k, 0), clamp(y, H - H * k, 0), W * k, H * k);
  ctx.restore();
  if (isScene) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = BACKDROPS[spec.backdrop].ramp[2];
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/** Bụi sáng bay lên, cho hình tĩnh có không khí */
function drawDust(ctx: CanvasRenderingContext2D, color: string, t: number, seed: number) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 46; i++) {
    const [a, b, c] = [jitter(i + seed * 97), jitter(i * 3.7 + seed + 11), jitter(i * 7.3 + seed + 5)];
    const y = (((b - t * (0.03 + 0.07 * c)) % 1) + 1) % 1;
    const r = 1.2 + 4.2 * c * c;
    ctx.globalAlpha = (0.16 + 0.5 * a) * Math.sin(y * Math.PI) * (0.6 + 0.4 * Math.sin(t * 3 + i));
    ctx.beginPath();
    ctx.arc((a + Math.sin(t * 0.8 + i) * 0.012) * W, y * H, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const AREAS: Record<IntroShot["textAt"], TextArea> = {
  left: { x: 90, y: 130, w: 840, h: 820, lines: 4 },
  right: { x: 990, y: 130, w: 840, h: 820, lines: 4 },
  top: { x: 160, y: BAR + 26, w: 1600, h: 250, lines: 2 },
  center: { x: 170, y: 270, w: 1580, h: 540, lines: 3 },
  bottom: { x: 160, y: 700, w: 1600, h: 270, lines: 2 },
};
/** Khung dọc: chữ nằm ở dải trống bên dưới hoặc trên hình, tên phim nằm giữa */
const TALL: Record<"center" | "bottom" | "top", TextArea> = {
  top: { x: 70, y: 210, w: 940, h: 420, lines: 3 },
  center: { x: 70, y: 600, w: 940, h: 640, lines: 4 },
  bottom: { x: 70, y: 1180, w: 940, h: 440, lines: 3 },
};
const layouts = new WeakMap<IntroShot, Partial<Record<string, TextLayout | null>>>();
function layoutOf(ctx: CanvasRenderingContext2D, spec: IntroSpec, shot: IntroShot, tall: boolean): TextLayout | null {
  const known = layouts.get(shot) ?? {};
  const name = `${spec.font}${tall}`;
  if (known[name] !== undefined) return known[name]!;
  const { family } = FONTS[spec.font];
  const measure = (text: string, size: number) => { ctx.font = `${size}px "${family}"`; return ctx.measureText(text).width; };
  let area = tall ? TALL[shot.textAt === "top" || shot.textAt === "bottom" ? shot.textAt : shot.textAt === "center" || shot.kind === "title" ? "center" : "bottom"] : AREAS[shot.textAt];
  // Lời dẫn dưới tên phim cần chỗ
  if (shot.kind === "title" && shot.tagline.trim()) area = { ...area, h: area.h - 110 };
  const beside = !tall && (shot.textAt === "left" || shot.textAt === "right");
  const layout = layoutText({ text: shot.text, highlight: shot.highlight, textSide: beside ? (shot.textAt as "left" | "right") : shot.textAt === "bottom" ? "bottom" : shot.textAt === "top" ? "top" : "bottom", font: spec.font, badge: "" }, measure, area) ?? null;
  if (layout && !beside && shot.textAt === "center") centre(layout, area);
  layouts.set(shot, { ...known, [name]: layout });
  return layout;
}
/** Bộ xếp chữ dồn chữ xuống đáy vùng, kéo lên cho cân giữa */
function centre(layout: TextLayout, area: TextArea) {
  const up = (area.h - layout.box.h) / 2;
  layout.box.y -= up;
  layout.lines.forEach((l) => { l.y -= up; });
}

function drawWords(ctx: CanvasRenderingContext2D, spec: IntroSpec, shot: IntroShot, layout: TextLayout, t: number) {
  const { family } = FONTS[spec.font];
  // Chỉ ra được cụm cần nhấn thì tô cụm đó, không thì để trắng hết
  const marked = shot.highlight.trim() && hotWords(shot.text, shot.highlight).some((h) => !h);
  const all = layout.lines.flatMap((l) => l.words.map((w) => ({ ...w, y: l.y, size: l.size, hot: Boolean(marked && w.hot) })));
  const gap = Math.min(spec.font === "story" ? 0.16 : 0.12, (shot.seconds * 0.4) / all.length);
  const states = all.map((w, i) => {
    const at = t - 0.08 - i * gap;
    if (spec.font === "story") return { ...w, alpha: smooth(at / 0.45), k: 1, dy: 26 * (1 - easeOut(at / 0.5)) };
    if (spec.font === "round") { const q = clamp(at / 0.26); return { ...w, alpha: at > 0 ? 1 : 0, k: at > 0 ? 0.4 + 0.6 * (1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2) : 1, dy: 0 }; }
    return { ...w, alpha: clamp(at / 0.07), k: 1 + 0.55 * (1 - easeOut(at / 0.16)), dy: 0 };
  }).filter((w) => w.alpha > 0);
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  const each = (paint: (w: (typeof states)[number]) => void) => states.forEach((w) => {
    ctx.save();
    ctx.font = `${w.size}px "${family}"`;
    const [cx, cy] = [w.x + ctx.measureText(w.text).width / 2, w.y - w.size * 0.36];
    ctx.globalAlpha = w.alpha;
    ctx.translate(cx, cy + w.dy);
    ctx.scale(w.k, w.k);
    ctx.translate(-cx, -cy);
    paint(w);
    ctx.restore();
  });
  each((w) => {
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = w.size * 0.2;
    ctx.shadowOffsetY = w.size * 0.05;
    ctx.lineWidth = w.size * (spec.font === "story" ? 0.07 : 0.13);
    ctx.strokeStyle = "#0A0808";
    ctx.strokeText(w.text, w.x, w.y);
  });
  each((w) => {
    ctx.fillStyle = w.hot ? TEXT_COLORS[spec.textColor].hex : "#FFFFFF";
    ctx.fillText(w.text, w.x, w.y);
  });
  ctx.restore();
}

/** Tối bớt sau chữ */
function drawShade(ctx: CanvasRenderingContext2D, spec: IntroSpec, box: TextLayout["box"], w: number, h: number, strength: number) {
  const dark = BACKDROPS[spec.backdrop].ramp[0];
  const [cx, cy, r] = [box.x + box.w / 2, box.y + box.h / 2, Math.max(box.w * 0.85, 420)];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.scale(1, clamp((box.h * 1.1) / box.w, 0.34, 1.3));
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  const a = (n: number) => Math.round(255 * n * strength).toString(16).padStart(2, "0");
  g.addColorStop(0, dark + a(0.82));
  g.addColorStop(0.55, dark + a(0.55));
  g.addColorStop(1, dark + "00");
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

function drawTagline(ctx: CanvasRenderingContext2D, spec: IntroSpec, tagline: string, layout: TextLayout, t: number, w: number) {
  const { box } = layout;
  const beside = layout.align === "left";
  const { rim } = BACKDROPS[spec.backdrop];
  const grow = easeOut((t - 0.35) / 0.5);
  const lineW = Math.min(box.w, 460) * grow;
  const cx = box.x + box.w / 2;
  const y = box.y + box.h + 22;
  ctx.save();
  ctx.fillStyle = rim;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(beside ? box.x : cx - lineW / 2, y, lineW, 5);
  const alpha = smooth((t - 0.55) / 0.4);
  if (tagline.trim() && alpha > 0) {
    ctx.globalAlpha = alpha;
    ctx.textBaseline = "top";
    ctx.textAlign = beside ? "left" : "center";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#FFFFFF";
    let size = 50;
    const room = beside ? 840 : w - 160;
    do { ctx.font = `${size}px "${FONTS[spec.font === "block" ? "round" : spec.font].family}"`; size -= 2; } while (size > 26 && ctx.measureText(tagline).width > room);
    ctx.fillText(tagline, beside ? box.x : cx, y + 26);
  }
  ctx.restore();
}

let stageCanvas: HTMLCanvasElement | undefined;

/** Vẽ intro ở giây `time` lên trọn khung `width` x `height` của `ctx` */
export function composeIntro(ctx: CanvasRenderingContext2D, width: number, height: number, spec: IntroSpec, time: number, picture: CanvasImageSource | null) {
  const { index, shot, local } = shotAt(spec, time);
  const { ramp, rim } = BACKDROPS[spec.backdrop];
  const tall = height > width;
  // Phần hình luôn dựng ở khung ngang, rồi khung dọc mới xếp lại
  const w = tall ? 1080 : W;
  const h = tall ? 1920 : H;

  const paintPicture = (c: CanvasRenderingContext2D) => {
    c.fillStyle = shot.kind === "text" ? "#050506" : ramp[0];
    c.fillRect(0, 0, W, H);
    if (picture && shot.kind !== "text") drawPicture(c, spec, shot, picture, local, index);
    if (shot.kind === "text") {
      const g = c.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, W * 0.6);
      g.addColorStop(0, `${ramp[1]}B0`);
      g.addColorStop(1, `${ramp[0]}00`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    if (shot.kind === "title" && !shot.art.figures.length && !shot.art.object) {
      c.fillStyle = `${ramp[0]}8C`;
      c.fillRect(0, 0, W, H);
    }
    if (shot.kind !== "scene") drawDust(c, rim, local + index * 3, index + 1);
  };

  ctx.save();
  ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
  if (tall) {
    stageCanvas ??= Object.assign(document.createElement("canvas"), { width: W, height: H });
    const c = stageCanvas.getContext("2d")!;
    paintPicture(c);
    drawStage(ctx, stageCanvas, w, h);
  } else {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    paintPicture(ctx);
  }

  const layout = layoutOf(ctx, spec, shot, tall);
  if (layout) {
    drawShade(ctx, spec, layout.box, w, h, smooth(local / 0.2));
    drawWords(ctx, spec, shot, layout, local);
    if (shot.kind === "title") drawTagline(ctx, spec, shot.tagline, layout, local, w);
  }

  // Cách vào hình, và tối dần để nhường chỗ cho cảnh 1
  const cover = (color: string, alpha: number) => { if (alpha > 0.004) { ctx.globalAlpha = clamp(alpha); ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; } };
  if (shot.cut === "flash") cover(ramp[4], 0.85 * (1 - easeOut(local / 0.34)));
  if (shot.cut === "black") cover("#000000", 1 - smooth(local / 0.35));
  const left = introSeconds(spec) - time;
  cover("#000000", 1 - left / 0.4);
  if (!tall) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, BAR);
    ctx.fillRect(0, h - BAR, w, BAR);
  }
  ctx.restore();
}
