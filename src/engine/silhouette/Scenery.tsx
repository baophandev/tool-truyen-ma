import React from "react";
import type { PlaceId, SkyPresetId } from "../types";
import { CANVAS_WIDTH, GROUND_Y } from "../constants";
import { ribbon, seededRandom } from "./geometry";
import { INK, LAMP, LAMP_CORE, mix, outsideColor, type SilhouettePalette } from "./style";

/**
 * TƯỜNG VÀ ĐỒ ĐẠC PHÍA SAU cho từng nơi chốn trong nhà.
 * Toạ độ sân khấu: x 0 đến 1920, sàn ở y = 800. Cửa sổ luôn vẽ ở bên phải; ánh sáng vào từ trái thì cả phòng được lật gương.
 * Đồ ở đây luôn nhạt hơn mực đen của lớp chính, nên người và vật đứng trước vẫn đọc rõ.
 */
export const W0 = -300;
export const W1 = CANVAS_WIDTH + 300;
const F = GROUND_Y;

export interface Win { x: number; y: number; w: number; h: number; style: "grid" | "grille" | "blinds" | "hole" | "slit"; view: "city" | "port" | "trees" | "none" }
/** Cửa lấy sáng của từng phòng. Luồng sáng và vệt nắng trên sàn tính từ đây */
export const WINDOWS: Partial<Record<PlaceId, Win>> = {
  office: { x: 1190, y: 210, w: 420, h: 300, style: "blinds", view: "city" },
  guard_hut: { x: 1150, y: 270, w: 270, h: 210, style: "grid", view: "port" },
  living_room: { x: 1180, y: 220, w: 280, h: 330, style: "grille", view: "trees" },
  bedroom: { x: 1210, y: 230, w: 260, h: 310, style: "grid", view: "city" },
  kitchen: { x: 1170, y: 230, w: 300, h: 210, style: "grid", view: "trees" },
  classroom: { x: 1130, y: 190, w: 300, h: 330, style: "grid", view: "trees" },
  hospital: { x: 1160, y: 170, w: 300, h: 380, style: "grid", view: "city" },
  warehouse: { x: 1080, y: 110, w: 460, h: 170, style: "grille", view: "none" },
  container: { x: 1640, y: 150, w: 66, h: F - 150, style: "slit", view: "none" },
  shop: { x: 1200, y: 250, w: 380, h: 330, style: "grid", view: "city" },
  corridor: { x: 1560, y: 260, w: 120, h: F - 260, style: "slit", view: "none" },
  thatched_house: { x: 1190, y: 320, w: 230, h: 190, style: "hole", view: "trees" },
  temple: { x: 1370, y: 250, w: 170, h: F - 250, style: "slit", view: "none" },
};

interface Tint { line: string; piece: string; deep: string; pale: string }
const R = (x: number, y: number, w: number, h: number) => `M${x},${y}h${w}v${h}h${-w}Z`;
const row = (x0: number, x1: number, step: number, f: (x: number, i: number) => string) => {
  let d = "";
  for (let x = x0, i = 0; x <= x1; x += step, i++) d += f(x, i);
  return d;
};

