import assert from "node:assert/strict";
import { settleScene } from "./contacts";
import { drawnFlip } from "./holdPeople";
import { validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { poseActor } from "./silhouette/actorPose";
import { splitScene } from "./splitScene";
import type { DirectorSceneScript } from "./types";

/** Người bị nhấc phải: đứng yên tới lúc tay nắm vào, rời đất, đi liền theo tay, không nhảy hình, và được đặt lại đúng mặt đất. */
const DUR = 10;
const make = (holder: object, who: object, duration = DUR): DirectorSceneScript =>
  validateDirectorScript({
    scene_id: "t", duration_sec: duration, theme: "abandoned_village", environment_items: [], details: [], dialogue: "",
    actors: [
      { id: "to", base: "brute_hulking", costume: "outfit_tattered_tunic", face: "face_calm", pose: "pose_standing", facing: "left", slot: "center", scale: 1.3, ...holder },
      { id: "nho", base: "female_adult", costume: "outfit_tattered_tunic", face: "face_calm", pose: "pose_standing", facing: "right", slot: "mid_left", offsetX: 100, scale: 0.36, ...who },
    ],
  }).normalized!;

function look(s: DirectorSceneScript, t: number) {
  const { actors } = settleScene(s);
  const at = (id: string) => {
    const a = actors.find((x) => x.id === id)!;
    const st = evaluateActorAtTime(a, t, s.duration_sec);
    const p = poseActor(a, st, t, s.duration_sec);
    const side = drawnFlip(st.flip ?? (st.facing === "left" ? -1 : 1));
    const world = (q: { x: number; y: number }) => ({ x: st.groundCoords.x + q.x * side * p.size, y: st.groundCoords.y + q.y * p.size });
    return { st, size: p.size, hand: world(p.sk.handF), chest: world(p.sk.chest) };
  };
  const [big, small] = [at("to"), at("nho")];
  return { big, small, gap: Math.hypot(big.hand.x - small.chest.x, big.hand.y - small.chest.y) / big.size };
}

const lift = [{ do: "lift_person", on: "nho", atSec: 1 }, { do: "shake_person", atSec: 4 }, { do: "put_person", atSec: 6.5 }];
const cases: [string, object, object][] = [
  ["khổng lồ nhấc người bé tí", { actions: lift }, {}],
  ["người nhấc đứng quá xa", { offsetX: 300, actions: lift }, {}],
  ["người nhấc quay lưng lại", { facing: "right", actions: lift }, {}],
  ["người kia đang quỳ", { actions: lift }, { pose: "pose_kneeling" }],
  ["hai người cỡ gần bằng nhau", { scale: 1, actions: lift }, { scale: 0.9 }],
  ["vừa cầm vừa đi", { actions: [lift[0], { do: "walk", atSec: 3.5, toSlot: "far_right", toOffsetX: 0 }, lift[2]] }, {}],
  ["đang cầm mà cười", { actions: [lift[0], { do: "laugh", atSec: 3.5 }, lift[2]] }, {}],
];

for (const [name, holder, who] of cases) {
  const s = make(holder, who);
  const start = look(s, 0.5).small.st.groundCoords;
  assert.equal(start.y, 800, `${name}: chưa bị nhấc thì phải đứng dưới đất`);
  let worst = 0;
  for (let t = 1.8; t < 6.4; t += 0.1) worst = Math.max(worst, look(s, t).gap);
  assert.ok(worst < 60, `${name}: tay cách ngực người bị nhấc ${worst.toFixed(0)} đơn vị, phải dính vào nhau`);
  const up = look(s, 3.2).small.st;
  assert.ok(up.groundCoords.y < 800 - 25, `${name}: chân phải rời đất, đang ở ${up.groundCoords.y}`);
  assert.equal(up.pose, "pose_held");
  let last = look(s, 0.9).small.chest;
  for (let t = 0.95; t < DUR; t += 0.05) {
    const now = look(s, t).small.chest;
    assert.ok(Math.hypot(now.x - last.x, now.y - last.y) < (name === "vừa cầm vừa đi" ? 110 : 60), `${name}: giây ${t.toFixed(2)} người bị nhấc nhảy ${Math.hypot(now.x - last.x, now.y - last.y).toFixed(0)}px`);
    last = now;
  }
  const end = look(s, 9.5).small.st;
  assert.equal(end.groundCoords.y, 800, `${name}: đặt xuống thì phải chạm đất`);
  assert.notEqual(end.pose, "pose_held");
}

// Không ghi lúc đặt xuống thì giữ tới hết cảnh. Ghi từ giây 0 thì mở cảnh đã đang cầm
const kept = make({ actions: [{ do: "lift_person", on: "nho", atSec: 0 }] }, {});
assert.ok(look(kept, 0).small.st.groundCoords.y < 760 && look(kept, 9.9).small.st.groundCoords.y < 760);

// "Nhấc lên" mà chỉ vào người thì cũng là nhấc người
assert.equal(look(make({ actions: [{ do: "pick_up", on: "nho", atSec: 1 }] }, {}), 4).small.st.pose, "pose_held");

// Được thả ra rồi chạy: đi tiếp từ chỗ vừa được đặt
const free = make({ actions: [lift[0], { do: "put_person", atSec: 4 }] }, { actions: [{ do: "run", atSec: 6, toSlot: "far_left", toOffsetX: 0 }] });
assert.ok(Math.abs(look(free, DUR - 0.05).small.st.groundCoords.x - 250) < 5);

// Cắt đôi cảnh lúc đang cầm: nửa sau vẫn đang cầm
const [, half] = splitScene({ ...make({ actions: lift }, {}), dialogue: "Hắn nhấc con bé lên cao rồi nhìn nó rất lâu." }, 5, 5, "t2")!;
assert.equal(look(half, 0.2).small.st.pose, "pose_held");

// Không ghi nhấc ai mà vẩy, hoặc hai người nhấc nhau: không được treo máy
look(make({ actions: [{ do: "shake_person", atSec: 1 }] }, {}), 2);
look(make({ actions: [{ do: "lift_person", on: "nho", atSec: 1 }] }, { actions: [{ do: "lift_person", on: "to", atSec: 1 }] }), 3);

console.log("holdPeople: đạt");
