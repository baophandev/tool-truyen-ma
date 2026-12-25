import type { ActorConfig, CameraKeyframe, DirectorCameraConfig, DirectorSceneScript, SceneEvent, SlotId } from "../../engine/types";
import { actionName, compileActing, MOVES, POSTURES } from "../../engine/acting";
import { loadStoredNamedCharacters } from "../../engine/characterPresets";
import { getSlotCoordinates } from "../../engine/layoutRouter";
import { evaluateActorAtTime } from "../../engine/motionUtils";
import { DETAIL_RULES, STRUCTURE_RULES } from "../../engine/placementRules";
import { TABLETOP_PROP_CATALOG } from "../../engine/graphics/TabletopLayer";
import { patchActor, type SceneEntity } from "../../engine/sceneEdits";

/** Thứ đang chọn trên màn hình Sửa cảnh */
export type Selection =
  | { kind: "scene" }
  | { kind: "line" }
  | { kind: "entity"; entity: SceneEntity }
  | { kind: "shot"; index: number }
  | { kind: "action"; actorId: string; index: number }
  | { kind: "motion"; actorId: string }
  | { kind: "event"; index: number };

/** Đổi cảnh, kèm tên việc vừa làm để hiện cạnh nút Hoàn tác */
export type Change = (scene: DirectorSceneScript, label: string) => void;

export const lengthOf = (scene: DirectorSceneScript) => scene.duration_sec || 6;
export const tenth = (n: number) => Math.round(n * 10) / 10;
export const seconds = (n: number) => `${tenth(n).toLocaleString("vi-VN")} giây`;

