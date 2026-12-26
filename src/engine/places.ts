import type { DirectorSceneScript, FilmGenreId, FilmToneId, KeyLightId, KeySideId, NamedEnvironmentPreset, PlaceId, SkyPresetId, StructureId, ThemeId } from "./types";
import { ALL_SLOTS } from "./constants";

/**
 * NƠI CHỐN: quyết định tường, cửa sổ, đồ treo, sàn và vật sát máy của mỗi cảnh.
 * JSON ghi "place" thì dùng đúng nơi đó. Không ghi thì đoán từ tên bối cảnh Rắc-co, lời kể, công trình rồi tới theme.
 */
export interface PlaceInfo {
  name: string;
  indoor: boolean;
  /** Ánh sáng khi JSON không ghi "key_light" */
  light: KeyLightId;
  floor: "planks" | "tiles" | "concrete" | "earth" | "metal" | "asphalt";
  /** Chữ nhận ra nơi này trong tên bối cảnh hoặc lời kể, viết thường */
  words: string[];
}

export const PLACES: Record<PlaceId, PlaceInfo> = {
  office: { name: "Phòng làm việc, đồn, cơ quan", indoor: true, light: "blinds", floor: "tiles", words: ["văn phòng", "phòng làm việc", "phòng thẩm vấn", "phòng trực", "đồn công an", "cơ quan", "toà soạn", "tòa soạn"] },
  guard_hut: { name: "Chòi gác, chòi tôn", indoor: true, light: "window", floor: "concrete", words: ["chòi", "trạm gác", "chốt gác", "căn chòi", "trong chòi", "chòi gác", "chòi tôn", "nhà tôn", "lán"] },
  living_room: { name: "Phòng khách nhà phố, nhà cũ", indoor: true, light: "window", floor: "tiles", words: ["phòng khách", "gian nhà chính", "căn nhà", "nhà phố", "gian trước"] },
  bedroom: { name: "Phòng ngủ", indoor: true, light: "window", floor: "planks", words: ["phòng ngủ", "buồng ngủ", "phòng trọ", "căn gác", "giường ngủ"] },
  kitchen: { name: "Nhà bếp", indoor: true, light: "window", floor: "tiles", words: ["nhà bếp", "gian bếp", "căn bếp", "trong bếp"] },
  classroom: { name: "Lớp học", indoor: true, light: "window", floor: "tiles", words: ["lớp học", "phòng học", "bảng đen", "giảng đường"] },
  hospital: { name: "Bệnh viện, trạm xá", indoor: true, light: "window", floor: "tiles", words: ["bệnh viện", "trạm xá", "phòng bệnh", "phòng mổ", "nhà xác", "phòng khám"] },
  warehouse: { name: "Nhà kho, xưởng", indoor: true, light: "window", floor: "concrete", words: ["nhà kho", "kho hàng", "kho bãi", "nhà xưởng", "phân xưởng", "tầng hầm", "gara"] },
  container: { name: "Trong thùng công ten nơ", indoor: true, light: "doorway", floor: "metal", words: ["trong khoang", "trong thùng", "khoang thép", "trong container", "trong công ten nơ", "bên trong công ten nơ"] },
  shop: { name: "Cửa hàng, quán", indoor: true, light: "window", floor: "tiles", words: ["cửa hàng", "tiệm", "quán", "tạp hoá", "tạp hóa", "hiệu thuốc"] },
  corridor: { name: "Hành lang chung cư, khách sạn", indoor: true, light: "doorway", floor: "tiles", words: ["hành lang", "khách sạn", "chung cư", "cầu thang"] },
  thatched_house: { name: "Trong nhà lá, nhà tranh", indoor: true, light: "window", floor: "earth", words: ["nhà lá", "nhà tranh", "chòi lá", "nhà sàn"] },
  temple: { name: "Trong chùa, đền", indoor: true, light: "doorway", floor: "tiles", words: ["trong chùa", "chánh điện", "ngôi đền", "trong miếu", "gian thờ"] },
  vehicle: { name: "Trong khoang xe, tàu", indoor: true, light: "headlights", floor: "metal", words: ["trên xe", "khoang xe", "toa tàu", "xe buýt", "xe khách"] },
  car: { name: "Trong ô tô cá nhân, taxi", indoor: true, light: "none", floor: "metal", words: ["trong ô tô", "trong xe ô tô", "trong xe hơi", "trong xe con", "trong taxi", "trong xe taxi", "khoang ô tô", "khoang xe hơi", "khoang taxi", "băng ghế sau", "hàng ghế sau"] },
  alley: { name: "Hẻm phố, khu xóm", indoor: false, light: "none", floor: "asphalt", words: ["hẻm", "ngõ", "khu xóm", "khu trọ"] },
  city: { name: "Đường phố lớn", indoor: false, light: "none", floor: "asphalt", words: ["đường phố", "thành phố", "đại lộ", "ngã tư", "vỉa hè"] },
  port: { name: "Bến cảng, bãi công ten nơ", indoor: false, light: "none", floor: "concrete", words: ["bến cảng", "bãi cảng", "sân cảng", "cầu cảng", "bãi hàng", "bãi container", "bãi công ten nơ"] },
  highway: { name: "Đường lớn, cầu vượt", indoor: false, light: "none", floor: "asphalt", words: ["cầu vượt", "quốc lộ", "cao tốc", "đường nhựa", "đường cảng", "đèo"] },
  village: { name: "Đường làng", indoor: false, light: "none", floor: "earth", words: ["đường làng", "đầu làng", "xóm", "sân đình", "sân nhà"] },
  field: { name: "Đồng ruộng", indoor: false, light: "none", floor: "earth", words: ["đồng ruộng", "cánh đồng", "bờ ruộng", "ruộng lúa", "bãi cỏ"] },
  forest: { name: "Rừng cây", indoor: false, light: "none", floor: "earth", words: ["rừng", "bìa rừng", "rẫy", "vườn cây"] },
  graveyard: { name: "Nghĩa địa", indoor: false, light: "none", floor: "earth", words: ["nghĩa địa", "nghĩa trang", "bãi tha ma", "ngôi mộ"] },
  riverside: { name: "Bến sông, đầm nước", indoor: false, light: "none", floor: "earth", words: ["bến sông", "bờ sông", "con kênh", "bờ kênh", "đầm", "bờ biển", "ao làng"] },
  hillside: { name: "Triền đồi, rừng thông", indoor: false, light: "none", floor: "earth", words: ["triền đồi", "sườn đồi", "ngọn đồi", "đồi thông", "rừng thông", "sườn núi", "đồi chè"] },
};
export const VALID_PLACES = Object.keys(PLACES) as PlaceId[];

