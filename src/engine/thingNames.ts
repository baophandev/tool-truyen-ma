import { sameThing } from "./itemRest";
import type { DetailId, HeldItemId, ItemDetailId, StructureId } from "./types";

/** Tên gọi trong lời kể ứng với món nào trong công cụ. Cụm dài đứng trước */
export const THINGS: [string, ItemDetailId][] = [
  ["đèn dầu", "item_oil_lamp"], ["đèn bão", "item_storm_lantern"], ["đèn lồng", "item_paper_lantern"], ["đèn pin", "item_flashlight"], ["nến", "item_soul_candle"], ["bút", "item_fountain_pen_purple"],
  ["điện thoại", "item_smartphone"], ["ống nghe", "item_landline_phone"], ["mẩu giấy", "item_mysterious_note"], ["mảnh giấy", "item_mysterious_note"], ["tờ giấy", "item_pencil_note_sheet"], ["tờ giấy gấp tư", "item_handwritten_page"], ["lá thư", "item_mysterious_note"], ["bức thư", "item_mysterious_note"],
  ["phong bì", "item_brown_envelope"], ["bao thư", "item_brown_envelope"], ["cuốn sổ", "item_ledger_book"], ["quyển sổ", "item_ledger_book"], ["cuốn sách", "item_book"], ["quyển sách", "item_book"], ["hồ sơ", "item_folder_documents"], ["bản đồ", "item_hand_drawn_map"],
  ["tấm ảnh", "item_framed_old_photo"], ["bức ảnh", "item_framed_old_photo"], ["khung ảnh", "item_framed_old_photo"], ["tấm hình", "item_framed_old_photo"], ["chìa khóa", "item_bunch_of_keys"], ["chìa khoá", "item_bunch_of_keys"],
  ["ly bia", "item_beer_glass"], ["ly nước", "item_beer_glass"], ["cái ly", "item_beer_glass"], ["chiếc ly", "item_beer_glass"], ["cốc nước", "item_beer_glass"], ["chén chè", "item_black_bean_sweet_soup"], ["chai dầu", "item_green_medicated_oil"],
  ["hộp thiếc", "item_tin_cookie_box"], ["hộp bánh", "item_tin_cookie_box"], ["gói hàng", "item_delivery_parcel"], ["hũ tro", "item_ceramic_ash_urn_held"], ["hũ cốt", "item_ceramic_ash_urn_held"], ["cái hũ", "item_ceramic_ash_urn_held"], ["chiếc hũ", "item_ceramic_ash_urn_held"],
  ["cây chổi", "item_straw_broom"], ["cái chổi", "item_straw_broom"], ["bàn tính", "item_wooden_abacus"], ["cờ lê", "item_wrench"], ["mỏ hàn", "item_cutting_torch"], ["bình giữ nhiệt", "item_thermos_flask"], ["phích nước", "item_thermos_flask"], ["vali", "item_suitcase"], ["va li", "item_suitcase"], ["chén trà", "item_teacup"], ["cây kìm", "item_insulated_pliers"], ["con dao", "item_scalpel"], ["cây rìu", "item_axe"], ["chiếc rìu", "item_axe"], ["lưỡi liềm", "item_rusty_sickle"], ["cây dù", "item_tattered_umbrella"], ["chiếc ô", "item_tattered_umbrella"],
  ["con búp bê", "item_tattered_doll"], ["búp bê", "item_tattered_doll"], ["lá bùa", "item_yellow_talisman"], ["cây nhang", "item_incense_sticks"], ["nén nhang", "item_incense_sticks"], ["quạt mo", "item_areca_palm_fan"], ["cái quạt", "item_folded_paper_fan"],
  ["xấp tiền", "item_folded_cash_bundle"], ["cọc tiền", "item_folded_cash_bundle"], ["vé số", "item_lottery_tickets"], ["chiếc khăn", "item_hand_towel"], ["cái chuông", "item_ritual_bell"], ["chiếc chuông", "item_ritual_bell"], ["đèn", "item_oil_lamp"], ["sổ", "item_ledger_book"],
];
/** Đạo cụ của cảnh mà không có bản cầm tay */
export const ONLY_DETAIL: [string, DetailId][] = [["đài", "detail_vintage_radio"], ["radio", "detail_vintage_radio"], ["bát cháo", "detail_porridge_bowl"], ["tô cháo", "detail_porridge_bowl"], ["nồi chè", "detail_sweet_soup_pot"], ["rổ rau", "detail_vegetable_basket"], ["bát hương", "detail_incense_bowl"], ["đôi dép", "detail_child_sandals"], ["hộp quẹt", "detail_matchbox"], ["hộp diêm", "detail_matchbox"], ["hộp", "detail_cookie_tin_box"], ["hũ", "detail_ceramic_ash_urn"]];


