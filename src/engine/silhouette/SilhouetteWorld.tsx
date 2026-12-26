import React, { useMemo } from "react";
import type { DirectorLightingConfig, FilmToneId, PlaceId } from "../types";
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from "../constants";
import { seededRandom } from "./geometry";
import { PLACES } from "../places";
import { pine } from "./Buildings";
import { Room, W0, W1 } from "./Scenery";
import { flashAt, getPalette, INK, isIndoor, LAMP, LAMP_CORE, mix } from "./style";

/**
 * NỀN NHIỀU LỚP: trời → dãy xa (mờ, gần màu sương) → sương → dãy giữa → sương → mặt đất.
 * Lớp càng xa càng sáng và nhạt, nhờ vậy bóng đen ở lớp chính luôn tách khỏi nền.
 */
const box = (x: number, y: number, w: number, h: number) => `M${x},${y}h${w}v${h}h${-w}Z`;
const BASE = GROUND_Y + 40;

/** Mảng tường của từng căn: [trái, đỉnh tường, rộng]. Ô đèn sáng chỉ được nằm trong những mảng này */
type Wall = [number, number, number];

function cityRow(rand: () => number, min: number, max: number, walls?: Wall[]): string {
  let d = "";
  for (let x = W0; x < W1; ) {
    const w = 110 + rand() * 100;
    const y = GROUND_Y + 20 - (min + rand() * (max - min));
    const kind = rand();
    walls?.push([x, y, w]);
    d += `M${x},${BASE}V${y}`;
    d += kind < 0.42 ? `L${x + w / 2},${y - 46}L${x + w + 6},${y}` : kind < 0.6 ? `h${w * 0.6}v-34h${w * 0.4}` : `h${w}`;
    d += `V${BASE}Z`;
    if (kind > 0.62) d += `M${x + 30},${y}v-58h3v58ZM${x + 18},${y - 50}h27v3h-27ZM${x + 22},${y - 38}h19v3h-19Z`;
    if (kind > 0.84) d += `M${x + w - 46},${y}v-34h34v34Z`;
    x += w;
  }
  return d;
}

function treeRow(rand: () => number, base: number, amp: number, palms: boolean): string {
  let d = `M${W0},${BASE}V${GROUND_Y - base}`;
  for (let x = W0; x < W1; ) {
    // Mỗi cây là một cụm lá cao thấp khác nhau, viền gồm vài nhánh nhỏ chứ không tròn đều
    const w = 26 + rand() * 58;
    const crown = base + (Math.sin(x * 0.011) * 0.5 + 0.5) * amp + rand() * amp * 0.5;
    d += `Q${x + w * 0.4},${GROUND_Y - crown - amp * 0.35} ${x + w},${GROUND_Y - crown + amp * 0.12}`;
    x += w;
  }
  d += `V${BASE}Z`;
  if (palms) {
    for (let x = W0 + 80; x < W1; x += 240 + rand() * 300) {
      const h = base + amp + 60 + rand() * 90;
      const y = GROUND_Y - h;
      const l = rand() * 26 - 13;
      d += `M${x - 5},${GROUND_Y}Q${x + l},${y + h / 2} ${x + l - 3},${y}h6Q${x + l + 6},${y + h / 2} ${x + 6},${GROUND_Y}Z`;
      for (const [dx, dy] of [[-74, 26], [-58, -22], [-18, -46], [30, -44], [66, -14], [72, 32]]) {
        d += `M${x + l},${y}Q${x + l + dx * 0.55},${y + dy - 26} ${x + l + dx},${y + dy}Q${x + l + dx * 0.5},${y + dy * 0.6} ${x + l},${y + 8}Z`;
      }
    }
  }
  return d;
}

