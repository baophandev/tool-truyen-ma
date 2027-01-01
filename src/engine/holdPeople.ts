import type { ActorConfig, CharacterPoseId, PersonHold } from "./types";
import { evaluateActorAtTime, legsOf, type EvaluatedActorState } from "./motionUtils";
import { lerp, smoothstep, type Pt } from "./silhouette/geometry";
import { BODY_PROFILES, getPoseTargets, RIG_SCALE, solveSkeleton } from "./silhouette/skeleton";

/**
 * TAY NGƯỜI NÀY NHẤC NGƯỜI KIA.
 * JSON ghi `lift_person` (nhấc lên), `shake_person` (vẩy, lắc), `put_person` (đặt xuống) ở người nhấc, kèm `on` là id người bị nhấc.
 * Đường đi của bàn tay tính một lần ở `gripPoint`: tay người nhấc vươn tới đó (actorPose.ts), người bị nhấc treo ở đó (motionUtils.ts),
 * nên hai bên luôn dính nhau dù to nhỏ thế nào, dù người nhấc đang đi hay đang quay lưng.
 */

const GRIP_SEC = 0.7;
const RAISE_SEC = 0.9;
const LOWER_SEC = 0.9;
const LET_GO_SEC = 0.35;
const BLEND_SEC = 0.35;

const bodyOf = (a: ActorConfig) => BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult;
export const personSize = (a: ActorConfig) => RIG_SCALE * bodyOf(a).stature * (a.scale ?? 1);
const mix = (a: Pt, b: Pt, k: number): Pt => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
const skeletonOf = (a: ActorConfig, pose: CharacterPoseId, time: number) => solveSkeleton(getPoseTargets(pose, { time }), bodyOf(a));

/** Ngực của người bị nhấc so với gốc chân, tính bằng px sân khấu */
function chestOf(a: ActorConfig, pose: CharacterPoseId, time: number, dir: number): Pt {
  const { chest } = skeletonOf(a, pose, time);
  const k = personSize(a);
  return { x: chest.x * k * dir, y: chest.y * k };
}

/** Chỗ bàn tay đưa người kia tới: ngang vai, trước mặt người nhấc */
function carryPoint(h: PersonHold, time: number, duration: number): Pt {
  const s = evaluateActorAtTime(h.holder, time, duration);
  const k = personSize(h.holder);
  const dir = s.flip ?? (s.facing === "left" ? -1 : 1);
  const now = skeletonOf(h.holder, s.pose, 0).shoulder;
  const blend = smoothstep(s.poseBlend ?? 1);
  const shoulder = s.previousPose && blend < 1 ? mix(skeletonOf(h.holder, s.previousPose, 0).shoulder, now, blend) : now;
  const arm = bodyOf(h.holder).armLength;
  const p = { x: s.groundCoords.x + (shoulder.x + 146 * arm) * dir * k, y: s.groundCoords.y + (shoulder.y - 34 * arm) * k };
  for (const [from, to] of h.shakes) {
    const w = smoothstep((time - from) / 0.15) * (1 - smoothstep((time - to + 0.25) / 0.25));
    p.x += Math.sin((time - from) * 13) * 40 * k * w;
    p.y += Math.sin((time - from) * 26) * 16 * k * w;
  }
  return p;
}

/** Chỗ bàn tay nắm vào người kia ở giây `time` */
export function gripPoint(h: PersonHold, time: number, duration: number): Pt {
  if (time <= h.grip && h.grip > 0) return h.from;
  const up = carryPoint(h, time, duration);
  const p = time < h.grip + RAISE_SEC && h.grip > 0 ? mix(h.from, up, smoothstep((time - h.grip) / RAISE_SEC)) : up;
  return h.down !== undefined && h.to && time > h.down ? mix(p, h.to, smoothstep((time - h.down) / (h.release - h.down))) : p;
}

/** Người đang bị nhấc: chỗ đứng và tư thế lấy theo bàn tay. Được thả ra thì đứng ở chỗ vừa được đặt xuống */
export function applyHolds(actor: ActorConfig, state: EvaluatedActorState, time: number, duration: number): EvaluatedActorState {
  const h = actor.held?.reduce<PersonHold | undefined>((last, x) => (x.grip <= time ? x : last), undefined);
  if (!h) return state;
  const at = (groundCoords: Pt, extra: Partial<EvaluatedActorState>) => ({ ...state, groundCoords, coords: groundCoords, ...extra });
  if (time < h.release) {
    const dir = state.facing === "left" ? -1 : 1;
    const blend = h.grip <= 0 ? 1 : Math.min(1, (time - h.grip) / BLEND_SEC);
    const chest = mix(chestOf(actor, h.pose, 0, dir), chestOf(actor, "pose_held", time, dir), smoothstep(blend));
    const hand = gripPoint(h, time, duration);
    return at({ x: hand.x - chest.x, y: Math.min(h.floor, hand.y - chest.y) }, {
      pose: "pose_held", previousPose: h.pose, poseBlend: blend, isMoving: false, progress: 0, travelled: undefined, averageSpeed: undefined, gait: undefined, sinceStart: undefined, sinceArrival: undefined,
    });
  }
  if (!h.land) return state;
  const since = (time - h.release) / BLEND_SEC;
  const settling: Partial<EvaluatedActorState> = since < 1 && !state.isMoving ? { previousPose: "pose_held", poseBlend: since } : {};
  // Được thả rồi mới đi: bước từ chỗ vừa được đặt xuống
  const legs = legsOf(actor, duration).filter((l) => l.start >= h.release - 0.05);
  const first = legs[0];
  if (!first || time <= first.start) return at(h.land, settling);
  if (legs[1] && time > legs[1].start) return state;
  return at({ x: lerp(h.land.x, first.to.x, state.progress), y: lerp(h.land.y, first.to.y, state.progress) }, settling);
}

