import React from "react";
import type { ThemeId, SkyPresetId } from "../types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, COLOR_PALETTE } from "../constants";

/**
 * LAYER 0: SKY, MOON / ECLIPSE, CLOUDS, THUNDER
 */
export const SkyLayer: React.FC<{
  skyPreset: SkyPresetId;
  thunderFlash?: boolean;
  theme?: ThemeId;
}> = ({ skyPreset, thunderFlash = false, theme }) => {
  const isBloodMoon = skyPreset === "blood_moon";
  const isStormy = skyPreset === "stormy_dark";
  const isEclipse = skyPreset === "eclipse_abyss";
  const isVehicle = theme === "vehicle_interior";
  const isIndoor =
    theme === "modern_indoor" ||
    (!theme && (skyPreset === "flickering_fluorescent" || skyPreset === "dim_indoor_night"));
  const isFluorescent = skyPreset === "flickering_fluorescent";

  return (
    <g className="environment-layer-0-sky">
      {/* Dynamic Sky Background Gradient with cinematic camera overscan margin */}
      <rect
        x="-400"
        y="-200"
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT + 400}
        fill={`url(#sky-grad-${skyPreset})`}
      />

      {/* Lightning Flash Overlay */}
      <rect
        x="-400"
        y="-200"
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT + 400}
        fill="#FFFFFF"
        opacity={thunderFlash ? 0.65 : 0}
        className={isStormy ? "anim-lightning-flash" : ""}
        style={{ mixBlendMode: "screen", pointerEvents: "none" }}
      />

      {/* Vehicle Ceiling vs. Indoor Hallway Ceiling vs. Outdoor Celestial Moon */}
      {isVehicle ? (
        <VehicleCabinCeilingLayer isFluorescent={isFluorescent} />
      ) : isIndoor ? (
        <IndoorCeilingLayer isFluorescent={isFluorescent} />
      ) : (
        <>
          {/* Distant Stars / Embers */}
          <g className="distant-embers" opacity="0.45">
            <circle cx="210" cy="120" r="1.5" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="340" cy="80" r="1.2" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="580" cy="150" r="1.8" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="720" cy="95" r="1" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="1120" cy="130" r="1.5" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="1280" cy="70" r="1.2" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="1450" cy="110" r="1.8" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
            <circle cx="1780" cy="160" r="1.3" fill={isEclipse ? "#34D399" : "#E2E8F0"} />
          </g>

          {/* Massive Celestial Body: Blood Moon / Pale Moon / Solar Eclipse */}
          <g className="horror-moon-group" transform="translate(1380, 240)">
            {/* Halo Glow */}
            <circle
              cx="0"
              cy="0"
              r="165"
              fill={
                isBloodMoon
                  ? "url(#blood-moon-glow-radial)"
                  : isEclipse
                  ? "url(#eclipse-glow-radial)"
                  : "url(#pale-moon-glow-radial)"
              }
              opacity="0.85"
            />

            {/* Eclipse Corona Flare Ring */}
            {isEclipse && (
              <circle
                cx="0"
                cy="0"
                r="102"
                fill="none"
                stroke="#10B981"
                strokeWidth="5"
                opacity="0.9"
                className="anim-moon-pulse"
              />
            )}

            {/* Main Moon / Black Sun Disc */}
            <circle
              cx="0"
              cy="0"
              r="95"
              fill={
                isBloodMoon
                  ? COLOR_PALETTE.accent_bright_red
                  : isEclipse
                  ? "#06070A"
                  : isStormy
                  ? "#64748B"
                  : COLOR_PALETTE.accent_fog_white
              }
              className="anim-moon-pulse"
            />

            {/* Craters / Occult Texture (when not eclipse) */}
            {!isEclipse && (
              <g>
                <ellipse cx="-25" cy="-20" rx="18" ry="14" fill={isBloodMoon ? "#991B1B" : "#475569"} opacity="0.5" />
                <ellipse cx="20" cy="25" rx="24" ry="16" fill={isBloodMoon ? "#7F1D1D" : "#334155"} opacity="0.45" />
                <circle cx="-10" cy="35" r="10" fill={isBloodMoon ? "#7F1D1D" : "#334155"} opacity="0.4" />
              </g>
            )}
          </g>

          {/* Drifting Clouds */}
          <g className="drifting-clouds-back anim-cloud-drift-slow" opacity="0.55">
            <path
              d="M -200 180 C 100 140, 300 190, 600 160 C 900 130, 1200 180, 1600 150 C 1900 120, 2100 160, 2400 140 L 2400 320 L -200 320 Z"
              fill={isBloodMoon ? "#1A0606" : isEclipse ? "#04140F" : "#0D111A"}
            />
          </g>
          <g className="drifting-clouds-front anim-cloud-drift-fast" opacity="0.75">
            <path
              d="M -100 240 C 250 200, 500 260, 850 220 C 1200 190, 1450 250, 1800 210 C 2050 180, 2250 220, 2500 200 L 2500 380 L -100 380 Z"
              fill={isBloodMoon ? "#120303" : isEclipse ? "#030E0B" : "#080B12"}
            />
          </g>

          {/* Urban Overhead Cables & Festoon Lights (when theme is urban_night_market) */}
          {theme === "urban_night_market" && <UrbanOverheadWiresAndLights />}
        </>
      )}
    </g>
  );
};

/**
 * VEHICLE INTERIOR CEILING LAYER (Trần xe uốn cong, khoang thoát hiểm, quai nắm tay vịn đu đưa, đèn trần cabin)
 */
const VehicleCabinCeilingLayer: React.FC<{ isFluorescent: boolean }> = ({ isFluorescent }) => {
  const lightColor = isFluorescent ? "#A5F3FC" : "#FDE68A";
  const lightGlow = isFluorescent ? "rgba(56, 189, 248, 0.28)" : "rgba(251, 191, 36, 0.24)";

  return (
    <g className="vehicle-ceiling-group">
      {/* 1. Curved Outer Bus Bulkhead / Roof Arch */}
      <path
        d="M 0 0 L 1920 0 L 1920 180 Q 1550 120 960 120 Q 370 120 0 180 Z"
        fill="#07090F"
        stroke="#1E293B"
        strokeWidth="2.5"
      />

      {/* 2. Inner Recessed Ceiling Panels with Seams */}
      <path
        d="M 30 0 L 1890 0 L 1890 150 Q 1520 100 960 100 Q 400 100 30 150 Z"
        fill="#0B0E17"
      />
      <line x1="40" y1="80" x2="1880" y2="80" stroke="#161F2E" strokeWidth="1.5" strokeDasharray="30,14" />
      <line x1="60" y1="40" x2="1860" y2="40" stroke="#101724" strokeWidth="1" strokeDasharray="20,10" />

      {/* 3. Roof Emergency Escape Hatch in Center */}
      <g transform="translate(960, 52)">
        <rect x="-95" y="-32" width="190" height="64" rx="5" fill="#05070C" stroke="#DC2626" strokeWidth="2" />
        <rect x="-88" y="-25" width="176" height="50" rx="3" fill="#180707" opacity="0.75" />
        <text
          x="0"
          y="2"
          textAnchor="middle"
          fill="#EF4444"
          fontSize="10"
          fontWeight="bold"
          fontFamily="monospace"
          letterSpacing="1.5"
        >
          THOÁT HIỂM / EMERGENCY EXIT
        </text>
        {/* Release latch handles */}
        <rect x="-72" y="-18" width="9" height="36" rx="2" fill="#DC2626" stroke="#991B1B" strokeWidth="1" />
        <rect x="63" y="-18" width="9" height="36" rx="2" fill="#DC2626" stroke="#991B1B" strokeWidth="1" />
      </g>

      {/* 4. Overhead Fluorescent Strip Fixtures with Flickering Downlight */}
      {/* Left Light */}
      <g transform="translate(420, 108)">
        <rect x="-140" y="-8" width="280" height="16" rx="3" fill="#05070B" stroke="#1E293B" strokeWidth="1" />
        <rect x="-132" y="-4" width="264" height="8" rx="2" fill={lightGlow} className="anim-flicker-ember" />
        <rect x="-125" y="-2" width="250" height="4" rx="1.5" fill={lightColor} className="anim-flicker-ember" />
        <ellipse cx="0" cy="18" rx="180" ry="32" fill="url(#bus-cabin-light)" pointerEvents="none" />
      </g>
      {/* Right Light */}
      <g transform="translate(1500, 108)">
        <rect x="-140" y="-8" width="280" height="16" rx="3" fill="#05070B" stroke="#1E293B" strokeWidth="1" />
        <rect x="-132" y="-4" width="264" height="8" rx="2" fill={lightGlow} className="anim-flicker-fast" />
        <rect x="-125" y="-2" width="250" height="4" rx="1.5" fill={lightColor} className="anim-flicker-fast" />
        <ellipse cx="0" cy="18" rx="180" ry="32" fill="url(#bus-cabin-light)" pointerEvents="none" />
      </g>

      {/* 5. Overhead Continuous Stainless Steel Handrail Pipe (Y = 175) */}
      <line x1="40" y1="175" x2="1880" y2="175" stroke="#475569" strokeWidth="4.5" />
      <line x1="40" y1="172" x2="1880" y2="172" stroke="#94A3B8" strokeWidth="1.2" />

      {/* 6. Swaying Hanging Hand Straps */}
      {[220, 460, 700, 960, 1220, 1460, 1700].map((strapX, idx) => (
        <g
          key={idx}
          transform={`translate(${strapX}, 175)`}
          className="anim-pendulum-sway"
          style={{ transformOrigin: "0px 0px", animationDelay: `${(idx * 0.45) % 2.7}s` }}
        >
          {/* Black leather strap */}
          <line x1="0" y1="0" x2="0" y2="52" stroke="#0F172A" strokeWidth="4" />
          <circle cx="0" cy="0" r="3.5" fill="#64748B" />
          {/* Triangular yellow/amber grip loop */}
          <polygon
            points="-13,52 13,52 0,76"
            fill="none"
            stroke="#EAB308"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="52" r="3" fill="#EAB308" />
        </g>
      ))}
    </g>
  );
};

/**
 * INDOOR CEILING LAYER (Ceiling tiles, hanging ducts, tube lights, exit sign)
 */
