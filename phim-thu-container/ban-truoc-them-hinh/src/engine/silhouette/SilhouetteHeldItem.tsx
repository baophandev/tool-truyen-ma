import React from "react";
import type { HeldItemId } from "../types";
import { HandheldItemRenderer } from "../graphics/HandheldItems";
import { blob, ribbon, type Pt } from "./geometry";
import { CLOTH_RED, INK, LAMP, LAMP_CORE, PAPER } from "./style";

const AXE_HEAD = "M-9,-134L24,-138C44,-154 60,-160 74,-160C84,-132 84,-98 72,-72C58,-80 42,-90 22,-96L-9,-100Z";
const axe = (metal: string, glow?: string) => (
  <g transform="rotate(12)">
    {glow && <circle cx="30" cy="-116" r="150" fill={`url(#${glow})`} />}
    <path d={ribbon([[-8, 74, 6.5], [-2, 0, 5.5], [2, -146, 6]])} fill={INK} />
    <path d={AXE_HEAD} fill={metal} />
    <path d="M70,-156C78,-130 78,-100 69,-77" fill="none" stroke={glow ? "#FFF6D8" : "#8FA3AB"} strokeWidth="3.5" strokeLinecap="round" />
  </g>
);

/** Đồ cầm tay được vẽ riêng cho phong cách bóng đen, gốc (0,0) là lòng bàn tay. */
const NATIVE: Partial<Record<HeldItemId, { follow: boolean; draw: (t: number) => React.ReactNode }>> = {
  item_electric_meter_notebook: {
    follow: false,
    draw: () => (
      <g transform="translate(18,-34) rotate(14)">
        <path d="M-12,-34L38,-38L44,30L-8,34Z" fill={INK} />
        <path d="M-4,-29L32,-32L37,24L0,27Z" fill={PAPER} />
      </g>
    ),
  },
  item_flashlight: {
    follow: true,
    draw: () => (
      <>
        <path d="M58,-10L700,-150L700,150L58,10Z" fill="url(#sil-beam)" />
        <path d="M-18,-8H28V-9L46,-14V14L28,9V8H-18Z" fill={INK} />
        <ellipse cx="47" cy="0" rx="4" ry="13" fill={LAMP_CORE} />
      </>
    ),
  },
  item_krama_bundle: {
    follow: false,
    draw: () => (
      <g transform="translate(14,-2)">
        <path d={blob([[-28, 10], [-24, -32], [0, -44], [28, -32], [32, 10], [2, 24]])} fill="url(#sil-krama)" />
        <path d={ribbon([[0, -42, 6], [-14, -62, 8], [-24, -68, 4]]) + ribbon([[2, -42, 6], [18, -64, 8], [30, -66, 4]])} fill="#2A1A10" />
      </g>
    ),
  },
  item_wrench: {
    follow: true,
    draw: () => <path transform="rotate(62)" d="M-7,-14H7V84H-7Z M-20,82C-27,108 -17,124 -8,130V108H8V130C18,124 27,108 20,82Z" fill={INK} />,
  },
  item_axe: { follow: false, draw: () => axe("#1B2226") },
  item_golden_axe: { follow: false, draw: () => axe("#E9B23C", "sil-glow") },
  item_silver_axe: { follow: false, draw: () => axe("#D3DEE3", "sil-glow-cold") },
  item_storm_lantern: {
    follow: false,
    draw: (t) => (
      <g transform={`rotate(${(Math.sin(t * 2.1) * 5).toFixed(1)})`}>
        <circle cy="62" r="190" fill="url(#sil-glow)" />
        <path d="M-14,4C-22,16 -22,28 -16,36H16C22,28 22,16 14,4" fill="none" stroke={INK} strokeWidth="4" />
        <path d="M-18,36H18L22,46H-22Z M-24,84H24V94H-24Z" fill={INK} />
        <path d="M-18,46H18V84H-18Z" fill={LAMP} />
        <ellipse cy="67" rx="7" ry="13" fill={LAMP_CORE} />
        <path d="M-18,46V84M18,46V84" stroke={INK} strokeWidth="4" />
      </g>
    ),
  },
  item_oil_lamp: {
    follow: false,
    draw: (t) => (
      <g transform="translate(12,-10)">
        <circle cy="-44" r={180 + Math.sin(t * 7.5) * 6} fill="url(#sil-glow)" />
        <path d="M-20,4H22L15,-8C22,-18 18,-28 8,-32H-8C-18,-28 -20,-18 -13,-8Z" fill={INK} />
        <path d="M-9,-32C-19,-46 -10,-58 -7,-74H7C10,-58 19,-46 9,-32Z" fill={LAMP} opacity="0.65" />
        <path d="M0,-58C7,-48 6,-38 0,-35C-6,-38 -7,-48 0,-58Z" fill={LAMP_CORE} />
      </g>
    ),
  },
  item_smartphone: {
    follow: false,
    draw: () => (
      <g transform="translate(14,-24) rotate(12)">
        <circle r="110" fill="url(#sil-glow-cold)" />
        <rect x="-14" y="-26" width="28" height="52" rx="4" fill={INK} />
        <rect x="-14" y="-23" width="8" height="46" fill="#CFE6EC" />
      </g>
    ),
  },
  item_folder_documents: {
    follow: false,
    draw: () => (
      <g transform="translate(16,-26) rotate(12)">
        <path d="M-24,-40H26V34H-24Z" fill={INK} />
        <path d="M-16,-46H30V22H-16Z" fill={PAPER} />
        <circle cx="16" cy="6" r="7" fill="none" stroke={CLOTH_RED} strokeWidth="3" />
      </g>
    ),
  },
};

export const SilhouetteHeldItem: React.FC<{ itemId: HeldItemId; at: Pt; from: Pt; unit: number; time: number }> = ({ itemId, at, from, unit, time }) => {
  const native = NATIVE[itemId];
  const deg = native?.follow ? (Math.atan2(at.y - from.y, at.x - from.x) * 180) / Math.PI : 0;
  const pos = `translate(${at.x.toFixed(1)},${at.y.toFixed(1)}) rotate(${deg.toFixed(1)})`;
  if (native) return <g transform={pos}>{native.draw(time)}</g>;
  // Món chưa vẽ riêng: lấy hình cũ rồi ép về tông mực, chỉ giữ lại phần phát sáng
  return (
    <g transform={`${pos} scale(${unit.toFixed(3)})`} filter="url(#sil-ink)">
      <HandheldItemRenderer itemId={itemId} />
    </g>
  );
};