export const KEY_LIGHT_NAMES: Record<KeyLightId, string> = {
  window: "Nắng hoặc trăng qua cửa sổ",
  blinds: "Sọc sáng qua rèm lá",
  top: "Một chụp đèn rọi từ trần",
  doorway: "Vệt sáng từ cửa hé",
  headlights: "Đèn xe quét ngang",
  none: "Không có luồng sáng",
};
export const VALID_KEY_LIGHTS = Object.keys(KEY_LIGHT_NAMES) as KeyLightId[];

export const TONES: Record<FilmToneId, { name: string; dark: string; light: string }> = {
  teal: { name: "Xanh két, lạnh và bí ẩn", dark: "#081A20", light: "#86B9BC" },
  indigo: { name: "Chàm, đêm cô độc", dark: "#0C1230", light: "#8E9FD2" },
  moss: { name: "Rêu, ẩm và cũ", dark: "#0F1A10", light: "#A3B789" },
  amber: { name: "Hổ phách, ấm và hoài niệm", dark: "#22130A", light: "#DBA968" },
  rose: { name: "Hồng đất, dịu và buồn", dark: "#230F18", light: "#D49A9A" },
  ash: { name: "Tro xám, khô và nặng", dark: "#12151A", light: "#A7AFB6" },
};
export const VALID_TONES = Object.keys(TONES) as FilmToneId[];

const TONE_BY_GENRE: Record<FilmGenreId, FilmToneId> = { horror: "teal", detective: "indigo", drama: "rose", fairy_tale: "moss", comedy: "amber", adventure: "moss" };

const BY_THEME: Record<ThemeId, PlaceId> = {
  rural_graveyard: "graveyard",
  abandoned_village: "village",
  cursed_swamp: "riverside",
  modern_indoor: "living_room",
  vehicle_interior: "vehicle",
  urban_night_market: "city",
  thatched_house_interior: "thatched_house",
  theme_old_saigon_canal_alley: "alley",
  theme_abandoned_saigon_house_interior: "living_room",
  theme_vietnamese_temple_interior: "temple",
};

