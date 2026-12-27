import React from "react";
import type { FilmToneId, SkyPresetId } from "../types";
import { getPalette, INK, KRAMA, LAMP, LAMP_CORE, outsideColor } from "./style";

/** Viền sáng một phía: phần bóng nhô ra khi dịch hình đi vài pixel. */
const Rim: React.FC<{ id: string; color: string; dx: number; k: number }> = ({ id, color, dx, k }) => (
  <filter id={id} x="-30%" y="-20%" width="160%" height="140%" colorInterpolationFilters="sRGB">
    {/* Bỏ quầng sáng bán trong suốt, chỉ lấy khối đặc */}
    <feComponentTransfer in="SourceAlpha" result="solid">
      <feFuncA type="linear" slope={k < 1 ? 4 : 20} intercept={k < 1 ? -3 : -17} />
    </feComponentTransfer>
    <feOffset in="solid" dx={dx * k} dy={2 * k} result="moved" />
    <feGaussianBlur in="moved" stdDeviation={0.8 * k} result="soft" />
    <feComposite in="solid" in2="soft" operator="out" result="edge" />
    <feFlood floodColor={color} />
    <feComposite in2="edge" operator="in" result="rim" />
    <feMerge>
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="rim" />
    </feMerge>
  </filter>
);

export const SilhouetteDefs: React.FC<{ sky: SkyPresetId; tone?: FilmToneId; zoom?: number }> = ({ sky, tone, zoom = 1 }) => {
  // Máy vào gần thì viền sáng mảnh lại, nếu không nó nuốt mất mũi và môi
  const k = Math.max(1, zoom / 2.4) ** -0.65;
  const p = getPalette(sky, tone);
  const key = outsideColor(sky);
  return (
    <defs>
      <linearGradient id="sil-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.skyTop} />
        <stop offset="1" stopColor={p.skyBottom} />
      </linearGradient>
      <linearGradient id="sil-haze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.haze} stopOpacity="0" />
        <stop offset="1" stopColor={p.haze} stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id="sil-ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.groundTop} />
        <stop offset="0.85" stopColor={p.groundBottom} />
      </linearGradient>
      <radialGradient id="sil-orb">
        <stop offset="0" stopColor={p.orb ?? p.haze} stopOpacity="0.55" />
        <stop offset="0.3" stopColor={p.orb ?? p.haze} stopOpacity="0.2" />
        <stop offset="1" stopColor={p.orb ?? p.haze} stopOpacity="0" />
      </radialGradient>
      <filter id="sil-steam" x="-60%" y="-20%" width="220%" height="140%"><feGaussianBlur stdDeviation="1.8" /></filter>
      <radialGradient id="sil-glow">
        <stop offset="0" stopColor="#FFD98A" stopOpacity="0.85" />
        <stop offset="0.25" stopColor={LAMP} stopOpacity="0.36" />
        <stop offset="1" stopColor={LAMP} stopOpacity="0" />
      </radialGradient>
      <radialGradient id="sil-glow-cold">
        <stop offset="0" stopColor="#DDEFF4" stopOpacity="0.6" />
        <stop offset="0.3" stopColor="#A9C9D6" stopOpacity="0.22" />
        <stop offset="1" stopColor="#A9C9D6" stopOpacity="0" />
      </radialGradient>
      {/* Luồng sáng chính của phòng: quầng quanh cửa sổ, vệt trên sàn, vũng sáng dưới chụp đèn */}
      <radialGradient id="sil-key-glow">
        <stop offset="0" stopColor={key} stopOpacity="0.5" />
        <stop offset="0.45" stopColor={key} stopOpacity="0.16" />
        <stop offset="1" stopColor={key} stopOpacity="0" />
      </radialGradient>
      <linearGradient id="sil-floor-light" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={key} stopOpacity="0.62" />
        <stop offset="1" stopColor={key} stopOpacity="0.16" />
      </linearGradient>
      <radialGradient id="sil-pool">
        <stop offset="0" stopColor={LAMP_CORE} stopOpacity="0.6" />
        <stop offset="0.55" stopColor={LAMP} stopOpacity="0.24" />
        <stop offset="1" stopColor={LAMP} stopOpacity="0" />
      </radialGradient>
      <linearGradient id="sil-set-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.3" stopColor={p.skyTop} stopOpacity="0.85" />
        <stop offset="1" stopColor={p.skyTop} stopOpacity="0" />
      </linearGradient>
      <linearGradient id="sil-set-foot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.groundTop} stopOpacity="0" />
        <stop offset="1" stopColor={p.groundTop} stopOpacity="0.8" />
      </linearGradient>
      <linearGradient id="sil-beam" x1="0" x2="1">
        <stop offset="0" stopColor={LAMP_CORE} stopOpacity="0.62" />
        <stop offset="0.45" stopColor={LAMP_CORE} stopOpacity="0.2" />
        <stop offset="1" stopColor={LAMP_CORE} stopOpacity="0" />
      </linearGradient>
      <linearGradient id="sil-beam-down" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LAMP_CORE} stopOpacity="0.4" />
        <stop offset="0.5" stopColor={LAMP_CORE} stopOpacity="0.13" />
        <stop offset="1" stopColor={LAMP_CORE} stopOpacity="0" />
      </linearGradient>
      <linearGradient id="sil-ghost-fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.52" stopColor="#090C10" />
        <stop offset="1" stopColor="#090C10" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="sil-vignette" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.62" />
      </radialGradient>
      <pattern id="sil-krama" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill={KRAMA} />
        <rect width="8" height="8" fill="#2A1A10" />
        <rect x="8" y="8" width="8" height="8" fill="#2A1A10" />
      </pattern>
      <filter id="sil-blur-far" x="-2%" y="-10%" width="104%" height="120%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      {/* Bóng đổ: chỉ giữ hình dáng, tô mực đen rồi làm nhoè */}
      <filter id="sil-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feColorMatrix values="0 0 0 0 0.01  0 0 0 0 0.015  0 0 0 0 0.02  0 0 0 1 0" />
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <filter id="sil-blur-near" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
      {/* Ép hình cũ về tông mực: màu tối và trung bình chìm xuống, chỉ phần sáng rực còn lại */}
      <filter id="sil-ink" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.03 0.05 0.07 0.10 0.17 0.42 0.92" />
          <feFuncG type="table" tableValues="0.04 0.06 0.09 0.13 0.20 0.42 0.88" />
          <feFuncB type="table" tableValues="0.06 0.08 0.11 0.15 0.22 0.42 0.82" />
        </feComponentTransfer>
      </filter>
      {/*
        Hình cũ vẽ dày nét và nhiều màu. Bộ lọc này đưa nó về cùng luật với hình vẽ riêng:
        1. bỏ mảng tối bán trong suốt (đĩa bóng đổ, vệt bẩn), giữ khói và chùm đèn vì chúng sáng;
        2. mọi màu về một thang mực, chỉ chừa ánh đèn vàng và chấm đỏ rực;
        3. lót thêm một viền mực mỏng để nét mảnh dính thành khối.
      */}
      <filter id="sil-recast" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" result="gate" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 1.8 0.3 5 -2.9" />
        <feComposite in="SourceGraphic" in2="gate" operator="in" result="clean" />
        <feColorMatrix in="clean" type="matrix" result="luma" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" />
        <feComponentTransfer in="luma" result="ink">
          <feFuncR type="table" tableValues="0.035 0.045 0.06 0.08 0.11 0.19 0.34" />
          <feFuncG type="table" tableValues="0.047 0.06 0.08 0.11 0.15 0.24 0.38" />
          <feFuncB type="table" tableValues="0.063 0.08 0.10 0.135 0.18 0.27 0.40" />
        </feComponentTransfer>
        <feColorMatrix in="clean" result="warmMask" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  5 5 -5 0 -5.6" />
        <feComposite in="clean" in2="warmMask" operator="in" result="lit" />
        <feFlood floodColor={LAMP} />
        <feComposite in2="lit" operator="in" result="warm" />
        <feColorMatrix in="clean" result="redMask" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -7 -7 0 -1.6" />
        <feComposite in="clean" in2="redMask" operator="in" result="red" />
        <feComponentTransfer in="clean" result="solid">
          <feFuncA type="linear" slope="6" intercept="-5" />
        </feComponentTransfer>
        <feMorphology in="solid" operator="dilate" radius="1" result="fat" />
        <feFlood floodColor={INK} />
        <feComposite in2="fat" operator="in" result="backing" />
        <feMerge>
          <feMergeNode in="backing" />
          <feMergeNode in="ink" />
          <feMergeNode in="warm" />
          <feMergeNode in="red" />
        </feMerge>
      </filter>
      <Rim id="sil-rim-right" color={p.rim} dx={-2} k={k} />
      <Rim id="sil-rim-left" color={p.rim} dx={2} k={k} />
      <Rim id="sil-rim-warm-right" color={LAMP} dx={-2} k={k} />
      <Rim id="sil-rim-warm-left" color={LAMP} dx={2} k={k} />
    </defs>
  );
};