function hillRow(rand: () => number, h: number, graves: boolean): string {
  let d = `M${W0},${BASE}V${GROUND_Y - h * 0.5}`;
  for (let x = W0; x < W1; x += 300) d += `Q${x + 150},${GROUND_Y - h * (0.7 + rand() * 0.7)} ${x + 300},${GROUND_Y - h * (0.35 + rand() * 0.3)}`;
  d += `V${BASE}Z`;
  if (graves) {
    for (let x = W0; x < W1; x += 70 + rand() * 150) {
      const y = GROUND_Y - h * 0.32;
      const s = 0.7 + rand() * 0.6;
      d += rand() < 0.6 ? `M${x},${y}v${-56 * s}q${18 * s},${-24 * s} ${36 * s},0V${y}Z` : `M${x + 12},${y}v${-76 * s}h8v${76 * s}ZM${x - 4},${y - 56 * s}h40v8h-40Z`;
    }
  }
  return d;
}

/** Nhà cao tầng */
function towerRow(rand: () => number, min: number, max: number, walls?: Wall[]): string {
  let d = "";
  for (let x = W0; x < W1; ) {
    const w = 80 + rand() * 120;
    const h = min + rand() * (max - min);
    d += box(x, BASE - h, w, h);
    walls?.push([x, BASE - h, w]);
    if (rand() > 0.5) d += box(x + w * 0.2, BASE - h - 26, w * 0.45, 28);
    if (rand() > 0.6) d += box(x + w * 0.5, BASE - h - 90, 3, 92);
    x += w + (rand() > 0.7 ? 20 : 0);
  }
  return d;
}

/**
 * Ô cửa còn sáng đèn, rải thưa trên dãy nhà. Mỗi ô nằm trọn trong một mảng tường, theo hàng theo cột như cửa sổ thật,
 * nên không có ô nào treo trên mái hay giữa trời. `floor`: phía dưới độ cao này đã bị lớp gần che.
 */
function litWindows(rand: () => number, walls: Wall[], n: number, floor: number, skip?: (x: number, y: number) => boolean): string {
  let d = "";
  const used = new Set<string>();
  for (let i = 0, left = n * 6; i < n && left > 0; left--) {
    const [x, top, w] = walls[Math.floor(rand() * walls.length)];
    const cols = Math.floor((w - 24) / 26);
    const rows = Math.floor((GROUND_Y - floor - top - 14) / 34);
    if (cols < 1 || rows < 1) continue;
    const [px, py] = [x + (w - cols * 26) / 2 + 6 + Math.floor(rand() * cols) * 26, top + 16 + Math.floor(rand() * rows) * 34];
    if (used.has(`${px}|${py}`) || skip?.(px, py)) continue;
    used.add(`${px}|${py}`);
    d += box(px, py, 10 + rand() * 5, 13 + rand() * 5);
    i++;
  }
  return d;
}

function containerRow(rand: () => number, levels: number, h: number): string {
  let d = "";
  for (let x = W0; x < W1; x += 214 + rand() * 50) {
    const n = 1 + Math.floor(rand() * levels);
    for (let k = 0; k < n; k++) d += box(x + rand() * 16, BASE - 30 - (k + 1) * h, 200, h - 4);
    d += box(x, BASE - 34, 210, 40);
  }
  return d;
}

/** Cẩu giàn bến cảng */
const gantry = (x: number, s: number) =>
  `${box(x, GROUND_Y - 470 * s, 12 * s, 510 * s)}${box(x + 170 * s, GROUND_Y - 470 * s, 12 * s, 510 * s)}${box(x - 260 * s, GROUND_Y - 480 * s, 560 * s, 15 * s)}M${x + 60 * s},${GROUND_Y - 480 * s}l${26 * s},${-130 * s}h${12 * s}l${26 * s},${130 * s}ZM${x + 84 * s},${GROUND_Y - 606 * s}L${x - 250 * s},${GROUND_Y - 476 * s}l${8 * s},0L${x + 90 * s},${GROUND_Y - 598 * s}ZM${x + 92 * s},${GROUND_Y - 606 * s}L${x + 296 * s},${GROUND_Y - 476 * s}l${-9 * s},0L${x + 88 * s},${GROUND_Y - 598 * s}Z${box(x - 120 * s, GROUND_Y - 466 * s, 3 * s, 190 * s)}${box(x - 150 * s, GROUND_Y - 280 * s, 64 * s, 22 * s)}${box(x, GROUND_Y - 250 * s, 180 * s, 9 * s)}`;

