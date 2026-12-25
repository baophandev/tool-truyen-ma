import { fillFilm, type Addition } from "./autoDirect";
import { validateDirectorScript } from "./layoutRouter";
import { dressFilm } from "./places";
import { repairFilm, secondsToRead } from "./repairFilm";
import type { DirectorSceneScript } from "./types";

/**
 * BA TRUYỆN TỰ VIẾT, KHÁC HẲN NHAU: truyện ma kể ngôi thứ nhất, cổ tích, chuyện gia đình.
 * Mỗi cảnh ghi rõ chỗ nào sai và phải sửa. Chỗ không ghi mà bị sửa là SỬA NHẦM, tệ hơn bỏ sót.
 */
let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; console.error("HỎNG:", name); } };

type Kind = "length" | "place" | "body" | "open" | "down" | "who" | "voice" | "top" | "far" | "spot" | "face";
const kindOf = (f: Addition): Kind => {
  const key = f.key.split("|sửa|")[1];
  return key === "door" ? "open" : key.startsWith("door") ? "spot" : (["length", "place", "body", "down", "who", "voice", "top", "far", "face"] as const).find((k) => key.startsWith(k))!;
};
interface Take { say: string; people?: object[]; wants?: Kind[]; doubts?: number; about?: string; [more: string]: unknown }
const at = (onWords: string, doing: string, more: object = {}) => ({ do: doing, onWords, ...more });
const who = (id: string, base: string, slot: string, more: object = {}) => ({ id, base, slot, facing: "left", pose: "pose_standing", ...more });
const DOOR = "structure_wooden_latch_door";

function story(name: string, cast: { id: string; name: string }[], set: object, takes: Take[]) {
  const scenes = takes.map(({ say, people = [], wants: _w, doubts: _d, about: _a, ...more }, i) =>
    validateDirectorScript({ scene_id: `${name}_${i + 1}`, title: "Cảnh", duration_sec: Math.max(5, Math.ceil(secondsToRead(say))), dialogue: say, actors: people, camera: { shot: "wide", target_slot: "center" }, ...set, ...more }).normalized!);
  const film = dressFilm(scenes);
  const out = repairFilm(film, { cast });
  takes.forEach((t, i) => {
    const got = out.fixes[i].map(kindOf);
    const wants = [...(t.wants ?? [])];
    for (const [k, f] of out.fixes[i].entries()) {
      const hit = wants.indexOf(got[k]);
      if (hit >= 0) wants.splice(hit, 1);
      else ok(false, `${name} cảnh ${i + 1} SỬA NHẦM (${t.about ?? t.say.slice(0, 50)}): ${f.text}`);
    }
    ok(!wants.length, `${name} cảnh ${i + 1} BỎ SÓT ${wants.join(", ")} (${t.about ?? t.say.slice(0, 50)})`);
    ok(out.doubts[i].length === (t.doubts ?? 0), `${name} cảnh ${i + 1}: chỗ ngờ phải là ${t.doubts ?? 0}, đang là ${out.doubts[i].length}: ${out.doubts[i].map((d) => d.text).join(" / ")}`);
  });
  ok(!repairFilm(out.scenes, { cast }).fixes.flat().length, `${name}: chạy lần hai không còn gì để sửa`);
  return { scenes: out.scenes, film: fillFilm(out.scenes).scenes };
}
const person = (s: DirectorSceneScript, id: string) => s.actors.find((a) => a.id === id)!;
const does = (s: DirectorSceneScript, id: string, doing: string) => Boolean(person(s, id).actions?.some((x) => x.do === doing));

