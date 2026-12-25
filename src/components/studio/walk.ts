import type { ActorAction, ActorActionId, ActorConfig, CharacterPoseId, DirectorSceneScript } from "../../engine/types";
import { actionName, MOVES, POSTURES } from "../../engine/acting";
import { GROUND_Y } from "../../engine/constants";
import { settleScene } from "../../engine/contacts";
import { getSlotCoordinates } from "../../engine/layoutRouter";
import { evaluateActorAtTime, legsOf } from "../../engine/motionUtils";
import { coordsToSlotAssignment, getAllowedSlotsForActor, isAirPose } from "../../engine/placementRules";
import { patchActor } from "../../engine/sceneEdits";
import { endOfAction, lengthOf, nameOfActor } from "./edits";

/** Một chỗ dừng chân: chỗ đứng đầu cảnh, đích của `motion`, hay đích của động tác đi thứ mấy */
export type StopKey = "start" | "motion" | number;
export interface Stop {
  key: StopKey;
  x: number;
  y: number;
  /** Giây bắt đầu đi tới đây và giây tới nơi. Chỗ đứng đầu cảnh thì cả hai là 0 */
  from: number;
  to: number;
  /** Dáng trong lúc đi tới đây: mã một kiểu đi hoặc mã một tư thế. Chỗ đứng đầu cảnh thì không có */
  travel?: string;
  /** Tư thế khi đứng ở đây */
  pose: CharacterPoseId;
}
/** Đang chờ người dùng chỉ chỗ tới. Có `index` là đổi một động tác sẵn có, không thêm mới */
export interface WalkOrder { actorId: string; move: ActorActionId; index?: number }

const isWalk = (a: ActorAction) => Boolean(MOVES[a.do]) && a.do !== "pace";
/** Việc làm tại bàn: không vừa đi vừa làm được */
const AT_DESK: ActorActionId[] = ["type", "write", "drag", "slam", "search", "lean_in", "eat", "pour"];

export const canWalk = (actor: ActorConfig) => !actor.carried_by && !isAirPose(actor.pose) && !actor.slot.startsWith("air");
export const isMove = (scene: DirectorSceneScript, actorId: string, index: number) => {
  const a = scene.actors.find((o) => o.id === actorId)?.actions?.[index];
  return Boolean(a && isWalk(a));
};

const gaitOf = (pose: CharacterPoseId) => (pose === "pose_walking" ? "walk" : pose === "pose_running" ? "run" : pose);
export const travelOfAction = (a: ActorAction): string => (a.movingPose ? gaitOf(a.movingPose) : a.do);
export const travelOfMotion = (actor: ActorConfig): string => actor.motion!.gait ?? gaitOf(actor.motion!.movingPose ?? actor.pose);

/** Các lệnh đổi dáng rơi vào lúc đang đi tới điểm này hoặc vừa tới xong */
const posturesAt = (actor: ActorConfig, stop: Stop, next?: Stop) =>
  (actor.actions ?? []).filter((a) => POSTURES[a.do] && a.atSec > stop.from && a.atSec <= stop.to + 1 && a.atSec < (next?.from ?? Infinity)).sort((a, b) => a.atSec - b.atSec);

