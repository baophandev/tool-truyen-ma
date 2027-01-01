import React from "react";
import type { ActorConfig, DetailId, FacingDirection, StructureId } from "../types";
import { DRIVER_SEAT } from "../cabin";
import { StructureRenderer } from "../graphics/Structures";
import { DetailRenderer } from "../graphics/Details";
import type { PropState } from "../sceneEvents";
import { isItem, ITEM_REST } from "../itemRest";
import { RIG_SCALE, seatLift } from "./skeleton";
import { SilhouetteCharacter } from "./SilhouetteCharacter";
import { SilhouetteHeldItem } from "./SilhouetteHeldItem";
import { blob, ribbon, seededRandom } from "./geometry";
import { BigBlock, BorderStation, HillVilla, Pagoda, Villa } from "./Buildings";
import { CLOTH_RED, INK, INK_SOFT, KRAMA, LAMP, LAMP_CORE, PAPER } from "./style";

/**
 * CÔNG TRÌNH & ĐẠO CỤ VẼ RIÊNG CHO PHONG CÁCH BÓNG ĐEN.
 * Gốc (0,0) = giữa đáy, chạm đất. Giữ cùng kích thước với bản cũ để kịch bản đã có không lệch vị trí.
 * Asset chưa có ở đây vẫn dùng được: hình cũ tự đi qua bộ lọc "sil-recast".
 * `npm run build` đọc hai bảng STRUCTURES, DETAILS để cập nhật danh sách bản cũ trong director_assets/GEMINI_DIRECTOR_ASSETS_03.md.
 */
/**
 * t: giây trong cảnh. height: gốc đang cách mặt đất bao nhiêu (đơn vị của hình, 0 = chạm đất).
 * s: trạng thái do `events` của cảnh đặt (đèn tắt, cửa mở, màn hình nhiễu)
 */
type LiveState = Pick<PropState, "open" | "lit" | "screen"> & {
  /** Bàn làm việc: có đồ của cảnh nằm ở chỗ chồng hồ sơ thì cất chồng hồ sơ đi, để món đó không chìm vào bóng đen */
  tidy?: boolean;
};
type Draw = (t: number, height: number, s: LiveState) => React.ReactNode;
const AT_REST: LiveState = { open: 0, lit: 1, screen: "on" };

const bars = (x0: number, x1: number, step: number, y0: number, y1: number, w = 5) => {
  let d = "";
  for (let x = x0; x <= x1; x += step) d += `M${x - w / 2},${y0}h${w}V${y1}h${-w}Z`;
  return d;
};

const Bulb: React.FC<{ x: number; y: number; r?: number; glow?: number }> = ({ x, y, r = 8, glow = 170 }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={glow} fill="url(#sil-glow)" />
    <path d={`M${-r * 0.55},${-r * 2}h${r * 1.1}v${r * 1.2}h${-r * 1.1}Z`} fill={INK} />
    <circle r={r} fill={LAMP_CORE} />
  </g>
);

/** Cửa sổ sáng đèn, có rèm hai bên. */
const LitWindow: React.FC<{ x: number; y: number; w: number; h: number; t: number }> = ({ x, y, w, h, t }) => (
  <g transform={`translate(${x},${y})`}>
    <circle cx={w / 2} cy={h / 2} r={w * 1.9} fill="url(#sil-glow)" opacity="0.7" />
    <rect width={w} height={h} fill={LAMP} />
    <rect x={w * 0.2} width={w * 0.6} height={h} fill={LAMP_CORE} opacity="0.55" />
    <path d={`M0,0H${w * 0.2}Q${w * (0.14 + Math.sin(t * 0.9) * 0.02)},${h * 0.6} ${w * 0.22},${h}H0ZM${w},0H${w * 0.82}Q${w * 0.88},${h * 0.6} ${w * 0.8},${h}H${w}Z`} fill="#B9772F" />
    <path d={`M0,0H${w}V${h}H0ZM${w / 2},0V${h}M0,${h * 0.42}H${w}`} fill="none" stroke={INK} strokeWidth="5" />
  </g>
);

const trunk = blob([[-60, 2], [-44, -40], [-38, -130], [-50, -230], [-58, -380], [54, -380], [44, -220], [32, -130], [42, -40], [62, 2]]);
/** Rễ bạnh toả ra hai bên gốc. Vẽ thành path riêng: gộp với thân sẽ bị khoét lỗ ở chỗ chồng nhau */
const buttress = ribbon([[-26, -84, 12], [-58, -24, 9], [-122, -3, 3]], "none") + ribbon([[22, -80, 12], [62, -22, 9], [134, -3, 3]], "none");
/** Tán lá: nhiều cụm chồng nhau, mỗi cụm một đường viền gồ ghề */
const clump = (cx: number, cy: number, rx: number, ry: number, seed: number) => {
  const r = seededRandom(`clump-${seed}`);
  return blob(
    Array.from({ length: 15 }, (_, i): [number, number] => {
      const a = (i / 15) * Math.PI * 2;
      const k = 0.86 + r() * 0.26;
      return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
    })
  );
};
const canopy = [
  clump(-150, -400, 122, 84, 1), clump(-60, -478, 128, 86, 2), clump(70, -484, 124, 80, 3), clump(168, -410, 114, 82, 4), clump(10, -400, 150, 74, 5), clump(-206, -352, 66, 42, 6), clump(218, -356, 62, 42, 7),
].join("");

/** Cây nêu: thân tre, ngọn cong có lá. Bóng của nó trên vách dùng lại đúng hai đường này */
const NEU_POLE = ribbon([[0, 2, 7], [-2, -160, 6], [0, -320, 5], [10, -400, 4], [44, -440, 3], [84, -436, 2]]);
const NEU_LEAVES = [[6, -380, -46, -404], [8, -396, -30, -440], [22, -424, 6, -470], [44, -440, 48, -478], [64, -440, 94, -468], [82, -436, 118, -430], [74, -438, 104, -408], [2, -350, 40, -366]]
  .map(([x, y, a, b]) => `M${x},${y}Q${(x + a) / 2 + (b - y) * 0.16},${(y + b) / 2 - (a - x) * 0.16} ${a},${b}Q${(x + a) / 2 - (b - y) * 0.16},${(y + b) / 2 + (a - x) * 0.16} ${x},${y}Z`).join("");

