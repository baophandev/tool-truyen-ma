import type { DetailId, HeldItemId, ItemDetailId } from "./types";

/**
 * ĐỒ CẦM TAY KHI NẰM TRÊN BÀN, TRÊN SÀN
 * [góc xoay, độ dẹt, trái, trên, phải, dưới]: số đo px lấy từ hình vẽ thật, sau khi xoay và ép dẹt.
 * Giấy, sổ thì nằm dẹt. Kiếm, rìu, ô thì nằm ngang. Đèn, chén, hũ thì đứng.
 */
export const ITEM_REST: Record<ItemDetailId, [number, number, number, number, number, number]> = {
  item_storm_lantern: [0, 1, -14, 1, 9, 43],
  item_paper_lantern: [0, 1, -10, -16, 52, 37],
  item_soul_candle: [0, 1, -18, -48, 15, 10],
  item_peach_wood_sword: [-50, 1, -104, -14, 30, 12],
  item_yellow_talisman: [80, 0.45, -5, -5, 53, 6],
  item_rusty_sickle: [0, 1, -7, -29, 45, 12],
  item_axe: [76, 1, -37, -6, 74, 35],
  item_golden_axe: [76, 1, -37, -6, 72, 33],
  item_silver_axe: [76, 1, -37, -6, 74, 35],
  item_ritual_bell: [0, 1, -18, -17, 17, 34],
  item_tattered_doll: [90, 1, -41, -15, 0, 16],
  item_tattered_umbrella: [103, 0.8, -18, -51, 87, 42],
  item_flashlight: [0, 1, -8, -8, 30, 7],
  item_scalpel: [0, 1, -24, -3, 29, 4],
  item_smartphone: [75, 0.6, -12, -4, 12, 6],
  item_severed_head: [0, 1, -14, -4, 13, 45],
  item_mysterious_note: [0, 0.4, -15, 0, 14, 16],
  item_offering_toys: [0, 1, -27, -27, 27, 9],
  item_areca_palm_fan: [60, 0.5, -10, -31, 51, 5],
  item_fresh_ginger: [0, 1, -7, -17, 15, 4],
  item_oil_lamp: [0, 1, -10, -36, 10, -3],
  item_incense_sticks: [88, 1, -7, -10, 55, 6],
  item_book: [0, 0.7, -25, -14, 24, 8],
  item_betel_quid: [0, 1, -8, -18, 7, 4],
  item_water_spinach_bundle: [75, 1, -21, -15, 39, 15],
  item_water_lily_flowers: [75, 1, -22, -18, 47, 14],
  item_brown_envelope: [14, 0.45, -13, -4, 14, 3],
  item_ledger_book: [-10, 0.5, -11, -8, 12, 6],
  item_wooden_abacus: [10, 0.5, -16, -6, 15, 5],
  item_fountain_pen_purple: [-57, 1, -22, -3, 9, 2],
  item_green_medicated_oil: [0, 1, -7, -13, 6, 8],
  item_black_bean_sweet_soup: [0, 1, -12, -8, 11, 8],
  item_lottery_tickets: [0, 0.45, -13, -8, 11, 4],
  item_tin_cookie_box: [0, 1, -14, -12, 13, 7],
  item_framed_old_photo: [0, 1, -13, -17, 12, 14],
  item_hand_towel: [0, 1, -13, -11, 12, 11],
  item_folded_cash_bundle: [14, 0.6, -14, -7, 13, 4],
  item_folder_documents: [-14, 0.4, -7, -14, 17, 0],
  item_wrench: [27, 1, -59, -10, 6, 10],
  item_cutting_torch: [0, 1, -30, -10, 70, 16],
  item_thermos_flask: [0, 1, -12, -30, 20, 26],
  item_bunch_of_keys: [0, 0.5, -8, -4, 8, 9],
  item_krama_bundle: [0, 1, -7, -35, 21, 9],
  item_electric_meter: [0, 1, -16, -23, 15, 16],
  item_delivery_parcel: [0, 1, -16, -15, 15, 12],
  item_landline_phone: [-58, 1, -24, -5, 43, 19],
  item_electric_meter_notebook: [-10, 0.4, 1, -13, 24, -1],
  item_hand_drawn_map: [18, 0.4, -15, -7, 16, 5],
  item_pencil_note_sheet: [0, 0.4, -14, -7, 13, 4],
  item_folded_paper_fan: [0, 0.6, -24, -17, 9, 4],
  item_insulated_pliers: [-55, 1, -17, -6, 19, 7],
  item_beer_glass: [0, 1, -6, -13, 5, 4],
  item_ceramic_ash_urn_held: [0, 1, -14, -33, 13, 8],
  item_handwritten_page: [0, 0.4, -14, -7, 13, 4],
  item_straw_broom: [-76, 1, -34, -8, 70, 10],
  item_silver_spoon: [0, 1, -12, -6, 36, 6],
  item_iron_fireplace_poker: [0, 1, -20, -10, 95, 8],
  item_spare_key: [0, 0.5, -8, -6, 22, 6],
  item_suitcase: [0, 1, -36, -6, 39, 57],
  item_teacup: [0, 1, -5, -17, 23, 7],
};

