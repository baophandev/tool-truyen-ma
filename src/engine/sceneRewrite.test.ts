import assert from "node:assert/strict";
import { DEFAULT_HORROR_SCENES } from "./defaultScenes";
import { checkScene } from "./autoDirect";
import { validateDirectorScript } from "./layoutRouter";
import { patchActor, patchDetail, restack, layersOf, setSceneDuration } from "./sceneEdits";
import { differences, readRewrite, rewritePrompt } from "./sceneRewrite";
import type { DirectorSceneScript } from "./types";

const test = (name: string, run: () => void) => { run(); console.log(`ok: ${name}`); };
const scenes = DEFAULT_HORROR_SCENES.map((s) => validateDirectorScript(s).normalized!);
const at = scenes.findIndex((s) => s.actors.length > 0 && (s.details?.length ?? 0) > 0);
const scene = scenes[at];
const name = (a: { id: string }) => a.id;
const say = (s: unknown) => "Đây là cảnh đã sửa:\n```json\n" + JSON.stringify(s) + "\n```\nChúc bạn làm phim vui.";

test("lời nhắc có điều muốn đổi, đúng scene_id và JSON đọc lại được", () => {
  const prompt = rewritePrompt(scenes, at, "  Cho quay cận hơn ");
  assert.ok(prompt.includes("\nCho quay cận hơn\n") && prompt.includes(scene.scene_id));
  const back = readRewrite(prompt.slice(prompt.indexOf("```json")), scene);
  assert.equal(back.error, undefined);
  assert.deepEqual(differences(scene, back.scene!, name), []);
});
test("nhận cảnh trong câu trả lời có lời dẫn, và kể đúng chỗ khác", () => {
  const got = readRewrite(say({ ...scene, duration_sec: 9, dialogue: "Lời mới." }), scene);
  assert.equal(got.scene?.scene_id, scene.scene_id);
  const list = differences(scene, got.scene!, name);
  assert.ok(list.some((x) => x.includes("Lời mới.")) && list.some((x) => x.startsWith("Độ dài")));
});
test("cảnh khác, cảnh thiếu phần, chữ thường, JSON bị ngắt đều bị từ chối", () => {
  const other = scenes[at === 0 ? 1 : 0];
  assert.match(readRewrite(say(other), scene).error!, /cảnh khác/);
  assert.match(readRewrite(say({ scene_id: scene.scene_id, camera: { shot: "face" } }), scene).error!, /một phần/);
  assert.ok(readRewrite("Tôi không làm được.", scene).error);
  assert.ok(readRewrite(say(scene).slice(0, 300), scene).error);
});
test("mọi chỗ bị trừ điểm đều có câu dễ hiểu đi kèm, không lẫn mã", () => {
  for (const s of scenes) {
    const check = checkScene({ ...s, camera: undefined, actors: s.actors.map((a) => ({ ...a, actions: undefined, motion: undefined })) } as DirectorSceneScript, true);
    if (check.score < 100) assert.ok(check.problems.length > 0);
    check.problems.forEach((p) => assert.doesNotMatch(p.text, /"actions"|"events"|target_prop|onWords/));
  }
});
test("sửa đồ trên bàn giữ độ cao, đổi lớp đúng một bậc, rút ngắn cảnh kéo động tác vào trong", () => {
  const d = scene.details![0];
  const lifted = patchDetail({ ...scene, details: [{ ...d, slot: "center", offsetY: -86 }] } as DirectorSceneScript, d.id, { scale: 1.2 });
  assert.equal(lifted.details![0].offsetY, -86);
  const entity = layersOf(scene)[0].entity;
  const up = layersOf(restack(scene, entity, 1)).findIndex((l) => JSON.stringify(l.entity) === JSON.stringify(entity));
  assert.ok(up >= 1);
  const busy = patchActor(scene, scene.actors[0].id, { actions: [{ do: "nod", atSec: 5.5 }] });
  assert.ok(setSceneDuration(busy, 3).actors[0].actions![0].atSec <= 2.7);
});
