import type { ActorConfig, CharacterBaseId, CharacterFaceId, CharacterPoseId } from "../types";
import { lerp, type Pt } from "./geometry";

/**
 * KHUNG XƯƠNG BÓNG ĐEN
 * - Đơn vị vẽ: người lớn cao 560. RIG_SCALE đưa về đúng cỡ sân khấu cũ (khoảng 260px).
 * - Tư thế khai báo bằng ĐÍCH ĐẾN của tay, chân (không phải góc), khớp gối và khuỷu do IK tự giải.
 *   Nhờ vậy bàn chân luôn chạm đất và hai tư thế bất kỳ đều trộn mượt được với nhau.
 * - Nhân vật luôn vẽ nhìn sang phải (+x), mặt đất là y = 0, đi lên là y âm.
 */
export const RIG_SCALE = 0.46;

const THIGH = 134;
const SHIN = 128;
const ANKLE = 24;
const UPPER_ARM = 92;
const FOREARM = 88;
const SPINE = 188;

export interface BodyProfile {
  /** Chiều cao so với người lớn */
  stature: number;
  /** Độ dày tay chân, thân */
  girth: number;
  /** Bụng nhô ra trước */
  belly: number;
  /** Lưng còng: 0 thẳng, 1 gập hẳn */
  hunch: number;
  headScale: number;
  neck: number;
  /** Kéo dài tay: dùng cho ma */
  armLength: number;
}

export const BODY_PROFILES: Record<CharacterBaseId, BodyProfile> = {
  male_adult: { stature: 1, girth: 1, belly: 0, hunch: 0.16, headScale: 1, neck: 1, armLength: 1 },
  female_adult: { stature: 0.95, girth: 0.84, belly: 0, hunch: 0.06, headScale: 0.98, neck: 1.1, armLength: 0.96 },
  elder_hunched: { stature: 0.86, girth: 0.92, belly: 6, hunch: 0.8, headScale: 1, neck: 0.95, armLength: 1 },
  brute_hulking: { stature: 1.05, girth: 1.42, belly: 18, hunch: 0.24, headScale: 0.98, neck: 0.7, armLength: 1.04 },
  skeletal_emaciated: { stature: 1.02, girth: 0.6, belly: -6, hunch: 0.4, headScale: 0.96, neck: 1.25, armLength: 1.1 },
  ghost_wraith: { stature: 1.02, girth: 0.72, belly: -4, hunch: 0.22, headScale: 0.96, neck: 1.35, armLength: 1.12 },
  creepy_child: { stature: 0.64, girth: 0.98, belly: 4, hunch: 0.04, headScale: 1.42, neck: 0.8, armLength: 0.94 },
  jiangshi_corpse: { stature: 1, girth: 1, belly: 0, hunch: 0, headScale: 1, neck: 0.9, armLength: 1 },
  demon_shadow: { stature: 1.16, girth: 0.92, belly: -4, hunch: 0.5, headScale: 0.94, neck: 1.3, armLength: 1.3 },
  ghost_faceless_shroud: { stature: 1.02, girth: 0.78, belly: -4, hunch: 0.34, headScale: 1, neck: 1.2, armLength: 1.14 },
};

/** Đích đến của các khớp. Tay tính từ vai (dx tới trước, dy xuống dưới), chân tính từ gốc mặt đất (cao dương). */
export interface PoseTargets {
  hipX: number;
  hipH: number;
  /** Độ nghiêng thân về trước (độ). 90 = nằm sấp, -90 = nằm ngửa */
  lean: number;
  /** Cúi đầu thêm so với thân (độ) */
  nod: number;
  handF: [number, number];
  handB: [number, number];
  /** [x, độ cao gót, góc xoay bàn chân] */
  footF: [number, number, number];
  footB: [number, number, number];
  /** Vai nhô lên (dương) hoặc xụi xuống (âm) */
  shrug?: number;
  /** Khuỷu tay: 0 gập ra trước mặt như thường, 0,5 chĩa về phía người xem, 1 gập ra sau. Dùng khi tay đưa lên đầu mà không được che mặt */
  elbowF?: number;
  elbowB?: number;
}

const STAND: PoseTargets = {
  hipX: 0, hipH: 283, lean: 2, nod: 3,
  handF: [22, 172], handB: [-10, 172],
  footF: [20, 0, 0], footB: [-20, 0, 0],
};