const IndoorCeilingLayer: React.FC<{ isFluorescent: boolean }> = ({ isFluorescent }) => {
  const tubeLightColor = isFluorescent ? "#A7F3D0" : "#FDE68A";
  const tubeGlow = isFluorescent ? "rgba(52, 211, 153, 0.28)" : "rgba(251, 191, 36, 0.24)";
  const exitGlow = isFluorescent ? "#10B981" : "#F59E0B";

  return (
    <g className="indoor-ceiling-group">
      {/* Ceiling Drop-Tile Grid Lines receding to vanishing point */}
      <g stroke="#1E293B" strokeWidth="1" opacity="0.35">
        <line x1="0" y1="120" x2="1920" y2="120" />
        <line x1="0" y1="240" x2="1920" y2="240" />
        <line x1="0" y1="360" x2="1920" y2="360" />
        <line x1="0" y1="0" x2="720" y2="440" />
        <line x1="480" y1="0" x2="840" y2="440" />
        <line x1="960" y1="0" x2="960" y2="440" />
        <line x1="1440" y1="0" x2="1080" y2="440" />
        <line x1="1920" y1="0" x2="1200" y2="440" />
      </g>

      {/* Industrial Air Ducts & Overhead Pipes */}
      <g opacity="0.6">
        <rect x="0" y="35" width="1920" height="26" fill="#0A0C10" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M 120 61 L 120 140 Q 120 160 140 160 L 320 160" fill="none" stroke="#161B26" strokeWidth="6" />
        <path d="M 1800 61 L 1800 130 Q 1800 150 1780 150 L 1600 150" fill="none" stroke="#161B26" strokeWidth="6" />
        {/* Dangling loose power wires */}
        <path d="M 680 61 Q 710 170 725 210" fill="none" stroke="#0E121A" strokeWidth="2" />
        <path d="M 1240 61 Q 1220 180 1205 230" fill="none" stroke="#0E121A" strokeWidth="2" />
      </g>

      {/* Recessed Overhead Tube Light Fixtures */}
      {/* Left Tube Fixture */}
      <g transform="translate(420, 150)">
        <rect x="-140" y="-12" width="280" height="24" rx="3" fill="#080A0F" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="-130" y="-8" width="260" height="16" rx="4" fill={tubeGlow} className="anim-flicker-ember" />
        <rect x="-120" y="-4" width="240" height="8" rx="3" fill={tubeLightColor} className="anim-flicker-ember" />
      </g>

      {/* Right Tube Fixture */}
      <g transform="translate(1500, 150)">
        <rect x="-140" y="-12" width="280" height="24" rx="3" fill="#080A0F" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="-130" y="-8" width="260" height="16" rx="4" fill={tubeGlow} className="anim-flicker-fast" />
        <rect x="-120" y="-4" width="240" height="8" rx="3" fill={tubeLightColor} className="anim-flicker-fast" />
      </g>

      {/* Mid-distance Center Tube Fixture */}
      <g transform="translate(960, 270) scale(0.65)">
        <rect x="-110" y="-10" width="220" height="20" rx="2" fill="#080A0F" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="-100" y="-6" width="200" height="12" rx="3" fill={tubeGlow} className="anim-flicker-ember" />
        <rect x="-90" y="-3" width="180" height="6" rx="2" fill={tubeLightColor} className="anim-flicker-ember" />
      </g>

      {/* Distant Glowing EXIT Emergency Sign */}
      <g transform="translate(960, 395)" className="anim-pulse-eerie">
        <rect x="-26" y="-12" width="52" height="24" rx="2" fill="#040608" stroke={exitGlow} strokeWidth="1.5" />
        <rect x="-24" y="-10" width="48" height="20" fill={exitGlow} opacity="0.22" />
        <text
          x="0"
          y="4"
          textAnchor="middle"
          fill={exitGlow}
          fontSize="10"
          fontWeight="bold"
          fontFamily="monospace"
          letterSpacing="1"
        >
          EXIT
        </text>
      </g>
    </g>
  );
};

/**
 * URBAN NIGHT MARKET OVERHEAD WIRES & FESTOON STRING LIGHTS
 */
const UrbanOverheadWiresAndLights: React.FC = () => {
  const festoonBulbs = [
    { x: 120, y: 155, color: "#F59E0B", glow: "url(#urban-neon-amber)", delay: "0s" },
    { x: 260, y: 178, color: "#EF4444", glow: "url(#blood-moon-glow-radial)", delay: "0.4s" },
    { x: 420, y: 198, color: "#06B6D4", glow: "url(#urban-neon-cyan)", delay: "0.8s" },
    { x: 580, y: 212, color: "#EC4899", glow: "url(#urban-neon-magenta)", delay: "1.2s" },
    { x: 740, y: 220, color: "#F59E0B", glow: "url(#urban-neon-amber)", delay: "0.2s" },
    { x: 900, y: 222, color: "#10B981", glow: "url(#eclipse-glow-radial)", delay: "0.6s" },
    { x: 1060, y: 218, color: "#EC4899", glow: "url(#urban-neon-magenta)", delay: "1.0s" },
    { x: 1220, y: 206, color: "#06B6D4", glow: "url(#urban-neon-cyan)", delay: "0.3s" },
    { x: 1380, y: 190, color: "#F59E0B", glow: "url(#urban-neon-amber)", delay: "0.7s" },
    { x: 1540, y: 172, color: "#EF4444", glow: "url(#blood-moon-glow-radial)", delay: "1.1s" },
    { x: 1700, y: 150, color: "#06B6D4", glow: "url(#urban-neon-cyan)", delay: "0.5s" },
    { x: 1840, y: 130, color: "#F59E0B", glow: "url(#urban-neon-amber)", delay: "0.9s" },
  ];

  return (
    <g className="urban-overhead-wires-and-lights" pointerEvents="none">
      {/* 1. Sagging high-voltage transmission cables */}
      <path
        d="M -200 70 Q 480 140 1020 150 Q 1520 145 2120 80"
        fill="none"
        stroke="#060910"
        strokeWidth="3"
        opacity="0.9"
      />
      <path
        d="M -200 110 Q 520 190 1060 200 Q 1560 185 2120 120"
        fill="none"
        stroke="#080C16"
        strokeWidth="2.5"
        opacity="0.85"
      />
      <path
        d="M -200 145 Q 600 235 1100 240 Q 1600 220 2120 155"
        fill="none"
        stroke="#05070B"
        strokeWidth="2"
        opacity="0.8"
      />

      {/* 2. Festoon string line supporting market party bulbs */}
      <path
        d="M -100 125 Q 960 255 2020 110"
        fill="none"
        stroke="#111827"
        strokeWidth="1.8"
      />

      {/* 3. Swaying bulb sockets and colorful luminous bulbs */}
      {festoonBulbs.map((bulb, idx) => (
        <g
          key={idx}
          transform={`translate(${bulb.x}, ${bulb.y})`}
          className="anim-pendulum-sway"
          style={{ transformOrigin: "0px -10px", animationDelay: bulb.delay }}
        >
          {/* Hanging cord & socket */}
          <line x1="0" y1="-8" x2="0" y2="4" stroke="#0F172A" strokeWidth="2" />
          <rect x="-3" y="2" width="6" height="5" rx="1" fill="#1E293B" />
          {/* Bulb glow halo */}
          <circle cx="0" cy="11" r="22" fill={bulb.glow} opacity="0.65" />
          {/* Luminous bulb teardrop */}
          <circle cx="0" cy="11" r="5" fill={bulb.color} className="anim-flicker-ember" />
          <circle cx="-1" cy="9" r="1.5" fill="#FFFFFF" opacity="0.8" />
        </g>
      ))}

      {/* 4. Small decorative tattered pennant triangular flags */}
      {[200, 360, 520, 680, 840, 1000, 1160, 1320, 1480, 1640, 1780].map((flagX, i) => {
        const flagY = 135 + Math.sin(i * 0.55) * 45;
        return (
          <polygon
            key={`flag-${i}`}
            points={`${flagX - 10},${flagY} ${flagX + 10},${flagY} ${flagX},${flagY + 22}`}
            fill={i % 2 === 0 ? "#1E1B4B" : "#3B0764"}
            opacity="0.5"
          />
        );
      })}
    </g>
  );
};

/**
 * LAYER 1: DISTANT BACKGROUND SILHOUETTES
 */