const lampPosts = (step: number, h: number) => {
  let d = "";
  for (let x = W0 + 120; x < W1; x += step) d += `${box(x, GROUND_Y - h, 7, h + 40)}M${x},${GROUND_Y - h}q4,-26 60,-26v7q-46,0 -52,22Z${box(x + 44, GROUND_Y - h - 28, 34, 9)}`;
  return d;
};
const wires = (h: number, step: number, sag: number, n: number) => {
  let d = "";
  for (let x = W0; x < W1; x += step) for (let k = 0; k < n; k++) d += `M${x},${GROUND_Y - h + k * 16}q${step / 2},${sag + k * 9} ${step},0v2.5q${-step / 2},${sag + k * 9} ${-step},0Z`;
  return d;
};
const poles = (step: number, h: number) => {
  let d = "";
  for (let x = W0; x < W1; x += step) d += `${box(x - 5, GROUND_Y - h - 26, 10, h + 70)}${box(x - 42, GROUND_Y - h - 8, 84, 6)}${box(x - 34, GROUND_Y - h + 14, 68, 6)}`;
  return d;
};
function trunks(rand: () => number, step: number, w: number): string {
  let d = "";
  for (let x = W0; x < W1; x += step * (0.6 + rand() * 0.9)) {
    const b = w * (0.6 + rand() * 0.9);
    const lean = rand() * 40 - 20;
    d += `M${x - b},${BASE}Q${x - b * 0.4},${GROUND_Y - 60} ${x - b * 0.5 + lean},-120h${b}Q${x + b * 0.5},${GROUND_Y - 60} ${x + b * 1.2},${BASE}Z`;
    const y = 240 + rand() * 240;
    const side = rand() > 0.5 ? 1 : -1;
    d += `M${x + lean * 0.5},${y + 14}q${side * 50},${-30} ${side * (90 + rand() * 60)},${-90 - rand() * 50}q${-side * 60},${60} ${-side * 86},${120}Z`;
  }
  return d;
}
const canopyTop = (rand: () => number, h: number) => {
  let d = `M${W0},-300V${h}`;
  for (let x = W0; x < W1; x += 56) d += `q28,${30 + rand() * 60} 56,${rand() * 34 - 17}`;
  return `${d}V-300Z`;
};
/** Nhà mái dốc lẻ loi giữa xóm */
const huts = (rand: () => number, n: number, walls?: Wall[]) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = W0 + ((i + 0.2 + rand() * 0.6) * (W1 - W0)) / n;
    const w = 150 + rand() * 90;
    walls?.push([x, GROUND_Y - 84, w]);
    d += `${box(x, GROUND_Y - 84, w, 130)}M${x - 26},${GROUND_Y - 76}L${x + w * 0.28},${GROUND_Y - 150}H${x + w * 0.74}L${x + w + 26},${GROUND_Y - 76}Z`;
  }
  return d;
};
const fence = (step: number, h: number) => {
  let d = box(W0, GROUND_Y - h * 0.72, W1 - W0, 5) + box(W0, GROUND_Y - h * 0.32, W1 - W0, 5);
  for (let x = W0, i = 0; x < W1; x += step, i++) d += `M${x},${BASE}V${GROUND_Y - h + ((i * 7) % 5) * 4}l5,-9l5,9V${BASE}Z`;
  return d;
};
/** Hàng thông mọc theo một triền dốc */
const pines = (rand: () => number, step: number, h: number, base: (x: number) => number) => {
  let d = "";
  for (let x = W0; x < W1; x += step * (0.5 + rand())) d += pine(x, GROUND_Y - base(x), h * (0.65 + rand() * 0.6), rand);
  return d;
};
const ridge = (y: (x: number) => number) => {
  let d = `M${W0},${BASE}`;
  for (let x = W0; x <= W1 + 40; x += 40) d += `L${x},${(GROUND_Y - y(x)).toFixed(0)}`;
  return `${d}V${BASE}Z`;
};
/** Độ cao của hai triền đồi phía sau */
const FAR_RIDGE = (x: number) => 330 + Math.sin(x * 0.0031 + 0.6) * 90 + Math.sin(x * 0.0083) * 26;
const MID_RIDGE = (x: number) => 150 + Math.sin(x * 0.0026 + 3.4) * 84 + Math.sin(x * 0.0097 + 1) * 14;
const bushes = (rand: () => number, h: number) => treeRow(rand, h * 0.3, h, false);

