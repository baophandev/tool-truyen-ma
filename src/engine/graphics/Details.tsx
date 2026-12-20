import React from "react";
import type { DetailId } from "../types";
import { COLOR_PALETTE } from "../constants";

interface DetailRendererProps {
  id: DetailId;
  scale?: number;
  showAnchor?: boolean;
}

export const DetailRenderer: React.FC<DetailRendererProps> = ({
  id,
  scale = 1,
  showAnchor = false,
}) => {
  return (
    <g className={`detail-${id}`} transform={`scale(${scale})`}>
      {id === "detail_black_crow" && <BlackCrow />}
      {id === "detail_will_o_wisp" && <WillOWisp />}
      {id === "detail_blood_lantern" && <BloodLantern />}
      {id === "detail_incense_bowl" && <IncenseBowl />}
      {id === "detail_skull_pile" && <SkullPile />}
      {id === "detail_hanging_talisman" && <HangingTalisman />}
      {id === "detail_iv_drip_stand" && <IvDripStand />}
      {id === "detail_shopping_cart" && <ShoppingCart />}
      {id === "detail_surveillance_camera" && <SurveillanceCamera />}
      {id === "detail_flickering_ceiling_lamp" && <FlickeringCeilingLamp />}
      {id === "detail_broken_mirror" && <BrokenBathroomMirror />}
      {id === "detail_muddy_water_puddle" && <MuddyWaterPuddle />}
      {id === "detail_oil_lamp" && <OilLamp />}
      {id === "detail_vintage_radio" && <VintageRadio />}
      {id === "detail_water_hyacinth" && <WaterHyacinthClump />}
      {id === "detail_port_floodlight_pole" && <PortFloodlightPole />}
      {id === "detail_rain_puddle_concrete" && <RainPuddleConcrete />}
      {id === "detail_oil_tracks_ground" && <OilTracksGround />}
      {id === "detail_concrete_dry_rectangle" && <ConcreteDryRectangle />}
      {id === "detail_broken_grey_seal" && <BrokenGreySealDetail />}
      {id === "detail_corrugated_wood_floor" && <CorrugatedWoodFloorDetail />}
      {id === "detail_wrapped_tin_box" && <WrappedTinBoxDetail />}
      {id === "detail_desk_iron_lamp" && <DeskIronLampDetail />}
      {id === "detail_thermos_ginger_tea" && <ThermosGingerTeaDetail />}
      {id === "detail_hanging_keys" && <HangingKeysDetail />}
      {id === "detail_police_yellow_tape" && <PoliceYellowTape />}
      {id === "detail_shattered_glass_debris" && <ShatteredGlassDebris />}
      {id === "detail_emergency_siren_glow" && <EmergencySirenGlow />}
      {id === "detail_welding_spark_torch" && <WeldingSparkTorch />}
      {id === "detail_npc_silhouette_standing" && <NpcSilhouetteStanding />}
      {id === "detail_npc_silhouette_walking" && <NpcSilhouetteWalking />}
      {id === "detail_npc_crowd_group" && <NpcCrowdGroup />}
      {id === "detail_ambulance_stretcher_team" && <AmbulanceStretcherTeam />}
      {id === "prop_cargo_stub_8402" && <PropCargoStub8402 />}
      {id === "prop_thermos_ginger_tea" && <PropThermosGingerTea />}
      {id === "prop_opened_tin_box" && <PropOpenedTinBox />}
      {id === "prop_brown_ledger_open" && <PropBrownLedgerOpen />}
      {id === "prop_brass_keys_mx14" && <PropBrassKeysMx14 />}
      {id === "prop_four_stamp_permit_doc" && <PropFourStampPermitDoc />}
      {id === "prop_torn_calendar_note" && <PropTornCalendarNote />}
      {id === "prop_paperweight_blocks" && <PropPaperweightBlocks />}
      {id === "prop_desk_lamp_iron" && <PropDeskLampIron />}
      {id === "prop_utility_knife_tray" && <PropUtilityKnifeTray />}
      {id === "prop_night_shift_log" && <PropNightShiftLog />}
      {id === "prop_scrapped_container_photo" && <PropScrappedContainerPhoto />}
      {id === "prop_cctv_monitor_bai7" && <PropCctvMonitorBai7 />}
      {id === "prop_bent_finger_cracked_watch" && <PropBentFingerCrackedWatch />}

      {showAnchor && (
        <g className="detail-debug-anchor" pointerEvents="none">
          <circle cx="0" cy="0" r="4.5" fill="#F59E0B" />
          <line x1="-18" y1="0" x2="18" y2="0" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3,3" />
        </g>
      )}
    </g>
  );
};

/**
 * 1. BLACK CROW (Quạ Đen Mắt Trắng)
 */
const BlackCrow: React.FC = () => {
  return (
    <g className="anim-moon-pulse" transform="translate(0, -18)">
      {/* Legs/Talons */}
      <line x1="-4" y1="6" x2="-6" y2="18" stroke="#050507" strokeWidth="2" />
      <line x1="4" y1="6" x2="6" y2="18" stroke="#050507" strokeWidth="2" />
      {/* Tail feathers */}
      <polygon points="-14,4 -36,16 -24,20 -10,10" fill={COLOR_PALETTE.silhouette_primary} />
      {/* Body */}
      <ellipse cx="0" cy="0" rx="18" ry="11" fill={COLOR_PALETTE.silhouette_primary} transform="rotate(-15)" />
      {/* Slightly raised ominous wing */}
      <path d="M -12 -4 C -20 -24, 5 -26, 12 -8 Z" fill={COLOR_PALETTE.silhouette_secondary} />
      {/* Head & Sharp Beak */}
      <circle cx="16" cy="-10" r="8" fill={COLOR_PALETTE.silhouette_primary} />
      <polygon points="22,-11 36,-7 22,-4" fill="#000" />
      {/* Piercing Pale Eye */}
      <circle cx="18" cy="-11" r="2" fill={COLOR_PALETTE.accent_fog_white} />
    </g>
  );
};

/**
 * 2. WILL-O'-THE-WISP (Đốm Ma Trơi Lân Tinh)
 */
const WillOWisp: React.FC = () => {
  return (
    <g className="rig-floating">
      {/* Outer Eerie Aura */}
      <circle cx="0" cy="-20" r="45" fill="url(#eclipse-glow-radial)" opacity="0.75" />
      {/* Flame Core */}
      <path
        d="M 0 -48 C -14 -28, -18 -10, 0 0 C 18 -10, 14 -28, 0 -48 Z"
        fill={COLOR_PALETTE.accent_swamp_green}
        opacity="0.85"
        className="anim-flicker-ember"
      />
      <path
        d="M 0 -36 C -7 -22, -9 -10, 0 -2 C 9 -10, 7 -22, 0 -36 Z"
        fill={COLOR_PALETTE.accent_phantom_teal}
      />
      <circle cx="0" cy="-14" r="4" fill="#E2E8F0" />
      {/* Trailing Ghost Sparks */}
      <circle cx="-14" cy="-35" r="2.2" fill={COLOR_PALETTE.accent_swamp_green} opacity="0.8" />
      <circle cx="12" cy="-42" r="1.8" fill={COLOR_PALETTE.accent_phantom_teal} opacity="0.7" />
    </g>
  );
};

/**
 * 3. BLOOD LANTERN (Đèn Lồng Giấy Đỏ Rách)
 */
