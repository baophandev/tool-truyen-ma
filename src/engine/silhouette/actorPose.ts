import type { ActorAction, ActorConfig, CharacterPoseId } from "../types";
import { evaluateActorAtTime, type EvaluatedActorState } from "../motionUtils";
import { holdingHand, type HoldingHand } from "../holdPeople";
import { applyActing, carryingAt, type ActedPose, type HandContact } from "../acting";
import { smoothstep, type Pt } from "./geometry";
import { applyEmotion, blendPose, BODY_PROFILES, getPoseTargets, lieOnDesk, RIG_SCALE, sitOnSeat, solveSkeleton, type BodyProfile, type PoseContext, type PoseTargets, type SolvedSkeleton } from "./skeleton";

/**
 * Dáng cuối cùng của nhân vật ở một thời điểm.
 * Hình vẽ và máy quay cùng dùng một chỗ tính này, nên máy cận tay luôn trúng bàn tay đang làm việc.
 */
export type ActorPoseState = Pick<EvaluatedActorState, "pose" | "facing"> & Partial<Omit<EvaluatedActorState, "pose" | "facing">>;

export interface PosedActor {
  body: BodyProfile;
  /** Từ đơn vị khung xương ra px sân khấu */
  size: number;
  targets: PoseTargets;
  sk: SolvedSkeleton;
  skull: Skull;
  acted?: ActedPose;
  breath: number;
  heldFront: boolean;
  /** 0 đến 1: bàn tay úp phẳng trên mặt bàn */
  palm: { F: number; B: number };
  held?: ActorConfig["heldItem"];
  talking: boolean;
}

/** Đầu đặt trên khớp cổ: `at` là tâm đầu, `joint` là chỗ cổ cắm vào hộp sọ */
export interface Skull {
  at: Pt;
  joint: Pt;
  deg: number;
  /** 1 nhìn trước, -1 ngoái sau, ở giữa thì hẹp lại */
  flip: number;
  /** Tâm đầu và hướng mặt cho máy quay ngắm: đổi dần đều khi đầu quay, để khung hình không giật */
  aim: Pt;
  look: number;
}

/** Khớp cổ trong toạ độ của đầu */
const NECK_JOINT = { x: -15, y: 18 };

/**
 * Đầu quay, cúi, ngửa quanh khớp cổ chứ không quanh tâm đầu.
 * Khớp cổ đứng yên một chỗ nên ngoái ra sau hay cúi gập thì gáy vẫn liền với cổ.
 */
export function placeSkull(sk: Pick<SolvedSkeleton, "head" | "headDeg">, scale: number, nod: number, turned = 1): Skull {
  const spin = (x: number, y: number, a: number): Pt => { const r = (a * Math.PI) / 180; return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) }; };
  // Khớp cổ nằm theo hướng sống lưng: người đứng thì ở dưới gáy, người nằm thì ở ngang đầu
  const spine = sk.headDeg - nod;
  const base = spin(NECK_JOINT.x * scale, NECK_JOINT.y * scale, spine);
  // Người nằm ngửa thì không lật mặt úp xuống sàn; chuyển dần theo độ ngả để đang ngã không bị giật
  const w = Math.max(0, Math.min(1, (Math.abs(spine) - 45) / 25));
  const asked = Math.max(-1, Math.min(1, turned));
  const t = spine < 0 ? asked + (1 - asked) * w : asked;
  const flip = (t < 0 ? -1 : 1) * Math.max(0.55, Math.abs(t));
  const joint = { x: sk.head.x + base.x, y: sk.head.y + base.y };
  // Ngoái ra sau mà cúi thì mặt vẫn phải cúi xuống, nên góc xoay đổi dấu theo hướng mặt
  const upright = (t >= 0 ? sk.headDeg : Math.max(-28, Math.min(28, sk.headDeg))) * t;
  const deg = upright + (spine + nod * t - upright) * w;
  const side = spin(NECK_JOINT.x * scale * t, NECK_JOINT.y * scale, deg);
  const back = spin(NECK_JOINT.x * scale * flip, NECK_JOINT.y * scale, deg);
  return { at: { x: joint.x - back.x, y: joint.y - back.y }, joint, deg, flip, aim: { x: joint.x - side.x, y: joint.y - side.y }, look: t };
}