// ---------------------------------------------------------------- Truyện ma, "tôi" kể
const hut = { theme: "thatched_house_interior", place: "thatched_house", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [{ asset_id: DOOR, slot: "far_right" }, { asset_id: "structure_small_wooden_table", slot: "mid_left" }] };
const toi = (slot: string, more: object = {}) => who("char_tam", "male_adult", slot, more);
const nam = (slot: string, more: object = {}) => who("char_ba_nam", "elder_hunched", slot, more);
const ti = (slot: string, more: object = {}) => who("char_ti", "creepy_child", slot, more);
const ghost = story("ma", [{ id: "char_tam", name: "Tâm" }, { id: "char_ba_nam", name: "Bà Năm" }, { id: "char_ti", name: "Thằng Tí" }], hut, [
  { say: "Đêm đó tôi khóa trái cửa từ bên trong, rồi ngồi co ro giữa căn nhà lá.", people: [toi("center")], about: "người kể tự khoá mình ở trong, không được đuổi ra hành lang" },
  { say: "Cánh cửa được khóa chặt từ bên trong mà vẫn rung lên từng hồi, tôi nín thở.", people: [toi("center", { actions: [at("nín thở", "freeze", { mood: "afraid" })] })], events: [{ do: "shake", target: DOOR, onWords: "rung lên" }], about: "vẫn ở trong phòng khoá" },
  { say: "Rồi cửa bật mở, gió lùa vào lạnh buốt.", people: [toi("center")], events: [{ do: "open", target: DOOR, onWords: "cửa bật mở" }], about: "cửa tự mở, không ai phá khoá" },
  { say: "Bà Năm đứng nơi cửa, tóc xõa, nhìn tôi không chớp.", people: [toi("mid_left", { facing: "right" }), nam("center")], wants: ["spot", "open"], about: "bà Năm phải ở cửa, cửa còn mở" },
  { say: "Tôi thấy một cái bóng nơi cửa, dài ngoằng.", people: [toi("center")], wants: ["open"], about: "cái bóng ở cửa, không phải tôi" },
  { say: "Tiếng thằng Tí run rẩy sau lưng tôi: \"Cậu ơi, đừng ra.\" Rồi cửa đóng sầm lại.", people: [toi("center", { actions: [at("run rẩy", "shiver")] }), ti("mid_left")], wants: ["who", "voice"], about: "Tí run, Tí nói; cửa đóng rồi thì thôi" },
  { say: "\"Chắc mình hoa mắt,\" tôi thầm nghĩ, tay vẫn ôm ngực.", people: [toi("center", { actions: [at("ôm ngực", "clutch_chest")] }), ti("mid_left")], about: "nghĩ thầm thì môi không cử động" },
  { say: "Trên vách ai đó viết: \"Đừng quay lại.\" Tôi giật mình.", people: [toi("center", { actions: [at("giật mình", "startle", { mood: "shocked" })] })], about: "chữ viết trên vách không phải lời nói" },
]);
ok(!does(ghost.film[3], "char_tam", "look_at") && !person(ghost.film[5], "char_tam").speaks, "tôi không nói thay thằng Tí");
ok(does(ghost.film[5], "char_ti", "shiver"), "thằng Tí run");

// ---------------------------------------------------------------- Cổ tích
const palace = { theme: "theme_vietnamese_temple_interior", place: "temple", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [{ asset_id: "structure_wooden_altar", slot: "center", scale: 1.2 }] };
const vua = (slot: string, more: object = {}) => who("char_vua", "male_adult", slot, more);
const ut = (slot: string, more: object = {}) => who("char_nang_ut", "female_adult", slot, more);
const mu = (slot: string, more: object = {}) => who("char_mu", "elder_hunched", slot, more);
const tale = story("cotich", [{ id: "char_vua", name: "Nhà vua" }, { id: "char_nang_ut", name: "Nàng Út" }, { id: "char_mu", name: "Mụ phù thủy" }], palace, [
  { say: "Ngày xưa, có một nhà vua sống cô độc trong ngôi đền cổ bên bờ suối.", people: [vua("mid_left")] },
  { say: "Nhà vua hỏi nàng Út: \"Vì sao nàng khóc?\" Nàng Út chỉ lắc đầu, không đáp.", people: [vua("mid_left", { facialAction: "talking_jaw" }), ut("mid_right", { facialAction: "talking_jaw", actions: [at("lắc đầu", "shake_head")] })], wants: ["voice"], about: "chỉ nhà vua nói" },
  { say: "\"Nàng có nghe thấy gì không?\" Nàng Út chỉ gật đầu.", people: [vua("mid_left", { facialAction: "talking_jaw" }), ut("mid_right", { actions: [at("gật đầu", "nod")] })], about: "người gật đầu là người nghe, JSON đã đúng" },
  { say: "Mụ phù thủy cười khẩy, nàng Út lùi lại.", people: [mu("mid_left", { facing: "right", actions: [at("cười khẩy", "laugh")] }), ut("mid_right", { actions: [at("lùi lại", "back_away", { toSlot: "mid_right", toOffsetX: 200 })] })], about: "hai người hai việc, đúng cả" },
  { say: "Nàng Út nhìn mụ phù thủy đang run rẩy vì đau.", people: [mu("mid_left"), ut("mid_right", { actions: [at("run rẩy", "shiver")] })], wants: ["who"], about: "mụ run, không phải nàng Út" },
  { say: "Mụ ngã xuống, nằm im bên bàn thờ.", people: [mu("mid_left", { pose: "pose_lying_down", idle: "still" }), vua("mid_right")] },
  { say: "Nhà vua thở phào, nắm tay nàng Út.", people: [vua("mid_right", { actions: [at("thở phào", "sigh")] }), ut("far_right")], wants: ["body"], about: "mụ còn nằm đó" },
  { say: "Quân lính khiêng mụ ra khỏi đền.", people: [vua("mid_right")], about: "xác đã được khiêng đi" },
  { say: "Trên bàn thờ, cặp ảnh cũ lặng lẽ nhìn xuống.", details: [{ id: "anh", asset_id: "detail_two_bw_altar_photos", slot: "center", offsetX: 0, offsetY: -92 }, { id: "man", asset_id: "detail_dust_motes_cobwebs", slot: "center", offsetX: 20, offsetY: -150 }], wants: ["top"], about: "ảnh lên mặt bàn thờ, mạng nhện thì không" },
]);
ok(does(tale.film[4], "char_mu", "shiver") && !does(tale.film[4], "char_nang_ut", "shiver"), "mụ run, nàng Út thì không");