const BloodLantern: React.FC = () => {
  return (
    <g className="anim-sway-subtle">
      {/* Bamboo Pole Stand */}
      <line x1="-22" y1="0" x2="-22" y2="-115" stroke={COLOR_PALETTE.silhouette_primary} strokeWidth="4" />
      <line x1="-22" y1="-115" x2="6" y2="-115" stroke={COLOR_PALETTE.silhouette_primary} strokeWidth="3" />
      <line x1="0" y1="-115" x2="0" y2="-92" stroke="#111" strokeWidth="1.5" />

      {/* Crimson Glow */}
      <circle cx="0" cy="-68" r="48" fill="url(#blood-moon-glow-radial)" opacity="0.65" />

      {/* Lantern Body */}
      <rect x="-8" y="-92" width="16" height="5" fill="#000" />
      <ellipse cx="0" cy="-68" rx="18" ry="24" fill={COLOR_PALETTE.accent_blood_red} opacity="0.92" />
      <ellipse cx="0" cy="-68" rx="8" ry="15" fill="#EF4444" opacity="0.65" className="anim-flicker-ember" />
      {/* Ribs */}
      <ellipse cx="0" cy="-68" rx="18" ry="7" fill="none" stroke="#1F0404" strokeWidth="1.2" />
      <rect x="-8" y="-46" width="16" height="5" fill="#000" />

      {/* Tattered Tassels */}
      <line x1="-4" y1="-41" x2="-6" y2="-22" stroke="#111" strokeWidth="1.5" />
      <line x1="0" y1="-41" x2="0" y2="-18" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.5" />
      <line x1="4" y1="-41" x2="5" y2="-24" stroke="#111" strokeWidth="1.5" />
    </g>
  );
};

/**
 * 4. INCENSE BOWL & RITUAL CANDLES (Bát Hương Tàn & Nến Cầu Hồn)
 */
const IncenseBowl: React.FC = () => {
  return (
    <g>
      {/* Stone Altar Pad */}
      <rect x="-45" y="-10" width="90" height="10" fill={COLOR_PALETTE.silhouette_primary} />

      {/* Left Candle */}
      <rect x="-32" y="-36" width="8" height="26" fill={COLOR_PALETTE.accent_fog_white} opacity="0.8" />
      <path d="M -28 -48 C -32 -40, -24 -40, -28 -48 Z" fill={COLOR_PALETTE.accent_eerie_gold} className="anim-flicker-ember" />

      {/* Right Candle */}
      <rect x="24" y="-32" width="8" height="22" fill={COLOR_PALETTE.accent_fog_white} opacity="0.8" />
      <path d="M 28 -44 C 24 -36, 32 -36, 28 -44 Z" fill={COLOR_PALETTE.accent_eerie_gold} className="anim-flicker-ember" />

      {/* Ceramic Incense Bowl */}
      <path d="M -18 -10 L -14 -34 L 14 -34 L 18 -10 Z" fill={COLOR_PALETTE.silhouette_secondary} />
      <ellipse cx="0" cy="-34" rx="14" ry="4" fill="#050507" />

      {/* 3 Burning Incense Sticks */}
      <line x1="-6" y1="-34" x2="-9" y2="-66" stroke="#222" strokeWidth="1.5" />
      <circle cx="-9" cy="-67" r="2" fill={COLOR_PALETTE.accent_bright_red} className="anim-flicker-ember" />

      <line x1="0" y1="-34" x2="0" y2="-72" stroke="#222" strokeWidth="1.5" />
      <circle cx="0" cy="-73" r="2.2" fill={COLOR_PALETTE.accent_bright_red} className="anim-flicker-ember" />

      <line x1="6" y1="-34" x2="9" y2="-64" stroke="#222" strokeWidth="1.5" />
      <circle cx="9" cy="-65" r="2" fill={COLOR_PALETTE.accent_bright_red} className="anim-flicker-ember" />

      {/* Eerie Rising Smoke */}
      <path
        d="M 0 -75 Q -10 -105 6 -130 Q 15 -155 -2 -180"
        stroke={COLOR_PALETTE.accent_fog_white}
        strokeWidth="1.5"
        fill="none"
        opacity="0.4"
        className="anim-smoke-rise"
      />
    </g>
  );
};

/**
 * 5. SKULL PILE & BONES (Đống Đầu Lâu & Xương Khô)
 */
const SkullPile: React.FC = () => {
  return (
    <g>
      {/* Mound Base */}
      <path d="M -55 0 C -40 -22, 40 -22, 55 0 Z" fill={COLOR_PALETTE.silhouette_primary} />

      {/* Scattered Femur Bones */}
      <line x1="-45" y1="-6" x2="35" y2="-12" stroke="#CBD5E1" strokeWidth="4" opacity="0.7" />
      <line x1="-20" y1="-2" x2="45" y2="-8" stroke="#94A3B8" strokeWidth="3.5" opacity="0.65" />

      {/* Bottom Left Skull */}
      <g transform="translate(-22, -16) rotate(-18)">
        <circle cx="0" cy="0" r="13" fill="#CBD5E1" opacity="0.8" />
        <rect x="-7" y="6" width="14" height="8" rx="2" fill="#CBD5E1" opacity="0.8" />
        <circle cx="-5" cy="0" r="3" fill="#050507" />
        <circle cx="5" cy="0" r="3" fill="#050507" />
        <polygon points="0,3 -2,7 2,7" fill="#050507" />
      </g>

      {/* Bottom Right Skull */}
      <g transform="translate(20, -14) rotate(22)">
        <circle cx="0" cy="0" r="12" fill="#94A3B8" opacity="0.75" />
        <rect x="-6" y="5" width="12" height="7" rx="2" fill="#94A3B8" opacity="0.75" />
        <circle cx="-4" cy="0" r="2.8" fill="#050507" />
        <circle cx="4" cy="0" r="2.8" fill="#050507" />
      </g>

      {/* Top Center Prominent Skull */}
      <g transform="translate(-2, -32) rotate(4)">
        <circle cx="0" cy="0" r="15" fill="#E2E8F0" opacity="0.88" />
        <rect x="-8" y="8" width="16" height="9" rx="2" fill="#E2E8F0" opacity="0.88" />
        <circle cx="-5.5" cy="-1" r="3.6" fill="#050507" />
        <circle cx="5.5" cy="-1" r="3.6" fill="#050507" />
        <polygon points="0,4 -2.5,8.5 2.5,8.5" fill="#050507" />
        {/* Teeth lines */}
        <line x1="-5" y1="12" x2="-5" y2="17" stroke="#050507" strokeWidth="1.2" />
        <line x1="0" y1="12" x2="0" y2="17" stroke="#050507" strokeWidth="1.2" />
        <line x1="5" y1="12" x2="5" y2="17" stroke="#050507" strokeWidth="1.2" />
      </g>
    </g>
  );
};

/**
 * 6. HANGING TALISMAN CORD (Dây Bùa Trấn Yểm Bay Phấp Phới)
 */
const HangingTalisman: React.FC = () => {
  return (
    <g>
      {/* Horizontal Ritual Hemp Rope */}
      <path d="M -80 -10 Q 0 12 80 -10" stroke="#78716C" strokeWidth="2.5" fill="none" />

      {/* 3 Hanging Talismans */}
      <g transform="translate(-45, 0)" className="anim-sway-subtle">
        <polygon points="-8,0 8,0 7,42 -7,42" fill={COLOR_PALETTE.accent_talisman_yellow} />
        <line x1="0" y1="6" x2="0" y2="36" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2" />
        <line x1="-4" y1="14" x2="4" y2="14" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.8" />
      </g>

      <g transform="translate(0, 6)" className="anim-sway-subtle">
        <polygon points="-9,0 9,0 8,48 -8,48" fill={COLOR_PALETTE.accent_talisman_yellow} />
        <line x1="0" y1="6" x2="0" y2="42" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2.2" />
        <circle cx="0" cy="20" r="3" fill={COLOR_PALETTE.accent_blood_red} />
      </g>

      <g transform="translate(45, 0)" className="anim-sway-subtle">
        <polygon points="-8,0 8,0 7,42 -7,42" fill={COLOR_PALETTE.accent_talisman_yellow} />
        <line x1="0" y1="6" x2="0" y2="36" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2" />
        <line x1="-4" y1="24" x2="4" y2="24" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.8" />
      </g>
    </g>
  );
};

