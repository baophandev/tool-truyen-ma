import React from "react";
import type { DirectorLightingConfig, KeyLightId, PlaceId } from "../types";
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from "../constants";
import { flashAt, LAMP_CORE, outsideColor } from "./style";
import { WINDOWS, type Win } from "./Scenery";

/**
 * LUỒNG SÁNG CHÍNH: vệt sáng trên sàn, chùm sáng xiên trong không khí, và hướng đổ bóng của người.
 * Cửa sổ nằm ở lớp nền (trôi chậm hơn sân khấu), nên mép trên của chùm sáng được tính lại theo máy quay để luôn dính vào cửa.
 */
export interface KeyLight {
  id: KeyLightId;
  /** Vị trí nguồn sáng trên sân khấu */
  x: number;
  y: number;
  /** Ánh sáng đi về phía nào: -1 sang trái, 1 sang phải */
  dir: -1 | 1;
  color: string;
  win?: Win;
}

const FALLBACK: Win = { x: 1240, y: 230, w: 260, h: 280, style: "grid", view: "none" };

export function resolveKeyLight(place: PlaceId, id: KeyLightId, side: "left" | "right", lighting: DirectorLightingConfig, /** Cửa sổ mở toang: vệt sáng liền một mảng, không có bóng song */ open = false): KeyLight | null {
  if (id === "none") return null;
  const color = outsideColor(lighting.sky_preset);
  if (id === "top") return { id, x: 960, y: 60, dir: -1, color: LAMP_CORE };
  const known = WINDOWS[place] ?? FALLBACK;
  const w: Win = open ? { ...known, style: "slit" } : known;
  const win = side === "left" ? { ...w, x: CANVAS_WIDTH - w.x - w.w } : w;
  return { id, x: win.x + win.w / 2, y: win.y + win.h / 2, dir: side === "left" ? 1 : -1, color, win };
}

/** Đổi một điểm ở lớp nền sang toạ độ sân khấu, theo đúng cách hai lớp trôi khác nhau */
export type ToWorld = (x: number, y: number) => [number, number];
export function backdropToWorld(cam: { target: { x: number; y: number }; zoom: number }, bgZoom = 1): ToWorld {
  const [cx, cy] = [CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2];
  const z = (1 + (cam.zoom - 1) * 0.495) * bgZoom;
  const [bx, by] = [cx + (cam.target.x - cx) * 0.45, cy + (cam.target.y - cy) * 0.45];
  return (x, y) => [cam.target.x + ((x - bx) * z) / cam.zoom, cam.target.y + ((y - by) * z) / cam.zoom];
}

const quad = (p: [number, number][]) => `M${p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`;

/** Đèn xe quét qua: cứ 6 giây một lượt, sáng dần rồi tắt */
const sweep = (time: number) => {
  const c = ((time + 4.6) % 6) / 2.6;
  return c >= 1 ? { k: 0, at: 0 } : { k: Math.sin(c * Math.PI), at: c };
};

/** Độ mạnh của luồng sáng lúc này */
export const keyPower = (key: KeyLight, time: number, thunder: boolean): number =>
  key.id === "headlights" ? sweep(time).k : 1 + (thunder ? flashAt(time) * 1.6 : 0);

/** Vệt sáng trên sàn: hình cửa sổ bị kéo xiên, có bóng song cửa. y = 800 là chân tường. */
const patch = (key: KeyLight, time: number): { panes: [number, number][][]; near: [number, number][] } => {
  const w = key.win ?? FALLBACK;
  const { dir } = key;
  const push = key.id === "headlights" ? (sweep(time).at - 0.5) * 1100 : 0;
  const mid = w.x + w.w / 2 + dir * (key.id === "doorway" ? 60 : 250) + push;
  const [top, bottom] = key.id === "doorway" ? [GROUND_Y + 2, 1060] : [GROUND_Y + 34, 985];
  const half = key.id === "doorway" ? w.w * 0.55 : w.w * 0.56;
  const spread = key.id === "doorway" ? 2.6 : 1.35;
  const lean = dir * (key.id === "doorway" ? 420 : 210);
  const at = (u: number, v: number): [number, number] => [mid + lean * v + (u - 0.5) * 2 * half * (1 + (spread - 1) * v), top + (bottom - top) * v];
  const cell = (u0: number, u1: number, v0: number, v1: number) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  let panes: [number, number][][];
  if (key.id === "blinds") panes = Array.from({ length: 9 }, (_, i) => cell(0, 1, i / 9, i / 9 + 0.062));
  else if (key.id === "doorway" || w.style === "slit") panes = [cell(0, 1, 0, 1)];
  else if (w.style === "grille" || w.style === "hole") panes = Array.from({ length: 7 }, (_, i) => cell(i / 7, i / 7 + 0.105, 0, 1));
  else panes = [cell(0, 0.47, 0, 0.6), cell(0.53, 1, 0, 0.6), cell(0, 0.47, 0.67, 1), cell(0.53, 1, 0.67, 1)];
  return { panes, near: [at(0, 0.5), at(1, 0.5)] };
};

