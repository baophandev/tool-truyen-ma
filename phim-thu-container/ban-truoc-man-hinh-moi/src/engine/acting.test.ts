/** Chạy: npx tsx src/engine/acting.test.ts */
import assert from "node:assert/strict";
import { ACTION_IDS } from "./acting";
import { MOOD_IDS, startingMood } from "./silhouette/expression";
import { validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { propStateAt, roomLightAt } from "./sceneEvents";
import { timeOfWords } from "./speechTiming";
import { rescaleSceneToVoiceDuration } from "./ttsService";

const raw = (actor: object, extra: object = {}) => ({
  scene_id: "t", duration_sec: 10, theme: "modern_indoor", environment_items: [], details: [{ id: "tv", asset_id: "detail_cctv_monitor", slot: "center" }],
  actors: [{ id: "a", base: "male_adult", costume: "outfit_motorbike_jacket", face: "face_calm", pose: "pose_sitting", facing: "left", slot: "mid_left", ...actor }],
  dialogue: "Anh ngồi yên một lúc. Rồi anh đứng dậy, với tay tắt đèn.", ...extra,
});

// Chữ đứng sau thì đọc sau, và luôn nằm trong cảnh
const early = timeOfWords("Anh ngồi yên. Rồi anh đứng dậy.", "ngồi yên", 8)!;
const late = timeOfWords("Anh ngồi yên. Rồi anh đứng dậy.", "Đứng dậy", 8)!;
assert.ok(early < late && late < 8);
assert.equal(timeOfWords("Anh ngồi yên.", "chạy", 8), undefined);

// onWords đổi thành giây, đọc lại lần hai không đổi gì nữa
const first = validateDirectorScript(raw({ actions: [{ do: "stand_up", onWords: "đứng dậy" }, { do: "walk", atSec: 7, toSlot: "center" }, { do: "bay_lên", atSec: 1 }] },
  { events: [{ do: "lights_off", onWords: "tắt đèn" }, { do: "screen", atSec: 2, target: "tv", state: "static" }, { do: "open", atSec: 1, target: "không_có" }] }));
const scene = first.normalized!;
assert.deepEqual(scene.actors[0].actions?.map((a) => a.do), ["stand_up", "walk"]);
assert.equal(scene.events?.length, 2);
assert.equal(first.warnings.length, 2, first.warnings.join("\n"));
assert.deepEqual(validateDirectorScript(scene).normalized!.actors[0].actions, scene.actors[0].actions);

// Đi thật sự đổi chỗ, đi xong thì đứng
const start = evaluateActorAtTime(scene.actors[0], 0, 10);
const end = evaluateActorAtTime(scene.actors[0], 9.9, 10);
assert.equal(start.pose, "pose_sitting");
assert.ok(end.groundCoords.x > start.groundCoords.x + 100);

// Sự kiện: trước giờ thì như thường
assert.equal(propStateAt(scene.events, ["tv"], 1).screen, "on");
assert.equal(propStateAt(scene.events, ["tv"], 3).screen, "static");
assert.equal(roomLightAt(scene.events, 0, false).dark, 0);
assert.equal(roomLightAt(scene.events, 9.9, false).dark, 1);

// Lời đọc dài gấp đôi thì mốc giờ dời theo
const slow = rescaleSceneToVoiceDuration(scene, 20);
assert.ok(Math.abs(slow.events![0].atSec / scene.events![0].atSec - slow.duration_sec! / 10) < 0.02);

// Mọi động tác đều qua được khâu kiểm tra
for (const id of ACTION_IDS) {
  const r = validateDirectorScript(raw({ actions: [{ do: id, atSec: 1, toSlot: "center", mood: id === "feel" ? "sad" : undefined }] }));
  assert.equal(r.normalized!.actors[0].actions?.[0]?.do, id);
}

// Tâm trạng, chạm vào đồ vật, cỡ cảnh cận mặt
const felt = validateDirectorScript(raw(
  { mood: "sad", actions: [{ do: "touch", atSec: 1, on: "tv", mood: "afraid" }, { do: "feel", atSec: 3, mood: "không có" }] },
  { camera: { shot: "face", angle: "low", target_actor_id: "a", keyframes: [{ startTimeSec: 0, shot: "face", target_actor_id: "a" }, { startTimeSec: 4, transition: "whip", shot: "hands", target_actor_id: "a", angle: "high" }] } },
)).normalized!;
assert.equal(felt.actors[0].mood, "sad");
assert.equal(felt.actors[0].actions![0].on, "tv");
assert.equal(felt.actors[0].actions!.length, 1);
assert.equal(felt.camera!.angle, "low");
assert.equal(felt.camera!.keyframes![1].shot, "hands");
assert.equal(felt.camera!.keyframes![1].transition, "whip");
assert.equal(startingMood({ face: "face_calm" } as never), "neutral");
for (const mood of MOOD_IDS) assert.equal(validateDirectorScript(raw({ mood })).normalized!.actors[0].mood, mood);
// Đèn chập chờn không được chớp quá 3 lần trong bất kỳ một giây nào
{
  const events = [{ do: "flicker" as const, atSec: 0.37, lastsSec: 6 }];
  const drops: number[] = [];
  let bright = true;
  for (let t = 0; t < 7; t += 1 / 60) {
    const { dark } = roomLightAt(events, t, false);
    if (bright && dark > 0.25) { drops.push(t); bright = false; }
    if (dark < 0.1) bright = true;
  }
  assert.ok(drops.length >= 8, "đèn phải còn chập chờn");
  for (const a of drops) assert.ok(drops.filter((t) => t >= a && t < a + 1).length <= 3, "đèn chớp quá nhanh");
}

console.log("acting: ok");