/**
 * 7. IV DRIP STAND (Cột Truyền Dịch Y Tế Rỉ Máu)
 */
const IvDripStand: React.FC = () => {
  return (
    <g className="iv-drip-stand">
      {/* 5-Legged Castor Spider Base on Ground Y=0 */}
      <circle cx="-22" cy="-3" r="3.5" fill="#334155" />
      <circle cx="-10" cy="-2" r="3" fill="#1E293B" />
      <circle cx="10" cy="-2" r="3" fill="#1E293B" />
      <circle cx="22" cy="-3" r="3.5" fill="#334155" />
      <path d="M -22 -3 L 0 -12 L 22 -3" stroke="#1E293B" strokeWidth="3" fill="none" />
      <circle cx="0" cy="-12" r="4" fill="#475569" />

      {/* Vertical Chrome Rod */}
      <line x1="0" y1="-12" x2="0" y2="-165" stroke="#94A3B8" strokeWidth="3" />
      <line x1="-1" y1="-12" x2="-1" y2="-165" stroke="#E2E8F0" strokeWidth="1" opacity="0.6" />
      <circle cx="0" cy="-90" r="3" fill="#475569" />

      {/* Top Ram's Horn Hooks */}
      <path
        d="M -16 -170 C -16 -162, 0 -162, 0 -165 C 0 -162, 16 -162, 16 -170"
        stroke="#64748B"
        strokeWidth="2.5"
        fill="none"
      />

      {/* Hanging IV Saline Infusion Bag */}
      <g transform="translate(-16, -170)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#334155" strokeWidth="1.5" />
        {/* Transparent IV Bag */}
        <rect x="-9" y="8" width="18" height="30" rx="3" fill="#E0F2FE" opacity="0.8" stroke="#0284C7" strokeWidth="1" />
        {/* Fluid Level with Red Stain */}
        <rect x="-8" y="16" width="16" height="20" rx="2" fill="#BAE6FD" opacity="0.9" />
        <rect x="-8" y="26" width="16" height="10" rx="1" fill={COLOR_PALETTE.accent_blood_red} opacity="0.85" />
        {/* Drip Chamber */}
        <rect x="-3" y="38" width="6" height="10" rx="1" fill="#E2E8F0" stroke="#0284C7" strokeWidth="1" />
        {/* Plastic Infusion Tube Looping Down */}
        <path d="M 0 48 Q 12 75 8 105 Q 4 130 14 150" fill="none" stroke="#E0F2FE" strokeWidth="1.5" opacity="0.75" />
        {/* Dripping Blood Droplet */}
        <circle cx="14" cy="153" r="2" fill={COLOR_PALETTE.accent_blood_red} />
      </g>
    </g>
  );
};

/**
 * 8. SHOPPING CART (Xe Đẩy Siêu Thị Rỉ Sét)
 */
const ShoppingCart: React.FC = () => {
  return (
    <g className="shopping-cart">
      {/* 4 Castor Wheels on Ground Y=0 */}
      <circle cx="-32" cy="-4" r="4" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
      <circle cx="-18" cy="-4" r="3.5" fill="#1E293B" />
      <circle cx="18" cy="-4" r="3.5" fill="#1E293B" />
      <circle cx="32" cy="-4" r="4" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />

      {/* Lower Wire Frame Chassis */}
      <line x1="-34" y1="-8" x2="34" y2="-8" stroke="#475569" strokeWidth="3" />
      <line x1="-32" y1="-8" x2="-28" y2="-32" stroke="#475569" strokeWidth="3" />
      <line x1="28" y1="-8" x2="32" y2="-32" stroke="#475569" strokeWidth="3" />
      {/* Lower Tray Shelf with Rusted Box */}
      <line x1="-22" y1="-12" x2="22" y2="-12" stroke="#64748B" strokeWidth="1.5" />
      <rect x="-10" y="-22" width="18" height="10" fill="#78350F" opacity="0.8" />

      {/* Slanted Wireframe Basket (Slanted front) */}
      <polygon
        points="-35,-72 32,-72 26,-32 -28,-32"
        fill="#0F172A"
        opacity="0.25"
        stroke="#64748B"
        strokeWidth="2"
      />
      {/* Horizontal Wire Grid */}
      <line x1="-33" y1="-60" x2="30" y2="-60" stroke="#94A3B8" strokeWidth="1.2" opacity="0.7" />
      <line x1="-31" y1="-48" x2="28" y2="-48" stroke="#94A3B8" strokeWidth="1.2" opacity="0.7" />
      <line x1="-29" y1="-38" x2="27" y2="-38" stroke="#94A3B8" strokeWidth="1.2" opacity="0.7" />
      {/* Vertical Wire Grid */}
      {[-20, -10, 0, 10, 20].map((x) => (
        <line key={x} x1={x} y1="-72" x2={x} y2="-32" stroke="#94A3B8" strokeWidth="1.2" opacity="0.7" />
      ))}

      {/* Push Handle Extending Upwards */}
      <line x1="-28" y1="-50" x2="-40" y2="-80" stroke="#475569" strokeWidth="3" />
      <ellipse cx="-40" cy="-80" rx="3" ry="5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
    </g>
  );
};

/**
 * 9. SURVEILLANCE CAMERA (Camera An Ninh Chớp Đỏ) - AIR SLOT
 */
const SurveillanceCamera: React.FC = () => {
  return (
    <g className="surveillance-camera">
      {/* Ceiling Mount Bracket */}
      <rect x="-14" y="0" width="28" height="6" rx="1" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
      {/* Swivel Stem Arm */}
      <line x1="0" y1="6" x2="0" y2="18" stroke="#334155" strokeWidth="3.5" />
      <circle cx="0" cy="18" r="4.5" fill="#475569" />

      {/* Angled Camera Body (pointing down & right ~35 deg) */}
      <g transform="translate(0, 18) rotate(32)">
        {/* Rear cable loop */}
        <path d="M -16 0 Q -24 -10 -12 -16" fill="none" stroke="#0F172A" strokeWidth="2" />
        {/* Main Cylindrical Housing */}
        <rect x="-16" y="-8" width="34" height="16" rx="3" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
        {/* Sunshield Visor Hood */}
        <path d="M -14 -10 L 22 -10 L 20 -8 L -14 -8 Z" fill="#94A3B8" />
        {/* Front Lens Barrel */}
        <rect x="18" y="-7" width="6" height="14" rx="2" fill="#0F172A" />
        <ellipse cx="23" cy="0" rx="2" ry="5" fill="#0284C7" />
        {/* Pulsing Red Recording LED Dot */}
        <circle cx="16" cy="-4" r="2" fill="#EF4444" className="anim-pulse-eerie" />
      </g>
    </g>
  );
};

/**
 * 10. FLICKERING CEILING LAMP (Đèn Huỳnh Quang Trần Chập Chờn) - AIR SLOT
 */