// ---------------------------------------------------------------- Gia đình
const home = { theme: "modern_indoor", place: "living_room", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [{ asset_id: DOOR, slot: "far_right" }, { asset_id: "structure_small_wooden_table", slot: "center" }] };
const ma = (slot: string, more: object = {}) => who("char_ma", "female_adult", slot, more);
const ba = (slot: string, more: object = {}) => who("char_ba", "male_adult", slot, more);
const hai = (slot: string, more: object = {}) => who("char_chi_hai", "female_adult", slot, more);
const jar = (offsetX = 0) => [{ id: "to_chao", asset_id: "detail_porridge_bowl", slot: "center", offsetX, offsetY: -75 }];
const family = story("giadinh", [{ id: "char_ma", name: "Má" }, { id: "char_ba", name: "Ba" }, { id: "char_chi_hai", name: "Chị Hai" }], home, [
  { say: "Má ngồi bên bàn, chờ ba về ăn cơm.", people: [ma("mid_left", { facing: "right" })], details: jar(), about: "ba chưa về, không bắt có mặt" },
  { say: "Ba mở cửa bước vào, áo còn ướt mưa.", people: [ma("mid_left", { facing: "right" }), ba("far_right", { actions: [at("mở cửa", "open_door", { on: DOOR }), at("bước vào", "walk", { toSlot: "mid_right" })] })], details: jar() },
  { say: "Má hỏi: \"Sao ba về trễ vậy?\" Ba thở dài.", people: [ma("mid_left", { facing: "right", actions: [at("thở dài", "sigh")] }), ba("mid_right", { facialAction: "talking_jaw" })], details: jar(), wants: ["who", "voice", "open"], about: "má nói, ba thở dài" },
  { say: "Ba bưng tô cháo lên, tay run run.", people: [ba("mid_right", { actions: [at("bưng tô", "pick_up", { on: "to_chao" })] }), ma("mid_left", { facing: "right" })], details: jar(), wants: ["open", "down"], duration_sec: 8, about: "cảnh sau tô cháo ở trên bàn" },
  { say: "Tô cháo nguội dần trên bàn. Không ai nói câu nào.", people: [ba("mid_right"), ma("mid_left", { facing: "right" })], details: jar(), wants: ["open"] },
  { say: "Chị Hai đóng cửa lại, bước tới ôm má.", people: [hai("mid_right", { actions: [at("bước tới", "walk", { toSlot: "mid_right", toOffsetX: -30 })] }), ma("mid_left", { facing: "right" })], details: jar(), wants: ["far"], about: "bước tới mà nhích 30px" },
  { say: "Chị Hai sững người khi nghe chuông điện thoại, má vẫn nằm ngủ.", people: [hai("center", { offsetX: 250, facing: "right", actions: [at("sững người", "freeze", { mood: "shocked" })] }), ma("far_left", { pose: "pose_lying_down", idle: "still" })], about: "giật mình vì tiếng chuông, không phải vì má đang ngủ" },
  { say: "Sáng hôm sau, ba xách cặp đi làm, nhà vắng hoe.", people: [ba("center")], about: "sang ngày khác, không nối đồ đạc" },
  { say: "– Ba đi nghe con. – Dạ, ba đi cẩn thận.", people: [ba("center", { facialAction: "talking_jaw" })], about: "lời thoại gạch đầu dòng" },
  { say: "Cả nhà cùng bật cười, má lau nước mắt vì vui, còn ba thì cứ gãi đầu, rồi chị Hai kể hết chuyện hồi nhỏ ba cõng chị đi học dưới mưa ra sao.", people: [ma("mid_left", { facing: "right", actions: [at("lau nước mắt", "wipe_tears")] }), ba("center", { offsetX: 180 }), hai("far_right", { actions: [at("bật cười", "laugh")] })], duration_sec: 7, wants: ["length"], about: "cả nhà cùng cười" },
]);
ok(person(family.film[2], "char_ma").speaks && !person(family.film[2], "char_ba").speaks, "má nói chứ không phải ba");