const STRUCTURES: Partial<Record<StructureId, Draw>> = {
  structure_hill_villa: (_, __, { lit }) => <HillVilla lit={lit > 0.5} />,
  structure_villa: (_, __, { lit }) => <Villa lit={lit > 0.5} />,
  structure_big_block: (_, __, { lit }) => <BigBlock lit={lit > 0.5} />,
  structure_pagoda: (_, __, { lit }) => <Pagoda lit={lit > 0.5} />,
  structure_border_station: (_, __, { lit }) => <BorderStation lit={lit > 0.5} />,
  // Trên sàn thì to dần về phía máy, tới chân tường thì trèo thẳng lên, mòn và nhạt dần
  structure_border_line: () => (
    <>
      <path fill={PAPER} opacity="0.45" d="M-6,-1000H6V-86H-6Z" />
      <path fill={PAPER} opacity="0.92" d="M-6,-88H6V0H-6ZM-7,0H7L13,58L-12,60ZM-13,68L13,66L22,154L-21,156ZM-22,166L23,163L35,300H-34Z" />
    </>
  ),
  // Trong nhà thì phông tự mở cửa sổ của phòng (Scenery.tsx). Hình này dùng khi cửa sổ nằm trên tường nhà ở ngoài trời
  structure_open_window: (t) => {
    const blow = Math.sin(t * 1.3) * 7 + Math.sin(t * 2.9) * 3;
    return (
      <>
        <path fill={INK} d="M-76,-268H76V-108H-76ZM-84,-110H84V-98H-84Z" />
        <path fill="#22313A" d="M-62,-256H62V-120H-62Z" />
        <path fill={INK} fillRule="evenodd" d="M-76,-268L-134,-284V-88L-76,-108ZM-84,-250L-125,-261V-190L-84,-190ZM-84,-180H-125V-112L-84,-124ZM76,-268L134,-284V-88L76,-108ZM84,-250L125,-261V-190H84ZM84,-180H125V-112L84,-124Z" />
        <path fill={PAPER} d={`M-60,-256H-22C-26,-220 ${-14 + blow},-190 ${4 + blow * 2},-138C${-18 + blow},-146 -40,-140 -60,-132Z`} />
      </>
    );
  },
  structure_two_story_abandoned_alley_house: () => (
    <>
      <path fill={INK_SOFT} d="M-140,0V-190H-134V-372L0,-420L134,-372V-190H140V0Z" />
      <path fill={INK} d="M-156,-364L0,-430L156,-364V-376L0,-444L-156,-376ZM-154,-196H154V-184H-154ZM-134,-232H134V-226H-134Z" />
      <path fill={INK} d={bars(-128, 128, 16, -230, -194, 4)} />
      <path fill={INK} d="M-60,-350H60V-236H-60ZM-44,-140H44V0H-44ZM-122,-140H-66V-76H-122ZM66,-140H122V-76H66Z" />
      <path fill="#22313A" d="M-54,-344H-3V-240H-54ZM3,-344H54V-240H3ZM-39,-134H-2V0H-39ZM2,-134H39V0H2Z" />
      <path fill={INK} d="M-134,-260C-120,-300 -100,-330 -120,-372H-134ZM140,-60C116,-70 122,-110 104,-120C96,-90 92,-30 100,0H140Z" opacity="0.7" />
    </>
  ),
  structure_rusted_iron_gate: () => (
    <>
      <path fill={INK} d={bars(-104, -8, 16, -226, -4) + bars(8, 104, 16, -226, -4)} />
      <path fill={INK} d="M-110,-206H110V-198H-110ZM-110,-30H110V-22H-110ZM-110,-120H110V-114H-110ZM-136,-258H-108V0H-136ZM108,-258H136V0H108ZM-142,-262H-102V-250H-142ZM102,-262H142V-250H102Z" />
      <path fill="none" stroke="#5B3322" strokeWidth="5" strokeDasharray="7 4" d="M-22,-128Q0,-96 22,-128M-22,-108Q0,-138 22,-108" />
      <path fill={INK} stroke="#5B3322" strokeWidth="2" d="M-9,-104H9V-86H-9Z" />
    </>
  ),
  structure_wall_electric_meter: (t) => {
    const k = Math.cos(t * 0.5);
    return (
      <>
        <path fill={INK} d="M-54,0V-276L-46,-280H50L54,-272V0Z" />
        <path fill={INK} stroke="#50646D" strokeWidth="2.5" d="M-28,-196H28V-118H-28Z" />
        <circle cy="-164" r="66" fill="url(#sil-glow)" opacity="0.45" />
        <circle cy="-168" r="18" fill="#CFE0DC" />
        {/* Đĩa nhôm quay: vạch đỏ co giãn theo góc nhìn */}
        <path stroke="#7C8F90" strokeWidth="4" d="M-15,-168H15" />
        <path stroke="#A83A32" strokeWidth="4" d={`M${(k * 12 - 3).toFixed(1)},-168h6`} />
        <path fill="#05080A" d="M-19,-142H19V-128H-19Z" />
        <text y="-131.5" textAnchor="middle" fontSize="10" fontFamily="monospace" letterSpacing="1" fill="#E9D9A6">05212</text>
      </>
    );
  },
  structure_utility_pole_transformer: () => (
    <>
      <path fill={INK} d="M-10,0L-7,-438H7L10,0ZM-66,-414H66V-406H-66ZM-52,-386H52V-380H-52ZM10,-330H48V-262H10ZM16,-344H22V-330H16ZM34,-344H40V-330H34Z" />
      <path fill="none" stroke={INK} strokeWidth="2.6" d="M-60,-414Q-160,-372 -300,-400M-46,-386Q-160,-340 -300,-364M60,-414Q190,-350 330,-398M46,-386Q190,-316 330,-366M22,-344Q8,-376 20,-406" />
    </>
  ),
  structure_wooden_stool_hanging_bulb: () => (
    <>
      <path fill={INK} d="M-30,-66H30V-58H-30ZM-26,-60L-34,0H-28L-20,-60ZM26,-60L34,0H28L20,-60ZM-26,-28H26V-23H-26Z" />
      <path fill="none" stroke={INK} strokeWidth="2.4" d="M0,-700V-196M0,-260C-22,-262 -22,-232 0,-234C20,-234 20,-256 0,-254" />
      <Bulb x={0} y={-176} r={10} glow={330} />
    </>
  ),
  structure_white_sheet_furniture: () => (
    <path
      fill="#5E5347"
      stroke="#2A221B"
      strokeWidth="2"
      d="M-112,0C-114,-60 -108,-104 -92,-112C-74,-118 -62,-100 -58,-66C-40,-76 40,-76 58,-66C62,-100 74,-118 92,-112C108,-104 114,-60 112,0C96,-8 84,4 70,-2C40,-8 30,4 0,-2C-30,-8 -44,4 -70,-2C-84,-8 -98,4 -112,0ZM-58,-66C-62,-40 -58,-20 -62,-4M58,-66C62,-40 58,-20 62,-4"
    />
  ),
  structure_ancestor_altar: (t) => (
    <>
      <circle cy="-150" r="230" fill="url(#sil-glow)" opacity={0.75 + Math.sin(t * 7) * 0.05} />
      <path fill={INK} d="M-120,-108H120V-96H-120ZM-112,-98H112V-86H-112ZM-108,-90H-92V0H-108ZM92,-90H108V0H92ZM-92,-86H92V-40Q60,-60 0,-44Q-60,-60 -92,-40Z" />
      <path fill={INK} d="M-24,-108C-30,-126 -26,-138 -22,-140H22C26,-138 30,-126 24,-108Z" />
      <path stroke="#3A2112" strokeWidth="2.4" fill="none" d="M-7,-140L-11,-178M0,-140V-186M7,-140L11,-176" />
      <g fill="#FF7A3A"><circle cx="-11" cy="-179" r="2.6" /><circle cy="-187" r="2.6" /><circle cx="11" cy="-177" r="2.6" /></g>
      {[-88, 88].map((x) => (
        <g key={x} transform={`translate(${x},-108)`}>
          <path fill={INK} d="M-9,0L-5,-8V-30H5V-8L9,0Z" />
          <path fill={LAMP_CORE} d={`M0,${-50 - Math.sin(t * 9 + x) * 2}C7,-40 5,-32 0,-31C-5,-32 -7,-40 0,${-50 - Math.sin(t * 9 + x) * 2}Z`} />
        </g>
      ))}
    </>
  ),
  structure_frosted_glass_door: (_, __, { open }) => {
    const leaf = (side: 1 | -1) => (
      <g transform={`translate(${side * 82},0) scale(${side * (1 - open * 0.84)},1)`}>
        <path fill="#51666C" d="M0,-298H-77V-8H0Z" />
        <path fill="#2A3A40" d="M0,-298H-58C-46,-200 -60,-110 -52,-8H0Z" />
        <path fill={INK} d="M0,-170H-77V-162H0ZM-72,-150H-66V-128H-72ZM-82,-298H-76V-8H-82Z" />
      </g>
    );
    return (
      <>
        <path fill={INK} d="M-95,0V-310H95V0Z" />
        {open > 0 && <path fill="#7F98A0" d="M-82,-298H82V0H-82Z" />}
        {open > 0 && <circle cy="-150" r="260" fill="url(#sil-glow-cold)" opacity={open * 0.7} />}
        {leaf(-1)}
        {leaf(1)}
      </>
    );
  },
  structure_alley_shophouse_facade: () => (
    <>
      <path fill={INK_SOFT} d="M-150,0V-318H146V0Z" />
      <path fill={INK} d="M-160,-330H156V-314H-160ZM-156,-176H172L186,-150H-166ZM-130,-140H60V0H-130ZM76,-140H130V0H76ZM-120,-292H-30V-200H-120ZM30,-292H112V-200H30Z" />
      <path fill={INK} d={bars(-150, 146, 15, -204, -178, 3)} />
      <path fill="#22313A" d={`M80,-134H126V-4H80Z ${[-126, -118, -110, -102, -94, -86, -78].map((y) => `M-124,${y}H54v3H-124Z`).join("")}`} />
      <LitWindow x={-114} y={-286} w={78} h={80} t={0} />
    </>
  ),
  structure_thatched_tile_house: () => (
    <>
      <path fill={INK_SOFT} d="M-180,0V-130H180V0Z" />
      <path fill={INK} d="M-228,-112C-190,-170 -150,-226 -110,-254L-96,-262H98L112,-254C150,-226 190,-170 228,-112L214,-104L200,-116L184,-102L166,-114L148,-102H-148L-166,-114L-184,-102L-200,-116L-214,-104ZM-186,-118H-174V0H-186ZM174,-118H186V0H174ZM-66,-118H-58V0H-66ZM58,-118H66V0H58ZM-36,-104H36V0H-36Z" />
      <path fill={INK} d="M-150,-90H-90V-40H-150ZM90,-90H150V-40H90Z" />
      <path fill={LAMP} opacity="0.85" d="M-32,-100H-20V0H-32Z" />
      <circle cx="-26" cy="-50" r="90" fill="url(#sil-glow)" opacity="0.5" />
    </>
  ),
  dilapidated_hut: () => (
    <>
      <path fill={INK_SOFT} d="M-176,0L-168,-150L160,-138L172,0Z" />
      <path fill={INK} d="M-240,-128C-190,-200 -140,-290 -70,-336L-54,-322L-30,-340L-6,-318L24,-332L44,-312C110,-260 176,-190 216,-122L196,-110L186,-128L166,-104L150,-124L118,-100L92,-122L60,-98L20,-120L-24,-98L-70,-122L-110,-102L-140,-126L-176,-104L-198,-124L-220,-112ZM-172,-130L-184,0H-170L-158,-130ZM150,-126L166,0H180L164,-126ZM-46,-112L-40,0H40V-108ZM76,-96L78,-40L130,-44L126,-94Z" />
    </>
  ),
  creepy_banyan_tree: (t) => (
    <>
      <path fill={INK} d={trunk} />
      <path fill={INK} d={buttress} />
      <path fill={INK} d={canopy} />
      {[-200, -160, -128, -84, -56, 58, 92, 130, 176, 214].map((x, i) => {
        const sway = Math.sin(t * 0.8 + i) * 5;
        return <path key={x} fill="none" stroke={INK} strokeWidth={2 + (i % 3)} d={`M${x},-330Q${x + sway},${-200 + (i % 4) * 20} ${x + sway * 1.6},${-70 - ((i * 47) % 130)}`} />;
      })}
      <path fill={INK} d={ribbon([[-30, -250, 20], [-110, -330, 14], [-190, -390, 6]]) + ribbon([[26, -250, 20], [120, -330, 14], [200, -390, 6]])} />
    </>
  ),
  haunted_gallows_tree: () => (
    <>
      <path
        fill={INK}
        d={
          ribbon([[-12, 0, 30], [-8, -40, 21], [-4, -90, 19], [4, -180, 18], [-10, -300, 14], [16, -400, 8], [10, -490, 2]], "none") +
          ribbon([[0, -220, 13], [90, -290, 10], [200, -300, 7], [300, -284, 3]]) + ribbon([[120, -296, 7], [170, -360, 4], [190, -420, 1.5]]) +
          ribbon([[-6, -290, 10], [-60, -360, 6], [-110, -430, 2]]) + ribbon([[-50, -346, 5], [-100, -350, 3], [-120, -330, 1.5]]) + ribbon([[10, -390, 6], [60, -440, 3], [90, -490, 1.2]], "none")
        }
      />
      <path fill="none" stroke={INK} strokeWidth="4" d="M206,-298V-206M206,-206a16,22 0 1,0 .1,0Z" />
    </>
  ),
  ancient_tomb: () => (
    <path fill={INK} d="M-150,0V-26H-128V-60H128V-26H150V0ZM-62,-58V-196C-62,-232 -36,-262 0,-268C36,-262 62,-232 62,-196V-58ZM-96,-60C-104,-92 -100,-104 -86,-108C-74,-102 -72,-88 -78,-60ZM96,-60C104,-92 100,-104 86,-108C74,-102 72,-88 78,-60Z" />
  ),
  abandoned_shrine: (t) => (
    <>
      <circle cy="-120" r="170" fill="url(#sil-glow)" opacity={0.6 + Math.sin(t * 6) * 0.06} />
      <path fill={INK} fillRule="evenodd" d="M-124,0V-176H124V0ZM-70,-22V-140Q0,-176 70,-140V-22Z" />
      <path fill={INK} d="M-180,-168C-150,-176 -130,-200 -110,-232L-92,-262H92L110,-232C130,-200 150,-176 180,-168L170,-154H-170ZM-60,-262L-40,-296C-20,-290 -10,-304 0,-310C10,-304 20,-290 40,-296L60,-262ZM-140,-20H140V0H-140ZM-40,-60H40V-22H-40ZM-16,-60C-20,-72 -18,-80 -14,-82H14C18,-80 20,-72 16,-60Z" />
      <path stroke="#5B2A1A" strokeWidth="2.4" d="M-5,-82L-8,-112M4,-82L6,-110" />
      <circle cx="-8" cy="-113" r="3" fill="#FF7A3A" /><circle cx="6" cy="-111" r="3" fill="#FF7A3A" />
    </>
  ),
  creepy_well: () => (
    <path fill={INK} fillRule="evenodd" d="M-96,4C-100,-30 -98,-70 -92,-86H92C98,-70 100,-30 96,4ZM-104,-96H104V-82H-104ZM-82,-94V-184H-72V-94ZM72,-94V-184H82V-94ZM-100,-190H100V-178H-100ZM-10,-178H-7V-130H8V-112H-14V-130H-10Z" />
  ),
  structure_wooden_window: (t) => (
    <>
      <path fill={INK} d="M-76,-268H76V-108H-76ZM-84,-110H84V-98H-84Z" />
      <LitWindow x={-62} y={-256} w={124} h={136} t={t} />
    </>
  ),
  structure_wooden_latch_door: (_, __, { open }) => (
    <>
      <path fill={INK} d="M-112,0V-340H112V0ZM-126,-356H126V-338H-126Z" />
      {open > 0 && <path fill="#5D7780" d="M-100,-326H100V0H-100Z" />}
      <g transform={`translate(-100,0) scale(${1 - open * 0.86},1) translate(100,0)`}>
        {open > 0 && <path fill={INK} d="M-100,-326H100V0H-100Z" />}
        <path fill="#1D2A32" d={[-92, -62, -32, 6, 36, 66].map((x) => `M${x},-322H${x + 25}V-6H${x}Z`).join("")} />
        <path fill={INK} d="M-100,-250H100V-238H-100ZM-100,-90H100V-78H-100ZM-34,-176H34V-162H-34Z" />
      </g>
    </>
  ),
  structure_small_wooden_table: () => <path fill={INK} d="M-72,-75H72V-66H-72ZM-62,-68H-54L-58,0H-65ZM62,-68H54L58,0H65ZM-58,-56H58V-49H-58Z" />,
  // Buồng lái: đầu xe ở bên phải. Ghế và vô lăng khớp với DRIVER_SEAT trong cabin.ts
  bus_interior: (t) => {
    const sway = Math.sin(t * 2.1) * 9 + Math.sin(t * 3.7) * 3;
    return (
      <>
        <path fill={INK} d="M-150,0V-7H-138V-14H164V0Z" />
        <path fill={INK} d="M-132,-14V-664H-125V-14ZM-137,-14V-150H-120V-14Z" />
        <path fill={INK_SOFT} d="M-68,-68C-60,-72 -62,-82 -64,-92L-78,-186C-80,-196 -78,-204 -76,-212C-76,-224 -84,-228 -94,-226C-104,-224 -107,-216 -104,-204C-104,-196 -108,-190 -106,-178L-92,-84C-90,-70 -80,-64 -68,-68Z" />
        <path fill={INK} d="M-88,-80H-14C-4,-80 0,-75 0,-70C0,-62 -6,-59 -14,-59H-80C-90,-59 -94,-72 -88,-80ZM-72,-60H-24L-30,-48L-22,-38L-30,-28L-24,-14H-72L-66,-28L-74,-38L-66,-48Z" />
        <circle cx="96" cy="-140" r="96" fill="url(#sil-glow)" opacity="0.55" />
        <path fill={INK} d="M72,-14C64,-44 68,-78 80,-98C88,-112 100,-116 112,-122C124,-134 148,-134 164,-124V-14Z" />
        <path fill={LAMP} d="M84,-99C90,-109 100,-113 109,-118L112,-113C103,-108 95,-104 89,-95Z" />
        <path fill={INK} d={ribbon([[84, -62, 6], [40, -104, 4.5], [11, -126, 4]])} />
        <ellipse cx={DRIVER_SEAT.x + DRIVER_SEAT.wheel.x} cy={DRIVER_SEAT.wheel.y} rx="33" ry="8" fill="none" stroke={INK} strokeWidth="6" transform={`rotate(-27 ${DRIVER_SEAT.x + DRIVER_SEAT.wheel.x} ${DRIVER_SEAT.wheel.y})`} />
        <path fill={INK} d={ribbon([[160, -118, 7], [151, -300, 6], [125, -664, 6]], "none")} />
        <path fill={INK} d={`${ribbon([[146, -372, 3.4], [122, -376, 3.4], [100, -346, 3.4]])}`} />
        <path fill={INK} transform="rotate(14 92 -332)" d="M62,-352H122Q130,-352 130,-344V-324Q130,-314 120,-314H64Q54,-314 54,-324V-344Q54,-352 62,-352Z" />
        <path fill={INK_SOFT} transform="rotate(14 92 -332)" d="M62,-345H122V-321H62Z" />
        <g transform={`translate(104,-312) rotate(${sway.toFixed(1)})`}>
          <path fill={INK} d="M-1.6,0H1.6V26H-1.6ZM0,24L9,36L0,48L-9,36ZM-5,46H5L8,70L3,66L0,74L-3,66L-8,70Z" />
        </g>
      </>
    );
  },
  structure_wooden_chair: () => <path fill={INK} d="M-42,-150H-34L-32,-70H36V-60H32L36,0H28L24,-58H-28L-34,0H-42L-38,-62ZM-40,-140H-34V-70H-40ZM-46,-148L-30,-154V-146L-44,-140Z" />,
  structure_motorbike: () => (
    <g transform="translate(74,0)">
      <path fill="none" stroke={INK} strokeWidth="9" d="M-98,-28a26,26 0 1,0 .1,0ZM66,-28a26,26 0 1,0 .1,0Z" transform="translate(0,-26)" />
      <path fill={INK} d="M-140,-76C-120,-92 -80,-90 -50,-86L-20,-84C0,-80 6,-70 20,-66L46,-118L38,-126H26V-134H46L58,-122L80,-62C70,-66 52,-60 44,-44L30,-26H-40L-66,-46L-100,-52L-96,-62C-116,-60 -134,-64 -140,-76Z" />
      <path fill={LAMP_CORE} d="M56,-112L66,-108L64,-96L56,-98Z" />
    </g>
  ),
  structure_shipping_container: () => (
    <>
      <path fill={INK_SOFT} d="M-220,0V-210H220V0Z" />
      <path fill={INK} d="M-224,-214H224V-202H-224ZM-224,-10H224V0H-224ZM-222,-214H-210V0H-222ZM210,-214H222V0H210ZM122,-206H130V-6H122ZM170,-202H174V-8H170Z" />
      <path fill={INK} d={bars(-202, 110, 20, -198, -12, 5)} />
      <path fill={INK} d="M150,-202H155V-8H150ZM190,-202H195V-8H190ZM146,-82H159V-74H146ZM186,-82H199V-74H186ZM126,-178H136V-168H126ZM126,-110H136V-100H126ZM126,-42H136V-32H126ZM204,-178H214V-168H204ZM204,-110H214V-100H204ZM204,-42H214V-32H204Z" />
      <path fill="none" stroke="#8FA3AB" strokeWidth="2.5" d="M167,-96C167,-86 177,-86 177,-96" />
      <circle cx="172" cy="-96" r="3.5" fill={INK} />
      {/* Mã thùng sơn trắng đã tróc, sát mép cửa: vật chứng của cả phim nên phải đọc được */}
      <text x="106" y="-168" textAnchor="end" fill={PAPER} opacity="0.86" fontSize="25" fontWeight="bold" fontFamily="'Arial Narrow', Arial, sans-serif" letterSpacing="2">BN-8402</text>
    </>
  ),
  structure_office_desk_files: (_, __, { tidy }) => (
    <>
      {!tidy && <g transform="translate(-52,0)">
        <path fill={INK} d="M-22,-4H22L18,-8H-18ZM-3,-38H3V-6H-3ZM-24,-46H24V-38H-24ZM-4,-88H4V-44H-4ZM-22,-116H22V-84H-22Z" />
      </g>}
      <path fill={INK_SOFT} d="M36,-75H94V0H36Z" />
      <path fill={INK} d="M-104,-82H104V-73H-104ZM-94,-75H-84V0H-94ZM36,-75H42V0H36ZM88,-75H94V0H88ZM36,-41H94V-36H36ZM36,-8H94V0H36ZM56,-58H72V-52H56ZM56,-26H72V-20H56Z" />
      {!tidy && <path fill={INK} d="M-82,-92H-34V-82H-82ZM-78,-110H-38V-101H-78Z" />}
      {!tidy && <path fill={INK_SOFT} d="M-80,-101H-36V-92H-80Z" />}
      <path fill={PAPER} d="M-10,-82H44L48,-85H-6Z" />
      <path fill={INK} d="M56,-98H68V-82H56ZM68,-95H73V-86H68Z" />
    </>
  ),
};

