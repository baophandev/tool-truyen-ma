import type { ActorAction, ActorActionId, ActorConfig, CharacterPoseId, FacingDirection, HandState, MoodId } from "./types";
import { blinkAt, mixMood, MOODS, startingMood, type MoodSpec } from "./silhouette/expression";
import { lerp, seededRandom, smoothstep } from "./silhouette/geometry";
import { BODY_PROFILES, getPoseTargets, solveSkeleton, type PoseTargets } from "./silhouette/skeleton";

/**
 * DIỄN XUẤT THEO MỐC GIỜ
 * JSON ghi `actors[].actions`: danh sách động tác, mỗi động tác có giờ bắt đầu. File này đổi danh sách đó thành
 * - nhóm "đi": thêm chặng di chuyển (motionUtils.ts tính vị trí),
 * - nhóm "dáng": đổi tư thế nền (đứng dậy, ngồi xuống, quỳ, ngã),
 * - nhóm "cử chỉ": tay, đầu, thân đè lên tư thế nền rồi trả về.
 * Mọi thứ chỉ phụ thuộc thời gian của cảnh: tua tới đâu, xem trước hay xuất phim cũng ra đúng một hình.
 */

type Vec = [number, number];
interface Overlay {
  hipX?: number;
  hipH?: number;
  lean?: number;
  nod?: number;
  handF?: Vec;
  handB?: Vec;
  footF?: [number, number, number];
  footB?: [number, number, number];
  /** Tay đặt trên mặt bàn: [cách vai về phía trước, nhấc khỏi mặt bàn]. Độ cao mặt bàn thật do actorPose.ts lo */
  restF?: Vec;
  restB?: Vec;
  /** 0 đến 1: tay đang chạm tới đâu. Bỏ trống = chạm suốt động tác */
  grip?: number;
  /** 1 = đầu cùng hướng thân, -1 = ngoái ra sau */
  head?: number;
  shrug?: number;
  elbowF?: number;
  elbowB?: number;
}
interface GestureSpec {
  name: string;
  /** Cảm xúc đi kèm khi JSON không ghi `mood` */
  mood?: MoodId;
  /** Vị trí tay lúc chạm, để `on` biết phần nào của cử động là nhịp gõ, nhịp lắc */
  contact?: Vec;
  /** Thời lượng mặc định. Bỏ trống: giữ tới động tác kế tiếp */
  lasts?: number;
  /** Giây để vào động tác. Nhỏ = giật mình, lớn = từ tốn */
  attack?: number;
  /** Tay đặt lên đầu. Số trong `draw` đo theo nam người lớn, người còng hay trẻ con thì dời theo chỗ cái đầu thật */
  onHead?: boolean;
  draw: (p: PoseTargets, u: number, lasts: number) => Overlay;
}

const headShift = new Map<string, Vec>();
function headShiftOf(base: ActorConfig["base"]): Vec {
  let shift = headShift.get(base);
  if (!shift) {
    const reach = (id: ActorConfig["base"]): Vec => {
      const body = BODY_PROFILES[id] ?? BODY_PROFILES.male_adult;
      const sk = solveSkeleton(getPoseTargets("pose_standing", { time: 0 }), body);
      return [(sk.head.x - sk.shoulder.x) / body.armLength, (sk.head.y - sk.shoulder.y) / body.armLength];
    };
    const [a, b] = [reach(base), reach("male_adult")];
    headShift.set(base, (shift = [a[0] - b[0], a[1] - b[1]]));
  }
  return shift;
}

/** Vai cao bao nhiêu so với mặt đất, để tay đặt đúng mặt bàn dù đang đứng hay ngồi */
const shoulderHeight = (p: PoseTargets, lean: number) => p.hipH + 160 * Math.cos((lean * Math.PI) / 180);
const DESK = 176;
const onDesk = (p: PoseTargets, lean: number, dx: number, lift = 0): Vec => [dx, shoulderHeight(p, lean) - DESK - lift];
const desk = (p: PoseTargets, lean: number, f: Vec, b: Vec) => ({ handF: onDesk(p, lean, f[0], f[1]), handB: onDesk(p, lean, b[0], b[1]), restF: f, restB: b });
const seated = (p: PoseTargets) => p.hipH < 200;
const pulse = (u: number, center: number, width: number) => Math.exp(-(((u - center) / width) ** 2));
/** Một nhịp gõ: đưa ra nhanh, thu về chậm */
const strike = (u: number, period: number) => {
  const k = (u % period) / period;
  return k < 0.18 ? smoothstep(k / 0.18) : 1 - smoothstep((k - 0.18) / 0.5);
};
/** Cúi xuống rồi đứng lên, chạm đất ở giữa */
const stoop = (u: number, lasts: number): Overlay => {
  const k = smoothstep(u / (lasts * 0.42)) * (1 - smoothstep((u - lasts * 0.58) / (lasts * 0.42)));
  return {
    hipX: lerp(0, -40, k), hipH: lerp(283, 124, k), lean: lerp(4, 48, k), nod: lerp(6, 10, k),
    handF: [lerp(30, 66, k), lerp(168, 170, k)], handB: [lerp(0, 60, k), lerp(170, 96, k)],
    footF: [28, 0, 0], footB: [-34, lerp(0, 12, k), lerp(0, 34, k)],
  };
};

