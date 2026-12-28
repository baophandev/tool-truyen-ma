import React from "react";
import { seededRandom } from "./geometry";
import { INK, INK_SOFT, LAMP, LAMP_CORE } from "./style";

/**
 * CÔNG TRÌNH NHÌN TỪ NGOÀI: biệt thự, khối nhà nhiều tầng, ngôi chùa.
 * Dùng cho những giây đầu cảnh cho xem nơi chốn, và dùng được như mọi công trình khác. Gốc ở chân nhà, giữa mặt tiền.
 */
const GLASS = "#22313A";
const f = (n: number) => n.toFixed(1);

/** Một cây thông: thân mảnh, các tầng lá xoè dần xuống dưới */
export function pine(x: number, y: number, h: number, r: () => number): string {
  const w = h * (0.19 + r() * 0.05);
  const lean = (r() - 0.5) * h * 0.05;
  let left = "";
  let right = "";
  const tiers = 6;
  for (let i = 1; i <= tiers; i++) {
    const at = y - h + (h * 0.86 * i) / tiers;
    const half = w * (i / tiers) * (0.86 + r() * 0.3);
    const mid = x + lean * (1 - i / tiers);
    left += `L${f(mid - half * 0.42)},${f(at - h * 0.035)}L${f(mid - half)},${f(at)}`;
    right = `L${f(mid + half)},${f(at)}L${f(mid + half * 0.42)},${f(at - h * 0.035)}${right}`;
  }
  return `M${f(x + lean)},${f(y - h)}${left}L${f(x - h * 0.014)},${f(y - h * 0.14)}V${f(y + 6)}h${f(h * 0.028)}V${f(y - h * 0.14)}${right}Z`;
}

/** Khung cửa kính chia ô, có đèn bên trong hoặc tối */
const Pane: React.FC<{ x: number; y: number; w: number; h: number; cols?: number; rows?: number; lit?: boolean }> = ({ x, y, w, h, cols = 2, rows = 2, lit }) => (
  <>
    {lit && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.5} ry={h * 1.3} fill="url(#sil-glow)" opacity="0.55" />}
    <path fill={INK} d={`M${x - 4},${y - 4}h${w + 8}v${h + 9}h${-w - 8}Z`} />
    <path fill={lit ? LAMP : GLASS} d={`M${x},${y}h${w}v${h}h${-w}Z`} />
    {lit && <path fill={LAMP_CORE} opacity="0.4" d={`M${x + w * 0.2},${y + h * 0.3}h${w * 0.6}v${h * 0.7}h${-w * 0.6}Z`} />}
    <path fill={INK} d={`${Array.from({ length: cols - 1 }, (_, i) => `M${f(x + (w * (i + 1)) / cols - 1.2)},${y}h2.4v${h}h-2.4Z`).join("")}${Array.from({ length: rows - 1 }, (_, i) => `M${x},${f(y + (h * (i + 1)) / rows - 1.2)}h${w}v2.4h${-w}Z`).join("")}`} />
  </>
);

/** Biệt thự kiểu Pháp: đầu hồi dốc bên trái, mái dài, cửa sổ mái, ống khói, hiên kính bên phải */
export const Villa: React.FC<{ lit: boolean }> = ({ lit }) => (
  <>
    <path fill={INK_SOFT} d="M-150,0V-186L-84,-276L-18,-186V0ZM-20,0V-168H118V0ZM116,0V-86H190V0Z" />
    {/* Mái */}
    <path fill={INK} d="M-168,-168L-84,-296L0,-168L-10,-162L-84,-270L-158,-162ZM-52,-240L-38,-250H92L136,-158H-16ZM110,-84L122,-106H186L202,-84Z" />
    <path fill={INK} d="M70,-296H94V-226H70ZM64,-302H100V-292H64Z" />
    {/* Cửa sổ mái */}
    <path fill={INK} d="M10,-196L36,-226L62,-196V-168H10Z" />
    <Pane x={24} y={-198} w={24} h={24} />
    {/* Khung gỗ đầu hồi, chân tường đá, bậc thềm */}
    <path fill={INK} d="M-150,-104H-18V-98H-150ZM-86,-262H-82V-190H-86ZM-154,-12H194V0H-154ZM-20,-92H118V-87H-20Z" />
    <Pane x={-116} y={-176} w={64} h={62} cols={3} rows={2} lit={lit} />
    <Pane x={-128} y={-80} w={36} h={54} />
    <Pane x={-76} y={-80} w={36} h={54} />
    <Pane x={62} y={-72} w={38} h={46} />
    <Pane x={62} y={-152} w={38} h={46} />
    <Pane x={-6} y={-152} w={38} h={46} />
    {/* Cửa chính có mái che và ngọn đèn nhỏ */}
    <path fill={INK} d="M-8,-78H40V0H-8ZM-18,-84L16,-102L50,-84V-78H-18Z" />
    <path fill={GLASS} d="M-2,-70H34V-46H-2Z" />
    <Pane x={126} y={-72} w={56} h={58} cols={4} rows={2} />
  </>
);