export const BackgroundLayer: React.FC<{ theme: ThemeId; skyPreset: SkyPresetId }> = ({
  theme,
  skyPreset,
}) => {
  const isBlood = skyPreset === "blood_moon";
  const isEclipse = skyPreset === "eclipse_abyss";
  const mountainColor = isBlood ? "#1F0808" : isEclipse ? "#071712" : "#0B0E17";
  const groveColor = isBlood ? "#140505" : isEclipse ? "#05100C" : "#080A10";

  return (
    <g className="environment-layer-1-background">
      {/* THEME 4 & 5: MODERN INDOOR CORRIDOR vs. VEHICLE INTERIOR */}
      {theme === "modern_indoor" ? (
        <IndoorCorridorBackground skyPreset={skyPreset} />
      ) : theme === "vehicle_interior" ? (
        <VehicleInteriorBackground skyPreset={skyPreset} />
      ) : theme === "urban_night_market" ? (
        <UrbanNightMarketBackground skyPreset={skyPreset} />
      ) : theme === "theme_port_guard_shack" ? (
        <PortGuardShackBackground />
      ) : theme === "theme_seaport_container_yard" ? (
        <SeaportContainerYardBackground />
      ) : theme === "theme_container_interior" ? (
        <ContainerInteriorBackground />
      ) : theme === "theme_seaport_canal_road" ? (
        <SeaportCanalRoadBackground />
      ) : theme === "theme_overpass_highway_night" ? (
        <OverpassHighwayNightBackground />
      ) : theme === "theme_scrapyard_industrial" ? (
        <ScrapyardIndustrialBackground />
      ) : theme === "theme_customs_office_interior" ? (
        <CustomsOfficeInteriorBackground />
      ) : (
        <>
          {/* Distant Misty Mountain Ridges with overscan */}
          <path
            d="M -400 580 L 0 580 C 250 480, 500 560, 750 510 C 1000 460, 1250 540, 1500 490 C 1700 450, 1850 500, 1920 480 L 2320 480 L 2320 850 L -400 850 Z"
            fill={mountainColor}
            opacity="0.8"
          />

          {/* Mid-distance Mist with overscan */}
          <rect
            x="-400"
            y="500"
            width={CANVAS_WIDTH + 800}
            height="350"
            fill={`url(#mid-mist-grad-${skyPreset})`}
            opacity="0.6"
          />
        </>
      )}

      {/* THEME 1: RURAL GRAVEYARD */}
      {theme === "rural_graveyard" && (
        <g className="graveyard-distant-elements">
          <BambooGrove x={80} y={720} height={260} scale={0.7} color={groveColor} />
          <BambooGrove x={320} y={730} height={230} scale={0.65} color={groveColor} />
          <BambooGrove x={1480} y={710} height={280} scale={0.75} color={groveColor} />
          <BambooGrove x={1700} y={725} height={240} scale={0.68} color={groveColor} />
          <g opacity="0.65" fill={groveColor}>
            <polygon points="520,680 528,680 527,650 521,650" />
            <polygon points="516,660 532,660 532,664 516,664" />
            <polygon points="760,700 766,700 765,675 761,675" />
            <polygon points="1180,690 1188,690 1187,660 1181,660" />
          </g>
        </g>
      )}

      {/* THEME 2: ABANDONED VILLAGE */}
      {theme === "abandoned_village" && (
        <g className="village-distant-elements">
          <BambooGrove x={50} y={700} height={290} scale={0.8} color={groveColor} />
          <BambooGrove x={220} y={720} height={240} scale={0.65} color={groveColor} />
          <BambooGrove x={1600} y={690} height={310} scale={0.85} color={groveColor} />
          <g opacity="0.75" fill={groveColor}>
            <path d="M 680 680 C 720 660, 780 660, 820 680 L 805 695 L 695 695 Z" />
            <rect x="715" y="695" width="70" height="40" />
            <rect x="740" y="705" width="20" height="30" fill="#030406" />
            <path d="M 1240 685 C 1270 670, 1310 670, 1340 685 L 1330 695 L 1250 695 Z" />
          </g>
        </g>
      )}

      {/* THEME 3: CURSED SWAMP (Đầm Lầy U Minh) */}
      {theme === "cursed_swamp" && (
        <g className="swamp-distant-elements">
          {/* Dense Bog Reeds / Cattails Silhouettes */}
          <SwampReeds x={100} y={750} scale={0.8} color={groveColor} />
          <SwampReeds x={300} y={740} scale={0.75} color={groveColor} />
          <SwampReeds x={700} y={745} scale={0.85} color={groveColor} />
          <SwampReeds x={1250} y={740} scale={0.8} color={groveColor} />
          <SwampReeds x={1650} y={750} scale={0.9} color={groveColor} />

          {/* Floating Will-o'-the-Wisps (Đốm Ma Trơi Lân Tinh Bay Lượn) */}
          <g className="anim-pulse-eerie">
            <circle cx="420" cy="670" r="4" fill={COLOR_PALETTE.accent_swamp_green} opacity="0.75" />
            <circle cx="890" cy="650" r="3.5" fill={COLOR_PALETTE.accent_phantom_teal} opacity="0.8" />
            <circle cx="1380" cy="660" r="4.5" fill={COLOR_PALETTE.accent_swamp_green} opacity="0.7" />
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * INDOOR CORRIDOR PERSPECTIVE BACKGROUND
 */
const IndoorCorridorBackground: React.FC<{ skyPreset: SkyPresetId }> = ({ skyPreset }) => {
  const isFluorescent = skyPreset === "flickering_fluorescent";
  const wallTone = isFluorescent ? "#091214" : "#140F0A";
  const trimTone = isFluorescent ? "#0E1E20" : "#221A12";

  return (
    <g className="indoor-corridor-perspective">
      {/* End Hallway Wall Silhouette (Receding center corridor) */}
      <rect x="760" y="440" width="400" height="360" fill={wallTone} />
      <rect x="760" y="440" width="400" height="360" fill="#05070A" opacity="0.4" />
      {/* Distant double fire door at the end of hallway */}
      <rect x="880" y="560" width="160" height="240" fill="#030406" stroke={trimTone} strokeWidth="2" />
      <line x1="960" y1="560" x2="960" y2="800" stroke={trimTone} strokeWidth="2" />
      {/* Wire glass window slits on distant doors */}
      <rect x="905" y="600" width="22" height="60" rx="2" fill={isFluorescent ? "#082B24" : "#2D1D09"} stroke={trimTone} strokeWidth="1" />
      <rect x="985" y="600" width="22" height="60" rx="2" fill={isFluorescent ? "#082B24" : "#2D1D09"} stroke={trimTone} strokeWidth="1" />
      <line x1="880" y1="710" x2="955" y2="710" stroke="#475569" strokeWidth="2.5" />
      <line x1="965" y1="710" x2="1040" y2="710" stroke="#475569" strokeWidth="2.5" />

      {/* Receding Left Hallway Wall & Door Frames */}
      <polygon points="0,0 760,440 760,800 0,800" fill={wallTone} />
      <line x1="0" y1="785" x2="760" y2="795" stroke={trimTone} strokeWidth="6" />
      <line x1="0" y1="670" x2="760" y2="720" stroke={trimTone} strokeWidth="3" />
      {/* Left Doorway 1 */}
      <polygon points="120,70 290,170 290,800 120,800" fill="#020305" stroke={trimTone} strokeWidth="3" />
      <polygon points="135,100 275,185 275,795 135,795" fill="#000000" />
      {/* Left Doorway 2 */}
      <polygon points="440,255 560,325 560,800 440,800" fill="#020305" stroke={trimTone} strokeWidth="2" />
      <polygon points="450,275 550,335 550,795 450,795" fill="#000000" />

      {/* Receding Right Hallway Wall & Door Frames */}
      <polygon points="1920,0 1160,440 1160,800 1920,800" fill={wallTone} />
      <line x1="1920" y1="785" x2="1160" y2="795" stroke={trimTone} strokeWidth="6" />
      <line x1="1920" y1="670" x2="1160" y2="720" stroke={trimTone} strokeWidth="3" />
      {/* Right Doorway 1 */}
      <polygon points="1800,70 1630,170 1630,800 1800,800" fill="#020305" stroke={trimTone} strokeWidth="3" />
      <polygon points="1785,100 1645,185 1645,795 1785,795" fill="#000000" />
      {/* Right Doorway 2 */}
      <polygon points="1480,255 1360,325 1360,800 1480,800" fill="#020305" stroke={trimTone} strokeWidth="2" />
      <polygon points="1470,275 1370,335 1370,795 1470,795" fill="#000000" />

      {/* Receding Floor Perspective Grid Lines */}
      <g stroke={trimTone} strokeWidth="1" opacity="0.45">
        <line x1="180" y1="800" x2="800" y2="800" />
        <line x1="380" y1="800" x2="860" y2="800" />
        <line x1="1540" y1="800" x2="1120" y2="800" />
        <line x1="1740" y1="800" x2="1060" y2="800" />
      </g>
    </g>
  );
};

/**
 * VEHICLE INTERIOR PERSPECTIVE & PANORAMIC WINDOWS BACKGROUND
 * 5 panoramic vehicle window bays looking out into midnight misty road,
 * structural steel pillars with emergency hammer & notices, and rows of passenger seats.
 */
const VehicleInteriorBackground: React.FC<{ skyPreset: SkyPresetId }> = ({ skyPreset }) => {
  const isFluorescent = skyPreset === "flickering_fluorescent";
  const glassTint = isFluorescent ? "#061014" : "#0A0D14";

  return (
    <g className="vehicle-interior-panoramic-background">
      {/* 1. Outside Desolate Night Road Horizon visible through glass openings */}
      <rect x="0" y="190" width={CANVAS_WIDTH} height="480" fill="#04060A" />

      {/* Passing Dark Roadside Tree Silhouettes & Telephone Wires */}
      <g className="anim-cloud-drift-fast" opacity="0.6">
        <path
          d="M -100 520 Q 150 480 350 510 Q 550 470 750 515 Q 1000 480 1250 520 Q 1500 475 1750 510 Q 2000 485 2200 520 L 2200 670 L -100 670 Z"
          fill="#020306"
        />
        {/* Telephone poles & wires */}
        <line x1="280" y1="360" x2="280" y2="670" stroke="#010204" strokeWidth="3" />
        <line x1="260" y1="390" x2="300" y2="390" stroke="#010204" strokeWidth="2" />
        <line x1="1100" y1="350" x2="1100" y2="670" stroke="#010204" strokeWidth="3" />
        <line x1="1080" y1="380" x2="1120" y2="380" stroke="#010204" strokeWidth="2" />
        <path d="M 0 400 Q 280 430 600 410 Q 1100 440 1920 405" fill="none" stroke="#020305" strokeWidth="1" opacity="0.7" />
      </g>

      {/* 2. FIVE LARGE PANORAMIC BUS WINDOW BAYS */}
      {/* Window Bay 1 (Far Left: 50 to 370) */}
      <g className="window-bay-1">
        <rect x="50" y="200" width="320" height="460" rx="10" fill={glassTint} stroke="#1E293B" strokeWidth="3.5" />
        <rect x="54" y="204" width="312" height="452" rx="8" fill="url(#bus-window-fog)" opacity="0.85" />
        {/* Twisted tree silhouettes outside */}
        <path
          d="M 60 520 Q 110 460 140 430 Q 180 390 220 370 M 140 430 Q 170 410 190 390 M 120 450 Q 80 420 70 380"
          fill="none"
          stroke="#030508"
          strokeWidth="3"
          opacity="0.8"
        />
      </g>

      {/* Window Bay 2 (Mid Left: 420 to 740) */}
      <g className="window-bay-2">
        <rect x="420" y="200" width="320" height="460" rx="10" fill={glassTint} stroke="#1E293B" strokeWidth="3.5" />
        <rect x="424" y="204" width="312" height="452" rx="8" fill="url(#bus-window-fog)" opacity="0.85" />
        {/* Bloody palm smear on glass */}
        <g transform="translate(580, 420)" opacity="0.7">
          <ellipse cx="0" cy="0" rx="10" ry="14" fill="#7F1D1D" />
          <circle cx="-9" cy="-15" r="2.5" fill="#7F1D1D" />
          <circle cx="-3" cy="-21" r="2.8" fill="#7F1D1D" />
          <circle cx="4" cy="-20" r="2.7" fill="#7F1D1D" />
          <circle cx="10" cy="-14" r="2.4" fill="#7F1D1D" />
          {/* Blood drips down */}
          <path d="M -4 14 Q -3 36 -4 55 M 3 14 Q 4 45 3 70" stroke="#7F1D1D" strokeWidth="1.5" fill="none" />
        </g>
      </g>

      {/* Window Bay 3 (Center Bay / Double Exit Doors: 790 to 1130) */}
      <g className="window-bay-3-center-doors">
        <rect x="790" y="200" width="340" height="460" rx="10" fill={glassTint} stroke="#1E293B" strokeWidth="3.5" />
        <rect x="794" y="204" width="332" height="452" rx="8" fill="url(#bus-window-fog)" opacity="0.85" />
        {/* Door split seam */}
        <line x1="960" y1="200" x2="960" y2="660" stroke="#0F172A" strokeWidth="4" />
        <line x1="960" y1="200" x2="960" y2="660" stroke="#EAB308" strokeWidth="1" strokeDasharray="18,18" />
        {/* Door safety glass dividing frames */}
        <line x1="790" y1="460" x2="1130" y2="460" stroke="#1E293B" strokeWidth="2.5" />
        {/* Internal yellow grab handles on doors */}
        <line x1="945" y1="360" x2="945" y2="520" stroke="#EAB308" strokeWidth="3" />
        <line x1="975" y1="360" x2="975" y2="520" stroke="#EAB308" strokeWidth="3" />
      </g>

      {/* Window Bay 4 (Mid Right: 1180 to 1500) */}
      <g className="window-bay-4">
        <rect x="1180" y="200" width="320" height="460" rx="10" fill={glassTint} stroke="#1E293B" strokeWidth="3.5" />
        <rect x="1184" y="204" width="312" height="452" rx="8" fill="url(#bus-window-fog)" opacity="0.85" />
        {/* Spiderweb fractured glass */}
        <g transform="translate(1340, 360)" opacity="0.8">
          <path
            d="M 0 0 L -40 -35 L -70 -25 M 0 0 L 35 -40 L 65 -30 M 0 0 L 45 40 L 80 50 M 0 0 L -30 45 L -55 75 M 0 0 L 10 -60 M 0 0 L -10 65"
            stroke="#94A3B8"
            strokeWidth="1.2"
            fill="none"
          />
          <path
            d="M -25 -20 Q 0 -30 25 -25 Q 30 0 28 25 Q 0 35 -20 28 Q -30 0 -25 -20"
            stroke="#64748B"
            strokeWidth="1"
            fill="none"
          />
        </g>
      </g>

      {/* Window Bay 5 (Far Right: 1550 to 1870) */}
      <g className="window-bay-5">
        <rect x="1550" y="200" width="320" height="460" rx="10" fill={glassTint} stroke="#1E293B" strokeWidth="3.5" />
        <rect x="1554" y="204" width="312" height="452" rx="8" fill="url(#bus-window-fog)" opacity="0.85" />
      </g>

      {/* 3. VERTICAL BULKHEAD PILLARS BETWEEN WINDOWS */}
      {/* Pillar 1 (370 to 420) with Red Emergency Hammer */}
      <rect x="370" y="190" width="50" height="470" fill="#090D16" stroke="#1E293B" strokeWidth="1.5" />
      <g transform="translate(395, 380)">
        <rect x="-8" y="-22" width="16" height="44" rx="2" fill="#04060A" stroke="#475569" strokeWidth="1" />
        {/* Red Hammer */}
        <line x1="0" y1="-14" x2="0" y2="15" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        <rect x="-6" y="-18" width="12" height="7" rx="1.5" fill="#DC2626" />
        <polygon points="-6,-15 -9,-15 -6,-12" fill="#F87171" />
      </g>

      {/* Pillar 2 (740 to 790) */}
      <rect x="740" y="190" width="50" height="470" fill="#090D16" stroke="#1E293B" strokeWidth="1.5" />

      {/* Pillar 3 (1130 to 1180) with CCTV & Warning Decal */}
      <rect x="1130" y="190" width="50" height="470" fill="#090D16" stroke="#1E293B" strokeWidth="1.5" />
      <g transform="translate(1155, 360)">
        <rect x="-14" y="-18" width="28" height="36" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <rect x="-10" y="-14" width="20" height="8" fill="#DC2626" />
        <text x="0" y="-8" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="bold">CCTV</text>
        <line x1="-10" y1="2" x2="10" y2="2" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="-8" y1="7" x2="8" y2="7" stroke="#64748B" strokeWidth="1" />
      </g>

      {/* Pillar 4 (1500 to 1550) */}
      <rect x="1500" y="190" width="50" height="470" fill="#090D16" stroke="#1E293B" strokeWidth="1.5" />

      {/* 4. LOWER INTERIOR SIDE-WALL PANELS (Y = 660 to 800) */}
      <rect x="0" y="660" width={CANVAS_WIDTH} height="140" fill="#080B12" />
      <line x1="0" y1="660" x2={CANVAS_WIDTH} y2="660" stroke="#1E293B" strokeWidth="3" />
      <line x1="0" y1="720" x2={CANVAS_WIDTH} y2="720" stroke="#111827" strokeWidth="1.5" />
      <line x1="0" y1="780" x2={CANVAS_WIDTH} y2="780" stroke="#0E131F" strokeWidth="2" />

      {/* 5. ROWS OF PASSENGER HIGH-BACK SEAT SILHOUETTES */}
      {[
        { x: 140 },
        { x: 280 },
        { x: 500 },
        { x: 640 },
        { x: 1260 },
        { x: 1400 },
        { x: 1640 },
        { x: 1780 },
      ].map((seat, i) => (
        <g key={i} transform={`translate(${seat.x}, 800)`} className="passenger-seat-silhouette">
          {/* Seat base bracket */}
          <line x1="-12" y1="0" x2="-12" y2="-80" stroke="#020306" strokeWidth="5" />
          <line x1="12" y1="0" x2="12" y2="-80" stroke="#020306" strokeWidth="5" />
          {/* Seat cushion */}
          <rect x="-32" y="-100" width="64" height="25" rx="5" fill="#05070D" stroke="#0F172A" strokeWidth="1.5" />
          {/* High backrest */}
          <path
            d="M -26 -100 L -22 -220 C -22 -235, 22 -235, 22 -220 L 26 -100 Z"
            fill="#060912"
            stroke="#151E2E"
            strokeWidth="2"
          />
          {/* Headrest */}
          <rect x="-18" y="-235" width="36" height="24" rx="4" fill="#04060A" stroke="#1E293B" strokeWidth="1" />
          {/* Top corner stainless steel grab handle */}
          <path
            d="M -18 -225 Q -18 -245 0 -245 Q 18 -245 18 -225"
            fill="none"
            stroke="#475569"
            strokeWidth="2.5"
          />
        </g>
      ))}
    </g>
  );
};

/**
 * URBAN NIGHT MARKET & CITY STREET BACKGROUND
 * Silhouetted layered skyscrapers, shophouses with fire escapes, air conditioners,
 * vibrant flickering neon signs ("夜市古玩", "HOTEL 24H", "BAR"), utility poles and street canopies.
 */
const UrbanNightMarketBackground: React.FC<{ skyPreset: SkyPresetId }> = ({ skyPreset }) => {
  const isBlood = skyPreset === "blood_moon";
  const neonPink = isBlood ? "#DC2626" : "#EC4899";
  const neonCyan = "#06B6D4";
  const neonAmber = "#F59E0B";

  return (
    <g className="urban-night-market-background">
      {/* 1. Distant Urban Light Pollution Glow at horizon */}
      <rect
        x="-400"
        y="420"
        width={CANVAS_WIDTH + 800}
        height="390"
        fill="url(#mid-mist-grad-foggy_night)"
        opacity="0.75"
      />

      {/* 2. Deep Skyline: Distant High-Rise Towers & Rooftop Antennas */}
      <g className="distant-skyscrapers" fill="#080C14">
        {/* Tower 1 (Far Left: 0 to 220) */}
        <rect x="-50" y="260" width="240" height="540" />
        <line x1="70" y1="180" x2="70" y2="260" stroke="#080C14" strokeWidth="4" />
        <circle cx="70" cy="180" r="3" fill="#EF4444" className="anim-pulse-eerie" />
        {/* Tower 2 (Mid Left: 220 to 450) */}
        <rect x="220" y="320" width="200" height="480" />
        <rect x="370" y="270" width="110" height="530" />
        <line x1="425" y1="210" x2="425" y2="270" stroke="#080C14" strokeWidth="3" />
        <circle cx="425" cy="210" r="2.5" fill="#EF4444" className="anim-pulse-eerie" />
        {/* Tower 3 (Center Towers: 550 to 980) */}
        <rect x="580" y="290" width="160" height="510" />
        <rect x="760" y="220" width="240" height="580" />
        <polygon points="850,220 880,140 910,220" fill="#060910" />
        <line x1="880" y1="90" x2="880" y2="140" stroke="#080C14" strokeWidth="3.5" />
        <circle cx="880" cy="90" r="3.5" fill="#EF4444" className="anim-pulse-eerie" />
        {/* Tower 4 (Mid Right: 1040 to 1420) */}
        <rect x="1050" y="310" width="220" height="490" />
        <rect x="1300" y="250" width="180" height="550" />
        <line x1="1390" y1="170" x2="1390" y2="250" stroke="#080C14" strokeWidth="3" />
        <circle cx="1390" cy="170" r="2.5" fill="#EF4444" className="anim-pulse-eerie" />
        {/* Tower 5 (Far Right: 1520 to 1980) */}
        <rect x="1520" y="280" width="230" height="520" />
        <rect x="1780" y="340" width="200" height="460" />
        <line x1="1635" y1="190" x2="1635" y2="280" stroke="#080C14" strokeWidth="3" />
        <circle cx="1635" cy="190" r="3" fill="#EF4444" className="anim-pulse-eerie" />
      </g>

      {/* Scattered Lit Windows in distant buildings */}
      <g className="skyscraper-windows" fill="#FEF08A" opacity="0.35">
        {[
          { x: 20, y: 340 }, { x: 50, y: 380 }, { x: 30, y: 440 }, { x: 80, y: 490 },
          { x: 250, y: 360 }, { x: 300, y: 420 }, { x: 280, y: 470 }, { x: 410, y: 310 },
          { x: 610, y: 350 }, { x: 670, y: 400 }, { x: 630, y: 480 }, { x: 800, y: 260 },
          { x: 850, y: 320 }, { x: 920, y: 280 }, { x: 810, y: 410 }, { x: 940, y: 460 },
          { x: 1080, y: 370 }, { x: 1150, y: 440 }, { x: 1210, y: 390 }, { x: 1330, y: 300 },
          { x: 1410, y: 360 }, { x: 1370, y: 450 }, { x: 1560, y: 330 }, { x: 1620, y: 410 },
          { x: 1690, y: 360 }, { x: 1820, y: 390 }, { x: 1880, y: 450 },
        ].map((w, idx) => (
          <rect key={idx} x={w.x} y={w.y} width={7} height={11} rx={1} />
        ))}
      </g>

      {/* 3. Mid-Ground Layer: Commercial Shophouses, Alleys & Rooftops (Y = 460 to 800) */}
      <g className="midground-shophouses" fill="#0A0E17">
        {/* Shophouse block 1: Left (0 to 360) */}
        <polygon points="-50,470 190,470 190,490 350,490 350,800 -50,800" />
        {/* Rooftop Water Tank on Shophouse 1 */}
        <ellipse cx="90" cy="450" rx="20" ry="8" fill="#0F172A" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="70" y="450" width="40" height="20" fill="#0A0E17" stroke="#1E293B" strokeWidth="1.5" />
        <line x1="75" y1="470" x2="75" y2="480" stroke="#1E293B" strokeWidth="2" />
        <line x1="105" y1="470" x2="105" y2="480" stroke="#1E293B" strokeWidth="2" />

        {/* Shophouse block 2: Mid-Left (370 to 760) */}
        <polygon points="370,510 520,510 520,530 760,530 760,800 370,800" />
        {/* Zig-Zag Fire Escape Staircase on Shophouse 2 */}
        <g stroke="#1E293B" strokeWidth="2" fill="none">
          <polyline points="480,550 515,580 480,610 515,640 480,670 515,700" />
          <line x1="475" y1="550" x2="520" y2="550" strokeWidth="3" />
          <line x1="475" y1="610" x2="520" y2="610" strokeWidth="3" />
          <line x1="475" y1="670" x2="520" y2="670" strokeWidth="3" />
        </g>

        {/* Shophouse block 3: Center-Right (1120 to 1540) */}
        <polygon points="1120,520 1340,520 1340,480 1540,480 1540,800 1120,800" />
        {/* AC outdoor condenser units */}
        <rect x="1150" y="560" width="28" height="20" rx="2" fill="#0F172A" stroke="#1E293B" strokeWidth="1" />
        <circle cx="1160" cy="570" r="6" fill="none" stroke="#334155" strokeWidth="1" />
        <rect x="1260" y="620" width="28" height="20" rx="2" fill="#0F172A" stroke="#1E293B" strokeWidth="1" />
        <circle cx="1270" cy="630" r="6" fill="none" stroke="#334155" strokeWidth="1" />

        {/* Shophouse block 4: Far-Right (1560 to 1980) */}
        <polygon points="1560,500 1780,500 1780,470 1980,470 1980,800 1560,800" />
      </g>

      {/* 4. Vivid Glowing Neon Signs on Shophouse Facades */}
      {/* Neon Sign 1: Vertical Cyan & Magenta Sign "NIGHT MARKET / 夜市" (Left Shophouse: X = 230) */}
      <g transform="translate(230, 520)">
        <line x1="-12" y1="10" x2="0" y2="10" stroke="#1E293B" strokeWidth="2.5" />
        <line x1="-12" y1="130" x2="0" y2="130" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="0" y="0" width="46" height="150" rx="4" fill="#05070B" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="4" y="4" width="38" height="142" rx="3" fill="url(#urban-neon-cyan)" opacity="0.35" />
        <rect x="4" y="4" width="38" height="142" rx="3" fill="none" stroke={neonCyan} strokeWidth="2" className="anim-flicker-ember" />
        <g fill={neonPink} textAnchor="middle" fontSize="18" fontWeight="bold" fontFamily="monospace" className="anim-flicker-fast">
          <text x="23" y="34">夜</text>
          <text x="23" y="68">市</text>
          <text x="23" y="102">古</text>
          <text x="23" y="134">玩</text>
        </g>
      </g>

      {/* Neon Sign 2: Horizontal Amber Sign "HOTEL 24H" (X = 610) */}
      <g transform="translate(610, 560)">
        <rect x="-8" y="-18" width="126" height="38" rx="4" fill="#04060A" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="-5" y="-15" width="120" height="32" rx="3" fill="url(#urban-neon-amber)" opacity="0.3" />
        <rect x="-5" y="-15" width="120" height="32" rx="3" fill="none" stroke={neonAmber} strokeWidth="1.8" className="anim-flicker-ember" />
        <text
          x="55"
          y="6"
          textAnchor="middle"
          fill={neonAmber}
          fontSize="14"
          fontWeight="bold"
          fontFamily="monospace"
          letterSpacing="2"
          className="anim-flicker-ember"
        >
          HOTEL 24H
        </text>
      </g>

      {/* Neon Sign 3: Flashing Downward Arrow Neon Sign (Center Alley: X = 960) */}
      <g transform="translate(960, 580)" className="anim-pulse-eerie">
        <polygon points="-16,-20 16,-20 16,5 30,5 0,35 -30,5 -16,5" fill="#030508" stroke="#334155" strokeWidth="1.5" />
        <polygon
          points="-12,-16 12,-16 12,3 24,3 0,28 -24,3 -12,3"
          fill="none"
          stroke={neonPink}
          strokeWidth="2.5"
        />
        <circle cx="0" cy="0" r="18" fill="url(#urban-neon-magenta)" opacity="0.45" />
      </g>

      {/* Neon Sign 4: Vertical Glowing Sign "BAR" (Right Shophouse: X = 1460) */}
      <g transform="translate(1460, 510)">
        <rect x="0" y="0" width="42" height="135" rx="4" fill="#05070B" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="4" y="4" width="34" height="127" rx="3" fill="none" stroke={neonCyan} strokeWidth="1.8" className="anim-flicker-fast" />
        <g fill={neonAmber} textAnchor="middle" fontSize="16" fontWeight="bold" fontFamily="monospace" className="anim-flicker-ember">
          <text x="21" y="32">B</text>
          <text x="21" y="60">A</text>
          <text x="21" y="88">R</text>
          <text x="21" y="118">⚚</text>
        </g>
      </g>

      {/* 5. Utility Poles with Tangled Wire Bundles */}
      <g className="utility-pole-left">
        <rect x="325" y="380" width="10" height="420" fill="#060910" stroke="#1E293B" strokeWidth="1" />
        <line x1="290" y1="410" x2="370" y2="410" stroke="#060910" strokeWidth="5" />
        <line x1="295" y1="435" x2="365" y2="435" stroke="#060910" strokeWidth="4" />
        <rect x="340" y="420" width="22" height="40" rx="3" fill="#0B1220" stroke="#1E293B" strokeWidth="1.5" />
        <circle cx="295" cy="406" r="3" fill="#475569" />
        <circle cx="365" cy="406" r="3" fill="#475569" />
        <path d="M 330 435 Q 315 480 325 520" fill="none" stroke="#04060A" strokeWidth="2" />
        <path d="M 345 440 Q 365 490 335 540" fill="none" stroke="#04060A" strokeWidth="1.8" />
      </g>

      <g className="utility-pole-right">
        <rect x="1675" y="390" width="10" height="410" fill="#060910" stroke="#1E293B" strokeWidth="1" />
        <line x1="1640" y1="420" x2="1720" y2="420" stroke="#060910" strokeWidth="5" />
        <circle cx="1645" cy="416" r="3" fill="#475569" />
        <circle cx="1715" cy="416" r="3" fill="#475569" />
        <path d="M 1680 430 Q 1660 480 1675 530" fill="none" stroke="#04060A" strokeWidth="2" />
      </g>

      {/* 6. Distant Market Canopy Silhouettes */}
      <g className="distant-stalls" fill="#080C14" opacity="0.85">
        <polygon points="120,740 260,720 280,800 100,800" />
        <polygon points="680,735 840,715 860,800 660,800" />
        <polygon points="980,730 1140,710 1160,800 960,800" />
        <polygon points="1520,735 1680,720 1700,800 1500,800" />
      </g>
    </g>
  );
};

/**
 * PROCEDURAL BAMBOO GROVE
 */
const BambooGrove: React.FC<{
  x: number;
  y: number;
  height: number;
  scale: number;
  color: string;
}> = ({ x, y, height, scale, color }) => {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} className="anim-bamboo-sway">
      <BambooCulm xOffset={-30} height={height * 0.9} tilt={-8} color={color} />
      <BambooCulm xOffset={-10} height={height} tilt={-4} color={color} />
      <BambooCulm xOffset={12} height={height * 1.05} tilt={5} color={color} />
      <BambooCulm xOffset={32} height={height * 0.85} tilt={9} color={color} />
      <BambooCulm xOffset={50} height={height * 0.75} tilt={14} color={color} />
    </g>
  );
};

const BambooCulm: React.FC<{
  xOffset: number;
  height: number;
  tilt: number;
  color: string;
}> = ({ xOffset, height, tilt, color }) => {
  return (
    <g transform={`translate(${xOffset}, 0) rotate(${tilt})`}>
      <path
        d={`M -4 0 L -3 ${-height * 0.3} L -2 ${-height * 0.6} L 0 ${-height} L 4 ${-height} L 3 ${-height * 0.6} L 4 ${-height * 0.3} L 5 0 Z`}
        fill={color}
      />
      <ellipse cx="0" cy={-height * 0.25} rx="6" ry="1.5" fill="#000000" />
      <ellipse cx="0" cy={-height * 0.5} rx="5" ry="1.4" fill="#000000" />
      <ellipse cx="0" cy={-height * 0.75} rx="4" ry="1.2" fill="#000000" />
      <path
        d={`M 0 ${-height * 0.5} C 15 ${-height * 0.52}, 30 ${-height * 0.48}, 42 ${-height * 0.44} C 25 ${-height * 0.47}, 10 ${-height * 0.49}, 0 ${-height * 0.5} Z`}
        fill={color}
      />
      <path
        d={`M 0 ${-height * 0.75} C -18 ${-height * 0.77}, -35 ${-height * 0.72}, -48 ${-height * 0.68} C -30 ${-height * 0.72}, -12 ${-height * 0.74}, 0 ${-height * 0.75} Z`}
        fill={color}
      />
    </g>
  );
};

/**
 * PROCEDURAL SWAMP REEDS (Bụi lau sậy đầm lầy)
 */
const SwampReeds: React.FC<{ x: number; y: number; scale: number; color: string }> = ({
  x,
  y,
  scale,
  color,
}) => {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} className="anim-bamboo-sway">
      <path d="M 0 0 Q -10 -80 -25 -160 L -22 -160 Q -8 -80 2 0 Z" fill={color} />
      <path d="M 5 0 Q 8 -90 18 -180 L 21 -180 Q 11 -90 7 0 Z" fill={color} />
      <path d="M -8 0 Q -18 -60 -35 -130 L -33 -130 Q -15 -60 -5 0 Z" fill={color} />
      <path d="M 12 0 Q 25 -70 42 -140 L 45 -140 Q 28 -70 15 0 Z" fill={color} />
      {/* Cattail head cylinders */}
      <ellipse cx="-24" cy="-140" rx="3.5" ry="18" fill="#000" transform="rotate(-10, -24, -140)" />
      <ellipse cx="19" cy="-160" rx="3.5" ry="20" fill="#000" transform="rotate(7, 19, -160)" />
    </g>
  );
};

