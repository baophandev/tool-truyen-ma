import { attachCarriedActors, settleHugs } from "./pairPoses";
import { ACTION_IDS, MOVES } from "./acting";
import { MOOD_IDS } from "./silhouette/expression";
import { EVENT_IDS, SCREEN_STATES } from "./sceneEvents";
import { resolveOnWords } from "./speechTiming";
import { ITEM_REST } from "./itemRest";
import { carNotes, VALID_CAR_EVENTS, VALID_CAR_SCENERIES, VALID_CAR_SEATS, VALID_CAR_VIEWS } from "./car";
import { readOutside } from "./outside";
import { VALID_KEY_LIGHTS, VALID_PLACES, VALID_TONES } from "./places";
import { ALL_SLOTS, GROUND_SLOTS, AIR_SLOTS, GROUND_Y, MAX_ZOOM } from "./constants";
import type {
  CarConfig,
  MoodId,
  CameraPropAim,
  ActorAction,
  ActorActionId,
  SceneEvent,
  SceneNote,
  SceneEventId,
  DirectorSceneScript,
  SlotId,
  GroundSlotId,
  AirSlotId,
  CharacterBaseId,
  CharacterFaceId,
  CharacterPoseId,
  CostumeId,
  DetailId,
  FacingDirection,
  HeldHand,
  HeldItemId,
  ShoulderItemId,
  HeadItemId,
  LegItemId,
  AccentColorId,
  AccentPartId,
  StructureId,
  ThemeId,
  SkyPresetId,
  SubtitleStyleId,
  SubtitleAnimId,
  WeatherEffectId,
  FacialActionId,
  DirectorCameraConfig,
  SpaceDividerConfig,
  SpaceDividerStyle,
  CameraKeyframe,
  CameraMotionConfig,
  CameraShotType,
  CameraMotionType,
  CameraShakeIntensity,
  CameraFollowStyle,
  CameraForegroundType,
  CameraLookRoom,
  CameraOperatorOptions,
  CameraTransitionType,
  EasingType,
  ScenePerspective,
  POVConfig,
  POVHandMode,
  POVSleeveStyle,
  POVHandMotion,
  TabletopConfig,
  TabletopSurfaceId,
  TabletopPropId,
  TabletopPropConfig,
  AmbientSoundId,
  FilmGenreId,
  MusicId,
  SoundEffectId,
  SceneAudioConfig,
  AudioSfxCue,
} from "./types";
import { getSlotType,
  DETAIL_RULES,
  STRUCTURE_RULES,
  getAllowedSlotsForActor,
  findNearestAllowedSlot,
  isAirPose,
  supportsVerticalOffset,
  isSlotAllowed,
} from "./placementRules";

/**
 * Returns accurate absolute [X, Y] world coordinate for any slot
 * applying any custom fine-tune offsets.
 */
export function getSlotCoordinates(slotId: SlotId, offsetX = 0, offsetY = 0): { x: number; y: number } {
  const slot = ALL_SLOTS[slotId];
  if (!slot) {
    console.warn(`[LayoutRouter] Unknown slotId "${slotId}", fallback to center.`);
    return { x: 960 + offsetX, y: GROUND_Y + offsetY };
  }
  return {
    x: slot.x + offsetX,
    y: slot.y + offsetY,
  };
}

export function isGroundSlot(slotId: string): slotId is GroundSlotId {
  return slotId in GROUND_SLOTS;
}

export function isAirSlot(slotId: string): slotId is AirSlotId {
  return slotId in AIR_SLOTS;
}

export function getDefaultCostumeForBase(base: CharacterBaseId): CostumeId {
  switch (base) {
    case "female_adult":
      return "outfit_flowing_ao_dai";
    case "ghost_wraith":
    case "ghost_faceless_shroud":
      return "outfit_shredded_burial";
    case "creepy_child":
      return "outfit_child_pajamas";
    case "jiangshi_corpse":
      return "outfit_mandarin_court";
    case "demon_shadow":
      return "outfit_ancient_armor";
    case "elder_hunched":
      return "outfit_tattered_tunic";
    case "brute_hulking":
      return "outfit_ancient_armor";
    case "skeletal_emaciated":
      return "outfit_shredded_burial";
    case "male_adult":
    default:
      return "outfit_tattered_tunic";
  }
}

const VALID_THEMES: ThemeId[] = [
  "rural_graveyard",
  "abandoned_village",
  "cursed_swamp",
  "modern_indoor",
  "vehicle_interior",
  "urban_night_market",
  "thatched_house_interior",
  "theme_old_saigon_canal_alley",
  "theme_abandoned_saigon_house_interior",
  "theme_vietnamese_temple_interior",
];
const VALID_SKY_PRESETS: SkyPresetId[] = [
  "blood_moon",
  "foggy_night",
  "stormy_dark",
  "eclipse_abyss",
  "flickering_fluorescent",
  "dim_indoor_night",
  "clear_day",
  "golden_sunset",
  "morning_dawn",
];
export const VALID_WEATHER_EFFECTS: WeatherEffectId[] = [
  "none",
  "heavy_rain",
  "storm_thunder",
  "blood_rain",
  "floating_embers",
  "drifting_ash",
  "haunted_mist",
];
const VALID_STRUCTURES: StructureId[] = [
  "creepy_banyan_tree",
  "ancient_tomb",
  "dilapidated_hut",
  "abandoned_shrine",
  "broken_wooden_bridge",
  "scarecrow_of_the_damned",
  "creepy_well",
  "haunted_gallows_tree",
  "hospital_operating_bed",
  "hotel_reception_desk",
  "supermarket_shelf_aisle",
  "creepy_elevator_doors",
  "dining_table_chairs",
  "bus_interior",
  "creepy_bathtub",
  "market_stall_tent",
  "abandoned_subway_station",
  "rusty_train_tracks_tunnel",
  "structure_old_apartment_gate",
  "structure_wooden_sampan",
  "structure_monkey_bridge",
  "structure_wooden_coffin",
  "structure_bamboo_bed_net",
  "structure_wooden_latch_door",
  "structure_rural_passenger_bus",
  "structure_coconut_banana_grove",
  "structure_wooden_chair",
  "structure_wooden_bed",
  "structure_small_wooden_table",
  "structure_wooden_window",
  "structure_ancestor_altar",
  "structure_hammock",
  "structure_wooden_stairs",
  "structure_overgrown_ruins",
  "structure_thatched_tile_house",
  "structure_grocery_counter",
  "structure_rolling_shutter_door",
  "structure_columbarium_wall",
  "structure_wooden_altar",
  "structure_wooden_wardrobe",
  "structure_hospital_ward_bed",
  "structure_grocery_shelves",
  "structure_alley_shophouse_facade",
  "structure_motorbike",
  "structure_car_exterior",
  "structure_rusted_iron_gate",
  "structure_wall_electric_meter",
  "structure_wooden_stool_hanging_bulb",
  "structure_white_sheet_furniture",
  "structure_mechanic_repair_stall",
  "structure_two_story_abandoned_alley_house",
  "structure_hill_villa",
  "structure_villa",
  "structure_big_block",
  "structure_pagoda",
  "structure_border_station",
  "structure_border_line",
  "structure_open_window",
  "structure_office_desk_files",
  "structure_metal_filing_cabinet",
  "structure_locked_storage_locker",
  "structure_clean_columbarium_wall",
  "structure_utility_pole_transformer",
  "structure_frosted_glass_door",
  "structure_shipping_container",
];
const VALID_BASES: CharacterBaseId[] = [
  "male_adult",
  "female_adult",
  "elder_hunched",
  "brute_hulking",
  "skeletal_emaciated",
  "ghost_wraith",
  "creepy_child",
  "jiangshi_corpse",
  "demon_shadow",
  "ghost_faceless_shroud",
];
const VALID_COSTUMES: CostumeId[] = [
  "outfit_tattered_tunic",
  "outfit_flowing_ao_dai",
  "outfit_shrouded_cloak",
  "outfit_mandarin_court",
  "outfit_monk_cassock",
  "outfit_shredded_burial",
  "outfit_ancient_armor",
  "outfit_child_pajamas",
  "outfit_doctor_coat",
  "outfit_patient_gown",
  "outfit_modern_casual",
  "outfit_traditional_ba_ba",
  "outfit_funeral_white",
  "outfit_apron_casual",
  "outfit_street_vendor_ao_ba_ba",
  "outfit_motorbike_jacket",
  "outfit_loan_shark_polo",
  "outfit_neighborhood_leader_shirt",
  "outfit_neighbor_floral_blouse",
  "outfit_electrician_uniform",
  "outfit_office_blouse_trousers",
  "outfit_mechanic_workwear",
  "outfit_faded_dark_ba_ba",
  "outfit_90s_worker_shirt",
  "outfit_dusty_laborer_clothes",
  "outfit_delivery_shipper_jacket",
  "outfit_electrician_coverall",
  "outfit_electrician_vest_polo",
  "outfit_countryside_floral_ba_ba",
  "outfit_faded_purple_ba_ba",
  "outfit_plaid_elder_blouse",
];
export const VALID_FACES: CharacterFaceId[] = [
  "face_calm",
  "face_scared",
  "face_screaming_gasp",
  "face_creepy_smile",
  "face_bleeding_eyes",
  "face_faceless",
  "face_glowing_hollow",
  "face_talisman_covered",
  "face_old_wrinkled",
  "face_rage_furious",
  "face_pale_corpse",
  "face_weeping_ghost",
  "face_sewn_mouth",
  "face_haggard_gaunt",
  "face_headless",
  "face_weathered_vendor",
  "face_sly_middle_aged",
  "face_stern_scarred",
  "face_kind_elder_man",
  "face_serene_monk",
  "face_gossip_neighbor",
  "face_young_woman_braids",
  "face_kind_young_mother",
  "face_hair_draped_faceless",
  "face_office_woman_calm",
  "face_kind_mechanic_man",
  "face_haggard_elder_mother",
  "face_stubborn_young_man",
  "face_sunburned_stranger",
  "face_confused_young_courier",
  "face_weathered_technician",
  "face_nervous_junior_worker",
  "face_kind_middle_aged_mother",
  "face_toothless_grandma_calm",
];
export const VALID_FACIAL_ACTIONS: FacialActionId[] = [
  "none",
  "blink_natural",
  "blink_nervous",
  "darting_eyes",
  "crying_tears",
  "bleeding_tears",
  "creepy_laugh",
  "terrified_scream",
  "talking_jaw",
];
export const VALID_POSES: CharacterPoseId[] = [
  "pose_standing",
  "pose_sitting",
  "pose_sitting_twisted_legs",
  "pose_twisted_legs_floating",
  "pose_shivering",
  "pose_walking",
  "pose_floating",
  "pose_crawling",
  "pose_reaching",
  "pose_hanging",
  "pose_holding",
  "pose_lying_down",
  "pose_lying_hammock",
  "pose_sitting_bed",
  "pose_climbing_stairs",
  "pose_balancing_bridge",
  "pose_kneeling",
  "pose_squatting",
  "pose_lying_ground",
  "pose_slumped_desk",
  "pose_swimming",
  "pose_drowning",
  "pose_floating_corpse",
  "pose_riding_motorbike",
  "pose_driving_car",
  "pose_running",
  "pose_hugging",
  "pose_piggyback_carry",
  "pose_piggyback_ride",
];
export const VALID_HELD_ITEMS: HeldItemId[] = [
  "none",
  "item_storm_lantern",
  "item_paper_lantern",
  "item_soul_candle",
  "item_peach_wood_sword",
  "item_yellow_talisman",
  "item_rusty_sickle",
  "item_axe",
  "item_golden_axe",
  "item_silver_axe",
  "item_ritual_bell",
  "item_tattered_doll",
  "item_tattered_umbrella",
  "item_flashlight",
  "item_scalpel",
  "item_smartphone",
  "item_severed_head",
  "item_mysterious_note",
  "item_offering_toys",
  "item_areca_palm_fan",
  "item_fresh_ginger",
  "item_oil_lamp",
  "item_incense_sticks",
  "item_book",
  "item_betel_quid",
  "item_water_spinach_bundle",
  "item_water_lily_flowers",
  "item_brown_envelope",
  "item_ledger_book",
  "item_wooden_abacus",
  "item_fountain_pen_purple",
  "item_green_medicated_oil",
  "item_black_bean_sweet_soup",
  "item_lottery_tickets",
  "item_tin_cookie_box",
  "item_framed_old_photo",
  "item_hand_towel",
  "item_folded_cash_bundle",
  "item_folder_documents",
  "item_wrench",
  "item_cutting_torch",
  "item_thermos_flask",
  "item_bunch_of_keys",
  "item_krama_bundle",
  "item_electric_meter",
  "item_delivery_parcel",
  "item_landline_phone",
  "item_electric_meter_notebook",
  "item_hand_drawn_map",
  "item_pencil_note_sheet",
  "item_folded_paper_fan",
  "item_insulated_pliers",
  "item_beer_glass",
  "item_ceramic_ash_urn_held",
  "item_silver_spoon",
  "item_straw_broom",
  "item_handwritten_page",
  "item_iron_fireplace_poker",
  "item_spare_key",
  "item_suitcase",
  "item_teacup",
];
export const VALID_SHOULDER_ITEMS: ShoulderItemId[] = [
  "none",
  "shoulder_carrying_pole",
  "shoulder_coffin_pole",
  "shoulder_hoe",
  "shoulder_sack",
  "shoulder_firewood_bundle",
  "shoulder_towel",
  "shoulder_crossbody_bag",
  "shoulder_old_duffel_bag",
];
export const VALID_HEAD_ITEMS: HeadItemId[] = [
  "none",
  "head_conical_hat",
  "head_funeral_band",
  "head_straw_hat",
  "head_talisman_mask",
  "head_basket",
  "head_safety_helmet",
  "head_motorbike_helmet",
];
export const VALID_LEG_ITEMS: LegItemId[] = [
  "none",
  "leg_iron_chains",
  "leg_wooden_shackles",
  "leg_bloody_bandage",
  "leg_muddy_splatter",
  "leg_wheelchair",
];
export const VALID_ACCENT_COLORS: AccentColorId[] = ["none", "red", "yellow", "blue", "green", "white", "violet"];
export const VALID_ACCENT_PARTS: AccentPartId[] = ["auto", "scarf", "hat", "bag", "headband"];

