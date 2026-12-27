import React from "react";
import type { ActorConfig, CharacterPoseId, HeadItemId, ShoulderItemId } from "../types";
import { getDefaultCostumeForBase } from "../layoutRouter";
import { LegItemRenderer } from "../graphics/BodySocketItems";
import { poseActor, type ActorPoseState } from "./actorPose";
import { hasLivingFace, headProfile, MOODS } from "./expression";
import { FaceDetail } from "./FaceDetail";
import { blob, ribbon, type Pt } from "./geometry";
import {
  BODY_PROFILES, RIG_SCALE,
  type BodyProfile, type SolvedSkeleton,
} from "./skeleton";
import { EYE_GLINT, getDefaultHeadItem, getHairStyle, resolveAccent, WARDROBE, type Garment, type HairStyle, type ResolvedAccent } from "./wardrobe";
import { INK, LAMP_CORE } from "./style";
import { SilhouetteHeldItem } from "./SilhouetteHeldItem";

/** Đầu nhìn từ sau lưng. */
export const HEAD_BACK = blob([[-37, -4], [-34, -30], [-16, -46], [6, -48], [28, -38], [39, -12], [36, 14], [22, 36], [-18, 36], [-32, 18]]);

export const HAIR: Record<HairStyle, { side: string; back: string }> = {
  headless: { side: "", back: "" },
  bald: { side: "", back: "" },
  short: { side: "M-42,2C-48,-30 -28,-52 0,-50C24,-49 36,-34 34,-20C20,-30 0,-28 -8,-16C-14,-4 -20,10 -34,14Z", back: "M-39,4C-42,-34 -22,-54 4,-54C32,-52 44,-30 41,2C36,14 -32,14 -39,4Z" },
  tousled: { side: "M-44,4L-46,-20L-38,-40L-26,-46L-18,-56L-6,-50L6,-58L16,-48L30,-44L38,-24C20,-32 2,-28 -8,-16L-20,8L-34,16Z", back: "M-40,6L-44,-24L-32,-44L-22,-56L-10,-50L4,-60L16,-50L32,-46L42,-24L41,6C20,16 -20,16 -40,6Z" },
  bun: { side: "M-38,6C-46,-26 -26,-50 0,-48C22,-46 34,-32 32,-20C14,-30 0,-22 -8,-6C-12,8 -22,14 -34,12Z M-50,-20a19,19 0 1,0 .1,0Z", back: "M-38,6C-42,-32 -22,-50 4,-50C30,-48 42,-28 40,4C30,16 -30,16 -38,6Z M4,-74a19,18 0 1,0 .1,0Z" },
  ponytail: { side: "M-38,6C-46,-28 -26,-52 0,-50C24,-48 36,-32 33,-18C16,-30 0,-24 -8,-8L-28,10Z M-34,-22C-62,-30 -74,0 -68,40C-66,60 -58,74 -52,84C-54,50 -48,20 -30,4Z", back: "M-38,6C-42,-34 -22,-52 4,-52C32,-50 42,-28 40,4C30,14 -30,14 -38,6Z M-10,-10C-18,30 -14,70 0,100C16,70 18,30 14,-10Z" },
  long: { side: "M-10,-49C22,-52 40,-32 34,-16C18,-28 4,-22 -2,-4C-6,40 -12,84 -22,132C-40,136 -60,130 -62,118C-52,70 -58,20 -46,-14C-40,-38 -28,-48 -10,-49Z", back: "M0,-52C32,-52 44,-28 44,2C46,50 52,90 50,130C20,142 -22,142 -48,130C-52,90 -46,50 -42,2C-42,-28 -30,-52 0,-52Z" },
  drape: { side: "M-8,-50C24,-54 46,-32 44,-4C46,40 40,90 44,140L30,118L24,152L10,122L0,166L-14,128L-26,170L-38,124L-56,150C-50,90 -58,30 -48,-12C-42,-38 -28,-49 -8,-50Z", back: "M0,-52C34,-52 46,-28 46,2C50,60 56,110 52,160L34,134L22,172L4,140L-14,176L-28,138L-52,162C-54,110 -48,50 -44,2C-42,-28 -32,-52 0,-52Z" },
  braid: { side: "M-38,6C-46,-28 -26,-52 0,-50C24,-48 36,-32 33,-18C16,-30 0,-24 -8,-8L-28,12Z M-30,8a13,13 0 1,0 .1,0Z M-34,28a12,13 0 1,0 .1,0Z M-36,49a11,13 0 1,0 .1,0Z M-37,70a10,13 0 1,0 .1,0Z M-38,90L-30,120L-44,120Z", back: "M-38,6C-42,-34 -22,-52 4,-52C32,-50 42,-28 40,4C30,14 -30,14 -38,6Z M-26,6a11,30 0 1,0 .1,0Z M30,6a11,30 0 1,0 .1,0Z M-26,58a9,30 0 1,0 .1,0Z M30,58a9,30 0 1,0 .1,0Z" },
  bob: { side: "M-10,-50C24,-54 42,-32 37,-10C18,-16 6,-10 4,4C2,16 0,24 -4,30C-20,36 -44,34 -48,26C-54,-10 -44,-48 -10,-50Z", back: "M0,-52C34,-52 48,-26 48,2C50,16 48,28 44,32C20,38 -20,38 -44,32C-48,20 -46,4 -44,-6C-40,-34 -30,-52 0,-52Z" },
};

