import { applyHolds } from "./holdPeople";
import type {
  ActorAction,
  ActorActionId,
  ActorConfig,
  CharacterPoseId,
  EasingType,
  FacingDirection,
  HeldItemId,
} from "./types";
import { getSlotCoordinates } from "./layoutRouter";
import { compileActing, MOVES, mustRise } from "./acting";
import { seatLift } from "./silhouette/skeleton";

export interface Point2D {
  x: number;
  y: number;
}

export interface EvaluatedActorState {
  coords: Point2D;
  pointA: Point2D;
  pointB: Point2D;
  hasMotion: boolean;
  facing: FacingDirection;
  pose: CharacterPoseId;
  isMoving: boolean;
  progress: number;
  /** Toạ độ chưa cộng nhịp nhún: bàn chân bám đúng mặt đất */
  groundCoords: Point2D;
  /** Quãng đường đã đi (px) và tốc độ trung bình (px/s) của cả đoạn: dùng để khớp bước chân, không trượt */
  travelled?: number;
  averageSpeed?: number;
  /** Số giây kể từ lúc bắt đầu đi / từ lúc tới nơi: dùng để trộn tư thế */
  sinceStart?: number;
  sinceArrival?: number;
  /** Dáng ngay trước dáng này, và đã chuyển sang dáng này được bao nhiêu (0 đến 1) */
  previousPose?: CharacterPoseId;
  poseBlend?: number;
  /** Quãng đường của chặng vừa đi xong: giữ đúng nhịp chân lúc dừng lại */
  previousTravelled?: number;
  previousSpeed?: number;
  /** 1 = hướng phải, -1 = hướng trái, ở giữa là đang xoay người */
  flip?: number;
  gait?: ActorActionId;
  /** Món trên tay lúc này, nếu động tác đã đổi nó */
  heldItem?: HeldItemId;
}

/**
 * Applies normalized progress easing in [0, 1].
 */
export function applyEasing(t: number, easing: EasingType = "ease_in_out"): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (easing) {
    case "linear":
      return clamped;
    case "ease_in":
      return clamped * clamped;
    case "ease_out":
      return 1 - (1 - clamped) * (1 - clamped);
    case "ease_in_out":
    default:
      return clamped < 0.5
        ? 2 * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
  }
}

export interface Leg {
  from: Point2D;
  to: Point2D;
  start: number;
  end: number;
  pose: CharacterPoseId;
  ease: (k: number) => number;
  autoFace: boolean;
  gait?: ActorActionId;
  /** Tư thế sau khi tới nơi */
  rest: CharacterPoseId;
  /** Động tác sinh ra chặng này. Thiếu là chặng của `motion` */
  action?: ActorAction;
}

interface Timeline {
  legs: Leg[];
  poses: { at: number; pose: CharacterPoseId; takes: number; leg?: Leg }[];
  turns: { at: number; facing: FacingDirection }[];
  holds: { at: number; item: HeldItemId }[];
}

/** Bước đi thật: lấy đà ngắn, đi đều, rồi hãm lại */
const stride = (k: number) => {
  const a = 0.14;
  const v = 1 / (1 - a);
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  if (k < a) return (v * k * k) / (2 * a);
  if (k > 1 - a) return 1 - (v * (1 - k) ** 2) / (2 * a);
  return v * (k - a / 2);
};

const TURN_SEC = 0.24;
const timelines = new WeakMap<ActorConfig, Map<number, Timeline>>();

