/** Chạy: npx tsx src/engine/intro/intro.test.ts */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { DirectorSceneScript, NamedCharacterPreset } from "../types";
import { GESTURES, POSTURES } from "../acting";
import { emptyHistory, record } from "../editHistory";
import { VALID_PLACES } from "../places";
import { MOOD_IDS } from "../silhouette/expression";
import { BACKDROPS, castOf, FONTS, LAYOUTS, TEXT_COLORS } from "../thumbnail/spec";
import { generateYouTubePackaging } from "../youtubePackaging";
import { addShot, makeIntro, readIntros, type IntroSource } from "./read";
import { CUTS, introSeconds, introSound, KINDS, markUsed, MOVES, MUSICS, readingSeconds, shotAt, SOUNDS, TEXT_AT, usedIntro } from "./spec";

const test = (name: string, run: () => void) => { run(); console.log(`ok: ${name}`); };
const person = (id: string, name: string) => ({ id, name, base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", scale: 1 }) as NamedCharacterPreset;
const scene = (id: string, x: object = {}) => ({ scene_id: id, title: id, duration_sec: 8, dialogue: "a", theme: "rural_graveyard", place: "village", actors: [{ ...person("char_ba", "Ba"), pose: "pose_standing" }], ...x }) as unknown as DirectorSceneScript;
const scenes = [scene("canh_01"), scene("canh_03_go_cua", { audio: { music: "mus_dark", sfx: [{ id: "sfx_wooden_knock", atTimeSec: 3 }, { id: "sfx_door_creak", atTimeSec: 7 }] } }), scene("canh_05_giuong_ba"), scene("d"), scene("e"), scene("f"), scene("canh_cuoi")];
const source: IntroSource = { scenes, cast: castOf(scenes, [person("char_be_na", "Bé Na"), person("char_ba", "Ba"), person("char_nguoi_la", "Người lạ")]), genre: "horror", filmName: "Nhà số 9" };
const read = (shots: object[], more: object = {}) => { const r = readIntros(JSON.stringify({ intros: [{ shots, ...more }] }), source); return { ...r, intro: r.intros[0] }; };
const TITLE = { type: "title", seconds: 2.5, text: "Nhà số 9" };

const skill = readFileSync(new URL("../../../skill/test intro.txt", import.meta.url), "utf8");
test("mẫu trong file hướng dẫn nạp được, không cảnh báo gì", () => {
  const { intros, warnings } = readIntros(skill, source);
  assert.equal(intros.length, 2);
  assert.deepEqual(warnings, []);
  for (const i of intros) assert.ok(introSeconds(i) >= 6 && introSeconds(i) <= 9);
});
test("mọi mã file hướng dẫn nhắc tới đều có trong công cụ", () => {
  const fields = ["character", "json", "id", "shots", "type", "text", "highlight", "seconds", "text_at", "scene_id", "at", "zoom", "x", "y", "figures", "mood", "action", "view", "back", "front", "object", "place", "tagline", "idea", "backdrop", "text_color", "font", "music", "sound", "move", "cut", "layout"];
  const known = new Set<string>([...fields, ...VALID_PLACES, ...MOOD_IDS, ...Object.keys({ ...GESTURES, ...POSTURES, ...LAYOUTS, ...BACKDROPS, ...FONTS, ...TEXT_COLORS, ...KINDS, ...MOVES, ...CUTS, ...SOUNDS, ...MUSICS, ...TEXT_AT })]);
  const codes = [...new Set([...skill.matchAll(/`([a-z]+(?:_[a-z]+)*)`/g)].map((m) => m[1]))];
  assert.deepEqual(codes.filter((c) => !known.has(c)), []);
  assert.ok(codes.length > 100);
});
test("tên phim luôn đứng cuối và chỉ có một, thiếu thì lấy tên phim đang mở", () => {
  const { intro } = read([TITLE, { type: "text", text: "AI ĐÓ?" }, { type: "scene", scene_id: "d" }]);
  assert.deepEqual(intro.shots.map((s) => s.kind), ["text", "scene", "title"]);
  assert.equal(read([{ type: "scene", scene_id: "d" }]).intro.shots.at(-1)!.text, "Nhà số 9");
});
test("lấy hình không vượt quá cuối cảnh, chữ ở lại đủ lâu", () => {
  const { intro, warnings } = read([{ type: "scene", scene_id: "d", at: 7.9, seconds: 0.6, text: "một hai ba bốn năm sáu" }, TITLE]);
  const s = intro.shots[0];
  assert.ok(s.kind === "scene" && s.scene.at + s.seconds <= 8 && s.seconds >= readingSeconds(s.text) - 0.05);
  assert.match(warnings.join(), /kịp đọc/);
});
test("cảnh không có thì bỏ và báo, cảnh gần cuối phim thì nhắc kẻo lộ kết", () => {
  const { intro, warnings } = read([{ type: "scene", scene_id: "la" }, { type: "scene", scene_id: "canh_cuoi" }, TITLE]);
  assert.equal(intro.shots.length, 2);
  assert.match(warnings.join(), /la.*bỏ hình/);
  assert.match(warnings.join(), /lộ kết/);
});
test("dán nhầm loại JSON, ô trống, bị ngắt đều có lời báo riêng", () => {
  assert.throws(() => readIntros(JSON.stringify(scenes), source), /JSON cảnh phim/);
  assert.throws(() => readIntros('{"thumbnails":[{"layout":"hero","backdrop":"red"}]}', source));
  assert.throws(() => readIntros('{"layout":"hero","backdrop":"red"}', source), /ảnh bìa/);
  assert.throws(() => readIntros(" ", source), /trống/);
  const full = JSON.stringify({ intros: [{ shots: [TITLE] }, { shots: [TITLE] }] });
  const { intros, cut } = readIntros(full.slice(0, -12), source);
  assert.equal(intros.length, 1);
  assert.ok(cut);
});
test("tiếng của khoảnh khắc trong phim phát đúng giây, tiếng ngoài khoảng đó thì không", () => {
  const { intro } = read([{ type: "text", text: "NGHE KÌA", seconds: 1 }, { type: "scene", scene_id: "canh_03_go_cua", at: 2.5, seconds: 1.5 }, TITLE], { music: "" });
  const { audio, duration_sec } = introSound(intro, scenes);
  assert.equal(audio!.sfx!.find((c) => c.id === "sfx_wooden_knock")!.atTimeSec, 1.5);
  assert.ok(!audio!.sfx!.some((c) => c.id === "sfx_door_creak"));
  assert.ok(audio!.sfx!.every((c) => c.atTimeSec >= 0 && c.atTimeSec < duration_sec!));
  assert.equal(audio!.music, "mus_dark");
});
test("mỗi giây thuộc đúng một hình", () => {
  const { intro } = read([{ type: "text", text: "A", seconds: 1 }, { type: "text", text: "B", seconds: 1 }, TITLE]);
  assert.deepEqual([0, 0.99, 1, 1.99, 2, 99].map((t) => shotAt(intro, t).index), [0, 0, 1, 1, 2, 2]);
});
test("mỗi phim chỉ dùng một intro, và thêm hình thì nằm trước tên phim", () => {
  const { intros } = readIntros(skill, source);
  const one = markUsed(markUsed(intros, intros[0].id), intros[1].id);
  assert.deepEqual(one.map((i) => i.used), [false, true]);
  assert.equal(usedIntro(one), one[1]);
  assert.equal(usedIntro(markUsed(one, null)), undefined);
  assert.equal(addShot(intros[0], { type: "text", text: "A" }, source).shots.at(-1)!.kind, "title");
});
test("intro dựng sẵn dùng được ngay", () => {
  const intro = makeIntro(source);
  assert.equal(intro.shots.length, 4);
  assert.ok(introSeconds(intro) < 10);
});
test("mốc thời gian YouTube lùi theo intro, mốc đầu vẫn là 00:00", () => {
  assert.deepEqual(generateYouTubePackaging(scenes, "horror", undefined, 7).chapters.slice(0, 3).map((c) => c.timecode), ["00:00", "00:15", "00:23"]);
});
test("gõ chữ trong intro liên tục là một bước hoàn tác", () => {
  const { intros: a } = readIntros(skill, source);
  const type = (text: string) => [{ ...a[0], shots: a[0].shots.map((s, i) => (i ? s : { ...s, text })) }, a[1]];
  const b = type("M"), c = type("MẸ");
  const step = (intros: typeof a) => ({ scenes, thumbnails: [], intros, placeholder: false, label: "" });
  const none = step(a).thumbnails;
  let h = record(emptyHistory(), { ...step(a), thumbnails: none }, scenes, 1000, none, b);
  h = record(h, { ...step(b), thumbnails: none }, scenes, 1200, none, c);
  assert.equal(h.past.length, 1);
});
