import type {
  ActorConfig,
  NamedCharacterPreset,
} from "./types";
import { getDefaultCostumeForBase } from "./layoutRouter";
import { setProjectIsolated } from "./environmentPresets";

export const STORAGE_KEY_CHARACTERS = "limbo_project_characters_v2";

export const DEFAULT_NAMED_CHARACTERS: NamedCharacterPreset[] = [
  {
    id: "char_male_explorer",
    name: "Nam Thanh Niên (Nhà Báo / Lữ Khách)",
    description: "Nhân vật chính thời hiện đại, dấn thân vào các vùng đất cấm để tìm kiếm sự thật, luôn mang đèn pin rọi bóng tối.",
    base: "male_adult",
    costume: "outfit_modern_casual",
    face: "face_scared",
    defaultHeldItem: "item_flashlight",
    defaultHeldHand: "right",
    scale: 1.0,
  },
  {
    id: "char_female_ao_dai",
    name: "Thiếu Nữ Oan Hồn Áo Dài",
    description: "Bóng hồng u uất thời xưa, tà áo dài rách tả tơi bay trong gió đêm, nụ cười ma quái thoắt ẩn thoắt hiện.",
    base: "female_adult",
    costume: "outfit_flowing_ao_dai",
    face: "face_calm",
    defaultHeldItem: "item_tattered_umbrella",
    defaultHeldHand: "left",
    scale: 1.0,
  },
  {
    id: "char_taoist_master",
    name: "Vị Pháp Sư / Đạo Sĩ Trừ Tà",
    description: "Đạo sĩ khoác áo cà sa vàng đỏ, tay thủ kiếm gỗ đào và bùa chú trấn áp yêu ma.",
    base: "male_adult",
    costume: "outfit_monk_cassock",
    face: "face_calm",
    defaultHeldItem: "item_peach_wood_sword",
    defaultHeldHand: "right",
    scale: 1.0,
  },
  {
    id: "char_creepy_child",
    name: "Đứa Trẻ Ma Búp Bê",
    description: "Đứa trẻ ma nhỏ bé trong chiếc yếm hoa sẫm màu, ôm búp bê vải rách lang thang bên giếng cạn.",
    base: "creepy_child",
    costume: "outfit_child_pajamas",
    face: "face_creepy_smile",
    defaultHeldItem: "item_tattered_doll",
    defaultHeldHand: "right",
    scale: 0.85,
  },
  {
    id: "char_reaper_shroud",
    name: "Kẻ Hành Hương Áo Choàng Trùm Đầu",
    description: "Bóng người bí ẩn khoác áo choàng trùm đầu tăm tối, tay cầm chuông triệu hồn ngân vang từng hồi rợn người.",
    base: "male_adult",
    costume: "outfit_shrouded_cloak",
    face: "face_faceless",
    defaultHeldItem: "item_ritual_bell",
    defaultHeldHand: "right",
    scale: 1.05,
  },
  {
    id: "char_jiangshi_corpse",
    name: "Cương Thi Quan Triều Đình",
    description: "Tử thi quan chức phong kiến với quan phục bổ tử và bùa vàng dán trán, nhảy cứng đờ vươn hai tay.",
    base: "jiangshi_corpse",
    costume: "outfit_mandarin_court",
    face: "face_talisman_covered",
    defaultHeldItem: "none",
    scale: 1.0,
  },
  {
    id: "char_doctor_bloody",
    name: "Bác Sĩ Bệnh Viện Ám Khí",
    description: "Bác sĩ phẫu thuật khoác áo blouse trắng vấy máu loang lổ, tay lăm lăm dao mổ sắc lạnh.",
    base: "male_adult",
    costume: "outfit_doctor_coat",
    face: "face_creepy_smile",
    defaultHeldItem: "item_scalpel",
    defaultHeldHand: "right",
    scale: 1.0,
  },
  {
    id: "char_patient_runaway",
    name: "Bệnh Nhân Tâm Thần Trốn Viện",
    description: "Kẻ trốn viện trong bộ đồ bệnh nhân sọc xanh rách rưới, nét mặt hoảng loạn tột cùng cầm mẩu giấy bí ẩn vương máu.",
    base: "male_adult",
    costume: "outfit_patient_gown",
    face: "face_scared",
    defaultHeldItem: "item_mysterious_note",
    defaultHeldHand: "left",
    scale: 0.95,
  },
  {
    id: "char_elder_witch",
    name: "Bà Lão Trông Miếu Lưng Còng",
    description: "Cụ già lưng còng tóc hoa râm búi củ tỏi, mặc áo tơi sờn rách tay xách đèn bão sắt bước đi liêu xiêu.",
    base: "elder_hunched",
    costume: "outfit_tattered_tunic",
    face: "face_old_wrinkled",
    defaultHeldItem: "item_storm_lantern",
    defaultHeldHand: "right",
    scale: 0.9,
  },
  {
    id: "char_demon_general",
    name: "Quỷ Tướng Giáp Cổ Khổng Lồ",
    description: "Thực thể quỷ bóng đen to lớn mang giáp tướng cổ nứt nẻ, sừng cong nhọn hoắt và hào quang ma mị bốc lên.",
    base: "demon_shadow",
    costume: "outfit_ancient_armor",
    face: "face_glowing_hollow",
    defaultHeldItem: "item_rusty_sickle",
    defaultHeldHand: "right",
    scale: 1.25,
  },
  {
    id: "char_western_grandmother",
    name: "Bà Ngoại Miền Tây (Lưng Còng Áo Bà Ba)",
    description: "Cụ bà gần 80 tuổi hiền từ, lưng còng xuống, tóc bạc phơ búi gọn, mặc áo bà ba sẫm màu, tay cầm lát gừng tươi giữ khí.",
    base: "elder_hunched",
    costume: "outfit_traditional_ba_ba",
    face: "face_old_wrinkled",
    defaultHeldItem: "item_fresh_ginger",
    defaultHeldHand: "right",
    scale: 0.85,
  },
  {
    id: "char_hai_lua_ghost",
    name: "Vong Hồn Cô Hai Lụa (Áo Bà Ba Trắng)",
    description: "Oan hồn người mẹ nghèo miền Tây đi tìm con trong đêm mùa nước nổi, mặc áo bà ba trắng ướt sũng bùn non, tóc xõa dài rũ rượi bên mé kênh.",
    base: "female_adult",
    costume: "outfit_traditional_ba_ba",
    face: "face_weeping_ghost",
    defaultHeldItem: "none",
    scale: 1.0,
  },
  {
    id: "char_minh_mourning",
    name: "Minh (Áo Tang Trắng & Đèn Dầu Hột Vịt)",
    description: "Chàng trai trẻ thức dậy trong gian nhà tang vắng vẻ, chít khăn tang trắng trên đầu, tay run rẩy cầm đèn dầu hột vịt soi tỏ bóng đêm.",
    base: "male_adult",
    costume: "outfit_funeral_white",
    face: "face_scared",
    defaultHeldItem: "item_oil_lamp",
    defaultHeldHand: "right",
    defaultHeadItem: "head_funeral_band",
    scale: 1.0,
  },
  {
    id: "char_minh",
    name: "Minh (Tèo)",
    description: "Nhân vật chính ('tôi'), 19 tuổi, sinh viên thành phố về quê ngoại nghỉ hè. Ban đầu duy lý, sau trải qua nỗi kinh hoàng tột độ khi bị oan hồn gọi tên lúc nửa đêm.",
    base: "male_adult",
    costume: "outfit_modern_casual",
    face: "face_scared",
    defaultHeldItem: "item_oil_lamp",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "none",
    scale: 1.0,
  },
  {
    id: "char_ba_ngoai",
    name: "Bà Ngoại (Người thật)",
    description: "Bà ngoại gần 80 tuổi, tóc bạc phơ, lưng còng, đôi mắt tinh anh, hay nhai trầu. Luôn gọi Minh bằng tên ở nhà là 'thằng Tèo'. Đêm thứ chín bà đi sang đầu xóm cách 200m trông người bệnh nặng.",
    base: "elder_hunched",
    costume: "outfit_traditional_ba_ba",
    face: "face_old_wrinkled",
    defaultHeldItem: "item_betel_quid",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "none",
    scale: 0.9,
  },
  {
    id: "char_thuc_the_gia_ba",
    name: "Thực Thể Ma Giả Dạng Bà Ngoại",
    description: "Thực thể oan hồn mạo danh bà ngoại đứng ngoài cửa gỗ đêm thứ chín, nhại y hệt giọng bà gọi tên 'Minh ơi' nhưng giọng dần méo mó thành hai giọng nói cùng lúc, kéo theo nước bùn non tanh nồng.",
    base: "elder_hunched",
    costume: "outfit_traditional_ba_ba",
    face: "face_creepy_smile",
    defaultHeldItem: "none",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "leg_muddy_splatter",
    scale: 0.92,
  },
  {
    id: "char_hai_lua",
    name: "Oan Hồn Cô Hai Lụa",
    description: "Người đàn bà góa chồng nghèo khổ chết đuối dưới kênh 40 năm trước khi nhảy xuống cứu con trai. Hóa thành oan hồn mặc áo bà ba trắng, tóc xõa dài, giả giọng người thân gọi trẻ nhỏ lạ mặt ra mé kênh.",
    base: "female_adult",
    costume: "outfit_traditional_ba_ba",
    face: "face_weeping_ghost",
    defaultHeldItem: "none",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "leg_muddy_splatter",
    scale: 1.0,
  },
  {
    id: "char_thang_ti",
    name: "Thằng Tí (Con trai Hai Lụa - Hồi tưởng)",
    description: "Con trai 5 tuổi của chị Hai Lụa trong hồi ức 40 năm trước, trượt chân rớt từ cầu khỉ xuống dòng nước xiết mùa nước nổi và mắc xác ở bụi lục bình.",
    base: "creepy_child",
    costume: "outfit_child_pajamas",
    face: "face_pale_corpse",
    defaultHeldItem: "none",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "none",
    scale: 0.65,
  },
  {
    id: "char_be_sau",
    name: "Bé Sáu (Đứa trẻ trong xóm - Hồi tưởng)",
    description: "Đứa nhỏ trong xóm năm xưa nghe tiếng oan hồn giả giọng má gọi liền dạ và mở cửa chạy ra, để lại đôi dép đầu cầu khỉ và chết đuối dưới kênh.",
    base: "creepy_child",
    costume: "outfit_child_pajamas",
    face: "face_pale_corpse",
    defaultHeldItem: "none",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "none",
    scale: 0.65,
  },
  {
    id: "char_nguoi_benh_nang",
    name: "Người Bệnh Nặng Ở Đầu Xóm",
    description: "Người bà con ở đầu xóm cách nhà bà ngoại 200m nằm liệt giường trong đêm thứ chín, là lý do bà ngoại phải sang trông nom cả đêm.",
    base: "elder_hunched",
    costume: "outfit_tattered_tunic",
    face: "face_haggard_gaunt",
    defaultHeldItem: "none",
    defaultHeldHand: "right",
    defaultShoulderItem: "none",
    defaultHeadItem: "none",
    defaultLegItem: "none",
    scale: 0.9,
  },
];