export const GESTURES: Partial<Record<ActorActionId, GestureSpec>> = {
  type: {
    name: "Gõ phím",
    draw: (p, u) => {
      const lean = (seated(p) ? 17 : 30) + Math.sin(u * 1.3) * 1.5;
      // Gõ từng tràng, có lúc ngừng để đọc
      const on = smoothstep(Math.sin(u * 1.55 + 0.9) * 2.4 + 1.3);
      const tap = (phase: number) => Math.max(0, Math.sin(u * 21 + phase)) * 15 * on;
      return { lean, nod: 6 - on * 5, ...desk(p, lean, [124 + Math.sin(u * 5) * 10 * on, tap(0)], [100 + Math.sin(u * 4.1 + 2) * 8 * on, tap(2.6)]) };
    },
  },
  write: {
    name: "Viết",
    draw: (p, u) => {
      const lean = seated(p) ? 20 : 32;
      const line = (u % 1.9) / 1.9;
      const x = line < 0.84 ? lerp(82, 122, line / 0.84) : lerp(122, 82, smoothstep((line - 0.84) / 0.16));
      return { lean, nod: 20, ...desk(p, lean, [x, 4 + Math.abs(Math.sin(u * 13)) * 7 + (line > 0.84 ? 12 : 0)], [106, 0]) };
    },
  },
  drag: {
    name: "Kéo (thanh tua, chuột, ngăn kéo)",
    draw: (p, u) => {
      const lean = (seated(p) ? 18 : 30) + Math.sin(u * 1.7) * 3;
      const k = (Math.cos(u * 1.9) + 1) / 2;
      return { lean, nod: 2, ...desk(p, lean, [lerp(74, 150, k), 3], [84, 0]) };
    },
  },
  lean_in: {
    name: "Chồm tới",
    attack: 0.38,
    draw: (p, u) => {
      const lean = (seated(p) ? 34 : 24) + Math.sin(u * 1.1) * 1.2;
      return { hipX: p.hipX + 10, lean, nod: -14, ...(seated(p) ? desk(p, lean, [92, 0], [70, 0]) : { handF: [40, 158] as Vec, handB: [10, 164] as Vec }) };
    },
  },
  lean_back: { name: "Ngả người ra sau", attack: 0.7, draw: (p, u) => ({ hipX: p.hipX - 8, lean: -11 + Math.sin(u * 0.9) * 1.2, nod: -5, ...(seated(p) ? { handF: [70, 118] as Vec, handB: [52, 126] as Vec } : {}) }) },
  reach: { name: "Với tay ra trước", attack: 0.55, draw: (_, u) => ({ lean: 15, nod: -4, handF: [170 + Math.sin(u * 2.3) * 3, 6], handB: [26, 150], footF: [56, 0, 0], footB: [-42, 8, 18] }) },
  reach_up: {
    name: "Với tay lên cao (bật tắt đèn trần)",
    lasts: 1.5, attack: 0.5,
    // Giật dây xuống ở giữa động tác
    draw: (p, u) => ({ hipX: 4, hipH: seated(p) ? undefined : 289, lean: 1, nod: -28 + pulse(u, 0.8, 0.14) * 10, handF: [70, -158 + pulse(u, 0.8, 0.12) * 56], handB: [-8, 166], ...(seated(p) ? {} : { footB: [-30, 14, 34] as [number, number, number] }) }),
  },
  knock: { name: "Gõ cửa", contact: [148, -6], lasts: 2.4, attack: 0.35, draw: (_, u) => ({ lean: 5, nod: -2, handF: [lerp(100, 148, strike(Math.max(0, u - 0.3), 0.72)), -6], handB: [-6, 170] }) },
  point: { name: "Chỉ tay", lasts: 1.8, attack: 0.28, draw: (_, u) => ({ lean: 7, nod: -3, handF: [176, 2 + Math.sin(u * 2.4) * 3], handB: [-14, 166] }) },
  push: { name: "Đẩy", attack: 0.4, draw: (_, u) => ({ hipX: -10, hipH: 262, lean: 27 + Math.sin(u * 7) * 1.2, nod: 4, handF: [146, 26], handB: [140, 44], footF: [30, 0, 0], footB: [-96, 14, 30] }) },
  pull: { name: "Kéo về phía mình", attack: 0.4, draw: (_, u) => { const k = (1 - Math.cos(u * 2.6)) / 2; return { hipX: -26 - k * 14, hipH: 262, lean: -8 - k * 10, nod: 6, handF: [lerp(168, 112, k), 44], handB: [lerp(160, 102, k), 60], footF: [58, 0, 0], footB: [-46, 0, 0] }; } },
  give: { name: "Đưa ra, nhận lấy", lasts: 2, attack: 0.5, draw: () => ({ lean: 8, nod: 6, handF: [152, 56], handB: [16, 160] }) },
  pick_up: { name: "Nhấc lên, nhặt lên", lasts: 1.6, attack: 0.12, draw: (_, u, lasts) => stoop(u, lasts) },
  put_down: { name: "Đặt xuống", lasts: 1.6, attack: 0.12, draw: (_, u, lasts) => stoop(u, lasts) },
  raise: { name: "Giơ đồ lên soi", attack: 0.55, draw: (_, u) => ({ lean: 3, nod: -5, handF: [122, -18 + Math.sin(u * 1.4) * 4], handB: [4, 166] }) },
  read: { name: "Đọc thứ trên tay", attack: 0.55, draw: (_, u) => ({ lean: 7, nod: 20 + Math.sin(u * 1.2) * 3, handF: [94, 52 + Math.sin(u * 0.9) * 3], handB: [82, 66] }) },
  search: { name: "Lục tìm", attack: 0.4, draw: (p, u) => { const lean = seated(p) ? 24 : 34; return { lean: lean + Math.sin(u * 2.1) * 3, nod: 10 + Math.sin(u * 1.3) * 6, ...desk(p, lean, [112 + Math.sin(u * 6.2) * 30, 8 + Math.cos(u * 6.2) * 9], [92 - Math.sin(u * 5.1) * 26, 8]) }; } },
  light_lighter: { name: "Bật lửa, châm thuốc", lasts: 2, attack: 0.4, draw: (_, u) => ({ lean: 5, nod: 13, handF: [56, -28 + Math.sin(u * 3) * 1.5], handB: [62, -14] }) },
  drink: { name: "Uống", lasts: 2, attack: 0.55, draw: (_, u) => ({ lean: -2, nod: -12 - smoothstep(u - 0.5) * 8, handF: [50, -46], handB: [2, 164] }) },
  phone: { name: "Nghe điện thoại", onHead: true, attack: 0.45, draw: (_, u) => ({ lean: 3, nod: 8 + Math.sin(u * 1.7) * 2, handF: [24, -52], handB: [30, 96], elbowF: 0.42 }) },
  think: { name: "Chống cằm suy nghĩ", attack: 0.6, draw: (p, u) => ({ lean: seated(p) ? 14 : 3, nod: 11 + Math.sin(u * 0.8) * 2, handF: [48, -22], handB: [64, 52] }) },
  hold_head: { name: "Ôm đầu", onHead: true, mood: "pain", attack: 0.45, draw: (_, u) => ({ lean: 13, nod: 24, handF: [42, -66 + Math.sin(u * 2) * 2], handB: [60, -76], elbowF: 0.5, elbowB: 0.35 }) },
  cover_face: { name: "Ôm mặt khóc", mood: "crying", attack: 0.5, draw: (_, u) => ({ lean: 17 + Math.sin(u * 7.5) * 1.3, nod: 28, handF: [54, -34], handB: [46, -26] }) },
  clutch_chest: { name: "Ôm ngực", mood: "pain", attack: 0.3, draw: (_, u) => ({ lean: 10 + Math.sin(u * 4.4) * 1.8, nod: 13, handF: [36, 34], handB: [50, 62] }) },
  pray: { name: "Chắp tay khấn", attack: 0.6, draw: (_, u) => { const bow = (1 - Math.cos(u * 1.7)) / 2; return { lean: 3 + bow * 17, nod: 10 + bow * 10, handF: [70, 4], handB: [66, 8] }; } },
  wave: { name: "Vẫy tay", lasts: 1.8, attack: 0.3, draw: (_, u) => ({ nod: -5, handF: [66 + Math.sin(u * 8.5) * 26, -132] }) },
  talk: { name: "Nói, tay diễn tả", draw: (_, u) => ({ nod: 1 + Math.sin(u * 5.1) * 3 + Math.sin(u * 2.2) * 2, lean: 4 + Math.sin(u * 1.1) * 2, handF: [82 + Math.sin(u * 2.6) * 20, 74 + Math.sin(u * 3.4) * 24], handB: [22 + Math.sin(u * 1.9) * 12, 146] }) },
  nod: { name: "Gật đầu", lasts: 1.2, attack: 0.1, draw: (p, u) => ({ nod: p.nod + Math.max(0, Math.sin(u * 10.5)) * 17 * Math.exp(-u * 0.7) }) },
  shake_head: { name: "Lắc đầu", lasts: 1.4, attack: 0.1, draw: (p, u) => ({ nod: p.nod + 4, head: 0.82 + Math.cos(u * 11) * 0.18 }) },
  look_up: { name: "Ngước lên", attack: 0.45, draw: (p) => ({ lean: p.lean - 6, nod: -28 }) },
  look_down: { name: "Cúi nhìn xuống", attack: 0.55, draw: (p) => ({ lean: p.lean + 7, nod: 30 }) },
  look_back: { name: "Ngoái đầu ra sau", lasts: 1.8, attack: 0.22, draw: (p) => ({ lean: p.lean - 4, nod: -2, head: -1 }) },
  look_around: {
    name: "Nhìn quanh",
    lasts: 3.2, attack: 0.25,
    draw: (p, u) => {
      const k = u % 3.2;
      const back = smoothstep((k - 0.8) / 0.22) - smoothstep((k - 2) / 0.22);
      return { lean: p.lean - 3, nod: -4 + Math.sin(u * 2) * 3, head: 1 - 2 * back };
    },
  },
  startle: {
    name: "Giật mình",
    mood: "shocked",
    lasts: 1.6, attack: 0.09,
    draw: (p, u) => {
      const k = 0.55 + 0.45 * Math.exp(-u * 3.2);
      return { hipX: p.hipX - 18 * k, hipH: p.hipH - (seated(p) ? -10 * k : 8), lean: -15 * k, nod: -16 * k, handF: [62, lerp(110, 34, k)], handB: [48, lerp(120, 52, k)] };
    },
  },
  // Há to miệng, ngửa mặt, hai tay co lên sát má. Hết hơi thì người chùng xuống nhưng miệng vẫn chưa khép
  scream: {
    name: "Thét lên",
    mood: "screaming",
    lasts: 2, attack: 0.1,
    draw: (p, u) => {
      const k = 0.72 + 0.28 * Math.exp(-u * 1.6);
      const shake = Math.sin(u * 52) * 1.5 * k;
      return { hipX: p.hipX - 12 * k, lean: -10 * k + shake * 0.4, nod: -17 * k + shake * 0.5, shrug: 15 * k, handF: [54 + shake, 4], handB: [38 - shake, 20] };
    },
  },
  shiver: { name: "Run rẩy", mood: "afraid", attack: 0.4, draw: (p, u) => { const s = Math.sin(u * 46) * 1.6; return { hipX: p.hipX + s, lean: 14, nod: 20, handF: [42 + s, 52], handB: [32 - s, 70] }; } },
  recoil: { name: "Co người lùi lại tại chỗ", mood: "afraid", attack: 0.3, draw: (p, u) => ({ hipX: p.hipX - 26, lean: -11 + Math.sin(u * 5) * 0.8, nod: -4, handF: [70, 58], handB: [54, 74], ...(seated(p) ? {} : { footF: [8, 0, 0] as [number, number, number], footB: [-72, 0, 0] as [number, number, number] }) }) },
  freeze: { name: "Khựng lại, bất động", attack: 0.12, draw: (p) => ({ lean: p.lean - 2, nod: p.nod - 9 }) },
  look_at: { name: "Nhìn vào ai, vào vật gì", attack: 0.3, draw: (p) => ({ lean: p.lean + 1 }) },
  feel: { name: "Đổi nét mặt, giữ dáng", attack: 0.3, draw: () => ({}) },
  laugh: { name: "Cười", mood: "happy", lasts: 2.2, attack: 0.25, draw: (p, u) => { const h = Math.abs(Math.sin(u * 9)) * Math.exp(-u * 0.35); return { lean: p.lean - 7 + h * 6, nod: -14 + h * 9, shrug: h * 13, handF: [44, 78 - h * 7] }; } },
  sob: { name: "Nấc", mood: "crying", attack: 0.5, draw: (p, u) => { const h = Math.max(0, Math.sin(u * 5.2)) ** 5; return { lean: p.lean + 13 - h * 7, nod: 26 - h * 8, shrug: 5 + h * 20, handF: [40, 40 - h * 5], handB: [30, 104] }; } },
  sigh: { name: "Thở dài", mood: "tired", lasts: 2.4, attack: 0.5, draw: (p, u) => { const k = Math.sin(Math.min(1, u / 1) * Math.PI); return { lean: p.lean + lerp(8, -7, k), nod: lerp(20, -10, k), shrug: lerp(-10, 17, k) }; } },
  yawn: { name: "Ngáp", mood: "tired", lasts: 2, attack: 0.5, draw: (p, u) => ({ lean: p.lean - 7, nod: -20, shrug: 9 * Math.sin(u * 1.6), handF: [46, -44] }) },
  cough: { name: "Ho", mood: "pain", lasts: 1.8, attack: 0.18, draw: (p, u) => { const h = Math.max(0, Math.sin(u * 11)) ** 2; return { lean: p.lean + 9 + h * 11, nod: 14 + h * 9, shrug: h * 13, handF: [50, -30], handB: [38, 82] }; } },
  listen: { name: "Nghiêng tai nghe", onHead: true, mood: "suspicious", attack: 0.4, draw: (p, u) => ({ lean: p.lean + 11, nod: 4 + Math.sin(u) * 1.5, handF: [10, -66], elbowF: 0.55 }) },
  cover_mouth: { name: "Bịt miệng", mood: "shocked", attack: 0.18, draw: (p) => ({ lean: p.lean - 4, nod: 5, shrug: 12, handF: [54, -32], handB: [46, 44] }) },
  wipe_tears: { name: "Lau nước mắt", mood: "sad", lasts: 1.8, attack: 0.4, draw: (_, u) => ({ nod: 16, handF: [46 + Math.sin(u * 5) * 9, -58 + Math.sin(u * 5) * 6] }) },
  rub_eyes: { name: "Dụi mắt", mood: "tired", lasts: 1.8, attack: 0.4, draw: (_, u) => ({ nod: 19, handF: [47, -56 + Math.sin(u * 9) * 6], shrug: 4 }) },
  bow: { name: "Cúi chào", lasts: 1.6, attack: 0.5, draw: () => ({ lean: 36, nod: 14, handF: [18, 166], handB: [2, 168] }) },
  shrug: { name: "Nhún vai", lasts: 1.2, attack: 0.22, draw: (p) => ({ shrug: 27, nod: p.nod + 8, handF: [84, 96], handB: [58, 104] }) },
  cross_arms: { name: "Khoanh tay", attack: 0.45, draw: (p, u) => ({ lean: p.lean - 3, handF: [30, 68 + Math.sin(u * 1.4) * 1.5], handB: [58, 60], shrug: 3 }) },
  hands_on_hips: { name: "Chống nạnh", attack: 0.4, draw: (p) => ({ lean: p.lean - 4, nod: -3, handF: [30, 122], handB: [-34, 122] }) },
  hug_self: { name: "Tự ôm lấy mình", mood: "afraid", attack: 0.55, draw: (p, u) => ({ lean: p.lean + 9, nod: 16, shrug: 13 + Math.sin(u * 9) * 1.5, handF: [26, 44], handB: [52, 56] }) },
  fix_clothes: { name: "Chỉnh áo", lasts: 1.6, attack: 0.35, draw: (_, u) => ({ nod: 15, handF: [44, 34 + Math.max(0, Math.sin(u * 5)) * 16], handB: [38, 40 + Math.max(0, Math.sin(u * 5)) * 16] }) },
  check_watch: { name: "Xem đồng hồ tay", lasts: 1.6, attack: 0.35, draw: (_, u) => ({ nod: 21, lean: 5, handF: [80, 46 + Math.sin(u * 2)], handB: [66, 72] }) },
  peek: { name: "Ló ra nhìn trộm", mood: "suspicious", attack: 0.7, draw: (_, u) => ({ hipX: 16, hipH: 252, lean: 25 + Math.sin(u * 1.2) * 2, nod: -20, handF: [70, 34], handB: [44, 66], footF: [40, 0, 0], footB: [-52, 6, 18] }) },
  stumble: { name: "Vấp, loạng choạng", mood: "shocked", lasts: 1.1, attack: 0.1, draw: (_, u) => { const k = Math.exp(-u * 2.6); return { hipX: 30 * k, hipH: 283 - 36 * k, lean: 4 + 42 * k, nod: -18 * k, handF: [130 * k + 24, 172 - 130 * k], handB: [-90 * k, 172 - 90 * k], footF: [20 + 74 * k, 0, 0], footB: [-20 - 34 * k, 22 * k, 44 * k] }; } },
  jump: {
    name: "Nhảy lên", lasts: 1.05, attack: 0.06,
    draw: (_, u) => {
      const air = Math.sin(Math.max(0, Math.min(1, (u - 0.28) / 0.45)) * Math.PI);
      const dip = Math.max(pulse(u, 0.2, 0.1), pulse(u, 0.82, 0.1));
      return { hipH: 283 + air * 92 - dip * 66, lean: 4 + dip * 22, nod: -air * 12, handF: [lerp(20, 60, air), lerp(150, -110, air)], handB: [lerp(-50, 30, air), lerp(140, -90, air)], footF: [24, air * 92, air * 30], footB: [-22, air * 84, air * 44] };
    },
  },
  dodge: { name: "Né người", mood: "shocked", lasts: 1.1, attack: 0.13, draw: () => ({ hipX: -34, hipH: 236, lean: -24, nod: 16, handF: [74, 26], handB: [58, 44], footF: [44, 0, 0], footB: [-76, 0, 0] }) },
  touch: { name: "Chạm vào", attack: 0.7, draw: (_, u) => ({ lean: 9, nod: 5, handF: [146 + Math.sin(u * 1.7) * 4, 28 + Math.sin(u * 1.1) * 7], handB: [6, 166] }) },
  comfort: { name: "Đặt tay lên vai an ủi", mood: "sad", attack: 0.7, draw: (_, u) => ({ lean: 9, nod: 10, handF: [150, 8 + Math.max(0, Math.sin(u * 4)) * 5], handB: [10, 164] }) },
  grab: { name: "Chộp lấy, túm lấy", mood: "angry", attack: 0.14, draw: (_, u) => ({ hipX: 8, hipH: 268, lean: 18, nod: -4, handF: [164 + Math.sin(u * 11) * 4, 22], handB: [140, 40], footF: [70, 0, 0], footB: [-56, 8, 20] }) },
  slam: { name: "Đập tay xuống bàn", mood: "angry", lasts: 1.6, attack: 0.1, draw: (p, u) => { const lean = seated(p) ? 22 : 36; const up = 1 - smoothstep((u - 0.16) / 0.09); return { lean: lerp(lean, -4, up), nod: -10, shrug: up * 12, handF: up > 0 ? [lerp(112, 74, up), lerp(onDesk(p, lean, 0)[1], -96, up)] : onDesk(p, lean, 112, pulse(u, 0.34, 0.06) * 12), handB: onDesk(p, lean, 88), restF: [112, pulse(u, 0.36, 0.05) * 9], restB: [88, 0], grip: 1 - up }; } },
  throw: { name: "Ném đi", mood: "angry", lasts: 1.2, attack: 0.16, draw: (_, u) => { const k = smoothstep((u - 0.3) / 0.16); return { hipX: lerp(-18, 18, k), hipH: 270, lean: lerp(-15, 25, k), nod: lerp(-6, 4, k), handF: [lerp(-70, 166, k), lerp(-92, 34, k)], handB: [lerp(120, -20, k), lerp(20, 130, k)], footF: [lerp(34, 76, k), 0, 0], footB: [-58, lerp(0, 14, k), lerp(0, 34, k)] }; } },
  punch: { name: "Đấm", mood: "angry", lasts: 0.95, attack: 0.1, draw: (_, u) => { const k = smoothstep((u - 0.16) / 0.08) * (1 - smoothstep((u - 0.4) / 0.35)); return { hipX: lerp(-12, 26, k), hipH: 262, lean: lerp(2, 23, k), nod: 5, handF: [lerp(24, 178, k), lerp(40, 4, k)], handB: [58, 24], footF: [62, 0, 0], footB: [-62, 9, 22] }; } },
  beckon: { name: "Vẫy lại gần", lasts: 1.8, attack: 0.35, draw: (_, u) => { const k = (Math.sin(u * 7) + 1) / 2; return { lean: 6, handF: [lerp(150, 84, k), lerp(20, -16, k)] }; } },
  halt: { name: "Giơ tay chặn lại", mood: "determined", lasts: 1.8, attack: 0.16, draw: () => ({ lean: 1, nod: -4, handF: [166, -20], handB: [-22, 160], footF: [40, 0, 0], footB: [-34, 0, 0] }) },
  open_door: { name: "Vặn tay nắm, mở cửa", lasts: 1.6, attack: 0.4, contact: [150, 62], draw: (_, u) => { const k = smoothstep((u - 0.6) / 0.7); return { lean: lerp(9, -3, k), nod: 5, handF: [lerp(150, 96, k), 62 + pulse(u, 0.5, 0.12) * 10], handB: [4, 164] }; } },
  unlock: { name: "Tra chìa, vặn khoá", attack: 0.45, contact: [122, 74], draw: (_, u) => ({ hipH: 268, lean: 19, nod: 17, handF: [122 + Math.sin(u * 8) * 3, 74 + Math.sin(u * 13) * 3], handB: [100, 88] }) },
  eat: { name: "Ăn", attack: 0.4, draw: (p, u) => { const k = Math.max(0, Math.sin(u * 2.6)); const lean = seated(p) ? 16 : 6; return { lean, nod: 14 - k * 6, handF: seated(p) ? [lerp(100, 50, k), lerp(onDesk(p, lean, 0, 20)[1], -34, k)] : [lerp(84, 50, k), lerp(64, -34, k)], handB: [66, seated(p) ? 104 : 88] }; } },
  pour: { name: "Rót nước", attack: 0.5, draw: (p, u) => { const lean = seated(p) ? 12 : 22; return { lean, nod: 18, handF: [112, onDesk(p, lean, 0, 66 + Math.sin(u * 2) * 5)[1]], handB: onDesk(p, lean, 96, 6), restB: [96, 6] }; } },
  smoke: { name: "Hút thuốc", attack: 0.6, draw: (_, u) => { const k = smoothstep(Math.sin(u * 1.5) * 2 + 0.6); return { lean: lerp(-3, 2, k), nod: lerp(-12, 7, k), handF: [lerp(66, 50, k), lerp(88, -36, k)], handB: [8, 150] }; } },
  take_photo: { name: "Chụp ảnh", attack: 0.4, draw: (_, u) => ({ lean: 5 + Math.sin(u * 0.9), nod: 2, handF: [84, -36], handB: [76, -28] }) },
  lift_person: { name: "Nhấc người khác lên", attack: 0.5, draw: () => ({ lean: 3, nod: 2 }) },
  shake_person: { name: "Vẩy, lắc người đang cầm trên tay", mood: "angry", lasts: 1.4, attack: 0.15, draw: (_, u) => ({ lean: 5 + Math.sin(u * 13) * 5, nod: 4, shrug: 8 }) },
  put_person: { name: "Đặt người đang cầm xuống", lasts: 1.2, attack: 0.4, draw: () => ({ lean: 8, nod: 12 }) },
  talk_low: { name: "Nói nhỏ, ghé sát", draw: (_, u) => ({ lean: 14, nod: 4 + Math.sin(u * 4.6) * 2, handF: [54, 6 + Math.sin(u * 2) * 3], handB: [4, 166] }) },
};

