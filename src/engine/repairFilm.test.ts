import { readFileSync } from "node:fs";
import { checkScene, fillFilm, filmScore } from "./autoDirect";
import { settleScene } from "./contacts";
import { rawScenesOf, readGeminiReply } from "./geminiReply";
import { validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { honestFilmScore, repairFilm, repairIncoming, secondsToRead, stretchScene } from "./repairFilm";
import { wordTimes } from "./speechTiming";
import type { ActorConfig, DirectorSceneScript } from "./types";
import { unseenIn } from "./visible";
import { linesOf } from "./whoIsWho";

let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; console.error("HỎNG:", name); } };
const json = JSON.stringify;
const here = (path: string) => new URL(path, import.meta.url);

// ---- Tám cảnh thật do Gemini viết: đọc lời kể thì sai nhiều chỗ, mà máy chấm cũ cho 98 điểm
const real: { cast: { id: string; name: string }[]; scenes: DirectorSceneScript[] } = JSON.parse(readFileSync(here("./repairFilm.fixture.json"), "utf8"));
const before = json(real.scenes);
const cast = real.cast;
const out = repairFilm(real.scenes, { cast });
const film = fillFilm(out.scenes);
const act = (s: DirectorSceneScript, id: string) => s.actors.find((a) => a.id === id) as ActorConfig;
const [MINH, LINH, LAN, HOANG] = ["char_bac_si_minh", "char_linh", "char_ba_lan", "char_ong_hoang"];
ok(json(real.scenes) === before, "không được đụng tới JSON gốc");
ok(!repairFilm(out.scenes, { cast }).fixes.flat().length, "chạy lần hai không còn gì để sửa");
ok(out.scenes.every((s, i) => s.scene_id === real.scenes[i].scene_id && s.dialogue === real.scenes[i].dialogue), "giữ mã cảnh và lời kể");
ok(out.scenes.every((s) => validateDirectorScript(JSON.parse(json(s))).normalized), "cảnh đã sửa vẫn hợp lệ");

