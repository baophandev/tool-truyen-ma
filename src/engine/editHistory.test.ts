/** Chạy: npx tsx src/engine/editHistory.test.ts */
import assert from "node:assert/strict";
import { changeKey, emptyHistory, firstDifference, record } from "./editHistory";
import type { DirectorSceneScript } from "./types";

const scene = (id: string, x: object = {}) => ({ scene_id: id, dialogue: "a", actors: [{ id: "m", offsetX: 0, scale: 1 }], ...x }) as unknown as DirectorSceneScript;
const test = (name: string, run: () => void) => { run(); console.log(`ok: ${name}`); };
const step = (scenes: DirectorSceneScript[]) => ({ scenes, thumbnails: [], intros: [], placeholder: false, label: "" });

test("gõ chữ liên tục gộp thành một bước, nghỉ tay thì tách", () => {
  const a = [scene("1")], b = [scene("1", { dialogue: "ab", actors: a[0].actors })], c = [{ ...b[0], dialogue: "abc" }];
  let h = record(emptyHistory(), step(a), b, 1000);
  h = record(h, step(b), c, 1300);
  assert.equal(h.past.length, 1);
  assert.equal(h.past[0].scenes, a);
  h = record(h, step(c), [{ ...c[0], dialogue: "abcd" }], 5000);
  assert.equal(h.past.length, 2);
});

test("hai việc khác nhau làm nhanh vẫn là hai bước", () => {
  const a = [scene("1")];
  const b = [{ ...a[0], actors: [{ ...a[0].actors[0], offsetX: 5 }] }];
  const c = [{ ...b[0], actors: [{ ...b[0].actors[0], scale: 2 }] }];
  assert.notEqual(changeKey(a, b), changeKey(b, c));
  let h = record(emptyHistory(), step(a), b, 1000);
  h = record(h, step(b), c, 1100);
  assert.equal(h.past.length, 2);
});

test("xoá cảnh không gộp, và chỉ ra đúng cảnh khác", () => {
  const a = [scene("1"), scene("2"), scene("3")], b = [a[0], a[2]];
  assert.equal(changeKey(a, b), "");
  assert.equal(firstDifference(b, a), 1);
  assert.equal(firstDifference(a, a), -1);
  assert.equal(firstDifference(a, a.map((s) => ({ ...s })), 1), 1);
});