/**
 * VEHICLE INTERIOR FLOOR LAYER (Sàn xe buýt cao su chống trượt, vạch vàng an toàn, nắp khoang động cơ)
 */
const VehicleFloorLayer: React.FC = () => {
  return (
    <g className="environment-layer-2-ground-vehicle">
      {/* 1. Solid Heavy-Duty Transit Floor with overscan */}
      <rect
        x="-400"
        y={GROUND_Y}
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT - GROUND_Y + 400}
        fill="#06080F"
      />

      {/* 2. Ribbed Anti-Slip Rubber Floor Grooves */}
      <g stroke="#0E131E" strokeWidth="2" opacity="0.8">
        <line x1="-400" y1={GROUND_Y + 25} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 25} />
        <line x1="-400" y1={GROUND_Y + 50} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 50} />
        <line x1="-400" y1={GROUND_Y + 75} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 75} />
        <line x1="-400" y1={GROUND_Y + 100} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 100} />
        <line x1="-400" y1={GROUND_Y + 130} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 130} />
        <line x1="-400" y1={GROUND_Y + 165} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 165} />
        <line x1="-400" y1={GROUND_Y + 205} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 205} />
        <line x1="-400" y1={GROUND_Y + 245} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 245} />
      </g>

      {/* 3. Vivid Yellow Safety Caution Boundary Lines along Ground Line Y = 800 */}
      <line x1="-400" y1={GROUND_Y} x2={CANVAS_WIDTH + 400} y2={GROUND_Y} stroke="#CA8A04" strokeWidth="3" />
      <line
        x1="-400"
        y1={GROUND_Y + 8}
        x2={CANVAS_WIDTH + 400}
        y2={GROUND_Y + 8}
        stroke="#EAB308"
        strokeWidth="2.5"
        strokeDasharray="26,14"
      />

      {/* 4. Recessed Center Aisle Engine Access Hatch */}
      <g transform={`translate(960, ${GROUND_Y + 70})`}>
        <rect x="-120" y="-30" width="240" height="120" rx="4" fill="#080C14" stroke="#1E293B" strokeWidth="2" />
        <line x1="-120" y1="30" x2="120" y2="30" stroke="#151E2E" strokeWidth="1.5" />
        {/* Recessed lift rings */}
        <circle cx="-70" cy="30" r="8" fill="none" stroke="#64748B" strokeWidth="2.5" />
        <circle cx="70" cy="30" r="8" fill="none" stroke="#64748B" strokeWidth="2.5" />
      </g>

      {/* 5. Subtle wheel well arches on far left & far right */}
      <path d={`M 0 ${GROUND_Y} Q 90 ${GROUND_Y - 24} 180 ${GROUND_Y} L 0 ${GROUND_Y} Z`} fill="#05070D" />
      <path d={`M 1740 ${GROUND_Y} Q 1830 ${GROUND_Y - 24} 1920 ${GROUND_Y} L 1920 ${GROUND_Y} Z`} fill="#05070D" />
    </g>
  );
};