/** Đang xoay người thì bóng vẽ hẹp lại, nhưng không hẹp hơn mức này (SilhouetteCharacter.tsx dùng chung) */
export const TURN_WIDTH = 0.76;
export const drawnFlip = (flip: number) => (flip < 0 ? -1 : 1) * Math.max(TURN_WIDTH, Math.abs(flip));

export interface HoldingHand {
  at: Pt;
  /** 0 đến 1: tay đã vươn tới đâu */
  w: number;
  both: boolean;
  /** Người kia thấp sát đất: phải cúi hẳn xuống */
  low: boolean;
}

/** Người nhấc: tay phải ở đâu lúc này */
export function holdingHand(actor: ActorConfig, time: number, duration: number): HoldingHand | undefined {
  const h = actor.holding?.find((x) => time > x.start && time < x.release + LET_GO_SEC);
  if (!h) return undefined;
  const w = (h.grip <= 0 ? 1 : smoothstep((time - h.start) / (h.grip - h.start))) * (1 - smoothstep((time - h.release) / LET_GO_SEC));
  // Khung xương tính theo người đã quay hẳn, hình vẽ thì còn đang hẹp: bù lại để tay vẽ ra đúng chỗ
  const s = evaluateActorAtTime(h.holder, time, duration);
  const side = s.facing === "left" ? -1 : 1;
  const p = gripPoint(h, Math.min(time, h.release), duration);
  const at = { x: s.groundCoords.x + ((p.x - s.groundCoords.x) * side) / drawnFlip(s.flip ?? side), y: p.y };
  return { at, w, both: h.both, low: h.low };
}

/** Ghép người nhấc với người bị nhấc, sau khi mọi người đã đứng đúng chỗ. Sửa thẳng vào `actors` */
export function linkHolds(actors: ActorConfig[], duration: number): void {
  for (const holder of actors) {
    const acts = [...(holder.actions ?? [])].sort((a, b) => a.atSec - b.atSec);
    acts.forEach((a, i) => {
      const who = a.do === "lift_person" && a.onActor ? actors.find((o) => o.id === a.onActor!.id) : undefined;
      if (!who || who === holder || holder.held?.some((h) => h.holder.id === who.id)) return;
      const again = acts.slice(i + 1).find((b) => b.do === "lift_person");
      const rest = acts.slice(i + 1).filter((b) => !again || b.atSec < again.atSec);
      const put = rest.find((b) => b.do === "put_person");
      const open = a.atSec <= 0.05;
      const start = open ? -1 : a.atSec;
      const grip = open ? 0 : a.atSec + GRIP_SEC;
      // Đang trong tay người khác thì phải được thả ra đã
      if (who.held?.some((h) => h.release > grip)) return;
      const before = evaluateActorAtTime(who, Math.max(0, grip), duration);
      const dir = before.facing === "left" ? -1 : 1;
      const chest = chestOf(who, before.pose, 0, dir);
      const from = { x: before.groundCoords.x + chest.x, y: before.groundCoords.y + chest.y };
      const down = put && Math.max(put.atSec, open ? 0 : grip + RAISE_SEC);
      const release = down === undefined ? Infinity : down + Math.max(0.3, Math.min(put!.lastsSec ?? LOWER_SEC, LOWER_SEC * 2));
      const k = personSize(holder);
      const bare: ActorConfig = { ...holder, held: undefined, holding: undefined };
      const hold: PersonHold = {
        holder: bare, start, grip, from, floor: before.groundCoords.y, pose: before.pose,
        shakes: rest.filter((b) => b.do === "shake_person" && b.atSec < (down ?? Infinity)).map((b) => [b.atSec, b.atSec + (b.lastsSec ?? 1.4)]),
        release, both: personSize(who) / k > 0.62, low: (before.groundCoords.y - from.y) / k < 190,
      };
      if (down !== undefined) {
        const s = evaluateActorAtTime(bare, release, duration);
        hold.down = down;
        hold.land = { x: Math.round(s.groundCoords.x + (s.facing === "left" ? -1 : 1) * 150 * k), y: before.groundCoords.y };
        const c = chestOf(who, "pose_held", release, dir);
        hold.to = { x: hold.land.x + c.x, y: hold.land.y + c.y };
      }
      who.held = [...(who.held ?? []), hold].sort((x, y) => x.grip - y.grip);
      holder.holding = [...(holder.holding ?? []), hold];
    });
  }
}
