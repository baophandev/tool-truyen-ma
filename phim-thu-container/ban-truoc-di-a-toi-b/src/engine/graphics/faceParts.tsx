import React from "react";
import type { CharacterFaceId, FacialActionId } from "../types";

export type EyeStyle =
  | "calm"
  | "wide"
  | "narrow"
  | "droopy"
  | "hollow"
  | "closed_serene"
  | "squint_smile"
  | "bleeding";

export type BrowStyle =
  | "neutral"
  | "worried"
  | "terrified"
  | "angry"
  | "sly"
  | "gentle"
  | "elder"
  | "none";

export type NoseStyle = "subtle" | "sharp" | "aged" | "none";

export type MouthStyle =
  | "calm"
  | "gentle_smile"
  | "warm_smile"
  | "sly_smirk"
  | "worried_frown"
  | "grim_stern"
  | "nervous_tense"
  | "toothless_gentle"
  | "scared_gasp"
  | "scream_abyss"
  | "rage_grit"
  | "creepy_grin"
  | "sewn_shut"
  | "corpse_parted";

export interface ExpressiveFaceSpec {
  eyeStyle: EyeStyle;
  browStyle: BrowStyle;
  noseStyle?: NoseStyle;
  mouthStyle: MouthStyle;
  irisColor?: string;
  scleraColor?: string;
  browColor?: string;
  pupilRadius?: number;
  eyeBags?: "none" | "light" | "heavy";
  cheekHollow?: number; // 0..1
  wrinkles?: boolean;
  lashes?: boolean;
  defaultBlink?: boolean;
  scar?: boolean;
  mustache?: "none" | "thin_sly" | "elder_white";
  hairAddon?: React.ReactNode;
  extraOverlay?: React.ReactNode;
}

export const FaceContour: React.FC<{
  cheekHollow?: number;
  wrinkles?: boolean;
  scar?: boolean;
}> = ({ cheekHollow = 0.15, wrinkles = false, scar = false }) => {
  return (
    <g className="face-contour" pointerEvents="none">
      {/* Subtle temple & jaw depth */}
      {cheekHollow > 0 && (
        <>
          <path
            d="M -16 -2 C -14 7, -11 13, -7 18"
            stroke="#0F172A"
            strokeWidth={1.2 + cheekHollow * 1.4}
            strokeLinecap="round"
            fill="none"
            opacity={0.08 + cheekHollow * 0.16}
          />
          <path
            d="M 16 -2 C 14 7, 11 13, 7 18"
            stroke="#0F172A"
            strokeWidth={1.2 + cheekHollow * 1.4}
            strokeLinecap="round"
            fill="none"
            opacity={0.08 + cheekHollow * 0.16}
          />
        </>
      )}
      {/* Cheekbone & nasolabial wrinkles for elder / haggard */}
      {wrinkles && (
        <g stroke="#1E293B" strokeWidth="0.9" fill="none" opacity="0.52" strokeLinecap="round">
          <path d="M -10 -15 Q 0 -13.5 10 -15" />
          <path d="M -7 -18 Q 0 -17 7 -18" />
          <path d="M -6 5 Q -9 10 -7 14" />
          <path d="M 6 5 Q 9 10 7 14" />
        </g>
      )}
      {/* Cheek scar */}
      {scar && (
        <g>
          <path d="M 8 1 L 14 11" stroke="#7F1D1D" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="8" y1="4" x2="11" y2="3" stroke="#991B1B" strokeWidth="0.9" />
          <line x1="10" y1="7" x2="13" y2="6" stroke="#991B1B" strokeWidth="0.9" />
        </g>
      )}
    </g>
  );
};

