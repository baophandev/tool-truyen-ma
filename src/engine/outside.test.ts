import assert from "node:assert/strict";
import { validateDirectorScript } from "./layoutRouter";
import { describedOutside, outsideAt, outsideSpan } from "./outside";
import { repairFilm, stretchScene } from "./repairFilm";
import { wordTimes } from "./speechTiming";
import type { DirectorSceneScript } from "./types";

const scene = (dialogue: string, more: Partial<DirectorSceneScript> = {}): DirectorSceneScript => ({
  scene_id: "c1", theme: "modern_indoor", place: "office", duration_sec: 9, dialogue,
  lighting: { sky_preset: "dim_indoor_night", weather: "heavy_rain", fog_density: 0.2 } as DirectorSceneScript["lighting"],
  environment_items: [], actors: [{ id: "minh", name: "Minh (thám tử)", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "center" } as DirectorSceneScript["actors"][number]], ...more,
});
const found = (text: string, more?: Partial<DirectorSceneScript>) => {
  const f = describedOutside(scene(text, more));
  return f && [f.place, f.building, f.fromWords, f.untilWords];
};

// Câu tả nơi chốn
assert.deepEqual(found("Mưa gõ lên ô cửa kính của căn biệt thự nằm cheo leo trên triền đồi Đà Lạt."), ["hillside", "structure_hill_villa", undefined, undefined]);
assert.deepEqual(found("Trên đỉnh đồi có một ngôi nhà lẻ loi. Bà Năm sống ở đó đã ba mươi năm."), ["hillside", "structure_thatched_tile_house", undefined, "Bà Năm sống"]);
assert.deepEqual(found("Ông Tư dừng xe. Trước mặt ông là bệnh viện cũ bỏ hoang nằm cuối hẻm, không một ánh đèn. Ông bước vào."), ["alley", "structure_big_block", "bệnh viện cũ", "Ông bước vào."]);
assert.deepEqual(found("Ngôi chùa cổ nép mình giữa rừng già, quanh năm sương phủ. Sư thầy thắp nhang."), ["forest", "structure_pagoda", undefined, "Sư thầy thắp"]);
assert.deepEqual(found("Ngoài kia cánh đồng mênh mông chìm trong sương. Lan khép cửa lại."), ["field", undefined, undefined, "Lan khép cửa"]);
// Chỉ nhắc tới ngôi nhà, lời thoại, tấm ảnh: không phải tả nơi chốn
for (const text of [
  "Chủ nhân căn nhà, nằm gục trên bàn.",
  "Minh rời căn biệt thự chạy xuống bờ sông tìm người.",
  "\"Căn biệt thự nằm trên triền đồi ấy có ma\", cô nói.",
  "Tấm ảnh chụp căn biệt thự trên triền đồi rơi xuống sàn.",
  "Cô ngồi lẻ loi trong căn nhà vắng.",
]) assert.equal(found(text), null, text);
// Cảnh ngoài trời đã có ngôi nhà thì khỏi
assert.equal(found("Căn nhà lẻ loi nằm cuối làng.", { theme: "abandoned_village", place: "village", environment_items: [{ asset_id: "structure_thatched_tile_house", slot: "center" }] }), null);

// Thiếu thì chỉ nhắc, không tự thêm. Một nơi chỉ nhắc một lần trong phim
const film = [scene("Căn biệt thự nằm cheo leo trên triền đồi. Minh ngồi bên bàn, tay run run."), scene("Biệt thự im lìm giữa rừng thông. Minh đứng dậy.", { scene_id: "c2" })];
const checked = repairFilm(film, { retime: false });
const warned = (list: typeof checked.doubts[number]) => list.filter((d) => d.text.includes("từ bên ngoài"));
assert.equal(checked.scenes[0].outside, undefined);
assert.ok(!checked.fixes.flat().some((f) => /ngoài/.test(f.text)));
assert.equal(warned(checked.doubts[0]).length, 1);
assert.equal(warned(checked.doubts[1]).length, 0);
const offer = warned(checked.doubts[0])[0].outside!;
assert.deepEqual([offer.place, offer.building], ["hillside", "structure_hill_villa"]);
// Bấm thêm rồi thì hết nhắc
const added = { ...film[0], outside: offer };
assert.equal(repairFilm([added, film[1]], { retime: false }).doubts.flatMap(warned).length, 0);
// Kho chưa có hình đúng: vẫn nhắc, nói rõ thiếu gì, không đưa hình khác ra thay
for (const [text, what] of [["Ngọn hải đăng đứng lẻ loi ngoài khơi. Minh nhìn đồng hồ.", "hải đăng"], ["Căn biệt thự nằm ven biển, sóng đánh suốt đêm.", "ven biển"], ["Nhà máy bỏ hoang nằm cuối làng. Minh thở dài.", "nhà máy"]]) {
  const [only] = warned(repairFilm([scene(text)], { retime: false }).doubts[0]);
  assert.ok(only?.text.includes(`chưa có hình ${what}`), text);
  assert.equal(only.outside, undefined);
}

// Cả ngôi nhà bị đặt trong phòng thì đưa ra ngoài, không để nằm giữa phòng
const stuck = repairFilm([scene("Minh ngồi bên bàn, tay run run.", { environment_items: [{ asset_id: "structure_hill_villa", slot: "center" }] })], { retime: false }).scenes[0];
assert.equal(stuck.environment_items.length, 0);
assert.deepEqual([stuck.outside?.place, stuck.outside?.building], ["hillside", "structure_hill_villa"]);

// Hình đi đúng câu, kể cả khi ghép giọng làm cảnh dài ra
for (const s of [added, stretchScene(added, 15)]) {
  const [from, to] = outsideSpan(s)!;
  const inside = wordTimes(s.dialogue!, s.duration_sec!).find((w) => w.raw === "Minh")!.at;
  assert.equal(from, 0);
  assert.ok(Math.abs(to - inside) < 0.3 || to === 3, `${to} và ${inside}`);
  const out = outsideAt(s, to - 0.1)!;
  assert.equal(out.actors.length, 0);
  assert.equal(out.lighting.sky_preset, "stormy_dark");
  assert.equal(outsideAt(s, to), null);
}
// Câu tả chiếm cả cảnh mà cảnh có người thì vẫn chừa một đoạn ở trong
const whole = scene("Căn biệt thự nằm cheo leo trên triền đồi thông quanh năm mù sương của xứ lạnh.", { outside: { place: "hillside", building: "structure_hill_villa" } });
assert.ok(outsideSpan(whole)![1] <= 6.81);
assert.equal(outsideSpan({ ...whole, actors: [] })![1], 9);

// Đọc JSON: ghi đúng thì giữ, ghi sai thì bù, ghi bậy thì bỏ kèm lời nhắc
const read = (outside: unknown) => validateDirectorScript({ ...film[0], outside });
assert.deepEqual(read({ place: "hillside", building: "structure_villa", untilWords: "Minh ngồi" }).normalized!.outside, { place: "hillside", building: "structure_hill_villa", untilWords: "Minh ngồi" });
assert.deepEqual(read({ place: "bedroom", building: "structure_pagoda" }).normalized!.outside, { place: "village", building: "structure_pagoda" });
const bad = read({ place: "office", building: "nha_la", fromWords: "không có" });
assert.equal(bad.normalized!.outside, undefined);
assert.ok(bad.warnings.some((w) => w.includes("nha_la")));
const lost = read({ place: "forest", untilWords: "chữ không có" });
assert.deepEqual(lost.normalized!.outside, { place: "forest" });
assert.ok(lost.warnings.some((w) => w.includes("chữ không có")));

console.log("outside: ok");
