/**
 * 2D PROCEDURAL GRAPHICS & LAYOUT ENGINE ARCHITECTURE TYPES
 * Style: Silhouette Minimalist Horror (Limbo / Badland / U Linh Kỳ Truyện)
 */

export type SpaceDividerStyle =
  | "wooden_pillar"
  | "bamboo_partition"
  | "brick_wall"
  | "black_silhouette";

export interface SpaceDividerConfig {
  enabled?: boolean;
  slot?: GroundSlotId; // Slot đặt vách ngăn chia 2 không gian ("far_left" | "mid_left" | "center" | "mid_right" | "far_right"), mặc định "mid_left"
  offsetX?: number;    // Tinh chỉnh pixel X nếu muốn xê dịch vách ngăn
  style?: SpaceDividerStyle; // Kiểu dáng vách/cột ("wooden_pillar", "bamboo_partition", "brick_wall", "black_silhouette")
  width?: number;      // Bề rộng vách/cột (px, mặc định 64px)
  label_left?: string;  // Nhãn không gian bên trái (vd: "Ngoài Hiên / Bờ Kênh")
  label_right?: string; // Nhãn không gian bên phải (vd: "Trong Buồng / Gian Nhà")
}

export type ThemeId =
  | "rural_graveyard"
  | "abandoned_village"
  | "cursed_swamp"
  | "modern_indoor"
  | "vehicle_interior"
  | "urban_night_market"
  | "thatched_house_interior"
  | "theme_old_saigon_canal_alley"
  | "theme_abandoned_saigon_house_interior"
  | "theme_vietnamese_temple_interior";

/** Nơi chốn cụ thể: chọn tường, cửa sổ, đồ treo, sàn và vật sát máy. Chi tiết ở places.ts */
export type PlaceId =
  | "office" | "guard_hut" | "living_room" | "bedroom" | "kitchen" | "classroom" | "hospital"
  | "warehouse" | "container" | "shop" | "corridor" | "thatched_house" | "temple" | "vehicle" | "car"
  | "alley" | "city" | "port" | "highway" | "village" | "field" | "forest" | "graveyard" | "riverside" | "hillside";

/** Góc nhìn trong ô tô: từ đầu xe nhìn vào, từ ghế sau nhìn ra đường, qua gương chiếu hậu, nhìn ngang khoang xe */
export type CarViewId = "front" | "road" | "mirror" | "side";
export type CarSeatId = "driver" | "front" | "back" | "back_left" | "back_middle" | "back_right" | "outside" | "road";
export type CarSceneryId = "country" | "forest" | "city" | "mountain";
export type CarEventId = "tailing" | "oncoming" | "police" | "handprints" | "fogged" | "cabin_light" | "brake" | "stall" | "start";
export interface CarEvent {
  do: CarEventId;
  atSec: number;
  lastsSec?: number;
}
/** Cảnh trong ô tô ("place": "car"). Bỏ trống mục nào thì car.ts tự suy từ lời kể */
export interface CarConfig {
  view?: CarViewId;
  kind?: "private" | "taxi";
  moving?: boolean;
  scenery?: CarSceneryId;
  /** Ghế lái không có ai mà xe vẫn chạy */
  driverless?: boolean;
  events?: CarEvent[];
}

/** Tông màu chung của cả phim. Đèn, lửa vẫn ấm nên lúc có đèn sẽ nổi hẳn lên */
export type FilmToneId = "teal" | "indigo" | "moss" | "amber" | "rose" | "ash";

/** Luồng sáng chính trong phòng */
export type KeyLightId = "window" | "blinds" | "top" | "doorway" | "headlights" | "none";
export type KeySideId = "left" | "right";

export type SkyPresetId =
  | "blood_moon"
  | "foggy_night"
  | "stormy_dark"
  | "eclipse_abyss"
  | "flickering_fluorescent"
  | "dim_indoor_night"
  | "clear_day"
  | "golden_sunset"
  | "morning_dawn";

export type StructureId =
  | "creepy_banyan_tree"
  | "ancient_tomb"
  | "dilapidated_hut"
  | "abandoned_shrine"
  | "broken_wooden_bridge"
  | "scarecrow_of_the_damned"
  | "creepy_well"
  | "haunted_gallows_tree"
  | "hospital_operating_bed"
  | "hotel_reception_desk"
  | "supermarket_shelf_aisle"
  | "creepy_elevator_doors"
  | "dining_table_chairs"
  | "bus_interior"
  | "creepy_bathtub"
  | "market_stall_tent"
  | "abandoned_subway_station"
  | "rusty_train_tracks_tunnel"
  | "structure_old_apartment_gate"
  | "structure_wooden_sampan"
  | "structure_monkey_bridge"
  | "structure_wooden_coffin"
  | "structure_bamboo_bed_net"
  | "structure_wooden_latch_door"
  | "structure_rural_passenger_bus"
  | "structure_coconut_banana_grove"
  | "structure_wooden_chair"
  | "structure_wooden_bed"
  | "structure_small_wooden_table"
  | "structure_wooden_window"
  | "structure_ancestor_altar"
  | "structure_hammock"
  | "structure_wooden_stairs"
  | "structure_overgrown_ruins"
  | "structure_thatched_tile_house"
  | "structure_grocery_counter"
  | "structure_rolling_shutter_door"
  | "structure_columbarium_wall"
  | "structure_wooden_altar"
  | "structure_wooden_wardrobe"
  | "structure_hospital_ward_bed"
  | "structure_grocery_shelves"
  | "structure_alley_shophouse_facade"
  | "structure_motorbike"
  | "structure_car_exterior"
  | "structure_rusted_iron_gate"
  | "structure_wall_electric_meter"
  | "structure_wooden_stool_hanging_bulb"
  | "structure_white_sheet_furniture"
  | "structure_mechanic_repair_stall"
  | "structure_two_story_abandoned_alley_house"
  | "structure_office_desk_files"
  | "structure_metal_filing_cabinet"
  | "structure_locked_storage_locker"
  | "structure_clean_columbarium_wall"
  | "structure_utility_pole_transformer"
  | "structure_frosted_glass_door"
  | "structure_shipping_container"
  | "structure_hill_villa"
  | "structure_villa"
  | "structure_big_block"
  | "structure_pagoda"
  | "structure_border_station"
  | "structure_border_line"
  | "structure_open_window";

