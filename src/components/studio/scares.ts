import type { ActorAction, ActorConfig, AudioSfxCue, CameraKeyframe, DirectorSceneScript, SceneEvent } from "../../engine/types";
import { GROUND_Y } from "../../engine/constants";
import { doorsOf, settleScene } from "../../engine/contacts";
import { evaluateActorAtTime } from "../../engine/motionUtils";
import { coordsToSlotAssignment, getAllowedSlotsForActor, isAirPose } from "../../engine/placementRules";
import { placeOf } from "../../engine/places";
import { whereEntity } from "../../engine/sceneEdits";
import { lengthOf, sfxOf, shotsOf, withSfx, withShots } from "./edits";

/**
 * MẪU CẢNH MA
 * Mỗi mẫu là một màn dọa xếp sẵn: ma hiện lúc nào, đèn, tiếng động, góc máy và người bị dọa làm gì.
 * Dùng xong thì mọi thứ thành động tác, sự kiện, tiếng động thường trên dòng thời gian, sửa tiếp được.
 */
export type ScareId = "behind" | "glide" | "nobody" | "door" | "thing" | "face";
export interface ScareOrder { id: ScareId; ghost: ActorConfig; victimId?: string; thingId?: string; at: number }

/** Từng việc trong màn dọa, giờ tính từ lúc màn bắt đầu */
interface Play {
  ghost?: Partial<ActorConfig> & { x: number; y?: number; to?: { x: number; from: number; until: number } };
  victim?: ActorAction[];
  events?: SceneEvent[];
  sfx?: Omit<AudioSfxCue, "auto">[];
  shots: CameraKeyframe[];
}
interface Stage { victim?: { id: string; x: number; dir: 1 | -1 }; thing?: { id: string; x: number }; ghostId: string }
interface Scare { name: string; tells: string; lasts: number; /** Giây rõ nhất của màn, để vẽ hình mẫu */ peak: number; ghost: boolean; victim: boolean; thing?: "door" | "any"; play: (s: Stage) => Play }

const inside = (x: number) => Math.max(150, Math.min(1770, x));
/** Cách người bị dọa `gap` về một phía. Sát mép sân khấu quá thì sang phía kia */
const beside = (x: number, dir: 1 | -1, gap: number) => (inside(x + dir * gap) === x + dir * gap ? x + dir * gap : inside(x - dir * gap));
const look = (from: number, to: number) => (to < from ? "left" as const : "right" as const);
const BLINK = 0.05;