/**
 * URBAN NIGHT MARKET GROUND LAYER (Sàn bê tông / mặt đường nhựa ẩm ướt, bóng loáng, vạch vàng, nắp cống bốc hơi)
 */
const UrbanNightMarketGroundLayer: React.FC = () => {
  return (
    <g className="environment-layer-2-ground-urban">
      {/* 1. Heavy Wet Asphalt Road Surface with Overscan */}
      <rect
        x="-400"
        y={GROUND_Y}
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT - GROUND_Y + 400}
        fill="#07090F"
      />

      {/* 2. Elevated Sidewalk Curb Line (Y = 800px) */}
      <rect x="-400" y={GROUND_Y} width={CANVAS_WIDTH + 800} height="12" fill="#131B2A" />
      <line x1="-400" y1={GROUND_Y} x2={CANVAS_WIDTH + 400} y2={GROUND_Y} stroke="#334155" strokeWidth="2.5" />
      <line x1="-400" y1={GROUND_Y + 12} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 12} stroke="#0A0E17" strokeWidth="2" />

      {/* Curb Stone Vertical Joints */}
      <g stroke="#090D14" strokeWidth="1.5" opacity="0.75">
        {[0, 140, 280, 420, 560, 700, 840, 980, 1120, 1260, 1400, 1540, 1680, 1820].map((jointX, idx) => (
          <line key={idx} x1={jointX} y1={GROUND_Y} x2={jointX} y2={GROUND_Y + 12} />
        ))}
      </g>

      {/* 3. Sidewalk Hazard Striping (Painted yellow-black caution curb) */}
      <line
        x1="-400"
        y1={GROUND_Y + 3}
        x2={CANVAS_WIDTH + 400}
        y2={GROUND_Y + 3}
        stroke="#EAB308"
        strokeWidth="2.5"
        strokeDasharray="36,24"
        opacity="0.85"
      />

      {/* 4. Wet Asphalt Pavement Specular Neon Reflections */}
      <ellipse cx="260" cy={GROUND_Y + 50} rx="160" ry="24" fill="url(#wet-street-reflection-grad)" opacity="0.8" />
      <ellipse cx="680" cy={GROUND_Y + 70} rx="210" ry="28" fill="url(#wet-street-reflection-grad)" opacity="0.7" />
      <ellipse cx="1460" cy={GROUND_Y + 55} rx="190" ry="26" fill="url(#wet-street-reflection-grad)" opacity="0.75" />

      {/* 5. Heavy Cast-Iron Storm Drain / Manhole Cover (X = 960, Y = GROUND_Y + 95) */}
      <g transform={`translate(960, ${GROUND_Y + 95})`}>
        <ellipse cx="0" cy="0" rx="68" ry="22" fill="#030508" stroke="#1E293B" strokeWidth="2.5" />
        <ellipse cx="0" cy="0" rx="60" ry="18" fill="#0B101D" stroke="#334155" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="42" ry="12" fill="#070A12" stroke="#1E293B" strokeWidth="1.5" />
        <line x1="-28" y1="0" x2="28" y2="0" stroke="#020305" strokeWidth="3" />
        <line x1="-20" y1="-5" x2="20" y2="-5" stroke="#020305" strokeWidth="2.5" />
        <line x1="-20" y1="5" x2="20" y2="5" stroke="#020305" strokeWidth="2.5" />
        {/* Steam wisps rising up from sewer vents */}
        <path
          d="M -12 -5 Q -25 -40 -15 -80 Q -5 -120 -20 -150"
          fill="none"
          stroke="url(#swirling-mist-grad)"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.55"
          className="anim-fog-wave-slow"
        />
        <path
          d="M 10 -5 Q 25 -45 12 -85 Q 0 -125 18 -155"
          fill="none"
          stroke="url(#swirling-mist-grad)"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.45"
          className="anim-fog-wave-fast"
        />
      </g>

      {/* 6. Receding Asphalt Road Lane Dividers */}
      <g stroke="#E2E8F0" strokeWidth="2" strokeDasharray="50,45" opacity="0.3">
        <line x1="-400" y1={GROUND_Y + 160} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 160} />
      </g>
    </g>
  );
};