export const ExpressiveBrows: React.FC<{
  style: BrowStyle;
  color?: string;
}> = ({ style, color = "#0F172A" }) => {
  if (style === "none") return null;

  if (style === "terrified") {
    return (
      <g stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none">
        <path d="M -12 -11 Q -6.5 -15 -2.2 -15.5" />
        <path d="M 2.2 -15.5 Q 6.5 -15 12 -11" />
        <line x1="-1" y1="-17.5" x2="-1" y2="-13.5" strokeWidth="1.1" opacity="0.8" />
        <line x1="1" y1="-17.5" x2="1" y2="-13.5" strokeWidth="1.1" opacity="0.8" />
      </g>
    );
  }
  if (style === "worried") {
    return (
      <g stroke={color} strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M -11.5 -10 Q -6.5 -12.5 -2.5 -13" />
        <path d="M 2.5 -13 Q 6.5 -12.5 11.5 -10" />
      </g>
    );
  }
  if (style === "angry") {
    return (
      <g stroke={color} strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M -12 -13.5 L -2 -9.5" />
        <path d="M 12 -13.5 L 2 -9.5" />
        <line x1="0" y1="-13" x2="0" y2="-9" strokeWidth="1.1" opacity="0.85" />
      </g>
    );
  }
  if (style === "sly") {
    return (
      <g stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none">
        <path d="M -11.5 -10.5 Q -7 -12 -2.5 -10" />
        <path d="M 2.5 -11.5 Q 7 -15.5 11.5 -11" />
      </g>
    );
  }
  if (style === "elder") {
    return (
      <g stroke={color} strokeWidth="2.1" strokeLinecap="round" fill="none">
        <path d="M -11.5 -10 Q -6.5 -13 -2 -10.5" />
        <path d="M 2 -10.5 Q 6.5 -13 11.5 -10" />
      </g>
    );
  }
  if (style === "gentle") {
    return (
      <g stroke={color} strokeWidth="1.25" strokeLinecap="round" fill="none">
        <path d="M -11 -10.5 Q -6.5 -13 -2.5 -10.8" />
        <path d="M 2.5 -10.8 Q 6.5 -13 11 -10.5" />
      </g>
    );
  }
  // neutral
  return (
    <g stroke={color} strokeWidth="1.4" strokeLinecap="round" fill="none">
      <path d="M -11 -10.5 Q -6.5 -12.2 -2.5 -10.5" />
      <path d="M 2.5 -10.5 Q 6.5 -12.2 11 -10.5" />
    </g>
  );
};

