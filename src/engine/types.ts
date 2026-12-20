/**
 * 2D PROCEDURAL GRAPHICS & LAYOUT ENGINE ARCHITECTURE TYPES
 * Style: Silhouette Minimalist Horror (Limbo / Badland / U Linh Kỳ Truyện)
 */

export type ThemeId =
  | "rural_graveyard"
  | "abandoned_village"
  | "cursed_swamp"
  | "modern_indoor"
  | "vehicle_interior"
  | "urban_night_market"
  | "theme_port_guard_shack"
  | "theme_seaport_container_yard"
  | "theme_container_interior"
  | "theme_seaport_canal_road"
  | "theme_overpass_highway_night"
  | "theme_scrapyard_industrial"
  | "theme_customs_office_interior";

export type SkyPresetId =
  | "blood_moon"
  | "foggy_night"
  | "stormy_dark"
  | "eclipse_abyss"
  | "flickering_fluorescent"
  | "dim_indoor_night";

export type TabletopSurfaceId =
  | "table_shack_wooden_desk";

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
  | "structure_guard_desk_monitors"
  | "structure_shack_iron_door_locker"
  | "structure_shack_window_blue_curtain"
  | "structure_container_stack_wall"
  | "structure_shipping_container_bn8402"
  | "structure_barbed_wire_fence_gate"
  | "structure_container_heavy_doors"
  | "structure_container_back_wall_tarp"
  | "structure_official_office_desk"
  | "structure_metal_filing_cabinet"
  | "structure_office_swivel_chair"
  | "structure_tilted_tin_fence"
  | "structure_old_motorbike"
  | "structure_overpass_pillar_crashed_truck"
  | "structure_dumped_sand_truck"
  | "structure_iron_bridge_railing_alley"
  | "structure_port_iron_gate_padlock"
  | "structure_scrapyard_container_welding"
  | "structure_guard_shack_exterior"
  | "structure_dark_sedan_car"
  | "structure_ambulance_van"
  | "structure_forklift_silhouette"
  | TabletopSurfaceId;

export type TabletopPropId =
  | "prop_cargo_stub_8402"
  | "prop_thermos_ginger_tea"
  | "prop_opened_tin_box"
  | "prop_brown_ledger_open"
  | "prop_brass_keys_mx14"
  | "prop_four_stamp_permit_doc"
  | "prop_torn_calendar_note"
  | "prop_paperweight_blocks"
  | "prop_desk_lamp_iron"
  | "prop_utility_knife_tray"
  | "prop_night_shift_log"
  | "prop_scrapped_container_photo"
  | "prop_cctv_monitor_bai7"
  | "prop_bent_finger_cracked_watch";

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
  | "detail_port_floodlight_pole"
  | "detail_rain_puddle_concrete"
  | "detail_oil_tracks_ground"
  | "detail_concrete_dry_rectangle"
  | "detail_broken_grey_seal"
  | "detail_corrugated_wood_floor"
  | "detail_wrapped_tin_box"
  | "detail_desk_iron_lamp"
  | "detail_thermos_ginger_tea"
  | "detail_hanging_keys"
  | "detail_police_yellow_tape"
  | "detail_shattered_glass_debris"
  | "detail_emergency_siren_glow"
  | "detail_welding_spark_torch"
  | "detail_npc_silhouette_standing"
  | "detail_npc_silhouette_walking"
  | "detail_npc_crowd_group"
  | "detail_ambulance_stretcher_team"
  | TabletopPropId;

export type CharacterBaseId =
  | "male_adult"
  | "female_adult"
  | "elder_hunched"
  | "brute_hulking"
  | "skeletal_emaciated"
  | "ghost_wraith"
  | "creepy_child"
  | "jiangshi_corpse"
  | "demon_shadow";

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
  | "outfit_port_guard_windbreaker"
  | "outfit_torn_blue_raincoat"
  | "outfit_dark_long_raincoat"
  | "outfit_senior_customs_suit"
  | "outfit_grey_tshirt_work_pants"
  | "outfit_reflective_vest_rain_gear"
  | "outfit_mototaxi_jacket_raincoat"
  | "outfit_port_blue_uniform"
  | "outfit_dark_inspector_coat"
  | "outfit_police_rain_uniform"
  | "outfit_young_customs_shirt";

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
  | "face_headless"           // Không đầu / Cổ chém lìa vương máu (Headless Severed Neck)
  | "face_weary_investigator"
  | "face_senior_official_glasses"
  | "face_hollow_deadpan"
  | "face_nervous_young_officer"
  | "face_weathered_middle_aged"
  | "face_tired_worker"
  | "face_stern_bureaucratic"
  | "face_obscured_shadow"
  | "face_stern_commander"
  | "face_shocked_wide"
  | "face_suspicious_squint"
  | "face_smirk_sinister"
  | "face_grief_sorrow"
  | "face_terrified_sweat"
  | "face_whispering_secret";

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
  | "pose_holding"
  | "pose_lying_down"
  // Động tác tay (Hand / Arm Poses)
  | "pose_pointing"
  | "pose_covering_face"
  | "pose_praying"
  | "pose_beckoning"
  | "pose_arms_crossed"
  | "pose_hand_on_chin"
  | "pose_hands_in_pockets"
  | "pose_defensive_push"
  | "pose_phone_to_ear"
  | "pose_clutching_chest"
  // Động tác chân (Leg Poses)
  | "pose_kneeling"
  | "pose_running"
  | "pose_crouching"
  | "pose_limping";