export const SCARES: Record<ScareId, Scare> = {
  behind: {
    name: "Đèn chớp rồi ma hiện sau lưng", tells: "Đèn chập chờn, tắt phụt. Sáng lại thì ma đã đứng sau lưng.", lasts: 5.2, peak: 3, ghost: true, victim: true,
    play: ({ victim, ghostId }) => {
      const { id, x, dir } = victim!;
      const gx = beside(x, -dir as 1 | -1, 170);
      return {
        ghost: { x: gx, facing: look(gx, x) },
        events: [{ do: "flicker", atSec: 0, lastsSec: 1.4 }, { do: "lights_off", atSec: 1.4 }, { do: "show", target: ghostId, atSec: 1.6, lastsSec: BLINK }, { do: "lights_on", atSec: 2.1 }],
        victim: [{ do: "look_up", atSec: 0.2, lastsSec: 1.4, mood: "suspicious" }, { do: "freeze", atSec: 2, lastsSec: 1.4, mood: "afraid" }, { do: "look_back", atSec: 3.5, lastsSec: 0.8 }, { do: "startle", atSec: 4.2, mood: "shocked" }],
        sfx: [{ id: "sfx_heartbeat_fast", atTimeSec: 0.4, durationSec: 2, volume: 0.6 }, { id: "sfx_shock_sting", atTimeSec: 2.6, volume: 0.8 }],
        shots: [{ startTimeSec: 0, shot: "medium_wide", target_actor_id: id }, { startTimeSec: 2.1, shot: "medium", target_actor_id: id, motion: { type: "push_in", endZoom: 2.3 } }, { startTimeSec: 4.1, shot: "bust", target_actor_id: id, shake: "creepy_tremor" }],
      };
    },
  },
  glide: {
    name: "Bóng ma lướt ngang phía sau", tells: "Một bóng mờ lướt qua sau lưng, người đó chỉ kịp thấy lạnh gáy.", lasts: 5, peak: 2.2, ghost: true, victim: true,
    play: ({ victim, ghostId }) => {
      const { id, x, dir } = victim!;
      const from = inside(x - dir * 620);
      const to = inside(x + dir * 620);
      return {
        ghost: { x: from, y: 690, pose: "pose_floating", facing: look(from, to), opacity: 0.6, zIndex: 15, to: { x: to, from: 0.3, until: 4 } },
        events: [{ do: "show", target: ghostId, atSec: 0.3, lastsSec: 0.6 }, { do: "hide", target: ghostId, atSec: 3.5, lastsSec: 0.5 }],
        victim: [{ do: "freeze", atSec: 1.6, lastsSec: 1.6, mood: "suspicious" }, { do: "shiver", atSec: 3.3, lastsSec: 0.8, mood: "afraid" }, { do: "look_back", atSec: 4.2, lastsSec: 0.8 }],
        sfx: [{ id: "sfx_ghost_whisper", atTimeSec: 0.6, volume: 0.7 }],
        shots: [{ startTimeSec: 0, shot: "medium_wide", target_actor_id: id }, { startTimeSec: 4.1, shot: "close_up", target_actor_id: id }],
      };
    },
  },
  nobody: {
    name: "Quay lại không thấy ai", tells: "Có tiếng chân sau lưng, quay lại thì trống không. Quay lên thì nó đứng ngay trước mặt.", lasts: 7, peak: 5.9, ghost: true, victim: true,
    play: ({ victim, ghostId }) => {
      const { id, x, dir } = victim!;
      const front = beside(x, dir, 170);
      const back = inside(2 * x - front);
      return {
        ghost: { x: back, facing: look(back, x), to: { x: front, from: 3.4, until: 3.6 } },
        events: [{ do: "show", target: ghostId, atSec: 1.2, lastsSec: 0.7 }, { do: "hide", target: ghostId, atSec: 2.6, lastsSec: BLINK }, { do: "show", target: ghostId, atSec: 5.2, lastsSec: BLINK }],
        victim: [{ do: "freeze", atSec: 0.6, lastsSec: 1.7, mood: "suspicious" }, { do: "turn", atSec: 2.5, facing: look(x, back) }, { do: "sigh", atSec: 3.6, lastsSec: 1 }, { do: "turn", atSec: 4.9, facing: look(x, front) }, { do: "startle", atSec: 5.4, mood: "shocked" }],
        sfx: [{ id: "sfx_footstep_wood", atTimeSec: 0, durationSec: 2.2, volume: 0.7 }, { id: "sfx_shock_sting", atTimeSec: 5.2, volume: 0.9 }],
        shots: [{ startTimeSec: 0, shot: "medium", target_actor_id: id }, { startTimeSec: 2.5, shot: "medium_wide", target_actor_id: id }, { startTimeSec: 5.2, shot: "medium", target_actor_id: id, motion: { type: "push_in", endZoom: 2.4 }, shake: "creepy_tremor" }],
      };
    },
  },
  face: {
    name: "Mất điện, ma sát mặt", tells: "Đèn tắt ngúm. Bật lại thì khuôn mặt ma chiếm cả màn hình.", lasts: 5, peak: 3, ghost: true, victim: true,
    play: ({ victim, ghostId }) => {
      const { id, x, dir } = victim!;
      const gx = beside(x, dir, 120);
      return {
        ghost: { x: gx, facing: look(gx, x) },
        events: [{ do: "lights_off", atSec: 0 }, { do: "show", target: ghostId, atSec: 0.8, lastsSec: BLINK }, { do: "lights_on", atSec: 1.9 }],
        victim: [{ do: "look_around", atSec: 0.3, lastsSec: 1.3, mood: "afraid" }, { do: "scream", atSec: 3.3, lastsSec: 1.5, mood: "screaming" }],
        sfx: [{ id: "sfx_heartbeat_fast", atTimeSec: 0.2, durationSec: 1.8, volume: 0.8 }, { id: "sfx_shock_sting", atTimeSec: 2.4, volume: 1 }, { id: "sfx_scream_terror", atTimeSec: 3.3, volume: 0.8 }],
        shots: [{ startTimeSec: 0, shot: "medium_wide", target_actor_id: id }, { startTimeSec: 2, shot: "face", target_actor_id: ghostId, shake: "creepy_tremor" }, { startTimeSec: 3.3, shot: "medium", target_actor_id: id }],
      };
    },
  },
  door: {
    name: "Cửa tự mở, ma đứng ở cửa", tells: "Cánh cửa kẽo kẹt mở ra, không ai đẩy. Rồi có người đứng đó.", lasts: 6, peak: 4.4, ghost: true, victim: false, thing: "door",
    play: ({ victim, thing, ghostId }) => {
      const { id, x } = thing!;
      return {
        ghost: { x: inside(x), facing: victim ? look(x, victim.x) : "left", zIndex: 16 },
        events: [{ do: "open", target: id, atSec: 0.6, lastsSec: 2.2 }, { do: "show", target: ghostId, atSec: 3.4, lastsSec: 0.9 }],
        victim: [{ do: "look_at", on: id, atSec: 0.9, lastsSec: 2.6, mood: "suspicious" }, { do: "recoil", atSec: 4.3, mood: "afraid" }],
        sfx: [{ id: "sfx_door_creak", atTimeSec: 0.6, durationSec: 2.2, volume: 0.9 }, { id: "sfx_ghost_whisper", atTimeSec: 3.4, volume: 0.7 }],
        shots: [{ startTimeSec: 0, shot: "medium_wide", target_prop: id, motion: { type: "push_in", endZoom: 1.8 } }, ...(victim ? [{ startTimeSec: 4.8, shot: "close_up" as const, target_actor_id: victim.id }] : [])],
      };
    },
  },
  thing: {
    name: "Đồ vật tự dịch chuyển", tells: "Một món đồ rung lên rồi tự trượt đi, không ai chạm vào.", lasts: 5.4, peak: 2.6, ghost: false, victim: false, thing: "any",
    play: ({ victim, thing }) => {
      const { id, x } = thing!;
      const by = (victim ? (x < victim.x ? -1 : 1) : x < 960 ? 1 : -1) * 130;
      return {
        events: [{ do: "shake", target: id, atSec: 0.3, lastsSec: 1.1 }, { do: "move", target: id, atSec: 1.7, lastsSec: 1.6, toOffsetX: inside(x + by) - x }],
        victim: [{ do: "look_at", on: id, atSec: 0.8, lastsSec: 2.4, mood: "suspicious" }, { do: "recoil", atSec: 3.6, mood: "afraid" }],
        sfx: [{ id: "sfx_wooden_knock", atTimeSec: 0.3, volume: 0.5 }, { id: "sfx_door_creak", atTimeSec: 1.7, durationSec: 1.6, volume: 0.5 }],
        shots: [{ startTimeSec: 0, shot: "medium", target_prop: id }, ...(victim ? [{ startTimeSec: 3.5, shot: "medium" as const, target_actor_id: victim.id }] : [])],
      };
    },
  },
};
export const SCARE_IDS = Object.keys(SCARES) as ScareId[];