export type DetailId =
  | "detail_black_crow"
  | "detail_will_o_wisp"
  | "detail_blood_lantern"
  | "detail_incense_bowl"
  | "detail_skull_pile"
  | "detail_hanging_talisman"
  | "detail_iv_drip_stand"
  | "detail_shopping_cart"
  | "detail_surveillance_camera"
  | "detail_flickering_ceiling_lamp"
  | "detail_broken_mirror"
  | "detail_muddy_water_puddle"
  | "detail_oil_lamp"
  | "detail_vintage_radio"
  | "detail_water_hyacinth"
  | "detail_child_sandals"
  | "detail_offering_tray_toys"
  | "detail_matchbox"
  | "detail_water_droplets"
  | "detail_porridge_bowl"
  | "detail_npc_silhouette_standing"
  | "detail_npc_silhouette_walking"
  | "detail_npc_crowd_group"
  | "detail_npc_crowd_walking"
  | "detail_fish_splash"
  | "detail_falling_coconut"
  | "detail_rooster_crowing"
  | "detail_wet_footprints"
  | "detail_water_spinach_garden"
  | "detail_wooden_abacus"
  | "detail_cctv_monitor"
  | "detail_cookie_tin_box"
  | "detail_vintage_framed_photo"
  | "detail_ceiling_fan"
  | "detail_sweet_soup_pot"
  | "detail_motorbike_parked"
  | "detail_small_stone_plaque"
  | "detail_peeking_shadow_door"
  | "detail_curtain_silhouette"
  | "detail_distant_mist_figure"
  | "detail_shadow_hand_reach"
  | "detail_eerie_glowing_eyes"
  | "detail_cut_electric_wire"
  | "detail_krama_bundle_altar"
  | "detail_ceramic_ash_urn"
  | "detail_faceless_hair_ghost"
  | "detail_ghost_aura_cold_mist"
  | "detail_ghost_aura_blood_curse"
  | "detail_ghost_aura_void_vortex"
  | "detail_coal_stove_alley"
  | "detail_vegetable_basket"
  | "detail_beer_table_glasses"
  | "detail_alley_street_lamp"
  | "detail_warm_lit_frosted_window"
  | "detail_glass_wiping_condensation"
  | "detail_wrinkled_ghost_hands_altar"
  | "detail_two_bw_altar_photos"
  | "detail_columbarium_nameplate"
  | "detail_open_krama_cloth"
  | "detail_tiny_3watt_bulb"
  | "detail_dust_motes_cobwebs"
  | "detail_wall_calendar_2017"
  | "detail_landline_phone_base"
  | "detail_ghost_hand_gentle_pat"
  | "detail_steaming_teacup_tray"
  | "detail_sleeping_pill_bottle"
  | "detail_ceramic_tea_warmer"
  | "detail_pendulum_clock"
  | "detail_biscuit_tray"
  | "detail_tape_recorder"
  | "detail_neu_pole"
  | "detail_neu_pole_down"
  | "detail_neu_pole_shadow"
  | "detail_lime_arrow"
  | "detail_straw_sandals"
  | "detail_meal_tray"
  | "detail_rice_jar"
  | "detail_low_chair"
  | "detail_bamboo_fence"
  | "detail_door_steps"
  | "detail_house_back_wall"
  | "detail_bare_footprints"
  | "detail_smoke_crawling"
  | ItemDetailId;

/** Món cầm tay cũng đặt được lên bàn, lên sàn như một đạo cụ */
export type ItemDetailId = Exclude<HeldItemId, "none">;

export type CharacterBaseId =
  | "male_adult"
  | "female_adult"
  | "elder_hunched"
  | "brute_hulking"
  | "skeletal_emaciated"
  | "ghost_wraith"
  | "creepy_child"
  | "jiangshi_corpse"
  | "demon_shadow"
  | "ghost_faceless_shroud";

export type CostumeId =
  | "outfit_tattered_tunic"     // Áo tơi / Áo nông phu sờn rách
  | "outfit_flowing_ao_dai"     // Áo dài cổ truyền tà rách ma mị
  | "outfit_shrouded_cloak"     // Áo choàng trùm đầu tăm tối (Reaper / Cultist Cloak)
  | "outfit_mandarin_court"     // Quan phục triều đình / Bổ tử phong kiến
  | "outfit_monk_cassock"       // Áo cà sa pháp sư / Đạo bào trừ tà
  | "outfit_shredded_burial"    // Vải liệm oan hồn / Áo niệm tử thi
  | "outfit_ancient_armor"      // Giáp tướng cổ vỡ nát / Chiến bào tử sĩ
  | "outfit_child_pajamas"      // Yếm hoa / Bộ đồ trẻ thơ vương vết ố
  | "outfit_doctor_coat"        // Áo blouse bác sĩ / Y tá bệnh viện hiện đại
  | "outfit_patient_gown"       // Áo bệnh nhân sọc xanh lấm lem
  | "outfit_modern_casual"      // Trang phục thường ngày hiện đại (Hoodie / Áo khoác)
  | "outfit_traditional_ba_ba"  // Áo bà ba trắng truyền thống Nam Bộ & quần lụa đen
  | "outfit_funeral_white"     // Trang phục tang lễ trắng xô gai & dải khăn tang trắng quấn đầu
  | "outfit_apron_casual"      // Áo bà ba / sơ mi đơn giản phối quần tối màu & tạp dề bán hàng có túi tiền lẻ
  | "outfit_street_vendor_ao_ba_ba" // Áo bà ba sẫm màu cô bán vé số dạo & túi vải ngang hông
  | "outfit_motorbike_jacket"  // Áo khoác gió cũ tài xế xe ôm kiêm cò đất
  | "outfit_loan_shark_polo"   // Áo thun có cổ phanh cúc lộ dây chuyền tay cho vay nóng
  | "outfit_neighborhood_leader_shirt" // Áo sơ mi ngắn tay cài bút cán bộ tổ dân phố
  | "outfit_neighbor_floral_blouse" // Áo kiểu hoa nhí phụ nữ xóm lao động & quần lụa đen
  | "outfit_electrician_uniform"     // Đồng phục nhân viên điện lực (áo bảo hộ tay dài, quần tây tối màu)
  | "outfit_office_blouse_trousers"  // Trang phục nữ nhân viên văn phòng / kế toán (sơ mi cổ bẻ & quần âu)
  | "outfit_mechanic_workwear"       // Đồ lao động thợ sửa xe dính nhớt xắn tay áo cao & quần kaki tối màu
  | "outfit_faded_dark_ba_ba"        // Áo bà ba nâu xám bạc màu (bà Hạnh)
  | "outfit_90s_worker_shirt"        // Áo sơ mi thập niên 90 & quần kaki (anh Quân)
  | "outfit_dusty_laborer_clothes"   // Trang phục công nhân bám bụi & dép lê
  | "outfit_delivery_shipper_jacket" // Áo khoác gió người giao hàng
  | "outfit_electrician_coverall"    // Đồ bảo hộ kỹ thuật điện lực liền thân
  | "outfit_electrician_vest_polo"   // Áo thun kèm áo gile kỹ thuật phản quang
  | "outfit_countryside_floral_ba_ba"// Áo bà ba hoa nhí xanh rêu (mẹ Khôi)
  | "outfit_faded_purple_ba_ba"      // Áo bà ba tím than sờn màu (bà cụ 1)
  | "outfit_plaid_elder_blouse";     // Áo vải kẻ ô nâu nhạt (bà cụ 2)

export type CharacterFaceId =
  | "face_calm"
  | "face_scared"
  | "face_screaming_gasp"       // Há hốc kinh hoàng / Mắt tròn trừng trợn đớp khí (Screaming Gasp Tongue)
  | "face_creepy_smile"
  | "face_bleeding_eyes"
  | "face_faceless"
  | "face_glowing_hollow"
  | "face_talisman_covered"
  | "face_old_wrinkled"
  | "face_rage_furious"
  | "face_pale_corpse"
  | "face_weeping_ghost"
  | "face_sewn_mouth"
  | "face_haggard_gaunt"
  | "face_headless"            // Không đầu / Cổ chém lìa vương máu (Headless Severed Neck)
  | "face_weathered_vendor"    // Khuôn mặt cô bán vé số rám nắng gầy gò
  | "face_sly_middle_aged"     // Khuôn mặt đàn ông trung niên ranh mãnh ria mép mỏng
  | "face_stern_scarred"       // Khuôn mặt bặm trợn có sẹo bên gò má
  | "face_kind_elder_man"      // Khuôn mặt cụ ông tổ trưởng hiền hậu tóc bạc
  | "face_serene_monk"         // Khuôn mặt thầy trụ trì từ bi đầu trọc
  | "face_gossip_neighbor"     // Khuôn mặt người hàng xóm thương cảm tóc búi thấp
  | "face_young_woman_braids"  // Khuôn mặt cô gái trẻ tóc bện đuôi sam (1983)
  | "face_kind_young_mother"   // Khuôn mặt người phụ nữ trẻ hiền hậu (1983)
  | "face_hair_draped_faceless" // Đầu trống không mặt mũi, tóc đen dài xõa rũ che kín
  | "face_office_woman_calm"    // Mặt nữ nhân viên văn phòng kín đáo
  | "face_kind_mechanic_man"    // Mặt chú thợ sửa xe trầm buồn
  | "face_haggard_elder_mother" // Mặt người mẹ già gầy khắc khổ chờ con
  | "face_stubborn_young_man"   // Mặt nam thanh niên bướng bỉnh năm 1998
  | "face_sunburned_stranger"   // Mặt người đàn ông da đen sạm lầm lì
  | "face_confused_young_courier" // Mặt thanh niên giao hàng ngơ ngác
  | "face_weathered_technician" // Mặt thợ kỹ thuật rắn rỏi hoài nghi
  | "face_nervous_junior_worker"// Mặt thợ phụ trẻ xanh xao bàng hoàng
  | "face_kind_middle_aged_mother" // Mặt mẹ quê hiền từ hơi mờ mắt
  | "face_toothless_grandma_calm"; // Mặt cụ bà móm mém hiền từ