/**
 * LAYER 2: MAIN GROUND (Y = 800px)
 */
export const MainGroundLayer: React.FC<{ theme?: ThemeId }> = ({ theme }) => {
  if (theme === "vehicle_interior") {
    return <VehicleFloorLayer />;
  }

  if (theme === "urban_night_market") {
    return <UrbanNightMarketGroundLayer />;
  }

  if (
    theme === "theme_port_guard_shack" ||
    theme === "theme_seaport_container_yard" ||
    theme === "theme_container_interior" ||
    theme === "theme_seaport_canal_road" ||
    theme === "theme_overpass_highway_night" ||
    theme === "theme_scrapyard_industrial" ||
    theme === "theme_customs_office_interior"
  ) {
    return <IndustrialPortGroundLayer theme={theme} />;
  }

  if (theme === "modern_indoor") {
    return (
      <g className="environment-layer-2-ground-indoor">
        {/* Solid Indoor Floor with overscan */}
        <rect
          x="-400"
          y={GROUND_Y}
          width={CANVAS_WIDTH + 800}
          height={CANVAS_HEIGHT - GROUND_Y + 400}
          fill={COLOR_PALETTE.silhouette_primary}
        />
        {/* Floor Sheen Line & Base Trim */}
        <line x1="-400" y1={GROUND_Y} x2={CANVAS_WIDTH + 400} y2={GROUND_Y} stroke="#1E293B" strokeWidth="2" />
        <line x1="-400" y1={GROUND_Y + 12} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 12} stroke="#0B0F17" strokeWidth="2" />
        {/* Polished Floor Tile Seams */}
        <g stroke="#141A24" strokeWidth="1.5" opacity="0.6">
          <line x1="160" y1={GROUND_Y} x2="80" y2={CANVAS_HEIGHT} />
          <line x1="420" y1={GROUND_Y} x2="340" y2={CANVAS_HEIGHT} />
          <line x1="720" y1={GROUND_Y} x2="680" y2={CANVAS_HEIGHT} />
          <line x1="960" y1={GROUND_Y} x2="960" y2={CANVAS_HEIGHT} />
          <line x1="1200" y1={GROUND_Y} x2="1240" y2={CANVAS_HEIGHT} />
          <line x1="1500" y1={GROUND_Y} x2="1580" y2={CANVAS_HEIGHT} />
          <line x1="1760" y1={GROUND_Y} x2="1840" y2={CANVAS_HEIGHT} />
          <line x1="-400" y1={GROUND_Y + 60} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 60} />
          <line x1="-400" y1={GROUND_Y + 140} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 140} />
          <line x1="-400" y1={GROUND_Y + 220} x2={CANVAS_WIDTH + 400} y2={GROUND_Y + 220} />
        </g>
      </g>
    );
  }

  return (
    <g className="environment-layer-2-ground">
      <rect
        x="-400"
        y={GROUND_Y}
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT - GROUND_Y + 400}
        fill={COLOR_PALETTE.silhouette_primary}
      />
      <path
        d={`M -400 ${GROUND_Y}
           L 0 ${GROUND_Y} 
           Q 250 ${GROUND_Y} 400 ${GROUND_Y - 8}
           Q 600 ${GROUND_Y} 780 ${GROUND_Y + 6}
           Q 960 ${GROUND_Y} 1150 ${GROUND_Y - 10}
           Q 1320 ${GROUND_Y} 1500 ${GROUND_Y + 8}
           Q 1670 ${GROUND_Y} 1920 ${GROUND_Y}
           L 2320 ${GROUND_Y}
           L 2320 ${CANVAS_HEIGHT + 400} L -400 ${CANVAS_HEIGHT + 400} Z`}
        fill={COLOR_PALETTE.silhouette_primary}
      />
      <g fill={COLOR_PALETTE.silhouette_secondary}>
        <path d={`M 150 ${GROUND_Y} L 155 ${GROUND_Y - 22} L 158 ${GROUND_Y} L 164 ${GROUND_Y - 28} L 168 ${GROUND_Y} L 174 ${GROUND_Y - 18} L 178 ${GROUND_Y} Z`} />
        <path d={`M 450 ${GROUND_Y - 6} L 454 ${GROUND_Y - 28} L 458 ${GROUND_Y - 6} L 465 ${GROUND_Y - 35} L 470 ${GROUND_Y - 6} L 476 ${GROUND_Y - 20} L 480 ${GROUND_Y - 6} Z`} />
        <path d={`M 820 ${GROUND_Y + 4} L 826 ${GROUND_Y - 20} L 830 ${GROUND_Y + 4} L 838 ${GROUND_Y - 30} L 843 ${GROUND_Y + 4} Z`} />
        <path d={`M 1180 ${GROUND_Y - 7} L 1185 ${GROUND_Y - 28} L 1190 ${GROUND_Y - 7} L 1198 ${GROUND_Y - 34} L 1204 ${GROUND_Y - 7} L 1210 ${GROUND_Y - 22} L 1215 ${GROUND_Y - 7} Z`} />
        <path d={`M 1540 ${GROUND_Y + 6} L 1545 ${GROUND_Y - 20} L 1550 ${GROUND_Y + 6} L 1558 ${GROUND_Y - 32} L 1563 ${GROUND_Y + 6} Z`} />
        <path d={`M 1820 ${GROUND_Y} L 1826 ${GROUND_Y - 26} L 1832 ${GROUND_Y} L 1840 ${GROUND_Y - 36} L 1846 ${GROUND_Y} L 1852 ${GROUND_Y - 22} L 1858 ${GROUND_Y} Z`} />
      </g>
    </g>
  );
};