const ghost = (id: string, name: string, look_: Partial<ActorConfig>): ActorConfig => ({ id, name, base: "ghost_wraith", face: "face_weeping_ghost", pose: "pose_standing", facing: "left", slot: "center", offsetX: 0, offsetY: 0, scale: 1, idle: "still", ...look_ }) as ActorConfig;
/** Những con ma có sẵn để chọn */
export const GHOSTS: ActorConfig[] = [
  ghost("ma_bay", "Bóng ma tà áo rách", { base: "ghost_wraith", costume: "outfit_shrouded_cloak", face: "face_glowing_hollow" }),
  ghost("ma_mat_sang", "Ma nữ mắt sáng", { base: "female_adult", costume: "outfit_flowing_ao_dai", face: "face_glowing_hollow" }),
  ghost("ma_toc_dai", "Ma nữ tóc che mặt", { base: "female_adult", costume: "outfit_funeral_white", face: "face_hair_draped_faceless" }),
  ghost("ma_khong_mat", "Oan hồn không mặt", { base: "ghost_faceless_shroud", costume: "outfit_shrouded_cloak", face: "face_faceless" }),
  ghost("ma_tre_em", "Đứa trẻ ma", { base: "creepy_child", costume: "outfit_child_pajamas", face: "face_creepy_smile" }),
  ghost("ma_quy_den", "Quỷ bóng đen", { base: "demon_shadow", costume: "outfit_shrouded_cloak", face: "face_glowing_hollow" }),
];