const VALID_HELD_HANDS: HeldHand[] = ["right", "left"];
const VALID_DETAILS: DetailId[] = [
  ...(Object.keys(ITEM_REST) as DetailId[]),
  "detail_black_crow",
  "detail_will_o_wisp",
  "detail_blood_lantern",
  "detail_incense_bowl",
  "detail_skull_pile",
  "detail_hanging_talisman",
  "detail_iv_drip_stand",
  "detail_shopping_cart",
  "detail_surveillance_camera",
  "detail_flickering_ceiling_lamp",
  "detail_broken_mirror",
  "detail_muddy_water_puddle",
  "detail_oil_lamp",
  "detail_vintage_radio",
  "detail_water_hyacinth",
  "detail_child_sandals",
  "detail_offering_tray_toys",
  "detail_matchbox",
  "detail_water_droplets",
  "detail_porridge_bowl",
  "detail_npc_silhouette_standing",
  "detail_npc_silhouette_walking",
  "detail_npc_crowd_group",
  "detail_npc_crowd_walking",
  "detail_fish_splash",
  "detail_falling_coconut",
  "detail_rooster_crowing",
  "detail_wet_footprints",
  "detail_water_spinach_garden",
  "detail_wooden_abacus",
  "detail_cctv_monitor",
  "detail_cookie_tin_box",
  "detail_vintage_framed_photo",
  "detail_ceiling_fan",
  "detail_sweet_soup_pot",
  "detail_motorbike_parked",
  "detail_small_stone_plaque",
  "detail_peeking_shadow_door",
  "detail_curtain_silhouette",
  "detail_distant_mist_figure",
  "detail_shadow_hand_reach",
  "detail_eerie_glowing_eyes",
  "detail_cut_electric_wire",
  "detail_krama_bundle_altar",
  "detail_ceramic_ash_urn",
  "detail_faceless_hair_ghost",
  "detail_ghost_aura_cold_mist",
  "detail_ghost_aura_blood_curse",
  "detail_ghost_aura_void_vortex",
  "detail_coal_stove_alley",
  "detail_vegetable_basket",
  "detail_beer_table_glasses",
  "detail_alley_street_lamp",
  "detail_warm_lit_frosted_window",
  "detail_glass_wiping_condensation",
  "detail_wrinkled_ghost_hands_altar",
  "detail_two_bw_altar_photos",
  "detail_columbarium_nameplate",
  "detail_open_krama_cloth",
  "detail_tiny_3watt_bulb",
  "detail_dust_motes_cobwebs",
  "detail_wall_calendar_2017",
  "detail_steaming_teacup_tray",
  "detail_sleeping_pill_bottle",
  "detail_ceramic_tea_warmer",
  "detail_pendulum_clock",
  "detail_biscuit_tray",
  "detail_tape_recorder",
  "detail_neu_pole",
  "detail_neu_pole_down",
  "detail_neu_pole_shadow",
  "detail_lime_arrow",
  "detail_straw_sandals",
  "detail_meal_tray",
  "detail_rice_jar",
  "detail_low_chair",
  "detail_bamboo_fence",
  "detail_door_steps",
  "detail_house_back_wall",
  "detail_bare_footprints",
  "detail_smoke_crawling",
  "detail_landline_phone_base",
  "detail_ghost_hand_gentle_pat",
];
const VALID_FACINGS: FacingDirection[] = ["left", "right"];
const VALID_SLOTS: SlotId[] = [
  "far_left",
  "mid_left",
  "center",
  "mid_right",
  "far_right",
  "air_left",
  "air_center",
  "air_right",
];

export const VALID_CAMERA_SHOTS: CameraShotType[] = [
  "extreme_wide",
  "wide",
  "medium_wide",
  "medium",
  "close_up",
  "extreme_close_up",
  "dutch_tilt",
  "bust",
  "face",
  "eyes",
  "hands",
  "feet",
];
const SHOT_ALIASES: Record<string, CameraShotType> = {
  face_close_up: "face", close_up_face: "face", hand: "hands", hands_close_up: "hands", insert_hands: "hands", foot: "feet", eye: "eyes",
  medium_close_up: "bust", full: "wide", full_shot: "wide", long_shot: "wide",
};

export const VALID_CAMERA_MOTIONS: CameraMotionType[] = [
  "static",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "push_in",
  "pull_out",
  "follow_actor",
  "crash_zoom",
  "dolly_zoom",
  "arc",
  "drift",
];

export const VALID_CAMERA_FOLLOWS: CameraFollowStyle[] = ["smooth", "loose", "locked"];
export const VALID_CAMERA_LOOK_ROOMS: CameraLookRoom[] = ["auto", "front", "behind", "none"];
export const VALID_CAMERA_FOREGROUNDS: CameraForegroundType[] = [
  "none", "iron_bars", "door_gap", "window_frame", "leaves", "shoulder", "eyelids", "peephole", "binoculars",
];

export const VALID_CAMERA_SHAKES: CameraShakeIntensity[] = [
  "none",
  "subtle_handheld",
  "creepy_tremor",
  "heavy_jumpscare",
];

export const VALID_SCENE_PERSPECTIVES: ScenePerspective[] = [
  "side_stage",
  "pov_handheld",
  "tabletop_topdown",
];

export const VALID_POV_HAND_MODES: POVHandMode[] = [
  "right_hand",
  "left_hand",
  "two_hands",
  "steering_wheel",
];

export const VALID_POV_SLEEVE_STYLES: POVSleeveStyle[] = [
  "bare_arm",
  "tattered_tunic",
  "modern_casual",
  "doctor_coat",
  "ao_dai_ba_ba",
  "shrouded_cloak",
];

export const VALID_POV_HAND_MOTIONS: POVHandMotion[] = [
  "steady",
  "breathing_sway",
  "nervous_tremor",
  "raising_up",
];

export const VALID_TABLETOP_SURFACES: TabletopSurfaceId[] = [
  "old_wood_table",
  "tattered_cloth_table",
  "bamboo_mat",
  "hospital_metal_tray",
  "stone_altar",
  "surface_grocery_counter",
];

export const VALID_TABLETOP_PROPS: TabletopPropId[] = [
  "prop_mysterious_note",
  "prop_open_book",
  "prop_old_photo",
  "prop_candle_melted",
  "prop_incense_bowl",
  "prop_oil_lamp",
  "prop_smartphone",
  "prop_blood_knife",
  "prop_yellow_talisman",
  "prop_porcelain_bowl",
  "prop_vintage_radio",
  "prop_matchbox",
  "prop_blood_stain",
  "prop_betel_tray",
  "prop_hand_resting",
  "prop_brown_envelope",
  "prop_wooden_abacus",
  "prop_crooked_pinky_hands",
  "prop_black_ledger",
  "prop_purple_pen",
  "prop_green_oil_bottle",
  "prop_memorial_stone_plaque",
  "prop_electric_meter_notebook",
  "prop_power_cutoff_report",
  "prop_calendar_calculation_sheet",
  "prop_hand_drawn_alley_map",
  "prop_meter_dial_closeup",
  "prop_krama_bundle_topdown",
  "prop_meter_dial_05352_closeup",
  "prop_four_seal_clearance_order",
];

export const VALID_AMBIENT_SOUNDS: AmbientSoundId[] = [
  "none",
  "amb_eerie_drone",
  "amb_night_wind",
  "amb_rain_heavy",
  "amb_fluorescent_hum",
  "amb_swamp_night",
  "amb_countryside_day",
  "amb_city_day",
  "amb_stream",
  "amb_night_crickets",
  "amb_room_clock",
];

