import assert from "node:assert/strict";
import { settleScene } from "./contacts";
import { validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { poseActor } from "./silhouette/actorPose";
import type { DirectorSceneScript } from "./types";

/**
 * Đo thật: bàn tay cách mặt vật bao nhiêu px lúc động tác đang diễn ra.
 * JSON cố ý đặt sai (xa, gần, quay lưng, bàn to nhỏ, người cao thấp): công cụ vẫn phải cho tay chạm tới.
 */
const TOPS: Record<string, number> = { structure_office_desk_files: 82, structure_small_wooden_table: 75, structure_grocery_counter: 75, dining_table_chairs: 87, hotel_reception_desk: 104 };
const scene = (actor: object, extra: object = {}): DirectorSceneScript =>
  validateDirectorScript({
    scene_id: "t", duration_sec: 10, theme: "modern_indoor", environment_items: [], details: [], dialogue: "",
    actors: [{ id: "a", base: "male_adult", costume: "outfit_motorbike_jacket", face: "face_calm", pose: "pose_standing", facing: "left", slot: "center", ...actor }], ...extra,
  }).normalized!;

function handAt(s: DirectorSceneScript, t: number, id = "a") {
  const { actors } = settleScene(s);
  const a = actors.find((x) => x.id === id)!;
  const st = evaluateActorAtTime(a, t, s.duration_sec);
  const { sk, size } = poseActor(a, st, t, s.duration_sec);
  const side = st.facing === "left" ? -1 : 1;
  return { x: st.groundCoords.x + sk.handF.x * side * size, y: st.groundCoords.y + sk.handF.y * size, size };
}

let worst = 0;
let tried = 0;
for (const [table, top] of Object.entries(TOPS))
  for (const scale of [0.8, 1, 1.3])
    for (const base of ["male_adult", "female_adult", "elder_hunched", "creepy_child", "brute_hulking"])
      for (const offsetX of [-420, -160, -40, 30, 90, 200, 380])
        for (const facing of ["left", "right"])
          for (const doing of ["slam", "type", "write", "search"]) {
            // Trẻ con đứng cạnh quầy cao thì với không tới là đúng
            if (base === "creepy_child" && top * scale > 100) continue;
            const s = scene({ base, offsetX, facing, actions: [{ do: "look_around", atSec: 0.5 }, { do: doing, atSec: 5, lastsSec: 3 }] }, { environment_items: [{ asset_id: table, slot: "center", offsetX: 0, scale }] });
            const h = handAt(s, doing === "slam" ? 5.5 : 6.4);
            const miss = Math.abs(h.y - (800 - top * scale));
            tried++;
            worst = Math.max(worst, miss);
            assert.ok(miss < (doing === "search" ? 20 : 14), `${doing} ${table} x${scale} ${base} ${offsetX} ${facing}: lệch ${miss.toFixed(1)}px`);
            assert.ok(Math.abs(h.x - 960) < 155 * scale, `${doing} ${table} x${scale} ${base} ${offsetX}: tay ra ngoài bàn (${h.x.toFixed(0)})`);
          }
console.log(`contacts: ${tried} trường hợp đặt tay lên bàn, lệch nhiều nhất ${worst.toFixed(1)}px`);

// Gõ cửa từ xa, quay lưng lại cửa
for (const offsetX of [-300, 0, 260, 420]) {
  const s = scene({ offsetX, actions: [{ do: "knock", atSec: 4 }] }, { environment_items: [{ asset_id: "structure_frosted_glass_door", slot: "mid_right", offsetX: 60, scale: 1 }] });
  const { actors, events } = settleScene(s);
  const t = (actors[0].actions!.find((a) => a.do === "knock")!.atSec) + 0.45;
  const h = handAt(s, t);
  assert.ok(h.x > 1380 - 125 && h.x < 1380 + 125, `gõ cửa từ ${offsetX}: tay ở ${h.x.toFixed(0)}`);
  assert.ok(events!.some((e) => e.do === "shake" && e.target === "structure_frosted_glass_door"));
}

// Mở cửa thì cửa mở, cầm lên thì món đồ rời bàn, tắt được bằng "none"
const door = scene({ actions: [{ do: "open_door", atSec: 3 }] }, { environment_items: [{ asset_id: "structure_wooden_latch_door", slot: "mid_right", offsetX: 0, scale: 1 }] });
assert.ok(settleScene(door).events!.some((e) => e.do === "open"));
const take = scene({ actions: [{ do: "reach", atSec: 3, on: "den", hold: "item_oil_lamp" }] }, { environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center", scale: 1 }], details: [{ id: "den", asset_id: "detail_oil_lamp", slot: "center", offsetY: -75 }] });
assert.ok(settleScene(take).tracks.some((k) => k.id === "den" && k.steps.at(-1)?.where === "hand"));
const off = scene({ actions: [{ do: "slam", atSec: 3, on: "none" }] }, { environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center", scale: 1 }] });
assert.equal(settleScene(off).actors[0].actions![0].touch, undefined);
console.log("contacts: ok");