/** Men sứ: sáng hơn bóng đen một bậc để cái tách nhỏ vẫn đọc ra hình trên nền phòng tối */
const PORCELAIN = "#9AA6AA";
const PORCELAIN_SHADE = "#6E7B81";

const DETAILS: Partial<Record<DetailId, Draw>> = {
  detail_warm_lit_frosted_window: (t) => <LitWindow x={-46} y={-104} w={92} h={100} t={t} />,
  // Đặt ở slot trên không thì gốc là đầu đèn, đặt ở slot mặt đất thì gốc là chân cột
  detail_alley_street_lamp: (_, height, { lit }) => {
    const h = height > 60 ? height : 400;
    return (
      <g transform={height > 60 ? undefined : `translate(0,${-h})`}>
        <path opacity={lit} fill="url(#sil-beam-down)" d={`M-8,-14L-${h * 0.36},${h}H${h * 0.38}L20,-14Z`} />
        <path fill="none" stroke={INK} strokeWidth="6" d={`M120,${h}V-60Q118,-84 60,-60L16,-34`} />
        <path fill={INK} d="M-14,-24C-12,-42 20,-46 26,-28L24,-18H-12Z" />
        <circle cx="6" cy="-14" r="150" fill="url(#sil-glow)" opacity={0.75 * lit} />
        <ellipse cx="6" cy="-16" rx="14" ry="6" fill={lit > 0.5 ? LAMP_CORE : INK_SOFT} />
      </g>
    );
  },
  detail_cut_electric_wire: (t) => (
    <path fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" d={`M-190,-120Q-60,-40 0,-46Q18,-34 ${14 + Math.sin(t * 1.1) * 4},30M${14 + Math.sin(t * 1.1) * 4},30l-5,9M${14 + Math.sin(t * 1.1) * 4},30l5,8`} />
  ),
  detail_krama_bundle_altar: () => (
    <>
      <path d={blob([[-20, -1], [-23, -18], [0, -29], [23, -18], [20, -1], [0, 1]])} fill="url(#sil-krama)" />
      <path fill="#2A1A10" d={ribbon([[0, -27, 4], [-9, -37, 4.4], [-16, -38, 2]]) + ribbon([[0, -27, 4], [10, -38, 4.4], [18, -38, 2]])} />
    </>
  ),
  detail_two_bw_altar_photos: () => (
    <>
      {[-30, 30].map((x, i) => (
        <g key={x} transform={`translate(${x},0)`}>
          <path fill={INK} d="M-22,0V-60H22V0Z" />
          <path fill="#A9824F" d="M-17,-5V-55H17V-5Z" />
          <path fill="#2B1A0E" d={i ? "M-13,-5C-13,-18 -6,-20 -4,-22C-10,-30 -8,-44 0,-44C9,-44 10,-30 4,-22C7,-20 13,-18 13,-5Z" : "M-14,-5C-14,-18 -6,-20 -4,-23C-9,-32 -9,-46 0,-46C9,-46 9,-32 4,-23C7,-20 14,-18 14,-5Z"} />
        </g>
      ))}
    </>
  ),
  detail_wrinkled_ghost_hands_altar: (t) => {
    const hand =
      ribbon([[-82, 14, 9], [-50, 2, 8], [-26, -8, 6]]) + ribbon([[-28, -8, 6], [-14, -14, 7.5], [-2, -13, 6]]) +
      ribbon([[-6, -18, 3], [10, -22, 2.6], [22, -12, 2.2], [28, -2, 1.4]]) + ribbon([[-4, -14, 3], [12, -16, 2.6], [24, -6, 2.2], [28, 2, 1.4]]) +
      ribbon([[-4, -10, 3], [10, -9, 2.6], [20, -1, 2.2], [22, 5, 1.4]]) + ribbon([[-16, -18, 3], [-6, -28, 2.4], [6, -30, 1.8]]);
    const tremble = Math.sin(t * 9) * 0.7;
    return (
      <g fill={INK} filter="url(#sil-rim-warm-right)">
        <path transform={`translate(-34,${tremble})`} d={hand} />
        <path transform={`translate(34,${-tremble}) scale(-1,1)`} d={hand} />
      </g>
    );
  },
  detail_open_krama_cloth: () => <path fill="url(#sil-krama)" d="M-60,2C-52,-10 -30,-8 -22,-14C-6,-20 10,-10 24,-14C40,-16 50,-4 60,2C54,16 40,30 32,34C20,22 -8,24 -22,36C-36,28 -52,14 -60,2Z" />,
  detail_tiny_3watt_bulb: (_, __, { lit }) => <Bulb x={0} y={-10} r={5} glow={64 * lit} />,
  detail_oil_lamp: (t, _, { lit }) => (
    <>
      <circle cy="-34" r={150 + Math.sin(t * 8) * 4 + Math.sin(t * 13.3) * 3} fill="url(#sil-glow)" opacity={(0.85 + Math.sin(t * 8) * 0.06) * lit} />
      <path fill={INK} d="M-15,0H15L10,-8C16,-14 14,-22 7,-25H-7C-14,-22 -16,-14 -10,-8Z" />
      <path fill={lit > 0.5 ? LAMP : INK_SOFT} opacity="0.6" d="M-6,-25C-14,-36 -8,-46 -5,-58H5C8,-46 14,-36 6,-25Z" />
      {lit > 0.1 && <path fill={LAMP_CORE} d="M0,-46C5,-38 4,-30 0,-28C-4,-30 -5,-38 0,-46Z" transform={`rotate(${(Math.sin(t * 5.3) * 5).toFixed(1)},0,-28) scale(1,${(1 + Math.sin(t * 11) * 0.09).toFixed(3)})`} />}
    </>
  ),
  detail_curtain_silhouette: (t) => <LitWindow x={-46} y={-104} w={92} h={100} t={t} />,
  detail_ceramic_ash_urn: () => <path fill={INK} d="M-14,0C-26,-14 -26,-36 -12,-44V-48H12V-44C26,-36 26,-14 14,0ZM-16,-50H16L8,-58H-8ZM-4,-62H4V-56H-4Z" />,
  detail_steaming_teacup_tray: (t) => {
    return (
      <>
        {/* Khay trà rộng ~104px có quai nhô hai bên */}
        <path fill={INK} d="M-52,-8H-42V-4H42V-8H52V-3L45,0H-45L-52,-3Z" />
        {/* Tách trà gốm bên trái + quai C nhô hẳn ra ngoài */}
        <path fill={PORCELAIN} fillRule="evenodd" d="M-30,-30H-2V-14C-2,-6 -8,-4 -16,-4C-24,-4 -30,-6 -30,-14ZM-30,-26C-40,-26 -40,-10 -30,-10V-14C-35,-14 -35,-22 -30,-22Z" />
        <path fill={PORCELAIN_SHADE} d="M-14,-30H-2V-14C-2,-6 -8,-4 -16,-4C-11,-8 -12,-20 -14,-30Z" />
        <path fill={INK} d="M-30,-31H-2V-28H-30Z" />
        {/* Đĩa nhỏ đựng lát chanh + thìa bạc bên phải */}
        <path fill={INK} d="M6,-6H32L28,-4H10Z" />
        <path fill={INK_SOFT} d="M12,-6C14,-14 24,-14 26,-6Z" />
        <path fill="#8FA3AB" d="M29,-6H43C46,-6 47,-4 43,-4H29Z" />
        <Steam x={-16} y={-32} t={t} />
      </>
    );
  },
  detail_pendulum_clock: (t) => (
    <>
      <path fill={INK} d="M-36,0V-14H-31V-204H-36V-212L-22,-226L0,-238L22,-226L36,-212V-204H31V-14H36V0Z" />
      <circle cy="-180" r="23" fill={LAMP} opacity="0.86" />
      <path fill={INK} d={[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => { const [c, k] = [Math.sin((d * Math.PI) / 180), -Math.cos((d * Math.PI) / 180)]; return ribbon([[c * 17, -180 + k * 17, d % 90 ? 0.8 : 1.4], [c * 21, -180 + k * 21, d % 90 ? 0.8 : 1.4]], "none"); }).join("")} />
      <path fill={INK} d={ribbon([[0, -180, 1.8], [-11, -180, 1.4]]) + ribbon([[0, -180, 1.5], [0, -197, 1]])} />
      <path fill="#2B211C" d="M-22,-144H22V-26H-22Z" />
      <g transform={`rotate(${(Math.sin(t * Math.PI) * 9).toFixed(2)},0,-146)`}>
        <path fill={LAMP} opacity="0.75" d="M-1.2,-144H1.2V-58H-1.2ZM-9,-52a9,9 0 1,0 18,0a9,9 0 1,0 -18,0Z" />
      </g>
      <path fill="none" stroke="#4A3A2E" strokeWidth="1.6" d="M-22,-144H22V-26H-22Z" />
    </>
  ),
  // Nhận ra nhờ mấy chiếc bánh tròn dẹt nằm chồng nghiêng và hai chiếc rơi ngoài khay
  detail_biscuit_tray: () => (
    <>
      <path fill={INK} d="M-62,-13H-50L-46,-6H30L34,-13H46L38,0H-54Z" />
      {([[-36, -10], [-12, -9], [13, -10], [-24, -19], [1, -20], [-12, -29]] as const).map(([x, y], i) => (
        <g key={x + y * 100} transform={`translate(${x},${y}) rotate(${[-6, 4, 9, -13, 8, -4][i]})`}>
          <path fill={INK} d="M-15.5,0V-2C-15.5,-12 15.5,-12 15.5,-2V0C15.5,9 -15.5,9 -15.5,0Z" />
          <ellipse cy="-2.4" rx="13" ry="5.8" fill={KRAMA} />
          <path fill={INK} d="M-7,-4.4h3v2.4h-3ZM2,-5.6h3v2.4h-3ZM0,-1h3v2.4h-3Z" />
        </g>
      ))}
      <path fill={INK} d="M51,-1a12.5,12.5 0 1,1 22,-6l-6,7h-12Z" />
      <circle cx="61" cy="-11" r="9.6" fill={KRAMA} />
      <path fill={INK} d="M58,-14h2.6v2.6h-2.6ZM63,-10h2.6v2.6h-2.6ZM57,-8h2.6v2.6h-2.6ZM76,-4h6v4h-6Z" />
    </>
  ),
  // Mặt máy hơi ngửa về phía người xem để thấy hai cuộn băng quay
  detail_tape_recorder: (t) => (
    <>
      <path fill={INK} fillRule="evenodd" d="M-30,-56V-70H30V-56H24V-64H-24V-56ZM-50,-58H50L54,-3V0H-54V-3Z" />
      <path fill={INK_SOFT} d="M-45,-53H45L47,-17H-47Z" />
      {[-21, 21].map((x) => (
        <g key={x} transform={`translate(${x},-35)`}>
          <circle r="14.5" fill={PAPER} />
          <circle r={x < 0 ? 9.5 : 7} fill={INK} />
          <path transform={`rotate(${((t * 95) % 360).toFixed(1)})`} fill={PAPER} d="M-1.6,-6H1.6V6H-1.6ZM-6,-1.6H6V1.6H-6Z" />
        </g>
      ))}
      <path fill="#8FA3AB" d="M-42,-13H-30V-6H-42ZM-26,-13H-14V-6H-26ZM-10,-13H2V-6H-10ZM6,-13H18V-6H6ZM30,-13H42V-6H30Z" />
    </>
  ),
  detail_sleeping_pill_bottle: () => (
    <>
      {/* Thân lọ thủy tinh nằm ngang đổ nghiêng trên mặt bàn */}
      <path fill={INK} d="M-34,-20H6V-16H12V-4H6V0H-34C-37,-6 -37,-14 -34,-20Z" />
      <path fill={PAPER} d="M-24,-17H-5V-3H-24Z" />
      {/* Nắp lọ bật rời bên phải + 2 viên thuốc nhỏ vương vãi */}
      <path fill={INK} d="M24,-13H37L38,-1H23Z" />
      <circle cx="16" cy="-2" r="2.5" fill={PAPER} />
      <circle cx="21" cy="-1.5" r="2.5" fill={PAPER} />
    </>
  ),
  detail_neu_pole: (t) => {
    const sway = Math.sin(t * 1.4) * 5 + Math.sin(t * 3.1) * 2;
    return (
      <>
        <path fill={INK} d={NEU_POLE} />
        <path fill={INK} d={NEU_LEAVES} transform={`rotate(${(sway * 0.25).toFixed(2)},0,-380)`} />
        {[[40, -424, 30], [56, -410, 42], [72, -392, 28]].map(([x, y, len], i) => (
          <g key={x} transform={`translate(${x},${y}) rotate(${(sway * (1.6 + i * 0.5)).toFixed(1)})`}>
            <path stroke={INK} strokeWidth="2" d={`M0,0V${len}`} />
            <path fill={INK} stroke="#6B4A33" strokeWidth="1.5" d={`M-7,${len}H7L9,${len + 17}H-9Z`} />
          </g>
        ))}
      </>
    );
  },
  detail_neu_pole_down: () => (
    <>
      <path fill={INK} d="M-220,-9L60,-14L150,-16V-6L60,-2L-220,1Z" />
      <path stroke="#36434A" strokeWidth="2" d="M-160,-9V-1M-90,-10V-2M-20,-12V-3M50,-13V-3" />
      <path fill={INK} d="M120,-12C150,-34 180,-32 204,-20C180,-22 166,-14 150,-8ZM130,-8C160,-20 196,-16 220,-2C190,-8 160,-4 134,-2ZM96,-10C118,-28 138,-30 156,-26C136,-20 120,-12 106,-6Z" />
      <path fill={INK} stroke="#6B4A33" strokeWidth="1.5" d="M172,-10L188,-12L191,1H170ZM200,-7L214,-5L212,4H198Z" />
    </>
  ),
  // Bóng in trên vách: mờ, không đung đưa theo gió
  detail_neu_pole_shadow: () => <path fill={INK} opacity="0.62" d={NEU_POLE + NEU_LEAVES + "M36,-420H40V-394H46V-376H30V-394H36ZM54,-408H58V-368H65V-350H48V-368H54Z"} />,
  // Nằm bẹt trên sân nên ép dẹt theo chiều dọc
  detail_lime_arrow: () => (
    <g fill="none" stroke={PAPER} strokeLinecap="round" opacity="0.92">
      <path strokeWidth="5" d="M-128,8C-90,-9 90,-9 128,8" />
      <path strokeWidth="3" d="M-128,8H128" />
      <path strokeWidth="5" d="M0,10V-7M-15,-3L0,-9L15,-3" />
      <path strokeWidth="2.5" strokeDasharray="1 9" d="M-146,11C-100,-14 100,-14 146,11M-60,5H70M-100,11H110" />
    </g>
  ),
  // Nhìn từ phía gót, mũi dép quay vào trong
  detail_straw_sandals: () => (
    <>
      {[-20, 20].map((x) => (
        <g key={x} transform={`translate(${x},0) rotate(${x * 0.15})`}>
          <path fill={INK} d="M-15,9C-19,-3 -14,-23 0,-23C14,-23 19,-3 15,9C10,15 -10,15 -15,9Z" />
          <path fill="#A5874E" d="M-13,7C-17,-4 -12,-21 0,-21C12,-21 17,-4 13,7C9,12 -9,12 -13,7Z" />
          <path fill="none" stroke="#5E4A28" strokeWidth="1.5" d="M-10,-14Q0,-11 10,-14M-13,-8Q0,-5 13,-8M-14,-2Q0,1 14,-2M-13,4Q0,7 13,4M0,-21V10" />
          <path fill="none" stroke="#3A2C16" strokeWidth="3.4" strokeLinecap="round" d="M0,-16Q-4,-12 -14,-1M0,-16Q4,-12 14,-1" />
        </g>
      ))}
    </>
  ),
  // Dép nhựa con nít, sáng màu để nhận ra ngay khi quay cận
  detail_child_sandals: () => (
    <>
      {[-13, 13].map((x) => (
        <g key={x} transform={`translate(${x},0) rotate(${x * 0.25})`}>
          <path fill={INK} d="M-10,6C-13,-2 -10,-16 0,-16C10,-16 13,-2 10,6C7,10 -7,10 -10,6Z" />
          <path fill={CLOTH_RED} d="M-8.5,5C-11,-3 -8,-14 0,-14C8,-14 11,-3 8.5,5C6,8 -6,8 -8.5,5Z" />
          <path fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" d="M-9,-3Q0,-11 9,-3" />
          <circle cy="-7" r="2.4" fill={LAMP_CORE} />
        </g>
      ))}
    </>
  ),
  detail_meal_tray: (t) => (
    <>
      <path fill={INK} d="M-66,-10H66L56,0H-56Z" />
      <path fill="#50646D" d="M-66,-12H66V-9H-66Z" />
      <path fill={INK_SOFT} d="M-22,-33H22C21,-20 13,-12 8,-12H-8C-13,-12 -21,-20 -22,-33Z" />
      <path fill="#7A4A22" d="M-20,-33C-14,-40 -6,-36 0,-39C7,-41 14,-35 20,-33Z" />
      <path fill={PAPER} d="M-56,-26H-30C-31,-17 -36,-12 -40,-12H-46C-50,-12 -55,-17 -56,-26ZM-54,-26C-50,-36 -36,-36 -32,-26Z" />
      <path fill={PAPER} d="M28,-20H46C45,-15 42,-12 40,-12H34C32,-12 29,-15 28,-20Z" />
      <path fill={KRAMA} d="M47,-16L64,-16L61,-12H50Z" />
      <path stroke="#A98A5A" strokeWidth="2.4" strokeLinecap="round" d="M-62,-29L-22,-37M-62,-26L-21,-33" />
      <path fill="none" stroke={PAPER} strokeWidth="2" opacity="0.35" d={`M-4,-42C${(-10 + Math.sin(t * 1.6) * 4).toFixed(1)},-54 ${(6 + Math.sin(t * 1.3) * 4).toFixed(1)},-62 0,-76`} />
    </>
  ),
  detail_bamboo_fence: () => (
    <>
      <path fill={INK} d={[-150, -118, -88, -54, -22, 12, 44, 78, 110, 144].map((x, i) => `M${x - 4},2L${x - 5 + (i % 3)},${-84 - (i % 4) * 5}L${x + 1},${-90 - (i % 4) * 5}L${x + 5},${-82 - (i % 4) * 5}V2Z`).join("")} />
      <path fill={INK} d="M-162,-68L160,-64V-57L-162,-61ZM-162,-32L160,-29V-22L-162,-25Z" />
    </>
  ),
  // Bậc trên cùng ngang chân cửa, hai bậc kia đi xuống về phía người xem
  detail_door_steps: () => (
    <>
      <path fill={INK} d="M-175,48H175V74H-175Z" />
      <path fill="#50646D" d="M-175,48H175L172,62H-172Z" />
      <path fill={INK} d="M-148,24H148V50H-148Z" />
      <path fill="#5B7079" d="M-148,24H148L145,38H-145Z" />
      <path fill={INK} d="M-122,0H122V26H-122Z" />
      <path fill="#677D86" d="M-122,0H122L119,14H-119Z" />
    </>
  ),
  detail_house_back_wall: () => (
    <>
      <path fill="#33454B" d="M-560,-420H560V0H-560Z" />
      <path fill="none" stroke="#26353B" strokeWidth="4" d={Array.from({ length: 21 }, (_, i) => `M${-520 + i * 52},-420V0`).join("")} />
      <path fill="#26353B" d="M-560,-214H560V-202H-560ZM-560,-14H560V0H-560Z" />
      <path fill={INK} d={"M-470,-620H470L660,-372" + Array.from({ length: 33 }, (_, i) => `L${640 - i * 40},${i % 2 ? -372 : -392 + (i % 3) * 5}`).join("") + "Z"} />
      <path fill={INK} d="M-560,-400H-544V0H-560ZM544,-400H560V0H544Z" />
    </>
  ),
  // Gốc (0,0) là đáy bát nhang. Khói lên được một đoạn thì gãy ngang rồi bò về bên phải, thấp dần
  detail_smoke_crawling: (t) => (
    <g fill="none" stroke={PAPER} strokeLinecap="round" transform="translate(0,-24)">
      {[0, 1, 2].map((i) => {
        const w = (k: number) => Math.sin(t * 2.2 - k + i * 1.7) * 5;
        const y = -46 - i * 11;
        const d = `M${i * 7 - 7},0C${i * 7 - 9 + w(0)},-20 ${i * 7 - 5},${y + 6} ${26 + i * 4},${y + w(1)}C90,${y - 4 + w(1)} 130,${y + 22 + w(2)} 190,${y + 34 + w(2)}S330,${30 + i * 5 + w(3)} 430,${66 + i * 3}`;
        return (
          <g key={i}>
            <path d={d} strokeWidth="7" opacity="0.16" />
            <path d={d} strokeWidth="2.6" opacity="0.7" strokeDasharray="46 9 22 7" strokeDashoffset={(-t * 62 - i * 23).toFixed(1)} />
          </g>
        );
      })}
    </g>
  ),
  // Nằm bẹt trên đất ướt, mép sáng vì đọng nước. Mũi chân quay về bên phải
  detail_bare_footprints: () => (
    <>
      {[[-125, 20], [-72, 6], [-16, 21], [38, 7], [96, 22]].map(([x, y]) => (
        <g key={x} transform={`translate(${x},${y})`} fill="#05080A" stroke="#7F959C" strokeWidth="1.3">
          <path d="M-24,0C-25,-7 -15,-8 -7,-5C1,-3 6,-8 13,-7C21,-6 21,5 13,6C6,8 1,3 -7,5C-15,8 -23,7 -24,0Z" />
          <ellipse cx="25" cy="-5.5" rx="4.6" ry="2.7" />
          <ellipse cx="26" cy="-1.4" rx="3.4" ry="1.8" />
          <ellipse cx="25" cy="2" rx="3.1" ry="1.6" />
          <ellipse cx="23" cy="5" rx="2.7" ry="1.5" />
          <ellipse cx="20" cy="7.6" rx="2.3" ry="1.3" />
        </g>
      ))}
    </>
  ),
  detail_rice_jar: () => (
    <>
      <path fill={INK} d="M-30,-82C-52,-66 -52,-22 -28,0H28C52,-22 52,-66 30,-82ZM-36,-90H36V-80H-36ZM-10,-97H10V-89H-10Z" />
      <path fill="none" stroke="#4B585F" strokeWidth="2.5" strokeLinecap="round" d="M-36,-58C-42,-42 -38,-22 -28,-10M-34,-70H34" />
    </>
  ),
  detail_low_chair: () => <path fill={INK} d="M-27,-84H-20L-18,-40H25V-32H21L24,0H17L14,-31H-16L-20,0H-27L-24,-35ZM-26,-76H-20V-44H-25ZM-30,-82L-16,-87V-79L-28,-75Z" />,
  detail_ceramic_tea_warmer: (t, _, { lit }) => (
    <>
      <circle cx="0" cy="-12" r={56 + Math.sin(t * 4) * 2} fill="url(#sil-glow)" opacity={0.28 * lit} />
      {/* Dây điện uốn gọn vào ổ cắm âm tường bên phải */}
      <path fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" d="M26,-6Q44,-2 54,-12Q62,-20 68,-20" />
      <path fill={INK} d="M64,-34H80V-14H64Z" />
      <path fill={INK_SOFT} d="M68,-30H76V-18H68Z" />
      {/* Đế hâm nóng gốm sứ tròn dẹt cao ~24px, rộng ~56px */}
      <path fill={INK} d="M-28,-16C-28,-22 -18,-24 0,-24C18,-24 28,-22 28,-16L25,0H-25Z" />
      <path fill={INK_SOFT} d="M-20,-21H20V-17H-20Z" />
      {lit > 0.1 && <circle cx="-10" cy="-8" r="2.5" fill={LAMP} />}
    </>
  ),
  // Dây xoắn cuộn sau lưng máy, không thòng xuống dưới mặt bàn
  detail_landline_phone_base: () => (
    <>
      <path fill="none" stroke={INK} strokeWidth="3" d="M-24,-20C-38,-18 -38,-3 -30,-3S-24,-10 -18,-5" />
      <path fill={INK} d="M-22,0L-15,-19H15L22,0Z" />
      <path fill={INK} d="M-28,-17C-29,-26 -21,-29 -13,-27C-5,-25 5,-25 13,-27C21,-29 29,-26 28,-17L16,-16C15,-20 10,-21 0,-21S-15,-20 -16,-16Z" />
      <path fill={INK_SOFT} d="M-9,-15H9L12,-4H-12Z" />
    </>
  ),
  detail_cctv_monitor: (t, _, { screen }) => {
    const tint = { on: "#22313A", static: "#5C6C72", white: "#F1F7F8", gray: "#77858A", alert: "#22313A", off: "#0D1317" }[screen];
    const glow = { on: 0.28, static: 0.5, white: 1, gray: 0.55, alert: 0.4, off: 0 }[screen];
    const roll = ((t * 11) % 38) - 53;
    const noise = seededRandom(`noise-${Math.floor(t * 15)}`);
    return (
      <>
        <circle cy="-34" r="120" fill="url(#sil-glow-cold)" opacity={glow} />
        <path fill={INK} d="M-16,-4H16V0H-16ZM-5,-12H5V-4H-5ZM-38,-58H38V-10H-38Z" />
        <path fill={tint} d="M-33,-53H33V-15H-33Z" />
        {(screen === "on" || screen === "alert") && (
          <>
            <path fill="none" stroke="#8FA3AB" strokeWidth="2.4" opacity="0.4" d="M0,-53V-15M-33,-34H33" />
            <path fill="#8FA3AB" opacity="0.55" d="M-28,-48H-12V-38H-28ZM-26,-29H-6V-19H-26ZM10,-16L12,-25L14,-21L16,-27L18,-21L20,-26L22,-16Z" />
            <rect x="-33" y={Math.min(-17, roll)} width="66" height="2" fill="#CFE6EC" opacity="0.28" />
            {t % 1.2 < 0.7 && <circle cx="-27" cy="-48" r="2.5" fill={CLOTH_RED} />}
          </>
        )}
        {screen === "alert" && (
          <>
            <path fill="#D9E2E0" d="M-23,-46H23V-22H-23Z" />
            <path fill={CLOTH_RED} d="M-23,-46H23V-41H-23Z" />
            <path fill="#4A5A60" d="M-18,-36H16V-33.5H-18ZM-18,-30H8V-27.5H-18Z" />
          </>
        )}
        {(screen === "static" || screen === "gray") &&
          Array.from({ length: screen === "static" ? 26 : 9 }, (_, i) => {
            const w = 4 + noise() * 22;
            return <rect key={i} x={-33 + noise() * (66 - w)} y={-53 + noise() * 36} width={w} height="1.8" fill={noise() > 0.5 ? "#F1F7F8" : "#0D1317"} opacity={screen === "static" ? 0.75 : 0.22} />;
          })}
      </>
    );
  },
};

