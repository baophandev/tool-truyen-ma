import React from "react";
import { COLOR_PALETTE } from "../constants";

/** Không đổi theo thời gian, nên chỉ dựng một lần thay vì dựng lại ở mỗi khung hình */
export const SvgDefs = React.memo(() => {
  return (
    <defs>
      {/* 1. SKY GRADIENTS */}
      {/* Blood Moon Sky */}
      <linearGradient id="sky-grad-blood_moon" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.blood_moon.gradient_top} />
        <stop offset="65%" stopColor="#190404" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.blood_moon.gradient_bottom} />
      </linearGradient>

      {/* Foggy Night Sky */}
      <linearGradient id="sky-grad-foggy_night" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.foggy_night.gradient_top} />
        <stop offset="70%" stopColor="#0B0D15" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.foggy_night.gradient_bottom} />
      </linearGradient>

      {/* Stormy Dark Sky */}
      <linearGradient id="sky-grad-stormy_dark" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.stormy_dark.gradient_top} />
        <stop offset="75%" stopColor="#07090F" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.stormy_dark.gradient_bottom} />
      </linearGradient>

      {/* Eclipse Abyss Sky */}
      <linearGradient id="sky-grad-eclipse_abyss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.eclipse_abyss.gradient_top} />
        <stop offset="60%" stopColor="#05120E" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.eclipse_abyss.gradient_bottom} />
      </linearGradient>

      {/* Modern Indoor Flickering Fluorescent Sky */}
      <linearGradient id="sky-grad-flickering_fluorescent" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.flickering_fluorescent.gradient_top} />
        <stop offset="50%" stopColor="#0B1A1E" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.flickering_fluorescent.gradient_bottom} />
      </linearGradient>

      {/* Modern Indoor Dim Night Sky */}
      <linearGradient id="sky-grad-dim_indoor_night" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={COLOR_PALETTE.skies.dim_indoor_night.gradient_top} />
        <stop offset="60%" stopColor="#120D07" />
        <stop offset="100%" stopColor={COLOR_PALETTE.skies.dim_indoor_night.gradient_bottom} />
      </linearGradient>

      {/* Clear Day Sky (Ban ngày nắng trong tự nhiên) */}
      <linearGradient id="sky-grad-clear_day" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#1D4ED8" />
        <stop offset="40%" stopColor="#3B82F6" />
        <stop offset="75%" stopColor="#93C5FD" />
        <stop offset="100%" stopColor="#E0F2FE" />
      </linearGradient>

      {/* Golden Sunset Sky (Hoàng hôn nắng vàng / Chiều tà) */}
      <linearGradient id="sky-grad-golden_sunset" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#312E81" />
        <stop offset="30%" stopColor="#7C2D12" />
        <stop offset="65%" stopColor="#EA580C" />
        <stop offset="100%" stopColor="#FDE047" />
      </linearGradient>

      {/* Morning Dawn Sky (Bình minh rạng đông / Nắng sớm) */}
      <linearGradient id="sky-grad-morning_dawn" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#1E1B4B" />
        <stop offset="35%" stopColor="#4F46E5" />
        <stop offset="65%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#FEF08A" />
      </linearGradient>

      {/* 2. MOON GLOW RADIAL GRADIENTS */}
      <radialGradient id="blood-moon-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(220, 38, 38, 0.7)" />
        <stop offset="45%" stopColor="rgba(185, 28, 28, 0.35)" />
        <stop offset="80%" stopColor="rgba(153, 27, 27, 0.1)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="pale-moon-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(226, 232, 240, 0.55)" />
        <stop offset="50%" stopColor="rgba(148, 163, 184, 0.25)" />
        <stop offset="85%" stopColor="rgba(71, 85, 105, 0.08)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="eclipse-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(16, 185, 129, 0.65)" />
        <stop offset="40%" stopColor="rgba(6, 182, 212, 0.35)" />
        <stop offset="75%" stopColor="rgba(5, 150, 105, 0.12)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      {/* 2. CELESTIAL SUN GLOW RADIAL GRADIENTS (Ban ngày, Hoàng hôn & Bình minh) */}
      <radialGradient id="sun-clear-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.95)" />
        <stop offset="25%" stopColor="rgba(254, 240, 138, 0.75)" />
        <stop offset="55%" stopColor="rgba(250, 204, 21, 0.35)" />
        <stop offset="85%" stopColor="rgba(253, 224, 71, 0.1)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="sun-sunset-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(254, 240, 138, 0.9)" />
        <stop offset="30%" stopColor="rgba(249, 115, 22, 0.75)" />
        <stop offset="65%" stopColor="rgba(220, 38, 38, 0.35)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="sun-dawn-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.9)" />
        <stop offset="30%" stopColor="rgba(253, 224, 71, 0.7)" />
        <stop offset="65%" stopColor="rgba(244, 114, 182, 0.35)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      {/* 2b. HANDHELD LIGHT GLOWS (Đèn bão, đèn lồng, nến cầu hồn) */}
      <radialGradient id="lantern-warm-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(253, 224, 71, 0.85)" />
        <stop offset="35%" stopColor="rgba(245, 158, 11, 0.45)" />
        <stop offset="70%" stopColor="rgba(217, 119, 6, 0.15)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="candle-eerie-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(254, 240, 138, 0.8)" />
        <stop offset="45%" stopColor="rgba(16, 185, 129, 0.32)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      {/* 2c. PROCEDURAL WEATHER & PARTICLE ASSET GRADIENTS */}
      <radialGradient id="ember-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FEF08A" stopOpacity="1" />
        <stop offset="35%" stopColor="#F97316" stopOpacity="0.85" />
        <stop offset="70%" stopColor="#DC2626" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="blood-puddle-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#991B1B" stopOpacity="0.85" />
        <stop offset="50%" stopColor="#7F1D1D" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="rain-streak-blue" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#A5F3FC" stopOpacity="0.05" />
        <stop offset="70%" stopColor="#BAE6FD" stopOpacity="0.75" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
      </linearGradient>

      <linearGradient id="rain-streak-blood" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#7F1D1D" stopOpacity="0.05" />
        <stop offset="65%" stopColor="#DC2626" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#EF4444" stopOpacity="1" />
      </linearGradient>

      <linearGradient id="swirling-mist-grad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0" />
        <stop offset="25%" stopColor="#E2E8F0" stopOpacity="0.1" />
        <stop offset="50%" stopColor="#CBD5E1" stopOpacity="0.15" />
        <stop offset="75%" stopColor="#94A3B8" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0" />
      </linearGradient>

      {/* 3. MIDGROUND MIST GRADIENTS */}
      <linearGradient id="mid-mist-grad-blood_moon" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(153, 27, 27, 0)" />
        <stop offset="60%" stopColor="rgba(153, 27, 27, 0.28)" />
        <stop offset="100%" stopColor="rgba(13, 2, 2, 0.6)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-foggy_night" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(226, 232, 240, 0)" />
        <stop offset="60%" stopColor="rgba(226, 232, 240, 0.25)" />
        <stop offset="100%" stopColor="rgba(20, 23, 36, 0.55)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-stormy_dark" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(30, 41, 59, 0)" />
        <stop offset="60%" stopColor="rgba(30, 41, 59, 0.3)" />
        <stop offset="100%" stopColor="rgba(11, 14, 23, 0.65)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-eclipse_abyss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(16, 185, 129, 0)" />
        <stop offset="60%" stopColor="rgba(16, 185, 129, 0.25)" />
        <stop offset="100%" stopColor="rgba(4, 9, 14, 0.65)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-flickering_fluorescent" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(6, 182, 212, 0)" />
        <stop offset="60%" stopColor="rgba(6, 182, 212, 0.18)" />
        <stop offset="100%" stopColor="rgba(8, 16, 20, 0.7)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-dim_indoor_night" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(202, 138, 4, 0)" />
        <stop offset="60%" stopColor="rgba(202, 138, 4, 0.16)" />
        <stop offset="100%" stopColor="rgba(14, 10, 6, 0.7)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-clear_day" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(224, 242, 254, 0)" />
        <stop offset="60%" stopColor="rgba(186, 230, 253, 0.35)" />
        <stop offset="100%" stopColor="rgba(147, 197, 253, 0.65)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-golden_sunset" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(249, 115, 22, 0)" />
        <stop offset="60%" stopColor="rgba(249, 115, 22, 0.35)" />
        <stop offset="100%" stopColor="rgba(124, 45, 18, 0.65)" />
      </linearGradient>

      <linearGradient id="mid-mist-grad-morning_dawn" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(253, 230, 138, 0)" />
        <stop offset="60%" stopColor="rgba(244, 114, 182, 0.3)" />
        <stop offset="100%" stopColor="rgba(79, 70, 229, 0.55)" />
      </linearGradient>

      {/* Modern Flashlight Conical Beam Glow */}
      <linearGradient id="flashlight-beam-glow" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.85)" />
        <stop offset="25%" stopColor="rgba(224, 242, 254, 0.5)" />
        <stop offset="65%" stopColor="rgba(186, 230, 253, 0.2)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </linearGradient>

      {/* Modern Smartphone Screen & Forward Light Glow */}
      <radialGradient id="smartphone-glow-radial" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(56, 189, 248, 0.8)" />
        <stop offset="40%" stopColor="rgba(14, 165, 233, 0.35)" />
        <stop offset="75%" stopColor="rgba(2, 132, 199, 0.1)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <linearGradient id="smartphone-beam-glow" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor="rgba(224, 242, 254, 0.85)" />
        <stop offset="25%" stopColor="rgba(56, 189, 248, 0.45)" />
        <stop offset="65%" stopColor="rgba(2, 132, 199, 0.15)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </linearGradient>

      {/* Bus Interior Window Fog & Ambient Lighting */}
      <linearGradient id="bus-window-fog" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(30, 41, 59, 0.45)" />
        <stop offset="55%" stopColor="rgba(15, 23, 42, 0.8)" />
        <stop offset="100%" stopColor="rgba(8, 11, 18, 0.95)" />
      </linearGradient>

      <radialGradient id="bus-cabin-light" cx="50%" cy="0%" r="80%">
        <stop offset="0%" stopColor="rgba(165, 243, 252, 0.28)" />
        <stop offset="50%" stopColor="rgba(6, 182, 212, 0.08)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      {/* Creepy Bathroom Water & Mirror Gradients */}
      <linearGradient id="bathtub-water-grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(153, 27, 27, 0.45)" />
        <stop offset="60%" stopColor="rgba(69, 10, 10, 0.75)" />
        <stop offset="100%" stopColor="rgba(15, 23, 42, 0.95)" />
      </linearGradient>

      <radialGradient id="mirror-glass-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(224, 242, 254, 0.35)" />
        <stop offset="70%" stopColor="rgba(15, 23, 42, 0.6)" />
        <stop offset="100%" stopColor="rgba(2, 6, 23, 0.95)" />
      </radialGradient>

      {/* 4. FOREGROUND GROUND FOG GRADIENT */}
      <linearGradient id="ground-fog-grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(226, 232, 240, 0)" />
        <stop offset="40%" stopColor="rgba(226, 232, 240, 0.1)" />
        <stop offset="80%" stopColor="rgba(203, 213, 225, 0.16)" />
        <stop offset="100%" stopColor="rgba(10, 10, 12, 0.45)" />
      </linearGradient>

      {/* 5. GHOST AURA & BLUR */}
      <radialGradient id="ghost-aura-grad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(186, 230, 253, 0.5)" />
        <stop offset="60%" stopColor="rgba(125, 211, 252, 0.18)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <filter id="ghost-blur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.5" result=    "blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* 6. CINEMATIC VIGNETTE (Tối góc điện ảnh kinh dị) */}
      <radialGradient id="vignette-grad" cx="50%" cy="50%" r="70%">
        <stop offset="35%" stopColor="rgba(0, 0, 0, 0)" />
        <stop offset="70%" stopColor="rgba(0, 0, 0, 0.45)" />
        <stop offset="90%" stopColor="rgba(0, 0, 0, 0.82)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0.98)" />
      </radialGradient>

      {/* 7. PROCEDURAL FILM GRAIN FILTER */}
      <filter id="horror-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" result="noise" />
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.12 0" />
      </filter>
      {/* 8. HORIZONTAL EDGE VIGNETTES (Cho không gian xe buýt ngột ngạt) */}
      <linearGradient id="left-shadow-vignette" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#000000" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="right-shadow-vignette" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#000000" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </linearGradient>

      {/* 9. URBAN NIGHT MARKET & SUBWAY ASSET GRADIENTS */}
      <radialGradient id="urban-neon-cyan" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(34, 211, 238, 0.85)" />
        <stop offset="45%" stopColor="rgba(6, 182, 212, 0.4)" />
        <stop offset="80%" stopColor="rgba(8, 145, 178, 0.12)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="urban-neon-magenta" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(244, 63, 94, 0.85)" />
        <stop offset="45%" stopColor="rgba(236, 72, 153, 0.38)" />
        <stop offset="80%" stopColor="rgba(190, 24, 93, 0.1)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="urban-neon-amber" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(251, 191, 36, 0.85)" />
        <stop offset="45%" stopColor="rgba(245, 158, 11, 0.4)" />
        <stop offset="80%" stopColor="rgba(217, 119, 6, 0.12)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <radialGradient id="subway-tunnel-depth" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000000" stopOpacity="1" />
        <stop offset="40%" stopColor="#030508" stopOpacity="0.95" />
        <stop offset="75%" stopColor="#0A0E17" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="wet-street-reflection-grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="rgba(34, 211, 238, 0.25)" />
        <stop offset="35%" stopColor="rgba(236, 72, 153, 0.18)" />
        <stop offset="70%" stopColor="rgba(245, 158, 11, 0.12)" />
        <stop offset="100%" stopColor="rgba(6, 8, 14, 0)" />
      </linearGradient>

      <linearGradient id="note-parchment-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="45%" stopColor="#FDE68A" />
        <stop offset="80%" stopColor="#E2BD6E" />
        <stop offset="100%" stopColor="#CA8A04" />
      </linearGradient>

      <radialGradient id="tent-warm-lantern" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(254, 240, 138, 0.9)" />
        <stop offset="30%" stopColor="rgba(245, 158, 11, 0.55)" />
        <stop offset="70%" stopColor="rgba(180, 83, 9, 0.18)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      {/* 10. THATCHED HOUSE INTERIOR GRADIENTS */}
      <radialGradient id="altar-warm-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="rgba(251, 191, 36, 0.85)" />
        <stop offset="35%" stopColor="rgba(217, 119, 6, 0.45)" />
        <stop offset="70%" stopColor="rgba(180, 83, 9, 0.12)" />
        <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
      </radialGradient>

      <linearGradient id="thatched-light-beam" x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="rgba(226, 232, 240, 0.16)" />
        <stop offset="40%" stopColor="rgba(203, 213, 225, 0.08)" />
        <stop offset="100%" stopColor="rgba(203, 213, 225, 0)" />
      </linearGradient>

      <linearGradient id="thatched-wall-shadow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#05070B" stopOpacity="0.95" />
        <stop offset="30%" stopColor="#0B0E14" stopOpacity="0.75" />
        <stop offset="70%" stopColor="#080A10" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#040508" stopOpacity="0.9" />
      </linearGradient>

      {/* 11. CINEMATIC DEPTH OF FIELD BLUR (3-Layer Focus) */}
      <filter id="depth-blur-bg" x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur stdDeviation="1.3" />
      </filter>
      <filter id="depth-blur-fg" x="-8%" y="-8%" width="116%" height="116%">
        <feGaussianBlur stdDeviation="2.6" />
      </filter>

      {/* 12. DYNAMIC RIM LIGHT FILTERS BY SKY PRESET */}
      {[
        { id: "rim-light-cold", color: "#BAE6FD", opacity: "0.42" },
        { id: "rim-light-blood", color: "#EF4444", opacity: "0.48" },
        { id: "rim-light-amber", color: "#FBBF24", opacity: "0.46" },
        { id: "rim-light-cyan", color: "#67E8F9", opacity: "0.45" },
        { id: "rim-light-emerald", color: "#34D399", opacity: "0.44" },
      ].map((rim) => (
        <filter key={rim.id} id={rim.id} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dx="-1.6" dy="-1.2" result="shifted" />
          <feComposite in="shifted" in2="SourceAlpha" operator="out" result="rimEdge" />
          <feFlood floodColor={rim.color} floodOpacity={rim.opacity} result="rimColor" />
          <feComposite in="rimColor" in2="rimEdge" operator="in" result="coloredRim" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="coloredRim" />
          </feMerge>
        </filter>
      ))}

      {/* 13. VOLUMETRIC LIGHT RAYS GRADIENTS */}
      <linearGradient id="volumetric-ray-cold" x1="15%" y1="0%" x2="75%" y2="100%">
        <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.14" />
        <stop offset="55%" stopColor="#94A3B8" stopOpacity="0.05" />
        <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="volumetric-ray-blood" x1="15%" y1="0%" x2="75%" y2="100%">
        <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.14" />
        <stop offset="55%" stopColor="#DC2626" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="volumetric-ray-amber" x1="15%" y1="0%" x2="75%" y2="100%">
        <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.15" />
        <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#B45309" stopOpacity="0" />
      </linearGradient>

      {/* 14. SUBTLE 35MM FILM GRAIN FILTER (Preview Overlay) */}
      <filter id="cinema-film-grain" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" result="noise" />
        <feColorMatrix type="saturate" values="0" result="desaturated" />
        <feComponentTransfer in="desaturated" result="faintGrain">
          <feFuncA type="linear" slope="0.05" />
        </feComponentTransfer>
      </filter>

      {/* 15. LOCAL LIGHT MASK HOLE & HALATION GRADIENTS */}
      <radialGradient id="local-light-hole-grad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000000" stopOpacity="1" />
        <stop offset="55%" stopColor="#000000" stopOpacity="0.82" />
        <stop offset="85%" stopColor="#000000" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="flashlight-cone-mask-grad" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.95" />
        <stop offset="50%" stopColor="#000000" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </linearGradient>

      <radialGradient id="halation-blood-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#EF4444" stopOpacity="0.22" />
        <stop offset="50%" stopColor="#991B1B" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
      </radialGradient>

      <radialGradient id="halation-amber-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.24" />
        <stop offset="50%" stopColor="#D97706" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#92400E" stopOpacity="0" />
      </radialGradient>

      {/* 16. FEAR CHROMATIC ABERRATION FILTER (Jumpscare / Tà khí nhiễu) */}
      <filter id="fear-chromatic-glitch" x="-5%" y="-5%" width="110%" height="110%">
        <feOffset in="SourceGraphic" dx="2.5" dy="0" result="redShift" />
        <feOffset in="SourceGraphic" dx="-2.5" dy="0" result="cyanShift" />
        <feColorMatrix
          in="redShift"
          type="matrix"
          values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"
          result="redOnly"
        />
        <feColorMatrix
          in="cyanShift"
          type="matrix"
          values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.55 0"
          result="cyanOnly"
        />
        <feMerge>
          <feMergeNode in="redOnly" />
          <feMergeNode in="cyanOnly" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
});