const [c1, c2, c3, c4, , c6, c7, c8] = film.scenes;
ok(!act(c8, MINH).actions!.some((x) => x.do === "shiver"), "cảnh 8: Minh không run, kể cả sau khi bù");
ok(act(c8, LINH).actions!.filter((x) => x.do === "shiver").length === 1, "cảnh 8: Linh run một lần, không bị chèn thêm");
ok(!act(c8, LINH).actions!.some((x) => x.auto && x.atSec < 5.5), "cảnh 8: việc tự bù không cắt ngang lúc Linh đang run");
ok(!act(c8, LINH).actions!.some((x) => x.do === "look_back"), "cảnh 8: Linh không quay đi lúc đang bị hỏi");
const doorX = 1540;
ok(Math.abs(evaluateActorAtTime(act(c8, LINH), 1, c8.duration_sec).groundCoords.x - doorX) < 200, "cảnh 8: Linh đứng nơi cửa");
ok(act(c8, MINH).speaks?.length === 1 && act(c8, LINH).speaks?.length === 1, "cảnh 8: mỗi người một câu");
ok(act(c8, MINH).speaks![0].atSec + act(c8, MINH).speaks![0].lastsSec <= act(c8, LINH).speaks![0].atSec + 0.01, "cảnh 8: hai người không nói đè nhau");
ok([c6, c7, c8].every((s) => act(s, HOANG)), "ông Hoàng nằm nguyên từ cảnh 4 tới cảnh 8");
ok([4, 5, 6, 7].every((i) => film.scenes[i].events?.some((e) => e.do === "open" && e.atSec === 0)), "cửa đã phá thì vẫn mở");
ok(act(c7, MINH).actions!.at(-1)!.do === "put_down", "cảnh 7: đặt khay trà xuống trước khi hết cảnh");
const walk = settleScene(c7).actors.find((a) => a.id === MINH)!;
ok(Math.abs(evaluateActorAtTime(walk, 0, c7.duration_sec).groundCoords.x - evaluateActorAtTime(walk, 5, c7.duration_sec).groundCoords.x) > 90, "cảnh 7: bước lại gần phải thấy được");
ok(c3.place === "corridor" && c3.environment_items.length === 1 && !c3.details?.length, "cảnh 3: đứng ngoài cửa, không ở trong phòng khoá");
ok(c2.place === "living_room", "cảnh 2: ở phòng khách như lời kể");
ok(evaluateActorAtTime(settleScene(c4).actors.find((a) => a.id === MINH)!, 7.2, c4.duration_sec).facing === "left", "cảnh 4: sững người thì nhìn về phía ông Hoàng");
ok(film.scenes.every((s) => s.duration_sec! >= secondsToRead(s.dialogue!) - 0.5), "đủ giờ đọc hết lời kể");
ok(film.scenes.every((s) => checkScene(s, true).score >= 95), "đủ góc máy sau khi kéo dài");
ok(c1.details!.filter((d) => d.offsetY === -98 || d.offsetY === -99).length === 2 && c1.details!.find((d) => d.id === "det_de_ham")!.offsetY === 0, "đồ trên bàn lên đúng mặt bàn, đế hâm dưới đất để yên");
ok([c4, c6, c7, c8].every((s) => act(s, HOANG).pose === "pose_slumped_desk" && s.environment_items.some((e) => e.asset_id === "structure_wooden_chair")), "gục trên bàn thì ngồi ghế, gục đầu, không nằm dài trên mặt bàn");
ok(c2.details!.some((d) => d.asset_id === "detail_pendulum_clock"), "lời kể có đồng hồ quả lắc thì phòng phải có");
{
  const x = (s: DirectorSceneScript, id: string) => s.details!.find((d) => d.id === id)!.offsetX!;
  ok(x(c1, "det_lo_thuoc") - x(c1, "det_ban_tra_am_chen") > 75, "khay trà và lọ thuốc không chồng lên nhau");
  ok([c4, c6, c7, c8].every((s) => x(s, "det_lo_thuoc") === x(c1, "det_lo_thuoc")), "đồ đã xếp lại thì đứng một chỗ ở mọi cảnh");
}
ok(film.scenes.every((s) => !unseenIn(s).length), "thứ đang được kể đều thấy trên hình");
ok(act(c2, LAN).name === "Bà Lan", "biết tên nhân vật từ rắc-co");
ok(out.doubts[3].length >= 1 && out.doubts[0].length === 2 && out.doubts[0].some((d) => d.outside?.building === "structure_hill_villa"), "chỗ không chắc, và nơi chốn chưa cho xem từ ngoài, thì để vào Cần xem lại");

const stored = repairFilm(film.scenes, { cast, retime: false });
ok(!stored.fixes.flat().length, `phim đã nạp không bị đòi sửa thêm: ${stored.fixes.flat().map((f) => f.text).join("; ")}`);
ok(json(stored.doubts.map((d) => d.length)) === json(out.doubts.map((d) => d.length)), "nạp xong, Cần xem lại vẫn còn đủ những chỗ không chắc");

const wrong = real.scenes.map((_, i) => out.fixes[i].length + out.doubts[i].length);
ok(filmScore(real.scenes) >= 95 && honestFilmScore(real.scenes, wrong) < 85, `điểm gốc phải tụt đúng thực tế, đang là ${honestFilmScore(real.scenes, wrong)}`);
ok(honestFilmScore(film.scenes, out.doubts.map((d) => d.length), true) > honestFilmScore(real.scenes, wrong), "sửa xong điểm phải cao hơn");

// Tắt từng chỗ thì đúng chỗ đó giữ như JSON, tắt hết thì như chưa sửa gì
const keys = out.fixes.flat().map((f) => f.key);
ok(new Set(keys).size === keys.length, "khoá không trùng");
for (const key of keys) ok(json(repairFilm(real.scenes, { cast, skip: new Set([key]) }).scenes) !== json(out.scenes), `tắt được ${key}`);
let off = new Set(keys);
for (let k = 0; k < 4; k++) off = new Set([...off, ...repairFilm(real.scenes, { skip: off }).fixes.flat().map((f) => f.key)]);
ok(json(repairFilm(real.scenes, { skip: off }).scenes) === before, "tắt hết thì y như JSON");

