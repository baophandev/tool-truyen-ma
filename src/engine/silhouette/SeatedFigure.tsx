import React from "react";
import { evaluateActorAtTime } from "../motionUtils";
import { getDefaultCostumeForBase } from "../layoutRouter";
import type { ActorConfig } from "../types";
import { poseActor } from "./actorPose";
import { hasLivingFace, headProfile, MOODS, type MoodSpec } from "./expression";
import { FaceDetail } from "./FaceDetail";
import { blob, ribbon, type Pt } from "./geometry";
import { SilhouetteHeldItem } from "./SilhouetteHeldItem";
import { HAIR, HairSheen, Hand, HEAD_BACK, Headband, HeadGear } from "./SilhouetteCharacter";
import { INK, mix } from "./style";
import { EYE_GLINT, getDefaultHeadItem, getHairStyle, resolveAccent, WARDROBE, type HairStyle } from "./wardrobe";

/**
 * NGƯỜI NGỒI NHÌN THẲNG
 * Khung xương của công cụ chỉ có hình nhìn ngang. Trong ô tô, máy đứng trước đầu xe hoặc sau lưng ghế, nên cần người nhìn chính diện và nhìn từ sau.
 * Nét mặt, cử chỉ, hướng ngoái đầu vẫn lấy từ poseActor, nên JSON viết như mọi cảnh khác.
 * Gốc toạ độ là chân cổ, đơn vị là đơn vị khung xương.
 */
const LIGHT = "#E9E2D0";
const f = (v: number) => v.toFixed(2);

const FACE = "M-33,-14C-34,-34 -20,-46 0,-46C20,-46 34,-34 33,-14C33,2 31,16 24,28C17,38 8,44 0,44C-8,44 -17,38 -24,28C-31,16 -33,2 -33,-14Z";
/** Phần tóc nằm trên trán. Tóc phía sau dùng chung hình nhìn từ sau lưng */
const FRINGE: Record<HairStyle, string> = {
  headless: "", bald: "",
  short: "M-37,-2C-42,-34 -22,-55 2,-54C28,-54 42,-34 37,-2L32,-14C30,-28 20,-31 8,-30C-8,-29 -26,-32 -32,-14Z",
  tousled: "M-38,0L-43,-26L-30,-46L-20,-57L-8,-50L4,-60L16,-50L32,-46L42,-24L37,0L31,-18L20,-27L10,-19L-2,-30L-12,-19L-24,-27L-32,-14Z",
  bun: "M-36,0C-42,-34 -22,-50 0,-50C22,-50 42,-34 36,0C33,-20 18,-34 0,-36C-18,-34 -33,-20 -36,0Z",
  ponytail: "M-36,0C-42,-34 -22,-52 0,-52C22,-52 42,-34 36,0C33,-22 14,-34 -6,-36C-20,-32 -33,-18 -36,0Z",
  long: "M-40,40C-46,-10 -42,-52 0,-53C42,-52 46,-10 40,40C36,20 36,-6 28,-22C16,-30 4,-36 -2,-38C-10,-32 -22,-26 -29,-18C-36,-4 -35,20 -40,40Z",
  drape: "M-44,150C-50,60 -48,-52 0,-54C48,-52 50,60 44,150L30,118L24,146L15,96L9,40C8,10 6,-12 3,-26C0,-12 -4,14 -6,44L-13,104L-24,150L-32,116Z",
  braid: "M-36,0C-42,-34 -22,-52 0,-52C22,-52 42,-34 36,0C32,-22 16,-32 0,-38C-16,-32 -32,-22 -36,0Z M-41,6a10,13 0 1,0 .1,0Z M41,6a10,13 0 1,0 .1,0Z M-42,30a9,13 0 1,0 .1,0Z M42,30a9,13 0 1,0 .1,0Z M-42,54a8,13 0 1,0 .1,0Z M42,54a8,13 0 1,0 .1,0Z M-42,78L-35,104L-49,104Z M42,78L49,104L35,104Z",
  bob: "M-44,34C-50,-14 -40,-53 0,-53C40,-53 50,-14 44,34C38,32 35,10 33,-13L-33,-13C-35,10 -38,32 -44,34Z",
};

