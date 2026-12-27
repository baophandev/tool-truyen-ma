import { fillFilm } from "./autoDirect";
import { validateDirectorScript } from "./layoutRouter";
import { repairFilm } from "./repairFilm";
import { auditYouTubeRetention } from "./retentionAudit";
import { soundsTold, varyMusic } from "./soundDirect";
import type { DirectorSceneScript } from "./types";
import { steppingAside, toldIn, unseenIn } from "./visible";

let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; console.error("HỎNG:", name); } };
const person = (id: string, extra: object = {}) => ({ id, name: id, base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "left", slot: "mid_right", ...extra });
const make = (extra: object): DirectorSceneScript => validateDirectorScript({
  scene_id: "c", theme: "modern_indoor", place: "office", duration_sec: 8, lighting: { sky_preset: "stormy_dark", fog_density: 0.2 },
  environment_items: [{ asset_id: "structure_office_desk_files", slot: "mid_left", scale: 1.2 }],
  details: [{ id: "tra", asset_id: "detail_steaming_teacup_tray", slot: "mid_left", offsetX: 0, offsetY: -98 }], actors: [person("minh")], ...extra,
}).normalized!;
const LINE = "Trên bàn lúc ấy vẫn còn chiếc tách trà gốm bốc khói nhè nhẹ trong căn phòng lạnh.";

// Lời kể nhắc món nào
const away = make({ dialogue: LINE, camera: { shot: "face", target_actor_id: "minh" } });
ok(toldIn(away)[0]?.id === "tra", "biết lời kể đang nói tới tách trà");
ok(unseenIn(away)[0]?.why === "out", "máy quay mặt người thì tách trà ở ngoài khung");
const near = make({ dialogue: LINE, camera: { shot: "close_up", target_prop: "tra" } });
ok(!unseenIn(near).length, "cận tách trà thì thấy");
ok(!toldIn(make({ dialogue: "Trên bàn không có tách trà nào." })).length, "không có tách trà thì không đòi cho xem");
ok(!toldIn(make({ dialogue: 'Minh hỏi: "Tách trà của ai?" rồi im lặng.' })).length, "tách trà trong câu thoại thì không tính");

// Công cụ tự thêm góc máy
const filled = fillFilm([away]).scenes[0];
ok(!unseenIn(filled).length && filled.camera!.keyframes!.some((k) => k.auto && k.target_prop === "tra"), "tự cắt sang tách trà đúng lúc được nhắc");
ok(auditYouTubeRetention([away]).score < auditYouTubeRetention([filled]).score, "máy chấm trừ điểm khi hình không cho thấy thứ đang kể");

ok(fillFilm([{ ...away, duration_sec: 8.37 }]).scenes[0].duration_sec === 8.37, "bù thêm không làm lệch độ dài đã khớp giọng");

// Người đứng che thì tránh ra trong góc cận, người đang cầm thì ở lại
const blocked = make({ dialogue: LINE, actors: [person("minh", { slot: "mid_left", offsetX: 0 })], camera: { shot: "close_up", target_prop: "tra" } });
const box = [{ id: "tra", box: { x0: 550, x1: 650, y0: 660, y1: 702 } }];
ok(steppingAside(blocked, blocked.actors, box, 3).has("minh"), "người đứng che tách trà phải tránh ra");
ok(!steppingAside({ ...blocked, camera: { shot: "medium", target_actor_id: "minh" } }, blocked.actors, box, 3).size, "góc quay người thì không ai biến mất");

// Tiếng động và nhạc
const heard = (dialogue: string) => soundsTold(make({ dialogue })).map((s) => s.cue.id);
ok(heard("Đồng hồ vừa điểm chín giờ thì có tiếng thét thất thanh vang lên.").join() === "sfx_clock_chime,sfx_scream_terror", "đồng hồ điểm và tiếng thét");
ok(!heard("Cả đêm không có tiếng sấm nào.").length, "không có tiếng sấm thì không thêm sấm");
ok(!heard("Anh đạt điểm chín môn toán.").length, "điểm chín môn toán không phải tiếng đồng hồ");
const film = ["Mưa rơi.", "Có tiếng thét.", "Ông nằm gục trên bàn.", "Bà ngồi im.", "Trời sáng."].map((dialogue, i) => ({ ...make({ dialogue, audio: { ambience: "amb_rain_heavy", music: "mus_mystery" } }), scene_id: `c${i}` }));
ok(varyMusic(film, "detective").join() === ",mus_dark,mus_dark,,", "cao trào đổi nhạc, cảnh khác giữ nguyên");
ok(!varyMusic(film.map((s, i) => (i ? s : { ...s, audio: { ...s.audio!, music: "mus_sad" as const } }))).some(Boolean), "phim đã có hai bản nhạc thì để yên");
const tuned = fillFilm(film, new Set(), "detective").scenes;
ok(tuned[1].audio?.music === "mus_dark" && fillFilm(tuned, new Set(["c1|nhạc"]), "detective").scenes[1].audio?.music === "mus_mystery", "tắt đi thì trả lại bản nhạc cũ");

// Mở phim không được bằng màn đen
ok(!repairFilm([{ ...near, transitionIn: "fade_black" }]).scenes[0].transitionIn, "bỏ màn đen ở cảnh đầu phim");

if (failed) throw new Error(`visible: ${failed} chỗ hỏng`);
console.log("visible: đạt");
