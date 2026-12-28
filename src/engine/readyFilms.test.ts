import { readFileSync } from "node:fs";
import { episodeTitle, filmTitle, nameToLoad, prepareEpisode, type ReadyFilm } from "./readyFilms";

let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; console.error("HỎNG:", name); } };
const throws = (work: () => unknown, words: string, name: string) => { try { work(); ok(false, name); } catch (err) { ok(String(err).includes(words), `${name}: ${err}`); } };

// ---- Tên phim, tên tập
const film = (over: Partial<ReadyFilm>): ReadyFilm => ({ folder: "chu-ky", episodes: [], ...over });
const ep = (number: number, title?: string) => ({ number, title, sceneCount: 1, seconds: 6, hasRaccord: true, hasScript: true });
const series = film({ episodes: [ep(1, "Chữ ký, tập 1: Cuộc gọi"), ep(2)] });
ok(filmTitle(series) === "Chữ ký", "tên phim lấy từ rắc-co");
ok(episodeTitle(series.episodes[0]) === "Cuộc gọi", "tên tập");
ok(nameToLoad(series, series.episodes[1]) === "Chữ ký, tập 2", "tập chưa có tên");
ok(filmTitle(film({ heading: "Tên trong tổng quan", episodes: series.episodes })) === "Tên trong tổng quan", "tổng quan được ưu tiên");
ok(filmTitle(film({ episodes: [ep(1, "Chiếc thìa bạc")] })) === "Chiếc thìa bạc" && episodeTitle(ep(1, "Chiếc thìa bạc")) === "", "phim một tập");
ok(filmTitle(film({ episodes: [ep(1)] })) === "chu-ky", "không có gì thì dùng tên thư mục");

// ---- Nạp một tập
const { scenes }: { scenes: { scene_id: string; dialogue?: string }[] } = JSON.parse(readFileSync(new URL("./repairFilm.fixture.json", import.meta.url), "utf8"));
const script = scenes.map((s) => s.dialogue ?? "").join("\n");
const raccord = JSON.stringify({ title: "A", characters: [{ id: "x", name: "X" }], environments: [{ id: "e", name: "E" }] });
const whole = prepareEpisode({ raccord, scenes: [JSON.stringify(scenes)], script });
ok(whole.scenes.length === scenes.length && whole.characters.length === 1 && whole.environments.length === 1 && whole.script === script, "đủ cảnh, rắc-co, kịch bản");
ok(!whole.warnings.some((w) => w.label.includes("kịch bản")), "khớp kịch bản thì không nhắc");
const split = prepareEpisode({ raccord, scenes: [JSON.stringify(scenes.slice(0, 3)), JSON.stringify(scenes.slice(3))], script });
ok(split.scenes.map((s) => s.scene_id).join() === whole.scenes.map((s) => s.scene_id).join(), "chia hai file vẫn ra đúng thứ tự");
ok(prepareEpisode({ raccord: "", scenes: [JSON.stringify(scenes)], script: "" }).warnings[0].label.includes("rắc-co"), "thiếu rắc-co thì nhắc");
ok(prepareEpisode({ raccord, scenes: [JSON.stringify(scenes.slice(0, -1))], script }).warnings.some((w) => w.label.includes("kịch bản")), "thiếu cảnh cuối thì nhắc");
throws(() => prepareEpisode({ raccord: "{", scenes: [JSON.stringify(scenes)], script }), "rắc-co", "rắc-co hỏng");
throws(() => prepareEpisode({ raccord, scenes: ["[]"], script }), "cảnh", "không có cảnh");
throws(() => prepareEpisode({ raccord, scenes: [JSON.stringify(scenes).slice(0, -400)], script }), "bị", "file cụt");

if (failed) { console.error(`${failed} chỗ hỏng`); process.exit(1); }
console.log("readyFilms: ổn");