/** Công trình chỉ có ở một loại nơi chốn. Món đứng trước thắng. */
const BY_STRUCTURE: [RegExp, PlaceId, "in" | "out"][] = [
  [/shipping_container/, "port", "out"],
  [/hospital|surgical|operating|morgue/, "hospital", "in"],
  [/hotel|elevator/, "corridor", "in"],
  [/school|blackboard/, "classroom", "in"],
  [/grocery|supermarket|market_stall/, "shop", "in"],
  [/filing_cabinet|office_desk/, "office", "in"],
  [/kitchen|stove|cooking/, "kitchen", "in"],
  [/bed(_|$)|wardrobe/, "bedroom", "in"],
  [/storage_locker|workbench/, "warehouse", "in"],
];

/** Theme chung chung: một theme dùng cho nhiều loại nơi, nên phải hỏi thêm chữ và công trình */
const generic = (theme: ThemeId) => ["modern_indoor", "urban_night_market", "theme_old_saigon_canal_alley", "abandoned_village"].includes(theme);
const roomLike = (theme: ThemeId) => PLACES[BY_THEME[theme] ?? "village"].indoor;

/** Tìm nơi chốn theo chữ. Cụm dài hơn thắng. `phrases`: chỉ tin cụm từ hai chữ, vì lời kể hay có chữ trùng âm ("áo đầm", "quán tính"). */
function placeInText(text: string, indoor: boolean, phrases = false): PlaceId | undefined {
  const t = ` ${text.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  let best: { id: PlaceId; score: number } | undefined;
  for (const id of VALID_PLACES) {
    if (PLACES[id].indoor !== indoor) continue;
    for (const w of PLACES[id].words) if ((!phrases || w.includes(" ")) && t.includes(` ${w} `) && w.length > (best?.score ?? 0)) best = { id, score: w.length };
  }
  return best?.id;
}

/** Theme "vehicle_interior" dùng chung cho xe buýt và ô tô. Lời kể nhắc ô tô mà không nhắc xe đông khách thì là ô tô */
const CAR_WORDS = /(?<!\p{L})(ô tô|ôtô|oto|xe hơi|xe con|taxi|tắc xi|ghế phụ|ghế sau|gương chiếu hậu)(?!\p{L})/u;
const BUS_WORDS = /(?<!\p{L})(xe bu[ýí]t|xe khách|xe đò|chuyến xe|bến xe|tàu|toa|hành khách|phụ xe)(?!\p{L})/u;
const carInText = (scenes: Pick<DirectorSceneScript, "theme" | "title" | "dialogue" | "environment_items">[]): boolean => {
  if (!scenes.every((s) => s.theme === "vehicle_interior" && !s.environment_items.some((e) => /bus|train/.test(e.asset_id)))) return false;
  const text = scenes.map((s) => `${s.title ?? ""} . ${s.dialogue ?? ""}`).join(" . ").toLowerCase().normalize("NFC");
  return CAR_WORDS.test(text) && !BUS_WORDS.test(text);
};

type SceneLike = Pick<DirectorSceneScript, "theme" | "environment_items"> & { place?: PlaceId };

/** Nơi chốn của một cảnh, chỉ dựa vào chính cảnh đó. Luôn ra cùng một kết quả. */
export function placeOf(scene: SceneLike): PlaceId {
  if (scene.place && PLACES[scene.place]) return scene.place;
  // Theme riêng biệt (xe, nhà lá, chùa, nghĩa địa, đầm lầy) đã nói rõ nơi chốn
  const byTheme = BY_THEME[scene.theme] ?? "village";
  if (!generic(scene.theme)) return byTheme;
  const side = roomLike(scene.theme) ? "in" : "out";
  const found = BY_STRUCTURE.find(([re, , where]) => where === side && scene.environment_items.some((e) => re.test(e.asset_id)));
  return found?.[1] ?? byTheme;
}

const TALL = /door|cabinet|wardrobe|shelf|locker|altar|window|refrigerator|elevator|container|curtain/;

/** Bên có luồng sáng: bên ít đồ cao hơn, để cửa sổ không bị tủ và cửa ra vào che mất. */
export function keySideOf(scene: Pick<DirectorSceneScript, "environment_items" | "lighting">): KeySideId {
  if (scene.lighting.key_side) return scene.lighting.key_side;
  let left = 0;
  let right = 0;
  for (const e of scene.environment_items) {
    if (!TALL.test(e.asset_id)) continue;
    if ((ALL_SLOTS[e.slot]?.x ?? 960) + (e.offsetX ?? 0) < 960) left++;
    else right++;
  }
  return left < right ? "left" : "right";
}

export const keyLightOf = (scene: SceneLike & Pick<DirectorSceneScript, "lighting">): KeyLightId =>
  scene.lighting.key_light ?? PLACES[placeOf(scene)].light;

/** Cảnh giống bối cảnh Rắc-co tới đâu: cùng món là chính, cùng chỗ là phụ, vì bước nạp có thể đã dời món đặt sai slot */
type Things = { asset_id: StructureId; slot: string }[];
const likeness = (scene: Things, env: Things) => {
  const same = scene.filter((a) => env.some((b) => b.asset_id === a.asset_id));
  return same.length === 0 || same.length < scene.length / 2 ? 0 : same.length + same.filter((a) => env.some((b) => b.asset_id === a.asset_id && b.slot === a.slot)).length / 2;
};

/**
 * Điền nơi chốn, phía ánh sáng và tông màu cho cả phim, chỉ ở những cảnh JSON chưa ghi.
 * Cảnh cùng một nơi nhận cùng một căn phòng, kể cả khi vài cảnh bớt đồ.
 */
export function dressFilm(scenes: DirectorSceneScript[], envs: Partial<NamedEnvironmentPreset>[] = [], before: DirectorSceneScript[] = []): DirectorSceneScript[] {
  if (!scenes.length) return scenes;
  const genre = scenes.find((s) => s.genre)?.genre ?? before.find((s) => s.genre)?.genre;
  const tone = before.find((s) => s.tone)?.tone ?? scenes.find((s) => s.tone)?.tone ?? (genre ? TONE_BY_GENRE[genre] : undefined);
  const known = envs
    .filter((e): e is NamedEnvironmentPreset => Boolean(e?.theme && Array.isArray(e.environment_items)))
    .map((e) => {
      const lighting = { ...e.lighting, sky_preset: (e.lighting?.sky_preset ?? "foggy_night") as SkyPresetId };
      const indoor = roomLike(e.theme);
      // Tên bối cảnh nói rõ hơn phần mô tả, nên hỏi tên trước
      const place = e.place && PLACES[e.place] ? e.place : placeInText(e.name ?? "", indoor) ?? (generic(e.theme) ? placeInText(e.description ?? "", indoor) : undefined) ?? placeOf(e);
      return { theme: e.theme, place, side: keySideOf({ environment_items: e.environment_items, lighting }), items: e.environment_items };
    });

  // Cảnh không khớp Rắc-co nào thì gom theo theme và món lớn nhất, rồi đọc lời kể của cả nhóm.
  // Hai cảnh liền nhau có chung một món ở cùng một chỗ cũng là một nơi, dù góc sau thêm bớt đồ.
  const groupKey = (s: DirectorSceneScript) => {
    const main = [...s.environment_items].sort((a, b) => (b.scale ?? 1) - (a.scale ?? 1) || a.asset_id.localeCompare(b.asset_id))[0];
    return `${s.theme}|${main ? `${main.asset_id}@${main.slot}` : ""}`;
  };
  const groups = new Map<string, DirectorSceneScript[]>();
  scenes.forEach((s, i) => {
    const key = groupKey(s);
    const prev = scenes[i - 1];
    const joined = prev && prev.theme === s.theme && s.environment_items.some((a) => prev.environment_items.some((b) => b.asset_id === a.asset_id && b.slot === a.slot));
    const group = [...new Set([...(groups.get(key) ?? []), ...(joined ? groups.get(groupKey(prev))! : []), s])];
    // Mọi mã nhóm đang trỏ tới một cảnh trong nhóm này đều trỏ về nhóm đã gộp
    for (const g of group) groups.set(groupKey(g), group);
  });

  return scenes.map((s) => {
    if ((s.perspective ?? "side_stage") === "tabletop_topdown") return s.tone || !tone ? s : { ...s, tone };
    const env = known
      .filter((k) => k.theme === s.theme)
      .map((k) => ({ k, hit: likeness(s.environment_items, k.items) }))
      .filter((m) => m.hit > 0)
      .sort((a, b) => b.hit - a.hit)[0]?.k;
    const group = groups.get(groupKey(s))!;
    const place = s.place ?? (s.car || (env?.place ?? "vehicle") === "vehicle" && !group.some((g) => g.place) && carInText(group) ? "car" : undefined) ?? env?.place ?? group.find((g) => g.place)?.place ?? (generic(s.theme) ? placeInText(group.map((g) => `${g.title ?? ""} ${g.dialogue ?? ""}`).join(" . "), roomLike(s.theme), true) : undefined) ?? placeOf(s);
    const side = s.lighting.key_side ?? env?.side ?? group.find((g) => g.lighting.key_side)?.lighting.key_side ?? keySideOf(group[0]);
    return { ...s, place, ...(s.tone || tone ? { tone: s.tone ?? tone } : {}), lighting: { ...s.lighting, key_side: side } };
  });
}
