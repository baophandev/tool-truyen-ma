import assert from "node:assert/strict";
import type { ActorConfig, DirectorSceneScript } from "../../engine/types";
import { canWalk, moveStop, routeOf, sendTo } from "./walk";

/** Chạy: npx tsx src/components/studio/walk.test.ts */
const minh: ActorConfig = { id: "minh", name: "Minh", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "far_left", offsetX: 0 };
const sceneWith = (actor: Partial<ActorConfig>, more: Partial<DirectorSceneScript> = {}): DirectorSceneScript =>
  ({ scene_id: "thu", title: "Thử", duration_sec: 8, theme: "rural_graveyard", lighting: { sky_preset: "foggy_night" }, environment_items: [], actors: [{ ...minh, ...actor }], details: [], dialogue: "", ...more }) as DirectorSceneScript;
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} phải gần ${b}`);
const desk = { environment_items: [{ asset_id: "structure_office_desk_files", slot: "mid_left", scale: 1 }] } as Partial<DirectorSceneScript>;

{
  const done = sendTo(sceneWith({}), { actorId: "minh", move: "walk" }, 700, 2)!;
  const [a, b] = routeOf(done.scene, "minh");
  near(b.x, 700, 1, "tới đúng chỗ đã bấm");
  assert.equal(b.from, 2);
  const start = moveStop(done.scene, "minh", "start", 500);
  const route = routeOf(start.scene, "minh");
  near(route[0].x, 500, 1, "kéo A dời chỗ đứng");
  near(route[1].x, 700, 1, "kéo A không đụng tới B");
  assert.notEqual(route[0].x, a.x);
  near(routeOf(moveStop(done.scene, "minh", 0, 1500).scene, "minh")[1].x, 1500, 1, "kéo B dời chỗ tới");
}
{
  // Bấm chỗ rất xa lúc cảnh gần hết: vẫn phải tới nơi trước khi hết cảnh
  const done = sendTo(sceneWith({}), { actorId: "minh", move: "walk" }, 1800, 7)!;
  const b = routeOf(done.scene, "minh")[1];
  near(b.x, 1800, 1, "tới nơi");
  assert.ok(b.to <= 8, `tới nơi ở giây ${b.to}`);
  assert.equal(done.scene.actors[0].actions![0].do, "run");
}
{
  // Đường đi có sẵn kiểu `motion`: hai điểm đều kéo được
  const scene = sceneWith({ motion: { targetSlot: "center", targetOffsetX: 0, startTimeSec: 0.3, endTimeSec: 5 } });
  assert.deepEqual(routeOf(scene, "minh").map((s) => s.key), ["start", "motion"]);
  near(routeOf(moveStop(scene, "minh", "start", 600).scene, "minh")[0].x, 600, 1, "A của motion");
  near(routeOf(moveStop(scene, "minh", "motion", 1300).scene, "minh")[1].x, 1300, 1, "B của motion");
}
{
  // Gõ phím ở bàn sau khi đã đi: công cụ không được kéo người quay về bàn
  const scene = sceneWith({ slot: "mid_left", offsetX: 120, actions: [{ do: "type", atSec: 0 }, { do: "type", atSec: 6 }] }, desk);
  const done = sendTo(scene, { actorId: "minh", move: "walk" }, 1300, 2)!;
  const route = routeOf(done.scene, "minh");
  near(route.at(-1)!.x, 1300, 1, "đứng lại ở chỗ đã bấm");
  assert.match(done.label, /bỏ gõ phím/);
  assert.ok((done.scene.actors[0].actions![0].lastsSec ?? 99) <= 2, "tay rời bàn phím khi bắt đầu đi");
  // Kéo A ra xa bàn thì giữ đúng chỗ kéo
  near(routeOf(moveStop(done.scene, "minh", "start", 1000).scene, "minh")[0].x, 1000, 25, "A giữ đúng chỗ kéo");
}
assert.equal(canWalk({ ...minh, pose: "pose_floating" }), false);
console.log("walk: đạt");