export type FacialActionId =
  | "none"
  | "blink_natural"            // Chớp mắt tự nhiên (đều đặn nhịp nhàng)
  | "blink_nervous"            // Chớp mắt lia lịa hoảng loạn (nháy liên hồi)
  | "darting_eyes"             // Liếc mắt dáo dác qua lại (dò xét bóng tối)
  | "crying_tears"             // Rơi lệ khóc ròng (dòng lệ tuôn trào)
  | "bleeding_tears"           // Khóc ra máu (dòng máu tươi rỉ từ hốc mắt)
  | "creepy_laugh"             // Cười ma quái giật rung (khuôn miệng co giật)
  | "terrified_scream"         // Há to đớp khí trong kinh hãi (quivering jaw scream)
  | "talking_jaw";             // Cử động môi nói / thì thào theo lời thoại

export type CharacterPoseId =
  | "pose_standing"
  | "pose_sitting"
  | "pose_sitting_twisted_legs"
  | "pose_twisted_legs_floating"
  | "pose_shivering"
  | "pose_walking"
  | "pose_floating"
  | "pose_crawling"
  | "pose_reaching"
  | "pose_hanging"
  | "pose_held" // Đang bị tay người khác nhấc lên. Công cụ tự đặt, JSON không ghi
  | "pose_holding"
  | "pose_lying_down"
  | "pose_lying_hammock"
  | "pose_sitting_bed"
  | "pose_climbing_stairs"
  | "pose_balancing_bridge"
  | "pose_kneeling"
  | "pose_squatting"
  | "pose_lying_ground"
  | "pose_slumped_desk"
  | "pose_swimming"
  | "pose_drowning"
  | "pose_floating_corpse"
  | "pose_riding_motorbike"
  | "pose_driving_car"
  | "pose_running"            // Chạy hết sức (đuổi, trốn, chạy ùa tới)
  | "pose_hugging"            // Hai tay vòng ôm người đứng sát phía trước
  | "pose_piggyback_carry"    // Khom lưng, hai tay vòng ra sau cõng người khác
  | "pose_piggyback_ride";    // Được cõng: ôm vai, chân kẹp hông người cõng

export type HeldItemId =
  | "none"
  | "item_storm_lantern"
  | "item_paper_lantern"
  | "item_soul_candle"
  | "item_peach_wood_sword"
  | "item_yellow_talisman"
  | "item_rusty_sickle"
  | "item_axe"                // Rìu đốn củi lưỡi sắt cán gỗ
  | "item_golden_axe"         // Rìu vàng sáng rực
  | "item_silver_axe"         // Rìu bạc sáng lạnh
  | "item_ritual_bell"
  | "item_tattered_doll"
  | "item_tattered_umbrella"
  | "item_flashlight"
  | "item_scalpel"
  | "item_smartphone"
  | "item_severed_head"       // Thủ cấp đứt lìa túm tóc xách tay vương máu rỉ giọt
  | "item_mysterious_note"    // Mẩu giấy / lá thư bí ẩn vương máu mang thông điệp kinh hoàng
  | "item_offering_toys"      // Nải chuối & đồ chơi đất nung cúng cô hồn trên tàu lá chuối
  | "item_areca_palm_fan"     // Quạt mo cau miền quê phe phẩy đêm hè oi bức
  | "item_fresh_ginger"       // Lát gừng tươi giữ khí chống tà khí ban đêm
  | "item_oil_lamp"           // Đèn dầu hột vịt cầm tay soi bóng đêm
  | "item_incense_sticks"     // Ba nén nhang đang cháy cầm tay khấn vái
  | "item_book"               // Cuốn sách giấy bìa cũ mở đôi
  | "item_betel_quid"         // Miếng trầu têm cánh phượng
  | "item_water_spinach_bundle" // Bó rau muống tươi mới hái buộc dây chuối
  | "item_water_lily_flowers"   // Bó bông súng và bông điên điển mùa nước nổi
  | "item_brown_envelope"       // Phong bì nâu đựng tiền hụi viết mực tím
  | "item_ledger_book"          // Cuốn sổ hụi bìa đen
  | "item_wooden_abacus"        // Bàn tính gỗ cổ
  | "item_fountain_pen_purple"  // Cây bút mực tím
  | "item_green_medicated_oil"  // Chai dầu gió xanh
  | "item_black_bean_sweet_soup"// Chén chè đậu đen
  | "item_lottery_tickets"      // Xấp vé số kiến thiết
  | "item_tin_cookie_box"       // Hộp thiếc bánh quy cũ
  | "item_framed_old_photo"     // Tấm ảnh đen trắng ép nhựa năm 1983
  | "item_hand_towel"           // Khăn vải bông nhỏ gấp gọn cầm tay
  | "item_folded_cash_bundle"   // Xấp tiền giấy cũ gấp tư / cọc tiền buộc dây thun vàng
  | "item_folder_documents"     // Tập hồ sơ biên bản cắt điện có dấu đỏ
  | "item_wrench"               // Cờ lê sửa xe kim loại
  | "item_cutting_torch"        // Mỏ hàn cắt đang phụt lửa
  | "item_thermos_flask"        // Bình giữ nhiệt có nắp cốc
  | "item_bunch_of_keys"        // Chùm chìa khóa cũ
  | "item_krama_bundle"         // Gói tro cốt bọc khăn rằn buộc nút chết
  | "item_electric_meter"       // Công tơ điện cơ tháo rời
  | "item_delivery_parcel"      // Gói hàng giao chuyển phát
  | "item_landline_phone"       // Ống nghe điện thoại bàn cổ điển
  | "item_electric_meter_notebook" // Sổ ghi chỉ số điện dày bìa nhàu kèm bút bi
  | "item_hand_drawn_map"       // Hai tờ bản đồ hẻm vẽ tay
  | "item_pencil_note_sheet"    // Tờ giấy nháp tính nhẩm & bút chì gỗ
  | "item_folded_paper_fan"     // Quạt giấy xếp cầm tay
  | "item_insulated_pliers"     // Kìm điện cách điện cầm tay
  | "item_beer_glass"           // Ly bia đá vỉa hè cầm tay
  | "item_ceramic_ash_urn_held" // Hũ gốm nhỏ đựng tro cốt (cầm tay)
  | "item_handwritten_page"     // Tờ giấy viết tay có nếp gấp tư
  | "item_straw_broom"          // Cây chổi rơm quét sân
  | "item_silver_spoon"         // Chiếc thìa bạc ngả màu xám
  | "item_iron_fireplace_poker" // Thanh sắt lò sưởi phá khóa
  | "item_spare_key"            // Chìa khóa dự phòng nhỏ
  | "item_suitcase"             // Vali xách tay
  | "item_teacup";              // Chén trà cầm tay