/** Hơi nóng: vài dải khói mềm nối nhau bay lên, càng cao càng loãng rồi tan, không phải sợi dây cứng */
const Steam: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g transform={`translate(${x},${y})`} fill={PAPER} filter="url(#sil-steam)" pointerEvents="none">
    {[0, 1, 2, 3].map((i) => {
      const k = (((t * 0.32 + i * 0.25) % 1) + 1) % 1;
      const side = i % 2 ? 1 : -1;
      const at = (h: number): [number, number] => [side * 3 + Math.sin(h * 0.11 - t * 1.5 + i * 2.1) * (1.5 + h * 0.1), -h];
      const [low, high] = [k * 30, k * 30 + 22 + k * 40];
      const wisp = (w: number) => ribbon([0, 0.25, 0.5, 0.75, 1].map((q) => { const [px, py] = at(low + (high - low) * q); return [px, py, 0.3 + Math.sin(q * Math.PI) * w * (0.5 + k * 0.8)] as [number, number, number]; }));
      const fade = Math.sin(k * Math.PI) ** 1.2;
      return (
        <g key={i} opacity={(fade * 0.75).toFixed(2)}>
          <path d={wisp(5)} opacity="0.3" />
          <path d={wisp(2.2)} opacity="0.4" />
        </g>
      );
    })}
  </g>
);