/** Người kia nhỏ thì nhấc bằng một tay, xấp xỉ mình thì phải hai tay */
function holdContacts({ at, w, both, low }: HoldingHand): HandContact[] {
  const touch: HandContact["touch"] = { kind: "point", x0: at.x - 3, x1: at.x + 3, y: 0, y0: at.y, y1: at.y, ...(low ? { low } : {}) };
  const one: HandContact = { hand: "F", touch, action: { do: "lift_person", atSec: 0 }, w, dx: 0, dy: 0, level: 0 };
  return both ? [one, { ...one, hand: "B", dx: -14, dy: 26 }] : [one];
}

export function poseActor(actor: ActorConfig, state: ActorPoseState, time: number, duration?: number, speaking?: boolean): PosedActor {
  const body = BODY_PROFILES[actor.base] ?? BODY_PROFILES.male_adult;
  const size = RIG_SCALE * body.stature * (actor.scale ?? 1);
  const side = state.facing === "left" ? -1 : 1;
  const inRig = (px: number | undefined) => (px === undefined ? undefined : px / size);
  // Có `mood` thì cảm xúc do mood lo, không cộng thêm dáng suy từ khuôn mặt
  const directed = duration !== undefined;
  const poseOf = (id: CharacterPoseId, ctx: PoseContext) => {
    const raw = lieOnDesk(sitOnSeat(getPoseTargets(id, ctx), actor, id, ctx.time), actor, id);
    const p = directed ? raw : applyEmotion(raw, actor.face, id, time);
    return actor.base === "jiangshi_corpse" && (id === "pose_standing" || id === "pose_walking")
      ? { ...p, lean: 0, nod: 0, handF: [178, 0] as [number, number], handB: [172, 8] as [number, number] }
      : p;
  };
  const inLine = actor.speaks?.some((l) => time >= l.atSec && time < l.atSec + l.lastsSec);
  const talkingJaw = Boolean(speaking) || (inLine ?? actor.facialAction === "talking_jaw");
  const breath = Math.sin(time * 1.7 + actor.id.length);
  const heldItem = state.heldItem ?? actor.heldItem;
  const held = heldItem && heldItem !== "none" ? heldItem : undefined;
  const carry = directed ? carryingAt(actor, time, duration) : undefined;
  const heldFront = actor.heldHand !== "left";
  /** Tay đang cầm đồ thì đưa lên trước ngực thay vì buông xuôi */
  const withItem = (p: PoseTargets, id: CharacterPoseId): PoseTargets => {
    if (carry?.grip === "two" && ["pose_standing", "pose_walking", "pose_running", "pose_holding"].includes(id)) return { ...p, lean: p.lean - 3, handF: [98, 98 + breath * 2], handB: [84, 104 + breath * 2] };
    if ((!held && !carry) || (talkingJaw && !carry) || !["pose_standing", "pose_walking", "pose_running"].includes(id)) return p;
    const lift: [number, number] = [86, 100 + breath * 2];
    return heldFront ? { ...p, handF: lift } : { ...p, handB: [lift[0] + 10, lift[1] - 6] };
  };
  let targets = withItem(poseOf(state.pose, { time, distance: inRig(state.travelled), speed: inRig(state.averageSpeed) }), state.pose);
  // Đổi dáng (đứng dậy, bước đi, dừng lại) luôn trộn từ dáng cũ, không nhảy hình
  if (state.previousPose && (state.poseBlend ?? 1) < 1) {
    const from = withItem(poseOf(state.previousPose, { time, distance: inRig(state.previousTravelled), speed: inRig(state.previousSpeed) }), state.previousPose);
    targets = blendPose(from, targets, smoothstep(state.poseBlend!));
  }
  const ground = state.groundCoords;
  const locate = (a: ActorAction): Pt | undefined => {
    if (!ground) return undefined;
    let to = a.onPoint;
    if (a.onActor) {
      const other = evaluateActorAtTime(a.onActor, time, duration);
      const b = BODY_PROFILES[a.onActor.base] ?? BODY_PROFILES.male_adult;
      const low = other.pose.startsWith("pose_sitting") || other.pose === "pose_slumped_desk" || other.pose === "pose_kneeling" ? 0.68 : 1;
      // Nhắm vào vai: mắt nhìn hơi thấp hơn mặt, tay chạm đúng vai
      to = { x: other.groundCoords.x, y: other.groundCoords.y - 445 * low * RIG_SCALE * b.stature * (a.onActor.scale ?? 1) };
    }
    return to && { x: ((to.x - ground.x) * side) / size, y: (to.y - ground.y) / size };
  };
  const acted = directed
    ? applyActing(targets, actor, { time, duration, moving: Boolean(state.isMoving) || state.pose === "pose_held", pose: state.pose, gait: state.gait, distance: inRig(state.travelled), locate })
    : undefined;
  if (acted) targets = acted.targets;
  // Dừng bước: thân còn trôi tới một chút rồi mới đứng vững
  const stop = state.sinceArrival !== undefined && state.sinceArrival < 1 ? Math.exp(-state.sinceArrival * 5) * Math.sin(state.sinceArrival * 9) * 6 : 0;
  targets = {
    ...targets,
    lean: targets.lean + stop,
    nod: targets.nod + (talkingJaw ? Math.sin(time * 5.1) * 2.6 + Math.sin(time * 2.2) * 1.8 : acted ? 0 : breath * 0.7),
    handF: talkingJaw && !carry && state.pose === "pose_standing" && !acted?.contacts.length ? [targets.handF[0] + 46 + Math.sin(time * 2.6) * 10, targets.handF[1] - 66 + Math.sin(time * 3.4) * 9] : targets.handF,
  };
  let sk = solveSkeleton(targets, body);
  let palm = { F: 0, B: 0 };
  // Đang nhấc người khác: bàn tay đi theo người đó, việc khác của tay này để sau
  const grip = directed && ground && actor.holding ? holdingHand(actor, time, duration) : undefined;
  const contacts = acted && grip ? [...holdContacts(grip), ...acted.contacts.filter((c) => c.hand === "B" && !grip.both)] : acted?.contacts;
  if (contacts?.length && ground) ({ targets, sk, palm } = reachFor(contacts));

  /**
   * Đưa tay tới đúng mặt vật. Vai không với tới thì cúi thêm thân và chùng gối, đúng như người thật với xuống bàn thấp.
   */
  function reachFor(contacts: HandContact[]) {
    const toRig = (x: number, y: number): Pt => ({ x: ((x - ground!.x) * side) / size, y: (y - ground!.y) / size });
    const arm = 180 * body.armLength;
    const seated = targets.hipH < 200;
    const start = targets;
    /** Cổ tay phải ở đâu, khi vai đang ở `s` */
    const wristFor = (c: HandContact, s: Pt): Pt => {
      const t = c.touch;
      if (t.kind === "person") {
        const other = c.action.onActor!;
        const os = evaluateActorAtTime(other, time, duration);
        const o = poseActor({ ...other, actions: other.actions?.map((a) => ({ ...a, touch: undefined })) }, os, time, duration);
        const oSide = os.facing === "left" ? -1 : 1;
        const world = (q: Pt): Pt => toRig(os.groundCoords.x + q.x * oSide * o.size, os.groundCoords.y + q.y * o.size);
        const shoulder = world(o.sk.shoulder);
        if (c.action.do === "give") {
          const mid = { x: (s.x + shoulder.x) / 2, y: (s.y + shoulder.y) / 2 + 62 };
          return { x: mid.x - 20, y: mid.y };
        }
        const spot = c.action.do === "punch" ? world(o.sk.head) : { x: shoulder.x, y: shoulder.y - 8 };
        return { x: spot.x - 34 + c.dx, y: spot.y + c.dy };
      }
      const a = toRig(t.x0, t.y);
      const b = toRig(t.x1, t.y);
      const [lo, hi] = a.x < b.x ? [a.x, b.x] : [b.x, a.x];
      if (t.kind === "surface") return { x: Math.max(lo - 8, Math.min(hi - 14, s.x + c.dx * body.armLength)), y: a.y - 11 - c.dy };
      const y = Math.max(toRig(0, t.y0 ?? 0).y, Math.min(toRig(0, t.y1 ?? 0).y, s.y + c.level));
      // Đầu ngón chạm vào mép gần, hoặc vào giữa món nếu món đủ rộng
      const tip = Math.max(lo, Math.min(hi, s.x + 150 * body.armLength));
      return { x: tip - 26 + c.dx, y: y + c.dy };
    };
    const lead = contacts.reduce((m, c) => (c.w >= m.w ? c : m));
    const low = Boolean(lead.touch.low);
    const bend = (k: number): PoseTargets => (low ? {
      ...start,
      lean: start.lean + (Math.max(start.lean, 88) - start.lean) * k,
      hipH: start.hipH + (Math.min(start.hipH, 104) - start.hipH) * k,
      nod: start.nod - 20 * k,
    } : {
      ...start,
      lean: start.lean + (Math.max(start.lean, seated ? 50 : 66) - start.lean) * k,
      hipH: seated ? start.hipH : start.hipH - 62 * k,
      hipX: seated ? start.hipX + 14 * k : start.hipX - 34 * k,
      nod: start.nod - 26 * k,
      footB: seated ? start.footB : [start.footB[0] - 22 * k, start.footB[1], start.footB[2]],
    });
    const short = (p: PoseTargets) => {
      const s = solveSkeleton(p, body).shoulder;
      const h = wristFor(lead, s);
      return Math.hypot(h.x - s.x, h.y - s.y) > arm * 0.965;
    };
    let k = 0;
    if (short(start)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 9; i++) {
        const m = (lo + hi) / 2;
        if (short(bend(m))) lo = m; else hi = m;
      }
      k = hi;
    }
    // Tổng mức chạm quyết định thân cúi tới đâu, để động tác nối nhau không bật lên rồi lại cúi xuống
    const total = Math.min(1, contacts.filter((c) => c.hand === lead.hand).reduce((n, c) => n + c.w, 0));
    let p = bend(k * smoothstep(total));
    const s = solveSkeleton(p, body).shoulder;
    const flat = { F: 0, B: 0 };
    for (const hand of ["F", "B"] as const) {
      const own = contacts.filter((c) => c.hand === hand);
      const sum = own.reduce((n, c) => n + c.w, 0);
      if (sum < 0.001) continue;
      const w = smoothstep(Math.min(1, sum));
      const at = own.reduce((q, c) => { const h = wristFor(c, s); return { x: q.x + (h.x * c.w) / sum, y: q.y + (h.y * c.w) / sum }; }, { x: 0, y: 0 });
      const free = hand === "F" ? p.handF : p.handB;
      const goal: [number, number] = [(at.x - s.x) / body.armLength, (at.y - s.y) / body.armLength];
      const next: [number, number] = [free[0] + (goal[0] - free[0]) * w, free[1] + (goal[1] - free[1]) * w];
      p = hand === "F" ? { ...p, handF: next } : { ...p, handB: next };
      if (own.some((c) => c.touch.kind === "surface")) flat[hand] = w;
    }
    return { targets: p, sk: solveSkeleton(p, body), palm: flat };
  }
  return { skull: placeSkull(sk, body.headScale, targets.nod, acted?.head), palm, body, size, targets, sk, acted, breath, heldFront, held, talking: talkingJaw || Boolean(acted?.speaking) };
}

export type BodyPart = "bust" | "face" | "eyes" | "hands" | "feet";

/** Vị trí một phần cơ thể trên sân khấu, để máy quay ngắm vào */
export function bodyPartAt(actor: ActorConfig, part: BodyPart, time: number, duration: number): Pt {
  const state = evaluateActorAtTime(actor, time, duration);
  const { sk, skull, size, body } = poseActor(actor, state, time, duration);
  const { aim, look } = skull;
  const side = (state.flip ?? (state.facing === "left" ? -1 : 1)) * size;
  const mid = (a: Pt, b: Pt, k = 0.5): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const p =
    part === "bust" ? mid(aim, sk.chest, 0.42)
    : part === "face" ? { x: aim.x + 6 * look, y: aim.y + 6 }
    : part === "eyes" ? { x: aim.x + 12 * look, y: aim.y - 4 * body.headScale }
    : part === "hands" ? mid(sk.handF, sk.elbowF, 0.18)
    : { x: (sk.ankleF.x + sk.ankleB.x) / 2, y: -46 };
  return { x: state.groundCoords.x + p.x * side, y: state.groundCoords.y + p.y * size };
}