const LIE: PoseTargets = {
  hipX: 0, hipH: 42, lean: -90, nod: 0,
  handF: [170, 6], handB: [168, 12],
  footF: [250, 6, -72], footB: [240, 4, -78],
};

/** Ngồi gục trên bàn: ngực tựa mép bàn, đầu gối lên cánh tay, tay kia buông thõng */
const SLUMP: PoseTargets = {
  hipX: -20, hipH: 146, lean: 64, nod: 34,
  handF: [122, 34], handB: [16, 176],
  footF: [70, 0, 0], footB: [24, 0, 0],
};

export interface PoseContext {
  time: number;
  /** Quãng đường đã đi, đơn vị khung xương. Không có khi nhân vật "đi tại chỗ". */
  distance?: number;
  /** Tốc độ trung bình của cả đoạn đi, đơn vị khung xương mỗi giây */
  speed?: number;
  holding?: boolean;
}

/** Phần chu kỳ mà một bàn chân đứng yên trên mặt đất */
const STANCE = 0.62;

function walkFoot(phase: number, stride: number, lift: number): [number, number, number] {
  const p = ((phase % 1) + 1) % 1;
  const half = (stride * STANCE) / 2;
  if (p < STANCE) {
    const k = p / STANCE;
    // Chân trụ lùi đúng bằng quãng thân tiến lên nên không trượt
    return [lerp(half, -half, k), k > 0.75 ? (k - 0.75) * 48 : 0, k > 0.75 ? (k - 0.75) * 110 : 0];
  }
  const k = (p - STANCE) / (1 - STANCE);
  const e = k * k * (3 - 2 * k);
  return [lerp(-half, half, e), 12 * (1 - k) + Math.sin(k * Math.PI) * lift, lerp(28, -12, k)];
}

function walk(ctx: PoseContext, opts: { lift: number; lean: number; maxStride: number }): PoseTargets {
  // Đi chậm thì bước ngắn, đi nhanh thì bước dài: nhịp giữ quanh 0,9 chu kỳ mỗi giây
  const speed = ctx.speed ?? 190;
  const stride = Math.max(110, Math.min(opts.maxStride, speed / 0.9));
  const travelled = ctx.distance ?? ctx.time * speed;
  const phase = travelled / stride;
  const half = (stride * STANCE) / 2;
  const reach = THIGH + SHIN - 6;
  // Hông thấp nhất khi hai chân dang rộng, cao nhất khi chân trụ thẳng đứng
  const spread = Math.cos((phase - 0.06) * Math.PI * 2) ** 2;
  const hipH = ANKLE + Math.sqrt(reach * reach - half * half * (0.25 + 0.75 * spread));
  const swing = Math.cos((phase - 0.06) * Math.PI * 2) * Math.min(1, stride / 260);
  // Tay đánh ngược chân, gần như duỗi thẳng, tay đưa ra trước thì co lại một chút
  const hand = (s: number): [number, number] => {
    const a = (s * 27 + 3) * (Math.PI / 180);
    const len = (UPPER_ARM + FOREARM) * (s > 0 ? 0.97 - s * 0.05 : 0.985);
    return [Math.sin(a) * len, Math.cos(a) * len];
  };
  return {
    hipX: 0, hipH, lean: opts.lean, nod: 2,
    handF: hand(-swing),
    handB: hand(swing),
    footF: walkFoot(phase, stride, opts.lift),
    footB: walkFoot(phase + 0.5, stride, opts.lift),
  };
}

/** Cõng: độ cao hông người cõng, chỗ ngồi cao hơn hông đó bao nhiêu, và độ cao hông trong tư thế người được cõng */
export const PIGGYBACK = { carrierHip: 252, seatAbove: 52, riderHip: 200 };