const FlickeringCeilingLamp: React.FC = () => {
  return (
    <g className="flickering-ceiling-lamp">
      {/* Two Hanging Suspension Cords from Ceiling */}
      <line x1="-42" y1="-45" x2="-42" y2="0" stroke="#475569" strokeWidth="1.5" />
      <line x1="42" y1="-45" x2="42" y2="0" stroke="#475569" strokeWidth="1.5" />
      {/* Loose Dangling Wire Cord */}
      <path d="M 46 -30 Q 55 -10 50 15" fill="none" stroke="#0F172A" strokeWidth="1.5" />

      {/* Industrial Lamp Metal Body Casing */}
      <rect x="-55" y="0" width="110" height="14" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />

      {/* Diffuse Eerie Downward Glow Cone */}
      <polygon
        points="-45,14 -85,120 85,120 45,14"
        fill="url(#lantern-warm-glow)"
        opacity="0.2"
        className="anim-flicker-ember"
      />

      {/* Fluorescent Light Tube Inside */}
      <rect
        x="-48"
        y="5"
        width="96"
        height="6"
        rx="2"
        fill="#A7F3D0"
        className="anim-flicker-ember"
      />
    </g>
  );
};

/**
 * 11. BROKEN BATHROOM MIRROR (Gương Nhà Tắm Vỡ Nứt Vấy Máu)
 * Wall-mounted bathroom mirror with web of fracture cracks and a bloody handprint.
 * Anchored at [bottom-center] (0, 0).
 */
const BrokenBathroomMirror: React.FC = () => {
  return (
    <g className="detail-broken-mirror" transform="translate(0, -65)">
      {/* Outer Rusted Metal Frame */}
      <rect
        x="-42"
        y="-65"
        width="84"
        height="130"
        rx="4"
        fill="#0B0E14"
        stroke="#334155"
        strokeWidth="2.5"
      />
      {/* Frame Mounting Screws on 4 Corners */}
      <circle cx="-37" cy="-60" r="1.5" fill="#64748B" />
      <circle cx="37" cy="-60" r="1.5" fill="#64748B" />
      <circle cx="-37" cy="60" r="1.5" fill="#64748B" />
      <circle cx="37" cy="60" r="1.5" fill="#64748B" />

      {/* Dark Eerie Mirror Glass */}
      <rect
        x="-38"
        y="-61"
        width="76"
        height="122"
        rx="2"
        fill="url(#mirror-glass-glow)"
      />

      {/* Spiderweb Fracture Cracks radiating from center */}
      <g stroke="#CBD5E1" strokeWidth="1.2" fill="none" opacity="0.85">
        <path d="M 0 -8 L 14 -22 L 32 -30 M 14 -22 L 20 -45 L 36 -55" />
        <path d="M 0 -8 L -16 -24 L -32 -32 M -16 -24 L -25 -48 L -36 -54" />
        <path d="M 0 -8 L -18 12 L -34 26 M -18 12 L -24 38 L -35 55" />
        <path d="M 0 -8 L 16 14 L 32 28 M 16 14 L 26 42 L 35 56" />
        <path d="M 0 -8 L -8 -38 L -12 -58" />
        <path d="M 0 -8 L 8 36 L 12 58" />
      </g>

      {/* Secondary Fine Hairline Cracks */}
      <g stroke="#94A3B8" strokeWidth="0.7" fill="none" opacity="0.7">
        <path d="M 8 -16 L 22 -14 M -10 -18 L -24 -15" />
        <path d="M 10 6 L 24 10 M -10 4 L -22 6" />
        <path d="M -8 -30 L 4 -35 L 12 -28" />
        <path d="M -12 24 L 2 30 L 14 22" />
      </g>

      {/* Central Impact Shatter Cavity */}
      <polygon points="0,-12 6,-8 4,0 -4,2 -6,-6" fill="#030408" stroke="#E2E8F0" strokeWidth="0.8" />

      {/* Bloody Handprint Smear on the Glass */}
      <g opacity="0.75">
        <ellipse cx="6" cy="-2" rx="7.5" ry="10" fill="#7F1D1D" />
        {/* Finger streaks dragging down */}
        <path d="M 1 -12 L 0 5" stroke="#991B1B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 5 -15 L 4 8" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 9 -14 L 8 9" stroke="#991B1B" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M 13 -10 L 12 6" stroke="#991B1B" strokeWidth="2" strokeLinecap="round" />
        {/* Palm blood drips down the mirror bottom */}
        <line x1="4" y1="10" x2="3" y2="28" stroke="#7F1D1D" strokeWidth="1.2" strokeDasharray="4,3" />
        <circle cx="3" cy="30" r="1.3" fill="#DC2626" />
      </g>
    </g>
  );
};

/**
 * 12. MUDDY WATER PUDDLE (Vũng Nước Ướt Sũng Lẫn Bùn Non)
 * Sinister pool of turbid water and oozing river mud spreading along the ground threshold.
 * Features dark blue-black liquid sheen, grey reflective fringes, and mud spatter.
 * Anchored at [bottom-center] (0, 0) at Ground Y = 800px.
 */
const MuddyWaterPuddle: React.FC = () => {
  return (
    <g className="detail-muddy-water-puddle">
      {/* 1. Base Dark Ground Shadow & Stained Earth */}
      <ellipse cx="0" cy="0" rx="105" ry="12" fill="#000000" opacity="0.6" />

      {/* 2. Main Mud & Turbid Water Pool */}
      <path
        d="M -98 0 
           C -108 -6, -88 -14, -55 -16 
           C -25 -18, 15 -14, 52 -16 
           C 85 -17, 108 -9, 98 -1 
           C 88 5, 55 7, 18 6 
           C -25 5, -88 6, -98 0 Z"
        fill="#0A0F1D"
        stroke="#1E293B"
        strokeWidth="1.5"
      />

      {/* 3. Concentric Wet Sheen & Mud Ripple Reflections */}
      <path
        d="M -75 -2 
           C -82 -7, -65 -12, -40 -13 
           C -15 -14, 18 -11, 46 -13 
           C 72 -14, 86 -7, 78 -1 
           C 70 4, 42 5, 12 4 
           C -20 3, -68 4, -75 -2 Z"
        fill="#0F172A"
        opacity="0.85"
      />

      {/* Silver-grey Translucent Edge Reflective Highlighting */}
      <path
        d="M -70 -11 C -40 -15, 20 -13, 65 -14"
        fill="none"
        stroke="#64748B"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M -45 -6 C -10 -9, 35 -8, 55 -6"
        fill="none"
        stroke="#94A3B8"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* 4. Oozing Mud Blobs & Spatter Droplets (Vết bùn non loang lổ) */}
      <ellipse cx="-82" cy="-4" rx="8" ry="3.5" fill="#07090F" stroke="#334155" strokeWidth="0.8" />
      <ellipse cx="-52" cy="3" rx="10" ry="4" fill="#07090F" stroke="#334155" strokeWidth="0.8" />
      <ellipse cx="68" cy="2" rx="7" ry="3" fill="#07090F" stroke="#334155" strokeWidth="0.8" />
      <circle cx="-95" cy="-8" r="2.2" fill="#0F172A" />
      <circle cx="86" cy="-8" r="2.5" fill="#0F172A" />
      <circle cx="98" cy="4" r="1.8" fill="#0F172A" />
      <circle cx="-18" cy="5" r="2" fill="#334155" opacity="0.7" />

      {/* Eerie cold mist hovering over wet mud */}
      <ellipse cx="0" cy="-6" rx="65" ry="5" fill="#94A3B8" opacity="0.12" pointerEvents="none" />
    </g>
  );
};

/**
 * 13. OIL LAMP (Đèn Dầu Hột Vịt / Đèn Dầu Cổ Để Bàn)
 * Vintage Vietnamese glass hurricane oil lamp ("đèn hột vịt") with glowing amber wick flame.
 * Anchored at [bottom-center] (0, 0) at Ground Y = 800px (or tabletop via negative offsetY).
 */