export const VALID_MUSIC: MusicId[] = [
  "none",
  "mus_warm",
  "mus_sad",
  "mus_wonder",
  "mus_mystery",
  "mus_chase",
  "mus_playful",
  "mus_dark",
  "mus_hope",
];

export const VALID_GENRES: FilmGenreId[] = ["horror", "drama", "fairy_tale", "detective", "comedy", "adventure"];

export const VALID_SOUND_EFFECTS: SoundEffectId[] = [
  "sfx_thunder_crack",
  "sfx_heartbeat_fast",
  "sfx_door_creak",
  "sfx_footstep_wood",
  "sfx_ritual_bell",
  "sfx_knife_slash",
  "sfx_glass_shatter",
  "sfx_water_splash",
  "sfx_ghost_whisper",
  "sfx_scream_terror",
  "sfx_wooden_knock",
  "sfx_phone_buzz",
  "sfx_clock_chime",
  "sfx_metal_clank",
  "sfx_shock_sting",
];

/** Cách gọi khác mà AI hay viết */
const ACTION_ALIASES: Record<string, ActorActionId> = {
  typing: "type", writing: "write", reading: "read", stand: "stand_up", standing: "stand_up", sit: "sit_down", sitting: "sit_down",
  squat: "crouch", squatting: "crouch", kneeling: "kneel", walking: "walk", walk_to: "walk", running: "run", run_to: "run", step_back: "back_away",
  cry: "sob", weep: "sob", inhale: "sigh", surprised: "startle", shout: "scream", yell: "scream", shriek: "scream", screaming: "scream", tiptoe: "sneak", creep: "sneak", whispering: "talk_low", hit_table: "slam", hug_knees: "hug_self", cover_mouth_shock: "cover_mouth", open: "open_door", take_picture: "take_photo", photograph: "take_photo", smoking: "smoke", listen_in: "listen", look: "look_at", stare: "look_at",
  look_behind: "look_back", turn_around: "turn", reaching: "reach", crying: "cover_face", shivering: "shiver", tremble: "shiver",
  pointing: "point", talking: "talk", whisper: "talk_low", stop: "freeze", pause: "freeze", collapse: "fall", holding: "raise",
};

/**
 * Rigorous validator and self-healing normalizer for DirectorSceneScript JSON
 * Guarantees that minor LLM quirks (e.g. missing facing, motion: null, out-of-range fog)
 * are cleanly sanitized and auto-repaired so valid, glitch-free scenes are always produced.
 *
 * `warnings` kể lại từng món trong JSON mà công cụ không có và đã bỏ hoặc thay bằng món khác,
 * để người làm phim biết hình sẽ khác với JSON ở chỗ nào.
 */
