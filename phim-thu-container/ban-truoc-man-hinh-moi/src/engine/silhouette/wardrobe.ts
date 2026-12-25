import type { AccentPartId, ActorConfig, CharacterBaseId, CharacterFaceId, CostumeId, HeadItemId, ShoulderItemId } from "../types";
import { ACCENT_COLORS, CLOTH_RED } from "./style";

/**
 * TỦ ĐỒ BÓNG ĐEN: trang phục chỉ được mô tả bằng những gì NHÌN THẤY KHI TÔ ĐEN HẾT:
 * độ rộng ống tay, ống quần, vạt áo, và tối đa một mảng màu nhấn.
 */
export interface Garment {
  /** Độ rộng ống tay so với cánh tay trần */
  sleeve: number;
  /** Tay áo dừng ở khuỷu, để lộ cẳng tay mảnh */
  shortSleeve?: boolean;
  legs: "trousers" | "wide" | "shorts" | "bare";
  /** Thân áo phồng thêm bao nhiêu */
  body: number;
  /** Vạt áo dài quá hông (đơn vị khung xương) */
  hem: number;
  /** Tà hoặc váy phủ chân, tính theo phần chiều dài chân; 0 = không có */
  skirt: number;
  skirtFlare?: number;
  hood?: boolean;
  tattered?: boolean;
  bareFeet?: boolean;
  cap?: boolean;
  /** Khăn vắt cổ */
  scarf?: string;
}

const shirt: Garment = { sleeve: 1.12, legs: "trousers", body: 1.04, hem: 20, skirt: 0 };
const baba: Garment = { sleeve: 1.4, legs: "wide", body: 1.14, hem: 44, skirt: 0 };

export const WARDROBE: Record<CostumeId, Garment> = {
  outfit_tattered_tunic: { ...baba, sleeve: 1.3, hem: 58, tattered: true, bareFeet: true, legs: "trousers" },
  outfit_flowing_ao_dai: { sleeve: 1.05, legs: "wide", body: 0.96, hem: 30, skirt: 0.86, skirtFlare: 26 },
  outfit_shrouded_cloak: { sleeve: 1.8, legs: "wide", body: 1.4, hem: 40, skirt: 1, skirtFlare: 46, hood: true, tattered: true },
  outfit_mandarin_court: { sleeve: 2, legs: "wide", body: 1.24, hem: 40, skirt: 0.94, skirtFlare: 34 },
  outfit_monk_cassock: { sleeve: 1.9, legs: "wide", body: 1.2, hem: 40, skirt: 0.92, skirtFlare: 28 },
  outfit_shredded_burial: { sleeve: 1.5, legs: "bare", body: 1.08, hem: 40, skirt: 0.96, skirtFlare: 20, tattered: true, bareFeet: true },
  outfit_ancient_armor: { sleeve: 1.5, legs: "trousers", body: 1.3, hem: 54, skirt: 0.42, skirtFlare: 30 },
  outfit_child_pajamas: { ...baba, hem: 26 },
  outfit_doctor_coat: { sleeve: 1.2, legs: "trousers", body: 1.1, hem: 30, skirt: 0.52, skirtFlare: 14 },
  outfit_patient_gown: { sleeve: 1.35, legs: "bare", body: 1.14, hem: 30, skirt: 0.5, skirtFlare: 10, bareFeet: true },
  outfit_modern_casual: { ...shirt, sleeve: 1.3, body: 1.12 },
  outfit_traditional_ba_ba: baba,
  outfit_funeral_white: { ...baba, skirt: 0.7, skirtFlare: 16 },
  outfit_apron_casual: { ...shirt, skirt: 0.4, skirtFlare: 4 },
  outfit_street_vendor_ao_ba_ba: baba,
  outfit_motorbike_jacket: { ...shirt, sleeve: 1.42, body: 1.18, hem: 14 },
  outfit_loan_shark_polo: { ...shirt, shortSleeve: true },
  outfit_neighborhood_leader_shirt: { ...shirt, shortSleeve: true, body: 1.1 },
  outfit_neighbor_floral_blouse: baba,
  outfit_electrician_uniform: { ...shirt, cap: true },
  outfit_office_blouse_trousers: { ...shirt, sleeve: 1.06, hem: 10 },
  outfit_mechanic_workwear: { ...shirt, shortSleeve: true, legs: "shorts", body: 1.12, scarf: CLOTH_RED },
  outfit_faded_dark_ba_ba: baba,
  outfit_90s_worker_shirt: { ...shirt, body: 1.12, sleeve: 1.25 },
  outfit_dusty_laborer_clothes: { ...shirt, sleeve: 1.25, body: 1.1 },
  outfit_delivery_shipper_jacket: { ...shirt, sleeve: 1.42, body: 1.16, hem: 14 },
  outfit_electrician_coverall: { ...shirt, sleeve: 1.25, body: 1.12 },
  outfit_electrician_vest_polo: { ...shirt, shortSleeve: true, body: 1.12 },
  outfit_countryside_floral_ba_ba: baba,
  outfit_faded_purple_ba_ba: baba,
  outfit_plaid_elder_blouse: baba,
};

