import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { DetailId, DirectorSceneScript, StructureId } from "../types";
import { createExportStage } from "../exportStage";
import { footageStill } from "../footage";
import anton from "../../assets/fonts/Anton.woff2";
import baloo from "../../assets/fonts/Baloo2-ExtraBold.woff2";
import playfair from "../../assets/fonts/PlayfairDisplay-Black.woff2";
import { ObjectArt, placeFigure, placeObject, ThumbArt, type Box } from "./ThumbArt";
import { BACKDROPS, FONTS, TEXT_COLORS, THUMB_H, THUMB_W, type CastMember, type ThumbnailSpec } from "./spec";
import { badgeSize, layoutText, type TextLayout } from "./text";

/** Vẽ ảnh bìa ra canvas. Hình xem thử và ảnh tải về đi chung một đường này nên luôn giống hệt nhau */
export interface PaintedThumb {
  canvas: HTMLCanvasElement;
  /** Khung của từng món trên ảnh, để màn hình cho bấm và kéo */
  boxes: { figures: Box[]; object?: Box; text?: Box };
}
export interface ThumbFilm { cast: CastMember[]; scenes: DirectorSceneScript[] }

let fonts: Promise<unknown> | undefined;
/** Chữ nằm sẵn trong công cụ, không cần mạng và đủ dấu tiếng Việt */
export const loadFonts = () =>
  (fonts ??= Promise.all([[FONTS.block.family, anton], [FONTS.round.family, baloo], [FONTS.story.family, playfair]].map(async ([family, url]) => {
    document.fonts.add(await new FontFace(family, `url(${url})`).load());
  })).catch((err) => { fonts = undefined; throw err; }));