export type HeldItemId =
  | "none"
  | "item_storm_lantern"
  | "item_paper_lantern"
  | "item_soul_candle"
  | "item_peach_wood_sword"
  | "item_yellow_talisman"
  | "item_rusty_sickle"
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
  | "item_steel_pen"
  | "item_thermos_flask"
  | "item_black_umbrella"
  | "item_brass_lighter"
  | "item_vintage_camera"
  | "item_bolt_cutters"
  | "item_walkie_talkie"
  | "item_wrapped_tin_box"
  | "item_box_cutter"
  | "item_brown_ledger_book"
  | "item_brass_key_bunch"
  | "item_four_stamp_permit"
  | "item_cargo_stub_note"
  | "item_cracked_phone_evidence"
  | "item_eyeglasses_cleaning_cloth"
  | "item_blue_wax_pencil"
  | "item_lit_cigarette"
  | "item_motorbike_key_bunch"
  | "item_dossier_folder"
  | "item_cut_grey_seal";

export type ShoulderItemId =
  | "none"
  | "shoulder_waterproof_crossbody_bag";

export type HeadItemId =
  | "none"
  | "head_old_helmet"
  | "head_yellow_hardhat"
  | "head_police_cap";

export type LegItemId =
  | "none"
  | "leg_rubber_rain_boots";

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
}

export interface DetailItemConfig {
  id: string;
  asset_id: DetailId;
  slot: SlotId;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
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
}

export interface ActorConfig {
  id: string;
  base: CharacterBaseId;
  costume?: CostumeId; // Modular Clothing / Outfit Asset
  face: CharacterFaceId;
  facialAction?: FacialActionId; // Dynamic facial action (blinking, eye darting, weeping, laughing, etc.)
  pose: CharacterPoseId;
  facing: FacingDirection;
  slot: SlotId;
  offsetX?: number; // Optional fine-tuning in px
  offsetY?: number; // Optional fine-tuning in px
  scale?: number;   // Optional scaling factor
  opacity?: number; // e.g. 0.0 - 1.0 for spectral ghost
  heldItem?: HeldItemId; // Modular handheld prop attached to Hand Socket
  heldHand?: HeldHand;   // "right" (front arm, default) or "left" (back arm)
  shoulderItem?: ShoulderItemId; // Modular shoulder/torso accessory
  headItem?: HeadItemId;         // Modular headgear accessory
  legItem?: LegItemId;           // Modular footwear/legwear accessory
  motion?: ActorMotionConfig; // Optional A -> B keyframe movement
}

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
  fog_density: number; // 0.0 to 1.0
  ambient_tint?: string;
  thunder_flash?: boolean;
  weather?: WeatherEffectId;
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
  | "dutch_tilt"       // Góc nghiêng ma mị trái (-7.5°, tâm lý bất an, tà khí)
  | "dutch_tilt_right" // Góc nghiêng ma mị phải (+8.5°, đảo chiều gây chóng mặt tâm lý)
  | "low_angle"        // Góc hất từ dưới lên (tạo cảm giác thế lực/quái vật cao lớn đe dọa)
  | "high_angle"       // Góc nhìn từ trên cao xuống (nhân vật nhỏ bé, bị rình rập)
  | "ground_level"     // Góc sát mặt đất (đặc tả bò lết, quỳ gối, bước chân Y=800)
  | "overhead_sky"     // Góc ngước lên bầu trời (trăng máu, giá treo cổ, ma bay)
  | "two_shot";        // Góc đối đầu 2 nhân vật (trung toàn cảnh bắt trọn 2 phe)

export type CameraMotionType =
  | "static"           // Máy quay cố định
  | "pan_left"         // Lia máy sang trái
  | "pan_right"        // Lia máy sang phải
  | "tilt_up"          // Lia từ đất lên trời
  | "tilt_down"        // Lia từ trời xuống đất
  | "push_in"          // Zoom từ từ vào đối tượng (Dolly In)
  | "pull_out"         // Zoom từ từ lùi ra xa (Dolly Out)
  | "follow_actor"     // Bám theo nhân vật di chuyển
  | "dutch_roll";      // Xoay nghiêng ống kính dần (vặn xoắn tâm lý)

export type CameraShakeIntensity = "none" | "subtle_handheld" | "creepy_tremor" | "heavy_jumpscare";

export type CameraTransitionType = "cut" | "smooth";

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
}

export interface CameraKeyframe {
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
}

export interface DirectorCameraConfig {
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

export type AmbientSoundId =
  | "none"
  | "amb_eerie_drone"
  | "amb_night_wind"
  | "amb_rain_heavy"
  | "amb_fluorescent_hum"
  | "amb_swamp_night";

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
  | "sfx_phone_buzz";

export interface AudioSfxCue {
  id: SoundEffectId;
  atTimeSec: number;
  durationSec?: number;
  volume?: number;
}

export interface SceneAudioConfig {
  ambience?: AmbientSoundId;
  ambience_volume?: number;
  sfx?: AudioSfxCue[];
}

export interface DirectorSceneScript {
  scene_id: string;
  title?: string;
  duration_sec?: number;
  theme: ThemeId;
  weather?: WeatherEffectId;
  lighting: DirectorLightingConfig;
  camera?: DirectorCameraConfig;
  environment_items: EnvironmentItemConfig[];
  actors: ActorConfig[];
  details?: DetailItemConfig[];
  audio?: SceneAudioConfig;
  dialogue?: string;
  subtitle_style?: SubtitleStyleId;
  subtitle_anim?: SubtitleAnimId;
  narrative_note?: string;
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
  scale?: number; // Tỷ lệ co giãn (mặc định 1.0)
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
  | null;