const CLOTH_NEAR = "#1A2329";
const HAIR_NEAR = "#182127";

/** Tóc và vành tai tách khỏi da khi máy vào gần, để đầu không thành một khối trơn */
export const HairSheen: React.FC<{ hair: HairStyle; opacity: number; loose: number }> = ({ hair, opacity, loose }) => (
  <g opacity={opacity}>
    {HAIR[hair].side && (
      <g transform={loose ? `rotate(${loose.toFixed(1)})` : undefined}>
        {HAIR[hair].side.split(/ (?=M)/).map((d) => <path key={d} d={d} fill={HAIR_NEAR} />)}
        <path d="M-36,-14C-32,-32 -16,-42 4,-43M-31,-6C-25,-22 -12,-32 10,-36M-40,-2C-38,-10 -36,-16 -33,-22" fill="none" stroke="#36434A" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      </g>
    )}
    <path d="M-9,-6C-17,-9 -20,2 -14,9C-11,13 -7,11 -8,6M-11,-1C-15,-1 -15,4 -11,6" fill="none" stroke="#4B585F" strokeWidth="1.7" strokeLinecap="round" />
  </g>
);

export const HeadGear: React.FC<{ item: HeadItemId | "cap" | "none"; back: boolean; tint?: string }> = ({ item, back, tint = INK }) => {
  switch (item) {
    case "cap":
      return <path d={back ? "M-41,-6C-46,-48 -20,-62 4,-60C34,-58 48,-34 47,-6C20,-14 -18,-14 -41,-6Z" : "M-43,-8C-46,-34 -26,-52 0,-51C22,-50 33,-34 34,-20L66,-13C68,-8 64,-6 58,-7L28,-12Z"} fill={tint} />;
    case "head_safety_helmet":
    case "head_motorbike_helmet":
      return <path d={back ? "M-50,-6C-52,-52 -22,-68 4,-68C36,-66 54,-40 53,-6C20,-14 -18,-14 -50,-6Z" : "M-50,-4C-54,-44 -28,-64 2,-62C28,-60 42,-42 42,-22L60,-16C62,-10 58,-8 50,-8L-46,2Z"} fill={tint} />;
    case "head_conical_hat":
      return <path d="M-92,-8C-60,-26 -28,-52 2,-84C32,-54 62,-28 92,-10C60,-2 -58,0 -92,-8Z" fill={tint} />;
    case "head_straw_hat":
      return <path d="M-84,-18C-60,-28 -44,-28 -38,-30C-36,-58 -20,-66 0,-66C22,-66 34,-56 36,-30C44,-28 66,-26 86,-16C60,-8 -56,-8 -84,-18Z" fill={tint} />;
    case "head_funeral_band":
      return <path d={back ? "M-40,-28C-14,-20 20,-20 42,-28L43,-16C20,-8 -16,-8 -40,-16Z M-4,-14L-14,120L2,112L6,-14Z M8,-14L14,132L26,118L18,-14Z" : "M-42,-24C-14,-24 14,-30 34,-26L34,-14C12,-18 -14,-12 -41,-12Z M-38,-20C-54,30 -54,80 -62,128L-46,120C-42,80 -40,30 -30,-12Z"} fill="#D9DED8" />;
    case "head_talisman_mask":
      return back ? null : <path d="M26,-34L48,-30L54,44L32,46Z" fill="#D8B04A" stroke={INK} strokeWidth="2" />;
    case "head_basket":
      return <path d="M-78,-84C-50,-92 50,-92 78,-84C70,-54 44,-44 0,-44C-44,-44 -70,-54 -78,-84Z M-60,-88C-40,-112 -20,-104 -10,-112C10,-118 34,-100 60,-88Z" fill={INK} />;
    default:
      return null;
  }
};