/** Đổi dáng nền và giữ dáng đó tới khi có lệnh khác. `takes`: số giây để chuyển dáng */
export const POSTURES: Partial<Record<ActorActionId, { name: string; pose: CharacterPoseId; takes: number }>> = {
  stand_up: { name: "Đứng dậy", pose: "pose_standing", takes: 0.75 },
  sit_down: { name: "Ngồi xuống", pose: "pose_sitting", takes: 0.75 },
  crouch: { name: "Ngồi thụp xuống", pose: "pose_squatting", takes: 0.5 },
  kneel: { name: "Quỳ xuống", pose: "pose_kneeling", takes: 0.7 },
  fall: { name: "Ngã gục", pose: "pose_lying_ground", takes: 0.75 },
};

export const MOVES: Partial<Record<ActorActionId, { name: string; pose: CharacterPoseId; speed: number; max: number; keepFacing?: boolean }>> = {
  walk: { name: "Đi tới", pose: "pose_walking", speed: 105, max: 170 },
  run: { name: "Chạy tới", pose: "pose_running", speed: 340, max: 520 },
  back_away: { name: "Lùi lại", pose: "pose_walking", speed: 70, max: 130, keepFacing: true },
  sneak: { name: "Rón rén tới", pose: "pose_walking", speed: 58, max: 95 },
  stagger: { name: "Lảo đảo đi tới", pose: "pose_walking", speed: 62, max: 110 },
  limp: { name: "Đi khập khiễng", pose: "pose_walking", speed: 56, max: 90 },
  pace: { name: "Đi qua đi lại", pose: "pose_walking", speed: 95, max: 150 },
};