/** Cả triền đồi có ngôi biệt thự ở trên: dốc đứng, kè đá, cột chống hiên, hàng thông và lối bậc đá */
const HILL_PINES = (() => {
  const r = seededRandom("villa-hill");
  return ([[-430, -34, 190], [-372, -66, 240], [-318, -96, 214], [-262, -136, 262], [-206, -150, 196], [246, -96, 214], [292, -62, 250], [352, -30, 190], [414, -8, 150]] as const).map(([x, y, h]) => pine(x, y, h, r)).join("");
})();
export const HillVilla: React.FC<{ lit: boolean }> = ({ lit }) => (
  <>
    <path fill={INK} d={HILL_PINES} />
    <g transform="translate(0,-150)"><Villa lit={lit} /></g>
    <path fill={INK} d="M-560,4C-470,-10 -420,-40 -350,-84C-290,-122 -250,-146 -190,-152H150L166,-132C200,-120 220,-104 262,-84C330,-50 400,-14 540,4Z" />
    {/* Hiên chìa ra khỏi sườn dốc, đứng trên cột */}
    <path fill={INK} d="M110,-156H236V-146H110ZM172,-150H178V-90H172ZM200,-150H206V-84H200ZM226,-150H232V-72H226ZM150,-150L206,-104V-96L150,-140ZM112,-178H236V-174H112Z" />
    <path fill={INK} d={Array.from({ length: 11 }, (_, i) => `M${112 + i * 12},-176h2.4v24h-2.4Z`).join("")} />
    {/* Lối bậc đá uốn lên nhà */}
    <path fill="none" stroke={INK_SOFT} strokeWidth="7" strokeDasharray="13 7" d="M-96,2C-10,-10 60,-26 34,-56C10,-82 -70,-84 -44,-112C-30,-128 -2,-136 12,-150" />
    <path fill={INK_SOFT} opacity="0.8" d="M-176,-144H-40V-128H-168ZM44,-144H140V-126H52Z" />
  </>
);

/** Khối nhà nhiều tầng: bệnh viện, trường học, khách sạn, chung cư, công sở. Vài ô còn đèn */
const BLOCK_LIT = new Set(["1|2", "3|6", "4|1"]);
export const BigBlock: React.FC<{ lit: boolean }> = ({ lit }) => (
  <>
    <path fill={INK_SOFT} d="M-230,0V-372H230V0Z" />
    <path fill={INK} d="M-244,-372H244V-358H-244ZM-60,-372V-404H60V-372ZM-190,-372V-392H-140V-372ZM150,-372V-430H154V-372ZM-240,-14H240V0H-240Z" />
    <path fill={INK} d={[0, 1, 2, 3].map((i) => `M-234,${-296 + i * 66}H234V${-290 + i * 66}H-234Z`).join("")} />
    <path fill={INK} d="M-56,-372H-48V0H-56ZM48,-372H56V0H48Z" />
    {[0, 1, 2, 3, 4].flatMap((row) =>
      [0, 1, 2, 3, 4, 5, 6, 7].filter((col) => row < 4 || (col !== 3 && col !== 4)).map((col) => (
        <Pane key={`${row}|${col}`} x={-216 + col * 57 + (col > 3 ? 4 : 0)} y={-344 + row * 66} w={30} h={36} lit={lit && BLOCK_LIT.has(`${row}|${col}`)} />
      )))}
    {/* Sảnh chính */}
    <path fill={INK} d="M-84,-92H84V-80H-84ZM-78,-82H-70V0H-78ZM70,-82H78V0H70ZM-44,-72H44V0H-44Z" />
    <path fill={GLASS} d="M-38,-66H-3V0H-38ZM3,-66H38V0H3Z" />
  </>
);