const poly = (panes: [number, number][][]) => panes.map(quad).join("");

/** Nằm trên sàn, dưới chân mọi người và đồ vật */
export const FloorLight: React.FC<{ place: PlaceId; keyLight: KeyLight; time: number; power: number }> = ({ keyLight, time, power }) => {
  if (power <= 0.01) return null;
  if (keyLight.id === "top") return <ellipse cx={keyLight.x} cy={GROUND_Y + 78} rx="520" ry="96" fill="url(#sil-pool)" opacity={0.75 * power} pointerEvents="none" />;
  const { panes } = patch(keyLight, time);
  return (
    <g pointerEvents="none" opacity={Math.min(1, power)}>
      <path d={poly(panes)} fill={keyLight.color} opacity="0.2" filter="url(#sil-blur-near)" />
      <path d={poly(panes)} fill="url(#sil-floor-light)" filter="url(#sil-blur-far)" />
    </g>
  );
};

/** Chùm sáng trong không khí. Vẽ một lần sau lưng người, một lần rất nhẹ phía trước để người như đứng trong ánh sáng */
export const LightShaft: React.FC<{ keyLight: KeyLight; time: number; power: number; toWorld: ToWorld; zoom: number; front?: boolean; /** Vẽ thành lỗ khoét trong lớp bóng tối, để tắt đèn rồi chùm trăng vẫn sáng sau lưng người */ cut?: boolean }> = ({ keyLight, time, power, toWorld, zoom, front, cut }) => {
  if (power <= 0.01) return null;
  const strength = (front ? 0.26 : 1) * power;
  if (keyLight.id === "top") {
    return <path pointerEvents="none" d={`M${keyLight.x - 40},-60h80L${keyLight.x + 470},${GROUND_Y + 60}H${keyLight.x - 470}Z`} fill="url(#sil-beam-down)" opacity={Math.min(1, 0.95 * strength)} filter="url(#sil-blur-near)" />;
  }
  const w = keyLight.win ?? FALLBACK;
  const { near } = patch(keyLight, time);
  const a = toWorld(w.x, w.y);
  const b = toWorld(w.x + w.w, w.y);
  const [n0, n1] = near;
  // Chia chùm thành vài dải để thấy bóng song cửa trong không khí
  const strips = keyLight.id === "doorway" || w.style === "slit" ? [[0, 1]] : [[0, 0.3], [0.36, 0.64], [0.7, 1]];
  const mixAt = (p: [number, number], q: [number, number], k: number): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const low = toWorld(w.x + w.w / 2, w.y + w.h * 0.35)[1];
  const shape = strips.map(([u, v]) => quad([mixAt(a, b, u), mixAt(a, b, v), mixAt(n0, n1, v), mixAt(n0, n1, u)])).join("");
  if (cut) return <path d={shape} fill="#000000" opacity={0.62 * Math.min(1, power)} filter="url(#sil-blur-near)" />;
  return (
    <g pointerEvents="none" opacity={Math.min(1, strength)}>
      <linearGradient id={`sil-shaft${front ? "-f" : ""}`} gradientUnits="userSpaceOnUse" x1={(a[0] + b[0]) / 2} y1={low} x2={(n0[0] + n1[0]) / 2} y2={n0[1]}>
        <stop offset="0" stopColor={keyLight.color} stopOpacity="0.34" />
        <stop offset="0.6" stopColor={keyLight.color} stopOpacity="0.13" />
        <stop offset="1" stopColor={keyLight.color} stopOpacity="0.03" />
      </linearGradient>
      <path d={shape} fill={`url(#sil-shaft${front ? "-f" : ""})`} filter="url(#sil-blur-near)" />
      {!front && (
        <g fill={keyLight.color}>
          {Array.from({ length: 16 }, (_, i) => {
            const k = ((i * 0.137 + time * 0.012 * (1 + (i % 3))) % 1 + 1) % 1;
            const [x, y] = mixAt(mixAt(a, b, (i * 0.37) % 1), mixAt(n0, n1, (i * 0.37) % 1), k);
            return <circle key={i} cx={x + Math.sin(time * 0.6 + i) * 14} cy={y + Math.cos(time * 0.5 + i * 1.7) * 10} r={(1.4 + (i % 3) * 0.7) / Math.max(1, zoom * 0.7)} opacity={0.5 * Math.sin(k * Math.PI)} />;
          })}
        </g>
      )}
    </g>
  );
};

/** Bóng đổ trên sàn: độ xiên và độ dài theo chỗ đứng so với nguồn sáng */
export function castShadow(x: number, light: { x: number; y: number } | null): { skew: number; length: number; alpha: number } {
  if (!light) return { skew: 24, length: 0.55, alpha: 0.3 };
  const away = x - light.x;
  const height = Math.max(120, GROUND_Y - light.y);
  return { skew: Math.max(-62, Math.min(62, (away / height) * 46)), length: 0.62, alpha: 0.46 * Math.max(0.35, 1 - Math.abs(away) / 2200) };
}
