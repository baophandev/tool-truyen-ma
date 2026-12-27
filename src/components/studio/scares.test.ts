import assert from "node:assert/strict";
import { DEFAULT_HORROR_SCENES } from "../../engine/defaultScenes";
import { propStateAt, roomLightAt } from "../../engine/sceneEvents";
import type { DirectorSceneScript } from "../../engine/types";
import { lengthOf, sfxOf, shotsOf } from "./edits";
import { addScare, GHOSTS, SCARE_IDS, SCARES, scareSpan, whyNotScare } from "./scares";

const room = {
  scene_id: "p", duration_sec: 12, theme: "modern_indoor", lighting: { sky_preset: "foggy_night", fog_density: 0 }, dialogue: "Lan đứng một mình trong phòng.", details: [{ id: "do_1", asset_id: "item_oil_lamp", slot: "mid_right", scale: 1 }],
  environment_items: [{ asset_id: "structure_wooden_latch_door", slot: "far_right", scale: 1 }],
  actors: [{ id: "lan", base: "female_adult", face: "face_calm", pose: "pose_standing", facing: "right", slot: "center", scale: 1, actions: [{ do: "think", atSec: 0.5, lastsSec: 1 }, { do: "sigh", atSec: 4 }, { do: "nod", atSec: 11 }] }],
} as unknown as DirectorSceneScript;
const [ghost] = GHOSTS;

const check = (scene: DirectorSceneScript, name: string) => {
  for (const id of SCARE_IDS) for (const at of [0, 2, lengthOf(scene)]) {
    const why = whyNotScare(scene, id);
    const made = addScare(scene, { id, ghost, victimId: scene.actors[0]?.id, at });
    assert.equal(made === null, why !== "", `${name} ${id}`);
    if (!made) continue;
    const d = lengthOf(scene);
    const { from, until, peak } = scareSpan(scene, { id, at });
    assert.ok(from >= 0 && until <= d + 0.01, `${name} ${id}: nằm gọn trong cảnh`);
    for (const a of made.actors) for (const x of a.actions ?? []) assert.ok(x.atSec <= d, `${name} ${id}: động tác ở giây ${x.atSec}`);
    const times = shotsOf(made).map((s) => s.startTimeSec);
    assert.ok(times.every((t, i) => !i || t > times[i - 1]), `${name} ${id}: góc máy đúng thứ tự ${times}`);
    assert.ok(sfxOf(made).length > sfxOf(scene).length);
    if (SCARES[id].ghost) {
      assert.equal(made.actors.filter((a) => a.id === ghost.id).length, 1);
      const seen = (t: number) => propStateAt(made.events, [ghost.id], t).opacity;
      assert.equal(seen(from), 0, `${name} ${id}: lúc đầu chưa thấy ma`);
      assert.ok(seen(peak) > 0.6, `${name} ${id}: lúc cao trào phải thấy ma`);
      // Dùng thêm lần nữa thì vẫn một con ma
      assert.equal(addScare(made, { id, ghost, victimId: scene.actors[0]?.id, at })!.actors.length, made.actors.length);
    }
    if (id === "behind" || id === "face") assert.equal(roomLightAt(made.events, peak, false).dark, 0, `${name} ${id}: đèn đã sáng lại`);
  }
};
check(room, "phòng");
check({ ...room, duration_sec: 3, actors: [{ ...room.actors[0], actions: undefined }] }, "cảnh ngắn");
DEFAULT_HORROR_SCENES.forEach((s) => check(s, s.scene_id));

const made = addScare(room, { id: "behind", ghost, victimId: "lan", at: 3 })!;
const lan = made.actors[0].actions!.map((a) => a.do);
assert.ok(lan.includes("think") && lan.includes("nod") && !lan.includes("sigh"), "chỉ việc rơi vào lúc dọa mới nhường chỗ");
assert.ok(whyNotScare({ ...room, environment_items: [] }, "door"));
console.log("scares: đạt");
