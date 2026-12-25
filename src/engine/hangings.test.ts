import fs from "node:fs";
import { aimable, detailKey, hangScene, structureKey } from "./hangings";
import { getSlotCoordinates, validateDirectorScript } from "./layoutRouter";
import { patchDetail, patchStructure } from "./sceneEdits";
import type { DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig } from "./types";

/** Chạy: npx tsx src/engine/hangings.test.ts */
let failed = 0;
const ok = (pass: boolean, name: string) => { if (!pass) { failed++; console.error(`SAI: ${name}`); } };
const S = (asset_id: string, slot: string, more: object = {}) => ({ asset_id, slot, offsetX: 0, offsetY: 0, scale: 1, ...more }) as EnvironmentItemConfig;
const D = (asset_id: string, slot: string, more: object = {}) => ({ id: asset_id, asset_id, slot, offsetX: 0, offsetY: 0, scale: 1, ...more }) as DetailItemConfig;
const scene = (place: string, environment_items: EnvironmentItemConfig[], details: DetailItemConfig[] = [], more: object = {}) =>
  ({ scene_id: "t", theme: ["alley", "city", "village", "port"].includes(place) ? "abandoned_village" : "modern_indoor", place, lighting: { sky_preset: "foggy_night", key_side: "right" }, environment_items, details, actors: [], duration_sec: 6, dialogue: "", ...more }) as unknown as DirectorSceneScript;
const at = (it: { slot: string; offsetX?: number; offsetY?: number }) => getSlotCoordinates(it.slot as "center", it.offsetX, it.offsetY);

// Cảnh thật trong ảnh chụp: phòng làm việc đã có cửa sổ rèm lá
const film = JSON.parse(fs.readFileSync(new URL("./repairFilm.fixture.json", import.meta.url), "utf8"));
const first = validateDirectorScript((Array.isArray(film) ? film : film.scenes)[0]).normalized as DirectorSceneScript;
const a = hangScene({ ...first, place: "office" });
ok(a.gone.has(structureKey(0)) && a.gone.size === 1, "phòng đã có cửa sổ thì cửa sổ rời không vẽ nữa");
ok(a.details.slice(0, 2).every((d) => at(d).y === 702) && a.details[2] === first.details![2], "khay trà, lọ thuốc nằm đúng mặt bàn, đế hâm dưới gầm giữ nguyên");
ok(aimable(a.environment_items, a)[0].offsetX !== a.environment_items[0].offsetX && aimable(a.environment_items, a)[1] === a.environment_items[1], "máy quay ngắm sang cửa sổ của phòng");

// Nhà hai lầu: cửa sổ ghi ở trên không phải nằm trong tường
const house = S("structure_two_story_abandoned_alley_house", "center", { scale: 1.2 });
const b = hangScene(scene("alley", [house], [D("detail_warm_lit_frosted_window", "air_center"), D("detail_curtain_silhouette", "center", { offsetX: 60 })]));
b.details.forEach((d) => {
  const c = at(d);
  const top = c.y - 104 * d.scale!;
  ok(top > 800 - 364 * 1.2 && c.y < 800 && Math.abs(c.x - 960) + 46 * d.scale! < 134 * 1.2, `${d.asset_id} nằm trong tường nhà, dưới mái`);
  ok(d.zIndex! > 10 && d.zIndex! < 20, "cửa sổ ở trước tường, sau người");
});
ok(at(b.details[0]).y < 600 && at(b.details[1]).y > 650, "mỗi cửa sổ một tầng");
const full = hangScene(scene("alley", [S("dilapidated_hut", "center")], [D("detail_warm_lit_frosted_window", "center"), D("detail_curtain_silhouette", "center")]));
ok(full.gone.size === 1, "hết ô cửa thì bỏ món dư");
ok(hangScene(scene("village", [S("structure_wooden_window", "mid_left")])).housed.has(structureKey(0)), "ngoài trời không có nhà thì dựng nhà cho cửa sổ");