/** Cửa gỗ đặc của nhà phố, biệt thự, văn phòng. Cùng khổ với cửa then cài của nhà quê, nên tay gõ, tay mở vẫn chạm đúng chỗ */
const PanelDoor: React.FC<{ open: number }> = ({ open }) => (
  <>
    <path fill={INK} d="M-112,0V-340H112V0ZM-124,-354H124V-338H-124Z" />
    <path fill="none" stroke="#3A2E27" strokeWidth="2" d="M-104,0V-330H104V0" />
    {open > 0 && <path fill="#5D7780" d="M-100,-326H100V0H-100Z" />}
    <g transform={`translate(-100,0) scale(${1 - open * 0.86},1) translate(100,0)`}>
      <path fill="#1C1613" d="M-100,-326H100V0H-100Z" />
      {[[-306, 84], [-206, 96], [-94, 78]].map(([top, h]) => [-86, 8].map((x) => (
        <g key={`${top}${x}`}>
          <path fill="#33271F" d={`M${x},${top}h78v${h}h-78Z`} />
          <path fill="#241B16" d={`M${x + 9},${top + 9}h60v${h - 18}h-60Z`} />
          <path fill="none" stroke="#5A4636" strokeWidth="1.6" d={`M${x + 9},${top + h - 9}v${18 - h}h60`} />
        </g>
      )))}
      <path fill="#0B0908" d="M-3,-326H3V0H-3Z" opacity="0.7" />
      <path fill={LAMP} opacity="0.85" d="M84,-168H94V-132H84ZM70,-156H92V-150H70Z" />
      <circle cx="89" cy="-139" r="2" fill="#0B0908" />
    </g>
  </>
);