const OilLamp: React.FC = () => {
  return (
    <g className="detail-oil-lamp">
      {/* 1. Ground Contact Shadow */}
      <ellipse cx="0" cy="-1.5" rx="18" ry="4" fill="#000000" opacity="0.6" />

      {/* 2. Ambient Warm Amber Glow radiating around the lamp */}
      <circle cx="0" cy="-44" r="48" fill="#FACC15" opacity="0.22" pointerEvents="none" />
      <circle cx="0" cy="-44" r="28" fill="#FEF08A" opacity="0.18" pointerEvents="none" />

      {/* 3. Lamp Base & Fuel Reservoir (Đế đèn thiếc & Bầu dầu thủy tinh) */}
      {/* Flanged tin base foot */}
      <rect x="-14" y="-5" width="28" height="5" rx="1.5" fill="#141419" stroke="#272733" strokeWidth="1" />
      <line x1="-12" y1="-2" x2="12" y2="-2" stroke="#374151" strokeWidth="1" />

      {/* Glass Fuel Bowl (Bầu đựng dầu hột vịt tròn phình) */}
      <ellipse cx="0" cy="-16" rx="15" ry="11" fill="#12141C" stroke="#2F3647" strokeWidth="1.5" />
      {/* Kerosene liquid level inside bowl */}
      <ellipse cx="0" cy="-14" rx="12" ry="7" fill="#2E2310" opacity="0.75" />
      {/* Submerged cotton wick (tim đèn ngâm trong dầu) */}
      <line x1="0" y1="-26" x2="-3" y2="-10" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />

      {/* 4. Brass Burner Collar & Wick Wheel Knob (Họng đèn đồng & Núm vặn bấc) */}
      <rect x="-7" y="-28" width="14" height="6" rx="1" fill="#78350F" stroke="#B45309" strokeWidth="1" />
      {/* Wick adjustment thumb-wheel knob on right */}
      <circle cx="10" cy="-25" r="3.2" fill="#D97706" stroke="#78350F" strokeWidth="0.8" />
      <line x1="7" y1="-25" x2="10" y2="-25" stroke="#78350F" strokeWidth="1.5" />

      {/* 5. Flickering Teardrop Flame inside Glass (Ngọn lửa bấc leo lét) */}
      <g className="anim-flicker-ember">
        {/* Outer Orange Teardrop Flame */}
        <path
          d="M 0 -54 
             C -6 -46, -5 -35, 0 -31 
             C 5 -35, 6 -46, 0 -54 Z"
          fill="#F59E0B"
        />
        {/* Inner Brilliant Yellow Core */}
        <path
          d="M 0 -48 
             C -3 -42, -2.5 -35, 0 -32 
             C 2.5 -35, 3 -42, 0 -48 Z"
          fill="#FEF08A"
        />
        {/* Incandescent white center point */}
        <ellipse cx="0" cy="-34" rx="1.5" ry="2" fill="#FFFFFF" />
      </g>

      {/* 6. Glass Chimney (Bóng đèn thủy tinh hột vịt thon eo) */}
      {/* Chimney path: seated at Y = -27, flares out to rx=10 at Y = -42, tapers to neck at Y = -64, flares out at top rim Y = -72 */}
      <path
        d="M -7 -27 
           C -12 -38, -11 -48, -7 -62 
           C -6 -68, -8 -71, -6 -73 
           L 6 -73 
           C 8 -71, 6 -68, 7 -62 
           C 11 -48, 12 -38, 7 -27 Z"
        fill="#CBD5E1"
        fillOpacity="0.08"
        stroke="#94A3B8"
        strokeWidth="1.2"
      />
      {/* Glass curved highlight reflections */}
      <path
        d="M -6 -32 C -9 -40, -9 -48, -5 -58"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line x1="4" y1="-34" x2="6" y2="-45" stroke="#F8FAFC" strokeWidth="0.8" opacity="0.4" />
      {/* Scalloped top glass rim */}
      <line x1="-6" y1="-73" x2="6" y2="-73" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
};

/**
 * 14. VINTAGE CASSETTE RADIO (Đài Radio Cassette Cổ Chạy Pin)
 * 1980s-1990s vintage portable radio with metallic whip antenna, tuning scale dial, and speakers.
 * Anchored at [bottom-center] (0, 0) at Ground Y = 800px (or tabletop via negative offsetY).
 */
const VintageRadio: React.FC = () => {
  return (
    <g className="detail-vintage-radio">
      {/* 1. Ground Shadow */}
      <ellipse cx="0" cy="-1.5" rx="44" ry="5.5" fill="#000000" opacity="0.65" />

      {/* 2. Metal Telescopic Whip Antenna (Ăng-ten kim loại vươn chéo) */}
      <g>
        <line x1="28" y1="-56" x2="48" y2="-102" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="29" y1="-56" x2="47" y2="-100" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="48" cy="-102" r="2.5" fill="#E2E8F0" />
      </g>

      {/* 3. Folded Carrying Handle on Top (Quai xách gấp) */}
      <path
        d="M -26 -56 L -26 -64 L 26 -64 L 26 -56"
        fill="none"
        stroke="#1E232E"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M -26 -56 L -26 -64 L 26 -64 L 26 -56"
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* 4. Main Radio Body Chassis (Hộp máy chữ nhật bo góc) */}
      <rect
        x="-42"
        y="-56"
        width="84"
        height="54"
        rx="4"
        fill="#0D0F14"
        stroke="#1E2430"
        strokeWidth="2"
      />
      {/* Upper control bevel plate */}
      <rect x="-38" y="-53" width="76" height="10" rx="1.5" fill="#141822" />

      {/* Knobs on Top Control Panel */}
      <circle cx="-28" cy="-48" r="3.2" fill="#334155" stroke="#475569" strokeWidth="1" />
      <circle cx="-16" cy="-48" r="3.2" fill="#334155" stroke="#475569" strokeWidth="1" />
      {/* Red Power / Battery Status LED indicator */}
      <circle cx="30" cy="-48" r="2" fill="#EF4444" />
      <circle cx="30" cy="-48" r="0.8" fill="#FCA5A5" />

      {/* 5. Dual Circular Speaker Grilles (Hai màng loa tròn) */}
      {/* Left Speaker */}
      <g>
        <circle cx="-23" cy="-25" r="14" fill="#07080B" stroke="#252D3D" strokeWidth="1.5" />
        <circle cx="-23" cy="-25" r="7" fill="#0E121A" />
        {/* Speaker grille pattern dots */}
        {[-4, 0, 4].map((dx) =>
          [-4, 0, 4].map((dy) => (
            <circle key={`spkL-${dx}-${dy}`} cx={-23 + dx} cy={-25 + dy} r="0.8" fill="#475569" />
          ))
        )}
      </g>
      {/* Right Speaker */}
      <g>
        <circle cx="23" cy="-25" r="14" fill="#07080B" stroke="#252D3D" strokeWidth="1.5" />
        <circle cx="23" cy="-25" r="7" fill="#0E121A" />
        {/* Speaker grille pattern dots */}
        {[-4, 0, 4].map((dx) =>
          [-4, 0, 4].map((dy) => (
            <circle key={`spkR-${dx}-${dy}`} cx={23 + dx} cy={-25 + dy} r="0.8" fill="#475569" />
          ))
        )}
      </g>

      {/* 6. Central Tuning Scale / Cassette Bay (Dải tần số sóng radio) */}
      <rect x="-8" y="-39" width="16" height="32" rx="2" fill="#050709" stroke="#1F2937" strokeWidth="1" />
      {/* Cassette Tape Spools */}
      <circle cx="-3" cy="-30" r="2.5" fill="#1E293B" stroke="#334155" strokeWidth="0.8" />
      <circle cx="3" cy="-30" r="2.5" fill="#1E293B" stroke="#334155" strokeWidth="0.8" />
      <rect x="-5" y="-23" width="10" height="4" fill="#0B1320" />

      {/* Glowing emerald frequency needle indicator */}
      <g opacity="0.85">
        <line x1="-6" y1="-15" x2="6" y2="-15" stroke="#10B981" strokeWidth="1.4" />
        <rect x="-2" y="-17" width="4" height="4" fill="#34D399" />
      </g>
    </g>
  );
};