const OTHERS: Partial<Record<ActorActionId, string>> = { turn: "Quay người lại", idle: "Thôi diễn, đứng tự nhiên" };

export const ACTION_IDS = [...Object.keys(MOVES), ...Object.keys(POSTURES), ...Object.keys(OTHERS), ...Object.keys(GESTURES)] as ActorActionId[];
export const actionName = (id: ActorActionId): string =>
  MOVES[id]?.name ?? POSTURES[id]?.name ?? OTHERS[id] ?? GESTURES[id]?.name ?? id;

/** Dáng đi riêng, đắp lên bước chân thường */
function applyGait(p: PoseTargets, gait: ActorActionId | undefined, distance: number, time: number): PoseTargets {
  const step = Math.sin((distance / 110) * Math.PI);
  switch (gait) {
    case "sneak":
      return { ...p, hipH: p.hipH - 34, lean: p.lean + 21, nod: -17, handF: [78, 58 + step * 7], handB: [58, 74 - step * 7], shrug: 9 };
    case "stagger":
      return { ...p, hipX: p.hipX + Math.sin(time * 2.7) * 15, hipH: p.hipH - 12, lean: p.lean + 11 + Math.sin(time * 2.3) * 11, nod: 14 + Math.sin(time * 1.9) * 9, handF: [p.handF[0] * 0.6 + 44, p.handF[1] - 34 + Math.sin(time * 3.1) * 16] };
    case "limp":
      return { ...p, hipH: p.hipH - 9 - Math.max(0, step) * 17, lean: p.lean + 8 + Math.max(0, step) * 7, nod: 9, handF: [26, 128] };
    default:
      return p;
  }
}