/** Chạy: chân chạm đất ngắn, gót đá cao ra sau, thân đổ tới, tay gập đánh mạnh. */
function run(ctx: PoseContext): PoseTargets {
  const speed = ctx.speed ?? 760;
  const stride = Math.max(300, Math.min(640, speed / 1.45));
  const phase = (ctx.distance ?? ctx.time * speed) / stride;
  const stance = 0.32;
  const half = Math.min(104, (stride * stance) / 2);
  const foot = (offset: number): [number, number, number] => {
    const p = (((phase + offset) % 1) + 1) % 1;
    if (p < stance) {
      const k = p / stance;
      return [lerp(half + 14, -half + 14, k), k > 0.6 ? (k - 0.6) * 60 : 0, k > 0.6 ? (k - 0.6) * 130 : 0];
    }
    const k = (p - stance) / (1 - stance);
    const e = k * k * (3 - 2 * k);
    // Nửa đầu gót đá lên sau mông, nửa sau gối vung tới trước
    return [lerp(-half - 40 * Math.sin(k * Math.PI), half + 14, e), 24 * (1 - k) + Math.sin(k * Math.PI) * 118, lerp(70, -14, e)];
  };
  const bounce = Math.cos((phase * 2 - stance) * Math.PI * 2);
  const swing = Math.cos((phase - 0.05) * Math.PI * 2);
  const hand = (s: number): [number, number] => [lerp(-64, 104, (s + 1) / 2), lerp(74, 28, (s + 1) / 2)];
  return {
    hipX: 0, hipH: 268 - bounce * 11, lean: 15, nod: -9,
    handF: hand(-swing), handB: hand(swing),
    footF: foot(0), footB: foot(0.5),
  };
}