export function validateDirectorScript(script: any): {
  valid: boolean;
  errors: string[];
  warnings: string[];
  normalized?: DirectorSceneScript;
} {
  if (!script || typeof script !== "object") {
    return { valid: false, errors: ["Script phải là một JSON Object hợp lệ"], warnings: [] };
  }

  const warnings: string[] = [];
  const warn = (message: string) => {
    if (!warnings.includes(message)) warnings.push(message);
  };
  /** Ghi lại khi JSON có điền giá trị nhưng công cụ không có giá trị đó */
  const checkKnown = (what: string, raw: unknown, known: readonly string[], result: string) => {
    if (raw === undefined || raw === null || raw === "" || raw === "none") return;
    if (!known.includes(raw as string)) warn(`${what} "${String(raw)}" không có trong công cụ, ${result}`);
  };

  // 1. Scene ID, Title & Duration
  const scene_id =
    script.scene_id && typeof script.scene_id === "string"
      ? script.scene_id.trim()
      : `scene_ai_${Date.now().toString().slice(-6)}`;

  const title =
    script.title && typeof script.title === "string"
      ? script.title.trim()
      : "Phân Cảnh Hoạt Hình";

  const rawDuration = Number(script.duration_sec);
  const duration_sec =
    !isNaN(rawDuration) && rawDuration >= 1 && rawDuration <= 60
      ? Math.round(rawDuration)
      : 6;

  // Mốc giờ ghi bằng chữ ("onWords") đổi ra giây trước khi đọc các phần còn lại
  script = tidyCar({ ...script }, warn, checkKnown);
  resolveOnWords(script, duration_sec).forEach((words) => warn(`Không tìm thấy "${words}" trong lời kể của cảnh (onWords), nên không canh được giờ`));

  // 2. Theme
  const theme: ThemeId = VALID_THEMES.includes(script.theme)
    ? script.theme
    : "rural_graveyard";
  checkKnown("Bối cảnh", script.theme, VALID_THEMES, `đã thay bằng "${theme}"`);

  // 3. Lighting
  const lightingRaw = script.lighting && typeof script.lighting === "object" ? script.lighting : {};
  const sky_preset: SkyPresetId = VALID_SKY_PRESETS.includes(lightingRaw.sky_preset)
    ? lightingRaw.sky_preset
    : (theme === "modern_indoor" || theme === "vehicle_interior" ? "flickering_fluorescent" : theme === "thatched_house_interior" ? "dim_indoor_night" : "foggy_night");

  checkKnown("Bầu trời", lightingRaw.sky_preset, VALID_SKY_PRESETS, `đã thay bằng "${sky_preset}"`);

  const rawWeather = script.weather || lightingRaw.weather;
  checkKnown("Thời tiết", rawWeather, VALID_WEATHER_EFFECTS, "đã bỏ");
  const weather: WeatherEffectId = VALID_WEATHER_EFFECTS.includes(rawWeather)
    ? rawWeather
    : (sky_preset === "stormy_dark" ? "storm_thunder" : "none");

  const rawFog =
    lightingRaw.fog_density !== undefined && lightingRaw.fog_density !== null
      ? Number(lightingRaw.fog_density)
      : undefined;
  const fog_density =
    rawFog !== undefined && !isNaN(rawFog)
      ? Math.min(1, Math.max(0, rawFog))
      : (weather === "haunted_mist" ? 0.65 : sky_preset === "foggy_night" ? 0.35 : 0.0);
  const thunder_flash = Boolean(lightingRaw.thunder_flash || weather === "storm_thunder");
  const ambient_tint = lightingRaw.ambient_tint;
  checkKnown("Nơi chốn", script.place, VALID_PLACES, "công cụ sẽ tự chọn nơi hợp nhất");
  checkKnown("Tông màu", script.tone, VALID_TONES, "đã bỏ");
  checkKnown("Luồng sáng", lightingRaw.key_light, VALID_KEY_LIGHTS, "công cụ sẽ tự chọn theo nơi chốn");

  // 4. Environment Items (Structures)
  const environment_items: DirectorSceneScript["environment_items"] = [];
  if (Array.isArray(script.environment_items)) {
    script.environment_items.forEach((item: any) => {
      if (!item || typeof item !== "object") return;
      if (item.asset_id === "old_apartment_gate") {
        item.asset_id = "structure_old_apartment_gate";
      }
      if (item.asset_id === "wooden_sampan") {
        item.asset_id = "structure_wooden_sampan";
      }
      if (item.asset_id === "monkey_bridge") {
        item.asset_id = "structure_monkey_bridge";
      }
      if (item.asset_id === "wooden_chair" || item.asset_id === "chair") {
        item.asset_id = "structure_wooden_chair";
      }
      if (item.asset_id === "wooden_bed" || item.asset_id === "bed") {
        item.asset_id = "structure_wooden_bed";
      }
      if (item.asset_id === "small_wooden_table" || item.asset_id === "wooden_table" || item.asset_id === "table") {
        item.asset_id = "structure_small_wooden_table";
      }
      if (item.asset_id === "wooden_window" || item.asset_id === "window" || item.asset_id === "country_window") {
        item.asset_id = "structure_wooden_window";
      }
      if (item.asset_id === "hammock" || item.asset_id === "wooden_hammock" || item.asset_id === "bamboo_hammock") {
        item.asset_id = "structure_hammock";
      }
      if (!VALID_STRUCTURES.includes(item.asset_id)) {
        warn(`Công trình "${item.asset_id}" không có trong công cụ, đã bỏ khỏi cảnh`);
        return;
      }

      const structId = item.asset_id as StructureId;
      const rule = STRUCTURE_RULES[structId];
      let rawSlot = typeof item.slot === "string" ? item.slot.trim().replace(/^ground_/, "").replace(/^air_slot_/, "air_") : "center";
      let slot: GroundSlotId = rawSlot as GroundSlotId;
      let nudge = 0;
      if (!rule.allowedSlots.includes(slot)) {
        const wanted = slot;
        // Chuyển sang ô gần nhất, và vẫn lệch về phía JSON muốn: cửa ghi ở mép phải thì không nhảy sang bên trái phòng
        const from = getSlotCoordinates(VALID_SLOTS.includes(wanted) ? wanted : "center").x;
        slot = (findNearestAllowedSlot(from, 800, rule.allowedSlots).slot.id as GroundSlotId) || "center";
        nudge = Math.max(-220, Math.min(220, from - getSlotCoordinates(slot).x));
        warn(`Công trình "${structId}" không đặt được ở "${wanted}", đã chuyển sang "${slot}"`);
      }

      const isShaking = Boolean(item.isShaking || item.shaking);
      environment_items.push({
        asset_id: structId,
        slot,
        offsetX: (Number(item.offsetX) || 0) + nudge,
        offsetY: Number(item.offsetY) || 0,
        scale: Number(item.scale) || 1,
        ...(item.facing === "left" || item.facing === "right" ? { facing: item.facing } : {}),
        ...(isShaking ? { isShaking: true } : {}),
        ...(item.by_hand === true ? { by_hand: true } : {}),
        ...(structId === "bus_interior" && item.driver === "none" ? { driver: "none" as const } : {}),
        ...(item.zIndex !== undefined && !isNaN(Number(item.zIndex)) ? { zIndex: Number(item.zIndex) } : {}),
      });
    });
  }

  // 5. Actors with Self-Healing (facing, motion, pose compatibility)
  const rawActors = Array.isArray(script.actors) ? script.actors : [];
  const actors: DirectorSceneScript["actors"] = [];

  rawActors.forEach((actor: any, idx: number) => {
    if (!actor || typeof actor !== "object") return;

    const id = actor.id && typeof actor.id === "string" ? actor.id.trim() : `actor_${idx + 1}`;
    const base: CharacterBaseId = VALID_BASES.includes(actor.base) ? actor.base : "male_adult";
    let rawCostume = actor.costume;
    if (rawCostume === "funeral_white" || rawCostume === "mourning_white" || rawCostume === "white_mourning") {
      rawCostume = "outfit_funeral_white";
    }
    const costume: CostumeId = VALID_COSTUMES.includes(rawCostume)
      ? rawCostume
      : getDefaultCostumeForBase(base);
    const face: CharacterFaceId = VALID_FACES.includes(actor.face) ? actor.face : "face_calm";
    const who = `Nhân vật "${id}"`;
    checkKnown(`${who}: dáng người`, actor.base, VALID_BASES, `đã thay bằng "${base}"`);
    checkKnown(`${who}: trang phục`, rawCostume, VALID_COSTUMES, `đã thay bằng "${costume}"`);
    checkKnown(`${who}: nét mặt`, actor.face, VALID_FACES, `đã thay bằng "${face}"`);
    const facialAction: FacialActionId | undefined = VALID_FACIAL_ACTIONS.includes(actor.facialAction)
      ? actor.facialAction
      : undefined;
    const speaks: { atSec: number; lastsSec: number }[] = (Array.isArray(actor.speaks) ? actor.speaks : [])
      .map((x: any) => ({ atSec: Number(x?.atSec), lastsSec: Number(x?.lastsSec) }))
      .filter((x: { atSec: number; lastsSec: number }) => x.atSec >= 0 && x.lastsSec > 0);
    let rawPose = actor.pose;
    if (rawPose === "pose_idle" || rawPose === "idle" || rawPose === "standing") {
      rawPose = "pose_standing";
    }
    const pose: CharacterPoseId = VALID_POSES.includes(rawPose) ? rawPose : "pose_standing";
    checkKnown(`${who}: tư thế`, rawPose, VALID_POSES, "đã cho đứng yên");

    const actorRule = getAllowedSlotsForActor({ base, pose });

    // Slot healing: ensure slot matches pose allowed area
    let rawSlot = typeof actor.slot === "string" ? actor.slot.trim().replace(/^ground_/, "").replace(/^air_slot_/, "air_") : "center";
    let slot: SlotId = rawSlot as SlotId;
    if (!VALID_SLOTS.includes(slot) || !isSlotAllowed(slot, actorRule.allowedSlots)) {
      const fallbackInitialSlot = isAirPose(pose) ? "air_center" : "center";
      const curCoord = getSlotCoordinates(VALID_SLOTS.includes(slot) ? slot : fallbackInitialSlot);
      const nearest = findNearestAllowedSlot(curCoord.x, curCoord.y, actorRule.allowedSlots);
      if (actor.slot) warn(`${who} không đứng được ở "${slot}" với tư thế "${pose}", đã chuyển sang "${nearest.slot.id}"`);
      slot = nearest.slot.id;
    }

    const name = typeof actor.name === "string" && actor.name.trim() ? actor.name.trim() : undefined;
    let interact_with: StructureId | "none" | null | undefined = undefined;
    if (actor.interact_with && actor.interact_with !== "none" && VALID_STRUCTURES.includes(actor.interact_with as StructureId)) {
      interact_with = actor.interact_with as StructureId;
    }

    const offsetX = Number(actor.offsetX) || 0;
    let offsetY = supportsVerticalOffset(pose, interact_with) ? (Number(actor.offsetY) || 0) : 0;

    // Auto-heal offsetY if interact_with is specified but offsetY was omitted or 0
    if (interact_with && offsetY === 0) {
      if (
        (interact_with === "structure_wooden_bed" ||
          interact_with === "structure_bamboo_bed_net" ||
          interact_with === "hospital_operating_bed" ||
          interact_with === "structure_hospital_ward_bed") &&
        (pose === "pose_lying_down" || pose === "pose_sitting_bed")
      ) {
        offsetY = -80;
      } else if (interact_with === "structure_hammock" && pose === "pose_lying_hammock") {
        offsetY = -60;
      } else if (interact_with === "structure_wooden_stairs") {
        // When docked on stairs without active motion, default to upper landing platform
        offsetY = -180;
      } else if (interact_with === "structure_monkey_bridge") {
        offsetY = -115;
      } else if (interact_with === "broken_wooden_bridge") {
        offsetY = -110;
      }
    }
    // Auto-heal missing structure_hammock whenever an actor uses pose_lying_hammock
    if (pose === "pose_lying_hammock") {
      if (offsetY === 0) offsetY = -60;
      if (!environment_items.some((e) => e.asset_id === "structure_hammock" && e.slot === slot)) {
        environment_items.push({
          asset_id: "structure_hammock",
          slot: slot as GroundSlotId,
          offsetX,
          offsetY: 0,
          scale: 1,
        });
      }
    }

    const scale = Number(actor.scale) || 1;
    const opacity = actor.opacity !== undefined ? Math.min(1, Math.max(0, Number(actor.opacity))) : 1;

    let rawHeldItem = actor.heldItem;
    if (rawHeldItem === "oil_lamp" || rawHeldItem === "handheld_oil_lamp" || rawHeldItem === "item_handheld_oil_lamp") {
      rawHeldItem = "item_oil_lamp";
    }
    const heldItem: HeldItemId = VALID_HELD_ITEMS.includes(rawHeldItem) ? rawHeldItem : "none";
    checkKnown(`${who}: đồ cầm tay`, rawHeldItem, VALID_HELD_ITEMS, "đã để tay không");
    checkKnown(`${who}: đồ trên vai`, actor.shoulderItem, VALID_SHOULDER_ITEMS, "đã bỏ");
    checkKnown(`${who}: đồ trên đầu`, actor.headItem, VALID_HEAD_ITEMS, "đã bỏ");
    checkKnown(`${who}: đồ ở chân`, actor.legItem, VALID_LEG_ITEMS, "đã bỏ");
    const heldHand: HeldHand = VALID_HELD_HANDS.includes(actor.heldHand) ? actor.heldHand : "right";

    const shoulderItem: ShoulderItemId = VALID_SHOULDER_ITEMS.includes(actor.shoulderItem)
      ? actor.shoulderItem
      : "none";
    const headItem: HeadItemId = VALID_HEAD_ITEMS.includes(actor.headItem)
      ? actor.headItem
      : "none";
    const legItem: LegItemId = VALID_LEG_ITEMS.includes(actor.legItem)
      ? actor.legItem
      : "none";

    // Motion healing: drop motion if null, false, empty object, or invalid
    let motion: DirectorSceneScript["actors"][0]["motion"] = undefined;
    const rawMotion = actor.motion;
    const rawTargetSlot = rawMotion && typeof rawMotion.targetSlot === "string"
      ? rawMotion.targetSlot.trim().replace(/^ground_/, "").replace(/^air_slot_/, "air_")
      : "";
    const rawTargetOffsetX = Number(rawMotion?.targetOffsetX) || 0;
    const rawTargetOffsetY = Number(rawMotion?.targetOffsetY) || 0;
    const isMovingSameSlot = rawTargetSlot === slot && (rawTargetOffsetX !== offsetX || rawTargetOffsetY !== offsetY);
    if (rawTargetSlot && !VALID_SLOTS.includes(rawTargetSlot as SlotId)) {
      warn(`${who}: chỗ đi tới "${rawTargetSlot}" không có trong công cụ, nhân vật sẽ đứng yên`);
    }
    checkKnown(`${who}: tư thế khi di chuyển`, rawMotion?.movingPose, VALID_POSES, "đã thay bằng đi bộ");
    if (
      rawMotion &&
      typeof rawMotion === "object" &&
      rawMotion !== null &&
      !Array.isArray(rawMotion) &&
      rawTargetSlot &&
      VALID_SLOTS.includes(rawTargetSlot as SlotId) &&
      (rawTargetSlot !== slot || isMovingSameSlot)
    ) {
      let targetSlot: SlotId = rawTargetSlot as SlotId;
      if (!isSlotAllowed(targetSlot, actorRule.allowedSlots)) {
        const curTargetCoord = getSlotCoordinates(targetSlot);
        const nearest = findNearestAllowedSlot(curTargetCoord.x, curTargetCoord.y, actorRule.allowedSlots);
        targetSlot = nearest.slot.id;
      }

      const easing = ["linear", "ease_in_out", "ease_in", "ease_out"].includes(rawMotion.easing)
        ? rawMotion.easing
        : "ease_in_out";

      const autoFaceTarget = rawMotion.autoFaceTarget !== false;
      const movingPose = VALID_POSES.includes(rawMotion.movingPose)
        ? rawMotion.movingPose
        : (isAirPose(pose) ? "pose_floating" : "pose_walking");

      const startTimeSec = Math.max(0, Number(rawMotion.startTimeSec) || 0);
      const endTimeSec = rawMotion.endTimeSec !== undefined
        ? Math.max(startTimeSec + 0.5, Number(rawMotion.endTimeSec) || duration_sec)
        : duration_sec;

      const targetOffsetX = rawTargetOffsetX;
      let targetOffsetY = (supportsVerticalOffset(pose, interact_with) || supportsVerticalOffset(movingPose, interact_with))
        ? rawTargetOffsetY
        : 0;

      // Auto-heal targetOffsetY if climbing stairs and targetOffsetY is not explicitly set
      if (
        targetOffsetY === 0 &&
        (interact_with === "structure_wooden_stairs" || movingPose === "pose_climbing_stairs")
      ) {
        targetOffsetY = -180;
      }

      motion = {
        targetSlot,
        targetOffsetX,
        targetOffsetY,
        startTimeSec,
        endTimeSec,
        easing,
        autoFaceTarget,
        movingPose,
        ...(movingPose === "pose_walking" && MOVES[rawMotion.gait as ActorActionId] ? { gait: rawMotion.gait } : {}),
        ...(VALID_POSES.includes(rawMotion.endPose) && isAirPose(rawMotion.endPose) === isAirPose(pose) ? { endPose: rawMotion.endPose } : {}),
      };
    }

    // Facing healing: auto-infer facing if undefined, null, or invalid
    let facing: FacingDirection;
    if (VALID_FACINGS.includes(actor.facing)) {
      facing = actor.facing;
    } else {
      if (motion) {
        const startX = getSlotCoordinates(slot).x + offsetX;
        const targetX = getSlotCoordinates(motion.targetSlot).x + (motion.targetOffsetX || 0);
        facing = targetX < startX ? "left" : "right";
      } else if (slot === "far_left" || slot === "mid_left") {
        facing = "right"; // Look inwards towards center
      } else if (slot === "far_right" || slot === "mid_right") {
        facing = "left"; // Look inwards towards center
      } else {
        facing = idx === 0 ? "right" : "left";
      }
    }

    // Diễn xuất theo mốc giờ. Bỏ trống hẳn thì công cụ tự cho vài cử động nhỏ
    let actions: ActorAction[] | undefined;
    if (Array.isArray(actor.actions)) {
      let cursor = 0.3;
      actions = [];
      for (const raw of actor.actions) {
        if (!raw || typeof raw !== "object") continue;
        const said = String(raw.do ?? raw.action ?? "").replace(/^(action|pose)_/, "");
        const doing = (ACTION_ALIASES[said] ?? said) as ActorActionId;
        if (!ACTION_IDS.includes(doing)) {
          warn(`${who}: động tác "${said}" không có trong công cụ, đã bỏ`);
          continue;
        }
        const seconds = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
        const atSec = Math.max(0, seconds(raw.atSec) ?? seconds(raw.startTimeSec) ?? cursor);
        if (atSec >= duration_sec) {
          warn(`${who}: động tác "${doing}" ở giây ${atSec} nằm sau khi cảnh đã hết, đã bỏ`);
          continue;
        }
        const mood = MOOD_IDS.includes(raw.mood) ? (raw.mood as MoodId) : undefined;
        checkKnown(`${who}: cảm xúc`, raw.mood, MOOD_IDS, "đã bỏ");
        if (doing === "feel" && !mood) continue;
        const on = typeof raw.on === "string" && raw.on.trim() ? raw.on.trim() : undefined;
        const lastsSec = seconds(raw.lastsSec) ?? seconds(raw.durationSec);
        const toSlot = typeof raw.toSlot === "string" ? raw.toSlot.trim() : undefined;
        if (MOVES[doing] && (!toSlot || !VALID_SLOTS.includes(toSlot) || getSlotType(toSlot) === "air")) {
          warn(`${who}: động tác "${doing}" cần toSlot là một chỗ trên mặt đất, đã bỏ`);
          continue;
        }
        const hold = VALID_HELD_ITEMS.includes(raw.hold) ? (raw.hold as HeldItemId) : undefined;
        checkKnown(`${who}: món đổi trên tay`, raw.hold, VALID_HELD_ITEMS, "đã bỏ");
        actions.push({
          do: doing,
          atSec,
          ...(lastsSec !== undefined && lastsSec > 0 ? { lastsSec: Math.max(0.2, lastsSec) } : {}),
          ...(MOVES[doing] ? { toSlot: toSlot as SlotId, toOffsetX: Number(raw.toOffsetX) || 0, ...(VALID_POSES.includes(raw.movingPose) && !isAirPose(raw.movingPose) ? { movingPose: raw.movingPose } : {}), ...(VALID_POSES.includes(raw.toPose) && !isAirPose(raw.toPose) ? { toPose: raw.toPose } : {}) } : {}),
          ...(VALID_FACINGS.includes(raw.facing) ? { facing: raw.facing as FacingDirection } : {}),
          ...(hold ? { hold } : {}),
          ...(mood ? { mood } : {}),
          ...(on ? { on } : {}),
          ...(raw.auto === true ? { auto: true } : {}),
        });
        cursor = atSec + (lastsSec ?? 1.4);
      }
      actions.sort((a, b) => a.atSec - b.atSec);
    }

    actors.push({
      id,
      ...(name ? { name } : {}),
      base,
      costume,
      face,
      ...(facialAction ? { facialAction } : {}),
      ...(speaks.length ? { speaks } : {}),
      pose,
      facing,
      ...(actor.view === "back" ? { view: "back" as const } : {}),
      ...(VALID_CAR_SEATS.includes(actor.car_seat) ? { car_seat: actor.car_seat } : {}),
      slot,
      offsetX,
      offsetY,
      ...(typeof actor.carried_by === "string" && actor.carried_by.trim() ? { carried_by: actor.carried_by.trim() } : {}),
      ...(interact_with ? { interact_with } : {}),
      scale,
      opacity,
      heldItem,
      heldHand,
      ...(shoulderItem !== "none" ? { shoulderItem } : {}),
      ...(headItem !== "none" ? { headItem } : {}),
      ...(legItem !== "none" ? { legItem } : {}),
      ...(actor.accentColor !== "none" && VALID_ACCENT_COLORS.includes(actor.accentColor)
        ? {
            accentColor: actor.accentColor as AccentColorId,
            ...(VALID_ACCENT_PARTS.includes(actor.accentPart) ? { accentPart: actor.accentPart as AccentPartId } : {}),
          }
        : {}),
      ...(motion ? { motion } : {}),
      ...(actions ? { actions } : {}),
      ...(MOOD_IDS.includes(actor.mood) ? { mood: actor.mood as MoodId } : {}),
      ...(actor.idle === "still" ? { idle: "still" as const } : {}),
      ...(actor.zIndex !== undefined && !isNaN(Number(actor.zIndex)) ? { zIndex: Number(actor.zIndex) } : {}),
    });
  });

  // Cõng: nối người được cõng với người cõng, thiếu thông tin nào suy ra được thì tự điền
  const carriers = actors.filter((a) => a.pose === "pose_piggyback_carry" || a.motion?.movingPose === "pose_piggyback_carry");
  actors.forEach((rider) => {
    if (rider.pose !== "pose_piggyback_ride" && !rider.carried_by) return;
    const carrier =
      actors.find((a) => a.id === rider.carried_by && a !== rider && !a.carried_by) ??
      (carriers.length === 1 && carriers[0] !== rider ? carriers[0] : undefined);
    if (!carrier) {
      delete rider.carried_by;
      if (rider.pose === "pose_piggyback_ride") rider.pose = "pose_standing";
      warn(`Nhân vật "${rider.id}" được cõng nhưng không rõ ai cõng (carried_by), đã cho đứng dưới đất`);
      return;
    }
    rider.carried_by = carrier.id;
    carrier.pose = "pose_piggyback_carry";
    carrier.view = undefined;
    if (carrier.motion) carrier.motion.movingPose = "pose_piggyback_carry";
  });
  attachCarriedActors(actors).forEach((a, i) => (actors[i] = a));
  settleHugs(actors, (s) => getSlotCoordinates(s).x).forEach((id) =>
    warn(`Nhân vật "${id}" dang tay ôm nhưng không có ai đứng gần`)
  );

  // JSON quên hẳn phần nhân vật thì thêm một người. Ghi rõ "actors": [] nghĩa là cảnh cố ý không có ai.
  if (actors.length === 0 && !Array.isArray(script.actors)) {
    warn("Cảnh không có phần nhân vật (actors), đã thêm một người đứng giữa khung");
    actors.push({
      id: "actor_main",
      base: "male_adult",
      costume: "outfit_tattered_tunic",
      face: "face_scared",
      pose: "pose_standing",
      facing: "right",
      slot: "center",
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      opacity: 1,
      heldItem: "none",
      heldHand: "right",
    });
  }

  // 6. Details with Self-Healing
  const details: NonNullable<DirectorSceneScript["details"]> = [];
  if (Array.isArray(script.details)) {
    script.details.forEach((dt: any, dIdx: number) => {
      if (!dt || typeof dt !== "object") return;
      if (!VALID_DETAILS.includes(dt.asset_id)) {
        warn(`Đồ vật "${dt.asset_id}" không có trong công cụ, đã bỏ khỏi cảnh`);
        return;
      }

      const detailId = dt.asset_id as DetailId;
      const rule = DETAIL_RULES[detailId];
      let rawSlot = typeof dt.slot === "string" ? dt.slot.trim().replace(/^ground_/, "").replace(/^air_slot_/, "air_") : "center";
      let slot: SlotId = rawSlot as SlotId;
      if (!VALID_SLOTS.includes(slot) || !isSlotAllowed(slot, rule.allowedSlots)) {
        const wanted = slot;
        slot = rule.allowedSlots[0] || "center";
        if (dt.slot) warn(`Đồ vật "${detailId}" không đặt được ở "${wanted}", đã chuyển sang "${slot}"`);
      }

      details.push({
        id: dt.id && typeof dt.id === "string" ? dt.id.trim() : `detail_${dIdx + 1}`,
        asset_id: detailId,
        slot,
        offsetX: Number(dt.offsetX) || 0,
        offsetY: Number(dt.offsetY) || 0,
        scale: Number(dt.scale) || 1,
        ...(dt.by_hand === true ? { by_hand: true } : {}),
        ...(dt.zIndex !== undefined && !isNaN(Number(dt.zIndex)) ? { zIndex: Number(dt.zIndex) } : {}),
      });
    });
  }

  const dialogue = typeof script.dialogue === "string" ? script.dialogue.trim() : "";
  const narrative_note = typeof script.narrative_note === "string" ? script.narrative_note.trim() : "";

  const VALID_SUBTITLE_STYLES: SubtitleStyleId[] = [
    "auto",
    "blood_red",
    "smoky_grey",
    "emerald_phantom",
    "candle_amber",
    "cyan_fluorescent",
  ];
  const VALID_SUBTITLE_ANIMS: SubtitleAnimId[] = [
    "typewriter_fade",
    "word_by_word",
    "smooth_fade",
    "static",
  ];

  const subtitle_style = VALID_SUBTITLE_STYLES.includes(script.subtitle_style)
    ? script.subtitle_style
    : undefined;
  const subtitle_anim = VALID_SUBTITLE_ANIMS.includes(script.subtitle_anim)
    ? script.subtitle_anim
    : undefined;

  // 7. Camera Configuration with Self-Healing (supports single-shot & multi-shot keyframes)
  const sanitizeCameraMotion = (
    rawMot: any,
    defaultStartSec: number,
    defaultEndSec: number
  ): CameraMotionConfig | undefined => {
    if (!rawMot || typeof rawMot !== "object" || !VALID_CAMERA_MOTIONS.includes(rawMot.type)) {
      return undefined;
    }
    const easing: EasingType =
      rawMot.easing === "linear" ||
      rawMot.easing === "ease_in" ||
      rawMot.easing === "ease_out" ||
      rawMot.easing === "ease_in_out"
        ? rawMot.easing
        : "ease_in_out";
    return {
      type: rawMot.type as CameraMotionType,
      endShot: VALID_CAMERA_SHOTS.includes(rawMot.endShot) ? rawMot.endShot : undefined,
      endZoom: typeof rawMot.endZoom === "number" && !isNaN(rawMot.endZoom) ? Math.max(0.5, Math.min(MAX_ZOOM, rawMot.endZoom)) : undefined,
      endPanX: typeof rawMot.endPanX === "number" && !isNaN(rawMot.endPanX) ? rawMot.endPanX : undefined,
      endPanY: typeof rawMot.endPanY === "number" && !isNaN(rawMot.endPanY) ? rawMot.endPanY : undefined,
      endDutchAngle:
        typeof rawMot.endDutchAngle === "number" && !isNaN(rawMot.endDutchAngle)
          ? Math.max(-25, Math.min(25, rawMot.endDutchAngle))
          : undefined,
      startTimeSec:
        typeof rawMot.startTimeSec === "number" && !isNaN(rawMot.startTimeSec)
          ? Math.max(0, Math.min(duration_sec, rawMot.startTimeSec))
          : defaultStartSec,
      endTimeSec:
        typeof rawMot.endTimeSec === "number" && !isNaN(rawMot.endTimeSec)
          ? Math.max(0, Math.min(duration_sec, rawMot.endTimeSec))
          : defaultEndSec,
      easing,
    };
  };

  // Tên hợp lệ để lấy nét: id nhân vật, id đạo cụ, asset_id công trình
  const focusable = new Set<string>([
    "foreground", "background", "all",
    ...actors.map((a) => a.id),
    ...details.map((d) => d.id),
    ...environment_items.map((e) => e.asset_id),
  ]);
  const propIds = new Set<string>([...details.flatMap((d) => [d.id, d.asset_id]), ...environment_items.map((e) => e.asset_id)]);
  const sanitizeOperatorOptions = (raw: any): CameraOperatorOptions & CameraPropAim => {
    const out: CameraOperatorOptions & CameraPropAim = {};
    const num = (v: any, min: number, max: number): number | undefined =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : undefined;
    if (typeof raw.target_prop === "string" && raw.target_prop.trim()) {
      if (propIds.has(raw.target_prop.trim())) out.target_prop = raw.target_prop.trim();
      else warn(`Máy quay không tìm thấy món "${raw.target_prop}" trong cảnh (target_prop), đã bỏ`);
    }
    if (raw.angle === "low" || raw.angle === "high" || raw.angle === "eye") out.angle = raw.angle;
    if (VALID_CAMERA_FOLLOWS.includes(raw.follow)) out.follow = raw.follow;
    if (VALID_CAMERA_LOOK_ROOMS.includes(raw.look_room)) out.look_room = raw.look_room;

    const fg = typeof raw.foreground === "string" ? { type: raw.foreground } : raw.foreground;
    if (fg && VALID_CAMERA_FOREGROUNDS.includes(fg.type)) {
      out.foreground = {
        type: fg.type,
        ...(fg.side === "left" || fg.side === "right" ? { side: fg.side } : {}),
        ...(fg.type === "shoulder" && actors.some((a) => a.id === fg.actor_id) ? { actor_id: fg.actor_id } : {}),
      };
    }

    const fc = typeof raw.focus === "string" ? { on: raw.focus } : raw.focus;
    if (fc && focusable.has(fc.on)) {
      const shiftAtSec = num(fc.shiftAtSec, 0, duration_sec);
      const shiftDurationSec = num(fc.shiftDurationSec, 0.1, 4);
      const strength = num(fc.strength, 0.3, 2);
      out.focus = {
        on: fc.on,
        ...(focusable.has(fc.shift_to) && fc.shift_to !== fc.on ? { shift_to: fc.shift_to } : {}),
        ...(shiftAtSec !== undefined ? { shiftAtSec } : {}),
        ...(shiftDurationSec !== undefined ? { shiftDurationSec } : {}),
        ...(strength !== undefined ? { strength } : {}),
      };
    }

    const shakeAtSec = num(raw.shakeAtSec, 0, duration_sec);
    const shakeDurationSec = num(raw.shakeDurationSec, 0.2, duration_sec);
    if (shakeAtSec !== undefined) out.shakeAtSec = shakeAtSec;
    if (shakeDurationSec !== undefined) out.shakeDurationSec = shakeDurationSec;
    return out;
  };

  let camera: DirectorCameraConfig | undefined = undefined;
  if (script.camera && typeof script.camera === "object") {
    const rawCam = script.camera;
    const shotOf = (s: any) => SHOT_ALIASES[s] ?? s;
    const rawShotValid = VALID_CAMERA_SHOTS.includes(shotOf(rawCam.shot));
    let shot: CameraShotType = rawShotValid ? shotOf(rawCam.shot) : "wide";
    const target_slot = VALID_SLOTS.includes(rawCam.target_slot) ? rawCam.target_slot : undefined;
    const target_actor_id =
      typeof rawCam.target_actor_id === "string" && rawCam.target_actor_id.trim()
        ? rawCam.target_actor_id.trim()
        : undefined;

    const zoom =
      typeof rawCam.zoom === "number" && !isNaN(rawCam.zoom)
        ? Math.max(0.5, Math.min(MAX_ZOOM, rawCam.zoom))
        : undefined;
    const pan_x = typeof rawCam.pan_x === "number" && !isNaN(rawCam.pan_x) ? rawCam.pan_x : undefined;
    const pan_y = typeof rawCam.pan_y === "number" && !isNaN(rawCam.pan_y) ? rawCam.pan_y : undefined;
    const dutch_angle =
      typeof rawCam.dutch_angle === "number" && !isNaN(rawCam.dutch_angle)
        ? Math.max(-25, Math.min(25, rawCam.dutch_angle))
        : undefined;
    const shake = VALID_CAMERA_SHAKES.includes(rawCam.shake) ? rawCam.shake : undefined;
    const motion = sanitizeCameraMotion(rawCam.motion, 0, duration_sec);

    // Self-heal multi-shot camera keyframes (also gracefully accept `cuts` / `shots` alias from LLM)
    const rawKfList = Array.isArray(rawCam.keyframes)
      ? rawCam.keyframes
      : Array.isArray(rawCam.cuts)
      ? rawCam.cuts
      : Array.isArray(rawCam.shots)
      ? rawCam.shots
      : null;

    let keyframes: CameraKeyframe[] | undefined = undefined;
    if (rawKfList && rawKfList.length > 0) {
      const parsedKfs: CameraKeyframe[] = [];
      const maxStart = Math.max(0, duration_sec - 0.5);

      rawKfList.forEach((rawKf: any, kIdx: number) => {
        if (!rawKf || typeof rawKf !== "object") return;
        const kfShot: CameraShotType = VALID_CAMERA_SHOTS.includes(shotOf(rawKf.shot)) ? shotOf(rawKf.shot) : "wide";
        if (rawKf.shot && !VALID_CAMERA_SHOTS.includes(shotOf(rawKf.shot))) warn(`Cỡ cảnh "${String(rawKf.shot)}" không có trong công cụ, đã thay bằng "wide"`);
        if (["bust", "face", "eyes", "hands", "feet"].includes(kfShot) && !actors.some((a) => a.id === rawKf.target_actor_id)) warn(`Góc "${kfShot}" ở giây ${rawKf.startTimeSec ?? 0} chưa ghi đúng target_actor_id, máy sẽ ngắm người đầu tiên`);
        const rawTime = Number(rawKf.startTimeSec ?? rawKf.timeSec ?? rawKf.start_sec);
        const startTimeSec =
          !isNaN(rawTime)
            ? Math.round(Math.max(0, Math.min(maxStart, rawTime)) * 10) / 10
            : Math.round(((kIdx / rawKfList.length) * duration_sec) * 10) / 10;

        const transition: CameraTransitionType =
          ["smooth", "whip", "blink"].includes(rawKf.transition) ? rawKf.transition : "cut";
        const rawTransDur = Number(rawKf.transitionDurationSec);
        const transitionDurationSec =
          transition === "smooth" && !isNaN(rawTransDur)
            ? Math.max(0.2, Math.min(3.0, Math.round(rawTransDur * 10) / 10))
            : transition === "smooth"
            ? 1.0
            : undefined;
        const kfEasing: EasingType | undefined =
          transition === "smooth"
            ? rawKf.easing === "linear" ||
              rawKf.easing === "ease_in" ||
              rawKf.easing === "ease_out" ||
              rawKf.easing === "ease_in_out"
              ? rawKf.easing
              : "ease_in_out"
            : undefined;

        const kfTargetSlot = VALID_SLOTS.includes(rawKf.target_slot) ? rawKf.target_slot : undefined;
        const kfTargetActorId =
          typeof rawKf.target_actor_id === "string" && rawKf.target_actor_id.trim()
            ? rawKf.target_actor_id.trim()
            : undefined;
        const kfZoom =
          typeof rawKf.zoom === "number" && !isNaN(rawKf.zoom)
            ? Math.max(0.5, Math.min(MAX_ZOOM, rawKf.zoom))
            : undefined;
        const kfPanX = typeof rawKf.pan_x === "number" && !isNaN(rawKf.pan_x) ? rawKf.pan_x : undefined;
        const kfPanY = typeof rawKf.pan_y === "number" && !isNaN(rawKf.pan_y) ? rawKf.pan_y : undefined;
        const kfDutch =
          typeof rawKf.dutch_angle === "number" && !isNaN(rawKf.dutch_angle)
            ? Math.max(-25, Math.min(25, rawKf.dutch_angle))
            : undefined;
        const kfShake = VALID_CAMERA_SHAKES.includes(rawKf.shake) ? rawKf.shake : undefined;

        parsedKfs.push({
          startTimeSec,
          transition,
          ...(transitionDurationSec !== undefined ? { transitionDurationSec } : {}),
          ...(kfEasing ? { easing: kfEasing } : {}),
          shot: kfShot,
          ...(kfTargetSlot ? { target_slot: kfTargetSlot } : {}),
          ...(kfTargetActorId && !propIds.has(rawKf.target_prop) ? { target_actor_id: kfTargetActorId } : {}),
          ...(kfZoom !== undefined ? { zoom: kfZoom } : {}),
          ...(kfPanX !== undefined ? { pan_x: kfPanX } : {}),
          ...(kfPanY !== undefined ? { pan_y: kfPanY } : {}),
          ...(kfDutch !== undefined ? { dutch_angle: kfDutch } : {}),
          ...(kfShake ? { shake: kfShake } : {}),
          ...sanitizeOperatorOptions(rawKf),
          ...(VALID_CAR_VIEWS.includes(rawKf.car_view) ? { car_view: rawKf.car_view } : {}),
          ...(rawKf.auto === true ? { auto: true } : {}),
          ...(rawKf.motion ? { motion: rawKf.motion } : {}),
        });
      });

      if (parsedKfs.length > 0) {
        parsedKfs.sort((a, b) => a.startTimeSec - b.startTimeSec);

        // Guarantee keyframe[0] covers t = 0
        if (parsedKfs[0].startTimeSec > 0.2) {
          parsedKfs[0].startTimeSec = 0;
        } else {
          parsedKfs[0].startTimeSec = 0;
        }

        // Deduplicate overly close timestamps (< 0.4s apart)
        const deduped: CameraKeyframe[] = [];
        for (const kf of parsedKfs) {
          if (deduped.length === 0 || kf.startTimeSec - deduped[deduped.length - 1].startTimeSec >= 0.4) {
            deduped.push(kf);
          }
        }

        // Sanitize nested motion using each keyframe's actual [segStart, segEnd] window
        keyframes = deduped.map((kf, idx) => {
          const segStart = kf.startTimeSec;
          const segEnd = idx < deduped.length - 1 ? deduped[idx + 1].startTimeSec : duration_sec;
          const sanitizedMot = kf.motion ? sanitizeCameraMotion(kf.motion, segStart, segEnd) : undefined;
          return {
            ...kf,
            motion: sanitizedMot,
          };
        });

        // Keep top-level shot synced with first keyframe if top-level shot was not explicitly given
        if (!rawShotValid && keyframes.length > 0) {
          shot = keyframes[0].shot;
        }
      }
    }

    camera = {
      shot,
      target_slot,
      target_actor_id,
      zoom,
      pan_x,
      pan_y,
      dutch_angle,
      shake,
      motion,
      ...sanitizeOperatorOptions(rawCam),
      ...(keyframes && keyframes.length > 0 ? { keyframes } : {}),
    };
  }

  // Space Divider Normalization (Vách ngăn chia 2 không gian độc lập)
  let space_divider: SpaceDividerConfig | undefined = undefined;
  if (script.space_divider) {
    if (typeof script.space_divider === "string") {
      const slot = VALID_SLOTS.includes(script.space_divider as any)
        ? (script.space_divider as GroundSlotId)
        : "mid_left";
      space_divider = { enabled: true, slot, style: "wooden_pillar" };
    } else if (typeof script.space_divider === "boolean") {
      space_divider = script.space_divider
        ? { enabled: true, slot: "mid_left", style: "wooden_pillar" }
        : undefined;
    } else if (typeof script.space_divider === "object") {
      const raw = script.space_divider as any;
      if (raw.enabled !== false) {
        const slot = VALID_SLOTS.includes(raw.slot) ? raw.slot : "mid_left";
        const VALID_STYLES: SpaceDividerStyle[] = [
          "wooden_pillar",
          "bamboo_partition",
          "brick_wall",
          "black_silhouette",
        ];
        const style: SpaceDividerStyle = VALID_STYLES.includes(raw.style)
          ? raw.style
          : "wooden_pillar";
        space_divider = {
          enabled: true,
          slot,
          offsetX: Number(raw.offsetX) || 0,
          style,
          width: Number(raw.width) || 64,
          ...(typeof raw.label_left === "string" ? { label_left: raw.label_left.trim() } : {}),
          ...(typeof raw.label_right === "string" ? { label_right: raw.label_right.trim() } : {}),
        };
      }
    }
  }

  // Perspective Normalization ("side_stage" | "pov_handheld" | "tabletop_topdown")
  const perspective: ScenePerspective = VALID_SCENE_PERSPECTIVES.includes(script.perspective)
    ? script.perspective
    : "side_stage";

  // POV Config Normalization
  let pov_config: POVConfig | undefined = undefined;
  if (perspective === "pov_handheld" || (script.pov_config && typeof script.pov_config === "object")) {
    const rawPov = (script.pov_config || {}) as any;
    const held_item: HeldItemId = VALID_HELD_ITEMS.includes(rawPov.held_item)
      ? rawPov.held_item
      : "item_flashlight";
    checkKnown("Đồ cầm tay ở góc nhìn thứ nhất", rawPov.held_item, VALID_HELD_ITEMS, `đã thay bằng "${held_item}"`);
    const hand_mode: POVHandMode = VALID_POV_HAND_MODES.includes(rawPov.hand_mode)
      ? rawPov.hand_mode
      : held_item === "item_book" || held_item === "item_mysterious_note" || held_item === "item_offering_toys"
      ? "two_hands"
      : "right_hand";
    const sleeve_style: POVSleeveStyle = VALID_POV_SLEEVE_STYLES.includes(rawPov.sleeve_style)
      ? rawPov.sleeve_style
      : "modern_casual";
    const hand_motion: POVHandMotion = VALID_POV_HAND_MOTIONS.includes(rawPov.hand_motion)
      ? rawPov.hand_motion
      : "breathing_sway";
    const aim_x =
      typeof rawPov.aim_x === "number" && !isNaN(rawPov.aim_x)
        ? Math.max(120, Math.min(1800, rawPov.aim_x))
        : 960;
    const aim_y =
      typeof rawPov.aim_y === "number" && !isNaN(rawPov.aim_y)
        ? Math.max(80, Math.min(920, rawPov.aim_y))
        : 450;

    pov_config = {
      hand_mode,
      held_item,
      sleeve_style,
      hand_motion,
      ...(typeof rawPov.note_text === "string" && rawPov.note_text.trim()
        ? { note_text: rawPov.note_text.trim().slice(0, 120) }
        : {}),
      aim_x,
      aim_y,
      show_flashlight_beam: rawPov.show_flashlight_beam !== false,
    };
  }

  // Tabletop Config Normalization
  let tabletop_config: TabletopConfig | undefined = undefined;
  if (perspective === "tabletop_topdown" || (script.tabletop_config && typeof script.tabletop_config === "object")) {
    const rawTbl = (script.tabletop_config || {}) as any;
    const surface: TabletopSurfaceId = VALID_TABLETOP_SURFACES.includes(rawTbl.surface)
      ? rawTbl.surface
      : "old_wood_table";
    checkKnown("Mặt bàn", rawTbl.surface, VALID_TABLETOP_SURFACES, `đã thay bằng "${surface}"`);
    const rawProps = Array.isArray(rawTbl.props) ? rawTbl.props : [];
    rawProps.forEach((p: any) => checkKnown("Đồ trên bàn", p?.asset_id, VALID_TABLETOP_PROPS, "đã bỏ khỏi cảnh"));
    const props: TabletopPropConfig[] = rawProps
      .filter((p: any) => p && typeof p === "object" && VALID_TABLETOP_PROPS.includes(p.asset_id))
      .map((p: any, idx: number) => ({
        id: typeof p.id === "string" && p.id.trim() ? p.id.trim() : `tprop_${idx + 1}`,
        asset_id: p.asset_id,
        x: typeof p.x === "number" && !isNaN(p.x) ? Math.max(100, Math.min(1820, p.x)) : 960,
        y: typeof p.y === "number" && !isNaN(p.y) ? Math.max(100, Math.min(980, p.y)) : 540,
        rotation: typeof p.rotation === "number" && !isNaN(p.rotation) ? Math.max(-180, Math.min(180, p.rotation)) : 0,
        scale: typeof p.scale === "number" && !isNaN(p.scale) ? Math.max(0.5, Math.min(2.5, p.scale)) : 1,
        ...(typeof p.label === "string" && p.label.trim() ? { label: p.label.trim().slice(0, 100) } : {}),
        ...(typeof p.zIndex === "number" && !isNaN(p.zIndex) ? { zIndex: p.zIndex } : {}),
      }));

    const VALID_EDGE_HANDS = ["none", "left_resting", "right_resting", "both_resting"];
    const edge_hands = VALID_EDGE_HANDS.includes(rawTbl.edge_hands) ? rawTbl.edge_hands : "none";

    tabletop_config = {
      surface,
      props,
      ambient_lamp: rawTbl.ambient_lamp !== false,
      edge_hands,
    };
  }

  // `on` phải trỏ tới người hoặc món có thật trong cảnh
  const touchable = new Set<string>([...actors.map((a) => a.id), ...details.flatMap((d) => [d.id, d.asset_id]), ...environment_items.map((e) => e.asset_id)]);
  for (const a of actors) {
    a.actions = a.actions?.filter((x) => {
      if (!x.on || x.on === "none" || (x.on === "ground" && x.do === "put_down") || (touchable.has(x.on) && x.on !== a.id)) return true;
      warn(`Động tác "${x.do}" của "${a.id}" không tìm thấy "${x.on}" trong cảnh (on)`);
      delete x.on;
      return x.do !== "look_at";
    });
    if (!a.actions) delete a.actions;
  }

  // Sự kiện giữa cảnh (đèn, màn hình, cửa, đồ vật)
  const events: SceneEvent[] = [];
  if (Array.isArray(script.events)) {
    const targets = new Set<string>([
      ...actors.map((a) => a.id),
      ...details.flatMap((d) => [d.id, d.asset_id]),
      ...environment_items.map((e) => e.asset_id),
      ...(tabletop_config?.props ?? []).flatMap((p) => [p.id, p.asset_id]),
    ]);
    const roomWide: SceneEventId[] = ["lights_off", "lights_on", "flicker", "flash"];
    script.events.forEach((raw: any) => {
      if (!raw || typeof raw !== "object") return;
      const doing = raw.do as SceneEventId;
      if (!EVENT_IDS.includes(doing)) return warn(`Sự kiện "${String(raw.do)}" không có trong công cụ, đã bỏ`);
      const target = typeof raw.target === "string" && raw.target.trim() && raw.target !== "room" ? raw.target.trim() : undefined;
      if (target ? !targets.has(target) : !roomWide.includes(doing)) {
        return warn(`Sự kiện "${doing}" không tìm thấy "${target ?? "(chưa ghi target)"}" trong cảnh, đã bỏ`);
      }
      const atSec = Number(raw.atSec);
      const lastsSec = Number(raw.lastsSec);
      events.push({
        do: doing,
        atSec: Number.isFinite(atSec) ? Math.max(0, Math.min(duration_sec, atSec)) : 0,
        ...(raw.auto === true ? { auto: true } : {}),
        ...(lastsSec > 0 ? { lastsSec } : {}),
        ...(target ? { target } : {}),
        ...(doing === "screen" ? { state: SCREEN_STATES.includes(raw.state) ? raw.state : "static" } : {}),
        ...(doing === "move" ? { toOffsetX: Number(raw.toOffsetX) || 0, toOffsetY: Number(raw.toOffsetY) || 0 } : {}),
      });
    });
    events.sort((a, b) => a.atSec - b.atSec);
  }

  // Chữ trên hình
  const notes: SceneNote[] = (Array.isArray(script.notes) ? script.notes : []).flatMap((raw: any): SceneNote[] => {
    if (!raw || typeof raw !== "object" || typeof raw.text !== "string" || !raw.text.trim() || !["paper", "time", "shout"].includes(raw.kind)) {
      warn(`Chữ trên hình "${String(raw?.text ?? "")}" thiếu kind (paper, time, shout) hoặc text, đã bỏ`);
      return [];
    }
    const lines = (Array.isArray(raw.lines) ? raw.lines : []).filter((l: any) => typeof l === "string" && l.trim()).slice(0, 8).map((l: string) => l.trim().slice(0, 60));
    const lastsSec = Number(raw.lastsSec);
    return [{
      kind: raw.kind,
      text: raw.text.trim().slice(0, raw.kind === "shout" ? 42 : 24),
      atSec: Math.max(0, Math.min(duration_sec, Number(raw.atSec) || 0)),
      ...(lastsSec > 0 ? { lastsSec } : {}),
      ...(raw.kind === "paper" && lines.length ? { lines } : {}),
      ...(raw.kind === "paper" && Number.isInteger(raw.from) && raw.from > 1 ? { from: raw.from } : {}),
      ...(raw.kind === "paper" && raw.written === true ? { written: true } : {}),
      ...(["left", "center", "right"].includes(raw.side) ? { side: raw.side } : {}),
    }];
  });

  // Audio & SFX Normalization
  let audio: SceneAudioConfig | undefined = undefined;
  if (script.audio && typeof script.audio === "object") {
    const rawAudio = script.audio as any;
    const ambience: AmbientSoundId = VALID_AMBIENT_SOUNDS.includes(rawAudio.ambience)
      ? rawAudio.ambience
      : "none";
    const ambience_volume =
      typeof rawAudio.ambience_volume === "number" && !isNaN(rawAudio.ambience_volume)
        ? Math.max(0.0, Math.min(1.0, Math.round(rawAudio.ambience_volume * 100) / 100))
        : 0.6;
    const music: MusicId = VALID_MUSIC.includes(rawAudio.music) ? rawAudio.music : "none";
    const music_volume =
      typeof rawAudio.music_volume === "number" && !isNaN(rawAudio.music_volume)
        ? Math.max(0, Math.min(1, Math.round(rawAudio.music_volume * 100) / 100))
        : undefined;
    checkKnown("Tiếng nền", rawAudio.ambience, VALID_AMBIENT_SOUNDS, "cảnh sẽ không có tiếng nền");
    checkKnown("Nhạc nền", rawAudio.music, VALID_MUSIC, "cảnh sẽ không có nhạc");
    const rawSfx = Array.isArray(rawAudio.sfx) ? rawAudio.sfx : [];
    rawSfx.forEach((c: any) => checkKnown("Tiếng động", c?.id, VALID_SOUND_EFFECTS, "đã bỏ"));
    const sfx: AudioSfxCue[] = rawSfx
      .filter((c: any) => c && typeof c === "object" && VALID_SOUND_EFFECTS.includes(c.id))
      .map((c: any) => {
        const atTimeSec =
          typeof c.atTimeSec === "number" && !isNaN(c.atTimeSec)
            ? Math.max(0, Math.min(duration_sec - 0.1, Math.round(c.atTimeSec * 100) / 100))
            : 0;
        const maxRemaining = Math.max(0.05, duration_sec - atTimeSec);
        const durationSec =
          typeof c.durationSec === "number" && !isNaN(c.durationSec) && c.durationSec > 0
            ? Math.max(0.05, Math.min(maxRemaining, Math.round(c.durationSec * 100) / 100))
            : undefined;
        return {
          id: c.id as SoundEffectId,
          atTimeSec,
          ...(durationSec !== undefined ? { durationSec } : {}),
          volume:
            typeof c.volume === "number" && !isNaN(c.volume)
              ? Math.max(0.05, Math.min(1.5, Math.round(c.volume * 100) / 100))
              : 1.0,
          ...(c.auto === true ? { auto: true } : {}),
        };
      })
      .sort((a: AudioSfxCue, b: AudioSfxCue) => a.atTimeSec - b.atTimeSec);

    if (ambience !== "none" || music !== "none" || sfx.length > 0 || script.audio?.voiceFx || script.audio?.tensionRiser !== undefined) {
      audio = {
        ambience,
        ambience_volume,
        ...(music !== "none" ? { music, ...(music_volume !== undefined ? { music_volume } : {}), ...(rawAudio.auto_music?.to === music && VALID_MUSIC.includes(rawAudio.auto_music.from) ? { auto_music: { from: rawAudio.auto_music.from, to: music } } : {}) } : {}),
        ...(sfx.length > 0 ? { sfx } : {}),
        ...(script.audio?.voiceFx ? { voiceFx: script.audio.voiceFx } : {}),
        ...(script.audio?.tensionRiser !== undefined ? { tensionRiser: Boolean(script.audio.tensionRiser) } : {}),
        ...(script.audio?.suddenSilenceBeforeSfx !== undefined
          ? { suddenSilenceBeforeSfx: Boolean(script.audio.suddenSilenceBeforeSfx) }
          : {}),
      };
    }
  }

  const outside = readOutside(script.outside, dialogue ?? "", VALID_STRUCTURES, warn);
  const car = readCar(script.car, duration_sec, checkKnown);
  const normalized: DirectorSceneScript = {
    scene_id,
    ...(VALID_GENRES.includes(script.genre) ? { genre: script.genre } : {}),
    title,
    ...(script.transitionIn ? { transitionIn: script.transitionIn } : {}),
    duration_sec,
    ...(script.artStyle === "classic" || script.artStyle === "silhouette" ? { artStyle: script.artStyle } : {}),
    ...(perspective !== "side_stage" ? { perspective } : {}),
    theme,
    ...(VALID_PLACES.includes(script.place) ? { place: script.place } : {}),
    ...(car ? { car } : {}),
    ...(outside ? { outside } : {}),
    ...(VALID_TONES.includes(script.tone) ? { tone: script.tone } : {}),
    weather,
    lighting: {
      sky_preset,
      fog_density,
      thunder_flash,
      ambient_tint,
      weather,
      ...(VALID_KEY_LIGHTS.includes(lightingRaw.key_light) ? { key_light: lightingRaw.key_light } : {}),
      ...(lightingRaw.key_side === "left" || lightingRaw.key_side === "right" ? { key_side: lightingRaw.key_side } : {}),
    },
    camera,
    environment_items,
    actors,
    details,
    ...(events.length ? { events } : {}),
    ...(notes.length ? { notes } : {}),
    ...(space_divider ? { space_divider } : {}),
    ...(pov_config ? { pov_config } : {}),
    ...(tabletop_config ? { tabletop_config } : {}),
    ...(audio ? { audio } : {}),
    dialogue,
    subtitle_style,
    subtitle_anim,
    narrative_note,
    ...(typeof script.narrator_id === "string" && script.narrator_id ? { narrator_id: script.narrator_id } : {}),
    ...(Array.isArray(script.by_hand) && script.by_hand.length ? { by_hand: script.by_hand.filter((m: unknown) => typeof m === "string") } : {}),
  };

  if (normalized.place === "car") carNotes(normalized).forEach(warn);
  return { valid: true, errors: [], warnings, normalized };
}