const ShoulderGear: React.FC<{ item: ShoulderItemId | undefined; sk: SolvedSkeleton; time: number; tint?: string; swing: number }> = ({ item, sk, time, tint, swing }) => {
  const { shoulder: s, hip } = sk;
  switch (item) {
    case "shoulder_crossbody_bag":
      return <path transform={`translate(${hip.x - 40},${hip.y - 6}) rotate(${swing.toFixed(1)},0,-60)`} d="M-34,-32L26,-40L34,24C16,34 -12,36 -30,30Z" fill={tint ?? INK} />;
    case "shoulder_old_duffel_bag":
      return <path transform={`translate(${hip.x - 52},${hip.y - 22}) rotate(${(swing * 0.6).toFixed(1)},0,-60)`} d="M-66,-34C-40,-46 30,-46 52,-34C60,-14 58,20 50,34C26,44 -44,44 -66,34C-74,14 -74,-14 -66,-34Z" fill={tint ?? INK} />;
    case "shoulder_towel":
      return <path transform={`translate(${s.x},${s.y})`} d="M-34,-20C-10,-34 16,-32 30,-18L34,54L12,58L10,2L-14,4L-20,70L-44,64Z" fill={tint ?? "#7F8C88"} />;
    case "shoulder_hoe":
      return <path transform={`translate(${s.x},${s.y - 30})`} d="M150,50L-150,-44L-152,-36L148,58Z M-150,-48L-196,-20L-184,34L-168,30L-140,-32Z" fill={INK} />;
    case "shoulder_firewood_bundle":
      // Bó củi dựng dọc sau lưng để không che mặt khi người vác cúi xuống; que dài ngắn lởm chởm
      return (
        <path
          transform={`translate(${(s.x * 0.62 + hip.x * 0.38 - 74).toFixed(1)},${(s.y * 0.62 + hip.y * 0.38).toFixed(1)}) rotate(${((Math.atan2(s.x - hip.x, hip.y - s.y) * 180) / Math.PI - 82).toFixed(1)}) scale(0.86,1)`}
          d={
            ribbon([[-128, -34, 5], [0, -27, 7], [142, -40, 4]]) + ribbon([[-150, -16, 5], [0, -14, 8], [118, -20, 5]]) +
            ribbon([[-118, 2, 5], [0, 0, 8], [150, 4, 5]]) + ribbon([[-146, 24, 4], [0, 14, 8], [126, 22, 5]]) +
            ribbon([[-104, 42, 4], [0, 27, 7], [138, 40, 4]]) + ribbon([[-52, -34, 5], [-52, 36, 5]]) + ribbon([[52, -36, 5], [52, 36, 5]])
          }
          fill={INK}
        />
      );
    case "shoulder_sack":
      return <path transform={`translate(${s.x - 40},${s.y - 30})`} d="M56,-30C30,-62 -30,-66 -66,-40C-96,-10 -98,60 -72,92C-40,110 6,96 24,56C32,20 44,0 60,-14Z" fill={tint ?? INK} />;
    case "shoulder_carrying_pole":
    case "shoulder_coffin_pole": {
      const bend = Math.sin(time * 5) * 6;
      const pole = ribbon([[-200, 18 + bend, 5], [0, -10, 7], [200, 18 + bend, 5]]);
      const basket = (x: number) => `M${x},${20 + bend}L${x - 42},${190 + bend}L${x - 38},${190 + bend}L${x},${32 + bend}L${x + 38},${190 + bend}L${x + 42},${190 + bend}Z M${x - 56},${186 + bend}L${x + 56},${186 + bend}C${x + 52},${226 + bend} ${x + 30},${236 + bend} ${x},${236 + bend}C${x - 30},${236 + bend} ${x - 52},${226 + bend} ${x - 56},${186 + bend}Z`;
      return <path transform={`translate(${s.x},${s.y - 26})`} d={pole + (item === "shoulder_carrying_pole" ? basket(-190) + basket(190) : "")} fill={INK} />;
    }
    default:
      return null;
  }
};

/** Băng buộc đầu mang màu nhận dạng */
export const Headband: React.FC<{ color: string; back: boolean }> = ({ color, back }) => (
  <path
    d={back ? "M-41,-26C-14,-17 20,-17 43,-26L44,-9C20,0 -16,0 -42,-9Z M-2,-10L-16,44L0,38L6,-10Z M6,-10L18,50L28,40L16,-12Z" : "M-44,-22C-14,-24 14,-31 35,-28L36,-12C12,-16 -14,-8 -43,-5Z M-40,-18C-58,-6 -66,14 -74,38L-58,34C-54,16 -48,4 -38,-6Z"}
    fill={color}
  />
);

export const Hand: React.FC<{ at: Pt; from: Pt; scale: number; claw?: boolean; flat?: number }> = ({ at, from, scale, claw, flat = 0 }) => {
  const deg = ((Math.atan2(at.y - from.y, at.x - from.x) * 180) / Math.PI) * (1 - flat);
  const d = claw
    ? ribbon([[-4, 0, 7], [10, 1, 8]]) + ribbon([[12, -5, 3.4], [34, -12, 2.8], [52, -4, 1.4]]) + ribbon([[14, 0, 3.4], [40, -1, 2.8], [58, 10, 1.4]]) + ribbon([[12, 5, 3.4], [32, 12, 2.8], [44, 24, 1.4]]) + ribbon([[4, -6, 3.2], [16, -20, 2.6], [30, -22, 1.4]])
    : ribbon([[-4, 0, 9], [8, 1, 10], [17, 2, 8]]) + ribbon([[15, -3, 4], [27, -2, 3.6], [33, 4, 2.8]]) + ribbon([[15, 3, 4], [26, 6, 3.6], [30, 12, 2.8]]) + ribbon([[6, -6, 4], [15, -12, 3.2]]);
  return <path transform={`translate(${at.x.toFixed(1)},${at.y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${scale})`} d={d} fill={INK} />;
};