const RELEASE = 0.45;
/** Mắt và đầu đi trước, tay theo sau: động tác chồng nhau thay vì mọi khớp cùng chạy */
const HEAD_LEADS = 0.09;
const HAND_LAGS = 0.05;

/** Dáng cho phép tự sống khi không có chỉ đạo. Ma, xác, người không mặt đứng im mới đáng sợ */
const isUncanny = (a: ActorConfig) =>
  /^(ghost_|jiangshi|demon)/.test(a.base) || a.face === "face_faceless" || a.face === "face_hair_draped_faceless" || a.idle === "still";
const LIVELY: CharacterPoseId[] = ["pose_standing", "pose_holding", "pose_sitting", "pose_sitting_bed", "pose_kneeling", "pose_squatting", "pose_hugging"];
const WORKTOP = /desk|table|counter|stall/;
const PAPER_ITEMS = /note|book|ledger|envelope|documents|map|sheet|photo/;

/**
 * JSON không ghi `actions` (mọi phim cũ): tự cho nhân vật vài việc nhỏ hợp với dáng đang có.
 * Cố ý chỉ dùng động tác trung tính, không kể thêm điều truyện không nói.
 */
export function improvise(actor: ActorConfig, duration: number): ActorAction[] {
  if (isUncanny(actor) || actor.motion || actor.view === "back" || !LIVELY.includes(actor.pose)) return [];
  if (actor.facialAction === "talking_jaw" || actor.pose === "pose_hugging") return [];
  const scared = actor.face === "face_scared" || actor.face === "face_screaming_gasp";
  const atDesk = actor.pose === "pose_sitting" && WORKTOP.test(actor.interact_with ?? "");
  const reading = PAPER_ITEMS.test(actor.heldItem ?? "");
  const menu: ActorActionId[] = scared
    ? ["look_back", "recoil", "clutch_chest"]
    : atDesk
    ? [actor.heldItem?.includes("pen") ? "write" : "type", "lean_in", "drag", "think"]
    : reading
    ? ["read", "look_up", "read", "look_down"]
    : seatedPose(actor.pose)
    ? ["look_down", "look_up"]
    : ["look_down", "look_around", "think"];
  const rand = seededRandom(`${actor.id}|${actor.slot}|${duration}|${actor.pose}`);
  const out: ActorAction[] = [];
  let at = atDesk || reading ? 0.2 : 1 + rand() * 1.2;
  for (let i = 0; at < duration - 1.2 && i < 12; i++) {
    const lastsSec = 1.7 + rand() * 1.3;
    out.push({ do: menu[i % menu.length], atSec: at, lastsSec });
    at += lastsSec + (atDesk || reading ? 0.15 + rand() * 0.5 : 1.4 + rand() * 1.8);
  }
  return out;
}
/** Đang ngồi, quỳ, nằm: phải đứng dậy rồi mới đi được */
export const mustRise = (p: CharacterPoseId) => seatedPose(p) || p.startsWith("pose_lying") || p === "pose_slumped_desk";
const seatedPose = (p: CharacterPoseId) => p === "pose_sitting" || p === "pose_sitting_bed" || p === "pose_kneeling" || p === "pose_squatting";

