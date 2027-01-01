import { detailKey, hangScene, isWindowItem, structureKey } from "./hangings";
import type { ActorConfig, ActorMotionConfig, DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig, GroundSlotId, SelectedEntity, SlotId } from "./types";
import { getSlotCoordinates } from "./layoutRouter";
import { GROUND_Y } from "./constants";
import {
  coordsToSlotAssignment, findNearestAllowedSlot, getAllowedSlotsForActor, getAllowedSlotsForDetail, getAllowedSlotsForStructure, getSlotType, isAirPose, isSlotAllowed, supportsVerticalOffset,
} from "./placementRules";

/**
 * SỬA MỘT MÓN TRONG CẢNH
 * Mỗi hàm nhận một cảnh, trả về cảnh mới và giữ cho món đó không rơi vào chỗ bị cấm.
 */

/** Đổi tư thế từ đứng sang bay (hoặc ngược lại) thì chỗ đứng và đích đến tự dời theo */
export function patchActor(scene: DirectorSceneScript, actorId: string, updates: Partial<ActorConfig>): DirectorSceneScript {
  const actors = scene.actors.map((ac) => {
    if (ac.id !== actorId) return ac;
    const merged: ActorConfig = { ...ac, ...updates };
    if (updates.pose !== undefined || updates.base !== undefined) {
      const { allowedSlots } = getAllowedSlotsForActor(merged);
      if (!isSlotAllowed(merged.slot, allowedSlots)) {
        const at = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
        Object.assign(merged, { slot: findNearestAllowedSlot(at.x, at.y, allowedSlots).slot.id, offsetX: 0, offsetY: 0 });
      }
      if (merged.motion) {
        const motion: ActorMotionConfig = { ...merged.motion };
        if (!isSlotAllowed(motion.targetSlot, allowedSlots)) {
          const at = getSlotCoordinates(motion.targetSlot, motion.targetOffsetX, motion.targetOffsetY);
          Object.assign(motion, { targetSlot: findNearestAllowedSlot(at.x, at.y, allowedSlots).slot.id, targetOffsetX: 0, targetOffsetY: 0 });
        }
        if (motion.targetOffsetY && !supportsVerticalOffset(merged.pose, merged.interact_with) && !supportsVerticalOffset(motion.movingPose, merged.interact_with)) motion.targetOffsetY = 0;
        if (motion.movingPose && isAirPose(motion.movingPose) !== isAirPose(merged.pose)) motion.movingPose = isAirPose(merged.pose) ? "pose_floating" : "pose_walking";
        if (motion.endPose && isAirPose(motion.endPose) !== isAirPose(merged.pose)) delete motion.endPose;
        merged.motion = motion;
      }
    }
    if (merged.offsetY && !supportsVerticalOffset(merged.pose, merged.interact_with)) merged.offsetY = 0;
    return merged;
  });
  return { ...scene, actors };
}

/** Người dùng dời món đồ, tự chọn hoặc đổi cỡ một cửa sổ: từ nay chỗ của nó là chủ ý, lúc vẽ không tự xếp lại nữa */
const isOwnChoice = (old: string | undefined, u: { slot?: unknown; offsetX?: unknown; offsetY?: unknown; scale?: unknown; asset_id?: string }) =>
  u.slot !== undefined || u.offsetX !== undefined || u.offsetY !== undefined || (u.asset_id !== undefined && isWindowItem(u.asset_id)) || (u.scale !== undefined && isWindowItem(old ?? ""));