/**
 * Load named characters from localStorage.
 * Brand new projects start with 0 characters (empty []) so they are not polluted with unrelated presets.
 */
export function loadStoredNamedCharacters(): NamedCharacterPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CHARACTERS);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Explicitly loads the official demo characters library (12 diễn viên demo) ONLY when requested
 */
export function loadDemoNamedCharacters(): NamedCharacterPreset[] {
  saveStoredNamedCharacters(DEFAULT_NAMED_CHARACTERS);
  return DEFAULT_NAMED_CHARACTERS;
}

/**
 * Save named characters list to localStorage
 */
export function saveStoredNamedCharacters(chars: NamedCharacterPreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_CHARACTERS, JSON.stringify(chars));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("limbo-records-updated", { detail: { reason: `Cập nhật ${chars.length} record nhân vật` } }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Sets project-scoped isolated characters (clears out pollution from other projects)
 */
export function setProjectNamedCharacters(chars: NamedCharacterPreset[]): void {
  setProjectIsolated(true);
  saveStoredNamedCharacters(chars);
}

/**
 * Add or update a named character in the shared cast library
 */
export function addOrUpdateNamedCharacter(char: NamedCharacterPreset): NamedCharacterPreset[] {
  const current = loadStoredNamedCharacters();
  const existingIdx = current.findIndex((c) => c.id === char.id);
  let next: NamedCharacterPreset[];
  if (existingIdx >= 0) {
    next = [...current];
    next[existingIdx] = char;
  } else {
    next = [char, ...current];
  }
  saveStoredNamedCharacters(next);
  return next;
}

/**
 * Delete a character preset from the library
 */
export function deleteNamedCharacter(id: string): NamedCharacterPreset[] {
  const current = loadStoredNamedCharacters();
  const next = current.filter((c) => c.id !== id);
  saveStoredNamedCharacters(next);
  return next;
}

/**
 * Reset stored named characters back to empty state (used when starting a clean new film)
 */
export function resetStoredNamedCharacters(): NamedCharacterPreset[] {
  try {
    localStorage.removeItem(STORAGE_KEY_CHARACTERS);
    setProjectIsolated(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("limbo-records-updated", { detail: { reason: "Khởi tạo dự án mới (reset nhân vật)" } }));
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

/**
 * Extract an ActorConfig from a scene into a reusable NamedCharacterPreset
 */
export function extractCharacterFromActor(actor: ActorConfig, customName?: string): NamedCharacterPreset {
  const base = actor.base || "male_adult";
  const costume = actor.costume || getDefaultCostumeForBase(base);
  const face = actor.face || "face_calm";
  const defaultHeldItem = actor.heldItem || "none";
  const defaultHeldHand = actor.heldHand || "right";
  const defaultShoulderItem = actor.shoulderItem || "none";
  const defaultHeadItem = actor.headItem || "none";
  const defaultLegItem = actor.legItem || "none";
  const scale = actor.scale || 1.0;

  const id = `char_custom_${Date.now().toString().slice(-6)}`;
  const name = customName?.trim() || `Diễn Viên (${actor.id || "Mới"})`;

  return {
    id,
    name,
    description: `Diễn viên trích xuất từ kịch bản: ${base} mang trang phục ${costume}.`,
    base,
    costume,
    face,
    defaultHeldItem,
    defaultHeldHand,
    defaultShoulderItem,
    defaultHeadItem,
    defaultLegItem,
    ...(actor.accentColor && actor.accentColor !== "none"
      ? { defaultAccentColor: actor.accentColor, defaultAccentPart: actor.accentPart ?? "auto" }
      : {}),
    scale,
  };
}

/**
 * Apply a NamedCharacterPreset to an existing ActorConfig, preserving position & motion
 */
export function applyCharacterToActor(actor: ActorConfig, char: NamedCharacterPreset): ActorConfig {
  return {
    ...actor,
    base: char.base,
    costume: char.costume,
    face: char.face || actor.face,
    scale: char.scale !== undefined ? char.scale : actor.scale,
    heldItem: char.defaultHeldItem && char.defaultHeldItem !== "none" ? char.defaultHeldItem : actor.heldItem,
    heldHand: char.defaultHeldHand || actor.heldHand || "right",
    shoulderItem: char.defaultShoulderItem && char.defaultShoulderItem !== "none" ? char.defaultShoulderItem : actor.shoulderItem,
    headItem: char.defaultHeadItem && char.defaultHeadItem !== "none" ? char.defaultHeadItem : actor.headItem,
    legItem: char.defaultLegItem && char.defaultLegItem !== "none" ? char.defaultLegItem : actor.legItem,
    // Màu là danh tính của nhân vật: đổi người thì bỏ luôn màu của người cũ
    accentColor: char.defaultAccentColor && char.defaultAccentColor !== "none" ? char.defaultAccentColor : undefined,
    accentPart: char.defaultAccentPart,
  };
}