/**
 * 15. WATER HYACINTH CLUMP (Bụi Lục Bình Dày Đặc Trôi Nổi)
 * Dense clump of floating water hyacinth ("bèo tây") with spongy bulbous petioles, fleshy leaves, and violet flowers.
 * Anchored at [bottom-center] (0, 0) on Ground/Canal surface Y = 800px.
 */
const WaterHyacinthClump: React.FC = () => {
  return (
    <g className="detail-water-hyacinth anim-sway-subtle">
      {/* 1. Submerged Feathery Dark Roots under Waterline (Y = 0 to Y = 16) */}
      <g stroke="#050C08" strokeWidth="1.2" opacity="0.65">
        <path d="M -35 0 C -42 6, -38 12, -45 18" />
        <path d="M -20 0 C -22 8, -18 14, -24 20" />
        <path d="M -5 0 C -6 8, 0 15, -4 22" />
        <path d="M 12 0 C 15 7, 10 14, 16 21" />
        <path d="M 30 0 C 28 8, 35 14, 32 19" />
        <path d="M 45 0 C 48 6, 44 12, 50 17" />
      </g>

      {/* 2. Water Surface Contact Ripple & Shadow */}
      <ellipse cx="0" cy="0" rx="65" ry="5.5" fill="#000000" opacity="0.55" />
      <ellipse cx="0" cy="0" rx="50" ry="3.5" fill="#08140E" opacity="0.4" />

      {/* 3. Spongy Swollen Leaf Stalks (Cuống lá lục bình phình xốp hình bóng tròn) */}
      {/* Outer base bulbs */}
      <ellipse cx="-38" cy="-5" rx="14" ry="7" fill="#08140E" stroke="#040906" strokeWidth="1" />
      <ellipse cx="-16" cy="-6" rx="16" ry="8" fill="#0B1C13" stroke="#050E09" strokeWidth="1" />
      <ellipse cx="14" cy="-6" rx="17" ry="8.5" fill="#0C1F15" stroke="#050E09" strokeWidth="1" />
      <ellipse cx="38" cy="-5" rx="14" ry="7" fill="#08140E" stroke="#040906" strokeWidth="1" />

      {/* 4. Glossy Rounded Fan-like Green Leaves (Tàu lá lục bình xanh đậm xếp xòe) */}
      {/* Left Leaf 1 */}
      <ellipse cx="-45" cy="-14" rx="16" ry="11" fill="#0F2A1C" stroke="#07170E" strokeWidth="1" transform="rotate(-25, -45, -14)" />
      <path d="M -45 -14 L -54 -20" stroke="#1A402C" strokeWidth="1.2" />

      {/* Left Leaf 2 */}
      <ellipse cx="-24" cy="-18" rx="17" ry="12" fill="#133624" stroke="#081C11" strokeWidth="1" transform="rotate(-12, -24, -18)" />
      <path d="M -24 -18 L -30 -26" stroke="#1D4A32" strokeWidth="1.2" />

      {/* Center Background Leaf */}
      <ellipse cx="0" cy="-22" rx="18" ry="13" fill="#0E281B" stroke="#06150E" strokeWidth="1" />

      {/* Right Leaf 1 */}
      <ellipse cx="24" cy="-18" rx="17" ry="12" fill="#133624" stroke="#081C11" strokeWidth="1" transform="rotate(12, 24, -18)" />
      <path d="M 24 -18 L 30 -26" stroke="#1D4A32" strokeWidth="1.2" />

      {/* Right Leaf 2 */}
      <ellipse cx="45" cy="-14" rx="16" ry="11" fill="#0F2A1C" stroke="#07170E" strokeWidth="1" transform="rotate(25, 45, -14)" />
      <path d="M 45 -14 L 54 -20" stroke="#1A402C" strokeWidth="1.2" />

      {/* 5. Flower Spike & Purple Blossoms (Bông hoa lục bình tím nhạt mộng mị) */}
      <g transform="translate(0, -18)">
        {/* Flower stem spike */}
        <line x1="0" y1="0" x2="0" y2="-22" stroke="#18422B" strokeWidth="2.5" strokeLinecap="round" />

        {/* Lower Flower Petals */}
        <ellipse cx="-6" cy="-14" rx="5" ry="7" fill="#6B21A8" opacity="0.85" transform="rotate(-28, -6, -14)" />
        <ellipse cx="6" cy="-14" rx="5" ry="7" fill="#6B21A8" opacity="0.85" transform="rotate(28, 6, -14)" />
        <ellipse cx="0" cy="-10" rx="4.5" ry="6.5" fill="#7E22CE" opacity="0.9" />

        {/* Top Flower Petals */}
        <ellipse cx="-5" cy="-22" rx="4.5" ry="6.5" fill="#7E22CE" opacity="0.9" transform="rotate(-20, -5, -22)" />
        <ellipse cx="5" cy="-22" rx="4.5" ry="6.5" fill="#7E22CE" opacity="0.9" transform="rotate(20, 5, -22)" />

        {/* Crown Top Center Petal with distinctive blue-yellow eye spot */}
        <ellipse cx="0" cy="-27" rx="5.5" ry="8" fill="#9333EA" />
        <ellipse cx="0" cy="-28" rx="3.5" ry="5" fill="#C084FC" />
        {/* Blue halo on top petal */}
        <circle cx="0" cy="-28" r="2.2" fill="#38BDF8" opacity="0.9" />
        {/* Yellow center eye dot */}
        <circle cx="0" cy="-28" r="1.1" fill="#FACC15" />
      </g>
    </g>
  );
};

/* ============================================================================
 * PORT / INDUSTRIAL DETAILS & TABLETOP PROPS (30 NEW ASSETS)
 * ============================================================================ */

const PortFloodlightPole: React.FC = () => (
  <g>
    <rect x="-5" y="-360" width="10" height="360" fill="#0F172A" />
    <polygon points="-22,-360 22,-360 14,-342 -14,-342" fill="#1E293B" />
    <circle cx="0" cy="-346" r="6" fill="#FDE047" />
    <polygon points="-10,-342 10,-342 140,0 -140,0" fill="#FACC15" opacity="0.14" pointerEvents="none" />
  </g>
);

const RainPuddleConcrete: React.FC = () => (
  <g>
    <ellipse cx="0" cy="0" rx="110" ry="14" fill="#0B1120" stroke="#334155" strokeWidth="1.2" opacity="0.85" />
    <ellipse cx="0" cy="0" rx="45" ry="6" fill="none" stroke="#FDE047" strokeWidth="1" opacity="0.45" />
    <ellipse cx="0" cy="0" rx="22" ry="3" fill="none" stroke="#E2E8F0" strokeWidth="1" opacity="0.55" />
  </g>
);

const OilTracksGround: React.FC = () => (
  <g>
    <path d="M -160 -2 Q -40 4 160 -3" fill="none" stroke="#050507" strokeWidth="7" opacity="0.9" />
    <path d="M -160 8 Q -40 14 160 7" fill="none" stroke="#050507" strokeWidth="7" opacity="0.9" />
  </g>
);

const ConcreteDryRectangle: React.FC = () => (
  <g>
    <polygon points="-250,-8 250,-8 270,18 -270,18" fill="#64748B" stroke="#94A3B8" strokeWidth="1.5" opacity="0.72" />
  </g>
);

const BrokenGreySealDetail: React.FC = () => (
  <g>
    <path d="M -18 -3 Q -4 -12 12 -4" fill="none" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="10,4" />
    <circle cx="-10" cy="2" r="2.5" fill="#991B1B" />
    <circle cx="8" cy="3" r="2" fill="#DC2626" />
  </g>
);

