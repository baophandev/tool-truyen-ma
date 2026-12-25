import assert from "node:assert/strict";
import type { ActorConfig, DirectorSceneScript } from "../../engine/types";
import { evaluateActorAtTime } from "../../engine/motionUtils";
import { canWalk, flightAt, flightOf, moveFlight, moveStop, routeOf, sendTo, setStopPose, setTravel, TO_POSE } from "./walk";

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
const poseAt = (scene: DirectorSceneScript, t: number) => evaluateActorAtTime(scene.actors[0], t, 8).pose;
{
  // Tư thế A khác tư thế B, với cả hai kiểu đường đi
  const byMotion = sceneWith({ motion: { targetSlot: "center", targetOffsetX: 0, startTimeSec: 1, endTimeSec: 8, movingPose: "pose_walking" } });
  const byAction = sendTo(sceneWith({}), { actorId: "minh", move: "walk" }, 700, 1)!.scene;
  for (const [scene, key] of [[byMotion, "motion"], [byAction, 0]] as const) {
    let s = setStopPose(scene, "minh", key, "pose_kneeling").scene;
    s = setStopPose(s, "minh", "start", "pose_squatting").scene;
    assert.deepEqual(routeOf(s, "minh").map((x) => x.pose), ["pose_squatting", "pose_kneeling"]);
    const b = routeOf(s, "minh")[1];
    assert.ok(b.to <= 8 - TO_POSE + 0.01, `còn giờ để thấy tư thế: ${b.to}`);
    assert.equal(poseAt(s, 0), "pose_squatting");
    assert.equal(poseAt(s, b.to - 0.3), "pose_walking");
    assert.equal(poseAt(s, b.to + 0.8), "pose_kneeling");
    // Kéo B ra xa và đổi giờ: tư thế vẫn đi theo lúc tới nơi
    s = moveStop(s, "minh", key, 1100).scene;
    const later = routeOf(s, "minh")[1];
    assert.equal(poseAt(s, Math.min(7.99, later.to + 0.1)), "pose_kneeling");
    // Đổi tư thế B không đụng tới A, và ngược lại B giữ nguyên khi đổi A
    assert.deepEqual(routeOf(setStopPose(s, "minh", key, "pose_holding").scene, "minh").map((x) => x.pose), ["pose_squatting", "pose_holding"]);
  }
  // Ngồi ở B rồi đi tiếp tới C: phải đứng dậy trước, và C không ngồi theo
  let s = setStopPose(sendTo(sceneWith({}), { actorId: "minh", move: "walk" }, 500, 0)!.scene, "minh", 0, "pose_sitting").scene;
  s = sendTo(s, { actorId: "minh", move: "walk" }, 900, 4)!.scene;
  assert.deepEqual(routeOf(s, "minh").map((x) => x.pose), ["pose_standing", "pose_sitting", "pose_standing"]);
  assert.equal(poseAt(s, 3.6), "pose_standing");
  // Lệnh ngồi xuống đã có sẵn lúc tới nơi thì nhường cho tư thế mới chọn
  const first = routeOf(byAction, "minh")[1];
  const sat = { ...byAction, actors: [{ ...byAction.actors[0], actions: [...byAction.actors[0].actions!, { do: "sit_down" as const, atSec: first.to + 0.2 }] }] };
  assert.equal(routeOf(sat, "minh")[1].pose, "pose_sitting");
  assert.equal(poseAt(setStopPose(sat, "minh", 0, "pose_kneeling").scene, 7), "pose_kneeling");
}
{
  // Ba dáng khác nhau: đứng ở A, bò trong lúc đi, quỳ ở B. Cả hai loại đoạn đi cho cùng kết quả
  const byMotion = sceneWith({ motion: { targetSlot: "center", targetOffsetX: 0, startTimeSec: 1, endTimeSec: 5, movingPose: "pose_walking" } });
  const byAction = sendTo(sceneWith({}), { actorId: "minh", move: "walk" }, 700, 1)!.scene;
  for (const [scene, key] of [[byMotion, "motion"], [byAction, 0]] as const) {
    let s = setTravel(setStopPose(scene, "minh", key, "pose_kneeling").scene, "minh", key, "pose_crawling").scene;
    const mid = () => { const b = routeOf(s, "minh")[1]; return evaluateActorAtTime(s.actors[0], (b.from + b.to) / 2, 8); };
    const b = routeOf(s, "minh")[1];
    assert.equal(b.travel, "pose_crawling");
    assert.deepEqual([poseAt(s, 0), mid().pose, poseAt(s, Math.min(7.9, b.to + 1))], ["pose_standing", "pose_crawling", "pose_kneeling"]);
    // Kiểu bước riêng cũng có ở cả hai loại
    s = setTravel(s, "minh", key, "limp").scene;
    assert.deepEqual([routeOf(s, "minh")[1].travel, mid().pose, mid().gait], ["limp", "pose_walking", "limp"]);
    s = setTravel(s, "minh", key, "back_away").scene;
    assert.equal(mid().facing, "right");
    s = setTravel(s, "minh", key, "run").scene;
    assert.deepEqual([routeOf(s, "minh")[1].travel, mid().pose], ["run", "pose_running"]);
    assert.equal(routeOf(s, "minh")[1].pose, "pose_kneeling");
  }
}
{
  // Ma đang bay: kéo ở giây nào thì ở giây đó nằm đúng chỗ thả, kể cả xuống thấp
  const ghost = sceneWith({ pose: "pose_floating", slot: "air_right", offsetX: 309, offsetY: 130, motion: { targetSlot: "air_center", targetOffsetX: -110, targetOffsetY: 60, startTimeSec: 0.5, endTimeSec: 6.2, easing: "ease_out", movingPose: "pose_floating" } });
  for (const [t, part] of [[0, "start"], [3, "all"], [7, "motion"]] as const) {
    assert.equal(flightAt(ghost, "minh", t), part);
    const was = evaluateActorAtTime(ghost.actors[0], t, 8).groundCoords;
    const now = evaluateActorAtTime(moveFlight(ghost, "minh", part, -60, 150).scene.actors[0], t, 8).groundCoords;
    near(now.x, was.x - 60, 1, `ngang ở giây ${t}`);
    near(now.y, was.y + 150, 1, `cao thấp ở giây ${t}`);
  }
  // Dời một đầu thì đầu kia đứng yên
  const [a, b] = flightOf(ghost, "minh");
  assert.deepEqual([flightOf(moveFlight(ghost, "minh", "motion", 0, 100).scene, "minh")[0].y, flightOf(moveFlight(ghost, "minh", "start", 0, 100).scene, "minh")[1].y], [a.y, b.y]);
}
assert.equal(canWalk({ ...minh, pose: "pose_floating" }), false);
console.log("walk: đạt");
