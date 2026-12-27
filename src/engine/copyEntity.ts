import { surfacesOf } from "./contacts";
import { hangScene } from "./hangings";
import { getSlotCoordinates } from "./layoutRouter";
import { getSlotType } from "./placementRules";
import { placeOf } from "./places";
import { patchActor, type SceneEntity } from "./sceneEdits";
import { frozenAt } from "./splitScene";
import type { ActorConfig, DetailItemConfig, DirectorSceneScript } from "./types";

/**
 * CHÉP MỘT NGƯỜI, MỘT MÓN SANG CẢNH KHÁC
 * Đứng đúng chỗ đó, to đúng cỡ đó, mặc đúng bộ đó. Động tác và đường đi thì không chép, vì mỗi cảnh một lời kể.
 */

/** Vì sao cảnh `to` không nhận được món này. "" là nhận được */
export function whyNot(from: DirectorSceneScript, entity: SceneEntity, to: DirectorSceneScript): string {
  if (to.footage) return "Cảnh dùng video, ảnh của bạn";
  const flat = (s: DirectorSceneScript) => s.perspective === "tabletop_topdown";
  if (flat(to) !== flat(from)) return flat(to) ? "Cảnh nhìn xuống mặt bàn" : "Cảnh thường, không có mặt bàn nhìn từ trên";
  if ((placeOf(to) === "car") !== (placeOf(from) === "car")) return placeOf(to) === "car" ? "Cảnh trong ô tô" : "Cảnh ngoài ô tô";
  return entity.type === "tabletop_prop" && !to.tabletop_config ? "Cảnh chưa có mặt bàn" : "";
}
/** Cảnh `to` đã có người này rồi */
export const alreadyIn = (entity: SceneEntity, to: DirectorSceneScript) => entity.type === "actor" && to.actors.some((a) => a.id === entity.id);

const freeId = (taken: string[]) => {
  let n = taken.length + 1;
  while (taken.includes(`do_${n}`)) n++;
  return `do_${n}`;
};

/** `at`: giây đang xem ở cảnh gốc. Người đang đi thì chép đúng chỗ và tư thế thấy lúc đó */
export function copyEntity(from: DirectorSceneScript, entity: SceneEntity, at: number, to: DirectorSceneScript): DirectorSceneScript {
  if (whyNot(from, entity, to)) return to;
  if (entity.type === "actor") {
    const { actions: _a, motion: _m, speaks: _s, carried_by: _c, ...person } = frozenAt(from, entity.id, at);
    const furniture = to.environment_items.some((e) => e.asset_id === person.interact_with);
    const copy: ActorConfig = { ...person, ...(furniture ? {} : { interact_with: undefined }) };
    const old = to.actors.find((a) => a.id === entity.id);
    if (!old) return { ...to, actors: [...to.actors, copy] };
    return patchActor({ ...to, actors: to.actors.map((a) => (a.id === old.id ? { ...a, carried_by: undefined } : a)) }, old.id, copy);
  }
  if (entity.type === "structure") return { ...to, environment_items: [...to.environment_items, { ...hangScene(from).environment_items[entity.index], by_hand: true }] };
  if (entity.type === "tabletop_prop") {
    const table = to.tabletop_config!;
    return { ...to, tabletop_config: { ...table, props: [...table.props, { ...from.tabletop_config!.props.find((p) => p.id === entity.id)!, id: freeId(table.props.map((p) => p.id)) }] } };
  }
  const item = hangScene(from).details.find((d) => d.id === entity.id)!;
  const copy: DetailItemConfig = { ...item, id: freeId((to.details ?? []).map((d) => d.id)), by_hand: true };
  const spot = getSlotCoordinates(item.slot, item.offsetX, item.offsetY);
  const lies = (s: DirectorSceneScript) => surfacesOf(s).some((t) => t.id !== item.id && Math.abs(t.y - spot.y) < 8 && spot.x > t.x0 - 20 && spot.x < t.x1 + 20);
  // Đang nằm trên bàn mà cảnh kia không có bàn ở đó thì đặt xuống đất, không để lơ lửng
  if (getSlotType(item.slot) === "ground" && (item.offsetY ?? 0) < 0 && lies(from) && !lies(to)) copy.offsetY = 0;
  return { ...to, details: [...(to.details ?? []), copy] };
}
