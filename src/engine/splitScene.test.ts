import assert from "node:assert/strict";
import { evaluateCameraAtTime } from "./cameraUtils";
import { propsNow, settleScene } from "./contacts";
import { DEFAULT_HORROR_SCENES } from "./defaultScenes";
import { hangScene } from "./hangings";
import { evaluateActorAtTime } from "./motionUtils";
import { propStateAt, roomLightAt } from "./sceneEvents";
import { cutSpots, nearestCut, splitScene, splitWords } from "./splitScene";
import type { DirectorSceneScript } from "./types";

/** Hai nửa ghép lại phải ra đúng cảnh cũ: người, đồ, đèn, cửa, máy quay ở mỗi giây đều như trước khi cắt */
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(2)} và ${b.toFixed(2)}`);

function sameAt(whole: DirectorSceneScript, half: DirectorSceneScript, t: number, u: number, name: string) {
  const [w, h] = [settleScene(whole), settleScene(half)];
  for (const actor of whole.actors) {
    const [a, b] = [w, h].map((s, i) => evaluateActorAtTime(s.actors.find((x) => x.id === actor.id)!, i ? u : t, i ? half.duration_sec! : whole.duration_sec!));
    near(b.groundCoords.x, a.groundCoords.x, 14, `${name}, ${actor.id} giây ${t} đứng ở x`);
    near(b.groundCoords.y, a.groundCoords.y, 14, `${name}, ${actor.id} giây ${t} đứng ở y`);
    assert.equal(b.facing, a.facing, `${name}, ${actor.id} giây ${t} quay mặt`);
  }
  const targets = new Set((whole.events ?? []).map((e) => e.target).filter(Boolean));
  for (const id of targets) {
    const [a, b] = [propStateAt(whole.events, [id], t), propStateAt(half.events, [id], u)];
    for (const k of ["opacity", "dx", "dy", "open"] as const) near(b[k], a[k], k === "dx" || k === "dy" ? 25 : 0.1, `${name}, ${id} giây ${t} ${k}`);
    assert.equal(b.screen, a.screen, `${name}, ${id} giây ${t} màn hình`);
  }
  if (!whole.events?.some((e) => e.do === "flicker" || e.do === "flash")) near(roomLightAt(half.events, u, false).dark, roomLightAt(whole.events, t, false).dark, 0.1, `${name}, độ tối giây ${t}`);
}

const base: DirectorSceneScript = {
  scene_id: "s", title: "Thử", duration_sec: 10, theme: "modern_indoor", lighting: { sky_preset: "foggy_night", fog_density: 0.3 }, environment_items: [], details: [],
  dialogue: "Minh bước vào phòng. Đèn vụt tắt, cậu đứng sững lại. Rồi có tiếng gõ cửa.",
  actors: [{ id: "minh", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "mid_left", scale: 1 }],
} as DirectorSceneScript;
const minh = base.actors[0];
const check = (name: string, scene: DirectorSceneScript, cuts = [2, 3.7, 5, 6.4, 8]) => {
  for (const at of cuts) {
    const halves = splitScene(scene, at, nearestCut(scene, at, true).words, "s_cat_1");
    assert.ok(halves, name);
    const [a, b] = halves!;
    near(a.duration_sec! + b.duration_sec!, scene.duration_sec!, 0.011, `${name}, tổng độ dài`);
    // Bỏ sát chỗ cắt: chân đang bước, tay đang vung thì lệch vài điểm là không thấy
    for (let t = 0.013; t < scene.duration_sec!; t += 0.25) {
      if (Math.abs(t - at) < 0.02) continue;
      if (t < at) sameAt(scene, a, t, t, `${name} cắt ở ${at}, nửa đầu`);
      else sameAt(scene, b, t, t - at, `${name} cắt ở ${at}, nửa sau`);
    }
  }
};

check("đứng yên", base);
check("đi rồi đứng", { ...base, actors: [{ ...minh, motion: { targetSlot: "mid_right", startTimeSec: 1, endTimeSec: 9, easing: "linear", movingPose: "pose_walking" } }] } as DirectorSceneScript);
check("đi bằng động tác", { ...base, actors: [{ ...minh, actions: [{ do: "walk_to", atSec: 0.5, toSlot: "center", lastsSec: 1.4 }, { do: "look_around", atSec: 3 }, { do: "walk_to", atSec: 5.2, toSlot: "mid_left", lastsSec: 1 }] }] } as DirectorSceneScript);
const lamp = { id: "do_1", asset_id: "item_oil_lamp", slot: "mid_right", scale: 1 };
check("đèn và cửa", { ...base, details: [lamp], events: [
  { do: "lights_off", atSec: 2.5 }, { do: "lights_on", atSec: 7 }, { do: "close", target: "structure_door", atSec: 4 }, { do: "show", target: "do_1", atSec: 5.5 }, { do: "move", target: "do_1", atSec: 6, lastsSec: 1.2, toOffsetX: 200 },
] } as unknown as DirectorSceneScript);

// Mọi cảnh mẫu, cắt ở giữa
for (const s of DEFAULT_HORROR_SCENES) {
  const d = s.duration_sec || 6;
  const halves = splitScene(s, d / 2, 0, "x_cat_1");
  assert.ok(halves, s.scene_id);
  const [, b] = halves!;
  const names = s.actors.map((a) => a.id);
  assert.deepEqual(b.actors.map((a) => a.id), names);
}

// Máy quay: nửa sau mở ra ở đúng khung hình nửa trước vừa dừng
const filmed = { ...base, camera: { shot: "wide", keyframes: [{ startTimeSec: 0, shot: "wide", motion: { type: "push_in", intensity: 0.8, startTimeSec: 0, endTimeSec: 6 } }, { startTimeSec: 6, shot: "medium", target_actor_id: "minh" }] } } as unknown as DirectorSceneScript;
for (const at of [2, 4.4, 7]) {
  const [a, b] = splitScene(filmed, at, 0, "s2")!;
  const view = (s: DirectorSceneScript, t: number) => evaluateCameraAtTime(s.camera, s.actors, t, s.duration_sec!);
  const [whole, start, end] = [view(filmed, at), view(b, 0), view(a, at)];
  near(start.zoom, whole.zoom, 0.02, `máy quay, đầu nửa sau, cắt ở ${at}`);
  near(end.zoom, whole.zoom, 0.02, `máy quay, cuối nửa trước, cắt ở ${at}`);
  near(view(b, 1).zoom, view(filmed, at + 1).zoom, 0.02, `máy quay, nửa sau đi tiếp, cắt ở ${at}`);
}

// Cầm đồ: đã nhặt thì cảnh sau vẫn cầm, và chỗ cũ không còn món đó
const picked = { ...base, details: [{ ...lamp, slot: "center" }], actors: [{ ...minh, slot: "center", offsetX: -60, actions: [{ do: "pick_up", on: "do_1", atSec: 1 }] }] } as unknown as DirectorSceneScript;
const settled = settleScene(picked);
const [, later] = splitScene(picked, 6, 0, "s2")!;
const laterSettled = settleScene(later);
const lying = (now: ReturnType<typeof propsNow>) => now.details.filter((d) => !now.hidden.has(d.id)).length;
assert.equal(lying(propsNow(settled, hangScene(picked).details, 8, 10)), 0);
assert.equal(lying(propsNow(laterSettled, hangScene(later).details, 2, 4)), 0, "món đã nhặt không còn nằm ở chỗ cũ");
assert.equal(later.actors[0].heldItem, "item_oil_lamp", "món đã nhặt vẫn ở trên tay");

// Tiếng động, lời kể
const loud = { ...base, audio: { sfx: [{ id: "sfx_wooden_knock", atTimeSec: 8 }, { id: "sfx_heartbeat_fast", atTimeSec: 3, durationSec: 4 }] } } as unknown as DirectorSceneScript;
const [la, lb] = splitScene(loud, 5, 4, "s2")!;
assert.deepEqual(la.audio!.sfx!.map((c) => c.id), ["sfx_heartbeat_fast"]);
assert.deepEqual(lb.audio!.sfx!.map((c) => [c.id, c.atTimeSec]).sort(), [["sfx_heartbeat_fast", 0], ["sfx_wooden_knock", 3]]);
assert.equal(la.dialogue, "Minh bước vào phòng.");
assert.equal(`${la.dialogue} ${lb.dialogue}`, base.dialogue);
assert.deepEqual(splitWords("Một, hai - ba.", 2), ["Một, hai -", "ba."]);
assert.equal(cutSpots(base).length, 15);
assert.equal(nearestCut(base, cutSpots(base)[3].at + 0.2, false).words, 4, "hút về cuối câu");
assert.equal(splitScene(base, 0.5, 0, "s2"), null);

console.log("splitScene: đạt");