const FrontHat: React.FC<{ item: string; tint: string }> = ({ item, tint }) => {
  switch (item) {
    case "cap":
      return <><path d="M-41,-14C-46,-50 -22,-63 0,-63C22,-63 46,-50 41,-14Z" fill={tint} /><path d="M-40,-20C-20,-30 20,-30 40,-20C44,-8 34,-6 26,-9C10,-14 -10,-14 -26,-9C-34,-6 -44,-8 -40,-20Z" fill={mix(tint, INK, 0.45)} /></>;
    case "head_safety_helmet":
    case "head_motorbike_helmet":
      return <><path d="M-50,-10C-54,-54 -26,-70 0,-70C26,-70 54,-54 50,-10C40,-24 -40,-24 -50,-10Z" fill={tint} /><path d="M-52,-14C-24,-28 24,-28 52,-14L48,-7C24,-19 -24,-19 -48,-7Z" fill={mix(tint, INK, 0.5)} /></>;
    case "head_talisman_mask":
      return <path d="M-13,-40L13,-41L15,40L-12,42Z M-6,-28L6,-28L1,-8L7,8L-5,24" fill="#D8B04A" stroke={INK} strokeWidth="2" />;
    case "head_funeral_band":
      return <path d="M-38,-30C-14,-23 14,-23 38,-30L38,-17C14,-10 -14,-10 -38,-17Z M34,-26L50,92L38,84L30,-14Z" fill="#D9DED8" />;
    default:
      return <HeadGear item={item as never} back tint={tint} />;
  }
};

const FrontFace: React.FC<{ mood: MoodSpec; blink: number; gaze: number; opacity: number; time: number; shift: number }> = ({ mood, blink, gaze, opacity, time, shift }) => {
  const open = Math.max(0, mood.lid * (1 - blink));
  const eye = (s: 1 | -1) => {
    // Quay mặt thì con mắt phía xa hẹp lại rồi khuất hẳn
    const w = Math.max(0, 1 - Math.max(0, s * shift) * 0.034) * 8.4;
    if (w < 1.5) return null;
    const cx = s * 14.2 + shift;
    const top = -5.5 - 6 * open;
    const low = -3 - mood.squint * 3.2 * Math.min(1, open + 0.2);
    const inner = -5 + mood.brow * 2.4;
    const outer = -5 - mood.brow * 1.5;
    const [l, r] = s > 0 ? [inner, outer] : [outer, inner];
    const lens = `M${f(cx - w)},${f(l)}C${f(cx - w * 0.4)},${f(top)} ${f(cx + w * 0.4)},${f(top)} ${f(cx + w)},${f(r)}C${f(cx + w * 0.4)},${f(low + 2)} ${f(cx - w * 0.4)},${f(low + 2)} ${f(cx - w)},${f(l)}Z`;
    const id = `fe-${lens}`.replace(/[^a-z0-9]/gi, "_");
    const brow = -17 - mood.lift * 4 - Math.max(0, open - 1) * 3 + blink;
    const px = cx + gaze * 4;
    return (
      <g key={s}>
        {open > 0.12 ? (
          <>
            <clipPath id={id}><path d={lens} /></clipPath>
            <path d={lens} fill={LIGHT} />
            <g clipPath={`url(#${id})`}>
              <circle cx={f(px)} cy="-6.2" r={f(4.3 * (0.5 + mood.pupil * 0.5))} fill="#1A1512" />
              <circle cx={f(px + 1.4)} cy="-7.8" r="1.1" fill="#FFFFFF" />
            </g>
          </>
        ) : <path d={`M${f(cx - w)},${f(l)}Q${f(cx)},-1.6 ${f(cx + w)},${f(r)}`} fill="none" stroke={LIGHT} strokeWidth="1.4" strokeLinecap="round" />}
        <path d={`M${f(cx - w * 1.15)},${f(brow + (s > 0 ? mood.brow * 4.4 : -mood.brow * 1.6))}Q${f(cx)},${f(brow - 2.8)} ${f(cx + w * 1.15)},${f(brow + (s > 0 ? -mood.brow * 1.6 : mood.brow * 4.4))}`} fill="none" stroke={LIGHT} strokeOpacity="0.62" strokeWidth="2.2" strokeLinecap="round" />
        {mood.tear > 0.3 && [0, 0.55].map((p) => {
          const k = (time * 0.45 + p + (s > 0 ? 0.2 : 0)) % 1;
          return <path key={p} transform={`translate(${f(cx + s * 2)},${f(k * 34)}) scale(${f(Math.min(1, k * 5))})`} d="M0,-4C2.4,-0.5 2.4,2.6 0,2.8C-2.4,2.6 -2.4,-0.5 0,-4Z" fill="#DDF0F2" opacity={f((1 - k ** 4) * mood.tear)} />;
        })}
      </g>
    );
  };
  const mx = shift * 1.05;
  const my = 26 + mood.jaw * 2;
  const half = 9.5 - mood.jaw * 1.5;
  const curve = mood.mouth * 4;
  return (
    <g opacity={f(opacity)}>
      {eye(-1)}{eye(1)}
      <path d={`M${f(shift * 1.25 - 1)},4C${f(shift * 1.5 - 4)},12 ${f(shift * 1.3 - 5)},14 ${f(shift * 1.25)},15`} fill="none" stroke={LIGHT} strokeOpacity="0.3" strokeWidth="1.6" strokeLinecap="round" />
      {mood.jaw > 0.08
        ? <path d={`M${f(mx - half)},${f(my - curve * 0.4)}Q${f(mx)},${f(my + curve * 0.5 - 1)} ${f(mx + half)},${f(my - curve * 0.4)}Q${f(mx)},${f(my + 3 + mood.jaw * 16)} ${f(mx - half)},${f(my - curve * 0.4)}Z`} fill="#050607" stroke={LIGHT} strokeOpacity="0.5" strokeWidth="1.3" />
        : <path d={`M${f(mx - half)},${f(my - curve * 0.5)}Q${f(mx)},${f(my + curve)} ${f(mx + half)},${f(my - curve * 0.5)}`} fill="none" stroke={LIGHT} strokeOpacity="0.55" strokeWidth="1.7" strokeLinecap="round" />}
    </g>
  );
};

