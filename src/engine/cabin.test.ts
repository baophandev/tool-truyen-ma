import { hangScene } from "./hangings";
import { getSlotCoordinates, validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { settleScene } from "./contacts";
import { poseActor } from "./silhouette/actorPose";
import { SEAT_HIP } from "./cabin";
import type { ActorConfig, DirectorSceneScript } from "./types";

/** Chạy: npx tsx src/engine/cabin.test.ts */
let failed = 0;
const ok = (pass: boolean, name: string) => { if (!pass) { failed++; console.error(`SAI: ${name}`); } };
const A = (id: string, slot: string, more: object = {}) => ({ id, base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_sitting", facing: "right", slot, offsetX: 0, offsetY: 0, scale: 1, ...more });
const scene = (actors: object[], items: object[] = [], more: object = {}) =>
  validateDirectorScript({ scene_id: "s", title: "xe", duration_sec: 6, theme: "vehicle_interior", lighting: { sky_preset: "dim_indoor_night" }, environment_items: items, details: [], actors, dialogue: "", ...more }).normalized as DirectorSceneScript;
const bus = (slot: string, more: object = {}) => ({ asset_id: "bus_interior", slot, ...more });
const xAt = (a: ActorConfig, t: number) => evaluateActorAtTime(a, t, 6).groundCoords.x;
const near = (a: number, b: number, d = 1.5) => Math.abs(a - b) <= d;

const crowd = scene([A("a", "center"), A("b", "center", { base: "female_adult" }), A("c", "center", { base: "creepy_child", facing: "left" }), A("d", "center", { base: "elder_hunched", offsetX: 33 })]);
const cabin = hangScene(crowd).cabin!;
const spots = cabin.actors.map((a) => xAt(a, 2));
ok(new Set(spots.map(Math.round)).size === 4, "bốn người cùng slot ngồi bốn ghế khác nhau");
ok(spots.every((x) => cabin.seats.some((s) => s.taken && near(s.x, x))), "ai ngồi cũng trúng tâm ghế");
ok(cabin.seats.find((s) => near(s.x, spots[2]))!.facing === "left", "ghế quay theo hướng người ngồi");
for (const a of cabin.actors) {
  const st = evaluateActorAtTime(a, 2, 6);
  const p = poseActor(a, st, 2, 6);
  ok(near(800 - (st.groundCoords.y + p.sk.hip.y * p.size), SEAT_HIP, 3), `${a.base}: hông ngang mặt ghế`);
}
ok(xAt(settleScene(crowd).actors[1], 2) === spots[1], "bước đặt tay không kéo người ra khỏi ghế");

const walker = hangScene(scene([A("a", "far_left", { pose: "pose_standing", actions: [{ do: "walk", atSec: 0.2, toSlot: "mid_left", toOffsetX: 60 }, { do: "sit_down", atSec: 4 }] }), A("b", "mid_left")])).cabin!;
ok(xAt(walker.actors[0], 0) === getSlotCoordinates("far_left").x, "lúc còn đứng thì giữ nguyên chỗ");
ok(!near(xAt(walker.actors[0], 5.9), xAt(walker.actors[1], 5.9), 100), "đi tới rồi ngồi thì vào ghế còn trống");

const right = hangScene(scene([A("khach", "mid_right"), A("tai", "mid_right", { name: "Bác tài", pose: "pose_sitting" })], [bus("mid_right")]));
const r = right.cabin!;
ok(r.front === "right" && r.manned && r.actors[1].pose === "pose_driving_car", "bác tài trong truyện ngồi vào ghế lái");
ok(xAt(r.actors[0], 1) < r.cockpit!.x - 150, "khách không ngồi vào buồng lái");
ok(r.seats.every((s) => s.x < r.cockpit!.x), "trước buồng lái không có ghế khách");
const left = hangScene(scene([A("khach", "mid_left")], [bus("mid_left", { driver: "none" })]));
ok(left.cabin!.front === "left" && !left.cabin!.manned && left.environment_items[0].driver === "none" && left.environment_items[0].facing === "left", "đầu xe bên trái, ghế lái trống");
ok(hangScene(scene([A("x", "center", { pose: "pose_driving_car" })])).cabin!.addCockpit, "có người lái mà thiếu buồng lái thì tự vẽ thêm");
ok(!hangScene(scene([A("anh_tai", "center")], [bus("mid_right")])).cabin!.manned, "khách tên Tài không bị bắt lái xe");
ok(hangScene(scene([A("a", "center")], [], { theme: "modern_indoor" })).cabin === undefined, "phòng khác không có ghế xe");
ok(JSON.stringify(crowd).includes("\"seat\"") === false, "không ghi đè JSON");
const turned = hangScene(scene([A("a", "center", { actions: [{ do: "turn", atSec: 2 }] })])).cabin!.actors[0];
ok(evaluateActorAtTime(turned, 4, 6).facing === "right", "ngồi trên ghế thì chỉ ngoái đầu");

console.log(failed ? `${failed} lỗi` : "Ghế xe: đạt hết");
if (failed) throw new Error("cabin.test");