const CAR_PLACE_ALIASES: Record<string, string> = { taxi: "car", car_interior: "car", inside_car: "car", private_car: "car", bus: "vehicle", bus_interior: "vehicle", coach: "vehicle", train: "vehicle" };
const CAR_SEAT_ALIASES: Record<string, string> = { driver_seat: "driver", passenger: "front", front_passenger: "front", front_right: "front", front_left: "driver", rear: "back", back_seat: "back", rear_left: "back_left", rear_middle: "back_middle", back_center: "back_middle", rear_center: "back_middle", rear_right: "back_right" };
const CAR_VIEW_ALIASES: Record<string, string> = { windshield: "front", back: "road", rear: "road", rearview: "mirror", rear_view: "mirror", rearview_mirror: "mirror" };

/** Cảnh trong ô tô ghi chưa đúng hẳn: nhận tên gần đúng, và cảnh đã có ghế hay góc nhìn ô tô thì chắc chắn là ở trong ô tô */
function tidyCar(script: any, warn: (message: string) => void, checkKnown: (what: string, value: unknown, known: readonly string[], then: string) => void): any {
  const isObject = (v: any) => v && typeof v === "object" && !Array.isArray(v);
  const other = (v: any, names: Record<string, string>) => (typeof v === "string" && Object.hasOwn(names, v) ? names[v] : v);
  script.place = other(script.place, CAR_PLACE_ALIASES);

  const viewed = (k: any) => (isObject(k) && k.car_view !== undefined ? { ...k, car_view: other(k.car_view, CAR_VIEW_ALIASES) } : k);
  if (Array.isArray(script.actors)) script.actors = script.actors.map((a: any) => (isObject(a) && a.car_seat !== undefined ? { ...a, car_seat: other(a.car_seat, CAR_SEAT_ALIASES) } : a));
  if (isObject(script.camera)) {
    script.camera = viewed(script.camera);
    for (const list of ["keyframes", "cuts", "shots"]) if (Array.isArray(script.camera[list])) script.camera[list] = script.camera[list].map(viewed);
  }
  const seats = (Array.isArray(script.actors) ? script.actors : []).map((a: any) => a?.car_seat);
  const cam = isObject(script.camera) ? script.camera : {};
  const views = [cam, ...([cam.keyframes, cam.cuts, cam.shots].find(Array.isArray) ?? [])].map((k: any) => k?.car_view);

  const cockpit = Array.isArray(script.environment_items) && script.environment_items.some((e: any) => e?.asset_id === "bus_interior");
  const known = seats.some((s: any) => VALID_CAR_SEATS.includes(s)) || views.some((v: any) => VALID_CAR_VIEWS.includes(v));
  if (known && !cockpit && (!script.place || script.place === "vehicle")) {
    if (script.place) warn('Cảnh ghi nơi chốn "vehicle" nhưng có ghế hoặc góc nhìn của ô tô, đã đổi thành trong ô tô');
    script.place = "car";
  }
  if (script.place !== "car") return script;

  script.theme = "vehicle_interior";
  seats.forEach((s: any) => checkKnown("Ghế trong ô tô", s, VALID_CAR_SEATS, "công cụ tự xếp chỗ"));
  views.forEach((v: any) => checkKnown("Góc nhìn trong ô tô", v, VALID_CAR_VIEWS, "công cụ tự chọn góc"));
  // Ghi một góc cho cả cảnh thay vì cho từng cú máy
  if (VALID_CAR_VIEWS.includes(cam.car_view) && !script.car?.view) script.car = { ...(isObject(script.car) ? script.car : {}), view: cam.car_view };
  return script;
}