/** Đường đi đúng như trên phim, tức là sau khi công cụ đã dời người cho tay chạm vật */
export function routeOf(scene: DirectorSceneScript, actorId: string): Stop[] {
  const raw = scene.actors.find((a) => a.id === actorId);
  const actor = settleScene(scene).actors.find((a) => a.id === actorId);
  if (!raw || !actor || !canWalk(raw)) return [];
  const legs = legsOf(actor, lengthOf(scene));
  const start = getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
  const stops: Stop[] = [{ key: "start", ...start, from: 0, to: 0, pose: raw.pose }];
  if (actor.motion && legs[0] && !legs[0].action) stops.push({ key: "motion", ...legs[0].to, from: legs[0].start, to: legs[0].end, travel: travelOfMotion(raw), pose: legs[0].rest });
  const walks = (raw.actions ?? []).map((a, index) => ({ a, index })).filter(({ a }) => isWalk(a)).sort((p, q) => p.a.atSec - q.a.atSec);
  for (const { a, index } of walks) {
    const leg = legs.find((l) => l.action?.do === a.do && l.action.atSec === a.atSec);
    const last = stops[stops.length - 1];
    // Chỗ tới trùng chỗ đang đứng thì không có chặng nào
    stops.push(leg ? { key: index, ...leg.to, from: leg.start, to: leg.end, travel: travelOfAction(a), pose: leg.rest } : { key: index, x: last.x, y: last.y, from: a.atSec, to: a.atSec, travel: travelOfAction(a), pose: a.toPose ?? last.pose });
  }
  // Vừa tới nơi đã có lệnh ngồi xuống, quỳ xuống: đó mới là tư thế thấy ở điểm này
  stops.forEach((s, i) => i && posturesAt(raw, s, stops[i + 1]).forEach((a) => a.atSec > s.to && (s.pose = POSTURES[a.do]!.pose)));
  return stops;
}

const placeAt = (actor: ActorConfig, x: number) => coordsToSlotAssignment(x, GROUND_Y, getAllowedSlotsForActor(actor).allowedSlots);
const withAction = (actor: ActorConfig, index: number, patch: Partial<ActorAction>): ActorConfig => ({ ...actor, actions: actor.actions!.map((a, i) => (i === index ? { ...a, ...patch, auto: undefined } : a)) });
const down = (n: number) => Math.floor(n * 10) / 10;
const up = (n: number) => Math.ceil(n * 10) / 10;

/** Tới nơi rồi cần chừng này giây để kịp thấy tư thế mới */
export const TO_POSE = 1.2;

/** Đi không kịp trước khi hết cảnh thì đi nhanh hơn, rồi mới đi sớm hơn, cuối cùng mới đổi sang chạy */
function fitWalk(actor: ActorConfig, index: number, duration: number, spare = actor.actions![index].toPose ? TO_POSE : 0.3): ActorConfig {
  const order = actor.actions!.map((a, i) => ({ a, i })).filter(({ a }) => isWalk(a)).sort((p, q) => p.a.atSec - q.a.atSec).map(({ i }) => i);
  const action = actor.actions![index];
  const before = order.slice(0, order.indexOf(index));
  const legs = legsOf({ ...actor, actions: before.map((i) => actor.actions![i]) }, duration);
  const free = legs[legs.length - 1]?.end ?? 0;
  const from = legs[legs.length - 1]?.to ?? getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
  const distance = Math.abs(getSlotCoordinates(action.toSlot!, action.toOffsetX).x - from.x);
  const latest = duration - spare;
  const start = Math.max(action.atSec, free);
  const { speed, max } = MOVES[action.do]!;
  if (start + Math.max(distance / max, action.lastsSec ?? distance / speed) <= latest) return actor;
  const quickest = up(distance / max);
  if (start + quickest <= latest) return withAction(actor, index, { lastsSec: down(latest - start) });
  if (latest - quickest >= free) return withAction(actor, index, { atSec: down(latest - quickest), lastsSec: quickest });
  // Chỉ vì muốn thấy tư thế mà phải chạy thì thôi, đi bình thường
  if (spare > 0.3) return fitWalk(actor, index, duration, 0.3);
  if (action.do === "walk") return fitWalk(withAction(actor, index, { do: "run", lastsSec: undefined }), index, duration);
  return withAction(actor, index, { atSec: up(free), lastsSec: undefined });
}

/**
 * Chỗ người dùng tự đặt thì phải giữ. Động tác nào kéo người lệch khỏi chỗ đó quá `slack` px để tay chạm vật
 * thì thôi chạm vật. `drop` bật thì việc tại bàn mà người không còn ở bàn sẽ bị bỏ hẳn.
 */