/** Căn nhà mái dốc đứng sau một ô cửa sổ ngoài trời, khi cảnh có cửa sổ mà quên có nhà. Gốc ở chân nhà, cửa sổ nằm giữa tường */
export const HouseBehind: React.FC = () => (
  <g pointerEvents="none">
    <path fill={INK_SOFT} d="M-196,0V-318H196V0Z" />
    <path fill={INK} d="M-236,-304L-150,-420H150L236,-304L226,-296H-226ZM96,-438H128V-400H96ZM-204,-14H204V0H-204ZM-196,-296H-184V0H-196ZM184,-296H196V0H184Z" />
    <path fill={INK} d="M108,-150H172V0H108Z" />
    <path fill="#22313A" d="M114,-144H166V-4H114Z" />
  </g>
);

/** Dây treo của món gắn trần: [x của từng dây, độ cao đầu dây có sẵn] */
const CORDS: Partial<Record<DetailId, [number[], number]>> = {
  detail_flickering_ceiling_lamp: [[-42, 42], -44], detail_ceiling_fan: [[0], -74], detail_surveillance_camera: [[0], 2], detail_blood_lantern: [[0], -98],
};
/** Nối dây lên tới trần nhà, để đèn, quạt không treo vào khoảng không */
export const CeilingCord: React.FC<{ id: DetailId; scale: number }> = ({ id, scale }) => {
  const cord = CORDS[id];
  return cord ? <path pointerEvents="none" transform={`scale(${scale})`} fill="none" stroke={INK_SOFT} strokeWidth="2.4" d={cord[0].map((x) => `M${x},${cord[1]}V-900`).join("")} /> : null;
};