/**
 * LAYER 3: FOREGROUND
 */
export const ForegroundLayer: React.FC<{
  fogDensity: number;
  skyPreset: SkyPresetId;
  theme?: ThemeId;
  showVignette?: boolean;
}> = ({ fogDensity, theme, showVignette = true }) => {
  const isVehicle = theme === "vehicle_interior";
  const isIndoor = theme === "modern_indoor";

  return (
    <g className="environment-layer-3-foreground" pointerEvents="none">
      <g className="anim-fog-wave-slow" opacity={fogDensity * 0.85}>
        <path
          d={`M -200 ${GROUND_Y - 140} 
             C 150 ${GROUND_Y - 220}, 450 ${GROUND_Y - 60}, 850 ${GROUND_Y - 180} 
             C 1250 ${GROUND_Y - 240}, 1650 ${GROUND_Y - 90}, 2100 ${GROUND_Y - 190} 
             L 2100 ${CANVAS_HEIGHT} L -200 ${CANVAS_HEIGHT} Z`}
          fill="url(#ground-fog-grad)"
        />
      </g>
      <g className="anim-fog-wave-fast" opacity={fogDensity * 0.75}>
        <path
          d={`M -150 ${GROUND_Y - 80} 
             C 200 ${GROUND_Y - 170}, 600 ${GROUND_Y - 40}, 1050 ${GROUND_Y - 150} 
             C 1450 ${GROUND_Y - 200}, 1800 ${GROUND_Y - 70}, 2200 ${GROUND_Y - 140} 
             L 2200 ${CANVAS_HEIGHT} L -150 ${CANVAS_HEIGHT} Z`}
          fill="url(#ground-fog-grad)"
        />
      </g>

      {/* Foreground Framing Elements */}
      {isVehicle ? (
        <g className="vehicle-foreground-framing">
          {/* Vertical Yellow Stanchion Poles with red STOP buttons spanning from ceiling rail (175) to floor (800) */}
          {[280, 720, 1200, 1640].map((poleX, idx) => (
            <g key={idx}>
              {/* Main heavy-duty yellow pole tube */}
              <line x1={poleX} y1="175" x2={poleX} y2={GROUND_Y} stroke="#CA8A04" strokeWidth="8" />
              <line x1={poleX - 1.5} y1="175" x2={poleX - 1.5} y2={GROUND_Y} stroke="#EAB308" strokeWidth="4" />
              <line x1={poleX - 2.5} y1="175" x2={poleX - 2.5} y2={GROUND_Y} stroke="#FEF08A" strokeWidth="1" opacity="0.6" />

              {/* Floor mounting flange collar */}
              <rect x={poleX - 10} y={GROUND_Y - 8} width="20" height="8" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
              <line x1={poleX - 12} y1={GROUND_Y} x2={poleX + 12} y2={GROUND_Y} stroke="#EAB308" strokeWidth="2" />

              {/* Red STOP Bell Button Module mounted at chest height (Y = 560) */}
              <g transform={`translate(${poleX}, 560)`}>
                <rect x="-8" y="-18" width="16" height="36" rx="3" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
                <rect x="-5" y="-12" width="10" height="24" rx="2" fill="#EF4444" />
                <circle cx="0" cy="0" r="3" fill="#FEE2E2" className="anim-pulse-eerie" />
              </g>
            </g>
          ))}

          {/* Claustrophobic Darkness Edge Vignettes */}
          <rect x="0" y="0" width="120" height={CANVAS_HEIGHT} fill="url(#left-shadow-vignette)" opacity="0.85" />
          <rect x={CANVAS_WIDTH - 120} y="0" width="120" height={CANVAS_HEIGHT} fill="url(#right-shadow-vignette)" opacity="0.85" />
        </g>
      ) : isIndoor ? (
        <g className="indoor-foreground-framing">
          {/* Left Doorway Jamb Frame */}
          <path d="M 0 0 L 70 0 L 50 1080 L 0 1080 Z" fill={COLOR_PALETTE.silhouette_primary} />
          {/* Right Doorway Jamb Frame */}
          <path d="M 1920 0 L 1850 0 L 1870 1080 L 1920 1080 Z" fill={COLOR_PALETTE.silhouette_primary} />
          {/* Top Hanging Ceiling Duct Silhouette */}
          <path d="M 0 0 L 320 0 L 260 70 L 0 50 Z" fill={COLOR_PALETTE.silhouette_primary} />
          <path d="M 1920 0 L 1600 0 L 1660 70 L 1920 50 Z" fill={COLOR_PALETTE.silhouette_primary} />
        </g>
      ) : theme === "urban_night_market" ? (
        <UrbanForegroundFraming />
      ) : theme === "theme_port_guard_shack" || theme === "theme_container_interior" || theme === "theme_customs_office_interior" ? (
        <g className="industrial-indoor-framing">
          <path d="M 0 0 L 65 0 L 45 1080 L 0 1080 Z" fill={COLOR_PALETTE.silhouette_primary} />
          <path d="M 1920 0 L 1855 0 L 1875 1080 L 1920 1080 Z" fill={COLOR_PALETTE.silhouette_primary} />
          <path d="M 0 0 L 1920 0 L 1920 42 L 0 42 Z" fill={COLOR_PALETTE.silhouette_primary} />
        </g>
      ) : theme === "theme_overpass_highway_night" ? (
        <g className="overpass-foreground-framing">
          <path d="M 0 0 L 1920 0 L 1920 95 Q 960 55 0 95 Z" fill={COLOR_PALETTE.silhouette_primary} />
          <path d="M 0 95 L 140 95 L 95 1080 L 0 1080 Z" fill={COLOR_PALETTE.silhouette_primary} opacity="0.85" />
        </g>
      ) : (
        <>
          {/* Overhanging Branches */}
          <path
            d="M 0 0 C 80 40, 150 90, 210 160 C 230 185, 270 210, 310 230 C 270 220, 230 190, 190 145 C 130 85, 60 30, 0 15 Z"
            fill={COLOR_PALETTE.silhouette_primary}
          />
          <path
            d="M 1920 0 C 1820 50, 1720 110, 1630 185 C 1600 210, 1540 235, 1490 255 C 1545 240, 1605 210, 1655 165 C 1740 95, 1830 35, 1920 18 Z"
            fill={COLOR_PALETTE.silhouette_primary}
          />
        </>
      )}

      {/* Cinematic Vignette */}
      {showVignette && (
        <rect
          x="0"
          y="0"
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          fill="url(#vignette-grad)"
          style={{ mixBlendMode: "multiply" }}
        />
      )}
    </g>
  );
};

/**
 * URBAN FOREGROUND FRAMING (Cột đèn đường cổ điển hắt sáng xuống, dây điện rủ góc máy)
 */
const UrbanForegroundFraming: React.FC = () => {
  return (
    <g className="urban-foreground-framing">
      {/* 1. Vintage Cast-Iron Streetlamp on Far-Left (X = 50) */}
      <g className="streetlamp-framing">
        <path d="M 35 1080 L 45 420 L 55 420 L 65 1080 Z" fill={COLOR_PALETTE.silhouette_primary} />
        <polygon points="25,1080 75,1080 65,1020 35,1020" fill={COLOR_PALETTE.silhouette_secondary} />
        <path
          d="M 50 440 C 50 360, 110 330, 130 360 L 130 390"
          fill="none"
          stroke={COLOR_PALETTE.silhouette_primary}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 50 400 Q 80 400 100 420"
          fill="none"
          stroke={COLOR_PALETTE.silhouette_primary}
          strokeWidth="3.5"
        />
        {/* Hanging Lantern housing */}
        <g transform="translate(130, 390)">
          <polygon points="-16,0 16,0 0,-12" fill={COLOR_PALETTE.silhouette_primary} />
          <polygon points="-14,0 14,0 10,32 -10,32" fill="url(#tent-warm-lantern)" opacity="0.75" />
          <polygon points="-14,0 14,0 10,32 -10,32" fill="none" stroke={COLOR_PALETTE.silhouette_primary} strokeWidth="2.5" />
          <circle cx="0" cy="14" r="5" fill="#FEF08A" className="anim-flicker-ember" />
          <polygon
            points="0,20 -110,650 250,650"
            fill="url(#tent-warm-lantern)"
            opacity="0.18"
            style={{ mixBlendMode: "screen", pointerEvents: "none" }}
          />
        </g>
      </g>

      {/* 2. Top-Right Dangling Severed Cable */}
      <path
        d="M 1920 0 Q 1810 110 1830 180"
        fill="none"
        stroke={COLOR_PALETTE.silhouette_primary}
        strokeWidth="3.5"
      />
      <circle cx="1830" cy="180" r="2.5" fill="#EF4444" className="anim-flicker-fast" />

      {/* 3. Vignette shadows at extreme screen borders */}
      <rect x="0" y="0" width="100" height={CANVAS_HEIGHT} fill="url(#left-shadow-vignette)" opacity="0.75" />
      <rect x={CANVAS_WIDTH - 100} y="0" width="100" height={CANVAS_HEIGHT} fill="url(#right-shadow-vignette)" opacity="0.75" />
    </g>
  );
};

/* ============================================================================
 * PORT / INDUSTRIAL HORROR THEMES (6 NEW THEMES)
 * ============================================================================ */

