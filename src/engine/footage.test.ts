/** Chạy: npx tsx src/engine/footage.test.ts */
import assert from "node:assert/strict";
import { exportProblems } from "../components/ExportChecks";
import { nextRoundPrompt } from "./filmAssembly";
import { footageTime, heardScene, insertedScene, longestClip, missingFootage, storyScenes, trimClip } from "./footage";
import { auditYouTubeRetention } from "./retentionAudit";
import { carryVoices } from "./ttsService";
import type { DirectorSceneScript, FootageConfig } from "./types";
import { generateYouTubePackaging } from "./youtubePackaging";

const scene = (id: string, dialogue: string, footage?: FootageConfig): DirectorSceneScript => ({
  scene_id: id, title: `Tên ${id}`, duration_sec: 10, theme: "rural_graveyard", lighting: { sky_preset: "foggy_night" }, environment_items: [], actors: [], dialogue,
  audio: { ambience: "amb_rain_heavy", music: "mus_dark" }, ...(footage ? { footage } : {}),
} as DirectorSceneScript);
const video: FootageConfig = { file: "abc-1.mp4", name: "chuyến đi.mp4", kind: "video", sound: "scene", fit: "contain", lengthSec: 7.52, hasSound: true };

// Đoạn chèn: dài đúng bằng video (khớp khung hình), dùng tiếng của video
const clip = insertedScene(video);
assert.equal(clip.title, "chuyến đi");
assert.ok(Math.abs(clip.duration_sec! - 7.52) < 1 / 30);
assert.equal(clip.footage!.sound, "own");
assert.equal(insertedScene({ ...video, kind: "image", lengthSec: undefined }).duration_sec, 5);

// Cắt đoạn chèn không vượt ra ngoài video
const cut = trimClip(clip, 5, 20);
assert.equal(cut.footage!.startSec, 5);
assert.equal(cut.duration_sec, longestClip(clip.footage!, 5));
assert.ok(trimClip(clip, 99, 5).footage!.startSec! < 7.52);
// Hết video thì đứng ở hình cuối
assert.equal(footageTime({ ...video, startSec: 2 }, 1), 3);
assert.ok(footageTime(video, 60) < 7.52);

// Tiếng: giữ thì nguyên cả cảnh, tắt thì không còn giọng, nhạc, phụ đề
const kept = scene("a", "Xin chào", video);
assert.equal(heardScene(kept), kept);
const quiet = heardScene({ ...kept, footage: { ...video, sound: "mute" } });
assert.deepEqual([quiet.scene_id, quiet.dialogue, quiet.audio], ["", "", { ambience: "none", music: "none" }]);

// Mốc YouTube: các cảnh sau lùi đúng bằng đoạn chèn, tên file không lọt vào mục lục
const five = { ...clip, duration_sec: 5 };
const [a, b] = [scene("a", "Một."), scene("b", "Hai.")];
assert.equal(generateYouTubePackaging([a, five, b], "drama").chaptersText, "00:00 - Tên a\n00:15 - Tên b");
assert.equal(generateYouTubePackaging([five, a, b], "drama").chaptersText, "00:00 - Tên a\n00:15 - Tên b");
assert.equal(generateYouTubePackaging([a, b], "drama", undefined, 4).chaptersText, "00:00 - Tên a\n00:14 - Tên b");

// Đoạn chèn không phải chuyện kể
assert.deepEqual(storyScenes([a, five, b]), [a, b]);
assert.match(nextRoundPrompt("Một. Hai. Ba bốn năm sáu bảy.", [a, b, five])!, /Phim đã có 2 cảnh/);
assert.ok(!auditYouTubeRetention([a, five, b]).issues.some((i) => i.sceneIndex === 1));
assert.deepEqual(missingFootage([a, five]), [1]);
assert.ok(exportProblems([a, five], "").some((p) => p.includes("cảnh 2")));

// Nạp lại JSON mà lời kể không đổi thì giữ hình đã thay
assert.equal(carryVoices([kept], [scene("a", "xin chào!")])[0].footage, video);
assert.equal(carryVoices([kept], [scene("a", "Câu khác")])[0].footage, undefined);
console.log("footage: đạt");