export type ShoulderItemId =
  | "none"
  | "shoulder_carrying_pole"       // Đòn gánh tre hai thúng quang dầu trĩu nặng đung đưa nhịp nhàng
  | "shoulder_coffin_pole"         // Đòn khiêng áo quan / đòn khiêng tử thi vuông vức
  | "shoulder_hoe"                 // Chiếc cuốc cày rỉ sét vác ngang vai nông phu
  | "shoulder_sack"                // Bao tải gai cũ kỹ vác trĩu một bên vai
  | "shoulder_firewood_bundle"     // Bó củi khô khẳng khiu buộc lạt mây vác vai
  | "shoulder_towel"               // Khăn vải cũ vắt vai
  | "shoulder_crossbody_bag"       // Túi vải đeo chéo vai đựng sổ ghi điện, bút và đèn pin
  | "shoulder_old_duffel_bag";     // Túi vải bạt hành lý cũ đeo vai

export type HeadItemId =
  | "none"
  | "head_conical_hat"             // Nón lá cổ truyền chóp nhọn, quai vải mềm che nghiêng mặt ma mị
  | "head_funeral_band"            // Dải khăn tang trắng xô gai quấn trán rủ hai vạt dài
  | "head_straw_hat"               // Mũ cói rách vành che nắng gió ma mị
  | "head_talisman_mask"           // Lá bùa vàng trấn yểm dán rủ trước trán che kín mặt
  | "head_basket"                  // Thúng / Mẹt tre đội thăng bằng trên đỉnh đầu
  | "head_safety_helmet"           // Mũ bảo hộ ngành điện nhựa cứng có vành trước
  | "head_motorbike_helmet";       // Mũ bảo hiểm nửa đầu phổ thông

export type LegItemId =
  | "none"
  | "leg_iron_chains"              // Cùm xích sắt hoen rỉ ôm cổ chân, xích lê loẹt quẹt sát đất
  | "leg_wooden_shackles"          // Gông cùm gỗ kẹp mắt cá chân tử tù
  | "leg_bloody_bandage"           // Băng vải trắng vấy máu quấn quanh cổ chân
  | "leg_muddy_splatter"           // Vệt bùn sình lầy đen ngòm bám quanh cổ chân lội kênh rạch
  | "leg_wheelchair";              // Xe lăn y tế bánh lớn cho người bệnh sau tai biến

/** Màu nhận dạng: một mảng màu nhỏ, cố định suốt phim, để phân biệt các nhân vật khi tất cả đều là bóng đen */
export type AccentColorId = "none" | "red" | "yellow" | "blue" | "green" | "white" | "violet";

/** Nơi mang màu. "auto": mũ, rồi túi, rồi khăn cổ, tuỳ nhân vật đang có món nào */
export type AccentPartId = "auto" | "scarf" | "hat" | "bag" | "headband";

export type HeldHand = "right" | "left";

export type FacingDirection = "left" | "right";

export type GroundSlotId = "far_left" | "mid_left" | "center" | "mid_right" | "far_right";
export type AirSlotId = "air_left" | "air_center" | "air_right";
export type SlotId = GroundSlotId | AirSlotId;

export type LayerLevel = "layer0_sky" | "layer1_background" | "layer2_ground" | "layer3_foreground";

/**
 * Director Scene Script Interface
 * Strict JSON schema contracted with Gemini Director
 */
export interface EnvironmentItemConfig {
  asset_id: StructureId;
  slot: GroundSlotId;
  offsetX?: number; // Optional fine-tuning in px
  offsetY?: number; // Optional fine-tuning in px
  scale?: number;   // Optional scaling factor
  facing?: FacingDirection; // Optional horizontal facing direction ("left" | "right")
  isShaking?: boolean; // Tùy chọn rung lắc (ví dụ cánh cửa gỗ bị đập mạnh, chấn động kịch tính)
  zIndex?: number;  // Độ sâu lớp hiển thị (ai trên ai dưới - số càng lớn càng ở phía trên)
  /** Người dùng đã tự đặt món này: lúc vẽ giữ nguyên chỗ, không tự xếp lại */
  by_hand?: boolean;
  /** Chỉ cho "bus_interior". "none": ghế lái trống, xe chạy không người lái */
  driver?: "none";
}

export interface DetailItemConfig {
  id: string;
  asset_id: DetailId;
  slot: SlotId;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  zIndex?: number;  // Độ sâu lớp hiển thị (ai trên ai dưới - số càng lớn càng ở phía trên)
  /** Người dùng đã tự đặt món này: lúc vẽ giữ nguyên chỗ, không tự xếp lại */
  by_hand?: boolean;
}

export type EasingType = "linear" | "ease_in_out" | "ease_in" | "ease_out";

export interface ActorMotionConfig {
  targetSlot: SlotId;
  targetOffsetX?: number;
  targetOffsetY?: number;
  startTimeSec?: number;  // Default: 0
  endTimeSec?: number;    // Default: scene duration
  easing?: EasingType;    // Default: "ease_in_out"
  autoFaceTarget?: boolean; // Automatically turn toward destination when moving (default: true)
  movingPose?: CharacterPoseId; // Optional pose override while actively moving (e.g. pose_walking / pose_floating)
  gait?: ActorActionId;         // Kiểu bước riêng khi đi bộ: sneak, stagger, limp, back_away
  endPose?: CharacterPoseId;    // Tới nơi thì chuyển sang tư thế này. Bỏ trống thì trở lại tư thế nền
}

/** Động tác có mốc giờ. Danh sách và cách diễn nằm ở acting.ts */
export type ActorActionId =
  // Đi: cần toSlot
  | "walk" | "run" | "back_away" | "sneak" | "stagger" | "limp"
  // Đổi dáng nền
  | "stand_up" | "sit_down" | "crouch" | "kneel" | "fall"
  | "turn" | "idle"
  // Tay làm việc
  | "type" | "write" | "drag" | "search" | "read" | "raise" | "reach" | "reach_up" | "knock" | "point" | "push" | "pull"
  | "give" | "pick_up" | "put_down" | "light_lighter" | "drink" | "phone" | "pray" | "wave"
  // Cảm xúc
  | "lean_in" | "lean_back" | "think" | "hold_head" | "cover_face" | "clutch_chest" | "startle" | "scream" | "recoil" | "freeze" | "shiver"
  // Đầu và lời nói
  | "look_up" | "look_down" | "look_back" | "look_around" | "nod" | "shake_head" | "talk" | "talk_low" | "look_at" | "feel"
  | "laugh" | "sob" | "sigh" | "yawn" | "cough" | "listen" | "cover_mouth" | "wipe_tears" | "rub_eyes" | "bow"
  // Thân người
  | "shrug" | "cross_arms" | "hands_on_hips" | "hug_self" | "fix_clothes" | "check_watch" | "peek" | "stumble" | "jump" | "dodge"
  // Tay làm việc, chạm người
  | "touch" | "comfort" | "grab" | "slam" | "throw" | "punch" | "beckon" | "halt" | "open_door" | "unlock" | "eat" | "pour" | "smoke" | "take_photo" | "pace"
  // Tay người này nhấc người kia: cần `on` là id người bị nhấc
  | "lift_person" | "shake_person" | "put_person";

/** Cảm xúc của nhân vật: đổi mắt, miệng, vai, nhịp thở */
export type MoodId =
  | "neutral" | "sad" | "crying" | "afraid" | "shocked" | "screaming" | "angry" | "happy" | "suspicious" | "determined" | "tired" | "pain" | "cold";