/** Món nào trong cảnh dùng được cho mẫu này */
export function thingsFor(scene: DirectorSceneScript, id: ScareId): string[] {
  const kind = SCARES[id].thing;
  if (kind === "door") return doorsOf(scene);
  return kind ? [...(scene.details ?? []).map((d) => d.id), ...new Set(scene.environment_items.map((e) => e.asset_id))] : [];
}
/** Vì sao cảnh này chưa dùng được mẫu. "" là dùng được */
export function whyNotScare(scene: DirectorSceneScript, id: ScareId): string {
  if (scene.footage || scene.perspective === "tabletop_topdown" || placeOf(scene) === "car") return "Chỉ dùng được cho cảnh thường, không phải trong ô tô, trên mặt bàn hay đoạn video.";
  if (SCARES[id].victim && !scene.actors.length) return "Cảnh cần có ít nhất một người.";
  if (SCARES[id].thing && !thingsFor(scene, id).length) return SCARES[id].thing === "door" ? "Cảnh chưa có cửa. Thêm một cánh cửa ở mục Cả cảnh, Thêm đồ lớn." : "Cảnh chưa có món đồ nào.";
  return lengthOf(scene) < 2.5 ? "Cảnh ngắn quá, cần ít nhất 2,5 giây." : "";
}

const hundredth = (n: number) => Math.round(n * 100) / 100;
/** Màn dọa chạy từ giây nào tới giây nào. Gần hết cảnh thì bắt đầu sớm hơn, cảnh ngắn thì diễn nhanh hơn */
export function scareSpan(scene: DirectorSceneScript, order: Pick<ScareOrder, "id" | "at">): { from: number; until: number; peak: number } {
  const { lasts, peak } = SCARES[order.id];
  const duration = lengthOf(scene);
  const pace = Math.min(1, duration / lasts);
  const from = Math.max(0, Math.min(order.at, duration - lasts * pace));
  return { from: hundredth(from), until: hundredth(from + lasts * pace), peak: hundredth(from + peak * pace) };
}