/** Mục "car" của cảnh trong ô tô. Tên nào công cụ không có thì báo rồi bỏ, phần bỏ trống để car.ts tự suy từ lời kể */
function readCar(raw: any, duration: number, checkKnown: (what: string, value: any, known: readonly string[], then: string) => void): CarConfig | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  checkKnown("Góc nhìn trong ô tô", raw.view, VALID_CAR_VIEWS, "công cụ tự chọn góc");
  checkKnown("Đường xe chạy qua", raw.scenery, VALID_CAR_SCENERIES, "công cụ tự chọn");
  const events = (Array.isArray(raw.events) ? raw.events : []).flatMap((e: any) => {
    if (!e || typeof e !== "object") return [];
    checkKnown("Tình huống trong ô tô", e.do, VALID_CAR_EVENTS, "đã bỏ");
    if (!VALID_CAR_EVENTS.includes(e.do)) return [];
    const lasts = Number(e.lastsSec);
    return [{ do: e.do, atSec: Math.max(0, Math.min(duration, Number(e.atSec) || 0)), ...(lasts > 0 ? { lastsSec: Math.max(0.3, lasts) } : {}) }];
  });
  return {
    ...(VALID_CAR_VIEWS.includes(raw.view) ? { view: raw.view } : {}),
    ...(raw.kind === "taxi" || raw.kind === "private" ? { kind: raw.kind } : {}),
    ...(typeof raw.moving === "boolean" ? { moving: raw.moving } : {}),
    ...(VALID_CAR_SCENERIES.includes(raw.scenery) ? { scenery: raw.scenery } : {}),
    ...(typeof raw.driverless === "boolean" ? { driverless: raw.driverless } : {}),
    // Ghi "events": [] nghĩa là cố ý không có tình huống nào, không suy từ lời kể nữa
    ...(Array.isArray(raw.events) ? { events } : {}),
  };
}