function keepPlace(scene: DirectorSceneScript, actorId: string, from: number, until: number, slack: number, drop: boolean): { scene: DirectorSceneScript; loose: string[]; gone: string[] } {
  const loose: string[] = [];
  const gone: string[] = [];
  for (let i = 0; i < 12; i++) {
    const note = settleScene(scene).notes.find((n) => n.actorId === actorId && (n.moved > slack || (drop && n.miss && scene.actors.find((a) => a.id === actorId)?.actions?.some((a) => a.atSec === n.atSec && AT_DESK.includes(a.do)))) && n.atSec >= from && (n.atSec < until || n.atSec === from));
    const actor = scene.actors.find((a) => a.id === actorId)!;
    const action = note && actor.actions?.find((a) => a.atSec === note.atSec && !MOVES[a.do] && a.on !== "none");
    if (!action) break;
    const remove = drop && AT_DESK.includes(action.do);
    (remove ? gone : loose).push(actionName(action.do).toLowerCase());
    scene = patchActor(scene, actorId, { actions: remove ? actor.actions!.filter((a) => a !== action) : actor.actions!.map((a) => (a === action ? { ...a, on: "none" } : a)) });
  }
  return { scene, loose, gone };
}
const windowOf = (route: Stop[], key: StopKey): [number, number] => {
  const i = route.findIndex((s) => s.key === key);
  return [route[i]?.from ?? 0, route[i + 1]?.from ?? Infinity];
};
const tail = (loose: string[], gone: string[]) => `${gone.length ? `, bỏ ${[...new Set(gone)].join(", ")}` : ""}${loose.length ? `, ${[...new Set(loose)].join(", ")} không còn chạm đồ vật` : ""}`;

/** Cho người đi tới `x`, bắt đầu từ giây `at` */
export function sendTo(scene: DirectorSceneScript, order: WalkOrder, x: number, at: number): { scene: DirectorSceneScript; index: number; label: string } | null {
  const duration = lengthOf(scene);
  let actor = scene.actors.find((a) => a.id === order.actorId);
  if (!actor || !canWalk(actor)) return null;
  const to = placeAt(actor, x);
  const goal = { do: order.move, toSlot: to.slot, toOffsetX: to.offsetX };
  let added: ActorAction;
  if (order.index === undefined) {
    actor = { ...actor, actions: [...(actor.actions ?? []), { ...goal, atSec: down(Math.max(0, at)) }] };
    actor = fitWalk(actor, actor.actions!.length - 1, duration);
    added = actor.actions![actor.actions!.length - 1];
  } else {
    actor = fitWalk(withAction(actor, order.index, { ...goal, on: undefined, lastsSec: undefined }), order.index, duration);
    added = actor.actions![order.index];
  }
  const start = added.atSec;
  // Đang gõ phím mà đứng dậy đi thì tay phải rời bàn phím
  actor = { ...actor, actions: actor.actions!.map((a, i) => (a !== added && AT_DESK.includes(a.do) && a.atSec < start && endOfAction(actor!, i, duration) > start ? { ...a, lastsSec: Math.max(0.3, down(start - a.atSec)) } : a)) };
  let next = patchActor(scene, actor.id, actor);
  const [from, until] = windowOf(routeOf(next, actor.id), actor.actions!.indexOf(added));
  let kept = keepPlace(next, actor.id, from, until, 90, true);
  // Dời thêm cho tay chạm vật mà hết cảnh chưa tới nơi thì giữ đúng chỗ đã bấm
  if (routeOf(kept.scene, actor.id).some((s) => s.from === from && s.to > duration)) kept = keepPlace(next, actor.id, from, until, 2, true);
  next = kept.scene;
  const actions = next.actors.find((a) => a.id === order.actorId)!.actions!;
  const name = actionName(added.do).toLowerCase();
  return { scene: next, index: actions.findIndex((a) => a.do === added.do && a.atSec === added.atSec && a.toSlot === added.toSlot), label: `${nameOfActor(actor)} ${name}${tail(kept.loose, kept.gone)}` };
}

