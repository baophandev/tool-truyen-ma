/** Phim trăm cảnh: nạp từng lượt, sửa tay rồi bấm sửa hết, nhạc chạy dài. Chạy: npx tsx src/engine/longFilm.test.ts */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fillFilm, stripAuto } from "./autoDirect";
import { joinScenes, lookalikes, nextRoundPrompt, tellsNewPart } from "./filmAssembly";
import { markByHand } from "./handEdits";
import { validateDirectorScript } from "./layoutRouter";
import { repairFilm, repairIncoming } from "./repairFilm";
import { auditYouTubeRetention } from "./retentionAudit";
import { longestMusic, varyMusic } from "./soundDirect";
import { coverScript } from "./scriptCoverage";
import type { ActorConfig, DirectorSceneScript, MusicId } from "./types";
import { mentionsIn, STOCK_GHOSTS } from "./whoIsWho";
import { wordTimes } from "./speechTiming";

const scene = (scene_id: string, dialogue: string, extra: object = {}) => ({ scene_id, dialogue, theme: "modern_indoor", lighting: {}, environment_items: [], actors: [], duration_sec: 12, ...extra }) as unknown as DirectorSceneScript;

// ---- Câu lặp ở đầu lượt không kéo cả lượt vào giữa phim
const knock = "Cốc. Cốc. Cốc.";
// Mỗi câu một bộ chữ riêng, để không câu nào bị coi là bản viết lại của câu khác
const line = (n: number) => `${Array.from({ length: 12 }, (_, k) => `chữ${(n * 5 + k * k * 11 + k) % 211}`).join(" ")}.`;
const lines = Array.from({ length: 36 }, (_, i) => ([4, 12, 29].includes(i) ? knock : line(i)));
const script = lines.join("\n");
const round = (from: number) => lines.slice(from, from + 12).map((d, i) => scene(`canh_${String(i + 1).padStart(2, "0")}`, d));
let film: DirectorSceneScript[] = [];
for (const from of [0, 12, 24]) {
  const joined = joinScenes(film, round(from), script);
  assert.equal(joined.insertedAfter, null, `lượt từ câu ${from} phải nối vào cuối`);
  film = joined.scenes;
}
assert.deepEqual(film.map((s) => s.dialogue), lines);
// Đoạn sót thật thì vẫn chèn đúng chỗ, dù đoạn đó mở đầu bằng câu lặp
const holed = [...film.slice(0, 12), ...film.slice(16)];
const patched = joinScenes(holed, film.slice(12, 16).map((s, i) => ({ ...s, scene_id: `bu_${i}` })), script);
assert.equal(patched.insertedAfter, 12);
assert.deepEqual(coverScript(script, patched.scenes.map((s) => s.dialogue!)).missing, []);

// ---- Lời nhắc theo số cảnh đã chọn
assert.match(nextRoundPrompt(script, film.slice(0, 12), 30)!, /30 cảnh/);
assert.match(nextRoundPrompt(script, film.slice(0, 12))!, /20 cảnh/);

// ---- Thứ người dùng đã bỏ thì công cụ không đưa lại
const real: { cast: { id: string; name: string }[]; scenes: DirectorSceneScript[] } = JSON.parse(readFileSync(new URL("./repairFilm.fixture.json", import.meta.url), "utf8"));
const mend = (list: DirectorSceneScript[]) => fillFilm(repairFilm(list, { cast: real.cast, retime: false }).scenes).scenes;
const auto = mend(real.scenes);
let tried = 0;
auto.forEach((s, i) => {
  const acts = s.actors.flatMap((a) => (a.actions ?? []).filter((x) => x.auto).map((x) => ({ a, x })));
  for (const { a, x } of acts) {
    const cut = markByHand(s, { ...s, actors: s.actors.map((p) => (p.id === a.id ? { ...p, actions: p.actions!.filter((y) => y !== x) } : p)) });
    const again = mend(auto.map((o, k) => (k === i ? cut : o)))[i].actors.find((p) => p.id === a.id)!;
    const count = (p: ActorConfig) => (p.actions ?? []).filter((y) => y.do === x.do).length;
    assert.ok(count(again) <= count(cut.actors.find((p) => p.id === a.id)!), `cảnh ${i + 1}: ${x.do} của ${a.id} bị đưa lại`);
    tried++;
  }
  if (s.audio?.sfx?.some((x) => x.auto)) {
    const cut = markByHand(s, { ...s, audio: { ...s.audio, sfx: s.audio.sfx.filter((x) => !x.auto) } });
    assert.equal(mend(auto.map((o, k) => (k === i ? cut : o)))[i].audio?.sfx?.some((x) => x.auto) ?? false, false, `cảnh ${i + 1}: tiếng động bị đưa lại`);
    tried++;
  }
  const bare = markByHand(s, stripAuto(s));
  if (bare.by_hand) assert.deepEqual(validateDirectorScript(JSON.parse(JSON.stringify(bare))).normalized?.by_hand, bare.by_hand, "dấu sửa tay phải còn sau khi lưu và mở lại");
});
assert.ok(tried >= 5, `chỉ thử được ${tried} chỗ`);
assert.equal(markByHand(auto[0], { ...auto[0], title: "Tên mới" }).by_hand, undefined, "đổi tên cảnh thì không tính là bỏ gì");