export function patchStructure(scene: DirectorSceneScript, index: number, updates: Partial<EnvironmentItemConfig>): DirectorSceneScript {
  const own = isOwnChoice(scene.environment_items[index]?.asset_id, updates);
  const hung = own ? hangScene(scene) : undefined;
  const environment_items = scene.environment_items.map((item, i) => {
    if (i !== index) return item;
    // Bắt đầu từ chỗ đang thấy trên hình, để món đồ không nhảy về chỗ cũ
    const from = hung && !hung.gone.has(structureKey(i)) ? hung.environment_items[i] : item;
    const merged: EnvironmentItemConfig = { ...from, ...updates, ...(own ? { by_hand: true } : {}) };
    const { allowedSlots } = getAllowedSlotsForStructure(merged.asset_id);
    if (updates.asset_id !== undefined && !isSlotAllowed(merged.slot, allowedSlots)) {
      const at = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
      Object.assign(merged, { slot: findNearestAllowedSlot(at.x, at.y, allowedSlots).slot.id as GroundSlotId, offsetX: 0, offsetY: 0 });
    }
    return merged;
  });
  return { ...scene, environment_items };
}

export function patchDetail(scene: DirectorSceneScript, detailId: string, updates: Partial<DetailItemConfig>): DirectorSceneScript {
  const own = isOwnChoice(scene.details?.find((d) => d.id === detailId)?.asset_id, updates);
  const hung = own ? hangScene(scene) : undefined;
  const details = (scene.details ?? []).map((dt, i) => {
    if (dt.id !== detailId) return dt;
    const from = hung && !hung.gone.has(detailKey(dt.id)) ? hung.details[i] : dt;
    const merged: DetailItemConfig = { ...from, ...updates, ...(own ? { by_hand: true } : {}) };
    const { allowedSlots } = getAllowedSlotsForDetail(merged.asset_id);
    if (updates.asset_id !== undefined && !isSlotAllowed(merged.slot, allowedSlots)) {
      const at = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
      Object.assign(merged, { slot: findNearestAllowedSlot(at.x, at.y, allowedSlots).slot.id, offsetX: 0, offsetY: 0 });
    }
    // Trên mặt đất thì offsetY là độ cao của mặt bàn, mặt kệ. Không có chuyện lún xuống đất
    if (getSlotType(merged.slot) === "ground" && (merged.offsetY ?? 0) > 0) merged.offsetY = 0;
    return merged;
  });
  return { ...scene, details };
}

/** Cảnh dài 1 tới 60 giây. Động tác, sự kiện nằm ngoài cảnh thì được kéo vào trong */
export function setSceneDuration(scene: DirectorSceneScript, seconds: number): DirectorSceneScript {
  if (Number.isNaN(seconds)) return scene;
  const length = Math.max(1, Math.min(60, Math.round(seconds * 2) / 2));
  const fit = <T extends { atSec: number }>(list: T[] | undefined) => list?.map((x) => (x.atSec > length - 0.3 ? { ...x, atSec: Math.max(0, length - 0.3) } : x));
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const actors = scene.actors.map((raw) => {
    const ac = raw.actions ? { ...raw, actions: fit(raw.actions) } : raw;
    if (!ac.motion) return ac;
    const start = Math.min(ac.motion.startTimeSec ?? 0, Math.max(0, length - 0.5));
    const end = Math.min(length, Math.max(start + 0.3, ac.motion.endTimeSec ?? length));
    return { ...ac, motion: { ...ac.motion, startTimeSec: tenth(start), endTimeSec: tenth(end) } };
  });
  return { ...scene, duration_sec: length, actors, ...(scene.events ? { events: fit(scene.events) } : {}), ...(scene.notes ? { notes: fit(scene.notes) } : {}), ...(scene.car?.events ? { car: { ...scene.car, events: fit(scene.car.events) } } : {}) };
}