/** Dựng ra trang ở chỗ không ai thấy, làm việc cần làm rồi dọn đi */
async function offscreen<T>(node: React.ReactNode, work: (host: HTMLElement) => T | Promise<T>): Promise<T> {
  // Chờ React vẽ xong màn hình đang mở, vì không dựng được giữa lúc đó
  await new Promise((r) => window.setTimeout(r, 0));
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${THUMB_W}px;height:${THUMB_H}px;overflow:hidden;opacity:0;pointer-events:none`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(node));
    return await work(host);
  } finally {
    root.unmount();
    host.remove();
  }
}

const measured = new Map<string, Box>();
const isArt = (el: Element) => !/glow|beam|transparent|grad/.test(el.getAttribute("fill") ?? "") && !el.closest('[pointer-events="none"], mask, defs, clipPath');
/** Khung ôm vừa phần nhìn thấy của món đồ, không tính quầng sáng */
async function boundsOf(id: StructureId | DetailId): Promise<Box> {
  const known = measured.get(id);
  if (known) return known;
  const box = await offscreen(<svg width={THUMB_W} height={THUMB_H} viewBox={`-960 -900 ${THUMB_W} ${THUMB_H}`}><ObjectArt id={id} /></svg>, (host) => {
    const svg = host.querySelector("svg")!.getBoundingClientRect();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    host.querySelectorAll("path,rect,circle,ellipse,polygon,line,polyline,text").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!isArt(el) || (!r.width && !r.height)) return;
      [x0, y0, x1, y1] = [Math.min(x0, r.left), Math.min(y0, r.top), Math.max(x1, r.right), Math.max(y1, r.bottom)];
    });
    return x1 > x0 ? { x: x0 - svg.left - 960, y: y0 - svg.top - 900, w: Math.max(8, x1 - x0), h: Math.max(8, y1 - y0) } : { x: -100, y: -200, w: 200, h: 200 };
  });
  measured.set(id, box);
  return box;
}

async function toImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(THUMB_W));
  copy.setAttribute("height", String(THUMB_H));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Cảnh phim vốn tối: kéo sáng, tăng tương phản rồi phủ nhẹ màu nền */
async function drawScene(ctx: CanvasRenderingContext2D, spec: ThumbnailSpec, scenes: DirectorSceneScript[]) {
  const { ramp } = BACKDROPS[spec.backdrop];
  ctx.fillStyle = ramp[1];
  ctx.fillRect(0, 0, THUMB_W, THUMB_H);
  const scene = scenes.find((s) => s.scene_id === spec.scene?.id) ?? scenes[0];
  if (!scene || !spec.scene) return;
  const { at, x, y, size } = spec.scene;
  await new Promise((r) => window.setTimeout(r, 0));
  const stage = createExportStage(false);
  try {
    const time = Math.min(at, (scene.duration_sec || 6) - 0.05);
    if (!scene.footage) stage.show({ ...scene, transitionIn: undefined, dialogue: "", chapterTitle: undefined }, time);
    const img = scene.footage ? await footageStill(scene.footage, time, THUMB_W, THUMB_H) : await toImage(stage.getSvg()!);
    ctx.save();
    if (!scene.footage) ctx.filter = "brightness(1.55) contrast(1.22) saturate(1.45)";
    ctx.drawImage(img, THUMB_W / 2 - (x / 100) * THUMB_W * size, THUMB_H / 2 - (y / 100) * THUMB_H * size, THUMB_W * size, THUMB_H * size);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ramp[2];
    ctx.fillRect(0, 0, THUMB_W, THUMB_H);
    ctx.restore();
  } finally {
    stage.destroy();
  }
}

function drawMark(ctx: CanvasRenderingContext2D, kind: "circle" | "arrow", box: Box, textOnRight: boolean) {
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const line = (width: number, color: string, path: () => void) => { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.beginPath(); path(); ctx.stroke(); };
  const twice = (width: number, path: () => void) => { line(width + 14, "#FFFFFF", path); line(width, "#F01818", path); };
  if (kind === "circle") {
    twice(17, () => ctx.ellipse(cx, cy, box.w / 2 + 46, box.h / 2 + 40, -0.08, 0, Math.PI * 2));
  } else {
    // Mũi tên từ trên chỉ xuống đỉnh món đồ, để không đè lên người đứng cạnh. Hết chỗ phía trên thì chỉ vào nửa trên của món
    const s = textOnRight ? 1 : -1;
    const tip = { x: cx, y: Math.max(box.y - 22, 250) };
    twice(26, () => { ctx.moveTo(tip.x + s * 130, tip.y - 200); ctx.quadraticCurveTo(tip.x + s * 4, tip.y - 150, tip.x, tip.y); ctx.moveTo(tip.x - 72, tip.y - 62); ctx.lineTo(tip.x, tip.y); ctx.lineTo(tip.x + 72, tip.y - 58); });
  }
  ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, spec: ThumbnailSpec, text: TextLayout) {
  const { ramp } = BACKDROPS[spec.backdrop];
  const { box } = text;
  // Tối bớt phía sau chữ, đậm nhất ngay chỗ chữ
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, Math.max(0.3, (box.h * 0.9) / box.w));
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, box.w * 0.92);
  // Chữ nằm ngang thì đè lên cả người và quầng sáng, nên chỉ phủ mỏng cho nền khỏi xỉn
  const wide = spec.textSide === "top" || spec.textSide === "bottom";
  shade.addColorStop(0, `${ramp[0]}${wide ? "80" : "D0"}`);
  shade.addColorStop(0.55, `${ramp[0]}${wide ? "40" : "96"}`);
  shade.addColorStop(1, `${ramp[0]}00`);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, box.w * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  const each = (draw: (word: string, x: number, y: number, hot: boolean, size: number) => void) =>
    text.lines.forEach((l) => { ctx.font = `${l.size}px "${FONTS[spec.font].family}"`; l.words.forEach((w) => draw(w.text, w.x, l.y, w.hot, l.size)); });
  // Hết lượt viền rồi mới tới lượt chữ, để viền dòng dưới không cắt vào dấu của dòng trên
  each((w, x, y, _, size) => {
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = size * 0.16;
    ctx.shadowOffsetY = size * 0.05;
    ctx.lineWidth = size * 0.17;
    ctx.strokeStyle = "#0A0808";
    ctx.strokeText(w, x, y);
  });
  ctx.shadowColor = "transparent";
  each((w, x, y, hot) => {
    ctx.fillStyle = hot ? TEXT_COLORS[spec.textColor].hex : "#FFFFFF";
    ctx.fillText(w, x, y);
  });
  ctx.restore();
}

function drawBadge(ctx: CanvasRenderingContext2D, spec: ThumbnailSpec, text: TextLayout | undefined) {
  const label = spec.badge.toLocaleUpperCase("vi");
  ctx.save();
  const { font, height: h } = badgeSize(spec.badge);
  ctx.font = `${font}px "${FONTS[spec.font === "story" ? "round" : spec.font].family}"`;
  const w = ctx.measureText(label).width + 52;
  // Nằm ngay trên khối chữ khi chữ ở một bên, còn không thì ở góc trống
  const beside = text && (spec.textSide === "left" || spec.textSide === "right");
  const x = beside ? Math.max(48, Math.min(THUMB_W - w - 48, text.align === "left" ? text.box.x : text.box.x + text.box.w - w)) : 48;
  const y = beside ? Math.max(40, text.box.y - h - 18) : spec.textSide === "top" ? THUMB_H - h - 48 : 44;
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = spec.backdrop === "red" || spec.backdrop === "orange" ? "#FFE12B" : "#E8211B";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = spec.backdrop === "red" || spec.backdrop === "orange" ? "#1B0B02" : "#FFFFFF";
  ctx.textBaseline = "middle";
  // Hạ xuống một chút để dấu tiếng Việt không lòi khỏi nhãn
  ctx.fillText(label, x + 26, y + h / 2 + font * 0.2);
  ctx.restore();
}

export async function paintThumbnail(spec: ThumbnailSpec, film: ThumbFilm): Promise<PaintedThumb> {
  await loadFonts();
  const canvas = Object.assign(document.createElement("canvas"), { width: THUMB_W, height: THUMB_H });
  const ctx = canvas.getContext("2d")!;
  const boxes: PaintedThumb["boxes"] = { figures: [] };
  if (spec.layout === "scene") {
    await drawScene(ctx, spec, film.scenes);
  } else {
    const bounds = spec.object && (await boundsOf(spec.object.id));
    const img = await offscreen(<ThumbArt spec={spec} cast={film.cast} bounds={bounds} />, (host) => toImage(host.querySelector("svg")!));
    ctx.drawImage(img, 0, 0, THUMB_W, THUMB_H);
    boxes.figures = spec.figures.map((f) => placeFigure(f, film.cast).box);
    if (spec.object && bounds) boxes.object = placeObject(spec.object, bounds).box;
  }
  const measure = (text: string, size: number) => { ctx.font = `${size}px "${FONTS[spec.font].family}"`; return ctx.measureText(text).width; };
  const text = layoutText(spec, measure);
  if (text) { drawText(ctx, spec, text); boxes.text = text.box; }
  if (spec.object && boxes.object && spec.object.mark !== "none") drawMark(ctx, spec.object.mark, boxes.object, spec.textSide === "right");
  if (spec.badge.trim()) drawBadge(ctx, spec, text);
  return { canvas, boxes };
}

/** Ảnh để tải lên YouTube. YouTube không nhận ảnh nặng hơn 2 MB */
export async function thumbnailFile(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of [0.94, 0.86, 0.75]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (!blob) break;
    if (blob.size < 1_950_000) return blob;
  }
  throw new Error("Trình duyệt không ghi được ảnh");
}
