import assert from "node:assert/strict";
import { alreadyIn, copyEntity, whyNot } from "./copyEntity";
import { surfacesOf } from "./contacts";
import { GROUND_Y } from "./constants";
import type { DirectorSceneScript } from "./types";

const minh = { id: "minh", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "mid_left", offsetX: 40, scale: 1.2, actions: [{ do: "walk", atSec: 1, toSlot: "mid_right", lastsSec: 2 }] };
const make = (extra: object) => ({ scene_id: "a", duration_sec: 8, theme: "modern_indoor", lighting: { sky_preset: "foggy_night", fog_density: 0 }, dialogue: "", environment_items: [], details: [], actors: [], ...extra }) as unknown as DirectorSceneScript;
const from = make({ actors: [minh], environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center", scale: 1 }] });
const actor = { type: "actor", id: "minh" } as const;

// Người mới: đúng chỗ, đúng cỡ, không mang theo đường đi
const added = copyEntity(from, actor, 0, make({ scene_id: "b" }));
assert.equal(added.actors.length, 1);
assert.deepEqual([added.actors[0].slot, added.actors[0].offsetX, added.actors[0].scale, added.actors[0].actions, added.actors[0].motion], ["mid_left", 40, 1.2, undefined, undefined]);
// Xem ở giây đã tới nơi thì chép chỗ đang thấy
assert.equal(copyEntity(from, actor, 6, make({ scene_id: "b" })).actors[0].slot, "mid_right");
// Đã có người đó: thay quần áo và chỗ đứng, giữ động tác của cảnh kia
const there = make({ actors: [{ ...minh, costume: "outfit_doctor_coat", slot: "far_right", offsetX: 0, actions: [{ do: "cry", atSec: 2 }] }] });
assert.ok(alreadyIn(actor, there));
const changed = copyEntity(from, actor, 0, there);
assert.equal(changed.actors.length, 1);
assert.deepEqual([changed.actors[0].costume, changed.actors[0].slot, changed.actors[0].actions], ["outfit_modern_casual", "mid_left", [{ do: "cry", atSec: 2 }]]);

// Đồ nhỏ trên bàn: cảnh kia không có bàn thì xuống đất, có bàn thì vẫn trên bàn, và không trùng mã
const top = surfacesOf(from)[0];
const lamp = { id: "do_1", asset_id: "item_oil_lamp", slot: "center", offsetX: Math.round((top.x0 + top.x1) / 2 - 960), offsetY: Math.round(top.y - GROUND_Y), scale: 1 };
const withLamp = { ...from, details: [lamp] } as unknown as DirectorSceneScript;
const prop = { type: "detail", id: "do_1" } as const;
assert.equal(copyEntity(withLamp, prop, 0, make({})).details![0].offsetY, 0);
const both = copyEntity(withLamp, prop, 0, withLamp);
assert.equal(both.details![1].offsetY, lamp.offsetY);
assert.notEqual(both.details![1].id, "do_1");
// Đồ lớn
assert.equal(copyEntity(from, { type: "structure", index: 0 }, 0, make({})).environment_items[0].asset_id, "structure_small_wooden_table");
// Cảnh không nhận được
assert.ok(whyNot(from, actor, make({ perspective: "tabletop_topdown" })));
assert.ok(whyNot(from, actor, make({ place: "car" })));
assert.equal(whyNot(from, actor, make({})), "");
console.log("copyEntity: đạt");