/** Ba dãy phía sau: xa, giữa, và sát chân sân khấu. `lit` là các ô đèn vàng. */
type Rows = { far: string; mid: string; near: string; lit?: string; lamps?: [number, number, number] };
const ROWS: Partial<Record<PlaceId, (r: () => number, walls: Wall[]) => Rows>> = {
  alley: (r, walls) => ({ far: cityRow(r, 250, 420), mid: cityRow(r, 150, 310, walls) + wires(330, 380, 46, 3), near: poles(760, 350) + box(W0, GROUND_Y - 62, W1 - W0, 110), lit: litWindows(r, walls, 16, 70) }),
  city: (r, walls) => ({ far: towerRow(r, 300, 660), mid: towerRow(r, 150, 400, walls), near: lampPosts(640, 380) + box(W0, GROUND_Y - 30, W1 - W0, 70), lit: litWindows(r, walls, 54, 50), lamps: [640, 380, 0.5] }),
  port: (r) => ({ far: gantry(120, 0.92) + gantry(1050, 1) + gantry(1800, 0.86), mid: containerRow(r, 4, 74), near: lampPosts(900, 440) + fence(150, 78), lit: [[120, 0.92], [1050, 1], [1800, 0.86]].map(([x, s]) => box(x - 141 * s, GROUND_Y - 275 * s, 18 * s, 11 * s) + box(x - 115 * s, GROUND_Y - 275 * s, 18 * s, 11 * s)).join(""), lamps: [900, 440, 0.6] }),
  highway: (r, walls) => ({ far: towerRow(r, 160, 380, walls), mid: `${box(W0, GROUND_Y - 360, W1 - W0, 72)}${box(W0, GROUND_Y - 384, W1 - W0, 12)}${[40, 640, 1240, 1840].map((x) => `M${x - 60},${GROUND_Y - 294}h120l-26,44v294h-68v-294Z`).join("")}`, near: `${box(W0, GROUND_Y - 58, W1 - W0, 20)}${box(W0, GROUND_Y - 32, W1 - W0, 9)}${Array.from({ length: 22 }, (_, i) => box(W0 + i * 120, GROUND_Y - 62, 11, 100)).join("")}${lampPosts(820, 420)}`, lit: litWindows(r, walls, 26, 70, (x, y) => y < GROUND_Y - 280 || [40, 640, 1240, 1840].some((p) => Math.abs(x - p) < 76)), lamps: [820, 420, 0.55] }),
  village: (r, walls) => ({ far: treeRow(r, 150, 70, true), mid: treeRow(r, 60, 46, true) + huts(r, 4, walls), near: bushes(r, 34) + fence(58, 58), lit: litWindows(r, walls, 5, 24) }),
  field: (r) => ({ far: treeRow(r, 60, 40, true), mid: poles(560, 250) + wires(250, 560, 40, 2) + treeRow(r, 22, 18, false), near: bushes(r, 22) }),
  forest: (r) => ({ far: trunks(r, 90, 14) + treeRow(r, 160, 80, false), mid: trunks(r, 190, 26) + canopyTop(r, 90), near: bushes(r, 70) + canopyTop(r, 10) }),
  graveyard: (r) => ({ far: treeRow(r, 170, 80, false), mid: hillRow(r, 120, true), near: bushes(r, 20) }),
  riverside: (r, walls) => ({ far: treeRow(r, 190, 90, true), mid: treeRow(r, 60, 60, false) + huts(r, 3, walls), near: bushes(r, 26) + `${box(1400, GROUND_Y - 70, 420, 9)}${[1410, 1520, 1630, 1740, 1806].map((x) => box(x, GROUND_Y - 96, 8, 140)).join("")}`, lit: litWindows(r, walls, 4, 24) }),
  hillside: (r) => ({ far: ridge(FAR_RIDGE) + pines(r, 34, 74, FAR_RIDGE), mid: ridge(MID_RIDGE) + pines(r, 58, 150, MID_RIDGE), near: bushes(r, 26) }),
};