export interface SeatedFigureProps {
  actor: ActorConfig;
  time: number;
  duration: number;
  /** "face": máy ở trước mặt. "back": máy ở sau lưng */
  from: "face" | "back";
  /** Quay đầu sang một bên khung hình: -1 trái, 1 phải. Dùng khi nói chuyện với người ngồi cạnh */
  turn?: number;
  /** Ngoái ra sau thì quay qua phía nào của khung hình */
  backTurn?: 1 | -1;
  /** Hai chỗ nắm trên vành vô lăng, tính từ chân cổ. Bỏ trống thì tay để trên đùi */
  wheel?: { left: Pt; right: Pt };
  /** Chúi tới trước khi xe phanh */
  jolt?: number;
  /** Mặt được hắt sáng: 0 chìm trong tối, 1 thấy rõ */
  lit?: number;
  /** Màu người và màu mặt */
  ink?: string;
  skin?: string;
  faceDetail?: number;
  /** Đứng ngoài đường: vẽ thêm phần từ hông xuống chân */
  standing?: boolean;
  /** Nghẹo đầu, độ */
  tilt?: number;
}

export const SeatedFigure: React.FC<SeatedFigureProps> = ({ actor, time, duration, from, turn = 0, backTurn = 1, wheel, jolt = 0, ink = INK, skin, lit = 1, faceDetail = 1, tilt = 0, standing }) => {
  const garment = WARDROBE[actor.costume ?? getDefaultCostumeForBase(actor.base)] ?? WARDROBE.outfit_modern_casual;
  const state = evaluateActorAtTime(actor, time, duration);
  const { body, sk, skull, acted, breath, held, heldFront, talking, targets } = poseActor(standing ? actor : { ...actor, seat: { hip: 72, floor: 0 } }, state, time, duration);
  const syllable = talking ? Math.max(0, Math.sin(time * 14.5) * 0.5 + Math.sin(time * 9.1) * 0.4) * (Math.sin(time * 1.9) > -0.75 ? 0.5 : 0) : 0;
  const plain = acted?.mood ?? MOODS.neutral;
  const mood = { ...plain, jaw: Math.min(1, plain.jaw + syllable) };
  const living = hasLivingFace(actor);
  const glint = EYE_GLINT[actor.face];
  const hair = getHairStyle(actor.base, actor.face, actor.costume);
  const headGear = getDefaultHeadItem(garment, actor.headItem);
  const accent = resolveAccent(actor, headGear);
  const scarf = accent ? (accent.part === "scarf" ? accent.color : undefined) : garment.scarf;

  const g = body.girth;
  const w = 58 * (0.35 + g * 0.65);
  const shrug = (targets.shrug ?? 0) * 0.5 - breath * 0.8;
  const sink = body.hunch * 20 + jolt * 26;
  const lean = Math.max(-0.05, Math.min(0.3, (targets.lean + 4) / 130 + jolt * 0.16));

  const grown = body.stature * (actor.scale ?? 1) * (1 + lean * (from === "face" ? 1 : -0.4));
  /** Trẻ con, người còng thấp hơn nên cả người hạ xuống, mắt không ngang người lớn */
  const drop = (1 - body.stature) * 120;

  /**
   * Góc quay đầu so với ống kính, độ: 0 nhìn thẳng vào máy, 180 quay lưng hẳn.
   * Ngoái ra sau (`look` xuống -1) thì quay trọn qua phía ghế bên cạnh.
   */
  const look = Math.acos(Math.max(-1, Math.min(1, skull.look))) * (180 / Math.PI);
  // Cổ người chỉ quay tới chừng 150 độ
  const own = Math.min(150, look) * backTurn;
  const yaw = from === "face" ? own + turn * 34 * (1 - look / 180) : 180 - own + (look < 90 ? -turn * 34 : 0);
  const a = ((((yaw + 180) % 360) + 360) % 360) - 180;
  const side = a < 0 ? -1 : 1;
  const angle = Math.abs(a);
  const shift = Math.sin((a * Math.PI) / 180) * 17;

  const nod = skull.deg * 0.32;
  const headY = -60 * (0.6 + body.neck * 0.4) + sink * 0.7 + Math.max(-8, Math.min(20, nod));
  const sway = tilt + Math.sin(time * 0.8 + actor.id.length) * 1.2 + (targets.lean > 20 ? 4 : 0);
  // Mặt ma sau mớ tóc rũ nhợt hơn mặt người, nếu không thì chỉ thấy một khối đen
  const faceTone = !living && hair === "drape" ? mix(ink, "#A9BDB8", 0.16 + 0.34 * lit) : skin ?? mix(ink, "#3A322B", 0.42 * lit);
  const eyes = faceDetail * (0.25 + 0.75 * lit);

  const head = hair !== "headless" && (
    <g transform={`translate(0,${headY.toFixed(1)}) rotate(${sway.toFixed(1)},0,34) scale(${body.headScale})`}>
      {angle < 58 ? (
        <>
          <path d={HAIR[hair].back} fill={ink} />
          {garment.hood && <path d="M0,-64C40,-64 58,-30 56,10C58,40 66,60 74,84C30,96 -30,96 -72,84C-64,60 -58,40 -56,10C-56,-30 -40,-64 0,-64Z" fill={ink} />}
          <ellipse cx={-34 + shift * 0.2} cy="0" rx="5.5" ry="10" fill={faceTone} />
          <ellipse cx={34 + shift * 0.2} cy="0" rx="5.5" ry="10" fill={faceTone} />
          <path d={FACE} fill={faceTone} />
          {/* Hốc má và cằm chìm xuống để mặt không phẳng */}
          <path d="M-33,-14C-31,14 -22,30 0,44C-8,44 -17,38 -24,28C-31,16 -33,2 -33,-14ZM33,-14C31,14 22,30 0,44C8,44 17,38 24,28C31,16 33,2 33,-14Z" fill={ink} opacity="0.5" />
          {living ? <FrontFace mood={mood} blink={acted?.blink ?? 0} gaze={(acted?.gaze.x ?? 0) * 0.5 + shift * 0.03} opacity={eyes} time={time} shift={shift} /> : (
            <g transform={`translate(${shift.toFixed(1)},0)`}>
              {/faceless/.test(actor.face) || actor.base === "ghost_faceless_shroud" ? null : (
                <g fill={hair === "drape" ? "#05080A" : glint ?? "#DCE6DC"}>
                  <ellipse cx={hair === "drape" ? 1 : -13} cy="-5" rx={hair === "drape" ? 3.4 : 5} ry={hair === "drape" ? 4.6 : 3} />
                  {hair !== "drape" && <ellipse cx="13" cy="-5" rx="5" ry="3" />}
                </g>
              )}
              {actor.face === "face_creepy_smile" && <path d="M-17,20C-8,34 8,34 17,20C8,27 -8,27 -17,20Z" fill="#DCE6DC" />}
              {actor.face === "face_sewn_mouth" && <path d="M-12,24H12M-8,20V28M-2,20V28M4,20V28M10,20V28" stroke="#A9B5B0" strokeWidth="1.6" />}
              {actor.face === "face_bleeding_eyes" && <path d="M-14,-2L-13,26M12,-2L13,22" stroke="#D8453A" strokeWidth="2.4" strokeLinecap="round" />}
            </g>
          )}
          <path d={FRINGE[hair]} fill={mix(ink, "#000000", 0.25)} />
          {actor.base === "demon_shadow" && <path d="M-22,-36C-42,-60 -46,-88 -32,-112C-28,-84 -14,-62 2,-46Z M22,-36C42,-60 46,-88 32,-112C28,-84 14,-62 -2,-46Z" fill={ink} />}
        </>
      ) : angle < 122 ? (
        <g transform={`scale(${side * (0.9 + 0.1 * Math.sin((angle * Math.PI) / 180))},1) translate(-4,0)`}>
          <path d={headProfile(living ? mood.jaw : 0, living ? mood.mouth : 0)} fill={faceTone} />
          <path d={HAIR[hair].side} fill={ink} />
          <HairSheen hair={hair} opacity={eyes * 0.6} loose={0} />
          {living && acted && <FaceDetail mood={mood} blink={acted.blink} gaze={acted.gaze} opacity={eyes} time={time} />}
          {!living && glint && <ellipse cx="22" cy="-3" rx="4.6" ry="3" fill={glint} />}
        </g>
      ) : (
        <>
          <path d={HEAD_BACK} fill={ink} />
          <ellipse cx="-38" cy="4" rx="6" ry="11" fill={ink} />
          <ellipse cx="41" cy="4" rx="6" ry="11" fill={ink} />
          <path d={HAIR[hair].back} fill={ink} />
          {garment.hood && <path d="M0,-64C40,-64 58,-30 56,10C58,40 66,60 74,84C30,96 -30,96 -72,84C-64,60 -58,40 -56,10C-56,-30 -40,-64 0,-64Z" fill={ink} />}
        </>
      )}
      {accent?.part === "headband" && <Headband color={accent.color} back />}
      {angle < 58 ? <FrontHat item={headGear} tint={accent?.part === "hat" ? accent.color : ink} />
        : angle < 122 ? <g transform={`scale(${side},1)`}><HeadGear item={headGear} back={false} tint={accent?.part === "hat" ? accent.color : ink} /></g>
        : <HeadGear item={headGear} back tint={accent?.part === "hat" ? accent.color : ink} />}
    </g>
  );

  /** Tay đo theo khung xương nhìn ngang: giơ cao tới đâu ở đó thì ở đây cũng cao tới đó */
  const flipX = from === "face" ? -1 : 1;
  const reach = (hand: Pt, s: 1 | -1): Pt => {
    const dy = hand.y - sk.shoulder.y + 26;
    const dx = Math.abs(hand.x - sk.shoulder.x);
    const raised = Math.max(0, Math.min(1, (118 - dy) / 130));
    return { x: s * (w * 0.72 - raised * Math.max(0, Math.min(1, (dx - 28) / 18)) * 44), y: Math.min(168, dy) };
  };
  const near: 1 | -1 = flipX === -1 ? -1 : 1;
  const free = { F: reach(sk.handF, near), B: reach(sk.handB, -near as 1 | -1) };
  /** Đang lái mà có cử chỉ (chỉ tay, ôm mặt, nghe máy) thì chỉ bàn tay đó rời vô lăng */
  const busy = (hand: Pt) => Math.max(0, Math.min(1, (74 - (hand.y - sk.shoulder.y + 26)) / 40));
  const grip = (hand: Pt, spot: Pt, own: Pt): Pt => { const k = busy(hand); return { x: spot.x + (own.x - spot.x) * k, y: spot.y + (own.y - spot.y) * k }; };
  const inOwn = (p: Pt): Pt => ({ x: p.x / grown, y: p.y / grown - drop });
  const hands = wheel
    ? { F: grip(sk.handF, inOwn(near < 0 ? wheel.left : wheel.right), free.F), B: grip(sk.handB, inOwn(near < 0 ? wheel.right : wheel.left), free.B) }
    : free;
  const arm = (hand: Pt, s: 1 | -1, key: string) => {
    const from0: Pt = { x: s * w * 0.95, y: 30 - shrug + sink };
    const elbow: Pt = { x: s * (w + 12) * 0.8 + hand.x * 0.24, y: Math.max(from0.y + 40, (from0.y + hand.y) / 2 + 46) };
    const k = Math.sqrt(g);
    const sl = garment.sleeve;
    return (
      <g key={key}>
        <path d={ribbon([[from0.x, from0.y, 21 * k], [elbow.x, elbow.y, 16 * k * (garment.shortSleeve ? 1 : Math.min(1.3, sl))], [hand.x, hand.y, 10 * k * (sl > 1.3 ? sl * 0.8 : 1)]])} fill={ink} />
        <Hand at={hand} from={{ x: hand.x + (wheel ? s * 16 : (elbow.x - hand.x) * 0.5), y: hand.y + 30 }} scale={k} claw={/ghost|demon/.test(actor.base)} />
      </g>
    );
  };
  const glow = held === "item_smartphone";
  const heldAt = heldFront ? hands.F : hands.B;

  const ghost = actor.base === "ghost_wraith" || actor.base === "ghost_faceless_shroud";
  const flare = w * (ghost ? 1.5 : 1) + (garment.skirtFlare ?? 0);
  const legs = standing && (
    ghost || garment.skirt > 0
      ? <path d={`M${-w * 1.05},120L${-flare},${ghost ? 430 : 180 + garment.skirt * 280}L${-flare * 0.5},${ghost ? 400 : 190 + garment.skirt * 280}L${-flare * 0.1},${ghost ? 446 : 192 + garment.skirt * 280}L${flare * 0.45},${ghost ? 404 : 190 + garment.skirt * 280}L${flare},${ghost ? 434 : 180 + garment.skirt * 280}L${w * 1.05},120Z`} fill={ghost ? "url(#sil-ghost-fade)" : ink} />
      : <path d={[-1, 1].map((s) => ribbon([[s * 25 * g, 190, 34 * g], [s * 30 * g, 320, 21 * g], [s * 32 * g, 448, 13 * g]]) + ribbon([[s * 32 * g, 456, 13], [s * 38 * g, 468, 12]])).join("")} fill={ink} />
  );
  const torso = (
    <>
      {legs}
      <path d={blob([[-w * 1.02, 260], [-w * 1.06, 130], [-w * 1.12, 58 - shrug + sink], [-w * 0.9, 18 - shrug + sink], [-w * 0.34, 2 + sink * 0.8], [w * 0.34, 2 + sink * 0.8], [w * 0.9, 18 - shrug + sink], [w * 1.12, 58 - shrug + sink], [w * 1.06, 130], [w * 1.02, 260], [0, 270]])} fill={ink} />
      <path d={ribbon([[0, 14 + sink * 0.8, 20 * Math.sqrt(g)], [0, headY + 34, 17 * Math.sqrt(g)]])} fill={from === "face" && angle < 122 ? mix(ink, faceTone, 0.55) : ink} />
      {from === "face" && living && <path d={`M${-20},${6 + sink}L0,${44 + sink}L20,${6 + sink}L31,${15 + sink}L0,${78 + sink}L-31,${15 + sink}Z`} fill={mix(ink, "#4A5A61", 0.34 * lit)} />}
      {scarf && <path d={`M-31,${2 + sink}C-20,${22 + sink} 20,${22 + sink} 31,${2 + sink}L36,${22 + sink}C22,${42 + sink} 16,${42 + sink} 12,${40 + sink}L16,${116 + sink}L-14,${122 + sink}L-10,${40 + sink}C-20,${42 + sink} -28,${36 + sink} -36,${22 + sink}Z`} fill={scarf} />}
    </>
  );
  const arms = (
    <>
      {arm(hands.B, (-near) as 1 | -1, "B")}
      {held && !glow && <SilhouetteHeldItem itemId={held} at={heldAt} from={{ x: heldAt.x - 50, y: heldAt.y + 8 }} unit={2.1} time={time} />}
      {arm(hands.F, near, "F")}
      {glow && (
        <g transform={`translate(${heldAt.x},${heldAt.y - 14})`}>
          {from === "face" ? <path d="M-15,-26H15V26H-15Z" fill={INK} stroke="#8FA3AB" strokeOpacity="0.5" strokeWidth="1.4" /> : <path d="M-13,-24H13V24H-13Z" fill="#CFE6EC" />}
        </g>
      )}
    </>
  );
  return (
    <g opacity={actor.opacity ?? 1} transform={`scale(${grown.toFixed(4)}) translate(0,${drop.toFixed(1)})`}>
      {from === "back" ? <>{arms}{torso}{head}</> : <>{torso}{head}{glow && living && <circle cx="0" cy={(headY + 40).toFixed(1)} r="150" fill="url(#sil-glow-cold)" opacity="0.8" />}{arms}</>}
    </g>
  );
};