/* ---------- Tên để đọc ---------- */
export function nameOfActor(actor: ActorConfig): string {
  if (actor.name) return actor.name;
  const known = loadStoredNamedCharacters().find((c) => c.id === actor.id)?.name;
  return known?.replace(/\s*\(.*$/, "") || actor.id.replace(/^actor_(?=\d)/, "Người ").replace(/^char_/, "").replace(/_/g, " ").replace(/(^| )\p{L}/gu, (c) => c.toUpperCase());
}
/** "Trần Khải Minh" thành "Minh" cho vừa đầu hàng dòng thời gian */
export const shortNameOf = (actor: ActorConfig) => nameOfActor(actor).split(" ").at(-1)!;

export function nameOfEntity(scene: DirectorSceneScript, entity: SceneEntity): string {
  if (entity.type === "structure") {
    const id = scene.environment_items[entity.index]?.asset_id;
    return STRUCTURE_RULES[id]?.name ?? id ?? "";
  }
  if (entity.type === "actor") {
    const actor = scene.actors.find((a) => a.id === entity.id);
    return actor ? nameOfActor(actor) : "";
  }
  if (entity.type === "detail") {
    const id = scene.details?.find((d) => d.id === entity.id)?.asset_id;
    return id ? DETAIL_RULES[id]?.name ?? id : "";
  }
  const id = scene.tabletop_config?.props.find((p) => p.id === entity.id)?.asset_id;
  return TABLETOP_PROP_CATALOG.find((p) => p.id === id)?.name ?? "";
}
/** Mọi thứ mà động tác hoặc sự kiện có thể nhắm vào */
export const targetsIn = (scene: DirectorSceneScript): [id: string, name: string][] => [
  ...(scene.details ?? []).map((d): [string, string] => [d.id, DETAIL_RULES[d.asset_id]?.name ?? d.id]),
  ...[...new Set(scene.environment_items.map((e) => e.asset_id))].map((id): [string, string] => [id, STRUCTURE_RULES[id]?.name ?? id]),
  ...scene.actors.map((a): [string, string] => [a.id, nameOfActor(a)]),
  ...(scene.tabletop_config?.props ?? []).map((p): [string, string] => [p.id, TABLETOP_PROP_CATALOG.find((m) => m.id === p.asset_id)?.name ?? p.id]),
];

/** Món này còn trong cảnh không. Hoàn tác hoặc xoá có thể làm nó biến mất */
export function stillThere(scene: DirectorSceneScript, sel: Selection): boolean {
  if (sel.kind === "shot") return sel.index < shotsOf(scene).length;
  if (sel.kind === "event") return sel.index < (scene.events?.length ?? 0);
  if (sel.kind === "action") return Boolean(scene.actors.find((a) => a.id === sel.actorId)?.actions?.[sel.index]);
  if (sel.kind === "motion") return Boolean(scene.actors.find((a) => a.id === sel.actorId)?.motion);
  if (sel.kind === "entity") return nameOfEntity(scene, sel.entity) !== "";
  return true;
}

/* ---------- Góc máy ---------- */
/** Các góc máy theo thứ tự giờ. Cảnh chỉ có một góc thì trả về đúng một mục */
export function shotsOf(scene: DirectorSceneScript): CameraKeyframe[] {
  const { keyframes, ...only } = scene.camera ?? ({ shot: "wide" } as DirectorCameraConfig);
  if (keyframes?.length) return [...keyframes].sort((a, b) => a.startTimeSec - b.startTimeSec);
  return [{ ...only, shot: only.shot ?? "wide", startTimeSec: 0 }];
}
export function withShots(scene: DirectorSceneScript, shots: CameraKeyframe[]): DirectorSceneScript {
  const first = { ...shots[0], startTimeSec: 0 };
  if (shots.length > 1) return { ...scene, camera: { ...scene.camera, shot: first.shot, keyframes: [first, ...shots.slice(1)] } };
  // Còn một góc: bỏ dòng thời gian, đưa góc đó thành góc chung của cảnh, giữ các cài đặt chung về người cầm máy
  const { angle, follow, look_room, foreground, focus } = scene.camera ?? {};
  const { startTimeSec: _s, transition: _t, transitionDurationSec: _d, easing: _e, auto: _a, ...only } = first;
  return { ...scene, camera: scene.camera?.keyframes ? { angle, follow, look_room, foreground, focus, ...only } : only };
}
/** Sửa bằng tay rồi thì không còn là chỗ công cụ tự thêm */
export const patchShot = (scene: DirectorSceneScript, index: number, patch: Partial<CameraKeyframe>) =>
  withShots(scene, shotsOf(scene).map((s, i) => (i === index ? { ...s, ...patch, auto: undefined } : s)));

/** Dời lúc bắt đầu của một góc, chuyển động máy trong hai góc kề nhau co giãn theo */
export function retimeShot(scene: DirectorSceneScript, index: number, at: number): DirectorSceneScript {
  const shots = shotsOf(scene);
  const old = shots[index]?.startTimeSec;
  if (!index || old === undefined) return scene;
  const next = tenth(Math.max(shots[index - 1].startTimeSec + 0.3, Math.min((shots[index + 1]?.startTimeSec ?? lengthOf(scene)) - 0.3, at)));
  const follow = (shot: CameraKeyframe): CameraKeyframe => {
    if (!shot.motion) return shot;
    const move = (t: number | undefined) => (t !== undefined && Math.abs(t - old) < 0.06 ? next : t);
    return { ...shot, motion: { ...shot.motion, startTimeSec: move(shot.motion.startTimeSec), endTimeSec: move(shot.motion.endTimeSec) } };
  };
  return withShots(scene, shots.map((s, i) => (i === index ? follow({ ...s, startTimeSec: next, auto: undefined }) : i === index - 1 ? follow(s) : s)));
}
/** Cắt thêm một góc máy tại giây đang xem */
export function addShot(scene: DirectorSceneScript, at: number): { scene: DirectorSceneScript; index: number } | null {
  const shots = shotsOf(scene);
  const index = shots.filter((s) => s.startTimeSec <= at).length;
  const before = shots[index - 1];
  const start = tenth(at);
  if (start - before.startTimeSec < 0.3 || (shots[index]?.startTimeSec ?? lengthOf(scene)) - start < 0.3) return null;
  const { target_actor_id, target_prop, target_slot } = before;
  const added: CameraKeyframe = { startTimeSec: start, transition: "cut", shot: before.shot === "close_up" ? "medium" : "close_up", target_actor_id, target_prop, target_slot };
  if (!target_actor_id && !target_prop) added.target_actor_id = scene.actors[0]?.id;
  return { scene: withShots(scene, [...shots.slice(0, index), added, ...shots.slice(index)]), index };
}

/* ---------- Động tác, sự kiện ---------- */
export const patchAction = (scene: DirectorSceneScript, actorId: string, index: number, patch: Partial<NonNullable<ActorConfig["actions"]>[number]>) =>
  patchActor(scene, actorId, { actions: scene.actors.find((a) => a.id === actorId)?.actions?.map((x, i) => (i === index ? { ...x, ...patch, auto: undefined } : x)) });
export const patchEvent = (scene: DirectorSceneScript, index: number, patch: Partial<SceneEvent>): DirectorSceneScript => ({
  ...scene, events: scene.events?.map((e, i) => (i === index ? { ...e, ...patch, auto: undefined } : e)),
});

/** Động tác thứ `index` kéo dài tới giây nào */
export function endOfAction(actor: ActorConfig, index: number, duration: number): number {
  const a = actor.actions![index];
  const gesture = compileActing(actor, duration).gestures.find((g) => g.action === a);
  const next = Math.min(duration, ...actor.actions!.filter((b) => b.atSec > a.atSec).map((b) => b.atSec));
  if (gesture) return Math.min(duration, gesture.end);
  if (a.lastsSec) return Math.min(duration, a.atSec + a.lastsSec);
  return POSTURES[a.do] ? Math.min(duration, a.atSec + 1) : next;
}
export const labelOfAction = (scene: DirectorSceneScript, action: NonNullable<ActorConfig["actions"]>[number]) => {
  const target = action.on && action.on !== "none" ? targetsIn(scene).find(([id]) => id === action.on)?.[1] : undefined;
  return target ? `${actionName(action.do)}, ${target}` : actionName(action.do);
};

/* ---------- Kéo người ngay tại giây đang xem ---------- */
/** Kéo người lúc này là dời chỗ nào: chỗ đứng đầu cảnh, đích của đường đi A tới B, hay đích của một lần đi */
export type Anchor = { at: "start" | "motion" | number; slot: SlotId; offsetX?: number; offsetY?: number };
export function anchorOf(scene: DirectorSceneScript, actorId: string, time: number): Anchor | null {
  const actor = scene.actors.find((a) => a.id === actorId);
  if (!actor || actor.carried_by) return null;
  const places: Anchor[] = [{ at: "start", slot: actor.slot, offsetX: actor.offsetX, offsetY: actor.offsetY }];
  if (actor.motion && time > (actor.motion.startTimeSec ?? 0)) places.push({ at: "motion", slot: actor.motion.targetSlot, offsetX: actor.motion.targetOffsetX, offsetY: actor.motion.targetOffsetY });
  actor.actions?.forEach((a, i) => {
    if (MOVES[a.do] && a.do !== "pace" && a.toSlot && a.atSec < time) places.push({ at: i, slot: a.toSlot, offsetX: a.toOffsetX, offsetY: actor.offsetY });
  });
  if (places.length === 1) return places[0];
  const now = evaluateActorAtTime(actor, time, lengthOf(scene)).groundCoords;
  const [from, to] = places.slice(-2);
  const far = (p: Anchor) => Math.abs(getSlotCoordinates(p.slot, p.offsetX, p.offsetY).x - now.x);
  return far(from) < far(to) ? from : to;
}
export function moveActor(scene: DirectorSceneScript, actorId: string, anchor: Anchor, slot: SlotId, offsetX: number, offsetY: number): DirectorSceneScript {
  if (typeof anchor.at === "number") return patchAction(scene, actorId, anchor.at, { toSlot: slot, toOffsetX: offsetX });
  const actor = scene.actors.find((a) => a.id === actorId)!;
  if (anchor.at === "motion") return patchActor(scene, actorId, { motion: { ...actor.motion!, targetSlot: slot, targetOffsetX: offsetX, targetOffsetY: offsetY } });
  return patchActor(scene, actorId, { slot, offsetX, offsetY });
}