/* ---------- Đồ đạc: mỗi hàm trả về một chuỗi path, gốc ở góc trái trên trừ khi ghi khác ---------- */
const books = (x: number, y: number, w: number, seed: string, max = 44) => {
  const r = seededRandom(seed);
  let d = "";
  for (let q = x; q < x + w - 8; ) {
    const bw = 7 + r() * 9;
    const bh = max * (0.62 + r() * 0.38);
    if (r() > 0.12) d += r() > 0.88 ? `M${q},${y}l${bh * 0.3},${-bh * 0.92}h${bw}l${-bh * 0.3},${bh * 0.92}Z` : R(q, y - bh, bw - 1.5, bh);
    q += bw;
  }
  return d;
};
const jars = (x: number, y: number, w: number, seed: string) => {
  const r = seededRandom(seed);
  let d = "";
  for (let q = x + 4; q < x + w - 20; ) {
    const k = r();
    const jw = 14 + r() * 12;
    const jh = 24 + r() * 20;
    if (k < 0.45) d += `M${q},${y}v${-jh}h${jw * 0.3}v-7h${jw * 0.4}v7h${jw * 0.3}v${jh}Z`;
    else if (k < 0.8) d += `M${q},${y}v${-jh * 0.6}q0,-8 ${jw * 0.32},-10v-12h${jw * 0.36}v12q${jw * 0.32},2 ${jw * 0.32},10v${jh * 0.6}Z`;
    else d += R(q, y - jh * 0.7, jw + 8, jh * 0.7);
    q += jw + 6 + r() * 9;
  }
  return d;
};
/** Kệ treo tường hoặc kệ đứng: khung và đồ trên từng tầng */
const shelf = (x: number, y: number, w: number, h: number, rows: number, seed: string, fill: typeof books | typeof jars) => {
  let d = R(x, y, 6, h) + R(x + w - 6, y, 6, h);
  for (let i = 0; i <= rows; i++) d += R(x - 3, y + (h / rows) * i - 3, w + 6, 6);
  for (let i = 1; i <= rows; i++) d += fill(x + 9, y + (h / rows) * i - 3, w - 18, `${seed}${i}`);
  return d;
};
const crate = (x: number, w: number, h: number, y = F) => `${R(x, y - h, w, 7)}${R(x, y - 7, w, 7)}${R(x, y - h, 7, h)}${R(x + w - 7, y - h, 7, h)}M${x + 5},${y - h + 5}l6,-2L${x + w - 5},${y - 6}l-6,2Z`;
const frame = (x: number, y: number, w: number, h: number, b = 6) => `${R(x, y, w, h)}M${x + b},${y + b}v${h - 2 * b}h${w - 2 * b}v${-(h - 2 * b)}Z`;
const door = (x: number, w = 150, h = 340) => `${frame(x, F - h, w, h + 20, 12)}${R(x + 18, F - h + 18, w - 36, h * 0.42)}${R(x + 18, F - h * 0.46, w - 36, h * 0.36)}`;
const coat = (x: number, y: number, long = 150) => `M${x - 4},${y - 12}h8v14q34,6 40,30l12,${long * 0.62}l-16,4l-6,${-long * 0.4}l2,${long * 0.7}h-72l2,${-long * 0.7}l-6,${long * 0.4}l-16,-4l12,${-long * 0.62}q6,-24 40,-30Z`;
const plant = (x: number, s = 1) => {
  let d = `M${x - 24 * s},${F}l-6,${-44 * s}h${60 * s}l-6,${44 * s}Z`;
  for (const [dx, dy, r] of [[-58, -120, 7], [-30, -168, 8], [4, -190, 8], [38, -160, 8], [62, -112, 7], [-76, -78, 6], [80, -74, 6]]) d += ribbon([[x, F - 40 * s, 2], [x + dx * 0.5 * s, F + (dy * 0.7 - 20) * s, r * s], [x + dx * s, F + dy * s, 1]], "none");
  return d;
};
const cable = (x0: number, y0: number, x1: number, y1: number, sag = 40) => `M${x0},${y0}Q${(x0 + x1) / 2},${Math.max(y0, y1) + sag} ${x1},${y1}`;
const fan = (x: number, y: number, t: number) => {
  const c = Math.cos(t * 7);
  return `M${x - 3},${y - 90}h6v80h-6ZM${x - 14},${y - 14}h28v16h-28Z${`M${x},${y - 6}l${150 * c},-7v12Z`}${`M${x},${y - 6}l${-150 * c},-7v12Z`}${`M${x},${y - 6}l${110 * Math.sin(t * 7)},-4v9Z`}`;
};
const clock = (x: number, y: number, r = 34) => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0ZM${x - r + 7},${y}a${r - 7},${r - 7} 0 1,1 ${2 * (r - 7)},0a${r - 7},${r - 7} 0 1,1 ${-2 * (r - 7)},0ZM${x - 2},${y - r + 14}h4v${r - 14}l${r * 0.42},${r * 0.3}l-3,4l${-r * 0.42},${-r * 0.3}h-3Z`;

/* ---------- Mảng tường ---------- */
const corrugated = (y0 = -200) => row(W0, W1, 34, (x) => R(x, y0, 13, F - y0 + 30));
const tilesLow = (y: number, s = 46) => row(W0, W1, s, (x) => R(x, y, 2.5, F - y + 26)) + row(y, F, s, (q) => R(W0, q, W1 - W0, 2.5));
const planksWall = (step = 92) => row(W0, W1, step, (x, i) => `M${x},-200h4V${F + 30}h-4Z${i % 3 === 0 ? R(x + 30, 330 + ((i * 71) % 300), 16, 3) : ""}`);
/** Vệt ố và mảng vữa bong: phá mặt tường phẳng */
const stains = (seed: string, n: number, yMax = 700) => {
  const r = seededRandom(seed);
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = W0 + r() * (W1 - W0);
    const y = 60 + r() * yMax;
    const w = 40 + r() * 110;
    const h = 14 + r() * 46;
    d += `M${x},${y}q${w * 0.2},${-h} ${w * 0.5},${-h * 0.7}q${w * 0.4},${-h * 0.2} ${w * 0.5},${h * 0.5}q${w * 0.1},${h * 0.9} ${-w * 0.35},${h * 0.8}q${-w * 0.3},${h * 0.5} ${-w * 0.65},${-h * 0.6}Z`;
  }
  return d;
};

const Tube: React.FC<{ x: number; y: number; w?: number; lit: number; c: Tint }> = ({ x, y, w = 260, lit, c }) => (
  <g>
    {lit > 0.02 && <ellipse cx={x} cy={y + 30} rx={w * 2.1} ry="330" fill="url(#sil-glow-cold)" opacity={0.62 * lit} />}
    <path fill={c.deep} d={`${R(x - w / 2 - 12, y - 16, w + 24, 12)}${R(x - w / 2 + 20, y - 320, 3, 306)}${R(x + w / 2 - 22, y - 320, 3, 306)}`} />
    <rect x={x - w / 2} y={y - 4} width={w} height="9" rx="4" fill={lit > 0.3 ? "#EAF5F3" : c.piece} opacity={0.35 + 0.65 * lit} />
  </g>
);
const Pendant: React.FC<{ x: number; y: number; lit: number; c: Tint; r?: number }> = ({ x, y, lit, c, r = 300 }) => (
  <g>
    {lit > 0.02 && <circle cx={x} cy={y + 10} r={r} fill="url(#sil-glow)" opacity={0.6 * lit} />}
    <path fill={c.deep} d={`${R(x - 1.5, y - 500, 3, 470)}M${x - 12},${y - 32}h24l34,34h-92Z`} />
    <ellipse cx={x} cy={y + 5} rx="13" ry="8" fill={lit > 0.3 ? LAMP_CORE : c.piece} />
  </g>
);

const View: React.FC<{ win: Win; sky: SkyPresetId; dark: string }> = ({ win: { x, y, w, h, view }, sky, dark }) => {
  const far = mix(outsideColor(sky), dark, 0.42);
  const near = mix(outsideColor(sky), dark, 0.68);
  const b = y + h;
  const r = seededRandom(`view-${view}`);
  if (view === "city") return (
    <>
      <path fill={far} d={row(x, x + w, 46, (q) => R(q, b - 60 - r() * h * 0.45, 44, h))} />
      <path fill={near} d={row(x - 20, x + w, 78, (q) => R(q, b - 26 - r() * h * 0.3, 70, h))} />
      <path fill={LAMP} opacity="0.85" d={row(x + 14, x + w - 20, 61, (q, i) => R(q, b - 20 - ((i * 37) % 50), 7, 9))} />
    </>
  );
  if (view === "port") return (
    <>
      <path fill={far} d={`${R(x + w * 0.6, b - h * 0.8, 7, h)}${R(x + w * 0.84, b - h * 0.8, 7, h)}${R(x + w * 0.2, b - h * 0.8, w * 0.8, 8)}M${x + w * 0.62},${b - h * 0.8}L${x + w * 0.74},${b - h * 0.97}L${x + w * 0.86},${b - h * 0.8}h-5L${x + w * 0.74},${b - h * 0.92}L${x + w * 0.65},${b - h * 0.8}Z${R(x + w * 0.34, b - h * 0.78, 2, h * 0.3)}`} />
      <path fill={near} d={`${R(x, b - 44, w * 0.42, 60)}${R(x + w * 0.1, b - 76, w * 0.3, 30)}${R(x + w * 0.5, b - 34, w * 0.6, 60)}`} />
    </>
  );
  if (view === "trees") return (
    <>
      <path fill={far} d={`M${x},${b}${row(x, x + w, 34, (q) => `Q${q + 17},${b - h * (0.35 + r() * 0.25)} ${q + 34},${b - h * (0.24 + r() * 0.1)}`)}V${b + 40}H${x}Z`} />
      <path fill={near} d={ribbon([[x + w * 0.86, b + 10, 9], [x + w * 0.8, y + h * 0.4, 6], [x + w * 0.9, y - 10, 4]], "none") + ribbon([[x + w * 0.81, y + h * 0.5, 4], [x + w * 0.55, y + h * 0.24, 2.6], [x + w * 0.4, y + h * 0.2, 1]], "none") + ribbon([[x + w * 0.62, y + h * 0.3, 2.4], [x + w * 0.52, y + h * 0.06, 1]], "none")} />
    </>
  );
  return null;
};

/** Nước mưa chảy trên kính */
const GlassRain: React.FC<{ win: Win; time: number }> = ({ win: { x, y, w, h }, time }) => {
  const n = Math.round(w / 13);
  return (
    <g stroke="#EAF4F6" strokeLinecap="round" fill="none">
      {Array.from({ length: n }, (_, i) => {
        const q = x + 6 + ((i * 97) % (w - 12));
        const speed = 40 + ((i * 53) % 110);
        const at = ((time * speed + i * 71) % (h + 60)) - 30;
        const len = 16 + ((i * 29) % 34);
        return <path key={i} strokeWidth={1.4 + (i % 3) * 0.7} opacity={0.34 + (i % 4) * 0.09} d={`M${q},${y + at}q${((i % 3) - 1) * 4},${len / 2} 0,${len}`} />;
      })}
      {Array.from({ length: n }, (_, i) => <circle key={`d${i}`} cx={x + ((i * 61) % w)} cy={y + ((i * 137) % h)} r={1.6 + (i % 3)} fill="#EAF4F6" stroke="none" opacity="0.3" />)}
    </g>
  );
};

/** Khung cửa sổ có hai cánh mở hẳn vào phòng và một tấm rèm mỏng bị gió thổi */
const OpenSashes: React.FC<{ win: Win; c: Tint; time: number }> = ({ win: { x, y, w, h }, c, time }) => {
  const sash = (at: number, dir: 1 | -1) => {
    const [a, b] = [at + dir * 12, at + dir * w * 0.42];
    const [n, f] = [a + dir * 13, b - dir * 13];
    const pane = (k0: number, k1: number) => `M${n},${y + h * k0}L${f},${y - 20 + (h + 40) * k0}V${y - 20 + (h + 40) * k1}L${n},${y + h * k1}Z`;
    return `M${a},${y - 12}L${b},${y - 38}V${y + h + 34}L${a},${y + h + 12}Z${pane(0.05, 0.36)}${pane(0.41, 0.94)}`;
  };
  const blow = Math.sin(time * 1.4) * 22 + Math.sin(time * 3.1) * 9;
  return (
    <>
      <path fill={c.deep} d={`${frame(x - 12, y - 12, w + 24, h + 24, 13)}${R(x - 22, y + h + 10, w + 44, 12)}`} />
      <path fill={c.deep} fillRule="evenodd" d={sash(x, -1) + sash(x + w, 1)} />
      <path fill={c.pale} opacity="0.8" d={`M${x + 4},${y}H${x + w * 0.4}C${x + w * 0.34},${y + h * 0.3} ${x + w * 0.16 - blow},${y + h * 0.55} ${x - w * 0.14 - blow * 1.6},${y + h * 0.98}C${x - w * 0.2 - blow},${y + h * 0.8} ${x - w * 0.1 - blow * 0.6},${y + h * 0.55} ${x + 4},${y + h * 0.3}Z`} />
    </>
  );
};

const WindowPane: React.FC<{ win: Win; sky: SkyPresetId; c: Tint; time: number; rain: boolean; flash: number; id: string; /** Hai cánh mở hẳn vào phòng, rèm bay */ open?: boolean }> = ({ win, sky, c, time, rain, flash, id, open }) => {
  const { x, y, w, h } = win;
  const style = open && win.style !== "slit" && win.style !== "hole" ? "open" : win.style;
  const out = outsideColor(sky);
  if (style === "slit") return (
    <>
      <ellipse cx={x + w / 2} cy={y + h * 0.5} rx={w * 4.5} ry={h * 0.62} fill="url(#sil-key-glow)" opacity="0.75" />
      <path fill={out} opacity="0.92" d={R(x, y, w, h)} />
      <path fill="#F4FAFB" opacity={0.25 + flash} d={R(x + w * 0.2, y, w * 0.6, h)} />
    </>
  );
  const night = sky !== "clear_day" && sky !== "golden_sunset" && sky !== "morning_dawn";
  return (
    <>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.5} ry={h * 1.35} fill="url(#sil-key-glow)" opacity="0.8" />
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={night ? mix(out, "#0C1820", 0.22) : out} />
        <rect x={x} y={y + h * 0.45} width={w} height={h * 0.55} fill={mix(out, "#FFFFFF", 0.25)} opacity="0.45" />
        <View win={win} sky={sky} dark={c.deep} />
        {rain && <GlassRain win={win} time={time} />}
        {flash > 0 && <rect x={x} y={y} width={w} height={h} fill="#F4FAFF" opacity={flash} />}
        {style === "blinds" && <path fill={c.deep} d={row(y, y + h, 15, (q) => R(x, q, w, 7))} />}
        {style === "grille" && <path fill={c.deep} d={row(x + 22, x + w, 26, (q) => R(q, y, 3.5, h)) + R(x, y + h * 0.3, w, 4) + R(x, y + h * 0.7, w, 4)} />}
      </g>
      {style === "open" ? (
        <OpenSashes win={win} c={c} time={time} />
      ) : style === "hole" ? (
        <path fill={c.deep} d={`${frame(x - 9, y - 9, w + 18, h + 18, 10)}${row(x + 30, x + w - 10, 38, (q) => R(q, y, 7, h))}`} />
      ) : (
        <path fill={c.deep} d={`${frame(x - 12, y - 12, w + 24, h + 24, 13)}${R(x - 22, y + h + 10, w + 44, 12)}${style === "blinds" ? R(x - 16, y - 24, w + 32, 16) : `${R(x + w / 2 - 4, y, 8, h)}${R(x, y + h * 0.36, w, 7)}`}`} />
      )}
    </>
  );
};

interface RoomProps { place: PlaceId; p: SilhouettePalette; t: number; lit: number }

/** Phần tĩnh của từng phòng: [mảng tường nhạt, đồ đạc, đồ sẫm gần máy hơn] */
const ROOMS: Partial<Record<PlaceId, { wall: string; piece: string; deep: string; pale?: string }>> = {
  office: {
    wall: stains("office", 7) + row(W0, W1, 300, (x) => R(x, -200, 4, F)) ,
    piece: `${R(W0, F - 28, W1 - W0, 40)}${R(W0, F - 270, W1 - W0, 7)}${frame(150, 230, 300, 190, 9)}${R(1700, F - 420, 240, 420)}${clock(610, 210)}${R(W0, 40, W1 - W0, 14)}`,
    deep: `${shelf(1706, F - 410, 226, 404, 5, "of", books)}${shelf(-250, F - 360, 330, 354, 4, "of2", books)}${plant(1080, 0.8)}M770,${F}v-120h76v120ZM780,${F - 124}v-14q-8,-6 -8,-22v-34q0,-14 14,-14h44q14,0 14,14v34q0,16 -8,22v14Z`,
    pale: `${R(176, 256, 58, 74)}${R(250, 262, 74, 50)}${R(342, 252, 70, 88)}${R(186, 344, 76, 52)}${R(282, 330, 46, 64)}${R(344, 356, 66, 40)}`,
  },
  guard_hut: {
    wall: corrugated(),
    piece: `${R(W0, 372, W1 - W0, 12)}${R(W0, 90, W1 - W0, 18)}${R(W0, F - 22, W1 - W0, 30)}${R(-60, -200, 22, F + 200)}${R(985, -200, 22, F + 200)}${R(1860, -200, 22, F + 200)}${frame(478, 236, 118, 150, 6)}`,
    deep: `${shelf(120, 236, 300, 150, 2, "hut", jars)}${coat(720, 330, 170)}${R(660, 312, 220, 9)}M796,300a30,26 0 0,1 60,0h10v7h-80v-7ZM802,321h4v26l9,96l-7,26h-4l-7,-26l5,-96Z${R(1540, 250, 130, 9)}${row(1552, 1660, 20, (x, i) => `M${x},258h3v${16 + (i % 3) * 9}h-3Zm-4,${16 + (i % 3) * 9}h11v12h-11Z`)}${R(1530, 420, 150, 200)}${R(1590, -200, 6, 620)}${R(1614, -200, 6, 620)}${crate(1720, 150, 116)}${crate(1744, 104, 78, F - 116)}M-40,${F}v-150q0,-12 14,-12h64q14,0 14,12v150ZM60,${F}v-120q0,-10 12,-10h52q12,0 12,10v120Z`,
    pale: `${R(488, 246, 98, 46)}${row(490, 580, 17, (x) => R(x, 300, 11, 9) + R(x, 317, 11, 9) + R(x, 334, 11, 9) + R(x, 351, 11, 9))}`,
  },
  living_room: {
    wall: stains("living", 13) + R(W0, F - 250, W1 - W0, 6),
    piece: `${R(W0, F - 26, W1 - W0, 38)}${R(W0, 66, W1 - W0, 12)}${frame(230, 230, 96, 122, 8)}${frame(346, 206, 118, 150, 9)}${frame(250, 372, 80, 62, 7)}${clock(880, 226, 38)}${R(866, 268, 28, 86)}`,
    deep: `${R(1680, F - 330, 230, 330)}${R(1666, F - 344, 258, 16)}M1700,${F - 344}v-30q0,-9 9,-9h84q9,0 9,9v30ZM1826,${F - 344}q-8,-34 6,-50v-14h20v14q14,16 6,50Z${R(60, F - 150, 250, 14)}${R(40, F - 96, 290, 58)}M40,${F - 200}h18v164h-18ZM312,${F - 150}h18v114h-18Z${R(52, F - 40, 10, 40)}${R(310, F - 40, 10, 40)}${plant(1030, 0.9)}M1130,190H1510v9H1130ZM1140,196h48q-6,190 -30,390h-26q14,-210 8,-390ZM1452,196h48q-6,180 8,390h-26q-24,-200 -30,-390Z`,
    pale: `${R(247, 247, 62, 88)}${R(364, 224, 82, 114)}${R(1694, F - 306, 94, 130)}${R(1802, F - 306, 94, 130)}`,
  },
  bedroom: {
    wall: planksWall(118),
    piece: `${R(W0, F - 24, W1 - W0, 36)}${frame(420, 220, 170, 120, 8)}${frame(620, 250, 74, 94, 6)}${R(W0, 70, W1 - W0, 10)}`,
    deep: `${R(1640, F - 440, 240, 440)}${R(1624, F - 456, 272, 18)}M-120,${F}v-210h14v90h380v-34h14v154h-14v-50H-106v50ZM-100,${F - 128}q30,-34 90,-26q34,-14 60,8h220v24H-100ZM300,${F - 96}h96v10h-96ZM308,${F - 88}h8v88h-8ZM380,${F - 88}h8v88h-8Z${R(346, F - 134, 5, 40)}M326,${F - 128}l10,-36h26l10,36ZM1150,196H1530v10H1150ZM1164,204h64q-2,200 -26,410h-44q14,-220 6,-410ZM1452,204h64q-8,190 6,410h-44q-24,-210 -26,-410Z${frame(880, 250, 130, 210, 9)}${R(860, 470, 170, 9)}${jars(872, 470, 140, "bed")}`,
    pale: `${R(1756, F - 420, 5, 400)}`,
  },
  kitchen: {
    wall: tilesLow(F - 360),
    piece: `${R(W0, F - 366, W1 - W0, 8)}${R(W0, F - 22, W1 - W0, 34)}${R(120, 190, 480, 170)}${R(1530, 180, 380, 170)}`,
    deep: `${R(-300, F - 172, 960, 16)}${R(-290, F - 158, 940, 158)}${R(1040, F - 172, 700, 16)}${R(1050, F - 158, 680, 158)}${jars(150, 358, 420, "k1")}${jars(1060, F - 172, 330, "k2")}${jars(-200, F - 172, 300, "k3")}M430,${F - 172}v-52h108v52ZM420,${F - 226}h128v8h-128ZM474,${F - 236}h20v12h-20ZM1450,${F - 172}q-4,-50 30,-56h40q34,6 30,56ZM1552,${F - 212}l34,-14v8l-32,22Z${R(690, 330, 260, 6)}${[712, 760, 806, 858, 908].map((x, i) => (i % 2 ? `M${x},336h4v44q16,4 16,22a18,18 0 1,1 -36,0q0,-18 16,-22Z` : `M${x},336h5v74h-5ZM${x - 9},410h23v30q-11,12 -23,0Z`)).join("")}${R(1780, F - 420, 190, 420)}`,
    pale: `${row(150, 560, 112, (x) => frame(x, 206, 98, 138, 4))}${R(1792, F - 262, 160, 4)}${R(1800, F - 340, 6, 60)}`,
  },
  classroom: {
    wall: R(W0, F - 260, W1 - W0, 272) + stains("class", 5, 380),
    piece: `${R(W0, F - 24, W1 - W0, 36)}${frame(180, 210, 690, 270, 13)}${R(160, 480, 730, 12)}${clock(530, 140, 32)}${frame(1580, 240, 150, 200, 7)}${frame(1770, 260, 120, 150, 7)}`,
    deep: `${R(193, 223, 664, 244)}${[60, 330, 600, 1020, 1290, 1560, 1830].map((x) => `${R(x - 90, F - 98, 180, 11)}${R(x - 80, F - 90, 8, 90)}${R(x + 72, F - 90, 8, 90)}${R(x - 74, F - 62, 148, 5)}M${x + 60},${F - 130}h8v130h-8ZM${x + 10},${F - 60}h56v7h-56Z`).join("")}`,
    pale: `M240,290q40,-20 80,0t80,0t60,2v4q-30,10 -60,0t-80,0t-80,-2ZM240,340q30,-16 70,0t80,0v4q-40,12 -80,0t-70,0ZM600,300h150v3h-150ZM600,300l70,90l80,-90l-3,-2l-77,86l-68,-87ZM1596,258h118v80h-118ZM1784,276h92v60h-92Z`,
  },
  hospital: {
    wall: R(W0, F - 300, W1 - W0, 312),
    piece: `${R(W0, F - 306, W1 - W0, 9)}${R(W0, F - 26, W1 - W0, 38)}${R(W0, 130, W1 - W0, 8)}`,
    deep: `M40,138H1000v7H40ZM60,142h190q-14,240 6,500h-34q-10,-60 -26,0h-30q-8,-60 -26,0h-34q-10,-60 -24,0h-36q20,-260 14,-500ZM820,${F}v-6h32v-350h-26q-10,0 -10,10h-5q0,-15 15,-15h62q15,0 15,15h-5q0,-10 -10,-10h-28v350h32v6ZM808,${F - 340}h22v44q-11,14 -22,0ZM904,${F - 340}h22v44q-11,14 -22,0Z${R(1600, F - 130, 260, 14)}${R(1606, F - 190, 9, 190)}${R(1846, F - 160, 9, 160)}${R(1610, F - 78, 240, 7)}M1616,${F - 130}q20,-26 64,-20h170v22h-234Z${R(300, F - 100, 130, 8)}${R(306, F - 94, 6, 94)}${R(418, F - 94, 6, 94)}${R(306, F - 50, 118, 6)}${jars(306, F - 100, 118, "hos")}`,
    pale: `M1696,246h26v26h26v26h-26v26h-26v-26h-26v-26h26Z`,
  },
  warehouse: {
    wall: corrugated() ,
    piece: `${R(W0, 44, W1 - W0, 16)}${R(W0, 330, W1 - W0, 14)}${row(W0, W1, 220, (x) => `M${x},60L${x + 110},${-40}L${x + 220},60h-10L${x + 110},${-28}L${x + 10},60Z`)}${[80, 700, 1640].map((x) => R(x, -200, 34, F + 220)).join("")}${R(W0, F - 18, W1 - W0, 26)}`,
    deep: `${shelf(200, F - 450, 440, 450, 3, "wh", (x: number, y: number, w: number, s: string) => { const r = seededRandom(s); let d = ""; for (let q = x; q < x + w - 50; ) { const b = 50 + r() * 60; d += R(q, y - 50 - r() * 60, b, 110); q += b + 8; } return d; })}${crate(840, 170, 150)}${crate(870, 120, 100, F - 150)}${crate(1420, 190, 170)}${crate(1625, 150, 120)}${crate(1450, 130, 110, F - 170)}M-160,${F}v-190h110v190ZM-30,${F}v-190h110v190Z${R(1010, 44, 5, 300)}M1000,340h25l6,22q-18,44 -36,8l12,-4q8,14 12,-8h-12Z`,
  },
  container: {
    wall: row(W0, W1, 78, (x) => `M${x},-200h30l10,${F + 230}h-50Z`),
    piece: `${R(W0, -200, W1 - W0, 330)}${R(W0, F - 26, W1 - W0, 40)}`,
    deep: `${R(1490, 130, 12, F - 130)}${R(1560, 130, 10, F - 130)}${R(1770, 130, 12, F - 130)}${R(1470, 116, 340, 20)}${R(1546, 420, 38, 60)}${crate(120, 210, 180)}${crate(150, 150, 110, F - 180)}${crate(350, 140, 110)}${crate(-140, 220, 260)}M520,${F}q-8,-60 40,-66q50,-22 84,8q40,6 34,58Z`,
  },
  shop: {
    wall: R(W0, F - 280, W1 - W0, 292),
    piece: `${R(W0, 90, W1 - W0, 12)}${R(W0, F - 24, W1 - W0, 34)}`,
    deep: `${shelf(80, 200, 470, 380, 4, "s1", jars)}${shelf(590, 200, 360, 380, 4, "s2", jars)}${shelf(1660, 220, 280, 560, 5, "s3", jars)}${R(-200, F - 150, 700, 14)}${R(-190, F - 138, 680, 138)}${[640, 700, 770, 830].map((x, i) => `${R(x, 96, 3, 40 + i * 9)}M${x - 14},${136 + i * 9}h31l5,50h-41Z`).join("")}M980,${F}v-120q0,-14 20,-14h40q20,0 20,14v120Z`,
    pale: row(110, 460, 88, (x) => R(x, F - 120, 66, 90)),
  },
  corridor: {
    wall: R(W0, F - 260, W1 - W0, 272),
    piece: `${R(W0, F - 266, W1 - W0, 8)}${R(W0, F - 24, W1 - W0, 36)}${R(W0, 110, W1 - W0, 14)}`,
    deep: `${plant(760, 0.9)}${R(300, F - 360, 80, 110)}${R(324, 124, 6, 316)}M1700,${F}v-84q0,-20 20,-20h20q20,0 20,20v84Z${R(1722, F - 120, 16, 18)}`,
    pale: `${R(312, F - 346, 56, 82)}`,
  },
  thatched_house: {
    wall: row(W0, W1, 30, (x) => R(x, -200, 6, F + 230)) + row(300, F, 130, (y) => R(W0, y, W1 - W0, 8)),
    piece: `M${W0},60L960,-90L${W1},60V170L960,30L${W0},170Z${[230, 1690].map((x) => R(x, 20, 34, F)).join("")}${R(W0, 176, W1 - W0, 18)}`,
    deep: `${row(330, 880, 110, (x, i) => (i % 3 === 0 ? `${R(x, 190, 3, 60)}M${x - 46},300q46,-64 94,0Z` : i % 3 === 1 ? `${R(x, 190, 3, 50)}M${x - 30},240h64q4,56 -20,64h-24q-24,-8 -20,-64Z` : `${R(x - 2, 194, 6, 180)}M${x - 4},374q-40,6 -44,30q34,-8 52,-16Z`))}M60,${F}q-46,-60 -4,-124h84q42,64 -4,124ZM${70},${F - 134}h64v12h-64ZM-90,${F}q-36,-46 -2,-92h66q34,46 -2,92Z${R(420, F - 96, 330, 13)}${R(436, F - 86, 11, 86)}${R(724, F - 86, 11, 86)}${R(1500, F - 330, 8, 330)}${R(1530, F - 350, 7, 350)}M1470,${F - 330}h40v10l-40,24ZM1526,${F - 360}h44q4,16 -8,26h-36ZM1760,${F}q-14,-130 40,-190q60,50 44,190Z`,
  },
  temple: {
    wall: stains("temple", 6),
    piece: `${R(W0, 40, W1 - W0, 66)}${R(W0, 124, W1 - W0, 14)}${[110, 620, 1180, 1690].map((x) => `${R(x - 30, 106, 60, F - 130)}${R(x - 44, F - 26, 88, 46)}`).join("")}${R(W0, F - 14, W1 - W0, 22)}`,
    deep: `M330,${F}v-120h60v-60h50v-52h-14l34,-42h40l34,42h-14v52h50v60h60v120ZM466,${F - 274}q-20,-44 8,-60q-10,-34 26,-36q36,2 26,36q28,16 8,60Z${[230, 760].map((x) => `${R(x - 24, 150, 48, 300)}M${x - 34},144h68v10h-68ZM${x - 34},448h68v10h-68Z`).join("")}${[900, 1290].map((x) => `${R(x - 1.5, 106, 3, 90)}M${x - 20},196h40l14,20v44l-14,20h-40l-14,-20v-44Z${R(x - 10, 280, 20, 34)}`).join("")}`,
    pale: `${[230, 760].map((x) => row(186, 420, 44, (y) => `M${x - 9},${y}h18v4h-7v8h9v4h-9v12h-4v-12h-9v-4h9v-8h-7Z`)).join("")}`,
  },
};

/** Cửa ra vào vẽ sẵn trên tường. Tách riêng để nhường chỗ khi cảnh có cánh cửa thật ở đó */
export const BACKDROP_DOORS: Partial<Record<PlaceId, { x: number; w: number; h: number; piece?: string; pale?: string }[]>> = {
  living_room: [{ x: 560, w: 160, h: 350 }],
  hospital: [{ x: 500, w: 170, h: 370, piece: R(538, 368, 94, 26), pale: R(520, 440, 60, 110) }],
  corridor: [80, 480, 880, 1280].map((x) => ({ x, w: 150, h: 340, pale: R(x + 56, 440, 38, 20) })),
};

const RoomShapes: React.FC<{ place: PlaceId; c: Tint }> = React.memo(({ place, c }) => {
  const r = ROOMS[place];
  if (!r) return null;
  return (
    <>
      <path d={r.wall} fill={c.line} opacity="0.42" />
      <path d={r.piece} fill={c.piece} />
    </>
  );
}, (a, b) => a.place === b.place && a.c.piece === b.c.piece);
const RoomNear: React.FC<{ place: PlaceId; c: Tint }> = React.memo(({ place, c }) => {
  const r = ROOMS[place];
  if (!r) return null;
  return (
    <>
      <path d={r.deep} fill={c.deep} />
      {r.pale && <path d={r.pale} fill={c.pale} opacity="0.5" />}
    </>
  );
}, (a, b) => a.place === b.place && a.c.deep === b.c.deep);

export const roomTint = (p: SilhouettePalette): Tint => ({ line: p.mid, piece: mix(p.mid, INK, 0.1), deep: mix(p.mid, INK, 0.5), pale: p.haze });

/** Thứ có đèn hoặc chuyển động trong phòng */
const RoomLive: React.FC<RoomProps & { c: Tint; yielded?: ReadonlySet<string> }> = ({ place, t, lit, c, yielded }) => {
  const lamp = !yielded?.has("lamp");
  const blades = !yielded?.has("fan");
  switch (place) {
    case "office": return lamp ? <Tube x={760} y={96} lit={lit} c={c} /> : null;
    case "guard_hut": return lamp ? <Tube x={800} y={150} w={210} lit={lit} c={c} /> : null;
    case "classroom": return <>{lamp && <Tube x={420} y={70} lit={lit * 0.8} c={c} />}{blades && <path fill={c.deep} d={fan(1010, 100, t)} />}</>;
    case "hospital": return lamp ? <Tube x={760} y={80} w={320} lit={lit} c={c} /> : null;
    case "living_room": return blades ? <path fill={c.deep} d={fan(800, 110, t * 0.5)} /> : null;
    case "shop": return <><Pendant x={420} y={150} lit={lit * 0.9} c={c} /><Pendant x={1080} y={170} lit={lit * 0.9} c={c} /></>;
    case "kitchen": return <Pendant x={800} y={170} lit={lit * 0.9} c={c} />;
    case "corridor": return <>{[330, 730, 1130].map((x) => <Pendant key={x} x={x} y={158} lit={lit * 0.75} c={c} r={230} />)}</>;
    case "temple": return <g opacity={0.35 + 0.65 * lit}>{[900, 1290].map((x) => <g key={x}><circle cx={x} cy="238" r="190" fill="url(#sil-glow)" opacity={0.6 + Math.sin(t * 3 + x) * 0.05} /><path fill={LAMP} opacity="0.8" d={`M${x - 16},206h32l9,14v36l-9,14h-32l-9,-14v-36Z`} /><path fill={c.deep} d={R(x - 2, 206, 4, 64)} /></g>)}</g>;
    default: return null;
  }
};

/** Khoang xe: cửa sổ có cảnh đêm trôi qua */
const Cabin: React.FC<{ sky: SkyPresetId; c: Tint; t: number; rain: boolean; /** Xe chạy về phía nào, tính trong phòng chưa lật gương */ ahead: 1 | -1 }> = ({ sky, c, t, rain, ahead }) => {
  const xs = [-240, 140, 520, 900, 1280, 1660];
  const out = outsideColor(sky);
  const shift = (((t * 620 * ahead) % 700) + 700) % 700;
  return (
    <>
      <clipPath id="set-cabin"><path d={xs.map((x) => R(x, 250, 320, 250)).join("")} /></clipPath>
      <g clipPath="url(#set-cabin)">
        <rect x={W0} y="250" width={W1 - W0} height="250" fill={mix(out, "#0C1820", 0.35)} />
        <path fill={mix(out, c.deep, 0.5)} d={`M${W0},500V420${row(W0, W1, 160, (x) => `Q${x + 80},${360 + ((((x - W0) / 160) * 37) % 50)} ${x + 160},420`)}V500Z`} transform={`translate(${-((((t * 40 * ahead) % 160) + 160) % 160)},0)`} />
        {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${W1 + 100 - shift - i * 700 + 700},0)`}><path fill={c.deep} d={R(0, 250, 12, 250)} /><circle cx="6" cy="300" r="120" fill="url(#sil-glow)" /></g>)}
        {rain && xs.map((x) => <GlassRain key={x} win={{ x, y: 250, w: 320, h: 250, style: "grid", view: "none" }} time={t} />)}
      </g>
      <path fill={c.piece} d={xs.map((x) => frame(x - 14, 236, 348, 278, 15)).join("") + R(W0, 120, W1 - W0, 16) + R(W0, F - 22, W1 - W0, 34)} />
      <path fill={c.deep} d={row(W0 + 60, W1, 190, (x) => `${R(x, 136, 4, 44)}M${x - 12},180h28l6,30h-40ZM${x - 4},186l-5,18h22l-5,-18Z`)} />
    </>
  );
};

