import React, { useMemo } from "react";
import type { DirectorLightingConfig, ThemeId } from "../types";
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from "../constants";
import { seededRandom } from "./geometry";
import { getBackdropKind, getPalette, INK, isIndoor, LAMP, type BackdropKind } from "./style";

/**
 * NỀN NHIỀU LỚP: trời → dãy xa (mờ, gần màu sương) → sương → dãy giữa → sương → mặt đất.
 * Lớp càng xa càng sáng và nhạt, nhờ vậy bóng đen ở lớp chính luôn tách khỏi nền.
 */
const W0 = -240;
const W1 = CANVAS_WIDTH + 240;

function cityRow(rand: () => number, min: number, max: number): string {
  let d = "";
  for (let x = W0; x < W1; ) {
    const w = 110 + rand() * 100;
    const y = GROUND_Y + 20 - (min + rand() * (max - min));
    const kind = rand();
    d += `M${x},${GROUND_Y + 40}V${y}`;
    d += kind < 0.42 ? `L${x + w / 2},${y - 46}L${x + w + 6},${y}` : kind < 0.6 ? `h${w * 0.6}v-34h${w * 0.4}` : `h${w}`;
    d += `V${GROUND_Y + 40}Z`;
    if (kind > 0.62) d += `M${x + 30},${y}v-58h3v58ZM${x + 18},${y - 50}h27v3h-27ZM${x + 22},${y - 38}h19v3h-19Z`;
    if (kind > 0.84) d += `M${x + w - 46},${y}v-34h34v34Z`;
    x += w;
  }
  return d;
}

function treeRow(rand: () => number, base: number, amp: number, palms: boolean): string {
  let d = `M${W0},${GROUND_Y + 40}V${GROUND_Y - base}`;
  for (let x = W0; x < W1; ) {
    // Mỗi cây là một cụm lá cao thấp khác nhau, viền gồm vài nhánh nhỏ chứ không tròn đều
    const w = 26 + rand() * 58;
    const crown = base + (Math.sin(x * 0.011) * 0.5 + 0.5) * amp + rand() * amp * 0.5;
    d += `Q${x + w * 0.4},${GROUND_Y - crown - amp * 0.35} ${x + w},${GROUND_Y - crown + amp * 0.12}`;
    x += w;
  }
  d += `V${GROUND_Y + 40}Z`;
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
  let d = `M${W0},${GROUND_Y + 40}V${GROUND_Y - h * 0.5}`;
  for (let x = W0; x < W1; x += 300) d += `Q${x + 150},${GROUND_Y - h * (0.7 + rand() * 0.7)} ${x + 300},${GROUND_Y - h * (0.35 + rand() * 0.3)}`;
  d += `V${GROUND_Y + 40}Z`;
  if (graves) {
    for (let x = W0; x < W1; x += 70 + rand() * 150) {
      const y = GROUND_Y - h * 0.32;
      const s = 0.7 + rand() * 0.6;
      d += rand() < 0.6 ? `M${x},${y}v${-56 * s}q${18 * s},${-24 * s} ${36 * s},0V${y}Z` : `M${x + 12},${y}v${-76 * s}h8v${76 * s}ZM${x - 4},${y - 56 * s}h40v8h-40Z`;
    }
  }
  return d;
}

const ROWS: Record<Extract<BackdropKind, "alley" | "village" | "graveyard" | "swamp">, (r: () => number) => { far: string; mid: string }> = {
  alley: (r) => ({ far: cityRow(r, 250, 420), mid: cityRow(r, 150, 310) }),
  village: (r) => ({ far: treeRow(r, 150, 70, true), mid: treeRow(r, 80, 46, true) }),
  graveyard: (r) => ({ far: treeRow(r, 170, 80, false), mid: hillRow(r, 120, true) }),
  swamp: (r) => ({ far: treeRow(r, 190, 90, true), mid: treeRow(r, 60, 60, false) }),
};

export const SilhouetteSky: React.FC<{ theme: ThemeId; lighting: DirectorLightingConfig; time: number }> = ({ theme, lighting, time }) => {
  const p = getPalette(lighting.sky_preset);
  const indoor = isIndoor(theme);
  const eclipse = lighting.sky_preset === "eclipse_abyss";
  // Chớp hai nhịp ngắn, lặp 4,2 giây: tính theo thời gian phim nên bản xuất giống hệt bản xem
  const c = time % 4.2;
  const flash = lighting.thunder_flash ? (c < 0.08 ? 0.75 : c > 0.16 && c < 0.26 ? 0.4 : 0) : 0;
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
      {flash > 0 && !indoor && <rect x={-600} y={-400} width={CANVAS_WIDTH + 1200} height={CANVAS_HEIGHT + 800} fill="#E6EEF4" opacity={flash} />}
    </>
  );
};