const SHOE = "M-20,-24C-25,-10 -22,2 -18,2L42,2C47,-5 36,-12 24,-14L10,-26Z";
const BARE_FOOT = "M-15,-24C-19,-8 -18,2 -13,2L36,2C40,-3 32,-9 20,-12L9,-26Z";

/** Đường ống quần: rộng dần xuống gấu, che cổ chân. */
function legPath(hip: Pt, knee: Pt, ankle: Pt, g: Garment, girth: number, near: boolean): string {
  const k = near ? 1 : 0.94;
  if (g.legs === "wide") return ribbon([[hip.x, hip.y, 40 * girth * k], [knee.x, knee.y, 33 * k], [ankle.x, ankle.y - 2, 32 * k]], "start");
  const skin = ribbon([[hip.x, hip.y, 32 * girth * k], [knee.x, knee.y, 20 * girth * k], [ankle.x, ankle.y, 11.5 * Math.sqrt(girth) * k]]);
  if (g.legs !== "shorts") return skin;
  const mid = { x: knee.x + (ankle.x - knee.x) * 0.12, y: knee.y + (ankle.y - knee.y) * 0.12 };
  return skin + ribbon([[hip.x, hip.y, 38 * girth * k], [(hip.x + knee.x) / 2, (hip.y + knee.y) / 2, 36 * girth * k], [mid.x, mid.y, 32 * girth * k]], "start");
}

function skirtPath(sk: SolvedSkeleton, g: Garment, girth: number, time: number, fade: boolean): string {
  const { hip, waist } = sk;
  const bottom = fade ? 26 : hip.y * (1 - g.skirt) - 8;
  const reach = fade ? 0.2 : g.skirt;
  const sway = Math.sin(time * 1.9) * (fade ? 12 : 4);
  const flare = g.skirtFlare ?? 10;
  const back = Math.min(sk.ankleB.x, sk.ankleF.x) * reach - (fade ? 58 : 26) * girth - flare + sway;
  const front = Math.max(sk.ankleB.x, sk.ankleF.x) * reach + (fade ? 44 : 24) * girth + flare * 0.5 + sway * 0.5;
  const mid = (hip.y + bottom) / 2;
  const hem: string[] = [];
  const teeth = g.tattered || fade ? 7 : 1;
  for (let i = 0; i <= teeth; i++) {
    const x = front + ((back - front) * i) / teeth;
    const lift = teeth === 1 ? 0 : i % 2 ? -34 - ((i * 37) % 20) : 0;
    hem.push(`${x.toFixed(1)},${(bottom + lift).toFixed(1)}`);
  }
  return `M${waist.x - 34 * girth},${waist.y}C${hip.x - 48 * girth},${hip.y} ${back - 4},${mid} ${hem[hem.length - 1]}L${hem.reverse().slice(1).join("L")}C${front + 2},${mid} ${hip.x + 46 * girth},${hip.y} ${waist.x + 34 * girth},${waist.y}Z`;
}

export interface SilhouetteCharacterProps {
  actor: ActorConfig;
  state: ActorPoseState;
  time: number;
  /** Thời lượng cảnh. Bỏ trống thì chỉ giữ dáng, không diễn (bóng mờ ở điểm đích, bảng xem asset) */
  duration?: number;
  speaking?: boolean;
  /** 0 đến 1: máy đủ gần để thấy mắt, miệng tới đâu */
  faceDetail?: number;
  /** Vẽ viền sáng: id bộ lọc trong SilhouetteDefs */
  rimFilter?: string;
}

/** Lúc xoay ngang, người và đầu còn rộng ít nhất bấy nhiêu phần */
const TURN_WIDTH = 0.76;
const UNGROUNDED: CharacterPoseId[] = ["pose_floating", "pose_hanging"];