export function getPoseTargets(pose: CharacterPoseId, ctx: PoseContext): PoseTargets {
  const t = ctx.time;
  const breathe = Math.sin(t * 1.7);
  switch (pose) {
    case "pose_walking":
      return walk(ctx, { lift: 20, lean: 4, maxStride: 330 });
    case "pose_running":
      return run(ctx);
    case "pose_hugging":
      return { ...STAND, hipX: 4, lean: 5, nod: 12, handF: [108, 46 + breathe * 2], handB: [100, 88 + breathe * 2], footF: [30, 0, 0], footB: [-26, 0, 0] };
    case "pose_piggyback_carry": {
      // Đang đi thì bước ngắn và êm; hông giữ một độ cao để người trên lưng không bị trượt
      const legs = ctx.distance !== undefined ? walk(ctx, { lift: 16, lean: 0, maxStride: 220 }) : { ...STAND, footF: [34, 0, 0] as [number, number, number] };
      return { ...legs, hipX: 0, hipH: PIGGYBACK.carrierHip, lean: 26, nod: -16, handF: [-52, 118], handB: [-40, 124] };
    }
    case "pose_piggyback_ride":
      return { hipX: -80, hipH: PIGGYBACK.riderHip, lean: 20 + breathe * 0.5, nod: 6, handF: [104, 44], handB: [96, 58], footF: [36, 96, 30], footB: [22, 88, 34] };
    case "pose_climbing_stairs": {
      const w = walk({ ...ctx, speed: 150 }, { lift: 74, lean: 15, maxStride: 210 });
      return { ...w, handF: [74, 92] };
    }
    case "pose_balancing_bridge": {
      const w = walk({ ...ctx, speed: Math.min(ctx.speed ?? 110, 140) }, { lift: 18, lean: 5, maxStride: 150 });
      const sway = Math.sin(t * 2.3) * 14;
      return { ...w, handF: [128, 6 + sway], handB: [-126, 10 - sway], nod: 18 };
    }
    case "pose_holding":
      return { ...STAND, lean: 5, nod: 14, handF: [96, 82 + breathe * 2], handB: [66, 100 + breathe * 2] };
    case "pose_reaching":
      return { ...STAND, lean: 13, nod: 2, hipH: 276, handF: [168, -4 + breathe * 3], handB: [120, 40], footF: [62, 0, 0], footB: [-44, 6, 14] };
    case "pose_shivering": {
      const s = Math.sin(t * 46) * 1.6;
      return { ...STAND, hipX: s, hipH: 272, lean: 15, nod: 22, handF: [40 + s, 54], handB: [30 - s, 72], footF: [14, 0, 0], footB: [-14, 0, 0] };
    }
    case "pose_sitting":
    case "pose_sitting_bed":
      return { hipX: -26, hipH: 146, lean: 8 + breathe * 0.6, nod: 14, handF: [104, 142], handB: [84, 146], footF: [104, 0, 0], footB: [82, 0, 0] };
    case "pose_driving_car":
      return { hipX: -26, hipH: 132, lean: -8, nod: 8, handF: [138, 70], handB: [130, 78], footF: [148, 10, -18], footB: [128, 4, -10] };
    case "pose_riding_motorbike":
      return { hipX: -30, hipH: 206, lean: 15, nod: -6, handF: [130, 84], handB: [124, 90], footF: [40, 50, 8], footB: [26, 50, 8] };
    case "pose_sitting_twisted_legs":
      return { hipX: -40, hipH: 40, lean: 10, nod: 18, handF: [104, 96], handB: [86, 110], footF: [96, 0, 180], footB: [52, 0, 0] };
    case "pose_twisted_legs_floating":
      return { hipX: 0, hipH: 292, lean: 4, nod: 26, handF: [58, 150 + breathe * 5], handB: [-34, 160], footF: [-58, 46, 150], footB: [44, 58, 40] };
    case "pose_squatting":
      return { hipX: -44, hipH: 112, lean: 28, nod: 2, handF: [92, 96], handB: [80, 106], footF: [30, 0, 0], footB: [4, 0, 0] };
    case "pose_kneeling":
      return { hipX: -10, hipH: 158, lean: 10 + breathe, nod: 26, handF: [70, 76], handB: [62, 84], footF: [-110, 14, 82], footB: [-126, 14, 82] };
    case "pose_crawling": {
      const p = ctx.distance !== undefined ? ctx.distance / 150 : t * 0.7;
      const s = Math.sin(p * Math.PI * 2) * 34;
      return { hipX: -80, hipH: 146, lean: 82, nod: -58, handF: [22 + s, 128], handB: [14 - s, 128], footF: [-168 - s, 12, 84], footB: [-160 + s, 12, 84] };
    }
    case "pose_floating":
      return { hipX: -8, hipH: 292, lean: 9, nod: 20, handF: [70, 130 + breathe * 7], handB: [44, 142 - breathe * 7], footF: [-26, 34, 66], footB: [-46, 44, 70] };
    case "pose_hanging":
      return { hipX: 0, hipH: 300, lean: 0, nod: 40, handF: [10, 178], handB: [-8, 178], footF: [12, 22, 58], footB: [-6, 18, 62] };
    case "pose_held": {
      // Bị túm ngực áo nhấc bổng: thân đung đưa, hai chân đạp vào khoảng không, tay quờ quạng
      const kick = Math.sin(t * 7.5);
      return { hipX: 0, hipH: 292, lean: Math.sin(t * 3.1) * 7, nod: 8 + Math.sin(t * 4.3) * 7, handF: [92 + kick * 16, 18 - kick * 34], handB: [58 - kick * 20, 30 + kick * 34], footF: [34 + kick * 34, 38 + kick * 18, 34], footB: [-22 - kick * 34, 38 - kick * 18, 46] };
    }
    case "pose_lying_down":
    case "pose_lying_ground":
    case "pose_floating_corpse":
      return LIE;
    case "pose_slumped_desk":
      return SLUMP;
    case "pose_lying_hammock":
      return { ...LIE, hipH: 26, lean: -68, nod: 10, footF: [230, 62, -60], footB: [220, 58, -64], handF: [150, 66], handB: [146, 76] };
    case "pose_swimming": {
      const s = Math.sin(t * 3);
      return { hipX: -30, hipH: 40, lean: 80, nod: -48, handF: [70 + s * 70, -120 + Math.abs(s) * 60], handB: [70 - s * 60, 60], footF: [-262, 30 + s * 22, 84], footB: [-262, 30 - s * 22, 84] };
    }
    case "pose_drowning": {
      const s = Math.sin(t * 5);
      return { hipX: 0, hipH: 40, lean: -6, nod: -26, handF: [54 + s * 12, -140], handB: [-46 + s * 12, -132], footF: [30, -190, 40], footB: [-20, -200, 50] };
    }
    default:
      return STAND;
  }
}

type Sitter = Pick<ActorConfig, "seat" | "base" | "scale">;
const ON_SEAT: CharacterPoseId[] = ["pose_sitting", "pose_sitting_twisted_legs", "pose_driving_car"];
/** Hông cao hơn mức này thì gối không còn gập như đang ngồi */
const SEAT_HIP_MAX = 182;
const seatSize = (a: Sitter) => RIG_SCALE * (BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult).stature * (a.scale ?? 1);
const seatHip = (a: Sitter) => Math.min(SEAT_HIP_MAX, (a.seat!.hip - a.seat!.floor) / seatSize(a));