interface PlaceProps { place: PlaceId; tone?: FilmToneId; lighting: DirectorLightingConfig }

export const SilhouetteSky: React.FC<PlaceProps & { time: number }> = ({ place, tone, lighting, time }) => {
  const p = getPalette(lighting.sky_preset, tone);
  const indoor = isIndoor(place);
  const eclipse = lighting.sky_preset === "eclipse_abyss";
  const flash = lighting.thunder_flash ? flashAt(time) : 0;
  return (
    <>
      <rect x={-600} y={-400} width={CANVAS_WIDTH + 1200} height={CANVAS_HEIGHT + 800} fill={p.skyTop} />
      <rect x={-600} y={0} width={CANVAS_WIDTH + 1200} height={GROUND_Y + 60} fill="url(#sil-sky)" />
      {!indoor && p.orb && (
        <>
          <circle cx="1420" cy="200" r="430" fill="url(#sil-orb)" />
          <circle cx="1420" cy="200" r="62" fill={p.orb} opacity={eclipse ? 1 : 0.82} />
          {eclipse && <circle cx="1420" cy="200" r="64" fill="none" stroke={p.rim} strokeWidth="4" />}
        </>
      )}
      {!indoor && (
        // Mây dải trôi rất chậm, để bầu trời không phải một mảng phẳng
        <g fill={mix(p.skyBottom, p.haze, 0.5)} filter="url(#sil-blur-near)">
          {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={((i * 530 + time * (3 + i)) % 2700) - 300} cy={150 + ((i * 97) % 260)} rx={300 + (i % 3) * 90} ry={16 + (i % 2) * 12} opacity="0.3" />)}
        </g>
      )}
      {flash > 0 && !indoor && <rect x={-600} y={-400} width={CANVAS_WIDTH + 1200} height={CANVAS_HEIGHT + 800} fill="#E6EEF4" opacity={flash} />}
    </>
  );
};

const isRaining = (lighting: DirectorLightingConfig) => ["heavy_rain", "storm_thunder"].includes(lighting.weather ?? "none");

