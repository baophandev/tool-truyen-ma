import React from "react";
import type { HeldItemId } from "../types";
import { HandheldItemRenderer } from "../graphics/HandheldItems";
import { blob, ribbon, seededRandom, type Pt } from "./geometry";
import { CLOTH_RED, INK, INK_SOFT, KRAMA, LAMP, LAMP_CORE, PAPER } from "./style";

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
  // Tia lửa rơi theo vòng 0,5 giây, chỉ phụ thuộc t nên bản MP4 giống hệt bản xem trước
  item_cutting_torch: {
    follow: true,
    draw: (t) => {
      const flare = 1 + Math.sin(t * 31) * 0.07 + Math.sin(t * 47) * 0.05;
      return (
        <>
          <circle cx="118" cy="22" r={150 * flare} fill="url(#sil-glow)" />
          <path fill={INK} d={ribbon([[-34, 2, 5], [-58, 20, 4.5], [-66, 70, 4.5], [-52, 130, 4.5]])} />
          <path fill={INK} d="M-40,-9H34V9H-40ZM-6,-20H6V-6H-6Z" />
          <path fill={INK} d={ribbon([[28, 0, 6], [62, -2, 5.5], [82, 6, 7], [96, 16, 8]])} />
          <path fill="#FF7A3A" transform={`translate(98,17) rotate(32) scale(${(flare * 1.05).toFixed(3)},1)`} d="M-4,-9C22,-13 42,-8 62,0C42,8 22,13 -4,9Z" />
          <path fill={LAMP_CORE} transform={`translate(98,17) rotate(32) scale(${flare.toFixed(3)},1)`} d="M-4,-6C12,-8 26,-4 38,0C26,4 12,8 -4,6Z" />
          {Array.from({ length: 9 }, (_, i) => {
            const turn = t / 0.5 + i / 9;
            const rnd = seededRandom(`spark-${i}-${Math.floor(turn)}`);
            const u = turn % 1;
            const [vx, vy] = [-70 + rnd() * 150, -90 + rnd() * 70];
            const at = (k: number) => `${(140 + vx * k).toFixed(1)},${(44 + vy * k + 190 * k * k).toFixed(1)}`;
            return <path key={i} d={`M${at(Math.max(0, u - 0.1))}L${at(u)}`} fill="none" stroke={i % 3 ? LAMP : LAMP_CORE} strokeWidth="4" strokeLinecap="round" opacity={(1 - u * u).toFixed(2)} />;
          })}
        </>
      );
    },
  },
  item_thermos_flask: {
    follow: false,
    draw: () => (
      <>
        <path fill={INK} fillRule="evenodd" d="M18,-26H34C46,-26 46,32 34,32H18V22H30C35,22 35,-16 30,-16H18Z" />
        <path fill={INK_SOFT} d="M-22,-30H22L24,-22V52L20,56H-20L-24,52V-22Z" />
        <path fill={INK} d="M-18,-62L-15,-66H15L18,-62L20,-34H-20ZM-24,-36H24V-27H-24ZM-25,44H25V56H-25Z" />
        <path fill={KRAMA} d="M-24,-4H24V12H-24Z" />
      </>
    ),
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
  item_handwritten_page: {
    follow: false,
    draw: () => (
      <g transform="translate(20,-38) rotate(9)">
        <path d="M-34,-50L35,-53L38,46L-31,50Z" fill={PAPER} stroke={INK} strokeWidth="2" />
        <path d="M1,-52L3,48M-33,0L37,-3" stroke="#8FA09A" strokeWidth="1.6" />
        <path fill="none" stroke="#26323A" strokeWidth="2.6" strokeLinecap="round" d="M-25,-38q4,-4 8,0t8,0t8,0t8,0t8,-1M-25,-24q4,-4 8,0t8,0t8,0M-24,-10q4,-4 8,0t8,0t8,0t8,0M-24,10q4,-4 8,0t8,0t8,0t8,0t8,-1M-23,23q4,-4 8,0t8,0t8,0M-23,36q4,-4 8,0t8,0t8,0t8,0" />
      </g>
    ),
  },
  item_straw_broom: {
    follow: false,
    draw: () => (
      <g transform="rotate(-14)">
        <path fill={INK} d={ribbon([[0, -62, 5], [0, 0, 5.5], [2, 96, 6]])} />
        <path fill={INK} d="M-10,88H14L34,172L24,166L18,182L8,170L-2,184L-12,168L-24,178L-30,166Z" />
        <path fill="none" stroke={KRAMA} strokeWidth="3.5" d="M-12,98H16M-15,108H19" />
        <path fill="none" stroke="#4B585F" strokeWidth="2" d="M-8,116L-18,164M2,116V170M10,116L22,160" />
      </g>
    ),
  },
  item_silver_spoon: {
    follow: true,
    draw: () => (
      <>
        <path fill={INK} d={ribbon([[-24, 0, 3.5], [16, 0, 3], [48, 0, 2.8]])} />
        <ellipse cx="64" cy="0" rx="18" ry="11" fill={INK} />
        <ellipse cx="64" cy="0" rx="14" ry="8" fill="#8FA3AB" />
        <ellipse cx="64" cy="1" rx="10" ry="5" fill={INK_SOFT} opacity="0.7" />
      </>
    ),
  },
  item_iron_fireplace_poker: {
    follow: true,
    draw: () => (
      <>
        <path fill={INK} fillRule="evenodd" d="M-44,0C-44,-10 -26,-10 -26,0C-26,10 -44,10 -44,0ZM-38,0C-38,4 -32,4 -32,0C-32,-4 -38,-4 -38,0Z" />
        <path fill={INK} d={ribbon([[-28, 0, 4.5], [60, 0, 4], [174, 0, 4]])} />
        <path fill={INK} d="M170,-4L198,-18L204,-12L182,2L188,15L179,18L170,4Z" />
        <path fill="none" stroke="#8FA3AB" strokeWidth="2.5" strokeLinecap="round" d="M176,-3L199,-15" />
      </>
    ),
  },
  // Quai nằm trong lòng bàn tay, thân treo phía dưới
  item_suitcase: {
    follow: false,
    draw: () => (
      <>
        <path fill={INK} fillRule="evenodd" d="M-24,26V-4C-24,-10 -18,-12 -12,-12H20C26,-12 32,-10 32,-4V26H22V-2H-14V26Z" />
        <path fill={INK} d="M-66,20H74C80,20 84,24 84,30V112C84,118 80,122 74,122H-66C-72,122 -76,118 -76,112V30C-76,24 -72,20 -66,20Z" />
        <path fill={INK_SOFT} d="M-64,30H-44V112H-64ZM-32,30H40V112H-32ZM52,30H72V112H52Z" />
        <path fill="#8FA3AB" d="M-18,18H-6V30H-18ZM14,18H26V30H14Z" />
      </>
    ),
  },
  item_teacup: {
    follow: false,
    draw: (t) => (
      <g transform="translate(16,-8)">
        {[-7, 6].map((x, i) => {
          const sway = Math.sin(t * 1.7 + i * 2) * 5;
          return <path key={x} fill={PAPER} opacity="0.28" d={ribbon([[x, -30, 1], [x + sway, -48, 3.4], [x - sway, -68, 2.6], [x + sway, -88, 0.6]])} />;
        })}
        <path fill={PAPER} fillRule="evenodd" d="M-26,-24H26C26,0 17,16 8,19H-8C-17,16 -26,0 -26,-24ZM22,-16C42,-20 42,8 17,8V2C32,2 32,-12 22,-10Z" />
        <path fill={INK} d="M-28,-27H28V-21H-28ZM-11,17H11V23H-11Z" />
      </g>
    ),
  },
  item_spare_key: {
    follow: true,
    draw: () => (
      <>
        <path fill={INK} fillRule="evenodd" d="M-16,0C-16,-12 6,-12 6,0C6,12 -16,12 -16,0ZM-9,0C-9,4 -3,4 -3,0C-3,-4 -9,-4 -9,0Z" />
        <path fill={INK} d="M4,-3.5H46V3.5H40V11H34V3.5H28V9H22V3.5H4Z" />
        <path fill={KRAMA} d="M10,-1.5H42V1.5H10Z" />
      </>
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