/** Cả người phải nâng lên bao nhiêu px để hông nằm đúng mặt ghế */
export const seatLift = (a: Sitter, pose: CharacterPoseId): number => (a.seat && ON_SEAT.includes(pose) ? a.seat.hip - seatHip(a) * seatSize(a) : 0);

/** Dáng ngồi khít vào ghế xe: hông theo mặt ghế, lưng tựa ra sau, tay lái chạm vô lăng */
export function sitOnSeat(p: PoseTargets, a: Sitter, pose: CharacterPoseId, t: number): PoseTargets {
  if (!a.seat || !ON_SEAT.includes(pose)) return p;
  const hipH = seatHip(a);
  const breathe = Math.sin(t * 1.7);
  if (pose === "pose_sitting_twisted_legs") return { ...p, hipX: -26, hipH, lean: 2 + breathe * 0.6, handF: [92, 128], handB: [74, 134], footF: [92, 26, 180], footB: [62, 34, 180] };
  if (pose === "pose_sitting") return { ...p, hipX: -26, hipH, lean: -4 + breathe * 0.6, nod: 9, handF: [92, 126], handB: [74, 132] };
  const body = BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult;
  const driving: PoseTargets = { ...p, hipX: -26, hipH, lean: -4 + breathe * 0.5, nod: 5, footF: [132, 4, -14], footB: [104, 0, 0] };
  const { wheel } = a.seat;
  if (!wheel) return driving;
  // Vô lăng nhích qua nhích lại: hai tay trượt theo vành, ngược chiều nhau
  const turn = Math.sin(t * 0.9) * 7 + Math.sin(t * 2.3) * 3;
  const s = solveSkeleton(driving, body).shoulder;
  const size = seatSize(a);
  const grip = (along: number): [number, number] => [(wheel.x / size + along - s.x) / body.armLength, ((wheel.y + seatLift(a, pose)) / size - along * 0.5 - s.y) / body.armLength];
  return { ...driving, handF: grip(-26 + turn), handB: grip(20 - turn) };
}

/** Bàn cao thấp thế nào thì ngực và tay vẫn nằm vừa đúng trên mặt bàn */
export function lieOnDesk(p: PoseTargets, a: Pick<ActorConfig, "base" | "scale" | "deskTop">, pose: CharacterPoseId): PoseTargets {
  if (pose !== "pose_slumped_desk") return p;
  const body = BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult;
  const top = (a.deskTop ?? 90) / (RIG_SCALE * body.stature * (a.scale ?? 1));
  const rest = (lean: number) => -solveSkeleton({ ...p, lean }, body).shoulder.y - top;
  let [low, high] = [20, 88];
  for (let i = 0; i < 12; i++) { const m = (low + high) / 2; if (rest(m) > 30) low = m; else high = m; }
  const drop = rest(high) - 11;
  return { ...p, lean: high, handF: [Math.sqrt(Math.max(400, 122 ** 2 - drop ** 2)), drop / body.armLength] };
}

export function blendPose(a: PoseTargets, b: PoseTargets, k: number): PoseTargets {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const v = <T extends number[]>(p: T, q: T) => p.map((n, i) => lerp(n, q[i], k)) as T;
  return {
    hipX: lerp(a.hipX, b.hipX, k), hipH: lerp(a.hipH, b.hipH, k),
    lean: lerp(a.lean, b.lean, k), nod: lerp(a.nod, b.nod, k),
    handF: v(a.handF, b.handF), handB: v(a.handB, b.handB),
    footF: v(a.footF, b.footF), footB: v(a.footB, b.footB),
    shrug: lerp(a.shrug ?? 0, b.shrug ?? 0, k),
  };
}

const UPRIGHT: CharacterPoseId[] = ["pose_standing", "pose_walking", "pose_holding", "pose_sitting", "pose_sitting_bed", "pose_kneeling", "pose_balancing_bridge", "pose_climbing_stairs"];