// ---- Mẫu cảnh ma: "sáng hôm sau", "không có mặt" không phải tên con ma
const ghost = (id: string, name: string) => ({ id, name, base: "female_adult", slot: "center", offsetX: 0, offsetY: 0, scale: 1, pose: "pose_standing", facing: "left" }) as unknown as ActorConfig;
const bright = ghost("ma_mat_sang", "Ma nữ mắt sáng"), faceless = ghost("ma_khong_mat", "Oan hồn không mặt");
const words = wordTimes("Sáng hôm sau, không ai có mặt ở đó. Sáng nào cũng vậy. Mặt trời lên.", 8);
assert.deepEqual(mentionsIn(words, scene("x", "", { actors: [bright, faceless] })), []);
const haunted = [scene("a", "Bóng trắng đứng cuối hành lang.", { actors: [bright, faceless] }), scene("b", "Sáng hôm sau, căn nhà im lìm."), scene("c", "Không ai dám bước vào."), scene("d", "Mặt đất còn ướt.")];
assert.deepEqual(repairFilm(haunted, { cast: STOCK_GHOSTS.map((id) => ({ id, name: "Ma nữ mắt sáng" })) }).doubts.flat().filter((d) => /không có người này/.test(d.text)), []);

// ---- Một bản nhạc cho cả trăm cảnh
const long = Array.from({ length: 100 }, (_, i) => scene(`n${i}`, line(i), { place: ["bedroom", "forest", "kitchen"][Math.floor(i / 9) % 3], audio: { music: "mus_mystery" as MusicId } }));
const apply = (list: DirectorSceneScript[], plan: (MusicId | undefined)[]) => list.map((s, i) => (plan[i] ? { ...s, audio: { ...s.audio, music: plan[i]!, auto_music: { from: s.audio!.music!, to: plan[i]! } } } : s));
const plan = varyMusic(long, "detective");
const tuned = apply(long, plan);
assert.ok(longestMusic(tuned)!.seconds <= 150, `vẫn còn ${longestMusic(tuned)!.seconds} giây liền một bản`);
assert.ok(tuned.filter((s, i) => i && s.audio!.music !== tuned[i - 1].audio!.music).length <= 15, "không đổi nhạc xoành xoạch");
assert.deepEqual(varyMusic(tuned, "detective"), plan, "chạy lại vẫn ra như cũ");
assert.ok(auditYouTubeRetention(long).issues.some((x) => /nhạc/i.test(x.title)));
assert.ok(!auditYouTubeRetention(tuned).issues.some((x) => /nhạc/i.test(x.title)));
// Người dùng tự chọn nhạc cho cả phim thì để yên
assert.ok(!varyMusic(long.map((s) => ({ ...s, by_hand: ["music"] })), "detective").some(Boolean));
// Phim chỉ có đoạn ngắn thì để yên
const mixed = long.slice(0, 30).map((s, i) => ({ ...s, audio: { music: (["mus_mystery", "mus_sad", "mus_dark"] as const)[Math.floor(i / 6) % 3] } }));
assert.ok(!varyMusic(mixed, "detective").some(Boolean));
// Nạp từng lượt 20 cảnh: nối cả các cảnh trước để biết nhạc đang chạy tới đâu
let step: DirectorSceneScript[] = [];
for (let k = 0; k < 100; k += 20) step = [...step, ...fillFilm(long.slice(k, k + 20), undefined, "detective", { film: long.slice(0, k + 20), spots: Array.from({ length: 20 }, (_, i) => k + i) }).scenes];
assert.ok(longestMusic(step)!.seconds <= 240, `nạp từng lượt: ${longestMusic(step)!.seconds} giây liền một bản`);

// ---- Dán JSON của vài cảnh đã sửa, có cảnh đổi cả lời kể
const revised = [{ ...film[6], title: "sửa hình" }, { ...film[14], dialogue: "Lời hoàn toàn khác hẳn bản cũ, viết lại từ đầu." }, { ...film[20], scene_id: "ma_khac" }];
const found = lookalikes(film, revised);
assert.deepEqual(found.map((l) => [l.at, l.by]), [[14, "id"], [20, "words"]], "cảnh trùng cả mã lẫn lời thì khỏi hỏi");
assert.equal(tellsNewPart(film, found, script), false);
const replacing = new Map(found.map((l) => [l.scene.scene_id, film[l.at].scene_id]));
const swapped = joinScenes(film, revised, script, replacing);
assert.deepEqual([swapped.scenes.length, swapped.replaced, swapped.added], [film.length, 3, 0]);
assert.deepEqual(swapped.scenes.map((s) => s.scene_id), film.map((s) => s.scene_id), "mã cảnh trong phim giữ nguyên");
assert.deepEqual([swapped.scenes[6].title, swapped.scenes[14].dialogue], ["sửa hình", revised[1].dialogue]);
assert.ok(film.every((s, i) => [6, 14, 20].includes(i) || swapped.scenes[i] === s), "các cảnh khác không bị đụng");
assert.equal(joinScenes(film, revised, script).added, 2, "chưa bảo thay thì vẫn là cảnh mới");
assert.deepEqual(repairIncoming(film, revised, script, {}, replacing).place.spots, [6, 14, 20]);
// Lượt mới mà Gemini đánh số lại từ 01: nhận ra nhờ kịch bản. Không có kịch bản thì không đoán
const again = lookalikes(film.slice(0, 12), round(12));
assert.ok(again.length >= 11);
assert.equal(tellsNewPart(film.slice(0, 12), again, script), true);
assert.equal(tellsNewPart(film.slice(0, 12), again, ""), false);
// Thay một cảnh giữa phim thì nhạc theo đoạn của chỗ đó, không theo cuối phim
const at = 30, one = fillFilm([long[at]], undefined, "detective", { film: long, spots: [at] }).scenes[0];
assert.equal(one.audio!.music, tuned[at].audio!.music);
console.log("longFilm: đạt");