export interface ActorAction {
  do: ActorActionId;
  atSec: number;            // Giây trong cảnh. JSON thô được ghi "onWords" (vài chữ của dialogue), công cụ tự đổi ra giây
  lastsSec?: number;        // Kéo dài bao lâu; bỏ trống thì theo mặc định của động tác, hoặc giữ tới động tác sau
  toSlot?: SlotId;          // walk, run, back_away
  toOffsetX?: number;
  movingPose?: CharacterPoseId; // Dáng trong lúc đi, thay cho dáng bước thường (bò, cõng người, run rẩy)
  toPose?: CharacterPoseId; // Đi tới nơi thì chuyển sang tư thế này
  facing?: FacingDirection; // Quay mặt sang phía này lúc bắt đầu động tác
  hold?: HeldItemId;        // Đổi món trên tay ("none" = buông ra)
  mood?: MoodId;            // Từ lúc này nhân vật mang cảm xúc này
  on?: string;              // id nhân vật, id đạo cụ hoặc mã công trình: tay chạm vào đó, mắt nhìn vào đó
  /** Đích của `on`, SceneRenderer tự điền lúc vẽ. Không ghi vào JSON */
  onPoint?: { x: number; y: number };
  onActor?: ActorConfig;
  /** Mặt chạm trên sân khấu (contacts.ts tự điền lúc vẽ): mặt bàn cao `y`, hoặc mặt trước một món từ y0 tới y1 */
  touch?: { kind: "surface" | "point" | "person"; x0: number; x1: number; y: number; y0?: number; y1?: number; grip?: "one" | "two"; low?: boolean };
  /** Nhấc món nào, đặt món đang cầm xuống đâu (contacts.ts tự điền lúc vẽ) */
  lift?: { id: string; asset: DetailId; scale: number; x: number; y: number };
  place?: { x: number; y: number };
  auto?: boolean;           // Công cụ tự thêm vì JSON thiếu
}

/** Trên tay có gì, từ lúc nào. `carry` là đạo cụ của cảnh đang được nhấc theo tay */
export interface HandState {
  at: number;
  item: HeldItemId;
  carry?: { id: string; grip: "one" | "two" };
}

/** Một lần nhấc người: holdPeople.ts tự tính lúc vẽ. Không ghi vào JSON */
export interface PersonHold {
  holder: ActorConfig;
  /** Tay bắt đầu vươn tới, tay nắm được, tay bắt đầu hạ, tay buông */
  start: number;
  grip: number;
  down?: number;
  release: number;
  /** Chỗ nắm lúc còn dưới đất, chỗ nắm lúc đặt xuống, chỗ chân đứng sau khi được thả */
  from: { x: number; y: number };
  to?: { x: number; y: number };
  land?: { x: number; y: number };
  floor: number;
  /** Tư thế trước khi bị nhấc */
  pose: CharacterPoseId;
  shakes: [number, number][];
  both: boolean;
  low: boolean;
}

export interface ActorConfig {
  /** holdPeople.ts tự điền lúc vẽ: đang bị ai nhấc, đang nhấc ai. Không ghi vào JSON */
  held?: PersonHold[];
  holding?: PersonHold[];
  /** carry.ts tự điền lúc vẽ, thay cho chuỗi `hold`. Không ghi vào JSON */
  hands?: HandState[];
  /** cabin.ts tự điền lúc vẽ cho người ngồi ghế trên xe: hông và chỗ để chân cao hơn sàn bao nhiêu px, vô lăng ở đâu so với gốc nhân vật. Không ghi vào JSON */
  seat?: { hip: number; floor: number; wheel?: { x: number; y: number } };
  /** contacts.ts tự điền lúc vẽ cho người gục trên bàn: mặt bàn cao hơn chân bao nhiêu px. Không ghi vào JSON */
  deskTop?: number;
  /** Chỗ ngồi trong ô tô, chỉ dùng khi "place" là "car" */
  car_seat?: CarSeatId;
  id: string;
  name?: string; // Optional character display name
  base: CharacterBaseId;
  costume?: CostumeId; // Modular Clothing / Outfit Asset
  face: CharacterFaceId;
  mood?: MoodId; // Cảm xúc lúc mở cảnh
  /** Những quãng nhân vật thật sự nói. Có ghi thì môi chỉ cử động trong các quãng này */
  speaks?: { atSec: number; lastsSec: number }[];
  facialAction?: FacialActionId; // Dynamic facial action (blinking, eye darting, weeping, laughing, etc.)
  pose: CharacterPoseId;
  facing: FacingDirection;
  view?: "side" | "back"; // Phong cách silhouette: "back" = quay lưng về máy quay (đứng, cầm đồ, bước đi)
  slot: SlotId;
  offsetX?: number; // Optional fine-tuning in px
  offsetY?: number; // Optional fine-tuning in px (-80 for beds, -60 for hammock, 0 for ground/chair)
  carried_by?: string; // id của người đang cõng mình: vị trí, hướng và quãng đường tự bám theo người đó
  interact_with?: StructureId | "none" | null; // Optional special interactive structure docked to (bed, chair, hammock)
  scale?: number;   // Optional scaling factor
  opacity?: number; // e.g. 0.0 - 1.0 for spectral ghost
  heldItem?: HeldItemId; // Modular handheld prop attached to Hand Socket
  heldHand?: HeldHand;   // "right" (front arm, default) or "left" (back arm)
  shoulderItem?: ShoulderItemId; // Modular prop anchored to Shoulder Socket (e.g. đòn gánh, cuốc, bao tải)
  headItem?: HeadItemId;         // Modular prop anchored to Head Socket (e.g. nón lá, khăn tang, bùa dán)
  legItem?: LegItemId;           // Modular prop anchored to Leg/Feet Socket (e.g. cùm xích sắt, gông cùm, băng bó máu)
  accentColor?: AccentColorId;   // Màu nhận dạng của nhân vật (chỉ phong cách silhouette)
  accentPart?: AccentPartId;     // Món đồ mang màu nhận dạng (mặc định "auto")
  motion?: ActorMotionConfig; // Optional A -> B keyframe movement
  actions?: ActorAction[];    // Diễn xuất theo mốc giờ. Bỏ trống thì công cụ tự cho vài cử động nhỏ
  idle?: "alive" | "still";   // "still": đứng im hoàn toàn khi không có động tác
  zIndex?: number;  // Độ sâu lớp hiển thị (ai trên ai dưới - số càng lớn càng ở phía trên)
}

export type SceneEventId =
  | "lights_off" | "lights_on" | "flicker" | "flash" | "screen" | "show" | "hide" | "shake" | "open" | "close" | "move";
export type ScreenState = "on" | "static" | "white" | "gray" | "alert" | "off";

/** Thứ thay đổi giữa cảnh mà không phải người. Cách vẽ nằm ở sceneEvents.ts */
export interface SceneEvent {
  do: SceneEventId;
  atSec: number;
  lastsSec?: number;
  target?: string;      // id đạo cụ, id đồ trên bàn, id nhân vật (show, hide) hoặc asset_id công trình. Bỏ trống = cả căn phòng
  state?: ScreenState;  // Chỉ cho "screen"
  toOffsetX?: number;   // Chỉ cho "move": dịch bao nhiêu px so với chỗ cũ
  toOffsetY?: number;
  auto?: boolean;       // Công cụ tự thêm vì JSON thiếu
}

/** Chữ trên hình. paper: tờ giấy chép dần các dòng trong `lines`. time: thẻ giờ. shout: câu ngắn đập vào mắt */
export type SceneNoteKind = "paper" | "time" | "shout";
export interface SceneNote {
  kind: SceneNoteKind;
  text: string;         // paper: dòng tựa trên đầu tờ giấy
  atSec: number;
  lastsSec?: number;    // Bỏ trống: theo NOTE_SECONDS. paper đứng tới hết cảnh
  lines?: string[];     // Chỉ cho "paper". Dòng cuối được viết ra từ từ
  from?: number;        // Chỉ cho "paper": số thứ tự của dòng đầu, mặc định 1
  written?: boolean;    // Chỉ cho "paper": dòng cuối đã viết sẵn
  side?: "left" | "center" | "right";
}
export const NOTE_SECONDS: Record<SceneNoteKind, number> = { paper: Infinity, time: 3, shout: 2.2 };

