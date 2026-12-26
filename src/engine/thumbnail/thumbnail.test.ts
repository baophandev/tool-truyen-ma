/** Chạy: npx tsx src/engine/thumbnail/thumbnail.test.ts */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { DirectorSceneScript, NamedCharacterPreset } from "../types";
import { GESTURES, POSTURES } from "../acting";
import { VALID_PLACES } from "../places";
import { MOOD_IDS } from "../silhouette/expression";
import { emptyHistory, record } from "../editHistory";
import { addFigure, readThumbnails, switchLayout, type ThumbSource } from "./read";
import { arrange, BACKDROPS, castOf, FONTS, FRAMES, LAYOUTS, rearrange, TEXT_COLORS } from "./spec";
import { hotWords, layoutText } from "./text";

const test = (name: string, run: () => void) => { run(); console.log(`ok: ${name}`); };
const person = (id: string, name: string) => ({ id, name, base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", scale: 1 }) as NamedCharacterPreset;
const scene = { scene_id: "s1", duration_sec: 10, dialogue: "a", theme: "rural_graveyard", place: "village", actors: [{ ...person("char_ba", "Ba"), pose: "pose_standing" }] } as unknown as DirectorSceneScript;
const cast = castOf([scene], [person("char_be_na", "Bé Na"), person("char_ba", "Ba Năm"), person("char_nguoi_la", "Người lạ")]);
const source: ThumbSource = { scenes: [scene], cast, genre: "drama" };
const one = (raw: object) => readThumbnails(JSON.stringify({ thumbnails: [{ layout: "hero", text: "MẸ ƠI", ...raw }] }), source);

test("người có nhiều cảnh nhất đứng đầu, tên lấy theo rắc-co", () => {
  assert.equal(cast.length, 3);
  assert.equal(cast[0].name, "Ba Năm");
});

const skill = readFileSync(new URL("../../../skill/test thumbnail.txt", import.meta.url), "utf8");
test("mẫu trong file hướng dẫn nạp được, không cảnh báo gì", () => {
  const { thumbs, warnings } = readThumbnails(skill, source);
  assert.equal(thumbs.length, 3);
  assert.deepEqual(warnings, []);
  assert.equal(thumbs[0].figures[1].view, "front");
  assert.equal(thumbs[2].object?.mark, "circle");
});
test("mọi mã file hướng dẫn nhắc tới đều có trong công cụ", () => {
  const codes = [...new Set([...skill.matchAll(/`([a-z]+(?:_[a-z]+)*)`/g)].map((m) => m[1]))];
  const fields = ["character", "json", "id", "base", "costume", "text", "highlight", "title", "layout", "figures", "object", "asset_id", "mark", "idea", "place", "font", "badge", "backdrop", "text_side", "text_color", "scene_id", "at", "mood", "action", "pose", "view", "frame", "none", "circle", "arrow", "left", "right", "top", "bottom", "back", "front"];
  const known = new Set<string>([...fields, ...VALID_PLACES, ...MOOD_IDS, ...Object.keys({ ...GESTURES, ...POSTURES, ...LAYOUTS, ...BACKDROPS, ...FONTS, ...FRAMES, ...TEXT_COLORS })]);
  for (const id of codes.filter((c) => !known.has(c))) {
    const { thumbs, warnings } = one(id.startsWith("pose_") ? { figures: [{ character: "char_ba", pose: id }] } : { layout: "object", object: { asset_id: id } });
    assert.deepEqual(warnings, [], id);
    assert.ok(id.startsWith("pose_") ? thumbs[0].figures[0].pose === id : thumbs[0].object, id);
    if (id.startsWith("item_")) assert.equal(one({ figures: [{ character: "char_ba", heldItem: id }] }).thumbs[0].figures[0].heldItem, id);
  }
  assert.ok(codes.length > 120);
});

test("ghi tên thay cho mã vẫn ra đúng người, người lạ thì thay và báo", () => {
  assert.equal(one({ figures: [{ character: "Bé Na" }] }).thumbs[0].figures[0].who, "char_be_na");
  const { thumbs, warnings } = one({ figures: [{ character: "char_ong_bay" }] });
  assert.ok(cast.some((c) => c.id === thumbs[0].figures[0].who));
  assert.match(warnings.join(), /char_ong_bay/);
});
test("mã sai được thay bằng mã đúng và báo bằng tiếng Việt", () => {
  const { thumbs, warnings } = one({ backdrop: "rainbow", place: "mars", figures: [{ character: "char_ba", mood: "bored", action: "dance" }] });
  assert.ok(thumbs[0].backdrop in BACKDROPS);
  assert.equal(thumbs[0].place, "village");
  assert.equal(warnings.length, 4, warnings.join("\n"));
  assert.doesNotMatch(warnings[0], /dùng "[a-z_]+"/);
});
test("tâm trạng viết bằng từ gần nghĩa vẫn hiểu", () => {
  const { thumbs, warnings } = one({ figures: [{ character: "char_ba", mood: "scared" }] });
  assert.equal(thumbs[0].figures[0].mood, "afraid");
  assert.deepEqual(warnings, []);
});
test("thiếu gần hết vẫn ra một ảnh dùng được", () => {
  const { thumbs } = readThumbnails('[{"layout":"hero"}]', source);
  assert.equal(thumbs[0].figures.length, 1);
  assert.equal(thumbs[0].backdrop, "orange");
});
test("số ngoài khung được kéo về trong khung", () => {
  const f = one({ figures: [{ character: "char_ba", x: 900, size: 50 }] }).thumbs[0].figures[0];
  assert.deepEqual([f.x, f.size], [100, 2]);
});
test("câu trả lời bị ngắt thì giữ các ảnh đã trọn", () => {
  const full = JSON.stringify({ thumbnails: [{ layout: "hero", text: "MỘT" }, { layout: "hero", text: "HAI" }, { layout: "hero", text: "BA" }] });
  const { thumbs, cut } = readThumbnails(full.slice(0, -14), source);
  assert.deepEqual(thumbs.map((t) => t.text), ["MỘT", "HAI"]);
  assert.ok(cut);
});
test("dán nhầm JSON cảnh phim, ô trống, chữ thường đều có lời báo riêng", () => {
  assert.throws(() => readThumbnails(JSON.stringify([scene]), source), /JSON cảnh phim/);
  assert.throws(() => readThumbnails("  ", source), /trống/);
  assert.throws(() => readThumbnails("xin chào", source));
});
test("cảnh không có trong phim thì lấy cảnh đầu và báo", () => {
  const { thumbs, warnings } = one({ layout: "scene", scene_id: "khong_co" });
  assert.equal(thumbs[0].scene?.id, "s1");
  assert.equal(warnings.length, 1);
});

test("đổi bố cục thêm người còn thiếu, và quay về từ cảnh phim vẫn có người", () => {
  const hero = one({ figures: [{ character: "char_ba" }] }).thumbs[0];
  assert.equal(switchLayout(hero, "versus", source).figures.length, 2);
  const shot = one({ layout: "scene", scene_id: "s1" }).thumbs[0];
  assert.equal(switchLayout(shot, "hero", source).figures.length, 1);
  assert.equal(addFigure(addFigure(addFigure(hero, source), source), source).figures.length, 3);
});
test("chữ sang phải thì người sang trái và quay mặt về phía chữ", () => {
  const hero = one({ figures: [{ character: "char_ba", mood: "afraid" }] }).thumbs[0];
  const f = rearrange(hero, { textSide: "right" }).figures[0];
  assert.ok(f.x < 50 && f.facing === "right" && f.mood === "afraid");
  assert.ok(arrange("hero", "left", 1).figures[0].x > 50);
});

const measure = (s: string, size: number) => s.length * size * 0.5;
test("tô đúng cụm chữ, không phân biệt hoa thường và dấu câu", () => {
  assert.deepEqual(hotWords("ĐỪNG MỞ CỬA!", "mở cửa"), [false, true, true]);
});
test("chữ dài hay ngắn đều nằm trọn trong ảnh", () => {
  for (const textSide of ["left", "right", "top", "bottom"] as const) {
    for (const text of ["Á", "ĐỪNG MỞ CỬA", "một câu rất dài mà không ai nên để lên ảnh bìa bao giờ cả nhé"]) {
      const { box } = layoutText({ text, highlight: "", textSide, font: "block", badge: "" }, measure)!;
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= 1920 && box.y + box.h <= 1080, `${textSide}: ${text}`);
    }
  }
  assert.equal(layoutText({ text: " ", highlight: "", textSide: "left", font: "block", badge: "" }, measure), undefined);
});

test("gõ chữ trên ảnh bìa liên tục là một bước hoàn tác, xoá ảnh là bước riêng", () => {
  const a = one({}).thumbs, b = [{ ...a[0], text: "M" }], c = [{ ...a[0], text: "MẸ" }];
  const step = (thumbnails: typeof a) => ({ scenes: [scene], thumbnails, intros: [], placeholder: false, label: "" });
  let h = record(emptyHistory(), step(a), [scene], 1000, b);
  h = record(h, step(b), [scene], 1200, c);
  assert.equal(h.past.length, 1);
  h = record(h, step(c), [scene], 1300, []);
  assert.equal(h.past.length, 2);
});