// Món khác
const office = [S("structure_office_desk_files", "mid_left")];
const c = hangScene(scene("office", office, [
  D("detail_landline_phone_base", "mid_right", { offsetY: -140 }), D("detail_oil_lamp", "mid_left", { offsetX: 200, offsetY: -75 }), D("detail_wall_calendar_2017", "far_right"),
  D("detail_black_crow", "air_left"), D("detail_will_o_wisp", "center", { offsetY: -200 }), D("detail_porridge_bowl", "mid_left", { offsetX: 20, offsetY: -82 }), D("detail_matchbox", "center", { offsetY: -200, by_hand: true }),
]));
const [phone, lamp, calendar, crow, wisp, bowl, matches] = c.details.map(at);
ok(phone.y === 800, "điện thoại lơ lửng thì đặt xuống sàn");
ok(lamp.y === 800 - 82 && lamp.x < 704, "đèn dầu cạnh bàn thì đặt lên mặt bàn");
ok(calendar.y === 500 && (calendar.x < 1170 || calendar.x > 1648), "lịch treo lên mảng tường trống");
ok(crow.y === 350 && wisp.y === 600 && bowl.y === 718 && matches.y === 600, "món bay, món đã đúng chỗ, món kéo tay giữ nguyên");
ok(at(hangScene(scene("office", [S("structure_wooden_wardrobe", "center", { offsetY: -90 })])).environment_items[0]).y === 800, "tủ chạm đất");
ok(at(hangScene(scene("port", [S("structure_shipping_container", "center"), S("structure_shipping_container", "center", { offsetY: -214 })])).environment_items[1]).y === 586, "thùng chồng lên thùng thì để yên");
ok(hangScene(scene("living_room", [S("structure_wooden_latch_door", "mid_left")])).yielded.has("door0"), "cửa thật thay cho cửa vẽ trên tường");
ok(!hangScene(scene("living_room", [S("structure_wooden_latch_door", "far_right")])).yielded.size, "cửa ở xa thì phông giữ nguyên");

// Tự kéo tay
const room = scene("office", [S("structure_wooden_window", "far_left")], [D("detail_wall_calendar_2017", "center")]);
const moved = patchStructure(room, 0, { slot: "far_left", offsetX: 40, offsetY: 0 });
ok(!hangScene(moved).gone.size && hangScene(moved).environment_items[0].offsetX === 40, "cửa sổ kéo tay thì vẫn vẽ, đúng chỗ kéo");
ok(validateDirectorScript(moved).normalized?.environment_items[0].by_hand === true, "nạp lại vẫn nhớ món kéo tay");
const bigger = patchDetail(room, "detail_wall_calendar_2017", { scale: 1.5 });
ok(at(hangScene(bigger).details[0]).y === 500, "phóng to món đã treo thì nó không rơi xuống");
ok(!hangScene(scene("office", [S("structure_wooden_window", "far_left", { offsetX: 13 })])).gone.size, "phim cũ có số lẻ do kéo chuột thì giữ nguyên");
ok(!hangScene(scene("office", [S("structure_wooden_window", "far_left")], [], { artStyle: "classic" })).gone.size, "phong cách cũ không đổi");

// Xếp hai lần ra một kết quả
for (const s of [scene("alley", [house], [D("detail_warm_lit_frosted_window", "air_center")]), scene("office", office, [D("detail_wall_calendar_2017", "far_right"), D("detail_landline_phone_base", "mid_right", { offsetY: -140 })])]) {
  const once = hangScene(s);
  const twice = hangScene({ ...s, environment_items: once.environment_items.map((e) => ({ ...e })), details: once.details.map((d) => ({ ...d })) });
  const spots = (h: typeof once) => JSON.stringify([...h.environment_items, ...h.details].map((e) => { const q = at(e); return [Math.round(q.x / 3), Math.round(q.y / 3)]; }));
  ok(spots(once) === spots(twice), "xếp hai lần không trôi thêm");
}
ok(!b.gone.has(detailKey("detail_warm_lit_frosted_window")), "ô cửa trống thì cửa sổ vẫn vẽ");
if (failed) process.exit(1);
console.log("Đồ vật có chỗ tựa: đạt");