/** Chỉ đầu, mắt, vai diễn: tay cứ để yên trên việc đang làm */
const HEAD_ONLY: ActorActionId[] = ["freeze", "feel", "look_at", "look_up", "look_down", "look_back", "look_around", "nod", "shake_head", "sigh"];

interface ActiveGesture {
  id: ActorActionId;
  start: number;
  end: number;
  /** Từ giây này tay đứng im giữa chừng */
  held?: number;
  mood?: MoodId;
  action: ActorAction;
}

interface CompiledActing {
  gestures: ActiveGesture[];
  /** Dáng nền theo thời gian, luôn có một mục ở giây 0 */
  postures: { at: number; pose: CharacterPoseId; takes: number }[];
  moves: ActorAction[];
  turns: { at: number; facing: FacingDirection | "flip" }[];
  holds: HandState[];
  moods: { at: number; mood: MoodId }[];
}

const cache = new WeakMap<ActorConfig, Map<number, CompiledActing>>();

/** Đi qua đi lại: tách thành các lượt đi và về, giữa hai lượt đứng khựng một nhịp */
function pacing(a: ActorAction, actor: ActorConfig, duration: number): ActorAction[] {
  const until = a.lastsSec ? a.atSec + a.lastsSec : duration;
  const lap = 2.6;
  const out: ActorAction[] = [];
  for (let i = 0, t = a.atSec; t < until - 1 && i < 8; i++, t += lap + 0.5) {
    out.push({ ...a, do: "walk", atSec: t, lastsSec: lap, ...(i % 2 ? { toSlot: actor.slot, toOffsetX: actor.offsetX ?? 0 } : {}) });
  }
  return out;
}

export function compileActing(actor: ActorConfig, duration: number): CompiledActing {
  let byDuration = cache.get(actor);
  if (!byDuration) cache.set(actor, (byDuration = new Map()));
  const hit = byDuration.get(duration);
  if (hit) return hit;

  const actions = (actor.actions ?? improvise(actor, duration)).flatMap((a) => (a.do === "pace" ? pacing(a, actor, duration) : [a])).sort((a, b) => a.atSec - b.atSec);
  const out: CompiledActing = { gestures: [], postures: [{ at: -1, pose: actor.pose, takes: 0 }], moves: [], turns: [], holds: [], moods: [{ at: -1, mood: startingMood(actor) }] };
  actions.forEach((a) => {
    const spec = GESTURES[a.do];
    if (spec) {
      // Cử chỉ sau thay cử chỉ trước. Động tác đi và quay người thì không làm rơi cử chỉ đang giữ
      const next = actions.find((b) => b.atSec > a.atSec && (GESTURES[b.do] || POSTURES[b.do] || b.do === "idle"));
      const lasts = a.lastsSec ?? spec.lasts ?? Infinity;
      const g: ActiveGesture = { id: a.do, start: a.atSec, end: Math.min(a.atSec + lasts, next?.atSec ?? Infinity), mood: a.mood ? undefined : spec.mood, action: a };
      const working = [...out.gestures].reverse().find((o) => !HEAD_ONLY.includes(o.id));
      if (HEAD_ONLY.includes(a.do) && working && working.end >= a.atSec - 0.05 && !out.postures.some((q) => q.at > working.start)) {
        if (a.do === "freeze") working.held ??= a.atSec;
        working.end = g.end;
      }
      out.gestures.push(g);
    }
    const posture = POSTURES[a.do];
    if (posture) out.postures.push({ at: a.atSec, pose: posture.pose, takes: posture.takes });
    if (MOVES[a.do]) {
      // Đang ngồi, quỳ mà được bảo đi thì tự đứng dậy trước
      const now = out.postures[out.postures.length - 1];
      if (mustRise(now.pose)) {
        out.postures.push({ at: Math.max(now.at + 0.05, a.atSec - 0.6), pose: "pose_standing", takes: 0.6 });
      }
      out.moves.push(a);
    }
    if (a.mood) out.moods.push({ at: a.atSec, mood: a.mood });
    if (a.facing) out.turns.push({ at: a.atSec, facing: a.facing });
    else if (a.do === "turn") out.turns.push({ at: a.atSec, facing: "flip" });
    // Nhặt lên, đặt xuống: đồ đổi đúng lúc tay chạm đất
    if (a.hold && !actor.hands) out.holds.push({ at: a.atSec + (a.do === "pick_up" || a.do === "put_down" ? (a.lastsSec ?? 1.6) * 0.5 : a.touch ? 0.5 : 0.2), item: a.hold });
  });
  if (actor.hands) out.holds = actor.hands;
  byDuration.set(duration, out);
  return out;
}