export type HairStyle = "short" | "tousled" | "bald" | "bun" | "ponytail" | "long" | "drape" | "braid" | "bob" | "headless";

const HAIR_BY_FACE: Partial<Record<CharacterFaceId, HairStyle>> = {
  face_headless: "headless",
  face_hair_draped_faceless: "drape",
  face_weeping_ghost: "drape",
  face_serene_monk: "bald",
  face_young_woman_braids: "braid",
  face_office_woman_calm: "ponytail",
  face_gossip_neighbor: "bun",
  face_haggard_elder_mother: "bun",
  face_kind_middle_aged_mother: "bun",
  face_toothless_grandma_calm: "bun",
  face_kind_young_mother: "bun",
  face_kind_elder_man: "short",
  face_kind_mechanic_man: "tousled",
  face_stubborn_young_man: "tousled",
  face_sunburned_stranger: "tousled",
};

const FEMALE_COSTUME = /ba_ba|ao_dai|blouse|apron/;

export function getHairStyle(base: CharacterBaseId, face: CharacterFaceId | undefined, costume: CostumeId | undefined): HairStyle {
  const byFace = face ? HAIR_BY_FACE[face] : undefined;
  // Bà cụ có mặt "tóc rũ che kín" vẫn giữ búi tóc: người xem nhận ra bà bằng dáng
  if (byFace === "drape" && base === "elder_hunched") return "bun";
  if (byFace) return byFace;
  switch (base) {
    case "female_adult":
      return "long";
    case "elder_hunched":
      return costume && FEMALE_COSTUME.test(costume) ? "bun" : "short";
    case "ghost_wraith":
    case "ghost_faceless_shroud":
      return "drape";
    case "creepy_child":
      return "bob";
    case "skeletal_emaciated":
    case "demon_shadow":
      return "bald";
    default:
      return "short";
  }
}

export const ACCENT_PART_CATALOG: { id: AccentPartId; name: string }[] = [
  { id: "auto", name: "Tự chọn (mũ, túi, rồi khăn cổ)" },
  { id: "scarf", name: "Khăn quàng cổ" },
  { id: "hat", name: "Mũ, nón đang đội" },
  { id: "bag", name: "Túi, bao, khăn trên vai" },
  { id: "headband", name: "Băng buộc đầu" },
];

const TINTABLE_HATS: (HeadItemId | "cap")[] = ["cap", "head_conical_hat", "head_straw_hat", "head_safety_helmet", "head_motorbike_helmet"];
const TINTABLE_BAGS: ShoulderItemId[] = ["shoulder_crossbody_bag", "shoulder_old_duffel_bag", "shoulder_sack", "shoulder_towel"];

export interface ResolvedAccent {
  color: string;
  part: Exclude<AccentPartId, "auto">;
}

/** Món được chỉ định mà nhân vật không mang thì màu chuyển sang khăn cổ, để không bao giờ mất dấu nhận dạng. */
export function resolveAccent(actor: ActorConfig, headGear: HeadItemId | "cap" | "none"): ResolvedAccent | undefined {
  if (!actor.accentColor || actor.accentColor === "none") return undefined;
  const color = ACCENT_COLORS[actor.accentColor];
  if (!color) return undefined;
  const hasHat = headGear !== "none" && TINTABLE_HATS.includes(headGear);
  const hasBag = Boolean(actor.shoulderItem && TINTABLE_BAGS.includes(actor.shoulderItem));
  const wanted = actor.accentPart ?? "auto";
  if (wanted === "headband" && headGear === "none") return { color, part: "headband" };
  if (hasHat && (wanted === "hat" || wanted === "auto")) return { color, part: "hat" };
  if (hasBag && (wanted === "bag" || wanted === "auto")) return { color, part: "bag" };
  return { color, part: "scarf" };
}

/** Mắt phát sáng: chỉ dành cho thực thể, người sống không bao giờ có. */
export const EYE_GLINT: Partial<Record<CharacterFaceId, string>> = {
  face_glowing_hollow: "#E8F4F2",
  face_bleeding_eyes: "#D8453A",
  face_creepy_smile: "#DCE6DC",
  face_rage_furious: "#D8453A",
};

export const getDefaultHeadItem = (garment: Garment, headItem: HeadItemId | undefined): HeadItemId | "cap" | "none" =>
  headItem && headItem !== "none" ? headItem : garment.cap ? "cap" : "none";
