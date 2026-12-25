/** Chạy: npx tsx src/engine/filmAssembly.test.ts */
import assert from "node:assert/strict";
import { readGeminiReply } from "./geminiReply";
import { coverScript, sameWords } from "./scriptCoverage";
import { joinScenes, missingPrompt, nextRoundPrompt, uniqueIds } from "./filmAssembly";
import type { DirectorSceneScript } from "./types";

const read = (t: string) => readGeminiReply(t).values;
const scene = (scene_id: string, dialogue: string) => ({ scene_id, dialogue, theme: "modern_indoor", lighting: {}, environment_items: [], actors: [] }) as unknown as DirectorSceneScript;

// JSON đúng thì đọc ra y hệt JSON.parse và không báo đã sửa
const tricky = [{ a: "x, \"y\": z", b: [1, -2.5e3, true, null, "", "\u00e0\n\\"], c: { d: [], e: {} } }, { "khoá lạ": "Anh nói: \"đi\", rồi thôi." }];
for (const text of [JSON.stringify(tricky), JSON.stringify(tricky, null, 2)]) {
  const r = readGeminiReply(text);
  assert.deepEqual(r.values, [tricky]);
  assert.equal(r.repaired, false);
  assert.equal(r.wasCut, false);
}

// Cả câu trả lời: lời dẫn, khối JSON, dòng tiến độ, bàn giao
assert.deepEqual(read('Đây là lượt 1 [Hồi 1]:\n```json\n[{"a":1}]\n```\nĐã xong lượt 1. Nhắn "Tiếp tục".\n- `place`: port'), [[{ a: 1 }]]);
// Nhiều lượt dán liền nhau, lượt giữa bị ngắt không nuốt lượt sau
const many = readGeminiReply('```json\n[{"a":1}]\n```\nxong\n```json\n[{"a":2},{"a":3,"t":"dở da\n```\ntiếp\n```json\n[{"a":4}]\n```');
assert.equal(many.values.length, 3);
assert.equal(many.wasCut, true);
assert.equal((many.values[1] as object[]).filter((s) => !many.cut.has(s)).length, 1);
assert.deepEqual(many.values[2], [{ a: 4 }]);

// Các lỗi Gemini hay mắc
assert.deepEqual(read('[{"dialogue": "Anh nói "đi đi", rồi "chạy" mất.", "n": 1,}, // chú thích\n {"dialogue": "ông bảo "thôi""},]'), [[{ dialogue: 'Anh nói "đi đi", rồi "chạy" mất.', n: 1 }, { dialogue: 'ông bảo "thôi"' }]]);
assert.deepEqual(read('[{"a": "x"\n "b": 2}\n{"a": 3}]'), [[{ a: "x", b: 2 }, { a: 3 }]]);
assert.deepEqual(read('[{"url": "https://a.b/c", "a": "đường 3/2 // không phải chú thích"}]'), [[{ url: "https://a.b/c", a: "đường 3/2 // không phải chú thích" }]]);
assert.throws(() => read('[{a: 1}, {"b" 2}]'), /Dòng 1/);
assert.deepEqual(read("không có gì"), []);

// Bị ngắt ở mọi vị trí đều không ném lỗi và không bao giờ coi cảnh dở là cảnh đủ
const full = JSON.stringify([{ id: "a", list: [{ x: 1 }, "s"], ok: true }, { id: "b", n: 12, last: "hết" }]);
for (let k = 2; k < full.length; k++) {
  const r = readGeminiReply(full.slice(0, k));
  const done = ((r.values[0] ?? []) as Array<{ last?: string; ok?: boolean }>).filter((s) => !r.cut.has(s));
  assert.ok(done.every((s) => s.ok || s.last === "hết"), full.slice(0, k));
}