export const hasNativeStructure = (id: StructureId) => id in STRUCTURES;
export const hasNativeDetail = (id: DetailId) => id in DETAILS;

/**
 * Bản cũ sống bằng màu (đèn lồng, bùa) hoặc bằng độ trong suốt (ma, sương, người ở xa).
 * Chỉ ép tông nhẹ bằng "sil-ink": bộ lọc "sil-recast" sẽ xoá mất chúng.
 */
const LIGHT_TOUCH: ReadonlySet<DetailId> = new Set<DetailId>([
  "detail_blood_lantern", "detail_hanging_talisman", "detail_will_o_wisp",
  "detail_npc_silhouette_standing", "detail_npc_silhouette_walking", "detail_npc_crowd_group", "detail_npc_crowd_walking",
  "detail_peeking_shadow_door", "detail_distant_mist_figure", "detail_shadow_hand_reach", "detail_eerie_glowing_eyes", "detail_faceless_hair_ghost",
  "detail_ghost_aura_cold_mist", "detail_ghost_aura_blood_curse", "detail_ghost_aura_void_vortex", "detail_ghost_hand_gentle_pat",
  "detail_water_droplets", "detail_wet_footprints", "detail_glass_wiping_condensation", "detail_dust_motes_cobwebs",
]);

/** Bác tài có sẵn của buồng lái, khi cảnh không có nhân vật nào cầm lái */
const HOUSE_DRIVER: ActorConfig = {
  id: "bac_tai", base: "male_adult", costume: "outfit_electrician_uniform", face: "face_calm", pose: "pose_driving_car", facing: "right", slot: "center",
  shoulderItem: "shoulder_towel", seat: { hip: DRIVER_SEAT.hip, floor: DRIVER_SEAT.floor, wheel: DRIVER_SEAT.wheel },
};
const HouseDriver: React.FC<{ time: number; rimFilter?: string }> = ({ time, rimFilter }) => (
  <g transform={`translate(${DRIVER_SEAT.x},${-seatLift(HOUSE_DRIVER, HOUSE_DRIVER.pose)})`}>
    <SilhouetteCharacter actor={HOUSE_DRIVER} state={{ pose: HOUSE_DRIVER.pose, facing: "right" }} time={time} rimFilter={rimFilter} />
  </g>
);