/** Trên tay có đạo cụ nào của cảnh lúc này */
export const carryingAt = (actor: ActorConfig, t: number, duration: number) => (actor.hands ? compileActing(actor, duration).holds.reduce<HandState | undefined>((last, h) => (h.at <= t ? h : last), undefined)?.carry : undefined);

/** Tay vươn tới món đồ, nắm chặt ở giữa động tác rồi mang nó theo khi thu về */
const reachAndBack = (u: number, lasts: number) => smoothstep((u - lasts * 0.08) / (lasts * 0.36)) * (1 - smoothstep((u - lasts * 0.55) / (lasts * 0.4)));

/** Vào nhanh, hơi quá tay một chút rồi về đúng chỗ: thứ làm động tác có sức nặng */
const settle = (k: number, snap: boolean) => {
  if (k <= 0) return 0;
  // Lấy đà: nhích ngược một chút trước khi vào động tác từ tốn
  if (!snap && k < 0.24) return -0.07 * Math.sin((k / 0.24) * Math.PI);
  if (!snap) k = (k - 0.24) / 0.76;
  if (k >= 1) return 1;
  if (!snap) return smoothstep(k);
  const c = 1.25;
  return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
};

const smoothNoise = (t: number, seed: number) =>
  Math.sin(t * 0.83 + seed) * 0.5 + Math.sin(t * 1.37 + seed * 2.3) * 0.3 + Math.sin(t * 2.21 + seed * 0.7) * 0.2;

export interface HandContact {
  hand: "F" | "B";
  touch: NonNullable<ActorAction["touch"]>;
  action: ActorAction;
  /** 0 đến 1: đã chạm tới đâu */
  w: number;
  /** Mặt bàn: cách vai về trước và nhấc khỏi mặt bàn. Mặt đứng: độ lệch của nhịp gõ, và độ cao tay muốn chạm so với vai */
  dx: number;
  dy: number;
  level: number;
}

export interface ActedPose {
  targets: PoseTargets;
  /** 1 = nhìn trước, -1 = ngoái sau, ở giữa là đang quay */
  head: number;
  speaking: boolean;
  /** 0 đến 1: ngọn lửa bật lửa trên tay */
  flame: number;
  /** 0 khi khựng, 1 khi thở bình thường */
  life: number;
  mood: MoodSpec;
  blink: number;
  gaze: { x: number; y: number };
  /** Tay phải đặt lên đâu. actorPose.ts chỉnh thân và tay cho tới đúng chỗ */
  contacts: HandContact[];
}

export interface ActingContext {
  time: number;
  duration: number;
  /** Đang đi thì chân và hông để cho bước đi lo */
  moving: boolean;
  pose: CharacterPoseId;
  gait?: ActorActionId;
  distance?: number;
  /** Đổi đích của `on` sang toạ độ khung xương: x dương là phía trước mặt, y âm là lên cao */
  locate?: (action: ActorAction) => { x: number; y: number } | undefined;
}

/** Việc kéo dài, mở cảnh là thấy đang làm. Giật mình, đập bàn, với tay thì vẫn phải thấy lúc bắt đầu */
const UNDERWAY: ActorActionId[] = ["write", "type", "drag", "search", "read", "lean_in", "think", "phone", "cross_arms", "hands_on_hips", "hold_head", "cover_face", "pray", "listen", "look_down"];