// Nối vào phim: chỉ sửa cảnh mới, cảnh cũ chỉ để đối chiếu
const joined = repairIncoming(out.scenes.slice(0, 7), real.scenes.slice(7), "", { cast });
ok(joined.scenes.length === 1 && act(joined.scenes[0], HOANG) && joined.scenes[0].events?.some((e) => e.do === "open"), "cảnh nối thêm vẫn nối tiếp cảnh cuối của phim");
const clash = repairIncoming(out.scenes.slice(0, 7), [{ ...real.scenes[7], scene_id: real.scenes[0].scene_id }], "", { cast });
ok(clash.scenes[0].scene_id === real.scenes[0].scene_id && act(clash.scenes[0], HOANG), "mã trùng cảnh cũ vẫn tìm đúng chỗ");
ok(repairFilm(real.scenes, { cast, retime: false }).scenes.every((s, i) => s.duration_sec === real.scenes[i].duration_sec), "phim đã có giọng thì không đổi độ dài");

// ---- JSON tốt trong skill: không được sửa gì
for (const file of ["../../skill/4. Đạo diễn chia cảnh.txt", "../../skill/3. Bóc tách nhân vật và bối cảnh.txt"]) {
  let text = "";
  try { text = readFileSync(here(file), "utf8"); } catch { continue; }
  for (const [block] of text.matchAll(/```json\s*[\s\S]*?```/g)) {
    if (!block.includes("scene_id") || !block.includes("dialogue")) continue;
    const good = rawScenesOf(readGeminiReply(block).values).map((s) => validateDirectorScript(s).normalized!).filter(Boolean);
    const r = repairFilm(good);
    ok(!r.fixes.flat().length, `JSON mẫu bị sửa: ${r.fixes.flat().map((f) => f.text).join("; ")}`);
    ok(json(r.scenes) === json(good), "JSON mẫu phải y nguyên");
  }
}

// ---- Từng luật, trên cảnh nhỏ
const person = (id: string, base: string, slot: string, extra: object = {}) => ({ id, base, slot, facing: "left", pose: "pose_standing", ...extra });
const make = (dialogue: string, actors: object[], extra: object = {}) =>
  validateDirectorScript({ scene_id: "t", title: "Thử", duration_sec: 12, dialogue, theme: "modern_indoor", place: "office", lighting: { sky_preset: "dim_indoor_night" }, camera: { shot: "wide", target_slot: "center" }, environment_items: [{ asset_id: "structure_wooden_latch_door", slot: "far_right" }], actors, ...extra }).normalized!;