/** Kéo một điểm trên đường đi tới `x`. Không phụ thuộc giây đang xem */
export function moveStop(scene: DirectorSceneScript, actorId: string, key: StopKey, x: number): { scene: DirectorSceneScript; label: string } {
  const duration = lengthOf(scene);
  let actor = scene.actors.find((a) => a.id === actorId)!;
  const to = placeAt(actor, x);
  if (key === "start") actor = { ...actor, slot: to.slot, offsetX: to.offsetX };
  else if (key === "motion") actor = { ...actor, motion: { ...actor.motion!, targetSlot: to.slot, targetOffsetX: to.offsetX } };
  else actor = withAction(actor, key, { toSlot: to.slot, toOffsetX: to.offsetX });
  const route = routeOf(scene, actorId);
  const i = route.findIndex((s) => s.key === key);
  for (const stop of route.slice(i, i + 2)) if (typeof stop.key === "number") actor = fitWalk(actor, stop.key, duration);
  const next = patchActor(scene, actorId, actor);
  const kept = keepPlace(next, actorId, ...windowOf(routeOf(next, actorId), key), 25, false);
  return { scene: kept.scene, label: `Đã dời ${key === "start" ? "" : "chỗ tới của "}${nameOfActor(actor)}${tail(kept.loose, kept.gone)}` };
}

/** Đổi tư thế ở một điểm. Các điểm sau giữ nguyên tư thế đang có */
export function setStopPose(scene: DirectorSceneScript, actorId: string, key: StopKey, pose: CharacterPoseId): { scene: DirectorSceneScript; label: string } {
  const duration = lengthOf(scene);
  const route = routeOf(scene, actorId);
  const i = route.findIndex((s) => s.key === key);
  const put = (actor: ActorConfig, at: StopKey, value: CharacterPoseId): ActorConfig =>
    at === "start" ? { ...actor, pose: value, carried_by: undefined, ...(actor.motion && !actor.motion.movingPose ? { motion: { ...actor.motion, movingPose: actor.pose } } : {}) }
    : at === "motion" ? { ...actor, motion: { ...actor.motion!, endPose: value } }
    : withAction(actor, at, { toPose: value });
  let next = patchActor(scene, actorId, put(scene.actors.find((a) => a.id === actorId)!, key, pose));
  const after = route[i + 1];
  if (after && routeOf(next, actorId)[i + 1]?.pose !== after.pose) next = patchActor(next, actorId, put(next.actors.find((a) => a.id === actorId)!, after.key, after.pose));
  let actor = next.actors.find((a) => a.id === actorId)!;
  if (key === "motion") {
    // Đi tới lúc cắt cảnh thì không ai thấy tư thế mới, nên cho tới sớm hơn
    const { startTimeSec = 0, endTimeSec = duration } = actor.motion!;
    if (endTimeSec > duration - TO_POSE) actor = { ...actor, motion: { ...actor.motion!, endTimeSec: Math.min(endTimeSec, Math.max(startTimeSec + 0.8, down(duration - TO_POSE))) } };
  } else if (typeof key === "number") actor = fitWalk(actor, key, duration);
  if (key !== "start") {
    const stale = posturesAt(actor, route[i], after);
    if (stale.length) actor = { ...actor, actions: actor.actions!.filter((a) => !stale.includes(a)) };
  }
  return { scene: patchActor(next, actorId, actor), label: `Đã đổi tư thế của ${nameOfActor(actor)} ${key === "start" ? "lúc đầu" : "khi tới nơi"}` };
}