/** `lit`: đèn trần của phòng còn sáng bao nhiêu, 1 là sáng đủ. `flip`: ánh sáng vào từ bên trái. */
export const SilhouetteBackdrop: React.FC<PlaceProps & { time: number; lightX?: number; lit?: number; flip?: boolean; front?: "left" | "right"; yielded?: ReadonlySet<string> }> = ({ place, tone, lighting, time, lightX, lit = 1, flip = false, front, yielded }) => {
  const p = getPalette(lighting.sky_preset, tone);
  const rows = useMemo(() => ROWS[place]?.(seededRandom(place), []), [place]);
  const night = !["clear_day", "golden_sunset", "morning_dawn"].includes(lighting.sky_preset);
  const haze = 0.55 + Math.min(1, lighting.fog_density ?? 0) * 0.45;
  if (!rows) {
    return (
      <>
        <Room place={place} sky={lighting.sky_preset} p={p} time={time} lit={lit} rain={isRaining(lighting)} flash={lighting.thunder_flash ? flashAt(time) : 0} flip={flip} front={front} yielded={yielded} />
        {lightX !== undefined && <ellipse cx={lightX} cy="470" rx="760" ry="500" fill="url(#sil-glow)" opacity="0.42" />}
      </>
    );
  }
  return (
    <>
      <path d={rows.far} fill={p.far} filter="url(#sil-blur-far)" />
      <rect x={W0} y={GROUND_Y - 430} width={W1 - W0} height="470" fill="url(#sil-haze)" opacity={haze} />
      <path d={rows.mid} fill={p.mid} />
      {rows.lit && night && <path d={rows.lit} fill={LAMP} opacity="0.8" />}
      <rect x={W0} y={GROUND_Y - 330} width={W1 - W0} height="370" fill="url(#sil-haze)" opacity={haze} />
      <path d={rows.near} fill={mix(p.mid, INK, 0.45)} />
      {rows.lamps && night && (
        // Đèn đường xa: quầng nhỏ, để màu ấm mạnh dành cho nguồn sáng chính của cảnh
        <g>
          {Array.from({ length: Math.ceil((W1 - W0) / rows.lamps[0]) }, (_, i) => W0 + 120 + i * rows.lamps![0]).filter((x) => x < W1).map((x) => (
            <g key={x} transform={`translate(${x + 61},${GROUND_Y - rows.lamps![1] - 17})`}>
              <circle r="150" fill="url(#sil-glow)" opacity={rows.lamps![2]} />
              <ellipse rx="15" ry="4" fill={LAMP_CORE} opacity="0.9" />
            </g>
          ))}
        </g>
      )}
      <rect x={W0} y={GROUND_Y - 150} width={W1 - W0} height="190" fill="url(#sil-haze)" opacity={haze * 0.55} />
    </>
  );
};

/** Đường chia ván, gạch, khe bê tông chạy về điểm tụ: sàn có bề sâu */
function floorLines(kind: (typeof PLACES)[PlaceId]["floor"], rand: () => number): string {
  const H = 340;
  let d = "";
  const ray = (x: number, w: number) => {
    const far = 960 + (x - 960) * 0.42;
    d += `M${far - w * 0.3},${GROUND_Y}h${w * 0.6}L${x + w},${GROUND_Y + H}h${-2 * w}Z`;
  };
  const cross = (y: number, w: number, x0 = W0 - 400, x1 = W1 + 400) => { d += box(x0, GROUND_Y + y, x1 - x0, w); };
  if (kind === "planks") {
    for (let x = -2200; x < 4200; x += 210) ray(x, 2.6);
    for (let i = 0; i < 26; i++) { const y = 24 + rand() * 250; const x = rand() * 2100 - 100; cross(y, 1.6 + y * 0.006, x, x + 60 + y * 0.4); }
  } else if (kind === "tiles") {
    for (let x = -2200; x < 4200; x += 240) ray(x, 2.4);
    [16, 38, 70, 116, 182, 270].forEach((y) => cross(y, 1.2 + y * 0.009));
  } else if (kind === "metal") {
    [12, 30, 54, 88, 134, 198, 280].forEach((y) => cross(y, 3 + y * 0.03));
  } else if (kind === "asphalt") {
    [34].forEach((y) => cross(y, 5));
    for (let x = -300; x < 2400; x += 360) d += `M${x},${GROUND_Y + 150}h190l-14,15h-196Z`;
  } else {
    // Bê tông, đất: vết nứt, sỏi
    for (let i = 0; i < (kind === "concrete" ? 9 : 5); i++) {
      let [x, y] = [rand() * 2300 - 200, GROUND_Y + 14 + rand() * 180];
      d += `M${x},${y}`;
      const back: string[] = [];
      for (let k = 0; k < 5; k++) { x += 24 + rand() * 50; y += rand() * 22 - 9; d += `L${x.toFixed(0)},${y.toFixed(0)}`; back.unshift(`L${x.toFixed(0)},${(y + 2.4).toFixed(0)}`); }
      d += `${back.join("")}Z`;
    }
    for (let i = 0; i < 70; i++) { const y = rand() ** 1.4 * 260; const w = 5 + y * 0.09 + rand() * 9; d += `M${(rand() * 2500 - 300).toFixed(0)},${(GROUND_Y + 12 + y).toFixed(0)}q${w / 2},${-w * 0.34} ${w.toFixed(0)},0q${-w / 2},${w * 0.2} ${-w.toFixed(0)},0Z`; }
  }
  return d;
}