const CorrugatedWoodFloorDetail: React.FC = () => (
  <g>
    <rect x="-140" y="-8" width="280" height="16" fill="#1C1917" stroke="#292524" strokeWidth="1" />
    <path d="M -40 2 A 45 10 0 0 1 40 2" fill="none" stroke="#A8A29E" strokeWidth="3" opacity="0.45" />
  </g>
);

const WrappedTinBoxDetail: React.FC = () => (
  <g>
    <rect x="-24" y="-18" width="48" height="18" rx="2" fill="#451A03" stroke="#78350F" strokeWidth="1.5" />
    <line x1="-24" y1="-9" x2="24" y2="-9" stroke="#D6D3D1" strokeWidth="1.5" />
    <line x1="0" y1="-18" x2="0" y2="0" stroke="#D6D3D1" strokeWidth="1.5" />
  </g>
);

const DeskIronLampDetail: React.FC = () => (
  <g>
    <ellipse cx="0" cy="-2" rx="14" ry="4" fill="#0F172A" />
    <path d="M 0 -2 L -8 -36 L 10 -46" fill="none" stroke="#334155" strokeWidth="3" />
    <polygon points="4,-50 22,-42 18,-32 0,-40" fill="#1E293B" />
    <polygon points="10,-36 55,0 -15,0" fill="#FDE047" opacity="0.22" pointerEvents="none" />
  </g>
);

const ThermosGingerTeaDetail: React.FC = () => (
  <g>
    <rect x="-8" y="-32" width="16" height="32" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1" />
    <rect x="-7" y="-38" width="14" height="6" rx="1" fill="#64748B" />
    <path d="M -2 -44 Q 2 -52 -1 -60" fill="none" stroke="#E2E8F0" strokeWidth="1.5" opacity="0.4" />
  </g>
);

const HangingKeysDetail: React.FC = () => (
  <g>
    <circle cx="0" cy="-20" r="2.5" fill="#94A3B8" />
    <circle cx="0" cy="-14" r="5" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
    <line x1="-2" y1="-9" x2="-4" y2="4" stroke="#D4AF37" strokeWidth="2" />
    <line x1="2" y1="-9" x2="5" y2="3" stroke="#D4AF37" strokeWidth="2" />
  </g>
);

const PoliceYellowTape: React.FC = () => (
  <g>
    <rect x="-260" y="-42" width="520" height="8" fill="#FACC15" />
    <g stroke="#0A0A0C" strokeWidth="4">
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={-240 + i * 44} y1="-42" x2={-230 + i * 44} y2="-34" />
      ))}
    </g>
  </g>
);

const ShatteredGlassDebris: React.FC = () => (
  <g fill="#E2E8F0" opacity="0.75">
    <polygon points="-24,0 -18,-5 -12,1" />
    <polygon points="-6,2 2,-4 8,3" />
    <polygon points="14,-1 22,-5 28,2" />
    <polygon points="-38,3 -32,-2 -28,4" />
  </g>
);

const EmergencySirenGlow: React.FC = () => (
  <g pointerEvents="none">
    <ellipse cx="-80" cy="-60" rx="160" ry="90" fill="#DC2626" opacity="0.16" />
    <ellipse cx="80" cy="-60" rx="160" ry="90" fill="#2563EB" opacity="0.16" />
  </g>
);

const WeldingSparkTorch: React.FC = () => (
  <g>
    <circle cx="0" cy="-24" r="14" fill="#F97316" opacity="0.45" />
    <circle cx="0" cy="-24" r="6" fill="#E0F2FE" />
    <g stroke="#FACC15" strokeWidth="2" strokeLinecap="round">
      <line x1="0" y1="-24" x2="-28" y2="-48" />
      <line x1="0" y1="-24" x2="26" y2="-52" />
      <line x1="0" y1="-24" x2="-34" y2="-8" />
      <line x1="0" y1="-24" x2="32" y2="-10" />
    </g>
  </g>
);

const NpcSilhouetteStanding: React.FC = () => (
  <g fill="#0A0A0C" opacity="0.9">
    <circle cx="0" cy="-165" r="14" />
    <path d="M -18 -148 L 18 -148 L 14 -70 L -14 -70 Z" />
    <rect x="-12" y="-70" width="9" height="70" />
    <rect x="3" y="-70" width="9" height="70" />
  </g>
);

const NpcSilhouetteWalking: React.FC = () => (
  <g fill="#0A0A0C" opacity="0.88">
    <circle cx="2" cy="-165" r="14" />
    <path d="M -16 -148 L 18 -148 L 12 -70 L -14 -70 Z" />
    <polygon points="-10,-70 -2,-70 -18,0 -26,0" />
    <polygon points="4,-70 12,-70 26,0 18,0" />
  </g>
);

const NpcCrowdGroup: React.FC = () => (
  <g fill="#0A0A0C" opacity="0.85">
    <g transform="translate(-45, 0) scale(0.92)"><NpcSilhouetteStanding /></g>
    <g transform="translate(0, 0)"><NpcSilhouetteStanding /></g>
    <g transform="translate(48, 0) scale(0.95)"><NpcSilhouetteWalking /></g>
  </g>
);

const AmbulanceStretcherTeam: React.FC = () => (
  <g fill="#0A0A0C" opacity="0.9">
    {/* Rear medic */}
    <g transform="translate(-62, 0)"><NpcSilhouetteWalking /></g>
    {/* Covered stretcher */}
    <rect x="-42" y="-76" width="84" height="12" rx="3" fill="#1E293B" />
    <path d="M -36 -76 Q 0 -92 36 -76 Z" fill="#334155" />
    <line x1="-26" y1="-64" x2="-26" y2="0" stroke="#475569" strokeWidth="3" />
    <line x1="26" y1="-64" x2="26" y2="0" stroke="#475569" strokeWidth="3" />
    {/* Front medic */}
    <g transform="translate(62, 0)"><NpcSilhouetteWalking /></g>
  </g>
);

/* Tabletop Props */
const PropCargoStub8402: React.FC = () => (
  <g>
    <rect x="-42" y="-26" width="84" height="52" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
    <text x="0" y="-4" textAnchor="middle" fill="#6D28D9" fontSize="14" fontWeight="bold" fontFamily="monospace" opacity="0.75">8402</text>
    <line x1="-30" y1="12" x2="30" y2="12" stroke="#1D4ED8" strokeWidth="1.5" opacity="0.65" />
  </g>
);

const PropThermosGingerTea: React.FC = () => (
  <g>
    <ellipse cx="0" cy="0" rx="22" ry="8" fill="#1E293B" />
    <rect x="-20" y="-75" width="40" height="75" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1.5" />
    <rect x="-18" y="-92" width="36" height="17" rx="3" fill="#94A3B8" />
  </g>
);

const PropOpenedTinBox: React.FC = () => (
  <g>
    <rect x="-52" y="-34" width="104" height="68" rx="4" fill="#475569" stroke="#94A3B8" strokeWidth="2" />
    <rect x="-44" y="-26" width="88" height="52" fill="#0F172A" />
    <rect x="-56" y="-58" width="112" height="24" rx="3" fill="#64748B" stroke="#CBD5E1" strokeWidth="1.5" />
    <path d="M -68 20 Q -40 44 10 38 Q 52 46 72 24" fill="none" stroke="#78350F" strokeWidth="8" opacity="0.85" />
  </g>
);