export function addScare(scene: DirectorSceneScript, order: ScareOrder): DirectorSceneScript | null {
  if (whyNotScare(scene, order.id)) return null;
  const scare = SCARES[order.id];
  const duration = lengthOf(scene);
  const { from, until } = scareSpan(scene, order);
  const pace = (until - from) / scare.lasts;
  const T = (sec: number) => hundredth(from + sec * pace);
  const timed = <E extends { atSec: number; lastsSec?: number }>(e: E): E => ({ ...e, atSec: T(e.atSec), ...(e.lastsSec !== undefined ? { lastsSec: hundredth(Math.max(BLINK, e.lastsSec * pace)) } : {}) });

  const person = scene.actors.find((a) => a.id === order.victimId && a.id !== order.ghost.id);
  // Người đang diễn việc khác trong lúc đó thì việc ấy nhường chỗ
  const calm = person && { ...person, actions: person.actions?.filter((a) => a.atSec < from - 0.05 || a.atSec >= until).map((a) => (a.atSec < from && a.lastsSec && a.atSec + a.lastsSec > from ? { ...a, lastsSec: hundredth(Math.max(0.3, from - a.atSec)) } : a)) };
  const settled = calm && settleScene({ ...scene, actors: scene.actors.map((a) => (a.id === calm.id ? calm : a)) }).actors.find((a) => a.id === calm.id)!;
  const seen = settled && evaluateActorAtTime(settled, T(scare.peak), duration);
  const things = thingsFor(scene, order.id);
  const thingId = things.includes(order.thingId ?? "") ? order.thingId! : things[0];
  const index = scene.environment_items.findIndex((e) => e.asset_id === thingId);
  const spot = thingId ? whereEntity(scene, index >= 0 ? { type: "structure", index } : { type: "detail", id: thingId }) : null;
  const play = scare.play({
    ghostId: order.ghost.id,
    victim: seen && { id: person!.id, x: seen.groundCoords.x, dir: seen.facing === "left" ? -1 : 1 },
    thing: spot ? { id: thingId, x: spot.x } : undefined,
  });

  let actors = calm ? scene.actors.map((a) => (a.id === calm.id ? { ...calm, actions: [...(calm.actions ?? []), ...(play.victim ?? []).map(timed)].sort((p, q) => p.atSec - q.atSec) } : a)) : scene.actors;
  if (play.ghost) {
    const { x, y, to, ...changes } = play.ghost;
    const { actions: _a, motion: _m, speaks: _s, carried_by: _c, interact_with: _i, ...body } = order.ghost;
    const it: ActorConfig = { ...body, pose: "pose_standing", ...changes, idle: "still", actions: [] };
    const { allowedSlots } = getAllowedSlotsForActor(it);
    const at = (px: number) => coordsToSlotAssignment(px, isAirPose(it.pose) ? y ?? 600 : GROUND_Y, allowedSlots);
    Object.assign(it, at(x));
    if (to) {
      const goal = at(to.x);
      it.motion = { targetSlot: goal.slot, targetOffsetX: goal.offsetX, targetOffsetY: goal.offsetY, movingPose: it.pose, startTimeSec: T(to.from), endTimeSec: T(to.until), easing: "linear", autoFaceTarget: true };
    }
    actors = [...actors.filter((a) => a.id !== it.id), it];
  }

  // Đèn của màn dọa thay cho lệnh đèn đang có trong đúng khoảng đó, nếu không thì hai bên giành nhau
  const lights = play.events?.some((e) => !e.target);
  const kept = (scene.events ?? []).filter((e) => e.target !== order.ghost.id && !(lights && !e.target && e.atSec >= from - 0.05 && e.atSec < until));
  const events = [...kept, ...(play.events ?? []).map(timed)].sort((a, b) => a.atSec - b.atSec);

  const shots = shotsOf(scene);
  const live = shots.filter((s) => s.startTimeSec <= until).at(-1)!;
  const { motion: _still, transition: _cut, transitionDurationSec: _d, ...after } = live;
  const next = shots.filter((s) => s.startTimeSec > until);
  const gap = (next[0]?.startTimeSec ?? duration) - until;
  const camera = [
    ...shots.filter((s) => s.startTimeSec < from - 0.3),
    ...play.shots.map((s): CameraKeyframe => ({ ...s, startTimeSec: T(s.startTimeSec), transition: "cut" })),
    ...(gap > 0.8 ? [{ ...after, startTimeSec: until, transition: "cut" as const }] : []),
    ...next,
  ];
  const next_ = withShots({ ...scene, actors, events }, camera);
  return withSfx(next_, [...sfxOf(scene), ...(play.sfx ?? []).map((c) => ({ ...c, atTimeSec: T(c.atTimeSec), ...(c.durationSec ? { durationSec: hundredth(c.durationSec * pace) } : {}) }))].sort((a, b) => a.atTimeSec - b.atTimeSec));
}
