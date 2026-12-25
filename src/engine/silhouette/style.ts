import type { AccentColorId, ArtStyleId, FilmToneId, PlaceId, SkyPresetId } from "../types";
import { PLACES, TONES } from "../places";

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

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Trộn hai màu #RRGGBB, k = 0 giữ màu đầu */
export const mix = (a: string, b: string, k: number): string => {
  const [p, q] = [channels(a), channels(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
};
const luma = (hex: string) => {
  const [r, g, b] = channels(hex);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};

/** Tông phim ăn vào nền mạnh hay nhẹ. Trăng máu, nhật thực, nắng là tín hiệu kể chuyện nên chỉ ngả rất nhẹ */
const TONE_PULL: Record<SkyPresetId, number> = {
  foggy_night: 0.6, stormy_dark: 0.6, flickering_fluorescent: 0.6, dim_indoor_night: 0.82, blood_moon: 0.12, eclipse_abyss: 0.15, clear_day: 0.25, golden_sunset: 0.2, morning_dawn: 0.25,
};
const toned = new Map<string, SilhouettePalette>();

export const getPalette = (sky: SkyPresetId, tone?: FilmToneId): SilhouettePalette => {
  const base = PALETTES[sky] ?? PALETTES.foggy_night;
  const t = tone && TONES[tone];
  if (!t) return base;
  const key = `${sky}|${tone}`;
  let p = toned.get(key);
  if (!p) {
    // Giữ nguyên độ sáng tối của từng lớp, chỉ đổi màu, để bóng đen vẫn tách khỏi nền như cũ
    const shift = (c: string, k = TONE_PULL[sky] ?? 0.5) => mix(c, mix(t.dark, t.light, Math.max(0, Math.min(1, (luma(c) - luma(t.dark)) / (luma(t.light) - luma(t.dark))))), k);
    p = { skyTop: shift(base.skyTop), skyBottom: shift(base.skyBottom), far: shift(base.far), mid: shift(base.mid), haze: shift(base.haze), groundTop: shift(base.groundTop), groundBottom: shift(base.groundBottom), rim: base.rim === LAMP ? mix(t.light, "#FFFFFF", 0.35) : shift(base.rim, 0.3), orb: base.orb && shift(base.orb, 0.2) };
    toned.set(key, p);
  }
  return p;
};

/** Màu trời nhìn qua cửa sổ, cũng là màu luồng sáng hắt vào phòng */
const OUTSIDE: Record<SkyPresetId, string> = {
  foggy_night: "#9FC3D2", stormy_dark: "#A3B9CC", flickering_fluorescent: "#93B7C6", dim_indoor_night: "#86AFC6", blood_moon: "#D9604E", eclipse_abyss: "#7FD0BA", clear_day: "#F2F1DA", golden_sunset: "#FFB765", morning_dawn: "#FFD9B0",
};
export const outsideColor = (sky: SkyPresetId): string => OUTSIDE[sky] ?? OUTSIDE.foggy_night;

/** Chớp hai nhịp ngắn, lặp 4,2 giây: tính theo thời gian phim nên bản xuất giống hệt bản xem */
export const flashAt = (time: number): number => {
  const c = time % 4.2;
  return c < 0.08 ? 0.75 : c > 0.16 && c < 0.26 ? 0.4 : 0;
};

export const isIndoor = (place: PlaceId): boolean => PLACES[place].indoor;

/** Asset tự phát sáng: viền sáng của nhân vật sẽ quay về phía món gần nhất. */
export const LIGHT_SOURCES = new Set<string>([
  "structure_wooden_stool_hanging_bulb", "structure_ancestor_altar", "structure_wooden_altar", "abandoned_shrine",
  "detail_oil_lamp", "detail_blood_lantern", "detail_alley_street_lamp", "detail_warm_lit_frosted_window",
  "detail_tiny_3watt_bulb", "detail_flickering_ceiling_lamp", "detail_ceramic_tea_warmer",
]);