const PropBrownLedgerOpen: React.FC = () => (
  <g>
    <rect x="-90" y="-58" width="180" height="116" rx="3" fill="#451A03" stroke="#78350F" strokeWidth="2" />
    <rect x="-82" y="-50" width="78" height="100" fill="#FEF3C7" />
    <rect x="4" y="-50" width="78" height="100" fill="#FEF3C7" />
    <line x1="0" y1="-58" x2="0" y2="58" stroke="#1C1917" strokeWidth="3" />
    <line x1="14" y1="-32" x2="70" y2="28" stroke="#DC2626" strokeWidth="3" />
  </g>
);

const PropBrassKeysMx14: React.FC = () => (
  <g>
    <circle cx="-18" cy="0" r="14" fill="none" stroke="#DC2626" strokeWidth="3" />
    <rect x="-6" y="-4" width="44" height="7" rx="2" fill="#D4AF37" />
    <rect x="-8" y="6" width="38" height="7" rx="2" fill="#B45309" />
    <ellipse cx="-44" cy="4" rx="18" ry="10" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
    <text x="-44" y="7" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="bold" fontFamily="monospace">MX-14</text>
  </g>
);

const PropFourStampPermitDoc: React.FC = () => (
  <g>
    <rect x="-72" y="-92" width="144" height="184" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
    <line x1="0" y1="-92" x2="0" y2="92" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4,4" />
    <line x1="-72" y1="0" x2="72" y2="0" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4,4" />
    {/* 4 stamps */}
    <rect x="-56" y="42" width="22" height="22" fill="none" stroke="#2563EB" strokeWidth="2" />
    <rect x="-24" y="42" width="22" height="22" fill="none" stroke="#7C3AED" strokeWidth="2" />
    <rect x="8" y="42" width="22" height="22" fill="none" stroke="#0F172A" strokeWidth="2" />
    <rect x="40" y="42" width="22" height="22" fill="none" stroke="#64748B" strokeWidth="2" />
    <text x="51" y="57" textAnchor="middle" fill="#64748B" fontSize="8" fontWeight="bold">407</text>
    <text x="-20" y="24" fill="#38BDF8" fontSize="11" fontWeight="bold" opacity="0.65">PĐ-08 //</text>
  </g>
);

const PropTornCalendarNote: React.FC = () => (
  <g>
    <polygon points="-48,-36 42,-36 48,30 -44,36" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1" />
    <line x1="-32" y1="-16" x2="26" y2="-14" stroke="#1D4ED8" strokeWidth="1.8" />
    <line x1="-30" y1="-2" x2="20" y2="0" stroke="#1D4ED8" strokeWidth="1.8" />
    <line x1="-28" y1="14" x2="40" y2="24" stroke="#1D4ED8" strokeWidth="2.2" />
  </g>
);

const PropPaperweightBlocks: React.FC = () => (
  <g>
    <rect x="-64" y="-12" width="42" height="18" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
    <rect x="22" y="-12" width="42" height="18" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
  </g>
);

const PropDeskLampIron: React.FC = () => (
  <g>
    <ellipse cx="-30" cy="0" rx="24" ry="8" fill="#0F172A" />
    <path d="M -30 0 L -42 -68 L 8 -82" fill="none" stroke="#334155" strokeWidth="5" />
    <polygon points="-4,-90 36,-72 28,-54 -12,-72" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
    <polygon points="8,-64 110,40 -40,40" fill="#FDE047" opacity="0.2" pointerEvents="none" />
  </g>
);

const PropUtilityKnifeTray: React.FC = () => (
  <g>
    <rect x="-56" y="-22" width="112" height="44" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
    <rect x="-42" y="-10" width="52" height="10" rx="2" fill="#F59E0B" />
    <polygon points="10,-8 26,-8 18,-2 10,-2" fill="#E2E8F0" />
    <rect x="-38" y="8" width="76" height="5" rx="2" fill="#CBD5E1" />
  </g>
);

const PropNightShiftLog: React.FC = () => (
  <g>
    <rect x="-56" y="-72" width="112" height="144" rx="3" fill="#334155" />
    <rect x="-46" y="-60" width="92" height="122" fill="#F8FAFC" />
    <rect x="-18" y="-76" width="36" height="12" rx="2" fill="#94A3B8" />
  </g>
);

const PropScrappedContainerPhoto: React.FC = () => (
  <g>
    <rect x="-105" y="-72" width="210" height="144" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="3" />
    <rect x="-95" y="-62" width="190" height="124" fill="#1E293B" />
    <rect x="-80" y="-44" width="110" height="12" fill="#64748B" opacity="0.7" />
    <rect x="-80" y="-20" width="160" height="68" fill="#0B0F17" />
    <circle cx="15" cy="14" r="14" fill="#F97316" opacity="0.85" />
  </g>
);

const PropCctvMonitorBai7: React.FC = () => (
  <g>
    <rect x="-100" y="-78" width="200" height="156" rx="6" fill="#0A0C10" stroke="#334155" strokeWidth="3" />
    <rect x="-88" y="-66" width="176" height="124" fill="#1E293B" />
    <rect x="-55" y="-18" width="110" height="46" fill="#0F172A" />
    <text x="-76" y="-46" fill="#94A3B8" fontSize="12" fontFamily="monospace">CAM-03 // C9</text>
  </g>
);

const PropBentFingerCrackedWatch: React.FC = () => (
  <g>
    {/* Aged weathered forearm & wrist */}
    <path d="M -220 55 L -95 36 L -95 -36 L -220 -25 Z" fill="#8C7769" stroke="#0A0B0F" strokeWidth="2.5" />
    {/* Worn leather watch strap & round dial with diagonal crack */}
    <rect x="-112" y="-42" width="32" height="84" rx="4" fill="#1C1917" stroke="#09090B" strokeWidth="2" />
    <circle cx="-96" cy="0" r="28" fill="#0F172A" stroke="#94A3B8" strokeWidth="3" />
    <circle cx="-96" cy="0" r="23" fill="#CBD5E1" opacity="0.85" />
    <line x1="-96" y1="0" x2="-96" y2="-15" stroke="#0F172A" strokeWidth="2.5" />
    <line x1="-96" y1="0" x2="-82" y2="6" stroke="#0F172A" strokeWidth="2" />
    {/* Prominent diagonal glass crack */}
    <path d="M -114 -16 L -96 -2 L -78 16" fill="none" stroke="#E2E8F0" strokeWidth="2.6" />
    <path d="M -96 -2 L -84 -10" fill="none" stroke="#E2E8F0" strokeWidth="1.5" />
    {/* Palm & weathered fingers */}
    <path d="M -80 -36 C -30 -44, 30 -40, 75 -28 L 82 26 C 35 38, -25 42, -80 34 Z" fill="#968072" stroke="#0A0B0F" strokeWidth="2.2" />
    {/* Thumb, index, middle, ring fingers */}
    <path d="M -25 -38 C 0 -64, 48 -68, 72 -52 C 74 -40, 40 -36, -5 -30 Z" fill="#8C7769" stroke="#0A0B0F" strokeWidth="2" />
    <path d="M 70 -28 L 155 -24 C 166 -22, 166 -8, 155 -7 L 74 -10 Z" fill="#968072" stroke="#0A0B0F" strokeWidth="2" />
    <path d="M 75 -8 L 165 -2 C 176 0, 176 14, 164 15 L 74 10 Z" fill="#8C7769" stroke="#0A0B0F" strokeWidth="2" />
    <path d="M 72 10 L 145 18 C 156 20, 155 33, 144 33 L 68 25 Z" fill="#856F64" stroke="#0A0B0F" strokeWidth="2" />
    {/* Distinctively bent/curled pinky finger */}
    <path d="M 55 24 C 95 28, 112 46, 86 58 C 66 64, 40 50, 32 34 Z" fill="#7A655A" stroke="#0A0B0F" strokeWidth="2.2" />
  </g>
);

