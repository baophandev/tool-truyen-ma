import type { ActorActionId, ActorConfig, CharacterPoseId, DetailId, DirectorSceneScript, FacingDirection, FilmGenreId, HeldItemId, MoodId, NamedCharacterPreset, PlaceId, StructureId } from "../types";

/**
 * ẢNH BÌA: một tấm hình riêng để người ta bấm vào phim, không phải khung hình chụp lại.
 * Nền sáng rực một màu, nhân vật là bóng đen thật to, chữ ngắn thật lớn.
 * Mọi toạ độ là phần trăm khung hình (0 đến 100), nên không phụ thuộc cỡ ảnh xuất ra.
 */
export const THUMB_W = 1920;
export const THUMB_H = 1080;

export type ThumbLayoutId = "hero" | "versus" | "looming" | "discovery" | "object" | "scene";
export type ThumbFrameId = "face" | "bust" | "waist" | "full";
export type ThumbBackdropId = "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "violet";
export type ThumbTextSide = "left" | "right" | "top" | "bottom";
export type ThumbTextColor = "yellow" | "white" | "red" | "orange" | "green" | "cyan" | "pink";
export type ThumbFontId = "block" | "round" | "story";
export type ThumbMark = "none" | "circle" | "arrow";

/** Bề ngoài của một nhân vật, lấy từ phim */
export type ThumbLook = Pick<ActorConfig, "base" | "costume" | "face" | "scale" | "shoulderItem" | "headItem" | "legItem" | "accentColor" | "accentPart" | "heldHand">;

export interface ThumbFigure {
  /** id nhân vật trong phim. Bề ngoài lấy theo phim lúc vẽ, nên đổi đồ trong phim thì ảnh bìa đổi theo */
  who: string;
  /** Chỉ có khi người này không có trong phim */
  look?: ThumbLook;
  frame: ThumbFrameId;
  /** Chỗ của đầu, tính từ mép trái */
  x: number;
  /** Dời lên xuống so với chỗ mặc định của cỡ hình */
  y: number;
  size: number;
  facing: FacingDirection;
  /** "front": nhìn thẳng ra người xem, chỉ thấy hai khe mắt sáng */
  view?: "side" | "back" | "front";
  mood?: MoodId;
  pose: CharacterPoseId;
  action?: ActorActionId;
  heldItem?: HeldItemId;
  /** Đứng sau: ngả theo màu nền để người đứng trước vẫn nổi */
  behind?: boolean;
}
export interface ThumbObject {
  id: StructureId | DetailId;
  x: number;
  /** Chỗ của đáy món đồ, tính từ mép trên */
  y: number;
  /** 1 là cao khoảng nửa khung hình */
  size: number;
  mark: ThumbMark;
}
export interface ThumbScene {
  id: string;
  /** Giây trong cảnh */
  at: number;
  x: number;
  y: number;
  size: number;
}
export interface ThumbnailSpec {
  id: string;
  /** Vì sao người ta sẽ bấm vào, viết cho người làm phim đọc */
  idea: string;
  /** Tiêu đề YouTube đi cùng ảnh này */
  title: string;
  layout: ThumbLayoutId;
  place: PlaceId;
  backdrop: ThumbBackdropId;
  text: string;
  /** Vài chữ trong `text` được đổi màu */
  highlight: string;
  textColor: ThumbTextColor;
  textSide: ThumbTextSide;
  font: ThumbFontId;
  badge: string;
  /** Người đầu tiên là nhân vật chính */
  figures: ThumbFigure[];
  object?: ThumbObject;
  /** Chỉ cho bố cục "scene" */
  scene?: ThumbScene;
}

export const LAYOUTS: Record<ThumbLayoutId, string> = {
  hero: "Một người thật to",
  versus: "Hai người đối mặt",
  looming: "Bóng khổng lồ phía sau",
  discovery: "Đứng trước điều lạ",
  object: "Món đồ là chính",
  scene: "Lấy từ một cảnh phim",
};
export const FRAMES: Record<ThumbFrameId, string> = { face: "Mặt", bust: "Tới ngực", waist: "Tới hông", full: "Cả người" };
export const MARKS: Record<ThumbMark, string> = { none: "Không có", circle: "Vòng tròn đỏ", arrow: "Mũi tên đỏ" };
export const TEXT_SIDES: Record<ThumbTextSide, string> = { left: "Trái", right: "Phải", top: "Trên", bottom: "Dưới" };
export const TEXT_COLORS: Record<ThumbTextColor, { name: string; hex: string }> = {
  yellow: { name: "Vàng", hex: "#FFE12B" },
  white: { name: "Trắng", hex: "#FFFFFF" },
  red: { name: "Đỏ", hex: "#FF3B2F" },
  orange: { name: "Cam", hex: "#FF9A1F" },
  green: { name: "Xanh lá", hex: "#7CF25A" },
  cyan: { name: "Xanh ngọc", hex: "#4DEBFF" },
  pink: { name: "Hồng", hex: "#FF8AC4" },
};
export const FONTS: Record<ThumbFontId, { name: string; family: string; lineHeight: number }> = {
  block: { name: "Dày, gắt", family: "Thumb Anton", lineHeight: 1.3 },
  round: { name: "Tròn, vui", family: "Thumb Baloo", lineHeight: 1.12 },
  story: { name: "Kể chuyện", family: "Thumb Playfair", lineHeight: 1.22 },
};

