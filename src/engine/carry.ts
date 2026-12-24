import { getSlotCoordinates } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { carryOf, isItem } from "./itemRest";
import { poseActor } from "./silhouette/actorPose";
import { smoothstep } from "./silhouette/geometry";
import type { ActorAction, ActorConfig, DetailId, DetailItemConfig, HandState, HeldItemId, SlotId } from "./types";

/**
 * NHẤC LÊN, ĐẶT XUỐNG, TRAO TAY
 * Mỗi món nhấc được có một hành trình: nằm ở đâu, từ giây nào ở trên tay ai, đặt lại chỗ nào.
 * Lúc nào món đồ cũng chỉ có một bản: rời mặt bàn đúng lúc tay nắm vào, nằm lại đúng chỗ tay buông ra.
 */
export interface PropStep {
  at: number;
  where: "rest" | "hand" | "gone";
  x?: number;
  y?: number;
  actorId?: string;
}
export interface PropTrack {
  id: string;
  asset: DetailId;
  scale: number;
  slot: SlotId;
  zIndex?: number;
  steps: PropStep[];
}

/** Giây mà tay nắm chặt hoặc buông món đồ ra */
export const gripTime = (a: ActorAction) => a.atSec + (a.do === "pick_up" || a.do === "put_down" ? (a.lastsSec ?? 1.6) * 0.5 : a.do === "give" ? Math.min(1, (a.lastsSec ?? 2) * 0.5) : 0.5);
/** Tay nắm cao bao nhiêu tính từ đáy món đồ */
export const gripHeight = (height: number, grip: "one" | "two") => (grip === "two" ? Math.min(34, height * 0.4) : height > 60 ? height * 0.7 : height * 0.5);

export const stepAt = (track: PropTrack, t: number) => track.steps.reduce((last, s) => (s.at <= t ? s : last), track.steps[0]);

/** Chạy lại cả cảnh theo thứ tự thời gian, ghi món nào đang ở đâu và tay ai đang cầm gì */
export function trackProps(actors: ActorConfig[], details: DetailItemConfig[]): { tracks: PropTrack[]; hands: Map<string, HandState[]> } {
  const tracks = new Map<string, PropTrack>();
  const hands = new Map<string, HandState[]>();
  const received = new Map<string, { from: string; at: number }>();
  const holding = new Map<string, { track?: PropTrack; item: HeldItemId }>();
  const say = (actorId: string, at: number, item: HeldItemId, track?: PropTrack) => {
    const carried = track && !isItem(track.asset);
    const list = hands.get(actorId) ?? [];
    list.push({ at, item: carried ? "none" : item, ...(carried ? { carry: { id: track.id, grip: carryOf(track.asset) ?? "one" } } : {}) });
    hands.set(actorId, list);
    if (item === "none" && !track) holding.delete(actorId); else holding.set(actorId, { track, item });
  };
  const newTrack = (id: string, asset: DetailId, first: PropStep, scale = 1): PropTrack => {
    const track: PropTrack = { id, asset, scale, slot: "center", steps: [first] };
    tracks.set(id, track);
    return track;
  };
  actors.forEach((a) => { if (a.heldItem && a.heldItem !== "none") holding.set(a.id, { item: a.heldItem }); });

  const jobs = actors.flatMap((actor) => (actor.actions ?? []).filter((a) => a.lift || a.place || a.hold || (a.do === "give" && a.onActor)).map((a) => ({ actor, a, at: a.lift || a.place || a.do === "give" ? gripTime(a) : a.atSec + (a.touch ? 0.5 : 0.2) })));
  jobs.sort((p, q) => p.at - q.at);
  for (const { actor, a, at } of jobs) {
    const mine = holding.get(actor.id);
    if (a.lift) {
      const detail = details.find((d) => d.id === a.lift!.id);
      const track = tracks.get(a.lift.id) ?? newTrack(a.lift.id, a.lift.asset, { at: -1, where: "rest", x: a.lift.x, y: a.lift.y }, a.lift.scale);
      if (detail) { track.slot = detail.slot; track.zIndex = detail.zIndex; }
      // Người khác đã lấy mất rồi thì tay này không có gì
      if (stepAt(track, at).where !== "rest") continue;
      mine?.track?.steps.push({ at, where: "gone" });
      track.steps.push({ at, where: "hand", actorId: actor.id });
      say(actor.id, at, isItem(track.asset) ? track.asset : "none", track);
    } else if (a.place) {
      if (!mine) continue;
      const track = mine.track ?? newTrack(`~${actor.id}~${mine.item}`, mine.item as DetailId, { at: -1, where: "hand", actorId: actor.id });
      track.steps.push({ at, where: "rest", x: a.place.x, y: a.place.y });
      say(actor.id, at, "none");
    } else if (a.do === "give" && a.onActor && (!a.hold || a.hold === "none")) {
      // Hai người cùng ghi "give" thì chỉ người đang cầm mới là người đưa
      const other = holding.get(a.onActor.id);
      if (!mine || other || (received.get(actor.id)?.from === a.onActor.id && at - received.get(actor.id)!.at < 2.5) || actors.every((o) => o.id !== a.onActor!.id)) continue;
      received.set(a.onActor.id, { from: actor.id, at });
      mine.track?.steps.push({ at, where: "hand", actorId: a.onActor.id });
      say(a.onActor.id, at, mine.item, mine.track);
      say(actor.id, at, "none");
    } else if (a.hold) {
      if (mine?.item === a.hold && !mine.track) continue;
      mine?.track?.steps.push({ at, where: "gone" });
      say(actor.id, at, a.hold);
    }
  }
  return { tracks: [...tracks.values()], hands };
}

