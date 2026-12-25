import { checkScene, countAuto, fillFilm, fillScene, repairPrompt, stripAuto } from "./autoDirect";
import { validateDirectorScript } from "./layoutRouter";
import type { DirectorSceneScript } from "./types";

let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; console.error("HỎNG:", name); } };

const make = (dialogue: string, extra: object = {}): DirectorSceneScript =>
  validateDirectorScript({
    scene_id: "t1", title: "Thử", duration_sec: 10, dialogue,
    lighting: { sky_preset: "indoor_night", light_direction: "top_right", fog_density: 0.3, wind_velocity: 0 },
    camera: { shot: "wide", target_slot: "center" },
    environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center" }],

    actors: [{ id: "char_minh", name: "Minh", base: "man", slot: "center", facing: "left", action: "idle", modules: { hair: "short_neat" } }],
    ...extra,
  }).normalized!;
const did = (s: DirectorSceneScript) => (s.actors?.[0].actions ?? []).map((a) => `${a.do}:`);

// Lời kể nói gì thì nhân vật làm nấy, đúng ở chữ đó
const slam = fillScene(make("Minh im lặng một lúc lâu rồi đập bàn quát lớn."));
ok(did(slam.scene).some((d) => d.startsWith("slam:")), "đập bàn thì phải có động tác đập");
ok((slam.scene.actors![0].actions ?? []).every((a) => a.auto), "chỗ tự thêm phải có dấu auto");

// Phủ định thì không làm
ok(!did(fillScene(make("Minh không đập bàn, anh chỉ đứng yên nhìn ra cửa.")).scene).some((d) => d.startsWith("slam")), "không đập bàn thì không được đập");

// Tắt từng chỗ: chỗ bị tắt biến mất, bản gốc không đổi
const raw = make("Minh giật mình rồi đập bàn quát lớn.");
const before = JSON.stringify(raw);
const full = fillScene(raw);
ok(full.added.length >= 3, "cảnh trống phải được bù ít nhất 3 chỗ");
ok(new Set(full.added.map((a) => a.key)).size === full.added.length, "khoá từng chỗ không trùng nhau");
for (const a of full.added) {
  const one = fillScene(raw, {}, new Set([a.key]));
  ok(JSON.stringify(one.scene) !== JSON.stringify(full.scene), `tắt được: ${a.text}`);
  ok(JSON.stringify(one.added.map((b) => b.key)) === JSON.stringify(full.added.map((b) => b.key)), `tắt "${a.text}" mà danh sách nhảy lung tung`);
}
ok(countAuto(fillScene(raw, {}, new Set(full.added.map((a) => a.key))).scene) === 0 , "tắt hết thì không còn gì tự thêm");
ok(JSON.stringify(raw) === before, "không sửa bản gốc");

// Bỏ hết chỗ tự bù thì về đúng JSON ban đầu
ok(checkScene(stripAuto(full.scene)).score === checkScene(raw).score, "bỏ hết thì điểm về như cũ");
ok(countAuto(stripAuto(full.scene)) === 0, "stripAuto phải sạch");

// Bù lần hai không thêm nữa; mở lại từ JSON vẫn giữ
ok(countAuto(fillScene(full.scene).scene) === countAuto(full.scene), "bù hai lần không được chồng lên nhau");
ok(countAuto(validateDirectorScript(JSON.parse(JSON.stringify(full.scene))).normalized!) === countAuto(full.scene), "lưu rồi mở lại vẫn còn dấu auto");
ok(checkScene(full.scene, true).score > checkScene(raw).score, "bù xong điểm phải tăng");

// Lời nhắc chỉ nhắc cảnh yếu
const film = fillFilm([raw, make("Mưa.")]);
ok(film.scenes.length === 2 && film.added.length === 2, "đủ số cảnh");
ok(repairPrompt([raw]).text.includes("t1"), "lời nhắc phải ghi mã cảnh");

// Đập bàn thì có tiếng; tắt động tác thì tiếng cũng mất
ok(slam.scene.audio?.sfx?.some((c) => c.auto && c.id === "sfx_wooden_knock"), "đập bàn phải có tiếng");
const slamKey = slam.added.find((a) => a.text.includes("đập bàn") && a.text.startsWith("Minh"))?.key ?? "";
ok(slamKey && !fillScene(make("Minh im lặng một lúc lâu rồi đập bàn quát lớn."), {}, new Set([slamKey])).scene.audio?.sfx?.length, "tắt động tác đập thì không còn tiếng đập");

// Không có bàn mà bắt đập bàn: phải báo
const noTable = make("Minh quát lớn.", { environment_items: [], actors: [{ id: "char_minh", name: "Minh", base: "man", slot: "center", facing: "left", actions: [{ do: "slam", atSec: 2 }] }] });
ok(checkScene(noTable).misses.length === 1, "đập bàn khi không có bàn thì phải báo");

// Nhấc và đặt: đúng món trong cảnh, món chưa bày thì ghi vào tay, không nhầm "đặt câu hỏi", "nhấc chân"
const acts = (d: string, extra: object = {}) => (fillScene(make(d, extra)).scene.actors![0].actions ?? []).filter((a) => a.do === "pick_up" || a.do === "put_down");
const lamp = { details: [{ id: "den", asset_id: "detail_oil_lamp", slot: "center", offsetY: -75 }] };
ok(acts("Minh nhấc cây đèn dầu lên soi rồi đặt xuống bàn thật khẽ.", lamp).map((a) => `${a.do}:${a.on ?? a.hold ?? ""}`).join() === "pick_up:den,put_down:", "nhấc đèn rồi đặt xuống");
ok(acts("Minh nhấc cuốn sổ trên bàn lên đọc.")[0]?.hold === "item_ledger_book", "món chưa bày thì ghi vào hold");
ok(acts("Minh nhấc chân bước qua rồi đặt câu hỏi với ông lão.").length === 0, "nhấc chân, đặt câu hỏi không phải nhấc đồ");
ok(acts("Minh nhấc cây đèn dầu lên rồi đặt câu hỏi với ông lão.", lamp).length === 1, "đang cầm đồ mà đặt câu hỏi thì không đặt đồ xuống");
ok(acts("Minh không nhấc cây đèn dầu lên.", lamp).length === 0, "phủ định thì không nhấc");
ok(acts("Minh nhấc cuốn sổ lên rồi đặt nó xuống đất.")[1]?.on === "ground", "đặt xuống đất");

if (failed) { console.error(`${failed} chỗ hỏng`); process.exit(1); }
console.log("autoDirect: đạt");