function timelineOf(actor: ActorConfig, duration: number): Timeline {
  let byDuration = timelines.get(actor);
  if (!byDuration) timelines.set(actor, (byDuration = new Map()));
  const hit = byDuration.get(duration);
  if (hit) return hit;

  const acting = compileActing(actor, duration);
  // Dáng nền đổi theo lệnh, và đổi khi tới nơi nếu chặng đó có ghi tư thế
  const postures = [...acting.postures];
  const standing = (t: number) => postures.reduce((last, p) => (p.at <= t && p.at >= last.at ? p : last));
  const arrive = (at: number, pose: CharacterPoseId | undefined): CharacterPoseId => {
    if (pose) postures.push({ at, pose, takes: mustRise(pose) ? 0.7 : 0.4 });
    return standing(at).pose;
  };
  const legs: Leg[] = [];
  let here = getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
  const { motion } = actor;
  if (motion) {
    const start = Math.max(0, Math.min(duration, motion.startTimeSec ?? 0));
    const end = Math.max(start, Math.min(duration, motion.endTimeSec ?? duration));
    const to = getSlotCoordinates(motion.targetSlot, motion.targetOffsetX, motion.targetOffsetY);
    legs.push({ from: here, to, start, end, pose: motion.movingPose ?? actor.pose, ease: (k) => applyEasing(k, motion.easing ?? "ease_in_out"), autoFace: motion.autoFaceTarget !== false, gait: motion.gait, rest: arrive(end, motion.endPose) });
    here = to;
  }
  for (const a of acting.moves) {
    const move = MOVES[a.do]!;
    const to = a.toSlot ? getSlotCoordinates(a.toSlot, a.toOffsetX, actor.offsetY) : here;
    const distance = Math.hypot(to.x - here.x, to.y - here.y);
    const free = legs[legs.length - 1]?.end ?? 0;
    const start = Math.max(a.atSec, free);
    if (distance < 2) {
      arrive(start, a.toPose);
      continue;
    }
    // Chỗ dừng trước ngồi hoặc nằm thì đứng dậy rồi mới đi tiếp
    if (mustRise(standing(start).pose)) postures.push({ at: Math.max(free + 0.05, start - 0.6), pose: "pose_standing", takes: 0.6 });
    // Đi không kịp thì đi tiếp tới lúc cắt cảnh, không tua nhanh bước chân
    const takes = Math.max(distance / move.max, a.lastsSec ?? distance / move.speed);
    legs.push({ from: here, to, start, end: start + takes, pose: a.movingPose ?? move.pose, ease: stride, autoFace: !move.keepFacing, gait: a.movingPose ? undefined : a.do, action: a, rest: arrive(start + takes, a.toPose) });
    here = to;
  }

  // Đang đi thì dáng đi được ưu tiên hơn dáng nền
  const poses: Timeline["poses"] = postures.filter((p) => !legs.some((l) => p.at > l.start && p.at < l.end)).map((p) => ({ ...p }));
  for (const leg of legs) {
    if (leg.end <= leg.start) continue;
    poses.push({ at: leg.start, pose: leg.pose, takes: 0.25, leg });
    const rest = standing(leg.end);
    poses.push({ at: leg.end, pose: rest.pose, takes: rest.at === leg.end ? rest.takes : 0.35 });
  }
  // Hai chặng nối liền nhau thì không đứng lại ở giữa
  const ordered = poses.sort((a, b) => a.at - b.at || (a.leg ? 1 : 0) - (b.leg ? 1 : 0)).filter((p, i, all) => !(all[i + 1] && all[i + 1].at === p.at));

  // Hướng mặt: mỗi lần đổi hướng là một lần xoay người
  const changes: { at: number; facing: FacingDirection | "flip" }[] = [
    ...acting.turns,
    ...legs.filter((l) => l.autoFace && Math.abs(l.to.x - l.from.x) > 4).map((l) => ({ at: l.start, facing: (l.to.x > l.from.x ? "right" : "left") as FacingDirection })),
  ].sort((a, b) => a.at - b.at);
  const turns: Timeline["turns"] = [{ at: -1, facing: actor.facing }];
  for (const c of changes) {
    const now = turns[turns.length - 1].facing;
    const next = c.facing === "flip" ? (now === "left" ? "right" : "left") : c.facing;
    if (next !== now) turns.push({ at: c.at, facing: next });
  }

  const out: Timeline = { legs, poses: ordered, turns, holds: acting.holds };
  byDuration.set(duration, out);
  return out;
}

/** Các chặng đi của một người, theo thứ tự giờ */
export const legsOf = (actor: ActorConfig, duration: number): readonly Leg[] => timelineOf(actor, Math.max(0.5, duration)).legs;

/**
 * Deterministically evaluates an actor's position, facing direction, and active pose
 * at a given playback timestamp (in seconds).
 * When `currentTimeSec` is undefined, returns static Point A state plus resolved Point B anchor.
 */