/** Dải màu của nền, từ chỗ tối nhất tới chỗ sáng nhất. `rim` là viền sáng quanh bóng đen */
export const BACKDROPS: Record<ThumbBackdropId, { name: string; ramp: [string, string, string, string, string]; rim: string }> = {
  red: { name: "Đỏ", ramp: ["#240407", "#7D0F14", "#DE2A1C", "#FF7D3D", "#FFE6AE"], rim: "#FFD9A0" },
  orange: { name: "Cam", ramp: ["#260D03", "#8C3208", "#F06A0C", "#FFB23C", "#FFF1C2"], rim: "#FFF0C4" },
  yellow: { name: "Vàng", ramp: ["#5A3502", "#B87607", "#F4AC0A", "#FFD947", "#FFFADB"], rim: "#FFFBE2" },
  green: { name: "Xanh lá", ramp: ["#04170F", "#0D5237", "#1FA864", "#8DE486", "#F4FFD2"], rim: "#EEFFC4" },
  teal: { name: "Xanh ngọc", ramp: ["#03181B", "#07525A", "#0FA3A8", "#70E5D4", "#F0FFF2"], rim: "#FFE0A6" },
  blue: { name: "Xanh dương", ramp: ["#040C24", "#0D3186", "#2274E6", "#70C7FF", "#F1FBFF"], rim: "#FFD594" },
  violet: { name: "Tím", ramp: ["#12062A", "#46178C", "#9345E6", "#DD90FF", "#FFEBFF"], rim: "#BDF1FF" },
};
/** Màu chữ nổi nhất trên từng nền */
export const COLOR_ON: Record<ThumbBackdropId, ThumbTextColor> = { red: "yellow", orange: "yellow", yellow: "red", green: "yellow", teal: "yellow", blue: "yellow", violet: "yellow" };
export const GENRE_LOOK: Record<FilmGenreId, { backdrops: ThumbBackdropId[]; font: ThumbFontId }> = {
  horror: { backdrops: ["red", "teal", "violet"], font: "block" },
  detective: { backdrops: ["blue", "orange", "teal"], font: "block" },
  drama: { backdrops: ["orange", "blue", "violet"], font: "story" },
  fairy_tale: { backdrops: ["green", "yellow", "violet"], font: "story" },
  comedy: { backdrops: ["yellow", "teal", "orange"], font: "round" },
  adventure: { backdrops: ["orange", "green", "blue"], font: "block" },
};