export const isItem = (id: string): id is ItemDetailId => id in ITEM_REST;

/** Khung bao khi nằm yên, gốc ở giữa đáy: [trái, trên, phải, dưới] */
export function restBox(id: ItemDetailId): [number, number, number, number] {
  const [, , x0, y0, x1, y1] = ITEM_REST[id];
  return [-(x1 - x0) / 2, y0 - y1, (x1 - x0) / 2, 0];
}

/** Đạo cụ nhấc lên được: cầm một tay, hay phải bê hai tay */
const CARRY: Partial<Record<DetailId, "one" | "two">> = {
  detail_oil_lamp: "one", detail_matchbox: "one", detail_vintage_framed_photo: "one", detail_blood_lantern: "one", detail_wooden_abacus: "one", detail_child_sandals: "one",
  detail_wall_calendar_2017: "one", detail_open_krama_cloth: "one", detail_landline_phone_base: "two", detail_vintage_radio: "two", detail_cctv_monitor: "two", detail_cookie_tin_box: "two",
  detail_ceramic_ash_urn: "two", detail_krama_bundle_altar: "two", detail_incense_bowl: "two", detail_offering_tray_toys: "two", detail_porridge_bowl: "two", detail_sweet_soup_pot: "two",
  detail_vegetable_basket: "two", detail_small_stone_plaque: "two", detail_coal_stove_alley: "two", detail_broken_mirror: "two",
  detail_steaming_teacup_tray: "two", detail_sleeping_pill_bottle: "one", detail_ceramic_tea_warmer: "one", detail_biscuit_tray: "two", detail_tape_recorder: "two",
  detail_straw_sandals: "one", detail_meal_tray: "two", detail_rice_jar: "two", detail_low_chair: "two",
};
export const carryOf = (id: DetailId): "one" | "two" | undefined => (isItem(id) ? "one" : CARRY[id]);

/** Cùng một món, một bản để bàn và một bản cầm tay */
const TWINS: Partial<Record<DetailId, HeldItemId>> = {
  detail_oil_lamp: "item_oil_lamp", detail_blood_lantern: "item_paper_lantern", detail_vintage_framed_photo: "item_framed_old_photo", detail_wooden_abacus: "item_wooden_abacus",
  detail_cookie_tin_box: "item_tin_cookie_box", detail_ceramic_ash_urn: "item_ceramic_ash_urn_held", detail_krama_bundle_altar: "item_krama_bundle",
  detail_offering_tray_toys: "item_offering_toys", detail_sweet_soup_pot: "item_black_bean_sweet_soup", detail_landline_phone_base: "item_landline_phone",
};
export const sameThing = (detail: DetailId, item: HeldItemId) => detail === item || TWINS[detail] === item;