/** Đổi dáng trong lúc đi tới một điểm. Không đụng tới tư thế ở hai đầu */
export function setTravel(scene: DirectorSceneScript, actorId: string, key: StopKey, id: string): { scene: DirectorSceneScript; label: string } {
  let actor = scene.actors.find((a) => a.id === actorId)!;
  const gait = MOVES[id as ActorActionId] ? (id as ActorActionId) : undefined;
  if (key === "motion") {
    const motion = actor.motion!;
    const autoFaceTarget = gait === "back_away" ? false : motion.gait === "back_away" ? true : motion.autoFaceTarget;
    actor = { ...actor, motion: { ...motion, autoFaceTarget, movingPose: gait ? MOVES[gait]!.pose : (id as CharacterPoseId), gait: gait === "walk" || gait === "run" ? undefined : gait } };
  } else if (typeof key === "number") {
    actor = withAction(actor, key, gait ? { do: gait, movingPose: undefined } : { do: "walk", movingPose: id as CharacterPoseId });
    const fitted = fitWalk(actor, key, lengthOf(scene));
    // Chọn đi bộ thì giữ đi bộ, dù không kịp tới nơi: trên hình đã có dòng báo
    if (!gait || fitted.actions![key].do === gait) actor = fitted;
  }
  return { scene: patchActor(scene, actorId, actor), label: `Đã đổi dáng lúc đi của ${nameOfActor(actor)}` };
}

/** Kéo thẳng người tại giây đang xem: đang đứng ở điểm nào thì dời điểm đó, đang đi giữa đường thì dời chỗ sắp tới */
export function stopAt(scene: DirectorSceneScript, actorId: string, time: number): Stop | undefined {
  return routeOf(scene, actorId).filter((s) => s.key === "start" || s.from < time).at(-1);
}
/** Đường bay của người trên không: chỗ đầu cảnh và chỗ bay tới. Rỗng khi người này đi trên đất */
export function flightOf(scene: DirectorSceneScript, actorId: string): Stop[] {
  const actor = scene.actors.find((a) => a.id === actorId);
  if (!actor || actor.carried_by || canWalk(actor)) return [];
  const stops: Stop[] = [{ key: "start", ...getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY), from: 0, to: 0, pose: actor.pose }];
  const leg = actor.motion && legsOf(actor, lengthOf(scene)).find((l) => !l.action);
  if (leg) stops.push({ key: "motion", ...leg.to, from: leg.start, to: leg.end, pose: leg.rest });
  return stops;
}

/** Đang nhìn thấy người bay ở điểm nào. Đang bay giữa đường thì là "all": kéo lúc này dời cả đường bay, để người nằm đúng chỗ thả tay */
export function flightAt(scene: DirectorSceneScript, actorId: string, time: number): "start" | "motion" | "all" {
  const goal = flightOf(scene, actorId)[1];
  return !goal || time <= goal.from ? "start" : time >= goal.to ? "motion" : "all";
}

/** Dời người bay đi `dx`, `dy` điểm ảnh sân khấu, cả ngang lẫn cao thấp */
export function moveFlight(scene: DirectorSceneScript, actorId: string, part: "start" | "motion" | "all", dx: number, dy: number): { scene: DirectorSceneScript; label: string } {
  const actor = scene.actors.find((a) => a.id === actorId)!;
  const { allowedSlots } = getAllowedSlotsForActor(actor);
  const patch: Partial<ActorConfig> = {};
  for (const stop of flightOf(scene, actorId)) {
    if (part !== "all" && part !== stop.key) continue;
    const to = coordsToSlotAssignment(stop.x + dx, stop.y + dy, allowedSlots);
    if (stop.key === "start") Object.assign(patch, to);
    else patch.motion = { ...actor.motion!, targetSlot: to.slot, targetOffsetX: to.offsetX, targetOffsetY: to.offsetY };
  }
  return { scene: patchActor(scene, actorId, patch), label: `Đã dời ${part === "all" ? "cả đường bay của " : part === "motion" ? "chỗ bay tới của " : ""}${nameOfActor(actor)}` };
}

/** Người đang ở đâu trên phim lúc này */
export function whereIs(scene: DirectorSceneScript, actorId: string, time: number): number {
  const actor = settleScene(scene).actors.find((a) => a.id === actorId)!;
  return evaluateActorAtTime(actor, time, lengthOf(scene)).groundCoords.x;
}