export const SilhouetteCharacter: React.FC<SilhouetteCharacterProps> = ({ actor, state, time, duration, speaking, faceDetail = 0, rimFilter }) => {
  const body: BodyProfile = BODY_PROFILES[actor.base] ?? BODY_PROFILES.male_adult;
  const garment = WARDROBE[actor.costume ?? getDefaultCostumeForBase(actor.base)] ?? WARDROBE.outfit_modern_casual;
  const size = RIG_SCALE * body.stature * (actor.scale ?? 1);
  const isGhost = actor.base === "ghost_wraith" || actor.base === "ghost_faceless_shroud";
  const claw = isGhost || actor.base === "demon_shadow";
  const back = actor.view === "back" && ["pose_standing", "pose_holding", "pose_walking"].includes(state.pose);
  const side = state.facing === "left" ? -1 : 1;
  // Đang xoay người: bóng chỉ thu vào chừng một phần tư rồi mở ra phía kia. Hẹp hơn nữa thì nhìn như tờ giấy
  const flip = state.flip === undefined ? side : (state.flip < 0 ? -1 : 1) * Math.max(TURN_WIDTH, Math.abs(state.flip));

  const { palm, targets, sk, skull, acted, breath, held, heldFront, talking } = poseActor(actor, state, time, duration, speaking);
  // Nói thì hàm mấp máy theo từng tiếng, có lúc ngậm lại
  const syllable = talking ? Math.max(0, Math.sin(time * 14.5) * 0.5 + Math.sin(time * 9.1) * 0.4) * (Math.sin(time * 1.9) > -0.75 ? 0.5 : 0) : 0;
  const plain = acted?.mood ?? MOODS.neutral;
  const mood = { ...plain, jaw: Math.min(Math.max(1, plain.jaw), plain.jaw + syllable) };
  const living = hasLivingFace(actor);
  // Khăn, túi, tóc đi theo trễ một nhịp
  const gait = state.travelled !== undefined ? Math.sin((state.travelled / size / 150) * Math.PI) * 7 + 5 : 0;
  const swing = gait + Math.sin(time * 1.3 + actor.id.length) * 1.6 * (acted?.life ?? 1);

  const g = body.girth;
  const hair = getHairStyle(actor.base, actor.face, actor.costume);
  // Tóc dài luôn rủ thẳng xuống, kể cả khi đầu ngoái ra sau
  const hang = (-skull.deg * 0.8 + swing * 0.7) * Math.sign(skull.flip);
  const headGear = getDefaultHeadItem(garment, actor.headItem);
  const accent = resolveAccent(actor, headGear);
  // Có màu nhận dạng thì khăn sẵn của trang phục nhường chỗ: mỗi người chỉ một mảng màu
  const scarfColor = accent ? (accent.part === "scarf" ? accent.color : undefined) : garment.scarf;
  const lying = Math.abs(targets.lean) > 60 || state.pose === "pose_slumped_desk";
  // Khăn quấn ngang cổ theo đúng hướng cổ đang vươn, nên cúi gập hay ngoái lại nó vẫn nằm dưới cằm chứ không đè lên mặt
  const scarfAt = sk.neck;
  const scarfDeg = ((Math.atan2(skull.joint.x - sk.neck.x, sk.neck.y - skull.joint.y) * 180) / Math.PI) * (lying ? 1 : 0.6);
  const glint = EYE_GLINT[actor.face];
  const upright = !lying && targets.hipH > 230;
  const skirted = garment.skirt > 0 && upright;
  const fade = isGhost && upright;

  const torso = ribbon(
    [
      [sk.hip.x + (sk.hip.x - sk.waist.x) * (garment.hem / 62), sk.hip.y + (sk.hip.y - sk.waist.y) * (garment.hem / 62), 40 * g * garment.body],
      [sk.hip.x + body.belly * 0.6, sk.hip.y, 38 * g * garment.body],
      [sk.waist.x + body.belly, sk.waist.y, (36 * g + Math.max(0, body.belly) * 0.5) * garment.body],
      [sk.chest.x, sk.chest.y, 41 * g * garment.body],
      [sk.shoulder.x, sk.shoulder.y, 31 * g],
      [sk.neck.x, sk.neck.y, 17 * Math.sqrt(g)],
    ],
    "none"
  );
  const arm = (elbow: Pt, hand: Pt, near: boolean) => {
    const k = (near ? 1 : 0.92) * Math.sqrt(g);
    const s = garment.sleeve;
    const lower = garment.shortSleeve ? 1 : s;
    return (
      ribbon([[sk.shoulder.x, sk.shoulder.y + 6, 21 * k * Math.min(1.2, s)], [elbow.x, elbow.y, 14.5 * k * lower], [hand.x, hand.y, 9.5 * k * (lower > 1.3 ? lower : 1)]], garment.sleeve > 1.3 ? "start" : "both") +
      (garment.shortSleeve ? ribbon([[sk.shoulder.x, sk.shoulder.y + 6, 23 * k], [sk.shoulder.x + (elbow.x - sk.shoulder.x) * 0.72, sk.shoulder.y + 6 + (elbow.y - sk.shoulder.y) * 0.72, 21 * k]], "start") : "")
    );
  };
  const foot = garment.bareFeet ? BARE_FOOT : SHOE;
  const footAt = (a: Pt, deg: number) => <path transform={`translate(${a.x.toFixed(1)},${(a.y + 24).toFixed(1)}) rotate(${deg.toFixed(1)},0,-20)`} d={foot} fill={INK} />;
  const headScale = body.headScale;
  // Thân đang xoay mà đầu cũng đang ngoái thì hai lần thu hẹp nhân với nhau, nên phải bù lại
  const headWide = skull.flip * Math.max(1, TURN_WIDTH / Math.abs(flip * skull.flip));

  const heldNode = held && (
    <SilhouetteHeldItem itemId={held} at={heldFront ? sk.handF : sk.handB} from={heldFront ? sk.elbowF : sk.elbowB} unit={1 / (RIG_SCALE * body.stature)} time={time} />
  );

  const figure = back ? (
    <BackFigure actor={actor} body={body} garment={garment} targets={{ phase: targets.footF[0] / 90, lift: Math.max(targets.footF[1], 0), liftB: Math.max(targets.footB[1], 0) }} hair={hair} headGear={headGear} heldNode={held} time={time} breath={breath} accent={accent} />
  ) : (
    <>
      {!fade && <path d={legPath({ x: sk.hip.x - 5, y: sk.hip.y }, sk.kneeB, sk.ankleB, garment, g, false)} fill={INK} />}
      {!fade && footAt(sk.ankleB, sk.footBDeg)}
      <path d={arm(sk.elbowB, sk.handB, false)} fill={INK} />
      <Hand at={sk.handB} from={sk.elbowB} scale={Math.sqrt(g)} claw={claw} flat={palm.B} />
      {!heldFront && heldNode}
      {!fade && <path d={legPath({ x: sk.hip.x + 5, y: sk.hip.y }, sk.kneeF, sk.ankleF, garment, g, true)} fill={INK} />}
      {!fade && footAt(sk.ankleF, sk.footFDeg)}
      {(skirted || fade) && <path d={skirtPath(sk, garment, g, time, fade)} fill={fade ? "url(#sil-ghost-fade)" : INK} />}
      <path d={torso} fill={INK} />
      <path d={ribbon([[sk.neck.x - 4, sk.neck.y + 8, 19 * Math.sqrt(g)], [skull.joint.x, skull.joint.y, 19 * Math.sqrt(g)]])} fill={INK} />
      {faceDetail > 0.01 && !lying && !isGhost && (
        <g opacity={faceDetail} transform={`translate(${sk.neck.x.toFixed(1)},${sk.neck.y.toFixed(1)}) rotate(${(targets.lean + body.hunch * 40).toFixed(1)})`}>
          {/* Cổ áo và nẹp áo: chỉ thấy khi máy vào gần */}
          <path d={`M${-20 * g},-15C-8,-3 10,-3 ${19 * g},-13L${24 * g},7C12,20 -12,18 ${-27 * g},6Z`} fill={CLOTH_NEAR} />
          <path d={`M${24 * g},10C${34 * g},52 ${38 * g},96 ${36 * g},150M${-20 * g},14C${-34 * g},44 ${-40 * g},80 ${-42 * g},120`} fill="none" stroke={CLOTH_NEAR} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {hair !== "headless" && (
        <g transform={`translate(${skull.at.x.toFixed(1)},${skull.at.y.toFixed(1)}) rotate(${skull.deg.toFixed(1)}) scale(${(headScale * headWide).toFixed(3)},${headScale})`}>
          <path d={headProfile(living ? mood.jaw : talking ? syllable : 0, living ? mood.mouth : 0)} fill={INK} />
          {actor.base === "demon_shadow" && <path d="M-20,-36C-40,-60 -44,-88 -30,-112C-26,-84 -12,-62 4,-44Z M8,-40C6,-66 16,-90 36,-106C32,-80 32,-58 26,-34Z" fill={INK} />}
          {/* Tóc dài buông theo trọng lực, không xoay theo đầu cúi */}
          <path transform={["long", "drape", "ponytail", "braid"].includes(hair) && !lying ? `rotate(${hang.toFixed(1)})` : undefined} d={HAIR[hair].side} fill={INK} />
          {faceDetail > 0.01 && !back && <HairSheen hair={hair} opacity={faceDetail} loose={["long", "drape", "ponytail", "braid"].includes(hair) && !lying ? hang : 0} />}
          {garment.hood && <path d="M-20,-60C24,-66 52,-34 46,0C40,-14 26,-24 14,-18C8,10 6,40 16,64C-20,76 -60,64 -66,40C-64,0 -62,-48 -20,-60Z" fill={INK} />}
          {accent?.part === "headband" && <Headband color={accent.color} back={false} />}
          <HeadGear item={headGear} back={false} tint={accent?.part === "hat" ? accent.color : undefined} />
          {living && acted && faceDetail > 0.01 && <FaceDetail mood={mood} blink={acted.blink} gaze={acted.gaze} opacity={faceDetail} time={time} />}
          {glint && <ellipse cx="22" cy="-3" rx="4.6" ry="3" fill={glint} className="anim-flicker-ember" />}
        </g>
      )}
      <ShoulderGear item={actor.shoulderItem} sk={sk} time={time} swing={swing} tint={accent?.part === "bag" ? accent.color : undefined} />
      {scarfColor && !accent && !lying && (
        <path transform={`translate(${sk.neck.x},${sk.neck.y}) rotate(${(targets.lean + body.hunch * 40 + swing).toFixed(1)})`} d="M-24,0C-8,14 14,14 26,2L30,18C16,32 -4,32 -14,28C-18,60 -24,88 -38,116L-62,104C-46,72 -42,34 -24,0Z" fill={scarfColor} />
      )}
      {heldFront && heldNode}
      <path d={arm(sk.elbowF, sk.handF, true)} fill={INK} />
      <Hand at={sk.handF} from={sk.elbowF} scale={Math.sqrt(g)} claw={claw} flat={palm.F} />
      {acted && acted.flame > 0.02 && (
        <g transform={`translate(${(sk.handF.x + 16).toFixed(1)},${(sk.handF.y - 16).toFixed(1)})`} opacity={Math.min(1, acted.flame)}>
          <circle r={210 + Math.sin(time * 17) * 10} fill="url(#sil-glow)" />
          <path d={`M0,${(-24 - Math.sin(time * 21) * 4).toFixed(1)}C8,-10 6,4 0,6C-6,4 -8,-10 0,${(-24 - Math.sin(time * 21) * 4).toFixed(1)}Z`} fill={LAMP_CORE} />
        </g>
      )}
      {/* Vòng khăn quanh cổ nằm trên cánh tay, để nhìn từ phía nào cũng thấy màu */}
      {accent?.part === "scarf" && (
        <g transform={`translate(${scarfAt.x.toFixed(1)},${scarfAt.y.toFixed(1)})`} fill={accent.color}>
          <path transform={`rotate(${(scarfDeg * 0.55 + swing).toFixed(1)})`} d="M-26,-4L-2,14C-14,36 -20,70 -34,104L-60,92C-46,62 -40,26 -26,-4Z" />
          <path transform={`rotate(${scarfDeg.toFixed(1)})`} d="M-27,-10C-10,1 14,1 25,-11L31,8C16,25 -12,25 -32,12Z" />
        </g>
      )}
    </>
  );

  return (
    <g filter={rimFilter ? `url(#${rimFilter})` : undefined} opacity={actor.opacity ?? 1}>
      <g transform={`translate(0,${UNGROUNDED.includes(state.pose) ? (Math.sin(time * 1.4) * 5).toFixed(1) : 0}) scale(${(flip * size).toFixed(4)},${size.toFixed(4)})`}>{figure}</g>
      {actor.legItem && actor.legItem !== "none" && (
        <g transform={`scale(${side * (actor.scale ?? 1)},${actor.scale ?? 1})`} filter="url(#sil-ink)">
          <LegItemRenderer itemId={actor.legItem} pose={state.pose} />
        </g>
      )}
    </g>
  );
};

/** Nhân vật quay lưng: dáng rộng vai, thấy rõ túi, khăn, tóc. */
const BackFigure: React.FC<{
  actor: ActorConfig;
  body: BodyProfile;
  garment: Garment;
  targets: { phase: number; lift: number; liftB: number };
  hair: HairStyle;
  headGear: HeadItemId | "cap" | "none";
  heldNode: ActorConfig["heldItem"] | undefined;
  time: number;
  breath: number;
  accent?: ResolvedAccent;
}> = ({ actor, body, garment: gm, targets, hair, headGear, heldNode, time, breath, accent }) => {
  const g = body.girth;
  const bagColor = accent?.part === "bag" ? accent.color : undefined;
  const scarfColor = accent ? (accent.part === "scarf" ? accent.color : undefined) : gm.scarf;
  const w = 58 * (0.35 + g * 0.65);
  const top = -470 + body.hunch * 46 + breath;
  const belly = Math.max(0, body.belly);
  const legs = (side: 1 | -1, lift: number) => {
    const x = side * (22 + 13 * g);
    const hip = { x: side * 24 * g, y: -290 };
    const knee = { x: x + side * 3, y: -160 - lift * 0.8 };
    const ankle = { x: x + side * 5, y: -24 - lift };
    return (
      <React.Fragment key={side}>
        <path d={legPath(hip, knee, ankle, gm, g, true)} fill={INK} />
        <path transform={`translate(${ankle.x},${ankle.y + 24})`} d="M-23,2C-25,-14 -14,-28 0,-28C14,-28 25,-14 23,2Z" fill={INK} />
      </React.Fragment>
    );
  };
  const holding = actor.pose === "pose_holding" || heldNode;
  const armR: Pt[] = holding ? [{ x: w + 34, y: top + 104 }, { x: w + 66, y: top + 72 }] : [{ x: w + 10, y: top + 106 }, { x: w + 10, y: top + 192 }];
  const s = gm.sleeve;
  const sleeve = (sx: number, e: Pt, h: Pt) =>
    ribbon([[sx, top + 28, 22 * Math.sqrt(g)], [e.x, e.y, 15 * Math.sqrt(g) * (gm.shortSleeve ? 1 : s)], [h.x, h.y, 10 * Math.sqrt(g) * (s > 1.3 ? s : 1)]], s > 1.3 ? "start" : "both");
  const eL = { x: -w - 9, y: top + 106 };
  const hL = { x: -w - 9, y: top + 192 };
  const hem = -290 + gm.hem;
  const skirt = gm.skirt > 0 ? -290 * (1 - gm.skirt) - 8 : hem;
  const flare = (gm.skirtFlare ?? 0) + w * 0.95;
  const headY = top - 58 * (0.6 + body.neck * 0.4) + body.hunch * 26;
  return (
    <>
      {legs(-1, targets.liftB)}
      {legs(1, targets.lift)}
      {gm.skirt > 0 && <path d={`M${-w * 0.9},-340L${-flare},${skirt}C${-flare / 2},${skirt + 10} ${flare / 2},${skirt + 10} ${flare},${skirt}L${w * 0.9},-340Z`} fill={INK} />}
      <path d={blob([[-w * 0.92 - belly * 0.6, hem], [-w * 0.94 - belly, -350], [-w * 1.1, top + 50], [-w * 0.92, top + 12], [-w * 0.3, top - 6], [w * 0.34, top - 6], [w * 0.98, top + 12], [w * 1.12, top + 50], [w * 0.96 + belly, -350], [w * 0.92 + belly * 0.6, hem], [0, hem + 6]])} fill={INK} />
      <path d={ribbon([[0, top + 6, 20 * Math.sqrt(g)], [2, headY + 30, 17 * Math.sqrt(g)]])} fill={INK} />
      {hair !== "headless" && (
        <g transform={`translate(2,${headY}) scale(${body.headScale})`}>
          <path d={HEAD_BACK} fill={INK} />
          <ellipse cx="-38" cy="4" rx="6" ry="11" fill={INK} />
          <ellipse cx="41" cy="4" rx="6" ry="11" fill={INK} />
          <path d={HAIR[hair].back} fill={INK} />
          {gm.hood && <path d="M0,-64C40,-64 58,-30 56,10C58,40 66,60 74,84C30,96 -30,96 -72,84C-64,60 -58,40 -56,10C-56,-30 -40,-64 0,-64Z" fill={INK} />}
          {accent?.part === "headband" && <Headband color={accent.color} back />}
          <HeadGear item={headGear} back tint={accent?.part === "hat" ? accent.color : undefined} />
        </g>
      )}
      <path d={sleeve(-w * 0.92, eL, hL)} fill={INK} />
      <Hand at={hL} from={eL} scale={Math.sqrt(g)} />
      {heldNode && <SilhouetteHeldItem itemId={heldNode} at={armR[1]} from={{ x: armR[1].x - 60, y: armR[1].y + 6 }} unit={1 / (RIG_SCALE * body.stature)} time={time} />}
      <path d={sleeve(w * 0.94, armR[0], armR[1])} fill={INK} />
      <Hand at={armR[1]} from={armR[0]} scale={Math.sqrt(g)} />
      {actor.shoulderItem === "shoulder_crossbody_bag" && <path d={`M${-w - 34},-326L${-w + 26},-322L${-w + 26},-254C${-w},-246 ${-w - 20},-248 ${-w - 34},-254Z`} fill={bagColor ?? INK} />}
      {actor.shoulderItem === "shoulder_old_duffel_bag" && <path d={`M${-w - 62},-346C${-w - 30},-356 ${-w + 14},-354 ${-w + 34},-342C${-w + 42},-310 ${-w + 38},-280 ${-w + 30},-262C${-w},-252 ${-w - 40},-254 ${-w - 62},-264C${-w - 70},-290 ${-w - 70},-320 ${-w - 62},-346Z`} fill={bagColor ?? INK} />}
      {actor.shoulderItem === "shoulder_sack" && <path d={`M${-w + 34},${top - 4}C${-w},${top - 34} ${-w - 46},${top - 16} ${-w - 56},${top + 40}C${-w - 62},${top + 110} ${-w - 30},${top + 146} ${-w + 16},${top + 138}C${-w + 54},${top + 120} ${-w + 56},${top + 40} ${-w + 34},${top - 4}Z`} fill={bagColor ?? INK} />}
      {actor.shoulderItem === "shoulder_towel" && <path d={`M${-w - 6},${top + 8}L${-w + 34},${top - 2}L${-w + 42},${top + 110}L${-w + 4},${top + 114}Z`} fill={bagColor ?? "#7F8C88"} />}
      {scarfColor && <path d={`M-46,${top + 8}C-30,${top + 30} 34,${top + 30} 48,${top + 8}L58,${top + 22}C56,${top + 50} 60,${top + 90} 54,${top + 132}L26,${top + 128}C32,${top + 86} 28,${top + 60} 22,${top + 40}C8,${top + 46} -18,${top + 46} -40,${top + 28}Z`} fill={scarfColor} />}
    </>
  );
};