/** Đặt một người, một món đồ vào điểm (x, y) trên sân khấu, ở nguyên loại chỗ đang ở: mặt đất hoặc trên không */
export function placeEntity(scene: DirectorSceneScript, entity: SceneEntity, x: number, y: number): DirectorSceneScript {
  if (entity.type === "tabletop_prop") {
    const table = scene.tabletop_config;
    return table ? { ...scene, tabletop_config: { ...table, props: table.props.map((p) => (p.id === entity.id ? { ...p, x: Math.round(x), y: Math.round(y) } : p)) } } : scene;
  }
  const item = whereEntity(scene, entity);
  if (!item) return scene;
  const { allowedSlots } = entity.type === "actor" ? getAllowedSlotsForActor(scene.actors.find((a) => a.id === entity.id)!) : entity.type === "structure" ? getAllowedSlotsForStructure(scene.environment_items[entity.index].asset_id) : getAllowedSlotsForDetail(scene.details!.find((d) => d.id === entity.id)!.asset_id);
  const ground = getSlotType(item.slot) === "ground";
  const to = coordsToSlotAssignment(x, ground ? GROUND_Y : y, allowedSlots.filter((s) => (getSlotType(s) === "ground") === ground));
  const patch = { slot: to.slot, offsetX: to.offsetX, offsetY: ground ? Math.min(0, Math.round(y - GROUND_Y)) : to.offsetY };
  if (entity.type === "actor") return patchActor(scene, entity.id, patch);
  return entity.type === "structure" ? patchStructure(scene, entity.index, { ...patch, slot: patch.slot as GroundSlotId }) : patchDetail(scene, entity.id, patch);
}
/** Món này đang ở đâu trên hình, đồ treo tường thì tính cả chỗ công cụ tự xếp */
export function whereEntity(scene: DirectorSceneScript, entity: SceneEntity): { slot: SlotId; x: number; y: number } | null {
  if (entity.type === "tabletop_prop") {
    const p = scene.tabletop_config?.props.find((o) => o.id === entity.id);
    return p ? { slot: "center", x: p.x, y: p.y } : null;
  }
  const item = entity.type === "actor" ? scene.actors.find((a) => a.id === entity.id) : entity.type === "structure" ? hangScene(scene).environment_items[entity.index] : hangScene(scene).details.find((d) => d.id === entity.id);
  return item ? { slot: item.slot, ...getSlotCoordinates(item.slot, item.offsetX, item.offsetY) } : null;
}

export type SceneEntity = Exclude<SelectedEntity, null>;
export const sameEntity = (a: SelectedEntity, b: SelectedEntity) =>
  a !== null && b !== null && a.type === b.type && (a.type === "structure" ? a.index === (b as typeof a).index : a.id === (b as typeof a).id);

/** Mọi món trong cảnh, từ lớp dưới cùng lên lớp trên cùng. Giá trị mặc định giống lúc vẽ (SceneRenderer) */
export function layersOf(scene: DirectorSceneScript): { entity: SceneEntity; z: number }[] {
  return [
    ...scene.environment_items.map((s, index) => ({ entity: { type: "structure" as const, index }, z: s.zIndex ?? 10 + index * 0.05 })),
    ...scene.actors.map((a, i) => ({ entity: { type: "actor" as const, id: a.id }, z: a.zIndex ?? 20 + i * 0.05 })),
    ...(scene.details ?? []).map((d, i) => ({ entity: { type: "detail" as const, id: d.id }, z: d.zIndex ?? 30 + i * 0.05 })),
  ].sort((a, b) => a.z - b.z);
}

export function patchEntity(scene: DirectorSceneScript, entity: SceneEntity, updates: { zIndex?: number; scale?: number }): DirectorSceneScript {
  if (entity.type === "actor") return patchActor(scene, entity.id, updates);
  if (entity.type === "structure") return patchStructure(scene, entity.index, updates);
  if (entity.type === "detail") return patchDetail(scene, entity.id, updates);
  const table = scene.tabletop_config;
  return table ? { ...scene, tabletop_config: { ...table, props: table.props.map((p) => (p.id === entity.id ? { ...p, ...updates } : p)) } } : scene;
}

/** Đưa một món ra trước hoặc ra sau món đang nằm kề nó */
export function restack(scene: DirectorSceneScript, entity: SceneEntity, step: 1 | -1): DirectorSceneScript {
  const layers = layersOf(scene);
  const next = layers[layers.findIndex((l) => sameEntity(l.entity, entity)) + step];
  return next ? patchEntity(scene, entity, { zIndex: Math.max(1, Math.round(next.z) + step) }) : scene;
}