const PortGuardShackBackground: React.FC = () => (
  <g className="theme-port-guard-shack-bg">
    <rect x="-400" y="-100" width="2720" height="960" fill="#0B0F15" />
    {/* Corrugated tin wall vertical ribs */}
    <g stroke="#161D26" strokeWidth="6" opacity="0.7">
      {Array.from({ length: 24 }).map((_, i) => (
        <line key={i} x1={i * 90 - 120} y1="120" x2={i * 90 - 120} y2={GROUND_Y} />
      ))}
    </g>
    {/* Rust patches */}
    <ellipse cx="420" cy="480" rx="180" ry="90" fill="#3B1D12" opacity="0.22" />
    <ellipse cx="1480" cy="560" rx="220" ry="110" fill="#3B1D12" opacity="0.2" />
    {/* Sloped tin roof & steel purlins */}
    <polygon points="-400,-60 2320,160 2320,210 -400,-10" fill="#07090D" />
    <g stroke="#1E293B" strokeWidth="5">
      <line x1="-200" y1="30" x2="2120" y2="210" />
      <line x1="-200" y1="90" x2="2120" y2="270" />
    </g>
    {/* Ambient cyan-grey CCTV glow cast across wall */}
    <ellipse cx="960" cy="520" rx="520" ry="260" fill="#38BDF8" opacity="0.06" />
  </g>
);

const SeaportContainerYardBackground: React.FC = () => (
  <g className="theme-seaport-container-yard-bg">
    {/* Distant gantry cranes */}
    <g fill="#0A0D14" stroke="#131924" strokeWidth="3" opacity="0.88">
      <rect x="260" y="210" width="24" height="590" />
      <rect x="440" y="210" width="24" height="590" />
      <polygon points="160,210 720,170 720,192 160,232" />
      <line x1="350" y1="120" x2="680" y2="175" />
      <line x1="350" y1="120" x2="180" y2="210" />

      <rect x="1380" y="240" width="22" height="560" />
      <rect x="1550" y="240" width="22" height="560" />
      <polygon points="1220,240 1760,205 1760,225 1220,260" />
    </g>
    {/* Distant stacked container silhouettes */}
    <g fill="#0D121B" opacity="0.9">
      <rect x="-200" y="540" width="520" height="260" />
      <rect x="520" y="610" width="380" height="190" />
      <rect x="1080" y="560" width="440" height="240" />
      <rect x="1600" y="500" width="520" height="300" />
    </g>
    {/* Amber floodlight haze */}
    <circle cx="480" cy="240" r="180" fill="#FACC15" opacity="0.07" />
    <circle cx="1460" cy="260" r="190" fill="#FACC15" opacity="0.07" />
  </g>
);

const ContainerInteriorBackground: React.FC = () => (
  <g className="theme-container-interior-bg">
    <rect x="-400" y="-100" width="2720" height="960" fill="#07090D" />
    {/* Perspective vanishing-point corrugated walls */}
    <polygon points="-200,0 480,260 480,740 -200,900" fill="#0D121A" />
    <polygon points="2120,0 1440,260 1440,740 2120,900" fill="#0D121A" />
    <polygon points="-200,0 2120,0 1440,260 480,260" fill="#090C12" />
    <g stroke="#17202C" strokeWidth="3" opacity="0.65">
      {Array.from({ length: 10 }).map((_, i) => (
        <React.Fragment key={i}>
          <line x1={-150 + i * 65} y1={10 + i * 25} x2={-150 + i * 65} y2={880 - i * 14} />
          <line x1={2070 - i * 65} y1={10 + i * 25} x2={2070 - i * 65} y2={880 - i * 14} />
        </React.Fragment>
      ))}
    </g>
    {/* Overhead steel roof beams */}
    <g stroke="#1B2432" strokeWidth="8">
      <line x1="120" y1="90" x2="1800" y2="90" />
      <line x1="340" y1="185" x2="1580" y2="185" />
    </g>
    {/* Faint light slit from door crack on right */}
    <polygon points="1540,260 1565,260 1640,800 1490,800" fill="#CBD5E1" opacity="0.09" />
  </g>
);

const SeaportCanalRoadBackground: React.FC = () => (
  <g className="theme-seaport-canal-road-bg">
    {/* Dark oil-slicked canal water band */}
    <rect x="-400" y="650" width="2720" height="160" fill="#05080D" />
    <g stroke="#1E293B" strokeWidth="2" opacity="0.45">
      <line x1="80" y1="690" x2="420" y2="690" />
      <line x1="680" y1="720" x2="1120" y2="720" />
      <line x1="1360" y1="685" x2="1780" y2="685" />
    </g>
    {/* Distant industrial tin fence */}
    <rect x="-400" y="540" width="2720" height="115" fill="#0B0F17" />
    {/* Tilted utility poles and sagging cables */}
    <g stroke="#080B10" strokeWidth="10">
      <line x1="320" y1="190" x2="345" y2="660" />
      <line x1="980" y1="175" x2="965" y2="660" />
      <line x1="1640" y1="200" x2="1620" y2="660" />
    </g>
    <path d="M -200 220 Q 60 280 322 210 Q 650 290 978 195 Q 1300 275 1638 220 Q 1900 265 2200 215" fill="none" stroke="#111827" strokeWidth="2.5" />
  </g>
);

const OverpassHighwayNightBackground: React.FC = () => (
  <g className="theme-overpass-highway-night-bg">
    {/* Massive concrete overpass deck & arched beams */}
    <rect x="-400" y="40" width="2720" height="130" fill="#0B0E14" />
    <path d="M -400 170 L 2320 170 L 2320 230 Q 1600 190 960 220 Q 320 190 -400 230 Z" fill="#111622" />
    {/* Support pillars in distance */}
    <rect x="340" y="170" width="75" height="630" fill="#0D1119" />
    <rect x="1480" y="170" width="75" height="630" fill="#0D1119" />
    {/* Dark embankment */}
    <polygon points="-400,620 2320,620 2320,800 -400,800" fill="#07090E" />
    {/* Flickering highway sodium lamps */}
    <circle cx="580" cy="310" r="90" fill="#FDE047" opacity="0.08" />
    <circle cx="1320" cy="310" r="90" fill="#FDE047" opacity="0.08" />
  </g>
);

const ScrapyardIndustrialBackground: React.FC = () => (
  <g className="theme-scrapyard-industrial-bg">
    {/* Cold archival grey-blue haze */}
    <rect x="-400" y="380" width="2720" height="440" fill="#111827" opacity="0.35" />
    {/* Jagged scrap metal mounds */}
    <polygon points="-300,800 -100,590 140,630 310,510 540,640 720,800" fill="#0B0F16" />
    <polygon points="1180,800 1380,550 1560,610 1750,480 2020,620 2200,800" fill="#0B0F16" />
    {/* Rusty crane silhouette */}
    <g stroke="#111827" strokeWidth="12" fill="none" opacity="0.85">
      <line x1="1260" y1="800" x2="1320" y2="260" />
      <line x1="1320" y1="260" x2="1680" y2="180" />
    </g>
    {/* Distant welding torch orange glow */}
    <circle cx="960" cy="680" r="140" fill="#F97316" opacity="0.12" />
    <circle cx="960" cy="680" r="24" fill="#FDBA74" opacity="0.35" />
  </g>
);

const CustomsOfficeInteriorBackground: React.FC = () => (
  <g className="theme-customs-office-interior-bg">
    {/* Warm aged cream-grey upper wall & dark wood paneling lower wall */}
    <rect x="-400" y="-100" width="2720" height="960" fill="#181614" />
    <rect x="-400" y="480" width="2720" height="340" fill="#120D0A" />
    <line x1="-400" y1="480" x2="2320" y2="480" stroke="#2D221B" strokeWidth="6" />
    {/* Wood wainscot panels */}
    <g stroke="#1E1611" strokeWidth="2" opacity="0.8">
      {Array.from({ length: 16 }).map((_, i) => (
        <rect key={i} x={-240 + i * 160} y="505" width="130" height="260" fill="none" />
      ))}
    </g>
    {/* Tall administrative windows with venetian blinds & soft warm golden light */}
    {[380, 1340].map((wx, idx) => (
      <g key={idx} transform={`translate(${wx}, 160)`}>
        <rect x="0" y="0" width="210" height="300" fill="#2A2218" stroke="#0F0B08" strokeWidth="6" />
        <rect x="8" y="8" width="194" height="284" fill="#D97706" opacity="0.14" />
        {Array.from({ length: 14 }).map((_, b) => (
          <line key={b} x1="8" y1={18 + b * 20} x2="202" y2={18 + b * 20} stroke="#14110E" strokeWidth="4" opacity="0.85" />
        ))}
      </g>
    ))}
    {/* Soft warm ambient office glow */}
    <ellipse cx="960" cy="460" rx="680" ry="280" fill="#F59E0B" opacity="0.06" />
  </g>
);

const IndustrialPortGroundLayer: React.FC<{ theme: ThemeId }> = ({ theme }) => {
  const isWoodPlank = theme === "theme_container_interior";
  const isHighway = theme === "theme_overpass_highway_night" || theme === "theme_seaport_canal_road";
  const isYard = theme === "theme_seaport_container_yard";

  return (
    <g className="environment-layer-2-ground-industrial">
      <rect
        x="-400"
        y={GROUND_Y}
        width={CANVAS_WIDTH + 800}
        height={CANVAS_HEIGHT - GROUND_Y + 400}
        fill={isWoodPlank ? "#0C0A09" : "#07090D"}
      />
      <line x1="-400" y1={GROUND_Y} x2={CANVAS_WIDTH + 400} y2={GROUND_Y} stroke="#1E293B" strokeWidth="2.5" />
      {isWoodPlank && (
        <g stroke="#1C1917" strokeWidth="2" opacity="0.7">
          <line x1="200" y1={GROUND_Y} x2="80" y2={CANVAS_HEIGHT} />
          <line x1="560" y1={GROUND_Y} x2="480" y2={CANVAS_HEIGHT} />
          <line x1="960" y1={GROUND_Y} x2="960" y2={CANVAS_HEIGHT} />
          <line x1="1360" y1={GROUND_Y} x2="1440" y2={CANVAS_HEIGHT} />
          <line x1="1720" y1={GROUND_Y} x2="1840" y2={CANVAS_HEIGHT} />
        </g>
      )}
      {isYard && (
        <g stroke="#CBD5E1" strokeWidth="4" strokeDasharray="36,24" opacity="0.28">
          <line x1="120" y1={GROUND_Y + 45} x2="1800" y2={GROUND_Y + 45} />
          <line x1="420" y1={GROUND_Y + 12} x2="320" y2={GROUND_Y + 180} />
          <line x1="1500" y1={GROUND_Y + 12} x2="1600" y2={GROUND_Y + 180} />
        </g>
      )}
      {isHighway && (
        <g stroke="#E2E8F0" strokeWidth="5" strokeDasharray="55,45" opacity="0.32">
          <line x1="-200" y1={GROUND_Y + 75} x2="2120" y2={GROUND_Y + 75} />
        </g>
      )}
    </g>
  );
};