export type WeatherEffectId =
  | "none"
  | "heavy_rain"
  | "storm_thunder"
  | "blood_rain"
  | "floating_embers"
  | "drifting_ash"
  | "haunted_mist";

export interface DirectorLightingConfig {
  sky_preset: SkyPresetId;
  fog_density?: number; // 0.0 to 1.0 (Tùy chọn, mặc định 0.0 nếu không có sương mù)
  ambient_tint?: string;
  thunder_flash?: boolean;
  weather?: WeatherEffectId;
  key_light?: KeyLightId; // Bỏ trống thì lấy theo nơi chốn
  key_side?: KeySideId; // Luồng sáng vào từ bên nào
}

export type SubtitleStyleId =
  | "auto"
  | "blood_red"
  | "smoky_grey"
  | "emerald_phantom"
  | "candle_amber"
  | "cyan_fluorescent";

export type SubtitleAnimId =
  | "typewriter_fade"
  | "word_by_word"
  | "smooth_fade"
  | "static";

export type CameraShotType =
  | "extreme_wide"     // Đại cảnh (bao quát mênh mông, nhân vật cô độc lọt thỏm)
  | "wide"             // Toàn cảnh (mặc định, toàn bộ sân khấu 1920x1080)
  | "medium_wide"      // Trung toàn cảnh (từ đầu gối lên, tương tác môi trường)
  | "medium"           // Trung cảnh (từ thắt lưng lên, hành động vũ khí/bùa chú)
  | "close_up"         // Cận cảnh (từ ngực lên mặt, biểu cảm rùng rợn)
  | "extreme_close_up" // Đặc tả (chỉ thấy đôi mắt rỉ máu, nụ cười quái dị)
  | "dutch_tilt"       // Góc nghiêng ma mị (tâm lý bất an, tà khí)
  // Cận một phần cơ thể, luôn bám đúng chỗ đó khi nhân vật cử động. Cần target_actor_id
  | "bust" | "face" | "eyes" | "hands" | "feet";

/** Máy đặt thấp ngước lên, hay đặt cao nhìn xuống */
export type CameraAngle = "eye" | "low" | "high";

export type CameraMotionType =
  | "crash_zoom"       // Lao vào trong chớp mắt rồi dừng khựng
  | "dolly_zoom"       // Người đứng yên, nền phình ra: choáng váng
  | "arc"              // Vòng quanh nhân vật
  | "drift"            // Trôi ngang rất chậm
  | "static"           // Máy quay cố định
  | "pan_left"         // Lia máy sang trái
  | "pan_right"        // Lia máy sang phải
  | "tilt_up"          // Lia từ đất lên trời
  | "tilt_down"        // Lia từ trời xuống đất
  | "push_in"          // Zoom từ từ vào đối tượng (Dolly In)
  | "pull_out"         // Zoom từ từ lùi ra xa (Dolly Out)
  | "follow_actor";    // Bám theo nhân vật di chuyển

export type CameraShakeIntensity = "none" | "subtle_handheld" | "creepy_tremor" | "heavy_jumpscare";

export type CameraTransitionType =
  | "cut"
  | "smooth"
  | "whip"          // Giữa hai góc máy: quất máy sang, hình nhoè đi
  | "blink"         // Giữa hai góc máy: chớp mắt một cái
  | "fade_black"
  | "dip_red"
  | "vignette_close"
  | "flash_white";

/** Cách máy bám nhân vật: trễ nhẹ như người cầm máy | trễ nhiều, lững lờ | dính cứng */
export type CameraFollowStyle = "smooth" | "loose" | "locked";

/** Khoảng trống trong khung: tự động (trước mặt) | trước mặt | sau lưng | nhân vật ở chính giữa */
export type CameraLookRoom = "auto" | "front" | "behind" | "none";

/** Vật ở sát ống kính mà máy nhìn xuyên qua */
export type CameraForegroundType = "none" | "iron_bars" | "door_gap" | "window_frame" | "leaves" | "shoulder" | "eyelids" | "peephole" | "binoculars";

export interface CameraForegroundConfig {
  type: CameraForegroundType;
  side?: "left" | "right";  // leaves, shoulder: nằm bên nào. Bỏ trống thì máy tự chọn bên không che nhân vật
  actor_id?: string;        // shoulder: vai của nhân vật nào (giữ đúng tóc, mũ, màu nhận dạng)
}

export interface CameraFocusConfig {
  on: string;               // id nhân vật, id đạo cụ, asset_id công trình, "foreground", "background" hoặc "all"
  shift_to?: string;        // Đổi nét sang đây (cùng kiểu giá trị với `on`)
  shiftAtSec?: number;      // Giây trong cảnh bắt đầu đổi nét (mặc định: giữa góc máy)
  shiftDurationSec?: number; // Mặc định 0.8
  strength?: number;        // Độ mờ của phần ngoài nét, 0.3 đến 2 (mặc định 1)
}

/** Các tính năng máy quay đặt được ở camera (cho cả cảnh) hoặc trong từng keyframe (riêng góc đó, được ưu tiên) */
export interface CameraOperatorOptions {
  angle?: CameraAngle;                  // Mặc định "eye": ngang tầm mắt
  follow?: CameraFollowStyle;           // Mặc định "smooth"
  look_room?: CameraLookRoom;           // Mặc định "auto"; có pan_x thì "auto" nhường cho pan_x
  foreground?: CameraForegroundConfig;
  focus?: CameraFocusConfig;
  shakeAtSec?: number;                  // Giây trong cảnh bắt đầu rung
  shakeDurationSec?: number;            // Rung bao lâu
}

export interface CameraMotionConfig {
  type: CameraMotionType;
  endShot?: CameraShotType;
  endZoom?: number;
  endPanX?: number;
  endPanY?: number;
  endDutchAngle?: number;
  startTimeSec?: number;  // Default: 0 (or keyframe startTimeSec)
  endTimeSec?: number;    // Default: scene duration (or next keyframe startTimeSec)
  easing?: EasingType;    // Default: "ease_in_out"
  /** Cảnh bị cắt đôi giữa chuyển động này: giờ bắt đầu, giờ xong được nằm ngoài cảnh. Công cụ tự ghi, không viết trong JSON */
  across?: boolean;
}

/** Ngắm vào một món đồ: cận màn hình, cận tay nắm cửa */
export interface CameraPropAim {
  target_prop?: string;                 // id đạo cụ hoặc asset_id công trình có trong cảnh
  target_point?: { x: number; y: number };               // Toạ độ của món đó, SceneRenderer tự tính lúc vẽ. Không ghi vào JSON
  prop_width?: number;                                  // Bề rộng của món đó, cũng tính lúc vẽ. Không ghi vào JSON
}