/** Đồ đạc của cảnh được gọi bằng những tên nào. Dùng để biết lời kể đang nói tới món đang có trong cảnh */
const CALLED: Partial<Record<DetailId | StructureId, string[]>> = {
  detail_steaming_teacup_tray: ["tách trà", "chén trà", "ly trà", "cốc trà", "khay trà", "ấm trà", "tách trà gốm"],
  detail_sleeping_pill_bottle: ["lọ thuốc", "thuốc an thần", "thuốc ngủ", "chai thuốc", "vỉ thuốc", "viên thuốc"],
  detail_ceramic_tea_warmer: ["đế hâm", "đế sứ", "đế giữ ấm", "bếp hâm"],
  detail_biscuit_tray: ["khay bánh", "đĩa bánh", "bánh quy"], detail_tape_recorder: ["máy ghi âm", "máy cát xét", "cuộn băng", "chiếc máy"],
  structure_border_line: ["vạch sơn"], structure_open_window: ["cửa sổ"], structure_border_station: ["nhà ga"],
  detail_pendulum_clock: ["đồng hồ quả lắc", "quả lắc", "đồng hồ tủ", "đồng hồ cây", "chiếc đồng hồ", "cái đồng hồ"],
  detail_cctv_monitor: ["màn hình", "đường hình", "khung hình camera"], detail_surveillance_camera: ["chiếc camera", "ống kính camera"],
  detail_vintage_framed_photo: ["khung ảnh", "tấm ảnh", "bức ảnh", "di ảnh", "tấm hình"], detail_two_bw_altar_photos: ["di ảnh", "hai tấm ảnh", "tấm ảnh thờ"],
  detail_landline_phone_base: ["điện thoại bàn", "ống nghe", "chiếc điện thoại"], detail_broken_mirror: ["tấm gương", "chiếc gương", "mặt gương", "gương vỡ"],
  detail_ceramic_ash_urn: ["hũ tro", "hũ cốt", "hũ sứ", "cái hũ", "chiếc hũ"], detail_incense_bowl: ["bát hương", "bát nhang", "lư hương"], detail_wall_calendar_2017: ["tờ lịch", "cuốn lịch", "tấm lịch"],
  detail_bare_footprints: ["dấu chân", "dấu chân trần"], detail_neu_pole: ["cây nêu"], detail_bamboo_fence: ["hàng rào"], detail_door_steps: ["bậc thềm", "chân thềm"], detail_smoke_crawling: ["khói nhang", "sợi khói"], detail_neu_pole_shadow: ["bóng cây nêu"], detail_lime_arrow: ["vôi bột", "mép vôi"], detail_straw_sandals: ["đôi dép cỏ", "đôi dép", "chiếc dép"], detail_meal_tray: ["mâm cơm"], detail_rice_jar: ["chum gạo", "cái chum"], detail_low_chair: ["cái ghế thấp", "ghế thấp"],
  detail_child_sandals: ["đôi dép", "chiếc dép", "đôi dép nhựa"], detail_matchbox: ["hộp diêm", "bao diêm"], detail_cookie_tin_box: ["hộp bánh", "hộp thiếc"], detail_oil_lamp: ["đèn dầu"], detail_blood_lantern: ["đèn lồng"],
  detail_wet_footprints: ["dấu chân", "vệt chân", "vết chân"], detail_skull_pile: ["đống sọ", "hộp sọ", "đầu lâu"], detail_hanging_talisman: ["lá bùa", "tấm bùa"], detail_iv_drip_stand: ["bình truyền", "cây truyền dịch"],
  detail_columbarium_nameplate: ["tấm bia", "bảng tên"], detail_small_stone_plaque: ["tấm bia", "bia đá"], detail_wooden_abacus: ["bàn tính"], detail_krama_bundle_altar: ["bọc khăn", "gói khăn"], detail_open_krama_cloth: ["khăn rằn", "tấm khăn"],
  structure_shipping_container: ["khối thép", "thùng sắt", "thùng thép", "container", "công ten nơ", "cái thùng"], structure_wooden_coffin: ["quan tài", "cỗ quan", "chiếc hòm"], creepy_well: ["cái giếng", "giếng cũ", "miệng giếng"],
  structure_ancestor_altar: ["bàn thờ"], structure_wooden_altar: ["bàn thờ"], structure_wooden_wardrobe: ["tủ quần áo", "cái tủ", "chiếc tủ"], structure_metal_filing_cabinet: ["tủ hồ sơ"], structure_locked_storage_locker: ["tủ khoá", "tủ khóa", "ngăn tủ"],
  creepy_elevator_doors: ["thang máy"], structure_wall_electric_meter: ["công tơ", "đồng hồ điện"], structure_car_exterior: ["chiếc xe", "chiếc ô tô"], structure_motorbike: ["xe máy", "chiếc xe"], creepy_bathtub: ["bồn tắm"], abandoned_shrine: ["ngôi miếu", "miếu hoang"],
};

/** Những tên gọi trong lời kể chỉ đúng món này */
export const namesOf = (id: DetailId | StructureId): string[] => [
  ...(CALLED[id] ?? []),
  ...THINGS.filter(([w, item]) => w.includes(" ") && (item === id || sameThing(id as DetailId, item as HeldItemId))).map(([w]) => w),
  ...ONLY_DETAIL.filter(([w, d]) => w.includes(" ") && d === id).map(([w]) => w),
];
