/** Chạy: npx tsx src/engine/castEdit.test.ts */
import assert from "node:assert/strict";
import { bringCast, castList, changeCast, type CastState } from "./castEdit";
import { emptyHistory, record } from "./editHistory";
import type { DirectorSceneScript, NamedCharacterPreset } from "./types";

const person = (id: string, x: object = {}) => ({ id, base: "female_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_sitting", slot: "center", facing: "left", offsetX: 40, actions: [{ do: "talk", atSec: 1 }], ...x });
const scene = (id: string, ...actors: object[]) => ({ scene_id: id, dialogue: "a", actors }) as unknown as DirectorSceneScript;
const mara: NamedCharacterPreset = { id: "char_mara", name: "Mara", description: "Thanh tra", base: "female_adult", costume: "outfit_modern_casual", face: "face_calm", scale: 1, defaultHeldItem: "item_book" };
const film = (): CastState => ({
  scenes: [scene("1", person("char_mara")), scene("2", person("char_mara"), person("linh")), scene("3", person("char_mara", { costume: "outfit_doctor_coat", scale: 0.8 })), scene("4", person("linh"))],
  characters: [mara],
});
const test = (name: string, run: () => void) => { run(); console.log(`ok: ${name}`); };
const at = (s: CastState, i: number, id = "char_mara") => s.scenes[i].actors.find((a) => a.id === id)!;

test("gom đúng người, đúng số cảnh, chỉ ra cảnh mặc khác", () => {
  const [a, b] = castList(film().scenes, film().characters);
  assert.deepEqual([a.id, a.scenes, a.look.costume], ["char_mara", [0, 1, 2], "outfit_modern_casual"]);
  assert.deepEqual(a.odd, [{ index: 2, fields: ["costume", "scale"] }]);
  assert.deepEqual([b.name, b.inRaccord, b.scenes.length], ["Linh", false, 2]);
});

test("đổi áo: cảnh cố ý mặc khác giữ nguyên, rắc-co đổi theo, người khác không đụng", () => {
  const before = film();
  const next = changeCast(before, "char_mara", { look: { costume: "outfit_flowing_ao_dai" } });
  assert.deepEqual([0, 1, 2].map((i) => at(next, i).costume), ["outfit_flowing_ao_dai", "outfit_flowing_ao_dai", "outfit_doctor_coat"]);
  assert.equal(next.characters[0].costume, "outfit_flowing_ao_dai");
  assert.equal(next.characters[0].defaultHeldItem, "item_book");
  assert.equal(next.scenes[3], before.scenes[3]);
  assert.equal(at(next, 1, "linh"), at(before, 1, "linh"));
  // Chỗ đứng, tư thế, động tác giữ nguyên
  assert.deepEqual({ ...at(next, 0), costume: 0 }, { ...at(before, 0), costume: 0 });
  assert.equal(at(changeCast(before, "char_mara", { look: { costume: "outfit_flowing_ao_dai" } }, true), 2).costume, "outfit_flowing_ao_dai");
});

test("kích thước đổi theo tỉ lệ, cho giống hết thì bằng nhau", () => {
  const next = changeCast(film(), "char_mara", { look: { scale: 1.1 } });
  assert.deepEqual([at(next, 0).scale, at(next, 2).scale, next.characters[0].scale], [1.1, 0.88, 1.1]);
  const same = changeCast(film(), "char_mara", { look: castList(film().scenes, [mara])[0].look }, true);
  assert.equal(castList(same.scenes, same.characters)[0].odd.length, 0);
});

test("đổi tên ở mọi cảnh. Người chưa có trong rắc-co thì được thêm vào", () => {
  const next = changeCast(film(), "linh", { name: "Lính gác" });
  assert.deepEqual([at(next, 1, "linh").name, at(next, 3, "linh").name, next.characters[1].name], ["Lính gác", "Lính gác", "Lính gác"]);
});

test("rắc-co ghi khác phim thì báo", () => {
  const f = film();
  assert.deepEqual(castList(f.scenes, [{ ...mara, costume: "outfit_doctor_coat" }])[0].stale, ["costume"]);
  assert.deepEqual(castList(f.scenes, [{ ...mara, defaultAccentPart: "scarf" }])[0].stale, []);
});

test("đem sang phim khác: người trùng mã đổi theo, người lạ thêm vào rắc-co", () => {
  const people = castList([scene("x", person("char_mara", { costume: "outfit_monk_cassock" }), person("toren", { name: "Tôren" }))], []);
  const next = bringCast(film(), people);
  assert.deepEqual([at(next, 0).costume, at(next, 2).costume], ["outfit_monk_cassock", "outfit_doctor_coat"]);
  assert.deepEqual(next.characters.map((c) => c.id), ["char_mara", "toren"]);
  assert.equal(next.characters[0].description, "Thanh tra");
});

test("đổi nhân vật hai lần liền nhau là hai bước hoàn tác", () => {
  const f = film();
  const step = (s: CastState) => ({ scenes: s.scenes, thumbnails: [], intros: [], placeholder: false, label: "", raccord: { characters: s.characters, environments: [] } });
  const b = changeCast(f, "linh", { look: { costume: "outfit_doctor_coat" } });
  const c = changeCast(b, "linh", { look: { costume: "outfit_monk_cassock" } });
  assert.equal(record(record(emptyHistory(), step(f), b.scenes, 1000), step(b), c.scenes, 1100).past.length, 2);
});
