import type { AccentColorId, ArtStyleId, SkyPresetId, ThemeId } from "../types";

/** Phong cách mặc định cho mọi phim. Đặt "artStyle": "classic" trong một cảnh để dùng lại hình cũ. */
export const DEFAULT_ART_STYLE: ArtStyleId = "silhouette";

/** Màu mực của mọi nhân vật, công trình ở lớp chính. */
export const INK = "#090C10";
export const INK_SOFT = "#17222A";
/** Màu của nguồn sáng ấm (bóng đèn, cửa sổ, nến). */
export const LAMP = "#F2B45C";
export const LAMP_CORE = "#FFF0C0";
export const PAPER = "#CFD8D2";
export const CLOTH_RED = "#8C2F2A";
export const KRAMA = "#C98A3C";

/** Màu nhận dạng nhân vật. Chọn để vẫn tách nhau dưới trời đỏ, đèn vàng và ban ngày. */
export const ACCENT_COLORS: Record<Exclude<AccentColorId, "none">, string> = {
  red: "#E5402F",
  yellow: "#F5C518",
  blue: "#2F9BE6",
  green: "#4FB548",
  white: "#F4F1E6",
  violet: "#BB7DF5",
};

export const ACCENT_COLOR_CATALOG: { id: AccentColorId; name: string }[] = [
  { id: "none", name: "Không có" },
  { id: "red", name: "Đỏ" },
  { id: "yellow", name: "Vàng" },
  { id: "blue", name: "Xanh dương" },
  { id: "green", name: "Xanh lá" },
  { id: "white", name: "Trắng" },
  { id: "violet", name: "Tím" },
];

export interface SilhouettePalette {
  skyTop: string;
  skyBottom: string;
  /** Hai lớp nhà, cây phía xa: càng xa càng gần màu sương */
  far: string;
  mid: string;
  haze: string;
  groundTop: string;
  groundBottom: string;
  /** Viền sáng quanh bóng đen */
  rim: string;
  /** Trăng, mặt trời. null = không vẽ */
  orb: string | null;
}

const PALETTES: Record<SkyPresetId, SilhouettePalette> = {
  foggy_night: { skyTop: "#17262F", skyBottom: "#6D8790", far: "#5D7780", mid: "#3B525C", haze: "#8EA6AC", groundTop: "#2C3D45", groundBottom: "#070B0E", rim: "#A9C9D6", orb: "#C9DADF" },
  stormy_dark: { skyTop: "#141B24", skyBottom: "#5A6A78", far: "#4C5B68", mid: "#303D48", haze: "#7C8C98", groundTop: "#26313A", groundBottom: "#06090C", rim: "#B4C6D6", orb: null },
  blood_moon: { skyTop: "#1E0A0D", skyBottom: "#9A4038", far: "#7C332F", mid: "#4A1E1F", haze: "#B4584A", groundTop: "#381718", groundBottom: "#0B0405", rim: "#F09A80", orb: "#E8907A" },
  eclipse_abyss: { skyTop: "#0A1817", skyBottom: "#3F7168", far: "#35605A", mid: "#1F3F3C", haze: "#5F9288", groundTop: "#1A3230", groundBottom: "#050B0A", rim: "#93D9C4", orb: "#0A1413" },
  flickering_fluorescent: { skyTop: "#1D2C2C", skyBottom: "#6F8C86", far: "#5C7772", mid: "#3A504D", haze: "#8FA9A2", groundTop: "#2C3D3B", groundBottom: "#080C0C", rim: "#BFE0D6", orb: null },
  dim_indoor_night: { skyTop: "#241A14", skyBottom: "#8A5F34", far: "#6E4B2A", mid: "#47301D", haze: "#A87A48", groundTop: "#3A2718", groundBottom: "#0C0704", rim: LAMP, orb: null },
  clear_day: { skyTop: "#7FA6AE", skyBottom: "#D9E2D2", far: "#A9C0BE", mid: "#7A9698", haze: "#DDE6DA", groundTop: "#5B7274", groundBottom: "#1B2628", rim: "#F4F7E8", orb: null },
  golden_sunset: { skyTop: "#4A3440", skyBottom: "#EBA763", far: "#B97A5A", mid: "#74494A", haze: "#EDB47C", groundTop: "#573638", groundBottom: "#140C0E", rim: "#FFD08C", orb: "#FFE2AE" },
  morning_dawn: { skyTop: "#41586A", skyBottom: "#E3BFA0", far: "#A79C98", mid: "#66707A", haze: "#E2CDB8", groundTop: "#4C5760", groundBottom: "#12171B", rim: "#FCE3C4", orb: "#FFF0D6" },
};

export const getPalette = (sky: SkyPresetId): SilhouettePalette => PALETTES[sky] ?? PALETTES.foggy_night;

export type BackdropKind = "alley" | "village" | "graveyard" | "swamp" | "room" | "thatched_room" | "temple" | "vehicle";

const BACKDROPS: Record<ThemeId, BackdropKind> = {
  rural_graveyard: "graveyard",
  abandoned_village: "village",
  cursed_swamp: "swamp",
  modern_indoor: "room",
  vehicle_interior: "vehicle",
  urban_night_market: "alley",
  thatched_house_interior: "thatched_room",
  theme_old_saigon_canal_alley: "alley",
  theme_abandoned_saigon_house_interior: "room",
  theme_vietnamese_temple_interior: "temple",
};

export const getBackdropKind = (theme: ThemeId): BackdropKind => BACKDROPS[theme] ?? "village";

export const isIndoor = (theme: ThemeId): boolean =>
  ["room", "thatched_room", "temple", "vehicle"].includes(getBackdropKind(theme));

/** Asset tự phát sáng: viền sáng của nhân vật sẽ quay về phía món gần nhất. */
export const LIGHT_SOURCES = new Set<string>([
  "structure_wooden_stool_hanging_bulb", "structure_ancestor_altar", "structure_wooden_altar", "abandoned_shrine",
  "detail_oil_lamp", "detail_blood_lantern", "detail_alley_street_lamp", "detail_warm_lit_frosted_window",
  "detail_tiny_3watt_bulb", "detail_flickering_ceiling_lamp",
]);