const script = "HỒI MỘT\nMưa rơi trên mái tôn. Minh ngồi một mình trong chòi, nghe tiếng thép rít.\nAnh đứng dậy. Ngoài sân, thùng BN 8402 đã biến mất.\n\nÔng Bền bước vào, không nói gì. Ông đặt bình trà xuống bàn.\nHết ca.";
const s1 = scene("canh_01", "Mưa rơi trên mái tôn."), s2 = scene("canh_02", "Minh ngồi một mình trong chòi, nghe tiếng thép rít."), s3 = scene("canh_03", "Anh đứng dậy."), s4 = scene("canh_04", "Ngoài sân, thùng BN 8402 đã biến mất."), s5 = scene("canh_05", "Ông Bền bước vào, không nói gì.");
const cover = (list: DirectorSceneScript[]) => coverScript(script, list.map((s) => s.dialogue!));

const ok = cover([s1, s2, s3, s4, s5]);
assert.deepEqual([ok.missing, ok.changed, ok.extra, ok.repeated, ok.headings], [[], [], [], [], ["HỒI MỘT"]]);
assert.ok(ok.nextWords.startsWith("Ông đặt bình trà"));
// Sót một câu, sai một chữ, lặp một câu, thêm một câu lạ
const bad = cover([s1, s2, s4, scene("x", "Ông Bền đi vào, không nói gì."), s1, scene("y", "Trời ơi con mèo nhà ai kêu to thế")]);
assert.deepEqual(bad.missing.map((m) => [m.text, m.afterScene]), [["Anh đứng dậy", 1]]);
assert.deepEqual(bad.changed.map((c) => c.scene), [3]);
assert.deepEqual(bad.repeated.map((c) => c.scene), [4]);
assert.deepEqual(bad.extra.map((c) => c.scene), [5]);

assert.ok(sameWords("Mưa rơi, trên mái tôn!", "mưa rơi trên mái tôn"));
assert.ok(!sameWords("Mưa rơi trên mái tôn", "Ông Bền bước vào"));

// Lượt sau đánh số lại từ đầu: phải nối thêm, không được đè
const restarted = joinScenes([s1, s2], [scene("canh_01", s3.dialogue!), scene("canh_02", s4.dialogue!)], script);
assert.deepEqual(restarted.scenes.map((s) => [s.scene_id, s.dialogue]), [["canh_01", s1.dialogue], ["canh_02", s2.dialogue], ["canh_01_2", s3.dialogue], ["canh_02_2", s4.dialogue]]);
assert.deepEqual([restarted.replaced, restarted.added, restarted.renamed, restarted.firstIndex, restarted.insertedAfter], [0, 2, 2, 2, null]);
// Bản sửa: thay đúng chỗ. Đoạn sót: chèn vào giữa
const fixed = { ...s2, title: "mới" };
assert.equal(joinScenes([s1, s2, s4], [fixed], script).scenes[1], fixed);
const filled = joinScenes([s1, s2, s4, s5], [s3], script);
assert.deepEqual(filled.scenes.map((s) => s.scene_id), ["canh_01", "canh_02", "canh_03", "canh_04", "canh_05"]);
assert.equal(filled.insertedAfter, 2);
assert.equal(new Set(uniqueIds([s1, s1, s1]).map((s) => s.scene_id)).size, 3);

assert.match(nextRoundPrompt(script, [s1, s2])!, /bắt đầu đúng từ: "Anh đứng dậy/);
assert.equal(nextRoundPrompt(script, [s1, s2, s3, s4, s5, scene("canh_06", "Ông đặt bình trà xuống bàn. Hết ca.")]), null);
assert.match(missingPrompt(script, [s1, s2, s4])!, /Sau cảnh canh_02: "Anh đứng dậy"/);
assert.equal(missingPrompt(script, [s1, s2, s3]), null);

// Truyện dài vẫn nhanh
const vocab = Array.from({ length: 900 }, (_, k) => `từ${k}`);
const longWords = Array.from({ length: 9000 }, (_, k) => vocab[(k * k * 7 + k * 31) % 900]);
const longScript = longWords.join(" ");
const lines = Array.from({ length: 600 }, (_, k) => longWords.slice(k * 15, k * 15 + 15).join(" "));
const t0 = performance.now();
const long = coverScript(longScript, lines);
assert.equal(long.missing.length + long.changed.length + long.extra.length, 0);
assert.ok(performance.now() - t0 < 4000, `${performance.now() - t0}ms`);
console.log("filmAssembly: đạt", Math.round(performance.now() - t0), "ms");
