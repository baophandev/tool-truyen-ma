import { dressFilm, keyLightOf, placeOf } from "./places";
import { validateDirectorScript } from "./layoutRouter";
import { SUBTITLE_LOOK, wrapSubtitle } from "./subtitleUtils";
import type { DirectorSceneScript, NamedEnvironmentPreset } from "./types";

/** JSON cũ và JSON ghi sơ sài vẫn phải ra đúng nơi chốn, và cả phim giữ một căn phòng, một tông màu. */
let failed = 0;
const check = (name: string, ok: boolean, note: unknown = "") => { if (!ok) failed++; console.log(`${ok ? "ĐẠT" : "LỖI"}  ${name}${ok ? "" : `  ${JSON.stringify(note)}`}`); };
const scene = (x: object) => validateDirectorScript({ scene_id: "a", duration_sec: 6, theme: "modern_indoor", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [], actors: [], ...x }).normalized as DirectorSceneScript;
const desk = { asset_id: "structure_office_desk_files", slot: "mid_left" };
const doorway = { asset_id: "structure_frosted_glass_door", slot: "mid_right" };
const cabinet = { asset_id: "structure_metal_filing_cabinet", slot: "far_left" };

const old = scene({ environment_items: [desk, doorway] });
check("JSON cũ không bị thêm trường nào", !("place" in old) && !("tone" in old) && !("key_light" in old.lighting) && !("key_side" in old.lighting));
check("có bàn giấy thì là phòng làm việc", placeOf(old) === "office" && keyLightOf(old) === "blinds");
check("theme riêng giữ nguyên nơi chốn", placeOf(scene({ theme: "rural_graveyard" })) === "graveyard" && placeOf(scene({ theme: "vehicle_interior" })) === "vehicle");

const envs = [
  { id: "1", name: "Bên trong chòi tôn trực ban Bãi Bảy", theme: "modern_indoor", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [desk, cabinet, doorway] },
  { id: "2", name: "Phòng làm việc Cố vấn", theme: "modern_indoor", lighting: { sky_preset: "dim_indoor_night" }, environment_items: [{ ...desk, slot: "center" }] },
  { id: "3", name: "Bên trong khoang thép công ten nơ", theme: "modern_indoor", lighting: { sky_preset: "stormy_dark" }, environment_items: [{ asset_id: "structure_wooden_latch_door", slot: "far_left" }] },
  { id: "4", name: "Sân bê tông ô C9", description: "Khoảng sân cảng sũng nước", theme: "urban_night_market", lighting: { sky_preset: "foggy_night" }, environment_items: [{ asset_id: "structure_shipping_container", slot: "center" }] },
] as unknown as NamedEnvironmentPreset[];
const film = dressFilm([
  scene({ genre: "detective", environment_items: [desk, cabinet, doorway] }), scene({ environment_items: [desk, doorway] }), scene({ environment_items: [{ ...desk, slot: "center" }] }),
  scene({ environment_items: [envs[2].environment_items[0]] }), scene({ theme: "urban_night_market", environment_items: envs[3].environment_items }),
], envs);
check("nhận nơi chốn từ tên Rắc-co", film.map((s) => s.place).join() === "guard_hut,guard_hut,office,container,port", film.map((s) => s.place));
check("bớt đồ thì cửa sổ vẫn ở một bên", film[0].lighting.key_side === film[1].lighting.key_side);
check("cả phim một tông", new Set(film.map((s) => s.tone)).size === 1 && film[0].tone === "indigo");
check("lượt sau nối đúng tông của lượt trước", dressFilm([scene({ genre: "comedy" })], [], film)[0].tone === "indigo");
check("JSON ghi sẵn thì giữ nguyên", (() => { const s = dressFilm([scene({ place: "kitchen", tone: "rose", lighting: { sky_preset: "clear_day", key_light: "top", key_side: "left" } })], envs, film)[0]; return s.place === "kitchen" && s.tone === "rose" && s.lighting.key_light === "top" && s.lighting.key_side === "left"; })());
check("không có Rắc-co thì đọc lời kể", dressFilm([scene({ dialogue: "Cô bước vào phòng bệnh, đèn hành lang vụt tắt." })])[0].place === "hospital" || dressFilm([scene({ dialogue: "Cô bước vào phòng bệnh." })])[0].place === "hospital");
check("chữ trùng âm không đánh lừa", dressFilm([scene({ dialogue: "Theo quán tính, cô khẽ giữ tà áo đầm." })])[0].place === "living_room");
const bad = validateDirectorScript({ scene_id: "a", theme: "modern_indoor", place: "phong_khach", tone: "tim", lighting: { sky_preset: "clear_day", key_light: "den" }, environment_items: [], actors: [] });
check("mã lạ bị bỏ và có cảnh báo", !bad.normalized!.place && !bad.normalized!.tone && bad.warnings.length === 3, bad.warnings);

// Không có Rắc-co: góc sau thêm tủ, lời kể chỉ nhắc nơi chốn ở cảnh cuối, vẫn phải là một căn phòng
const cuts = dressFilm([scene({ environment_items: [desk, { ...doorway, scale: 1.15 }], dialogue: "Anh khựng lại." }), scene({ environment_items: [desk, { ...cabinet, scale: 1.1 }], dialogue: "Anh tua ngược." }), scene({ environment_items: [desk, { ...doorway, scale: 1.15 }], dialogue: "Căn chòi tối sầm." })]);
check("các góc liền nhau chung một căn phòng, một bên cửa sổ", cuts.every((s) => s.place === "guard_hut" && s.lighting.key_side === cuts[0].lighting.key_side), cuts.map((s) => [s.place, s.lighting.key_side]));

const long = "gõ vội dãy số đó vào thanh tra cứu trên máy tính cũ kỹ nằm trong góc phòng.";
const lines = wrapSubtitle(long, SUBTITLE_LOOK.lineChars);
check("phụ đề dài xuống đúng hai dòng, không mất chữ", lines.length === 2 && lines.join(" ") === long && lines.every((l) => l.length <= SUBTITLE_LOOK.lineChars + 4), lines);
check("phụ đề ngắn giữ một dòng", wrapSubtitle("Căn chòi tối sầm.", SUBTITLE_LOOK.lineChars).length === 1);
if (failed) throw new Error(`${failed} phép kiểm bị lỗi`);