/** Điểm giữa hai bàn tay (hoặc bàn tay cầm đồ) trên sân khấu, và chỗ đặt đáy món đồ */
function heldPoint(actor: ActorConfig, t: number, duration: number, grip: "one" | "two", height: number) {
  const s = evaluateActorAtTime(actor, t, duration);
  const { sk, size, heldFront } = poseActor(actor, s, t, duration);
  // Đang quay người thì món đồ quay theo, không nhảy từ bên này sang bên kia
  const side = s.flip ?? (s.facing === "left" ? -1 : 1);
  const one = heldFront ? sk.handF : sk.handB;
  const h = grip === "two" ? { x: Math.max(sk.handF.x, sk.handB.x) - 8, y: (sk.handF.y + sk.handB.y) / 2 } : one;
  return { x: s.groundCoords.x + h.x * side * size, y: s.groundCoords.y + h.y * size + gripHeight(height, grip) };
}

const SNAP = 0.26;

/** Món đồ ở đâu lúc `t`. Lúc nắm và lúc buông trôi êm về tay, về bàn, không nhảy hình */
export function propAt(track: PropTrack, actors: ActorConfig[], t: number, duration: number, height: number): { x: number; y: number; hidden: boolean } {
  const i = track.steps.reduce((last, s, k) => (s.at <= t ? k : last), 0);
  const step = track.steps[i];
  const grip = carryOf(track.asset) ?? "one";
  const spot = (s: PropStep, at: number) => {
    if (s.where === "rest") return { x: s.x!, y: s.y! };
    const who = actors.find((a) => a.id === s.actorId);
    return who && heldPoint(who, at, duration, grip, height);
  };
  const here = spot(step, t);
  if (step.where === "gone" || !here) return { x: 0, y: 0, hidden: true };
  let { x, y } = here;
  if (step.where === "hand") {
    const before = track.steps[i - 1];
    const from = before && before.where !== "gone" ? spot(before, step.at) : undefined;
    const now = from && spot(step, step.at);
    if (from && now) {
      const k = 1 - smoothstep((t - step.at) / SNAP);
      x += (from.x - now.x) * k;
      y += (from.y - now.y) * k;
    }
    const next = track.steps[i + 1];
    if (next?.where === "rest") {
      const last = spot(step, next.at)!;
      const k = smoothstep((t - next.at + SNAP) / SNAP);
      x += (next.x! - last.x) * k;
      y += (next.y! - last.y) * k;
    }
  }
  // Món cầm tay đã có hình vẽ ngay trong bàn tay nhân vật
  return { x, y, hidden: step.where === "hand" && isItem(track.asset) };
}

/** Các đạo cụ của cảnh ở đúng chỗ của chúng lúc `t`: máy quay, ánh sáng, hình vẽ đều dùng danh sách này */
export function detailsAt(details: DetailItemConfig[], tracks: PropTrack[], actors: ActorConfig[], t: number, duration: number, heightOf: (asset: DetailId, scale: number) => number): { details: DetailItemConfig[]; hidden: Set<string> } {
  const hidden = new Set<string>();
  if (!tracks.length) return { details, hidden };
  const place = (track: PropTrack, d: DetailItemConfig): DetailItemConfig => {
    const p = propAt(track, actors, t, duration, heightOf(track.asset, track.scale));
    if (p.hidden) hidden.add(d.id);
    if (stepAt(track, t).where === "gone") return d;
    const base = getSlotCoordinates(d.slot);
    return { ...d, offsetX: p.x - base.x, offsetY: p.y - base.y };
  };
  const out = details.map((d) => { const track = tracks.find((k) => k.id === d.id); return track ? place(track, d) : d; });
  tracks.filter((k) => !details.some((d) => d.id === k.id)).forEach((k) => out.push(place(k, { id: k.id, asset_id: k.asset, slot: k.slot, scale: k.scale })));
  return { details: out, hidden };
}