type Spot = Pick<ThumbFigure, "frame" | "x" | "y" | "size" | "facing" | "behind">;
/** Chỗ đứng mặc định theo bố cục. Người luôn ở phía đối diện với chữ và nhìn về phía chữ */
export function arrange(layout: ThumbLayoutId, textSide: ThumbTextSide, count: number): { figures: Spot[]; object: Pick<ThumbObject, "x" | "y" | "size"> } {
  // Chữ bên phải thì lật ngược cả bố cục
  const flip = textSide === "right";
  const wide = textSide === "top" || textSide === "bottom";
  const at = (x: number) => (flip ? 100 - x : x);
  const spot = (frame: ThumbFrameId, x: number, facing: FacingDirection, extra: Partial<Spot> = {}): Spot => ({ frame, x: at(x), y: 0, size: 1, facing: flip ? (facing === "left" ? "right" : "left") : facing, ...extra });
  const drop = textSide === "top" ? 16 : 0;
  switch (layout) {
    case "versus":
      return {
        figures: wide
          ? [spot("bust", 24, "right", { y: drop }), spot("bust", 76, "left", { y: drop }), spot("waist", 50, "right", { behind: true, size: 0.8, y: drop })]
          : [spot("waist", 60, "right"), spot("waist", 86, "left"), spot("full", 73, "left", { behind: true })],
        object: { x: at(wide ? 50 : 73), y: 92, size: 0.7 },
      };
    case "looming":
      return {
        figures: [spot("full", wide ? 27 : 72, "left", { size: textSide === "top" ? 0.6 : 0.7 }), spot("bust", wide ? 60 : 72, "left", { behind: true, size: textSide === "top" ? 0.75 : 1.05, y: textSide === "top" ? 8 : 0 }), spot("full", wide ? 40 : 60, "right", { size: 0.62 })],
        object: { x: at(wide ? 60 : 72), y: 94, size: textSide === "top" ? 1.05 : 1.7 },
      };
    case "discovery":
      return {
        figures: [spot("full", wide ? 24 : 55, "right", { size: 0.86 }), spot("full", wide ? 74 : 86, "left", { size: 0.7, behind: true }), spot("full", wide ? 38 : 68, "right", { size: 0.74 })],
        object: { x: at(wide ? 70 : 84), y: 91, size: 1.15 },
      };
    case "object":
      return {
        figures: [spot("bust", wide ? 17 : 93, wide ? "right" : "left", { size: 0.9 }), spot("bust", wide ? 85 : 52, wide ? "left" : "right", { size: 0.8, behind: true }), spot("waist", 50, "right", { behind: true, size: 0.7 })],
        object: { x: at(wide ? 52 : count ? 69 : 73), y: textSide === "bottom" ? 60 : 84, size: textSide === "bottom" ? 0.95 : count ? 0.95 : 1.15 },
      };
    default:
      return {
        figures: [spot("bust", wide ? 50 : 73, "left", { y: drop }), spot("waist", wide ? 82 : 93, "left", { behind: true, size: 0.86, y: drop }), spot("waist", wide ? 18 : 55, "right", { behind: true, size: 0.8, y: drop })],
        object: { x: at(wide ? 82 : 52), y: 93, size: 0.7 },
      };
  }
}

/** Đổi bố cục hoặc đổi phía của chữ: xếp lại mọi người, giữ nguyên ai, tâm trạng, động tác */
export function rearrange(spec: ThumbnailSpec, change: Partial<Pick<ThumbnailSpec, "layout" | "textSide">>): ThumbnailSpec {
  const next = { ...spec, ...change };
  const spots = arrange(next.layout, next.textSide, next.figures.length);
  return { ...next, figures: next.figures.map((f, i) => ({ ...f, ...spots.figures[Math.min(i, 2)] })), object: next.object && { ...next.object, ...spots.object } };
}

export interface CastMember { id: string; name: string; description: string; look: ThumbLook; scenes: number }
const lookOf = (a: ThumbLook): ThumbLook => ({ base: a.base, costume: a.costume, face: a.face, scale: a.scale, shoulderItem: a.shoulderItem, headItem: a.headItem, legItem: a.legItem, accentColor: a.accentColor, accentPart: a.accentPart, heldHand: a.heldHand });

/** Mọi nhân vật của phim, người có nhiều cảnh nhất đứng đầu. Rắc-co cho tên, cảnh cho bề ngoài */
export function castOf(scenes: DirectorSceneScript[], raccord: NamedCharacterPreset[]): CastMember[] {
  const cast = new Map<string, CastMember>();
  for (const c of raccord) {
    cast.set(c.id, {
      id: c.id, name: c.name || c.id, description: c.description ?? "", scenes: 0,
      look: { base: c.base, costume: c.costume, face: c.face ?? "face_calm", scale: c.scale, shoulderItem: c.defaultShoulderItem, headItem: c.defaultHeadItem, legItem: c.defaultLegItem, accentColor: c.defaultAccentColor, accentPart: c.defaultAccentPart, heldHand: c.defaultHeldHand },
    });
  }
  for (const s of scenes) {
    for (const a of s.actors ?? []) {
      const known = cast.get(a.id);
      if (!known) cast.set(a.id, { id: a.id, name: a.name || a.id, description: "", look: lookOf(a), scenes: 1 });
      else cast.set(a.id, { ...known, scenes: known.scenes + 1, look: known.scenes ? known.look : lookOf(a) });
    }
  }
  return [...cast.values()].sort((a, b) => b.scenes - a.scenes);
}

const EXTRA: ThumbLook = { base: "male_adult", costume: "outfit_modern_casual", face: "face_calm" };
export const lookFor = (f: ThumbFigure, cast: CastMember[]): ThumbLook => cast.find((c) => c.id === f.who)?.look ?? f.look ?? EXTRA;