export const SilhouetteGround: React.FC<PlaceProps & { time: number }> = ({ place, tone, lighting, time }) => {
  const p = getPalette(lighting.sky_preset, tone);
  const { floor } = PLACES[place];
  const lines = useMemo(() => floorLines(floor, seededRandom(`${place}-floor`)), [floor, place]);
  const grass = useMemo(() => {
    if (floor !== "earth" || isIndoor(place)) return "";
    const r = seededRandom(`${place}-grass`);
    let d = "";
    for (let x = W0; x < W1; x += 7 + r() * 16) {
      const h = 6 + r() * (r() > 0.85 ? 34 : 14);
      d += `M${x.toFixed(0)},${GROUND_Y + 3}q${(r() * 8 - 4).toFixed(1)},${(-h * 0.6).toFixed(1)} ${(r() * 14 - 7).toFixed(1)},${(-h).toFixed(1)}q-1,${(h * 0.5).toFixed(1)} 4,${h.toFixed(1)}Z`;
    }
    return d;
  }, [floor, place]);
  const wet = !isIndoor(place) && isRaining(lighting);
  return (
    <>
      <rect x={W0 - 400} y={GROUND_Y} width={W1 - W0 + 800} height={CANVAS_HEIGHT - GROUND_Y + 400} fill="url(#sil-ground)" />
      <path d={lines} fill={floor === "asphalt" ? p.haze : mix(p.groundBottom, INK, 0.4)} opacity={floor === "asphalt" ? 0.16 : 0.55} />
      {wet && (
        // Nền ướt: mảng nước loang phản chiếu trời, vòng nước mưa rơi
        <g pointerEvents="none">
          {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={90 + i * 350 + ((i * 131) % 120)} cy={GROUND_Y + 40 + ((i * 53) % 130)} rx={130 + ((i * 47) % 110)} ry={9 + (i % 3) * 6} fill={p.haze} opacity="0.2" />)}
          {Array.from({ length: 22 }, (_, i) => {
            const k = (time * 1.5 + i * 0.37) % 1;
            const n = Math.floor(time * 1.5 + i * 0.37);
            return <ellipse key={i} cx={(i * 397 + n * 211) % 1920} cy={GROUND_Y + 16 + ((i * 71 + n * 37) % 210)} rx={4 + k * 22} ry={1.4 + k * 5} fill="none" stroke={p.haze} strokeWidth="1.6" opacity={0.5 * (1 - k)} />;
          })}
        </g>
      )}
      {grass && <path d={grass} fill={INK} opacity="0.85" />}
    </>
  );
};