// ---------------------------------------------------------------- Vòng hai: viết sau khi đã có luật, để xem luật có chạy với câu văn lạ không
const trai = { theme: "theme_abandoned_saigon_house_interior", place: "bedroom", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [{ asset_id: DOOR, slot: "mid_right", offsetX: 200 }, { asset_id: "structure_wooden_bed", slot: "mid_left" }] };
const quan = (slot: string, more: object = {}) => who("char_quan", "male_adult", slot, more);
const vy = (slot: string, more: object = {}) => who("char_vy", "female_adult", slot, more);
const lao = (slot: string, more: object = {}) => who("char_lao_that", "elder_hunched", slot, more);
const inn = story("nhatro", [{ id: "char_quan", name: "Quân" }, { id: "char_vy", name: "Vy" }, { id: "char_lao_that", name: "Lão Thất (chủ trọ)" }], trai, [
  { say: "Vy bị nhốt trong phòng, cửa bị khóa trái từ bên ngoài.", people: [vy("center")], about: "khoá từ bên ngoài" },
  { say: "Quân đạp cửa xông vào, kéo Vy đứng dậy.", people: [quan("mid_right", { actions: [at("xông vào", "run", { toSlot: "center", toOffsetX: 150 })] }), vy("mid_left", { pose: "pose_kneeling", actions: [at("đứng dậy", "stand_up")] })], events: [{ do: "open", target: DOOR, onWords: "đạp cửa" }], about: "Vy đứng dậy, Quân xông vào, đúng cả" },
  { say: "Lão Thất chắn ngay cửa, chống gậy cười khẩy.", people: [lao("mid_left", { actions: [at("cười khẩy", "laugh")] }), vy("center"), quan("far_left")], wants: ["open"], about: "chữ chắn chưa biết, bỏ qua được" },
  { say: "Quân quát lên: \"Tránh ra!\" Lão Thất lắc đầu, chủ trọ này vốn không biết sợ.", people: [quan("center", { actions: [at("lắc đầu", "shake_head")] }), lao("mid_right", { facialAction: "talking_jaw" })], wants: ["who", "voice", "open"], about: "Quân quát, lão lắc đầu" },
  { say: "Vy khẽ hỏi Quân: \"Anh có tin em không?\" \"Tin chứ,\" Quân đáp gọn.", people: [vy("center"), quan("mid_left", { facialAction: "talking_jaw" })], wants: ["voice", "open"], about: "hai người đối đáp" },
  { say: "Cô thở dài. Anh siết tay cô, không nói thêm gì.", people: [vy("center"), quan("mid_left", { actions: [at("thở dài", "sigh")] })], wants: ["who", "open"], about: "cô là Vy, anh là Quân" },
  { say: "Ba tiếng gõ cửa vang lên. Quân giật mình, Vy ôm mặt.", people: [quan("center", { actions: [at("giật mình", "startle", { mood: "shocked" })] }), vy("mid_left", { actions: [at("ôm mặt", "cover_face")] })], wants: ["open"], about: "ba tiếng gõ, không phải người ba. Cửa còn mở vì không ai kể đóng lại" },
  { say: "Lão Thất đổ gục giữa sàn, mắt trợn trừng.", people: [lao("center", { pose: "pose_lying_down", idle: "still" }), quan("mid_right", { offsetX: -60 })], wants: ["open"] },
  { say: "Vy bịt miệng, lùi sát vào tường.", people: [vy("far_left", { actions: [at("bịt miệng", "cover_mouth", { mood: "shocked" })] })], wants: ["body", "open"], about: "lão còn nằm đó" },
  { say: "Quân lay lão mấy cái, rồi lão chợt ngồi dậy.", people: [quan("mid_left"), lao("center", { pose: "pose_sitting" })], wants: ["open"], about: "lão đã tỉnh" },
  { say: "Quân cầm đèn pin, Vy cầm con dao, hai người dựa lưng vào nhau.", people: [quan("center", { offsetX: 60, heldItem: "item_flashlight" }), vy("center", { offsetX: -120, heldItem: "item_scalpel" })], wants: ["open"], about: "mỗi người một món" },
  { say: "Đêm hôm sau, căn phòng lại im lìm như chưa có chuyện gì.", about: "sang đêm khác" },
]);
ok(person(inn.film[3], "char_quan").speaks && !person(inn.film[3], "char_lao_that").speaks, "Quân quát chứ không phải lão");
ok(does(inn.film[5], "char_vy", "sigh") && !does(inn.film[5], "char_quan", "sigh"), "cô thở dài là Vy");

if (failed) { console.error(`repairStories: ${failed} chỗ hỏng`); process.exit(1); }
console.log("repairStories: đạt");