export interface CameraKeyframe extends CameraOperatorOptions, CameraPropAim {
  startTimeSec: number;                 // Mốc thời gian bắt đầu góc máy này (giây, >= 0)
  transition?: CameraTransitionType;    // "cut" (cắt máy dứt khoát - mặc định) | "smooth" (lướt mượt từ góc trước)
  transitionDurationSec?: number;       // Thời lượng lướt khi transition === "smooth" (mặc định 1.0s)
  easing?: EasingType;                  // Easing khi transition === "smooth" (mặc định "ease_in_out")
  shot: CameraShotType;                 // Cỡ cảnh chuẩn cho nhịp này
  target_slot?: SlotId;                 // Điểm ngắm theo slot
  target_actor_id?: string;             // Khóa mục tiêu theo nhân vật (có thể đổi nhân vật giữa các cú cắt)
  zoom?: number;                        // Hệ số zoom tự do (0.5x - 6.0x, mặc định theo shot)
  pan_x?: number;                       // Tinh chỉnh tọa độ X (px)
  pan_y?: number;                       // Tinh chỉnh tọa độ Y (px)
  dutch_angle?: number;                 // Góc xoay nghiêng (-25 đến 25 độ)
  shake?: CameraShakeIntensity;         // Rung lắc ống kính riêng cho nhịp này
  motion?: CameraMotionConfig;          // Chuyển động máy quay cục bộ trong đoạn góc máy này
  car_view?: CarViewId;                 // Góc nhìn trong ô tô của riêng cú máy này
  auto?: boolean;                       // Công cụ tự thêm vì JSON thiếu
}

export interface DirectorCameraConfig extends CameraOperatorOptions, CameraPropAim {
  shot?: CameraShotType;              // Cỡ cảnh chuẩn (dùng khi chỉ có 1 góc máy, hoặc làm gốc)
  target_slot?: SlotId;               // Điểm ngắm theo slot
  target_actor_id?: string;           // Khóa mục tiêu theo nhân vật
  zoom?: number;                      // Hệ số zoom tự do (0.8x - 5.0x, default theo shot)
  pan_x?: number;                     // Tinh chỉnh tọa độ X (px)
  pan_y?: number;                     // Tinh chỉnh tọa độ Y (px)
  dutch_angle?: number;               // Góc xoay nghiêng (-15 đến 15 độ)
  shake?: CameraShakeIntensity;       // Rung lắc ống kính
  motion?: CameraMotionConfig;        // Chuyển động máy quay theo thời gian
  keyframes?: CameraKeyframe[];       // Đa góc máy theo mốc thời gian trong cùng 1 phân cảnh (AI hoặc người dùng đạo diễn)
}

export type ScenePerspective = "side_stage" | "pov_handheld" | "tabletop_topdown";

export type POVHandMode = "right_hand" | "left_hand" | "two_hands" | "steering_wheel";

export type POVSleeveStyle =
  | "bare_arm"
  | "tattered_tunic"
  | "modern_casual"
  | "doctor_coat"
  | "ao_dai_ba_ba"
  | "shrouded_cloak";

export type POVHandMotion =
  | "steady"
  | "breathing_sway"
  | "nervous_tremor"
  | "raising_up";

export interface POVConfig {
  hand_mode?: POVHandMode;
  held_item: HeldItemId;
  sleeve_style?: POVSleeveStyle;
  hand_motion?: POVHandMotion;
  note_text?: string;
  aim_x?: number;
  aim_y?: number;
  show_flashlight_beam?: boolean;
}

export type TabletopSurfaceId =
  | "old_wood_table"
  | "tattered_cloth_table"
  | "bamboo_mat"
  | "hospital_metal_tray"
  | "stone_altar"
  | "surface_grocery_counter";

export type TabletopPropId =
  | "prop_mysterious_note"
  | "prop_open_book"
  | "prop_old_photo"
  | "prop_candle_melted"
  | "prop_incense_bowl"
  | "prop_oil_lamp"
  | "prop_smartphone"
  | "prop_blood_knife"
  | "prop_yellow_talisman"
  | "prop_porcelain_bowl"
  | "prop_vintage_radio"
  | "prop_matchbox"
  | "prop_blood_stain"
  | "prop_betel_tray"
  | "prop_hand_resting"
  | "prop_brown_envelope"
  | "prop_wooden_abacus"
  | "prop_crooked_pinky_hands"
  | "prop_black_ledger"
  | "prop_purple_pen"
  | "prop_green_oil_bottle"
  | "prop_memorial_stone_plaque"
  | "prop_electric_meter_notebook"
  | "prop_power_cutoff_report"
  | "prop_calendar_calculation_sheet"
  | "prop_hand_drawn_alley_map"
  | "prop_meter_dial_closeup"
  | "prop_krama_bundle_topdown"
  | "prop_meter_dial_05352_closeup"
  | "prop_four_seal_clearance_order";

export interface TabletopPropConfig {
  id: string;
  asset_id: TabletopPropId;
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
  label?: string;
  zIndex?: number;
}

export interface TabletopConfig {
  surface: TabletopSurfaceId;
  props: TabletopPropConfig[];
  ambient_lamp?: boolean;
  edge_hands?: "none" | "left_resting" | "right_resting" | "both_resting";
}

export type AmbientSoundId =
  | "none"
  | "amb_eerie_drone"
  | "amb_night_wind"
  | "amb_rain_heavy"
  | "amb_fluorescent_hum"
  | "amb_swamp_night"
  | "amb_countryside_day"   // Ban ngày ở quê: chim hót, lá xào xạc
  | "amb_city_day"          // Đường phố ban ngày
  | "amb_stream"            // Suối, bờ sông, giếng nước
  | "amb_night_crickets"    // Đêm yên bình có dế kêu
  | "amb_room_clock";       // Trong nhà yên ắng, đồng hồ tích tắc

/** Nhạc nền. Cảnh liền nhau dùng cùng một bản thì nhạc chạy liền mạch, không phát lại từ đầu. */
export type MusicId =
  | "none"
  | "mus_warm"      // Ấm áp, gia đình, quê nhà
  | "mus_sad"       // Buồn, chia ly, tiếc nuối
  | "mus_wonder"    // Cổ tích, phép màu, thiên nhiên
  | "mus_mystery"   // Trinh thám, điều tra, nghi ngờ
  | "mus_chase"     // Rượt đuổi, gấp gáp
  | "mus_playful"   // Vui nhộn, hài hước, trẻ con
  | "mus_dark"      // Ma quái, bất an
  | "mus_hope";     // Hy vọng, đoàn tụ, kết phim sáng

/** Thể loại phim: quyết định tên phim, mô tả và thẻ gợi ý khi đăng YouTube */
export type FilmGenreId = "horror" | "drama" | "fairy_tale" | "detective" | "comedy" | "adventure";

export type SoundEffectId =
  | "sfx_thunder_crack"
  | "sfx_heartbeat_fast"
  | "sfx_door_creak"
  | "sfx_footstep_wood"
  | "sfx_ritual_bell"
  | "sfx_knife_slash"
  | "sfx_glass_shatter"
  | "sfx_water_splash"
  | "sfx_ghost_whisper"
  | "sfx_scream_terror"
  | "sfx_wooden_knock"
  | "sfx_phone_buzz"
  | "sfx_clock_chime"   // Đồng hồ quả lắc điểm giờ
  | "sfx_metal_clank"   // Kim loại va nhau, phá khoá
  | "sfx_shock_sting";  // Cú nhấn nhạc lúc phát hiện ra chuyện

export interface AudioSfxCue {
  id: SoundEffectId;
  atTimeSec: number;
  durationSec?: number; // Khóa chặt thời lượng phát SFX (giây); nếu ngắn hơn file sẽ cắt fade-out, nếu dài hơn sẽ loop trong đúng khoảng thời gian này
  volume?: number;
  auto?: boolean; // Công cụ tự thêm, không có trong JSON gốc
}

export type VoiceFxId =
  | "auto"
  | "normal"
  | "ghost_reverb"
  | "whisper_dark"
  | "distant_muffled";

export interface SceneAudioConfig {
  ambience?: AmbientSoundId;
  ambience_volume?: number;
  music?: MusicId;
  auto_music?: { from: MusicId; to: MusicId }; // Công cụ đổi nhạc cho hợp cảnh. Giữ bản cũ để bấm bỏ là trả lại
  music_volume?: number; // Mặc định 0.4; tự nhỏ lại khi có giọng đọc
  sfx?: AudioSfxCue[];
  voiceFx?: VoiceFxId;
  tensionRiser?: boolean;
  suddenSilenceBeforeSfx?: boolean;
}