/** Toàn bộ phía sau của một căn phòng. `flip`: ánh sáng vào từ bên trái. */
export const Room: React.FC<{ place: PlaceId; sky: SkyPresetId; p: SilhouettePalette; time: number; lit: number; rain: boolean; flash: number; flip: boolean; /** Đầu xe ở phía nào của khung hình, chỉ cho khoang xe */ front?: "left" | "right"; /** Thứ của phông không vẽ nữa vì cảnh đã có món đó, xem hangings.ts */ yielded?: ReadonlySet<string> }> = ({ place, sky, p, time, lit, rain, flash, flip, front = "right", yielded }) => {
  const c = roomTint(p);
  const doors = BACKDROP_DOORS[place]?.filter((_, i) => !yielded?.has(`door${i}`)) ?? [];
  const win = WINDOWS[place];
  return (
    <g transform={flip ? `translate(${CANVAS_WIDTH},0) scale(-1,1)` : undefined}>
      <RoomShapes place={place} c={c} />
      {doors.map((d) => <path key={d.x} fill={c.piece} d={door(d.x, d.w, d.h) + (d.piece ?? "")} />)}
      {place === "vehicle" && <Cabin sky={sky} c={c} t={time} rain={rain} ahead={(front === "right") !== flip ? 1 : -1} />}
      {win && <WindowPane win={win} sky={sky} c={c} time={time} rain={rain} flash={flash} id={`set-win-${place}`} open={yielded?.has("window")} />}
      <RoomNear place={place} c={c} />
      {doors.map((d) => d.pale && <path key={d.x} fill={c.pale} opacity="0.5" d={d.pale} />)}
      <RoomLive place={place} p={p} t={time} lit={lit} c={c} yielded={yielded} />
      {/* Chân tường chìm vào bóng, đỉnh tường tối dần: căn phòng có chiều cao */}
      <rect x={W0 - 300} y={-300} width={W1 - W0 + 600} height="620" fill="url(#sil-set-top)" />
      <rect x={W0 - 300} y={F - 200} width={W1 - W0 + 600} height="240" fill="url(#sil-set-foot)" />
      {place === "corridor" && <path d={cable(W0, 60, W1, 70, 24)} fill="none" stroke={c.deep} strokeWidth="4" />}
    </g>
  );
};