/** Bộ lọc cho một đạo cụ cũ. Đèn ống giữ nguyên màu gốc vì cả hai bộ lọc đều làm nó tắt sáng. */
const legacyFilter = (id: DetailId) => (id === "detail_flickering_ceiling_lamp" ? undefined : LIGHT_TOUCH.has(id) ? "url(#sil-ink)" : "url(#sil-recast)");

export const SilhouetteStructure: React.FC<{
  id: StructureId;
  scale: number;
  facing?: FacingDirection;
  isShaking?: boolean;
  showAnchor?: boolean;
  time: number;
  rimFilter?: string;
  live?: PropState;
  /** Buồng lái: đã có người trong cảnh cầm lái, hoặc ghế lái để trống */
  unmanned?: boolean;
  /** Nhà quê, chùa, chòi dùng cửa ván then cài. Nơi khác thì cùng món đó vẽ thành cửa gỗ đặc */
  rustic?: boolean;
  tidy?: boolean;
}> = ({ id, scale, facing = "right", isShaking, showAnchor, time, rimFilter, live, unmanned, rustic, tidy }) => {
  const draw: Draw | undefined = id === "structure_wooden_latch_door" && !rustic ? (_, __, { open }) => <PanelDoor open={open} /> : STRUCTURES[id];
  const rim = rimFilter ? `url(#${rimFilter})` : undefined;
  const jolt = isShaking ? 1 : live?.shake ?? 0;
  const shake = jolt ? Math.sin(time * 52) * 2.4 * jolt * (live?.shake ? 1.6 : 1) : 0;
  if (!draw) {
    return (
      <g filter={rim} transform={live?.shake ? `translate(${shake.toFixed(1)},0)` : undefined}>
        <g filter="url(#sil-recast)">
          <StructureRenderer id={id} scale={scale} facing={facing} isShaking={isShaking} showAnchor={showAnchor} />
        </g>
      </g>
    );
  }
  const place = `translate(${shake.toFixed(1)},0) scale(${(facing === "left" ? -1 : 1) * scale},${scale})`;
  return (
    <>
      <g filter={rim}>
        <g transform={place}>{draw(time, 0, tidy ? { ...(live ?? AT_REST), tidy } : live ?? AT_REST)}</g>
      </g>
      {id === "bus_interior" && !unmanned && <g filter={rim}><g transform={place}><HouseDriver time={time} /></g></g>}
    </>
  );
};

export const SilhouetteDetail: React.FC<{ id: DetailId; scale: number; showAnchor?: boolean; time: number; height?: number; live?: PropState; rimFilter?: string }> = ({ rimFilter, ...rest }) => {
  const art = drawDetail(rest);
  return rimFilter ? <g filter={`url(#${rimFilter})`}>{art}</g> : art;
};

const drawDetail = ({ id, scale, showAnchor, time, height = 0, live }: { id: DetailId; scale: number; showAnchor?: boolean; time: number; height?: number; live?: PropState }) => {
  if (isItem(id)) {
    const [deg, flat, x0, , x1, bottom] = ITEM_REST[id];
    return (
      <g transform={`scale(${scale}) translate(${-(x0 + x1) / 2},${-bottom}) scale(${RIG_SCALE},${RIG_SCALE * flat}) rotate(${deg})`}>
        <SilhouetteHeldItem itemId={id} at={{ x: 0, y: 0 }} from={{ x: -60, y: 0 }} unit={1 / RIG_SCALE} time={time} />
      </g>
    );
  }
  const draw = DETAILS[id];
  if (!draw) {
    return (
      <g filter={legacyFilter(id)} opacity={id.startsWith("detail_ghost_aura") ? 0.45 : 1}>
        <DetailRenderer id={id} scale={scale} showAnchor={showAnchor} />
      </g>
    );
  }
  return <g transform={`scale(${scale})`}>{draw(time, Math.max(0, height) / scale, live ?? AT_REST)}</g>;
};

