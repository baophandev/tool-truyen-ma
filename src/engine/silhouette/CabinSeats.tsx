import React from "react";
import type { Cabin, CabinSeat } from "../cabin";
import type { DirectorLightingConfig, FilmToneId } from "../types";
import { CANVAS_WIDTH, GROUND_Y } from "../constants";
import { ribbon } from "./geometry";
import { getPalette, INK, mix } from "./style";

/**
 * DÃY GHẾ TRONG KHOANG XE, nằm cùng lớp với nhân vật nên người ngồi khít vào ghế ở mọi góc máy.
 * Gốc mỗi ghế là gốc của người ngồi trên đó, ghế quay mặt sang phải. Chỗ ngồi tính ở cabin.ts.
 */
export const SEAT_BACK = "M-40,-42C-30,-44 -30,-52 -33,-64L-46,-150C-48,-166 -56,-172 -66,-170C-76,-168 -79,-160 -77,-148L-62,-58C-60,-46 -52,-40 -40,-42Z";
export const SEAT_CUSHION = "M-54,-58H22C34,-58 41,-54 41,-47C41,-39 35,-36 26,-36H-46C-54,-36 -58,-42 -58,-50Z";
/** Chân ghế thấp và hở để thấy sàn xe chạy qua phía dưới */
const LEGS = "M-46,-40H30V-30H-46ZM-40,-34H-27L-30,-7H14L11,-34H24L28,-7H36V0H-52V-7H-44Z";
const HANDLE = ribbon([[-70, -122, 3], [-84, -132, 3.4], [-87, -152, 3.4], [-76, -164, 3]]);
/** Khăn trùm đầu ghế: nét nhận ra xe khách */
const COVER = "M-45,-146L-46,-150C-48,-166 -56,-172 -66,-170C-76,-168 -79,-160 -77,-148L-74,-130Q-60,-125 -43,-133Z";
const ARM = "M-46,-90C-46,-95 -42,-97 -36,-97H10C18,-97 21,-93 21,-88C21,-84 18,-82 13,-82H9L13,-50H4L0,-82H-38C-43,-82 -46,-85 -46,-90Z";

interface Look { lighting: DirectorLightingConfig; tone?: FilmToneId }
const colors = ({ lighting, tone }: Look) => {
  const p = getPalette(lighting.sky_preset, tone);
  return { seat: mix(p.mid, INK, 0.68), dark: mix(p.mid, INK, 0.84), arm: mix(p.mid, INK, 0.5), pale: p.haze, wall: mix(p.mid, INK, 0.78) };
};

/** Tay ghế phía gần máy, vẽ đè lên hông người ngồi để thấy họ ngồi lọt vào trong ghế */
export const SeatArm: React.FC<Look & { flip: number; opacity: number }> = ({ flip, opacity, ...look }) => (
  <path d={ARM} transform={`scale(${flip < 0 ? -1 : 1},1)`} fill={colors(look).arm} opacity={opacity} pointerEvents="none" />
);

export const CabinSeats: React.FC<Look & { seats: CabinSeat[]; cabin?: Cabin }> = ({ seats, cabin, ...look }) => {
  const c = colors(look);
  const right = cabin?.front !== "left";
  return (
    <g pointerEvents="none">
      {/* Vỏ xe phía trước kính lái */}
      {cabin?.walled && cabin.cockpit && (
        <path transform={`translate(${cabin.cockpit.x},${GROUND_Y}) scale(${right ? cabin.cockpit.scale : -cabin.cockpit.scale},${cabin.cockpit.scale})`} d={`M158,400V-118L150,-300L122,-664V-1200H${CANVAS_WIDTH}V400Z`} fill={c.wall} />
      )}
      {seats.map((s) => (
        <g key={s.x} transform={`translate(${s.x},${GROUND_Y}) scale(${s.facing === "left" ? -1 : 1},1)`}>
          <ellipse cx="-10" cy="2" rx="62" ry="7" fill="#020203" opacity="0.42" />
          <path d={LEGS} fill={c.dark} />
          <path d={HANDLE} fill={c.dark} />
          <path d={SEAT_BACK} fill={c.seat} />
          <path d={COVER} fill={c.pale} opacity="0.34" />
          <path d={SEAT_CUSHION} fill={c.seat} />
          <path d="M-52,-58H22C32,-58 39,-55 41,-49C36,-53 30,-54 22,-54H-50Z" fill={c.pale} opacity="0.3" />
          <path d={ARM} fill={c.arm} />
        </g>
      ))}
    </g>
  );
};

/** Dãy ghế trống cho nơi chỉ cần phông, ví dụ ảnh bìa */
export const EMPTY_SEATS: CabinSeat[] = Array.from({ length: 15 }, (_, i) => ({ x: CANVAS_WIDTH / 2 + (i - 7) * 177.5, facing: "right" }));