const names = [{ id: "a", name: "Nam" }, { id: "b", name: "Hoa (Cô bán hàng)" }, { id: "c", name: "Tuấn" }];
const speakers = (s: DirectorSceneScript) => linesOf(repairFilm([s], { cast: names }).scenes[0]).map((l) => (l.sure ? l.speaker?.id : l.speaker ? `(${l.speaker.id})` : "?")).join("");
const pair = [person("a", "male_adult", "mid_left"), person("b", "female_adult", "mid_right")];
ok(speakers(make('Nam nhìn quanh. "Có ai không, trả lời đi." Hoa giật mình.', pair)) === "?", "trước và sau câu nói là hai người khác nhau thì không đoán");
ok(speakers(make('Nam nhìn quanh. "Có ai không, trả lời đi."', pair)) === "(a)", "người vừa được kể có lẽ là người nói, nhưng chưa chắc");
ok(speakers(make('"Có ai không?" Nam hỏi. "Tôi đây, vào đi." Hoa đáp.', pair)) === "ab", "hai câu, hai người nói");
ok(speakers(make('"Có ai không vậy?" Tiếng ai đó vọng lại.', pair)) === "?", "không rõ ai nói thì không đoán");
const two = make("Anh thở dài nhìn ra cửa. Trời vẫn mưa.", [person("a", "male_adult", "mid_left"), person("c", "male_adult", "mid_right", { actions: [{ do: "sigh", atSec: 0.9 }] })]);
ok(!repairFilm([two], { cast: names }).fixes[0].length, "chữ anh mà có hai người đàn ông thì không chuyển việc cho ai");
const together = make("Nam cùng Hoa run rẩy nhìn nhau.", [person("a", "male_adult", "mid_left", { actions: [{ do: "shiver", atSec: 1.5 }] }), person("b", "female_adult", "mid_right")]);
ok(!repairFilm([together], { cast: names }).fixes[0].some((f) => f.key.includes("who")), "việc của cả hai người thì để yên");
const shut = [make("Nam mở cửa bước ra.", [pair[0]], { events: [{ do: "open", target: "structure_wooden_latch_door", atSec: 2 }] }), make("Hoa đóng cửa lại rồi ngồi im.", [pair[1]], { scene_id: "t2" })];
ok(!repairFilm(shut, { cast: names }).fixes[1].some((f) => f.key.includes("door")), "có người đóng cửa thì cửa không mở sẵn");
const later = [shut[0], make("Sáng hôm sau, Hoa quét nhà.", [pair[1]], { scene_id: "t3" })];
ok(!repairFilm(later, { cast: names }).fixes[1].length, "sang hôm sau thì không nối tiếp đồ đạc");
ok(repairFilm([make("Tuấn lao vào giữa phòng, thở dốc.", pair), make("Nam nhìn quanh.", [person("c", "male_adult", "center")], { scene_id: "t4" })], { cast: names }).doubts[0].length === 1, "nhắc người không có mặt thì báo");

// Kéo dài cảnh: mốc giờ vẫn trùng đúng chữ cũ
const long = make("Nam bước ra giữa phòng rồi nhìn quanh, im lặng một lúc lâu, sau đó mới khẽ thở dài và quay lưng đi về phía cánh cửa gỗ ở cuối căn phòng tối om, không nói thêm một lời nào.", [person("a", "male_adult", "mid_left")], { duration_sec: 8 });
const words = wordTimes(long.dialogue!, 8);
const cue = words.findIndex((w) => w.word === "thở");
const timed = { ...long, actors: [{ ...long.actors[0], actions: [{ do: "sigh" as const, atSec: words[cue].at }] }] };
ok(Math.abs(stretchScene(timed, 16).actors[0].actions![0].atSec - wordTimes(long.dialogue!, 16)[cue].at) < 0.02, "kéo dài cảnh mà động tác vẫn đúng chữ");

// ---- JSON hỏng đủ kiểu: không được đổ, sửa lần hai không đổi nữa
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let round = 0; round < 60; round++) {
  const messy = real.scenes.map((s) => {
    const c = JSON.parse(json(s));
    const spoil = (o: any) => { for (const k of Object.keys(o)) if (rand() < 0.12 && !["scene_id"].includes(k)) { if (rand() < 0.5) delete o[k]; else o[k] = [null, "", -5, "lạ", [], {}][Math.floor(rand() * 6)]; } else if (o[k] && typeof o[k] === "object") spoil(o[k]); };
    spoil(c);
    return validateDirectorScript(c).normalized;
  }).filter(Boolean) as DirectorSceneScript[];
  try {
    const once = repairFilm(messy, { cast });
    fillFilm(once.scenes);
    const twice = repairFilm(once.scenes, { cast }).fixes.flat();
    ok(!twice.length, `lượt ${round}: sửa xong vẫn còn ${twice.map((f) => f.key + " " + f.text).slice(0, 2).join("; ")}`);
  } catch (e) {
    ok(false, `lượt ${round}: đổ vỡ, ${e instanceof Error ? e.stack?.slice(0, 300) : e}`);
  }
}

if (failed) { console.error(`repairFilm: ${failed} chỗ hỏng`); process.exit(1); }
console.log("repairFilm: đạt");
