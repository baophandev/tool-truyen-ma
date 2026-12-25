import type { ActorConfig } from "./types";
import { BODY_PROFILES, PIGGYBACK, RIG_SCALE } from "./silhouette/skeleton";

/**
 * HÀNH ĐỘNG CẦN HAI NGƯỜI: cõng và ôm.
 * JSON chỉ cần nói ai làm gì với ai, còn khoảng cách và độ cao cho khớp hai cơ thể thì tính ở đây.
 */

const sizeOf = (a: ActorConfig) => RIG_SCALE * (BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult).stature * (a.scale ?? 1);

/** Người được cõng luôn bám đúng lưng người cõng: cùng chỗ, cùng hướng, cùng quãng đường. */
export function attachCarriedActors(actors: ActorConfig[]): ActorConfig[] {
  if (!actors.some((a) => a.carried_by)) return actors;
  return actors.map((rider) => {
    const carrier = rider.carried_by ? actors.find((a) => a.id === rider.carried_by) : undefined;
    if (!carrier || carrier === rider || carrier.carried_by) return rider;
    const lift = Math.round((PIGGYBACK.carrierHip + PIGGYBACK.seatAbove) * sizeOf(carrier) - PIGGYBACK.riderHip * sizeOf(rider));
    return {
      ...rider,
      pose: "pose_piggyback_ride",
      view: undefined,
      facing: carrier.facing,
      slot: carrier.slot,
      offsetX: carrier.offsetX,
      offsetY: (carrier.offsetY ?? 0) - lift,
      motion: carrier.motion && {
        ...carrier.motion,
        targetOffsetY: (carrier.motion.targetOffsetY ?? 0) - lift,
        movingPose: "pose_piggyback_ride",
      },
      actions: [],
    };
  });
}

/** Khoảng cách giữa hai người đang ôm nhau, tính theo người lớn cỡ 1 */
const HUG_GAP_PX = 56;
/** Đứng xa hơn mức này thì không tự kéo lại, vì có thể tác giả muốn hai tay dang ra chờ */
const HUG_REACH_PX = 320;

/**
 * Kéo hai người ôm nhau lại sát vừa vòng tay và cho quay mặt vào nhau.
 * Trả về id những người dang tay ôm mà không có ai ở gần.
 */
export function settleHugs(actors: ActorConfig[], slotX: (slot: ActorConfig["slot"]) => number): string[] {
  const endX = (a: ActorConfig) => (a.motion ? slotX(a.motion.targetSlot) + (a.motion.targetOffsetX ?? 0) : slotX(a.slot) + (a.offsetX ?? 0));
  const alone: string[] = [];
  const done = new Set<ActorConfig>();
  for (const actor of actors) {
    if (actor.pose !== "pose_hugging" || done.has(actor)) continue;
    const partner = actors
      .filter((a) => a !== actor && !a.carried_by && !done.has(a))
      .sort((a, b) => Math.abs(endX(a) - endX(actor)) - Math.abs(endX(b) - endX(actor)))[0];
    if (!partner || Math.abs(endX(partner) - endX(actor)) > HUG_REACH_PX) {
      alone.push(actor.id);
      continue;
    }
    // Ai đang đi tới thì người đó dừng đúng chỗ, người đứng chờ giữ nguyên
    const mover = partner.motion && !actor.motion ? partner : actor;
    const still = mover === actor ? partner : actor;
    const side = Math.sign(endX(mover) - endX(still)) || (mover.facing === "right" ? -1 : 1);
    const shift = endX(still) + side * HUG_GAP_PX * (((mover.scale ?? 1) + (still.scale ?? 1)) / 2) - endX(mover);
    if (mover.motion) mover.motion.targetOffsetX = Math.round((mover.motion.targetOffsetX ?? 0) + shift);
    else mover.offsetX = Math.round((mover.offsetX ?? 0) + shift);
    // Người kia không ôm lại thì giữ nguyên hướng: có thể là ôm từ phía sau
    const face = (a: ActorConfig, dir: number) => {
      if (!a.motion && (a === actor || a.pose === "pose_hugging")) a.facing = dir > 0 ? "right" : "left";
    };
    face(mover, -side);
    face(still, side);
    done.add(actor).add(partner);
  }
  return alone;
}