export const ExpressiveEyes: React.FC<{
  style: EyeStyle;
  eyeAnimClass: string;
  pupilAnimClass: string;
  irisColor?: string;
  scleraColor?: string;
  pupilRadius?: number;
  eyeBags?: "none" | "light" | "heavy";
  lashes?: boolean;
}> = ({
  style,
  eyeAnimClass,
  pupilAnimClass,
  irisColor = "#1E293B",
  scleraColor = "#F8FAFC",
  pupilRadius = 1.6,
  eyeBags = "none",
  lashes = false,
}) => {
  if (style === "closed_serene") {
    return (
      <g className={eyeAnimClass}>
        <path d="M -10.5 -4 Q -6.5 -1.5 -2.5 -4" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 2.5 -4 Q 6.5 -1.5 10.5 -4" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  if (style === "squint_smile") {
    return (
      <g className={eyeAnimClass}>
        <path d="M -11 -5 Q -6.5 -10.5 -2 -5 Q -6.5 -4.2 -11 -5 Z" fill={scleraColor} stroke="#0F172A" strokeWidth="1" />
        <path d="M 2 -5 Q 6.5 -10.5 11 -5 Q 6.5 -4.2 2 -5 Z" fill={scleraColor} stroke="#0F172A" strokeWidth="1" />
        <circle cx="-6.5" cy="-6.2" r="1.2" fill="#0F172A" />
        <circle cx="6.5" cy="-6.2" r="1.2" fill="#0F172A" />
      </g>
    );
  }

  if (style === "hollow") {
    return (
      <g className={eyeAnimClass}>
        <ellipse cx="-6.5" cy="-5" rx="4.6" ry="4.2" fill="#020617" />
        <ellipse cx="6.5" cy="-5" rx="4.6" ry="4.2" fill="#020617" />
        <g className={pupilAnimClass}>
          <circle cx="-6.5" cy="-5" r="1.5" fill="#DC2626" className="anim-flicker-ember" />
          <circle cx="6.5" cy="-5" r="1.5" fill="#DC2626" className="anim-flicker-ember" />
        </g>
      </g>
    );
  }

  if (style === "bleeding") {
    return (
      <g>
        <g className={eyeAnimClass}>
          <ellipse cx="-6.8" cy="-5" rx="4.6" ry="4.4" fill={scleraColor} stroke="#0F172A" strokeWidth="1.1" />
          <ellipse cx="6.8" cy="-5" rx="4.6" ry="4.4" fill={scleraColor} stroke="#0F172A" strokeWidth="1.1" />
          <circle cx="-6.8" cy="-5" r="1.5" fill="#7F1D1D" />
          <circle cx="6.8" cy="-5" r="1.5" fill="#7F1D1D" />
        </g>
        {/* Dark crimson tear tracks */}
        <path d="M -8 -1 L -8.2 22 L -5.6 22 L -5.8 -1 Z" fill="#991B1B" />
        <circle cx="-6.9" cy="23.5" r="1.8" fill="#DC2626" />
        <path d="M 5.8 -1 L 5.6 20 L 8.2 20 L 8 -1 Z" fill="#991B1B" />
        <circle cx="6.9" cy="21.5" r="1.8" fill="#DC2626" />
        <path d="M -6.9 -1 Q -7.8 11 -6.9 23.5" stroke="#EF4444" strokeWidth="1.3" fill="none" className="anim-blood-tear-stream" />
        <path d="M 6.9 -1 Q 7.8 11 6.9 21.5" stroke="#EF4444" strokeWidth="1.3" fill="none" className="anim-blood-tear-stream" />
      </g>
    );
  }

  // Almond / wide / narrow / droopy anatomical eyes
  const isWide = style === "wide";
  const isNarrow = style === "narrow";
  const isDroopy = style === "droopy";

  const leftPath = isWide
    ? "M -11.5 -5 Q -6.8 -11.2 -2 -5 Q -6.8 1.2 -11.5 -5 Z"
    : isNarrow
    ? "M -11 -4.5 Q -6.8 -7.2 -2.2 -4.5 Q -6.8 -2.2 -11 -4.5 Z"
    : isDroopy
    ? "M -11 -3.5 Q -6.8 -7.8 -2.2 -5 Q -6.8 -1.5 -11 -3.5 Z"
    : "M -11 -4.5 Q -6.8 -8.6 -2.2 -4.5 Q -6.8 -0.8 -11 -4.5 Z";

  const rightPath = isWide
    ? "M 2 -5 Q 6.8 -11.2 11.5 -5 Q 6.8 1.2 2 -5 Z"
    : isNarrow
    ? "M 2.2 -4.5 Q 6.8 -7.2 11 -4.5 Q 6.8 -2.2 2.2 -4.5 Z"
    : isDroopy
    ? "M 2.2 -5 Q 6.8 -7.8 11 -3.5 Q 6.8 -1.5 2.2 -5 Z"
    : "M 2.2 -4.5 Q 6.8 -8.6 11 -4.5 Q 6.8 -0.8 2.2 -4.5 Z";

  const upperLidL = isWide
    ? "M -11.8 -5.4 Q -6.8 -11.8 -1.8 -5.4"
    : isNarrow
    ? "M -11.4 -4.8 Q -6.8 -7.6 -1.9 -4.8"
    : isDroopy
    ? "M -11.3 -3.6 Q -6.8 -8.2 -2 -5.2"
    : "M -11.4 -4.7 Q -6.8 -9 -2 -4.7";

  const upperLidR = isWide
    ? "M 1.8 -5.4 Q 6.8 -11.8 11.8 -5.4"
    : isNarrow
    ? "M 1.9 -4.8 Q 6.8 -7.6 11.4 -4.8"
    : isDroopy
    ? "M 2 -5.2 Q 6.8 -8.2 11.3 -3.6"
    : "M 2 -4.7 Q 6.8 -9 11.4 -4.7";

  const irisR = isWide ? 2.8 : isNarrow ? 2.1 : 2.5;
  const eyeCy = isWide ? -5 : -4.5;

  return (
    <g>
      <g className={eyeAnimClass}>
        {/* Sclera */}
        <path d={leftPath} fill={scleraColor} stroke="#334155" strokeWidth="0.6" />
        <path d={rightPath} fill={scleraColor} stroke="#334155" strokeWidth="0.6" />

        {/* Iris + Pupil + Catchlight */}
        <g className={pupilAnimClass}>
          <circle cx="-6.8" cy={eyeCy} r={irisR} fill={irisColor} />
          <circle cx="6.8" cy={eyeCy} r={irisR} fill={irisColor} />
          <circle cx="-6.8" cy={eyeCy} r={pupilRadius} fill="#020617" />
          <circle cx="6.8" cy={eyeCy} r={pupilRadius} fill="#020617" />
          <circle cx="-6.1" cy={eyeCy - 0.9} r="0.7" fill="#FFFFFF" opacity="0.9" />
          <circle cx="7.5" cy={eyeCy - 0.9} r="0.7" fill="#FFFFFF" opacity="0.9" />
        </g>

        {/* Defined Upper Eyelid & Optional Lashes */}
        <path d={upperLidL} stroke="#0F172A" strokeWidth={lashes ? "1.65" : "1.35"} strokeLinecap="round" fill="none" />
        <path d={upperLidR} stroke="#0F172A" strokeWidth={lashes ? "1.65" : "1.35"} strokeLinecap="round" fill="none" />
        {lashes && (
          <g stroke="#0F172A" strokeWidth="1" strokeLinecap="round">
            <line x1="-11" y1="-5" x2="-12.6" y2="-6.5" />
            <line x1="11" y1="-5" x2="12.6" y2="-6.5" />
          </g>
        )}
      </g>

      {/* Under-eye shadow / bags */}
      {eyeBags !== "none" && (
        <g stroke="#1E293B" fill="none" strokeLinecap="round">
          <path
            d="M -10.5 0.8 Q -6.8 3.2 -3 0.8"
            strokeWidth={eyeBags === "heavy" ? "1.3" : "0.85"}
            opacity={eyeBags === "heavy" ? 0.72 : 0.4}
          />
          <path
            d="M 3 0.8 Q 6.8 3.2 10.5 0.8"
            strokeWidth={eyeBags === "heavy" ? "1.3" : "0.85"}
            opacity={eyeBags === "heavy" ? 0.72 : 0.4}
          />
        </g>
      )}
    </g>
  );
};

export const ExpressiveNose: React.FC<{ style?: NoseStyle }> = ({ style = "subtle" }) => {
  if (style === "none") return null;
  if (style === "aged") {
    return (
      <g stroke="#1E293B" fill="none" strokeLinecap="round">
        <path d="M -0.6 -4 L -1.2 3.5 Q 0 5.5 2 4.2" strokeWidth="1.05" opacity="0.72" />
        <path d="M -2.5 3.6 Q -1.8 4.4 -1.2 4.2" strokeWidth="0.8" opacity="0.45" />
      </g>
    );
  }
  if (style === "sharp") {
    return (
      <g stroke="#0F172A" fill="none" strokeLinecap="round">
        <path d="M -0.4 -4.5 L -1.2 3.8 L 1.6 4.4" strokeWidth="1.1" opacity="0.7" />
      </g>
    );
  }
  // subtle
  return (
    <g stroke="#1E293B" fill="none" strokeLinecap="round">
      <path d="M -0.4 -3.2 L -1 3.4 Q 0.2 4.6 1.5 3.6" strokeWidth="0.95" opacity="0.55" />
    </g>
  );
};

export const ExpressiveMouth: React.FC<{
  style: MouthStyle;
  jawAnimClass: string;
  facialAction?: FacialActionId;
}> = ({ style, jawAnimClass, facialAction }) => {
  // FacialAction overrides for dynamic speaking / screaming / laughing
  if (facialAction === "terrified_scream" && style !== "scream_abyss" && style !== "sewn_shut") {
    return (
      <g className={jawAnimClass}>
        <path d="M -7 12.5 Q 0 8.5 7 12.5 Q 5.5 21 0 21.5 Q -5.5 21 -7 12.5 Z" fill="#070202" stroke="#0F172A" strokeWidth="1.2" />
        <path d="M -4.5 11 Q 0 8.8 4.5 11 Q 0 11.8 -4.5 11 Z" fill="#F8FAFC" opacity="0.85" />
        <ellipse cx="0" cy="17" rx="3" ry="1.8" fill="#200404" />
      </g>
    );
  }
  if (facialAction === "creepy_laugh" && style !== "creepy_grin" && style !== "sewn_shut") {
    return (
      <g className={jawAnimClass}>
        <path d="M -12 7 Q 0 19 12 7 Q 0 10.5 -12 7 Z" fill="#2E0505" stroke="#7F1D1D" strokeWidth="1" />
        <path d="M -8 8.2 Q 0 10.6 8 8.2" stroke="#F8FAFC" strokeWidth="1.2" fill="none" opacity="0.8" />
      </g>
    );
  }

  const renderInner = () => {
    switch (style) {
      case "scream_abyss":
        return (
          <g>
            <path d="M -7.5 12 Q 0 8 7.5 12 Q 7 21 5 28 Q 0 30 -5 28 Q -7 21 -7.5 12 Z" fill="#050101" stroke="#0F172A" strokeWidth="1.4" />
            <path d="M -4.8 11 Q 0 8.5 4.8 11 Q 0 11.8 -4.8 11 Z" fill="#F8FAFC" opacity="0.85" />
            <ellipse cx="0" cy="24" rx="3.5" ry="2.2" fill="#200404" />
          </g>
        );
      case "scared_gasp":
        return (
          <g>
            <path d="M -6.8 13.5 Q 0 9 6.8 13.5 Q 5.2 20.5 0 21 Q -5.2 20.5 -6.8 13.5 Z" fill="#070202" stroke="#0F172A" strokeWidth="1.2" />
            <path d="M -4.5 11.5 Q 0 9.2 4.5 11.5 Q 0 12.2 -4.5 11.5 Z" fill="#F8FAFC" opacity="0.85" />
            <ellipse cx="0" cy="16.5" rx="3" ry="1.8" fill="#1C0303" />
            <path d="M -3.5 24 Q 0 25.5 3.5 24" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.7" />
          </g>
        );
      case "creepy_grin":
        return (
          <g>
            <path d="M -17 4 Q 0 25 17 4 Q 0 9 -17 4 Z" fill="#3B0505" stroke="#991B1B" strokeWidth="1.2" />
            <polygon points="-13,6 -11,12 -9,7" fill="#F8FAFC" />
            <polygon points="-8,7 -6,14 -4,7.5" fill="#F8FAFC" />
            <polygon points="-3,7.5 -1,15 1,7.5" fill="#F8FAFC" />
            <polygon points="2,7.5 4,14 6,7" fill="#F8FAFC" />
            <polygon points="7,7 9,12 11,6" fill="#F8FAFC" />
          </g>
        );
      case "rage_grit":
        return (
          <g>
            <path d="M -9 10 Q 0 7.5 9 10 L 8.5 15.5 Q 0 14 -8.5 15.5 Z" fill="#1E0505" stroke="#0F172A" strokeWidth="1.1" />
            <line x1="-8" y1="12.5" x2="8" y2="12.5" stroke="#F8FAFC" strokeWidth="2.1" />
            <line x1="-4" y1="10.5" x2="-4" y2="14.5" stroke="#0F172A" strokeWidth="0.8" />
            <line x1="0" y1="10" x2="0" y2="14.5" stroke="#0F172A" strokeWidth="0.8" />
            <line x1="4" y1="10.5" x2="4" y2="14.5" stroke="#0F172A" strokeWidth="0.8" />
          </g>
        );
      case "sewn_shut":
        return (
          <g>
            <path d="M -10 11 Q 0 12.5 10 11" stroke="#1F1212" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M -8 7 L -6 15 M -6 7 L -8 15" stroke="#090D16" strokeWidth="1.3" />
            <path d="M -1 8 L 1 16 M 1 8 L -1 16" stroke="#090D16" strokeWidth="1.3" />
            <path d="M 6 7 L 8 15 M 8 7 L 6 15" stroke="#090D16" strokeWidth="1.3" />
          </g>
        );
      case "corpse_parted":
        return (
          <g>
            <path d="M -6 12 Q 0 10.2 6 12 Q 4 15 0 15.2 Q -4 15 -6 12 Z" fill="#0F172A" opacity="0.85" />
            <path d="M -3 11.8 Q 0 11 3 11.8" stroke="#CBD5E1" strokeWidth="0.9" fill="none" opacity="0.7" />
          </g>
        );
      case "warm_smile":
        return (
          <g>
            <path d="M -5.5 10.2 Q 0 14.2 5.5 10.2" stroke="#1E293B" strokeWidth="1.45" fill="none" strokeLinecap="round" />
            <path d="M -2.5 14 Q 0 15 2.5 14" stroke="#1E293B" strokeWidth="0.8" fill="none" opacity="0.4" />
          </g>
        );
      case "gentle_smile":
        return (
          <g>
            <path d="M -5 10.5 Q -1.5 9.8 0 10.6 Q 1.5 9.8 5 10.5" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.45" />
            <path d="M -5 11.2 Q 0 13.6 5 11" stroke="#0F172A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>
        );
      case "sly_smirk":
        return (
          <g>
            <path d="M -4.5 12 Q 1.5 12.8 6.5 9.2" stroke="#0F172A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            <path d="M -2 14.6 Q 1 15 3.5 13.8" stroke="#1E293B" strokeWidth="0.8" fill="none" opacity="0.45" />
          </g>
        );
      case "worried_frown":
        return (
          <g>
            <path d="M -5.2 13 Q 0 9.6 5.2 13" stroke="#0F172A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <path d="M -2.5 15 Q 0 16 2.5 15" stroke="#1E293B" strokeWidth="0.85" fill="none" opacity="0.45" />
          </g>
        );
      case "grim_stern":
        return (
          <g>
            <path d="M -6 11.8 Q 0 10.5 6 11.8" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M -3 14.8 Q 0 15.6 3 14.8" stroke="#1E293B" strokeWidth="0.9" fill="none" opacity="0.55" />
          </g>
        );
      case "nervous_tense":
        return (
          <g>
            <path d="M -5.5 12 Q -2.5 10.8 0 12 Q 2.5 13.2 5.5 11.6" stroke="#0F172A" strokeWidth="1.35" fill="none" strokeLinecap="round" />
            <path d="M -2.5 15 Q 0 15.8 2.5 15" stroke="#1E293B" strokeWidth="0.8" fill="none" opacity="0.45" />
          </g>
        );
      case "toothless_gentle":
        return (
          <g>
            <path d="M -5 12.2 Q 0 10 5 12.2" stroke="#1E293B" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <path d="M -4 13.5 Q 0 15 4 13.5" stroke="#475569" strokeWidth="0.8" fill="none" opacity="0.5" />
          </g>
        );
      case "calm":
      default:
        return (
          <g>
            {/* Upper lip Cupid's bow hint + clean mouth line + lower lip shadow */}
            <path d="M -4.2 10.4 Q -1.5 9.6 0 10.4 Q 1.5 9.6 4.2 10.4" stroke="#1E293B" strokeWidth="0.85" fill="none" opacity="0.42" />
            <path d="M -4.8 11.2 Q 0 11.9 4.8 11.2" stroke="#0F172A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <path d="M -2.5 14 Q 0 14.9 2.5 14" stroke="#1E293B" strokeWidth="0.85" fill="none" opacity="0.4" />
          </g>
        );
    }
  };

  return <g className={jawAnimClass}>{renderInner()}</g>;
};

export const EXPRESSIVE_FACE_SPECS: Partial<Record<CharacterFaceId, ExpressiveFaceSpec>> = {
  face_calm: {
    eyeStyle: "calm",
    browStyle: "neutral",
    noseStyle: "subtle",
    mouthStyle: "calm",
    eyeBags: "none",
    cheekHollow: 0.12,
    defaultBlink: true,
  },
  face_scared: {
    eyeStyle: "wide",
    browStyle: "terrified",
    noseStyle: "subtle",
    mouthStyle: "scared_gasp",
    pupilRadius: 1.25,
    eyeBags: "heavy",
    cheekHollow: 0.25,
    defaultBlink: false,
    extraOverlay: (
      <path d="M -13.5 -8 Q -14.5 -4 -13.5 -1 Q -12.5 -4 -13.5 -8 Z" fill="#93C5FD" opacity="0.85" />
    ),
  },
  face_screaming_gasp: {
    eyeStyle: "wide",
    browStyle: "terrified",
    noseStyle: "sharp",
    mouthStyle: "scream_abyss",
    pupilRadius: 1.2,
    eyeBags: "heavy",
    cheekHollow: 0.35,
    defaultBlink: true,
  },
  face_creepy_smile: {
    eyeStyle: "squint_smile",
    browStyle: "sly",
    noseStyle: "sharp",
    mouthStyle: "creepy_grin",
    cheekHollow: 0.3,
    defaultBlink: false,
  },
  face_bleeding_eyes: {
    eyeStyle: "bleeding",
    browStyle: "worried",
    noseStyle: "subtle",
    mouthStyle: "worried_frown",
    eyeBags: "heavy",
    cheekHollow: 0.25,
    defaultBlink: false,
  },
  face_old_wrinkled: {
    eyeStyle: "droopy",
    browStyle: "elder",
    noseStyle: "aged",
    mouthStyle: "toothless_gentle",
    browColor: "#475569",
    eyeBags: "heavy",
    cheekHollow: 0.45,
    wrinkles: true,
    defaultBlink: true,
  },
  face_rage_furious: {
    eyeStyle: "narrow",
    browStyle: "angry",
    noseStyle: "sharp",
    mouthStyle: "rage_grit",
    irisColor: "#991B1B",
    scleraColor: "#FEE2E2",
    pupilRadius: 1.3,
    eyeBags: "heavy",
    cheekHollow: 0.3,
    defaultBlink: false,
  },
  face_pale_corpse: {
    eyeStyle: "wide",
    browStyle: "none",
    noseStyle: "sharp",
    mouthStyle: "corpse_parted",
    irisColor: "#94A3B8",
    scleraColor: "#E2E8F0",
    pupilRadius: 1.1,
    eyeBags: "heavy",
    cheekHollow: 0.55,
    defaultBlink: false,
  },
  face_weeping_ghost: {
    eyeStyle: "closed_serene",
    browStyle: "worried",
    noseStyle: "subtle",
    mouthStyle: "worried_frown",
    eyeBags: "heavy",
    cheekHollow: 0.35,
    defaultBlink: false,
    extraOverlay: (
      <g pointerEvents="none">
        <path d="M -6.5 -2 L -7.2 14 L -5.5 23 L -6.5 23 L -8 13 Z" fill="#09090B" />
        <circle cx="-6" cy="24.5" r="1.4" fill="#09090B" />
        <path d="M 6.5 -2 L 7.2 12 L 5.5 21 L 6.5 21 L 8 11 Z" fill="#09090B" />
        <circle cx="6" cy="22.5" r="1.3" fill="#09090B" />
        <path d="M -6.5 -2 Q -7.5 10 -6.5 20" stroke="#93C5FD" strokeWidth="1.1" fill="none" opacity="0.85" className="anim-tear-stream" />
        <path d="M 6.5 -2 Q 7.5 10 6.5 20" stroke="#93C5FD" strokeWidth="1.1" fill="none" opacity="0.85" className="anim-tear-stream" />
      </g>
    ),
  },
  face_sewn_mouth: {
    eyeStyle: "wide",
    browStyle: "terrified",
    noseStyle: "subtle",
    mouthStyle: "sewn_shut",
    pupilRadius: 1.3,
    eyeBags: "heavy",
    cheekHollow: 0.3,
    defaultBlink: false,
  },
  face_haggard_gaunt: {
    eyeStyle: "droopy",
    browStyle: "worried",
    noseStyle: "sharp",
    mouthStyle: "corpse_parted",
    pupilRadius: 1.15,
    eyeBags: "heavy",
    cheekHollow: 0.7,
    wrinkles: true,
    defaultBlink: true,
  },
  face_weathered_vendor: {
    eyeStyle: "calm",
    browStyle: "worried",
    noseStyle: "aged",
    mouthStyle: "nervous_tense",
    eyeBags: "light",
    cheekHollow: 0.35,
    wrinkles: true,
    lashes: true,
    defaultBlink: true,
  },
  face_sly_middle_aged: {
    eyeStyle: "narrow",
    browStyle: "sly",
    noseStyle: "sharp",
    mouthStyle: "sly_smirk",
    eyeBags: "light",
    cheekHollow: 0.2,
    defaultBlink: true,
    extraOverlay: (
      <path d="M -6.5 7.5 Q 0 5.5 6.5 7.5" fill="none" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" />
    ),
  },
  face_stern_scarred: {
    eyeStyle: "narrow",
    browStyle: "angry",
    noseStyle: "sharp",
    mouthStyle: "grim_stern",
    eyeBags: "light",
    cheekHollow: 0.25,
    scar: true,
    defaultBlink: true,
  },
  face_kind_elder_man: {
    eyeStyle: "squint_smile",
    browStyle: "elder",
    noseStyle: "aged",
    mouthStyle: "warm_smile",
    browColor: "#CBD5E1",
    eyeBags: "light",
    cheekHollow: 0.2,
    wrinkles: true,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -9 Q 0 -22 16 -9 Q 10 -15 0 -15 Q -10 -15 -16 -9 Z" fill="#CBD5E1" opacity="0.88" />
    ),
  },
  face_serene_monk: {
    eyeStyle: "closed_serene",
    browStyle: "gentle",
    noseStyle: "subtle",
    mouthStyle: "gentle_smile",
    cheekHollow: 0.12,
    defaultBlink: true,
    hairAddon: (
      <path d="M -6 -14 Q 0 -16 6 -14" fill="none" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.45" />
    ),
  },
  face_gossip_neighbor: {
    eyeStyle: "calm",
    browStyle: "worried",
    noseStyle: "subtle",
    mouthStyle: "worried_frown",
    lashes: true,
    eyeBags: "light",
    cheekHollow: 0.18,
    defaultBlink: true,
    hairAddon: (
      <circle cx="-16" cy="-1" r="6" fill="#0F172A" stroke="#334155" strokeWidth="1" />
    ),
  },
  face_young_woman_braids: {
    eyeStyle: "calm",
    browStyle: "gentle",
    noseStyle: "subtle",
    mouthStyle: "gentle_smile",
    lashes: true,
    cheekHollow: 0.1,
    defaultBlink: true,
    hairAddon: (
      <g>
        <path d="M -14 -4 Q -18 12 -16 28" fill="none" stroke="#0A0A0C" strokeWidth="4.2" strokeLinecap="round" strokeDasharray="3,2" />
        <path d="M 14 -4 Q 18 12 16 28" fill="none" stroke="#0A0A0C" strokeWidth="4.2" strokeLinecap="round" strokeDasharray="3,2" />
      </g>
    ),
  },
  face_kind_young_mother: {
    eyeStyle: "calm",
    browStyle: "gentle",
    noseStyle: "subtle",
    mouthStyle: "warm_smile",
    lashes: true,
    cheekHollow: 0.1,
    defaultBlink: true,
    hairAddon: <circle cx="-15" cy="-2" r="5.5" fill="#09090B" />,
  },
  face_office_woman_calm: {
    eyeStyle: "calm",
    browStyle: "neutral",
    noseStyle: "subtle",
    mouthStyle: "gentle_smile",
    lashes: true,
    cheekHollow: 0.14,
    defaultBlink: true,
    hairAddon: (
      <g>
        <circle cx="-15" cy="-10" r="8" fill="#09090B" />
        <path d="M -16 -14 Q 0 -26 16 -12 L 15 -2 Q 0 -10 -15 -2 Z" fill="#09090B" />
      </g>
    ),
  },
  face_kind_mechanic_man: {
    eyeStyle: "calm",
    browStyle: "worried",
    noseStyle: "aged",
    mouthStyle: "gentle_smile",
    eyeBags: "light",
    cheekHollow: 0.2,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -12 Q 0 -24 16 -12 L 15 -5 Q 0 -12 -15 -5 Z" fill="#1E293B" />
    ),
  },
  face_haggard_elder_mother: {
    eyeStyle: "droopy",
    browStyle: "worried",
    noseStyle: "aged",
    mouthStyle: "worried_frown",
    browColor: "#64748B",
    eyeBags: "heavy",
    cheekHollow: 0.5,
    wrinkles: true,
    defaultBlink: true,
    hairAddon: (
      <g>
        <circle cx="-16" cy="4" r="7" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <path d="M -16 -12 Q 0 -24 16 -12" stroke="#CBD5E1" strokeWidth="4" fill="none" />
      </g>
    ),
  },
  face_stubborn_young_man: {
    eyeStyle: "narrow",
    browStyle: "angry",
    noseStyle: "sharp",
    mouthStyle: "grim_stern",
    cheekHollow: 0.2,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -10 Q -4 -24 2 -14 Q 8 -23 16 -10 L 14 -4 Q 0 -11 -14 -4 Z" fill="#09090B" />
    ),
  },
  face_sunburned_stranger: {
    eyeStyle: "narrow",
    browStyle: "neutral",
    noseStyle: "sharp",
    mouthStyle: "grim_stern",
    eyeBags: "light",
    cheekHollow: 0.28,
    defaultBlink: true,
    hairAddon: (
      <g>
        <path d="M -16 -12 Q 0 -22 16 -12" stroke="#09090B" strokeWidth="4" fill="none" />
        <ellipse cx="0" cy="2" rx="15" ry="18" fill="#1C1917" opacity="0.22" />
      </g>
    ),
  },
  face_confused_young_courier: {
    eyeStyle: "wide",
    browStyle: "worried",
    noseStyle: "subtle",
    mouthStyle: "nervous_tense",
    pupilRadius: 1.5,
    cheekHollow: 0.12,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -11 Q 0 -23 16 -11 L 14 -6 Q 0 -13 -14 -6 Z" fill="#09090B" />
    ),
  },
  face_weathered_technician: {
    eyeStyle: "narrow",
    browStyle: "neutral",
    noseStyle: "sharp",
    mouthStyle: "grim_stern",
    eyeBags: "light",
    cheekHollow: 0.22,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -12 Q 0 -22 16 -12" stroke="#18181B" strokeWidth="4" fill="none" />
    ),
    extraOverlay: (
      <path d="M -10 8 Q 0 18 10 8" stroke="#334155" strokeWidth="1.2" strokeDasharray="1 2" fill="none" />
    ),
  },
  face_nervous_junior_worker: {
    eyeStyle: "wide",
    browStyle: "terrified",
    noseStyle: "subtle",
    mouthStyle: "scared_gasp",
    pupilRadius: 1.35,
    eyeBags: "light",
    cheekHollow: 0.18,
    defaultBlink: true,
    hairAddon: (
      <path d="M -16 -11 Q 0 -24 16 -11" stroke="#09090B" strokeWidth="3.5" fill="none" />
    ),
  },
  face_kind_middle_aged_mother: {
    eyeStyle: "squint_smile",
    browStyle: "gentle",
    noseStyle: "subtle",
    mouthStyle: "warm_smile",
    lashes: true,
    cheekHollow: 0.14,
    defaultBlink: true,
    hairAddon: (
      <g>
        <circle cx="-15" cy="3" r="7" fill="#334155" />
        <path d="M -16 -12 Q 0 -24 16 -12" stroke="#1E293B" strokeWidth="4" fill="none" />
      </g>
    ),
  },
  face_toothless_grandma_calm: {
    eyeStyle: "calm",
    browStyle: "gentle",
    noseStyle: "aged",
    mouthStyle: "toothless_gentle",
    browColor: "#94A3B8",
    eyeBags: "light",
    cheekHollow: 0.35,
    wrinkles: true,
    defaultBlink: true,
    hairAddon: (
      <g>
        <circle cx="-15" cy="2" r="6.5" fill="#E2E8F0" />
        <path d="M -16 -12 Q 0 -24 16 -12" stroke="#E2E8F0" strokeWidth="4" fill="none" />
      </g>
    ),
  },
};