/** Vật sát máy, mờ nét: che bớt mép khung và khoảng sàn trống ở cảnh rộng. Máy vào gần thì tự mờ đi. */
const NEAR: Record<PlaceId, string> = (() => {
  const L = (d: string) => d;
  const leaves = "M-300,1300V640Q-120,620 -40,720Q30,700 40,800Q130,820 120,920Q200,960 190,1080V1300ZM2220,1300V700Q2060,690 1990,790Q1900,800 1890,900Q1790,930 1790,1080V1300Z";
  const seat = L("M-300,1300V880H60q50,0 58,50l40,170V1300ZM2220,1300V930H1900q-44,0 -54,44l-40,126V1300Z");
  const table = L("M-300,1300V952H330l24,34V1300ZM70,952v-92q0,-12 14,-12h48q14,0 14,12v92ZM190,952v-46h70v46ZM2220,1300V1010H1800l-20,26V1300Z");
  const boxes = L("M-300,1300V830H130V1300ZM130,1300V960H330V1300ZM2220,1300V900H1830V1300Z");
  const shelfEdge = L("M-300,-300H70V1300H-300ZM70,300H170V322H70ZM70,640H170V662H70ZM84,300v-70h30v70ZM122,300v-50h36v50ZM84,640v-90h26v90ZM118,640v-60h40v60ZM2220,1300V980H1850V1300Z");
  const rail = L("M-300,1300V910H2220V934H-300ZM60,934h16V1300H60ZM660,934h16V1300h-16ZM1260,934h16V1300h-16ZM1860,934h16V1300h-16Z");
  return {
    office: table, guard_hut: boxes, living_room: seat, bedroom: seat, kitchen: table, classroom: L("M-300,1300V960H380l16,24V1300ZM1500,1300V984l16,-24H2220V1300ZM1700,960v-150h22v150Z"), car: "", hospital: L("M-300,-300H40Q90,300 60,700Q50,1000 120,1300H-300Z"),
    warehouse: boxes, container: boxes, shop: shelfEdge, corridor: L("M-300,-300H90V1300H-300ZM90,-300h22V1300H90Z"), thatched_house: L("M-300,-300H60V1300H-300ZM2220,1300V960Q2100,930 1960,960Q1840,980 1830,1300Z"), temple: L("M-300,-300H80V1300H-300ZM80,960h60V1300H80Z"), vehicle: seat,
    alley: L("M-600,1300V-300H-20V1300ZM-20,420H70V444H-20ZM1700,1300q-10,-250 60,-280h110q80,20 70,280Z"), city: L("M2220,1300V880H1880q-60,10 -90,90l-60,60V1300ZM-300,1300V-300H-10V1300Z"), port: L("M-300,1300V690H150V1300ZM2220,1300V960H1760V1300Z"), highway: rail,
    village: leaves, field: leaves, forest: L("M-300,1300V-300H30Q80,300 40,620Q70,980 150,1300ZM2220,1300V860Q2020,850 1960,960Q1860,980 1840,1300Z"), graveyard: L("M-300,1300V760H60q50,-70 100,0V1300ZM2220,1300V900H1900V1300Z"), riverside: leaves, hillside: leaves,
  };
})();

/** Tiền cảnh: vật sát ống kính ở mép khung và làn sương thấp trôi chậm. */
export const SilhouetteForeground: React.FC<PlaceProps & { time: number; zoom?: number; showEdge?: boolean }> = ({ place, tone, lighting, time, zoom = 1, showEdge = true }) => {
  const p = getPalette(lighting.sky_preset, tone);
  const fog = Math.min(1, (lighting.fog_density ?? 0) + (lighting.weather === "haunted_mist" ? 0.35 : 0));
  const near = showEdge ? Math.max(0, Math.min(1, (1.75 - zoom) / 0.35)) : 0;
  return (
    <g pointerEvents="none">
      {near > 0 && <path d={NEAR[place]} fill="#04070A" opacity={0.94 * near} filter="url(#sil-blur-near)" />}
      {fog > 0.05 &&
        [0, 1, 2].map((i) => (
          <ellipse key={i} cx={300 + i * 660 + Math.sin(time * 0.22 + i * 2.1) * 70} cy={850 + i * 24} rx="520" ry="46" fill={p.haze} opacity={0.17 * fog} filter="url(#sil-blur-near)" />
        ))}
    </g>
  );
};

/** Bụi sáng lơ lửng: chỉ vài hạt, chỉ trong nhà có đèn ấm. */
export const SilhouetteDust: React.FC<{ time: number }> = ({ time }) => (
  <g fill={LAMP} pointerEvents="none">
    {Array.from({ length: 14 }, (_, i) => (
      <circle key={i} cx={520 + ((i * 173) % 900) + Math.sin(time * 0.5 + i) * 24} cy={180 + ((i * 97) % 480) + Math.cos(time * 0.4 + i * 1.7) * 20} r={1.2 + (i % 3) * 0.6} opacity={0.3 + Math.sin(time * 1.2 + i) * 0.16} />
    ))}
  </g>
);