export function evaluateActorAtTime(
  actor: ActorConfig,
  currentTimeSec?: number,
  sceneDurationSec: number = 6
): EvaluatedActorState {
  const pointA = getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
  const { motion } = actor;
  const pointB = motion ? getSlotCoordinates(motion.targetSlot, motion.targetOffsetX, motion.targetOffsetY) : pointA;
  const still: EvaluatedActorState = {
    coords: pointA, pointA, pointB, hasMotion: Boolean(motion), facing: actor.facing, pose: actor.pose, isMoving: false, progress: 0, groundCoords: { x: pointA.x, y: pointA.y - seatLift(actor, actor.pose) },
  };
  // Static edit mode (no timeline clock active) -> display actor anchored at Point A
  if (currentTimeSec === undefined) return still;

  const t = currentTimeSec;
  const { legs, poses, turns, holds } = timelineOf(actor, Math.max(0.5, sceneDurationSec));

  const leg = legs.reduce<Leg | undefined>((last, l) => (t > l.start ? l : last), undefined);
  const raw = !leg ? 0 : leg.end <= leg.start ? 1 : Math.min(1, (t - leg.start) / (leg.end - leg.start));
  const progress = leg ? leg.ease(raw) : 0;
  const distance = leg ? Math.hypot(leg.to.x - leg.from.x, leg.to.y - leg.from.y) : 0;
  const isMoving = raw > 0 && raw < 1 && distance > 1;
  const round = (n: number) => Math.round(n * 10) / 10;
  const groundCoords = leg
    ? { x: round(leg.from.x + (leg.to.x - leg.from.x) * progress), y: round(leg.from.y + (leg.to.y - leg.from.y) * progress) }
    : { ...pointA };

  let p = 0;
  while (p + 1 < poses.length && poses[p + 1].at <= t) p++;
  const { pose, at, takes } = poses[p];
  const before = p > 0 ? poses[p - 1] : undefined;

  const poseBlend = before && takes > 0 ? Math.min(1, (t - at) / takes) : 1;
  // Trẻ nhỏ ngồi ghế xe thì được nâng lên ngang mặt ghế, chân buông không chạm sàn
  if (actor.seat) {
    const to = seatLift(actor, pose);
    const from = before ? seatLift(actor, before.pose) : to;
    groundCoords.y = round(groundCoords.y - from - (to - from) * poseBlend * poseBlend * (3 - 2 * poseBlend));
  }

  const turn = turns.reduce((last, c) => (c.at <= t ? c : last));
  const side = turn.facing === "left" ? -1 : 1;
  const turned = turn.at < 0 ? 1 : Math.min(1, (t - turn.at) / TURN_SEC);

  // True Gait Bobbing (chỉ kiểu hình cũ dùng): nhịp nhún trọng tâm khi nhân vật bước đi/leo cầu thang
  const bobs = isMoving && (pose === "pose_walking" || pose === "pose_running" || pose === "pose_climbing_stairs" || pose === "pose_crawling");

  const now: EvaluatedActorState = {
    ...still,
    coords: bobs ? { x: groundCoords.x, y: round(groundCoords.y - Math.abs(Math.sin(t * 7.2)) * 4.2) } : groundCoords,
    groundCoords,
    facing: turn.facing,
    pose,
    isMoving,
    progress,
    travelled: isMoving ? distance * progress : undefined,
    averageSpeed: isMoving && leg ? distance / Math.max(0.1, leg.end - leg.start) : undefined,
    gait: isMoving ? leg?.gait : undefined,
    sinceStart: isMoving && leg ? t - leg.start : undefined,
    sinceArrival: leg && raw >= 1 && leg.end > leg.start ? t - leg.end : undefined,
    previousPose: before?.pose,
    poseBlend,
    previousTravelled: before?.leg && distance,
    previousSpeed: before?.leg && distance / Math.max(0.1, before.leg.end - before.leg.start),
    flip: side * -Math.cos(turned * Math.PI),
    heldItem: holds.reduce<HeldItemId | undefined>((last, h) => (h.at <= t ? h.item : last), undefined),
  };
  return actor.held ? applyHolds(actor, now, t, sceneDurationSec) : now;
}