/** "silhouette" (mặc định): bóng đen viền sáng, nền sương nhiều lớp. "classic": hình cũ có mặt mũi. */
export type ArtStyleId = "silhouette" | "classic";

/** Mấy giây cho xem nơi chốn từ bên ngoài, trong lúc lời kể tả nơi đó. Xong thì hình cắt vào trong. Cách tính giờ ở outside.ts */
export interface OutsideShot {
  place: PlaceId; // Nơi ngoài trời
  building?: StructureId; // Ngôi nhà đứng giữa hình
  fromWords?: string; // Ra ngoài khi đọc tới cụm chữ này. Bỏ trống là từ đầu cảnh
  untilWords?: string; // Vào trong khi đọc tới cụm chữ này. Bỏ trống là hết câu
}

/** Video hoặc ảnh của người dùng nằm trong phim, xem engine/footage.ts */
export interface FootageConfig {
  /** Tên file trong thư mục `hinh` của phim */
  file: string;
  /** Tên file lúc người dùng chọn */
  name: string;
  kind: "video" | "image";
  /** Đoạn chèn thêm, bên dưới không có cảnh vẽ. Thiếu: thay hình của một cảnh có sẵn */
  inserted?: true;
  /** own: tiếng của chính video. scene: giọng đọc, nhạc, tiếng động của cảnh. mute: im lặng */
  sound: "own" | "scene" | "mute";
  fit: "contain" | "cover";
  /** Bỏ qua mấy giây đầu của video */
  startSec?: number;
  /** Cả video dài bao nhiêu giây. Ảnh thì không có */
  lengthSec?: number;
  /** Video có tiếng đọc được */
  hasSound?: boolean;
}

export interface DirectorSceneScript {
  scene_id: string;
  genre?: FilmGenreId; // Chỉ cần ghi ở cảnh đầu phim
  title?: string;
  /** Tên hồi của phim cũ. Phim chạy liền một mạch nên công cụ không hiện và không dùng tới nữa */
  chapterTitle?: string;
  transitionIn?: CameraTransitionType;
  duration_sec?: number;
  artStyle?: ArtStyleId; // Mặc định "silhouette"
  perspective?: ScenePerspective; // Mặc định "side_stage" (cảnh nhìn ngang); hỗ trợ "pov_handheld" & "tabletop_topdown"
  theme: ThemeId;
  place?: PlaceId; // Nơi chốn cụ thể, bỏ trống thì công cụ tự đoán
  car?: CarConfig; // Ô tô cá nhân, taxi: chỉ dùng khi place là "car"
  outside?: OutsideShot; // Mấy giây nhìn nơi này từ bên ngoài, khi lời kể tả nó
  tone?: FilmToneId; // Tông màu của phim, bỏ trống thì theo sky_preset
  weather?: WeatherEffectId; // Hiệu ứng thời tiết cấp phân cảnh (none, heavy_rain, storm_thunder, haunted_mist...)
  lighting: DirectorLightingConfig;
  camera?: DirectorCameraConfig;
  environment_items: EnvironmentItemConfig[];
  actors: ActorConfig[];
  details?: DetailItemConfig[];
  events?: SceneEvent[]; // Đèn, màn hình, cửa, đồ vật thay đổi giữa cảnh
  notes?: SceneNote[]; // Chữ trên hình: tờ giấy, thẻ giờ, câu đập vào mắt
  space_divider?: SpaceDividerConfig | boolean | GroundSlotId; // Cột / Vách ngăn kiến trúc chia 2 không gian độc lập
  pov_config?: POVConfig;
  tabletop_config?: TabletopConfig;
  audio?: SceneAudioConfig;
  dialogue?: string;
  subtitle_style?: SubtitleStyleId;
  subtitle_anim?: SubtitleAnimId;
  narrative_note?: string;
  /** Người xưng "tôi" trong lời kể, công cụ tự suy ra từ cả phim */
  narrator_id?: string;
  /** Những chỗ người dùng đã tự sửa nên công cụ không tự thêm nữa, xem engine/handEdits.ts. Công cụ tự ghi, không viết trong JSON */
  by_hand?: string[];
  footage?: FootageConfig; // Video, ảnh của người dùng. Chỉ thêm trong công cụ, không viết trong JSON
}

/**
 * Named Shared Environment Preset
 * Cấu hình bối cảnh dùng lại giữa các phân cảnh để tránh lệch bối cảnh
 */
export interface NamedEnvironmentPreset {
  id: string;
  name: string; // Tên bối cảnh (ví dụ: "Bãi Tha Ma Đêm Ba Mươi", "Miếu Hoang Trăng Máu")
  description?: string; // Ghi chú mô tả bối cảnh
  theme: ThemeId;
  place?: PlaceId;
  lighting: DirectorLightingConfig;
  environment_items: EnvironmentItemConfig[];
  details?: DetailItemConfig[];
}

/**
 * Named Shared Character / Cast Preset
 * Cấu hình diễn viên/nhân vật dùng lại để khóa rắc-co (continuity) giữa các phân cảnh và các tập
 */
export interface NamedCharacterPreset {
  id: string; // e.g. "char_male_explorer", "char_female_ao_dai"
  name: string; // Tên nhân vật (ví dụ: "Nam chính (Minh - Nhà báo)", "Oan hồn nữ áo dài")
  description?: string; // Vai trò ngữ nghĩa (ví dụ: "Nhân vật chính bị truy đuổi trong suốt bộ phim")
  base: CharacterBaseId; // male_adult, female_adult, elder_hunched, v.v.
  costume: CostumeId; // outfit_modern_casual, outfit_flowing_ao_dai, v.v.
  face?: CharacterFaceId; // Biểu cảm đặc trưng (mặc định e.g. face_scared, face_calm)
  defaultHeldItem?: HeldItemId; // Đồ vật quen thuộc (e.g. item_flashlight)
  defaultHeldHand?: HeldHand; // "right" | "left"
  defaultShoulderItem?: ShoulderItemId; // Vật thể vác vai mặc định (e.g. shoulder_carrying_pole)
  defaultHeadItem?: HeadItemId;         // Vật thể đội đầu mặc định (e.g. head_conical_hat)
  defaultLegItem?: LegItemId;           // Vật thể chân mặc định (e.g. leg_iron_chains)
  defaultAccentColor?: AccentColorId;   // Màu nhận dạng cố định suốt phim
  defaultAccentPart?: AccentPartId;     // Món đồ mang màu nhận dạng
  scale?: number; // Tỷ lệ co giãn (mặc định 1.0)
}

/**
 * Pre-production scene draft specification
 */
export interface SceneDraftSpec {
  environmentId: string;
  title: string;
  actionDescription: string;
  duration_sec?: number;
  dialogue?: string;
  cameraShot?: CameraShotType | "auto";
  weather?: WeatherEffectId;
}

/**
 * Coordinate definition for slot anchors
 */
export interface SlotAnchor {
  id: SlotId;
  x: number;
  y: number;
  type: "ground" | "air";
  name: string;
}

/**
 * Socket hierarchy for character rig
 */
export interface RigSockets {
  ground: [number, number];       // [0, 0]
  hip: [number, number];          // [0, -90]
  shoulder_left: [number, number];// [-25, -190]
  shoulder_right: [number, number];// [25, -190]
  neck: [number, number];         // [0, -210]
  head: [number, number];         // [0, -250]
}

export type SelectedEntity =
  | { type: "actor"; id: string }
  | { type: "structure"; index: number }
  | { type: "detail"; id: string }
  | { type: "tabletop_prop"; id: string }
  | null;