const Room: React.FC<{ kind: BackdropKind; lighting: DirectorLightingConfig; lightX: number }> = ({ kind, lighting, lightX }) => {
  const p = getPalette(lighting.sky_preset);
  const floor = GROUND_Y;
  const lamp = lighting.sky_preset === "dim_indoor_night" ? "url(#sil-glow)" : "url(#sil-glow-cold)";
  return (
    <>
      <ellipse cx={lightX} cy="430" rx="1050" ry="640" fill={lamp} opacity="0.5" />
      {kind === "room" && (
        <g fill={p.mid} opacity="0.62">
          <path d={`M${W0},${floor - 26}H${W1}V${floor + 30}H${W0}Z`} />
          <path fillRule="evenodd" d={`M300,${floor}V330H500V${floor}H484V346H316V${floor}Z M1390,240H1660V520H1390ZM1406,256V504H1516V256ZM1532,256V504H1644V256Z`} />
          <path d={`M${W0},70H${W1}V84H${W0}Z`} opacity="0.7" />
        </g>
      )}
      {kind === "thatched_room" && (
        <g fill={p.mid} opacity="0.7">
          {Array.from({ length: 27 }, (_, i) => <path key={i} d={`M${W0 + i * 90},120V${floor + 30}`} stroke={p.mid} strokeWidth="5" opacity="0.55" />)}
          <path d={`M${W0},${300}H${W1}v9H${W0}ZM${W0},${560}H${W1}v9H${W0}Z`} opacity="0.6" />
          <path d={`M${W0},60L960,-60L${W1},60V170L960,40L${W0},170Z`} />
          <path d={`M210,40h34V${floor + 20}h-34ZM1680,40h34V${floor + 20}h-34Z`} />
        </g>
      )}
      {kind === "temple" && (
        <g fill={p.mid} opacity="0.72">
          {[120, 520, 1370, 1770].map((x) => <path key={x} d={`M${x - 26},110h52V${floor - 24}h14v44h-80v-44h14Z`} />)}
          <path d={`M${W0},40H${W1}V110H${W0}ZM${W0},126H${W1}v14H${W0}Z`} />
          <path d={`M760,${floor}V300Q960,160 1160,300V${floor}h-26V312Q960,190 786,312V${floor}Z`} />
        </g>
      )}
      {kind === "vehicle" && (
        <g fill={p.mid} opacity="0.85">
          <path fillRule="evenodd" d={`M${W0},120H${W1}V${floor + 30}H${W0}Z ${[80, 480, 880, 1280, 1680].map((x) => `M${x},260h320v270h-320Z`).join("")}`} />
        </g>
      )}
    </>
  );
};

export const SilhouetteBackdrop: React.FC<{ theme: ThemeId; lighting: DirectorLightingConfig; lightX?: number }> = ({ theme, lighting, lightX = 960 }) => {
  const kind = getBackdropKind(theme);
  const p = getPalette(lighting.sky_preset);
  const rows = useMemo(
    () => (kind === "alley" || kind === "village" || kind === "graveyard" || kind === "swamp" ? ROWS[kind](seededRandom(theme)) : null),
    [kind, theme]
  );
  const haze = 0.55 + Math.min(1, lighting.fog_density ?? 0) * 0.45;
  if (!rows) return <Room kind={kind} lighting={lighting} lightX={lightX} />;
  return (
    <>
      <path d={rows.far} fill={p.far} filter="url(#sil-blur-far)" />
      <rect x={W0} y={GROUND_Y - 430} width={W1 - W0} height="470" fill="url(#sil-haze)" opacity={haze} />
      <path d={rows.mid} fill={p.mid} />
      <rect x={W0} y={GROUND_Y - 330} width={W1 - W0} height="370" fill="url(#sil-haze)" opacity={haze} />
    </>
  );
};

export const SilhouetteGround: React.FC<{ theme: ThemeId }> = ({ theme }) => {
  const kind = getBackdropKind(theme);
  const grass = useMemo(() => {
    if (kind !== "graveyard" && kind !== "village" && kind !== "swamp") return "";
    const r = seededRandom(`${theme}-grass`);
    let d = "";
    for (let x = W0; x < W1; x += 7 + r() * 16) {
      const h = 6 + r() * (r() > 0.85 ? 34 : 14);
      d += `M${x.toFixed(0)},${GROUND_Y + 3}q${(r() * 8 - 4).toFixed(1)},${(-h * 0.6).toFixed(1)} ${(r() * 14 - 7).toFixed(1)},${(-h).toFixed(1)}q-1,${(h * 0.5).toFixed(1)} 4,${h.toFixed(1)}Z`;
    }
    return d;
  }, [kind, theme]);
  return (
    <>
      <rect x={W0 - 400} y={GROUND_Y} width={W1 - W0 + 800} height={CANVAS_HEIGHT - GROUND_Y + 400} fill="url(#sil-ground)" />
      {grass && <path d={grass} fill={INK} opacity="0.85" />}
    </>
  );
};

/** Tiền cảnh: một mảng tối mờ ở mép khung và làn sương thấp trôi chậm. */
export const SilhouetteForeground: React.FC<{ theme: ThemeId; lighting: DirectorLightingConfig; time: number; edgeShift?: number; showEdge?: boolean }> = ({ theme, lighting, time, edgeShift = 0, showEdge = true }) => {
  const kind = getBackdropKind(theme);
  const p = getPalette(lighting.sky_preset);
  const fog = Math.min(1, (lighting.fog_density ?? 0) + (lighting.weather === "haunted_mist" ? 0.35 : 0));
  return (
    <g pointerEvents="none">
      {showEdge && !isIndoor(theme) && kind !== "alley" && <path transform={`translate(${-70 - edgeShift},0)`} d="M-300,1300V180Q-90,190 -30,330Q40,380 16,520Q92,640 52,800Q110,960 70,1300Z" fill="#04070A" filter="url(#sil-blur-near)" />}
      {showEdge && kind === "alley" && <path transform={edgeShift ? `translate(${-edgeShift},0)` : undefined} d="M-600,1300V-200H-130V1300Z" fill="#04070A" filter="url(#sil-blur-near)" />}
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