/** Nhà ga trên đèo: tháp đồng hồ ở giữa, cánh trái bắc trên vòm đường ray, cánh phải ăn vào vách đá */
export const BorderStation: React.FC<{ lit: boolean }> = ({ lit }) => (
  <>
    <path fill={INK} d="M150,0L168,-196L190,-262L214,-288L236,-352L268,-374L292,-330L318,-300L330,-214L362,-150L374,-64L404,0Z" />
    <path fill={INK_SOFT} fillRule="evenodd" d="M-270,0V-262H-40V0ZM-236,0H-74V-52C-74,-112 -236,-112 -236,-52Z" />
    <path fill={INK_SOFT} d="M40,0V-206H232V0ZM-48,0V-388H48V0Z" />
    <path fill={INK} d="M-292,-256L-250,-312H-40V-256ZM40,-200V-262H214L250,-200ZM-284,-126H-40V-112H-284ZM-280,0V-262H-268V0ZM40,-104H232V-97H40Z" />
    <path fill={INK} d="M-62,-392H62V-376H-62ZM-58,-390L0,-478L58,-390ZM-2.5,-506H2.5V-470H-2.5ZM-52,-388H-44V0H-52ZM44,-388H52V0H44ZM-56,-266H56V-256H-56ZM-206,-344H-190V-300H-206ZM150,-296H166V-254H150Z" />
    {lit && <circle cy="-320" r="120" fill="url(#sil-glow)" opacity="0.6" />}
    <circle cy="-320" r="38" fill={INK} />
    <circle cy="-320" r="31" fill={lit ? LAMP : GLASS} />
    <path fill={INK} d="M-2.6,-346H2.6V-318H-2.6ZM-2,-322L15,-311L12.5,-307L-3,-317ZM-2,-350H2V-344H-2ZM-2,-296H2V-290H-2ZM-31,-322H-25V-318H-31ZM25,-322H31V-318H25Z" />
    <Pane x={-236} y={-232} w={38} h={62} />
    <Pane x={-176} y={-232} w={38} h={62} lit={lit} />
    <Pane x={-116} y={-232} w={38} h={62} />
    <Pane x={74} y={-180} w={38} h={52} />
    <Pane x={150} y={-180} w={38} h={52} />
    <Pane x={74} y={-76} w={38} h={52} />
    <Pane x={150} y={-76} w={38} h={52} />
    <path fill={INK} d="M-34,0V-78C-34,-116 34,-116 34,-78V0ZM-54,-120H54V-110H-54Z" />
    <path fill={GLASS} d="M-25,-2V-76C-25,-102 25,-102 25,-76V-2Z" />
    <path fill={INK} d="M-2,-100H2V0H-2ZM-25,-70H25V-65H-25Z" />
  </>
);

/** Ngôi chùa hai tầng mái cong, có bậc tam cấp */
const roof = (y: number, w: number, h: number) =>
  `M${-w - 34},${y - 26}Q${-w},${y + 2} ${-w * 0.6},${y}H${w * 0.6}Q${w},${y + 2} ${w + 34},${y - 26}Q${w - 6},${y - 20} ${w * 0.62},${y - h}H${-w * 0.62}Q${-w + 6},${y - 20} ${-w - 34},${y - 26}Z`;
export const Pagoda: React.FC<{ lit: boolean }> = ({ lit }) => (
  <>
    <path fill={INK_SOFT} d="M-168,-20V-140H168V-20ZM-104,-190V-252H104V-190Z" />
    <path fill={INK} d={roof(-134, 206, 62) + roof(-246, 140, 66)} />
    <path fill={INK} d="M-92,-312H92V-304H-92ZM-92,-308Q-116,-312 -112,-336Q-100,-320 -84,-320ZM92,-308Q116,-312 112,-336Q100,-320 84,-320ZM-10,-312L0,-346L10,-312Z" />
    <path fill={INK} d={[-160, -96, -40, 32, 88, 152].map((x) => `M${x},-140h9v122h-9Z`).join("")} />
    <Pane x={-30} y={-112} w={60} h={92} cols={4} rows={3} lit={lit} />
    <Pane x={-82} y={-104} w={36} h={60} cols={3} />
    <Pane x={46} y={-104} w={36} h={60} cols={3} />
    <path fill={GLASS} d={[-84, -28, 28].map((x) => `M${x},-236h56v34h-56Z`).join("")} />
    <path fill={INK} d="M-86,-240H86V-234H-86ZM-30,-236H-26V-200H-30ZM26,-236H30V-200H26ZM-196,-22H196V-10H-196ZM-216,-11H216V0H-216Z" />
  </>
);