/** Bóng đen không có mặt, nên cảm xúc được diễn bằng dáng: vai co, đầu cúi, thân ngả. */
export function applyEmotion(p: PoseTargets, face: CharacterFaceId | undefined, pose: CharacterPoseId, time: number): PoseTargets {
  if (!face || !UPRIGHT.includes(pose)) return p;
  if (face === "face_scared" || face === "face_screaming_gasp") {
    const shake = Math.sin(time * 38) * 1.2;
    return {
      ...p, lean: p.lean - 9, nod: p.nod - 8,
      handF: [p.handF[0] * 0.7 + 22 + shake, p.handF[1] * 0.62], handB: [p.handB[0] * 0.7 + 14, p.handB[1] * 0.7 - shake],
    };
  }
  if (/haggard|old|wrinkled|grandma|crying|sad/.test(face)) return { ...p, lean: p.lean + 3, nod: p.nod + 8 };
  if (/stubborn|angry/.test(face)) return { ...p, lean: p.lean + 4, nod: p.nod - 6 };
  return p;
}

export interface SolvedSkeleton {
  hip: Pt;
  waist: Pt;
  chest: Pt;
  neck: Pt;
  head: Pt;
  headDeg: number;
  shoulder: Pt;
  elbowF: Pt;
  handF: Pt;
  elbowB: Pt;
  handB: Pt;
  kneeF: Pt;
  ankleF: Pt;
  kneeB: Pt;
  ankleB: Pt;
  footFDeg: number;
  footBDeg: number;
}

/** side = 1: khớp gập về phía trước đường nối (gối); -1: gập ra sau (khuỷu) */
function solveJoint(o: Pt, target: Pt, l1: number, l2: number, side: 1 | -1): { joint: Pt; end: Pt } {
  let dx = target.x - o.x;
  let dy = target.y - o.y;
  const raw = Math.hypot(dx, dy) || 1;
  const dist = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 1, raw));
  dx /= raw;
  dy /= raw;
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return {
    joint: { x: o.x + dx * along + dy * h, y: o.y + dy * along - dx * h },
    end: { x: o.x + dx * dist, y: o.y + dy * dist },
  };
}

export function solveSkeleton(p: PoseTargets, body: BodyProfile): SolvedSkeleton {
  const hip = { x: p.hipX, y: -p.hipH };
  // Cột sống ba đoạn: người còng gập dần từ thắt lưng lên cổ
  const seg = SPINE / 3;
  const hunch = body.hunch * (Math.abs(p.lean) > 60 ? 0.25 : 1);
  const at = (from: Pt, deg: number, len: number): Pt => {
    const r = (deg * Math.PI) / 180;
    return { x: from.x + Math.sin(r) * len, y: from.y - Math.cos(r) * len };
  };
  const waist = at(hip, p.lean - hunch * 2, seg);
  const chest = at(waist, p.lean + hunch * 26, seg);
  const neck = at(chest, p.lean + hunch * 62, seg);
  const headDeg = p.lean + p.nod + hunch * 14;
  const head = at(neck, p.lean + hunch * 44 + p.nod * 0.5 + 9, 50 * body.neck + 12);
  const shoulder = { x: lerp(chest.x, neck.x, 0.72), y: lerp(chest.y, neck.y, 0.72) + 4 - (p.shrug ?? 0) };

  const ua = UPPER_ARM * body.armLength;
  const fa = FOREARM * body.armLength;
  const arm = (h: [number, number], out = 0) => {
    const to = { x: shoulder.x + h[0] * body.armLength, y: shoulder.y + h[1] * body.armLength };
    const front = solveJoint(shoulder, to, ua, fa, -1);
    if (!out) return front;
    const back = solveJoint(shoulder, to, ua, fa, 1);
    return { ...front, joint: { x: lerp(front.joint.x, back.joint.x, out), y: lerp(front.joint.y, back.joint.y, out) } };
  };
  const f = arm(p.handF, p.elbowF);
  const b = arm(p.handB, p.elbowB);
  const leg = (t: [number, number, number], dx: number) =>
    solveJoint({ x: hip.x + dx, y: hip.y }, { x: t[0], y: -t[1] - ANKLE }, THIGH, SHIN, 1);
  const lf = leg(p.footF, 5);
  const lb = leg(p.footB, -5);
  return {
    hip, waist, chest, neck, head, headDeg, shoulder,
    elbowF: f.joint, handF: f.end, elbowB: b.joint, handB: b.end,
    kneeF: lf.joint, ankleF: lf.end, kneeB: lb.joint, ankleB: lb.end,
    footFDeg: p.footF[2], footBDeg: p.footB[2],
  };
}