/** Đắp hơi thở, cảm xúc và cử chỉ lên tư thế nền. */
export function applyActing(base: PoseTargets, actor: ActorConfig, ctx: ActingContext): ActedPose {
  const { time, duration, moving, pose, locate } = ctx;
  const { gestures, moods } = compileActing(actor, duration);
  const weightAt = (g: ActiveGesture, t: number) => {
    const attack = GESTURES[g.id]?.attack ?? 0.45;
    // Động tác đặt ở giây 0 nghĩa là việc đã đang diễn ra khi cảnh mở, nên không vung tay vào từ đầu
    if (g.start <= 0.05 && UNDERWAY.includes(g.id)) return 1 - smoothstep((t - g.end) / RELEASE);
    return settle((t - g.start) / attack, attack < 0.42) * (1 - smoothstep((t - g.end) / RELEASE));
  };
  const weights = gestures
    .filter((g) => time > g.start - HEAD_LEADS && time < g.end + RELEASE + HAND_LAGS)
    .map((g) => ({ g, w: weightAt(g, time), wHead: weightAt(g, time + HEAD_LEADS), wHand: weightAt(g, time - HAND_LAGS) }));

  const frozen = weights.find(({ g }) => g.id === "freeze");
  const life = 1 - Math.max(0, Math.min(1, frozen?.w ?? 0));
  const seed = actor.id.length * 1.7 + (actor.id.charCodeAt(actor.id.length - 1) % 7);

  // Cảm xúc: cái đã ghi trong JSON làm nền, cử chỉ đang làm nhuộm thêm lên trên
  let m = 0;
  while (m + 1 < moods.length && moods[m + 1].at <= time) m++;
  let mood = MOODS[moods[m].mood];
  if (m > 0) mood = mixMood(MOODS[moods[m - 1].mood], mood, smoothstep((time - moods[m].at) / 0.35));
  for (const { g, wHead } of weights) if (g.mood) mood = mixMood(mood, MOODS[g.mood], Math.max(0, Math.min(1, wHead)));

  let p: PoseTargets = moving ? applyGait(base, ctx.gait, ctx.distance ?? 0, time) : base;
  const alive = !isUncanny(actor);
  if (alive && (LIVELY.includes(pose) || moving)) {
    const breath = Math.sin(time * 1.9 * mood.rate + seed) * mood.depth * life;
    const shake = mood.tremble ? Math.sin(time * 43) * mood.tremble * 1.7 * life : 0;
    const carry = moving ? 0.6 : 1;
    p = { ...p, lean: p.lean + mood.lean * carry + breath * (moving ? 0 : 0.9), nod: p.nod + mood.nod * carry, shrug: (p.shrug ?? 0) + mood.shrug + breath * 2.6, hipX: p.hipX + shake };
    if (!moving) {
      const drift = smoothNoise(time, seed) * life;
      // Dồn trọng tâm từ chân này sang chân kia, đầu và tay đi theo trễ một nhịp
      const legs = seatedPose(pose) ? 0.35 : 1;
      p = {
        ...p,
        hipX: p.hipX + drift * 9 * legs,
        hipH: p.hipH + breath * 1.4 * legs - Math.abs(drift) * 2 * legs,
        lean: p.lean + smoothNoise(time - 0.25, seed) * 1.8 * life,
        nod: p.nod - breath * 1.1 + smoothNoise(time * 0.9 - 0.4, seed + 3) * 5 * life,
        handF: [p.handF[0] + smoothNoise(time - 0.3, seed + 1) * 6 * life + shake, p.handF[1] - breath * 2.4],
        handB: [p.handB[0] + smoothNoise(time - 0.35, seed + 5) * 6 * life - shake, p.handB[1] - breath * 2.4],
      };
    }
  }

  let head = 1;
  let gaze = { x: smoothNoise(time * 0.55, seed + 9) > 0.35 ? -0.7 : 0.35, y: 0 };
  const contacts: HandContact[] = [];
  for (const { g, w, wHead, wHand } of weights) {
    const spec = GESTURES[g.id]!;
    const lasts = Math.min(g.end - g.start, 60);
    const aim = g.action.touch;
    const lifting = aim?.grip && (g.action.lift || g.action.place);
    const u0 = Math.max(0, Math.min(time, g.held ?? Infinity) - g.start);
    const o: Overlay = spec.draw(base, u0, lasts);
    if (spec.onHead) {
      const [dx, dy] = headShiftOf(actor.base);
      if (o.handF) o.handF = [o.handF[0] + dx, o.handF[1] + dy];
      if (o.handB && o.handB[1] < 0) o.handB = [o.handB[0] + dx, o.handB[1] + dy];
    }
    if (lifting) {
      const k = reachAndBack(u0, g.id === "pick_up" || g.id === "put_down" ? lasts : 1);
      const mixed = (from: Vec, to: Vec): Vec => [lerp(from[0], to[0], k), lerp(from[1], to[1], k)];
      // Xong việc thì tay về đúng dáng đang cầm đồ, hoặc buông xuôi nếu vừa đặt xuống
      if (aim.low) Object.assign(o, { handF: mixed(p.handF, o.handF ?? p.handF), handB: mixed(p.handB, o.handB ?? p.handB) });
      // Nhấc từ mặt bàn thì không ngồi thụp xuống như nhặt dưới đất
      else for (const key of Object.keys(o) as (keyof Overlay)[]) delete o[key];
      if (!aim.low) Object.assign(o, { lean: lerp(p.lean, seated(base) ? 14 : 8, k), nod: lerp(p.nod, 12, k), handF: mixed(p.handF, [120, 84]), ...(aim.grip === "two" ? { handB: mixed(p.handB, [108, 90]) } : {}) });
      o.grip = k;
    }
    const n = (a: number, b: number | undefined, k: number) => (b === undefined ? a : lerp(a, b, k));
    const v = <T extends number[]>(a: T, b: T | undefined, k: number): T => (b ? (a.map((x, i) => lerp(x, b[i], k)) as T) : a);
    // Đang ngồi thì cử chỉ của người đứng chỉ lấy phần thân trên
    if (seated(base) && (o.hipH ?? 0) > 200) o.hipX = o.hipH = undefined;
    const legs = moving ? {} : { hipX: n(p.hipX, o.hipX, w), hipH: n(p.hipH, o.hipH, w), footF: seated(base) ? p.footF : v(p.footF, o.footF, w), footB: seated(base) ? p.footB : v(p.footB, o.footB, w) };
    p = {
      ...p, ...legs,
      lean: n(p.lean, moving && o.lean !== undefined ? base.lean + (o.lean - base.lean) * 0.5 : o.lean, w),
      nod: n(p.nod, o.nod, wHead), shrug: n(p.shrug ?? 0, o.shrug, w),
      elbowF: n(p.elbowF ?? 0, o.elbowF ?? (o.handF ? 0 : undefined), wHand), elbowB: n(p.elbowB ?? 0, o.elbowB ?? (o.handB ? 0 : undefined), wHand),
      handF: v(p.handF, o.handF, wHand), handB: v(p.handB, o.handB, wHand),
    };
    head = n(head, o.head ?? 1, wHead);
    const touch = g.action.touch;
    if (touch && !moving) {
      const grip = Math.max(0, Math.min(1, wHand)) * (o.grip ?? 1);
      if (touch.kind === "surface" && (o.restF || o.restB)) {
        if (o.restF) contacts.push({ hand: "F", touch, action: g.action, w: grip, dx: o.restF[0], dy: o.restF[1], level: 0 });
        if (o.restB) contacts.push({ hand: "B", touch, action: g.action, w: grip, dx: o.restB[0], dy: o.restB[1], level: 0 });
      } else if (o.handF) {
        const c = spec.contact ?? o.handF;
        if (lifting) {
          const lead = actor.heldHand === "left" && touch.grip === "one" ? "B" : "F";
          contacts.push({ hand: lead, touch, action: g.action, w: grip, dx: 0, dy: 0, level: 0 });
          if (touch.grip === "two") contacts.push({ hand: "B", touch, action: g.action, w: grip, dx: -26, dy: 6, level: 0 });
        } else contacts.push({ hand: "F", touch, action: g.action, w: grip, dx: o.handF[0] - c[0], dy: o.handF[1] - c[1], level: c[1] });
      }
    }
    const at = g.action.onPoint || g.action.onActor ? locate?.(g.action) : undefined;
    if (at) {
      const k = Math.max(0, Math.min(1, wHead));
      // Đầu quay về phía đích. Ở sau lưng thì ngoái lại
      const behind = at.x < -30;
      const pitch = (Math.atan2(at.y + 470, Math.abs(at.x) + 60) * 180) / Math.PI;
      head = lerp(head, behind ? -1 : 1, k);
      p = { ...p, nod: lerp(p.nod, Math.max(-30, Math.min(34, pitch * 0.7 - p.lean * 0.4)), k * 0.8) };
      gaze = { x: lerp(gaze.x, 1, k), y: lerp(gaze.y, Math.max(-1, Math.min(1, pitch / 35)), k) };
    }
  }

  const lighter = weights.find(({ g }) => g.id === "light_lighter");
  const u = lighter ? time - lighter.g.start : 0;
  const turning = Math.abs(head) < 0.9 ? 1 : 0;
  return {
    targets: p,
    head: Math.max(-1, Math.min(1, head)),
    speaking: weights.some(({ g, w }) => (g.id === "talk" || g.id === "talk_low") && w > 0.5),
    // Xẹt một cái chưa cháy, lần thứ hai mới cháy
    flame: lighter ? lighter.w * (pulse(u, 0.5, 0.05) * 0.8 + smoothstep((u - 0.75) / 0.08)) : 0,
    life, mood, gaze, contacts,
    // Người đã nằm im thì mắt nhắm
    blink: actor.idle === "still" && /lying|slumped/.test(pose) ? 1 : Math.max(turning, blinkAt(time, seed, mood) * life),
  };
}
