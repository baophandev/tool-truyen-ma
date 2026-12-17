import React from "react";
import type {
  CharacterBaseId,
  CharacterFaceId,
  FacialActionId,
  CharacterPoseId,
  CostumeId,
  FacingDirection,
  HeldHand,
  HeldItemId,
  ShoulderItemId,
  HeadItemId,
  LegItemId,
} from "../types";
import {
  COLOR_PALETTE,
  BASE_APPEARANCE,
  COSTUME_PALETTES,
  type BaseAppearance,
  type CostumePalette,
} from "../constants";
import { getDefaultCostumeForBase } from "../layoutRouter";
import { HandheldItemRenderer } from "./HandheldItems";
import {
  ShoulderItemRenderer,
  HeadItemRenderer,
  LegItemRenderer,
} from "./BodySocketItems";

interface HandSocketPoint {
  x: number;
  y: number;
  rot: number;
}

/**
 * Single source of truth for dynamic Left/Right Hand Sockets across every base & pose.
 * Ensures ArmsRig drawing, HeldItem anchoring, and Gizmo socket overlay stay 100% aligned.
 */
function resolveHandSockets(
  base: CharacterBaseId,
  pose: CharacterPoseId,
  heldItem?: HeldItemId,
  heldHand: HeldHand = "right"
): { left: HandSocketPoint; right: HandSocketPoint } {
  // Horizontal / special-body poses use their own dedicated rigs regardless of base body type
  if (pose === "pose_crawling") {
    return {
      left: { x: 14, y: -4, rot: 0 },
      right: { x: 86, y: -6, rot: 15 },
    };
  }
  if (pose === "pose_lying_down") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    return {
      left: hasItem && heldHand === "left" ? { x: -4, y: -34, rot: -28 } : { x: -6, y: -20, rot: 0 },
      right: hasItem && heldHand === "right" ? { x: 10, y: -34, rot: -28 } : { x: 14, y: -20, rot: 0 },
    };
  }
  if (pose === "pose_lying_ground") {
    return {
      left: { x: -16, y: -6, rot: 5 },
      right: { x: 26, y: -6, rot: -5 },
    };
  }
  if (pose === "pose_swimming") {
    return {
      left: { x: -44, y: -36, rot: -20 },
      right: { x: 58, y: -40, rot: 25 },
    };
  }
  if (pose === "pose_drowning") {
    return {
      left: { x: -28, y: -130, rot: -15 },
      right: { x: 26, y: -138, rot: 15 },
    };
  }
  if (pose === "pose_floating_corpse") {
    return {
      left: { x: -18, y: -10, rot: 0 },
      right: { x: 24, y: -12, rot: 0 },
    };
  }
  if (pose === "pose_lying_hammock") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    return {
      left: hasItem && heldHand === "left" ? { x: -6, y: -28, rot: -22 } : { x: -8, y: -18, rot: 0 },
      right: hasItem && heldHand === "right" ? { x: 10, y: -28, rot: -22 } : { x: 14, y: -18, rot: 0 },
    };
  }

  if (base === "jiangshi_corpse") {
    return {
      left: { x: 75, y: -180, rot: 0 },
      right: { x: 81, y: -178, rot: 0 },
    };
  }
  if (base === "elder_hunched") {
    if (pose === "pose_holding") {
      return {
        left: heldHand === "left" ? { x: 42, y: -130, rot: 0 } : { x: -14, y: -78, rot: 0 },
        right: heldHand === "left" ? { x: 14, y: -78, rot: 0 } : { x: 50, y: -134, rot: 0 },
      };
    }
    return {
      left: { x: -16, y: -78, rot: 10 },
      right: { x: 28, y: -80, rot: -5 },
    };
  }
  if (base === "brute_hulking") {
    if (pose === "pose_holding") {
      return {
        left: heldHand === "left" ? { x: 58, y: -160, rot: 0 } : { x: -32, y: -98, rot: 0 },
        right: heldHand === "left" ? { x: 32, y: -98, rot: 0 } : { x: 74, y: -162, rot: 0 },
      };
    }
    return {
      left: { x: -36, y: -96, rot: 0 },
      right: { x: 36, y: -96, rot: 0 },
    };
  }
  if (base === "skeletal_emaciated") {
    if (pose === "pose_holding") {
      return {
        left: heldHand === "left" ? { x: 52, y: -160, rot: 0 } : { x: -22, y: -96, rot: 0 },
        right: heldHand === "left" ? { x: 22, y: -96, rot: 0 } : { x: 68, y: -164, rot: 0 },
      };
    }
    return {
      left: { x: -22, y: -92, rot: 0 },
      right: { x: 22, y: -92, rot: 0 },
    };
  }
  if (pose === "pose_sitting_bed") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: -16, y: -130, rot: -10 } : { x: -34, y: -95, rot: 0 },
      right: rightRaised ? { x: 16, y: -130, rot: 10 } : { x: 34, y: -95, rot: 0 },
    };
  }
  if (pose === "pose_climbing_stairs") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: -28, y: -135, rot: 10 } : { x: -36, y: -94, rot: 15 },
      right: rightRaised ? { x: 44, y: -145, rot: -5 } : { x: 38, y: -128, rot: -8 },
    };
  }
  if (pose === "pose_balancing_bridge") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: -45, y: -142, rot: -8 } : { x: -65, y: -130, rot: -18 },
      right: rightRaised ? { x: 48, y: -144, rot: 8 } : { x: 65, y: -130, rot: 18 },
    };
  }
  if (pose === "pose_kneeling") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: -16, y: -138, rot: -10 } : { x: 8, y: -136, rot: 10 },
      right: rightRaised ? { x: 26, y: -138, rot: 10 } : { x: 18, y: -136, rot: -10 },
    };
  }
  if (pose === "pose_squatting") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: -24, y: -125, rot: -5 } : { x: -16, y: -106, rot: 8 },
      right: rightRaised ? { x: 38, y: -125, rot: 5 } : { x: 22, y: -106, rot: -8 },
    };
  }
  if (pose === "pose_reaching") {
    return {
      left: { x: -18, y: -115, rot: 0 },
      right: { x: 91, y: -185, rot: 10 },
    };
  }
  if (pose === "pose_hanging") {
    return {
      left: { x: -22, y: -87, rot: -8 },
      right: { x: 22, y: -87, rot: 8 },
    };
  }
  if (pose === "pose_holding") {
    return {
      left: heldHand === "left" ? { x: 48, y: -158, rot: 0 } : { x: -20, y: -98, rot: 0 },
      right: heldHand === "left" ? { x: 20, y: -98, rot: 0 } : { x: 62, y: -162, rot: 0 },
    };
  }
  if (pose === "pose_shivering") {
    return {
      left: { x: -15, y: -145, rot: 8 },
      right: { x: 13, y: -150, rot: -8 },
    };
  }
  if (pose === "pose_walking") {
    return {
      left: { x: -46, y: -98, rot: -10 },
      right: { x: 42, y: -100, rot: 6 },
    };
  }
  if (pose === "pose_riding_motorbike") {
    return {
      left: { x: 40, y: -96, rot: -15 },
      right: { x: 46, y: -94, rot: -15 },
    };
  }
  if (pose === "pose_driving_car") {
    return {
      left: { x: 34, y: -92, rot: -12 },
      right: { x: 38, y: -90, rot: -12 },
    };
  }
  if (pose === "pose_floating") {
    return {
      left: { x: -93, y: -196, rot: -12 },
      right: { x: 93, y: -196, rot: 12 },
    };
  }
  if (pose === "pose_sitting") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: 24, y: -130, rot: 0 } : { x: 22, y: -74, rot: 0 },
      right: rightRaised ? { x: 30, y: -130, rot: 0 } : { x: 34, y: -74, rot: 0 },
    };
  }
  if (pose === "pose_sitting_twisted_legs" || (pose as string) === "pose_twisted_legs_floating") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    const rightRaised = hasItem && heldHand === "right";
    const leftRaised = hasItem && heldHand === "left";
    return {
      left: leftRaised ? { x: 24, y: -130, rot: 0 } : { x: -10, y: -80, rot: 15 },
      right: rightRaised ? { x: 28, y: -130, rot: 0 } : { x: 18, y: -80, rot: -10 },
    };
  }

  const hasItem = Boolean(heldItem && heldItem !== "none");
  const isChild = base === "creepy_child";
  const rightRaised = hasItem && heldHand === "right";
  const leftRaised = hasItem && heldHand === "left";

  return {
    left: leftRaised
      ? { x: isChild ? -32 : -38, y: isChild ? -136 : -128, rot: 0 }
      : { x: isChild ? -16 : -19, y: isChild ? -108 : -95, rot: 0 },
    right: rightRaised
      ? { x: isChild ? 34 : 44, y: isChild ? -138 : -130, rot: 0 }
      : { x: isChild ? 16 : 19, y: isChild ? -108 : -95, rot: 0 },
  };
}

interface CharacterRigProps {
  id?: string;
  base: CharacterBaseId;
  costume?: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  pose: CharacterPoseId;
  facing: FacingDirection;
  scale?: number;
  opacity?: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  shoulderItem?: ShoulderItemId;
  headItem?: HeadItemId;
  legItem?: LegItemId;
  showSockets?: boolean;
  currentTime?: number;
}

/**
 * Procedural Severed Neck Stump rendered when face === "face_headless".
 * Displays jagged cut flesh, exposed cervical vertebra, dripping blood, and ethereal dark vapor.
 */
const SeveredNeckStump: React.FC<{
  base: CharacterBaseId;
  appearance: BaseAppearance;
}> = ({ base, appearance }) => {
  const isElder = base === "elder_hunched";
  const isBrute = base === "brute_hulking";
  const isSkeletal = base === "skeletal_emaciated";

  if (isElder) {
    return (
      <g className="rig-severed-neck-elder">
        {/* Jagged severed neck stump */}
        <path
          d="M -9 -175 C -6 -185, 0 -192, 8 -198 L 18 -194 C 11 -187, 5 -176, 4 -168 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />
        {/* Severed cut surface */}
        <ellipse cx="13" cy="-196" rx="6" ry="3.5" transform="rotate(-20, 13, -196)" fill="#450A0A" stroke="#1C0C0E" strokeWidth="1" />
        <ellipse cx="13" cy="-196" rx="3.8" ry="2" transform="rotate(-20, 13, -196)" fill="#7F1D1D" />
        {/* Exposed cervical vertebra bone */}
        <polygon points="12,-199 15,-198 14,-194 11,-195" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
        {/* Dark blood drips */}
        <path d="M 6 -195 Q 5 -182 4 -172" stroke="#991B1B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path d="M 11 -192 Q 12 -180 11 -170" stroke="#7F1D1D" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <circle cx="4" cy="-170" r="1.3" fill="#DC2626" />
        {/* Wisps of phantom mist rising from stump */}
        <path d="M 13 -200 Q 11 -212 16 -222" stroke="#991B1B" strokeWidth="1.2" fill="none" opacity="0.6" className="anim-pulse-slow" />
      </g>
    );
  }

  if (isBrute) {
    return (
      <g className="rig-severed-neck-brute">
        <path
          d="M -11 -188 L -9 -202 Q 0 -200 9 -202 L 11 -188 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />
        {/* Severed cut surface */}
        <ellipse cx="0" cy="-202" rx="9" ry="4" fill="#450A0A" stroke="#1C0C0E" strokeWidth="1" />
        <ellipse cx="0" cy="-202" rx="6" ry="2.5" fill="#7F1D1D" />
        {/* Vertebra bone */}
        <rect x="-2" y="-205" width="4" height="4.5" rx="1" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
        {/* Dripping blood */}
        <path d="M -5 -200 L -6 -185" stroke="#991B1B" strokeWidth="2" strokeLinecap="round" />
        <path d="M 0 -199 L 0 -182" stroke="#7F1D1D" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M 5 -200 L 6 -184" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="-6" cy="-183" r="1.4" fill="#991B1B" />
        <circle cx="0" cy="-179" r="1.6" fill="#DC2626" />
        {/* Phantom smoky wisps */}
        <path d="M -2 -205 Q -6 -216 -3 -228" stroke="#991B1B" strokeWidth="1.2" fill="none" opacity="0.6" className="anim-pulse-slow" />
        <path d="M 3 -205 Q 7 -218 2 -230" stroke="#1C1917" strokeWidth="1" fill="none" opacity="0.5" className="anim-pulse-slow" />
      </g>
    );
  }

  if (isSkeletal) {
    return (
      <g className="rig-severed-neck-skeletal">
        <path
          d="M -4 -188 L -3 -204 L 3 -204 L 4 -188 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="0" cy="-204" rx="4" ry="2" fill="#450A0A" stroke="#1C0C0E" strokeWidth="0.8" />
        {/* Cervical bone column protruding */}
        <rect x="-1.5" y="-210" width="3" height="7" rx="0.8" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
        {/* Ragged dry blood */}
        <path d="M -2 -204 L -3 -190" stroke="#7F1D1D" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M 2 -204 L 2 -188" stroke="#991B1B" strokeWidth="1" strokeLinecap="round" />
        {/* Eerie green / ghost mist */}
        <path d="M 0 -211 Q -3 -222 1 -232" stroke="#10B981" strokeWidth="1" fill="none" opacity="0.7" className="anim-flicker-ember" />
      </g>
    );
  }

  // Standard (male_adult, female_adult, creepy_child, jiangshi_corpse, ghost_wraith, demon_shadow)
  return (
    <g className="rig-severed-neck-standard">
      {/* Neck stump cylinder with torn jagged skin */}
      <path
        d="M -7 -188 L -6 -201 Q 0 -199 6 -201 L 7 -188 Z"
        fill={appearance.skinShadow}
        stroke={appearance.outline}
        strokeWidth="1.2"
      />
      {/* Severed cut surface */}
      <ellipse cx="0" cy="-201" rx="6.8" ry="3.2" fill="#450A0A" stroke="#1C0C0E" strokeWidth="1" />
      <ellipse cx="0" cy="-201" rx="4.5" ry="2" fill="#7F1D1D" />
      {/* Exposed cervical vertebra bone center */}
      <rect x="-1.8" y="-204" width="3.6" height="4.2" rx="1" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
      <ellipse cx="0" cy="-204" rx="1.2" ry="0.8" fill="#94A3B8" />
      {/* Dripping coagulated blood */}
      <path d="M -4 -199 C -4 -194, -5 -189, -4.5 -183" stroke="#991B1B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M 2 -200 C 2 -193, 3 -188, 2.5 -180" stroke="#7F1D1D" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M -1 -199 L -1 -186" stroke="#DC2626" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      <circle cx="-4.5" cy="-181" r="1.3" fill="#991B1B" />
      <circle cx="2.5" cy="-178" r="1.5" fill="#DC2626" />
      {/* Wisps of phantom mist / blood vapor rising up from severed stump */}
      <path d="M -2 -204 Q -6 -216 -1 -228" stroke="#991B1B" strokeWidth="1.2" fill="none" opacity="0.65" className="anim-pulse-slow" />
      <path d="M 2 -204 Q 6 -218 0 -232" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.5" className="anim-pulse-slow" />
    </g>
  );
};

export const CharacterRig: React.FC<CharacterRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  pose,
  facing,
  scale = 1,
  opacity = 1,
  heldItem = "none",
  heldHand = "right",
  shoulderItem = "none",
  headItem = "none",
  legItem = "none",
  showSockets = false,
  currentTime = 0,
}) => {
  const activeCostume = costume || getDefaultCostumeForBase(base);
  const appearance = BASE_APPEARANCE[base];
  const palette = COSTUME_PALETTES[activeCostume];
  const handSockets = resolveHandSockets(base, pose, heldItem, heldHand);

  const flip = facing === "left" ? -1 : 1;
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isBrute = base === "brute_hulking";
  const isSkeletal = base === "skeletal_emaciated";
  const isHeadless = face === "face_headless";

  // Base scale adjustment
  const baseScaleModifier = isChild ? 0.65 : isDemon ? 1.25 : isBrute ? 1.2 : isElder ? 0.85 : isSkeletal ? 1.05 : 1;
  const finalScale = scale * baseScaleModifier;

  // DEDICATED MYSTERIOUS FACELESS HAIR-DRAPED GHOST (Non-human spectral silhouette)
  if (base === "ghost_faceless_shroud") {
    return (
      <g
        id={id ? `actor-${id}` : undefined}
        transform={`scale(${flip * finalScale}, ${finalScale})`}
        opacity={Math.min(opacity, 0.94)}
        className="character-rig rig-faceless-shroud-ghost"
      >
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0,0; 0,-9; 0,0"
            dur="4.8s"
            repeatCount="indefinite"
          />
          {/* Deep cold/void ghostly aura */}
          <ellipse cx="0" cy="-145" rx="96" ry="155" fill="url(#ghost-aura-grad)" opacity="0.45" className="anim-pulse-slow" />
          <ellipse cx="0" cy="-150" rx="58" ry="125" fill="#020617" opacity="0.55" filter="url(#ghost-blur)" />

          {/* Swirling spectral mist tendrils at bottom */}
          <path
            d="M -28 -65 C -46 -25, -42 15, -22 36 C -14 14, -8 -20, -4 -55 Z"
            fill="#0F172A"
            opacity="0.72"
          />
          <path
            d="M 28 -65 C 46 -25, 42 15, 22 36 C 14 14, 8 -20, 4 -55 Z"
            fill="#0F172A"
            opacity="0.72"
          />
          <path
            d="M -8 -70 C -14 -15, -4 28, 0 54 C 5 26, 14 -15, 8 -70 Z"
            fill="#05070B"
            opacity="0.88"
          />

          {/* Warped tattered burial shroud body (no human waist/shoulders) */}
          <path
            d="M -16 -228 C -36 -195, -44 -145, -38 -85 L -26 -45 L -12 -65 L 0 -35 L 14 -65 L 28 -45 L 38 -85 C 44 -145, 36 -195, 16 -228 Z"
            fill="#06080D"
            stroke="#334155"
            strokeWidth="1.2"
          />
          {/* Faint pale shroud folds */}
          <path d="M -14 -215 C -22 -170, -24 -125, -18 -78" fill="none" stroke="#475569" strokeWidth="1" opacity="0.45" />
          <path d="M 14 -215 C 22 -170, 24 -125, 18 -78" fill="none" stroke="#475569" strokeWidth="1" opacity="0.45" />

          {/* Spindly elongated shadowy arms & clawed fingers */}
          <path
            d="M -24 -195 C -42 -172, -48 -142, -44 -116 L -50 -102 M -44 -116 L -43 -100 M -44 -116 L -38 -103"
            fill="none"
            stroke="#040507"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M 24 -195 C 42 -172, 48 -142, 44 -116 L 50 -102 M 44 -116 L 43 -100 M 44 -116 L 38 -103"
            fill="none"
            stroke="#040507"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Unnaturally tilted faceless void head & cascading pitch-black hair */}
          <g transform="translate(0, -244) rotate(-8)">
            {/* Blank shadowy void head */}
            <ellipse cx="0" cy="0" rx="18" ry="23" fill="#030406" stroke="#1E293B" strokeWidth="1" />
            {/* Long ragged hair cascading down over the face & chest */}
            <path
              d="M -22 -6 C -24 -28, 0 -34, 22 -6 L 26 68 L 16 54 L 11 78 L 2 60 L -5 82 L -13 58 L -21 74 Z"
              fill="#020203"
              stroke="#0F172A"
              strokeWidth="0.9"
            />
            {/* Individual swaying hair strands */}
            <path d="M -14 -12 Q -18 28 -16 66" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
            <path d="M -4 -18 Q -6 32 -3 74" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
            <path d="M 6 -16 Q 9 30 7 70" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
            <path d="M 15 -10 Q 19 26 17 62" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
          </g>

          {/* Optional held item */}
          {heldItem !== "none" && (
            <g transform={heldHand === "left" ? "translate(-44, -114)" : "translate(44, -114)"}>
              <HandheldItemRenderer itemId={heldItem} />
            </g>
          )}
        </g>
      </g>
    );
  }

  // CRAWLING HORIZONTAL LOW-SLUNG SIDE PROFILE OVERRIDE
  if (pose === "pose_crawling") {
    return (
      <CrawlingSideRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // LYING DOWN HORIZONTAL PROFILE OVERRIDE (Dùng cho Minh / Bà ngoại nằm trên giường tre hoặc sàn nhà)
  if (pose === "pose_lying_down") {
    return (
      <LyingDownSideRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // LYING HAMMOCK PROFILE OVERRIDE (Dùng cho nhân vật nằm võng dù miền quê đung đưa)
  if (pose === "pose_lying_hammock") {
    return (
      <LyingHammockSideRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  if (pose === "pose_riding_motorbike") {
    return (
      <RidingMotorbikeRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        headItem={headItem}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        currentTime={currentTime}
      />
    );
  }

  if (pose === "pose_driving_car") {
    return (
      <DrivingCarRig
        id={id}
        base={base}
        face={face}
        facialAction={facialAction}
        headItem={headItem}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        currentTime={currentTime}
      />
    );
  }

  // LYING GROUND HORIZONTAL FLAT PROFILE OVERRIDE (Dùng cho nhân vật ngất lịm / gục ngã / xác chết nằm bẹp trên mặt đất không có gối)
  if (pose === "pose_lying_ground") {
    return (
      <LyingGroundRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        shoulderItem={shoulderItem}
        headItem={headItem}
        legItem={legItem}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // SWIMMING WATER PROFILE OVERRIDE (Dùng cho nhân vật bơi lội rẽ nước trên sông rạch / đầm lầy u minh)
  if (pose === "pose_swimming") {
    return (
      <SwimmingRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        shoulderItem={shoulderItem}
        headItem={headItem}
        legItem={legItem}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // DROWNING STRUGGLING WATER PROFILE OVERRIDE (Dùng cho nhân vật chết đuối / ngoi ngóp chới với chìm dần tuyệt vọng)
  if (pose === "pose_drowning") {
    return (
      <DrowningRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        shoulderItem={shoulderItem}
        headItem={headItem}
        legItem={legItem}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // FLOATING CORPSE WATER PROFILE OVERRIDE (Dùng cho xác chết trôi sông / xác chết đuối nổi lờ đờ)
  if (pose === "pose_floating_corpse") {
    return (
      <FloatingCorpseRig
        id={id}
        base={base}
        costume={activeCostume}
        face={face}
        facialAction={facialAction}
        scale={finalScale}
        flip={flip}
        opacity={opacity}
        heldItem={heldItem}
        heldHand={heldHand}
        shoulderItem={shoulderItem}
        headItem={headItem}
        legItem={legItem}
        showSockets={showSockets}
        palette={palette}
        appearance={appearance}
        handSockets={handSockets}
      />
    );
  }

  // Dynamic Head Position based on Base (adjusting neck length to realistic & natural proportions)
  const headPos = isElder
    ? { x: 18, y: -212 }
    : isChild
    ? { x: 0, y: -226 }
    : isBrute
    ? { x: 0, y: -232 }
    : isSkeletal
    ? { x: 0, y: -242 }
    : { x: 0, y: -234 };

  // Socket relative coordinates
  const SOCKETS = {
    ground: [0, 0],
    hip: [0, -90],
    shoulderL: isBrute ? [-35, -190] : [-25, -190],
    shoulderR: isBrute ? [35, -190] : [25, -190],
    neck: [headPos.x, headPos.y + 24],
    head: [headPos.x, headPos.y],
  };

  // Determine CSS animation class based on pose
  let poseClass = "rig-idle";
  if (pose === "pose_shivering") poseClass = "rig-shivering";
  if (pose === "pose_walking") poseClass = "rig-walking";
  if (pose === "pose_floating") poseClass = "rig-floating";
  if (pose === "pose_hanging") poseClass = "rig-hanging";
  if (pose === "pose_sitting") poseClass = "rig-sitting";
  if (pose === "pose_sitting_bed") poseClass = "rig-sitting-bed";
  if (pose === "pose_sitting_twisted_legs" || (pose as string) === "pose_twisted_legs_floating") poseClass = "rig-twisted-legs";
  if (pose === "pose_climbing_stairs") poseClass = "rig-climbing-stairs";
  if (pose === "pose_balancing_bridge") poseClass = "rig-balancing-bridge";
  if (pose === "pose_kneeling") poseClass = "rig-kneeling";
  if (pose === "pose_squatting") poseClass = "rig-squatting";

  const isWalkingPose = pose === "pose_walking";
  const walkPhase = isWalkingPose ? currentTime * Math.PI * 2 * 0.85 : 0;
  const walkBobY = isWalkingPose ? -Math.abs(Math.sin(walkPhase)) * 1.8 : 0;
  const walkBobTransform = isWalkingPose ? `translate(0, ${walkBobY.toFixed(2)})` : undefined;

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * finalScale}, ${finalScale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className={`character-rig ${poseClass}`}
    >
      {/* Ghost aura glow */}
      {isGhost && (
        <circle
          cx="0"
          cy="-150"
          r="140"
          fill="url(#ghost-aura-grad)"
          opacity="0.4"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="0" cy="-160" rx="90" ry="170" fill="#000000" />
        </g>
      )}

      {/* Hunched Back / Hump behind torso for Elder */}
      {isElder && (
        <g className="rig-elder-hump">
          <path
            d="M -15 -180 C -36 -165, -34 -120, -18 -95 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* Broad Muscular Shoulders / Trapezius for Brute */}
      {isBrute && (
        <g className="rig-brute-trapezius">
          <polygon
            points="-40,-185 -16,-208 16,-208 40,-185"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* 1. LOWER BODY & LEGS (Underneath / Integrated with Outfit) */}
      <g className="rig-lower-body">
        {isGhost ? (
          <GhostTail palette={palette} />
        ) : (
          <LowerBodyOutfit
            costume={activeCostume}
            base={base}
            pose={pose}
            palette={palette}
            appearance={appearance}
            walkPhase={walkPhase}
          />
        )}
        <LegItemRenderer itemId={legItem} pose={pose} />
      </g>

      {/* Upper body group synced to walk vertical bobbing */}
      <g transform={walkBobTransform}>
      {/* 2. TORSO & OUTFIT COLLECTION */}
      <g className="rig-torso-costume">
        <TorsoOutfit
          costume={activeCostume}
          base={base}
          pose={pose}
          palette={palette}
          appearance={appearance}
        />
        {/* Prominent Ribcage Lines for Skeletal Base */}
        {isSkeletal && (
          <g className="rig-skeletal-ribs" opacity="0.55">
            <path d="M -15 -170 Q 0 -162 15 -170" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
            <path d="M -16 -152 Q 0 -144 16 -152" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
            <path d="M -14 -134 Q 0 -126 14 -134" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
            <path d="M -12 -116 Q 0 -108 12 -116" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
          </g>
        )}
      </g>

      {/* 3. ARMS, SLEEVES & HANDHELD ITEM SOCKETS */}
      <g className="rig-arms-costume">
        <ArmsRig
          costume={activeCostume}
          base={base}
          pose={pose}
          palette={palette}
          appearance={appearance}
          heldItem={heldItem}
          heldHand={heldHand}
          handSockets={handSockets}
          walkPhase={walkPhase}
        />
        <ShoulderItemRenderer itemId={shoulderItem} pose={pose} />
      </g>

      {/* 4. NECK SOCKET */}
      {isHeadless ? (
        <SeveredNeckStump base={base} appearance={appearance} />
      ) : isElder ? (
        <path
          d="M -10 -175 C -5 -190, 6 -200, 16 -210 L 22 -206 C 14 -194, 6 -175, 4 -168 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1"
        />
      ) : isSkeletal ? (
        <path
          d="M -4 -188 L -3 -220 L 3 -220 L 4 -188 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1"
        />
      ) : isBrute ? (
        <path
          d="M -11 -188 L -10 -214 L 10 -214 L 11 -188 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1"
        />
      ) : (
        <path
          d="M -7 -188 L -6 -214 L 6 -214 L 7 -188 Z"
          fill={appearance.skinShadow}
          stroke={appearance.outline}
          strokeWidth="1"
        />
      )}

      {/* 5. BASE-SPECIFIC HEAD ACCESSORIES (Behind / Side of Head) */}
      {!isHeadless && base === "female_adult" && (
        <g className="rig-hair">
          <path
            d="M -18 -246 C -45 -206, -40 -150, -32 -100 C -28 -115, -25 -160, -18 -200 Z"
            fill={appearance.hair}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <path
            d="M 18 -246 C 42 -206, 38 -150, 30 -95 C 26 -115, 23 -160, 18 -200 Z"
            fill={appearance.hair}
            stroke={appearance.outline}
            strokeWidth="1"
          />
        </g>
      )}

      {!isHeadless && base === "demon_shadow" && (
        <g className="rig-demon-horns" transform={`translate(${headPos.x}, ${headPos.y})`}>
          <path
            d="M -18 -15 C -35 -40, -55 -60, -50 -85 C -40 -70, -30 -40, -12 -28 Z"
            fill="#5C443E"
            stroke="#1C0C0E"
            strokeWidth="1.5"
          />
          <path
            d="M 18 -15 C 35 -40, 55 -60, 50 -85 C 40 -70, 30 -40, 12 -28 Z"
            fill="#5C443E"
            stroke="#1C0C0E"
            strokeWidth="1.5"
          />
        </g>
      )}

      {/* Hooded Cloak Special Hood Overlay */}
      {!isHeadless && activeCostume === "outfit_shrouded_cloak" && (
        <g className="rig-cloak-hood" transform={`translate(${headPos.x}, ${headPos.y})`}>
          {/* Colored dark cowl covering head */}
          <path
            d="M -28 10 C -38 -20, -32 -48, 0 -60 C 32 -48, 38 -20, 28 10 C 20 22, -20 22, -28 10 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.5"
          />
          {/* Inner dark void of the hood */}
          <ellipse cx="0" cy="-4" rx="20" ry="24" fill="#07060B" />
        </g>
      )}

      {/* 6. HEAD, HAIR CAP & INTERCHANGEABLE FACE */}
      {!isHeadless && (
        <g className="rig-head-group" transform={`translate(${headPos.x}, ${headPos.y})`}>
          {activeCostume !== "outfit_shrouded_cloak" && (
            <>
              <ellipse
                cx="0"
                cy="0"
                rx={isChild ? "26" : isElder ? "19" : isBrute ? "24" : isSkeletal ? "18" : "22"}
                ry={isChild ? "26" : isElder ? "22" : isBrute ? "27" : isSkeletal ? "30" : "28"}
                fill={appearance.skin}
                stroke={appearance.outline}
                strokeWidth="1.5"
              />
              {/* Brute squarish heavy jaw */}
              {isBrute && (
                <polygon points="-22,10 22,10 18,27 -18,27" fill={appearance.skin} stroke={appearance.outline} strokeWidth="1.2" />
              )}
              {/* Simple stylized hair caps */}
              {base === "male_adult" && (
                <path
                  d="M -22 -3 C -23 -25, -10 -31, 0 -30 C 14 -31, 23 -24, 22 -3 C 17 -14, 9 -17, 0 -16 C -9 -17, -17 -14, -22 -3 Z"
                  fill={appearance.hair}
                />
              )}
              {base === "female_adult" && (
                <path
                  d="M -22 -2 C -23 -27, 0 -32, 22 -27 C 23 -11, 22 -2, 20 -4 C 14 -16, 4 -18, 0 -13 C -4 -18, -14 -16, -20 -4 Z"
                  fill={appearance.hair}
                />
              )}
              {base === "elder_hunched" && (
                <g className="rig-elder-hair">
                  <ellipse cx="-15" cy="-14" rx="7" ry="8" fill={appearance.hair} />
                  <line x1="-21" y1="-20" x2="-7" y2="-6" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M -18 -8 Q -24 6 -20 16" stroke={appearance.hair} strokeWidth="2" fill="none" />
                  <path d="M 18 -8 Q 24 6 20 16" stroke={appearance.hair} strokeWidth="2" fill="none" />
                </g>
              )}
              {base === "brute_hulking" && (
                <g className="rig-brute-hair">
                  <path d="M -23 -8 C -23 -28, 0 -32, 23 -28 C 24 -15, 23 -8, 20 -10 C 14 -19, -14 -19, -20 -10 Z" fill={appearance.hair} />
                  <line x1="8" y1="-2" x2="16" y2="10" stroke="#7F1D1D" strokeWidth="1.5" />
                  <line x1="10" y1="2" x2="13" y2="5" stroke="#7F1D1D" strokeWidth="1.5" />
                </g>
              )}
              {base === "skeletal_emaciated" && (
                <g className="rig-skeletal-hair">
                  <path d="M -19 -10 Q -28 15 -24 35" stroke={appearance.hair} strokeWidth="1.8" fill="none" />
                  <path d="M -14 -15 Q -22 20 -17 42" stroke={appearance.hair} strokeWidth="1.5" fill="none" />
                  <path d="M 19 -10 Q 28 15 24 35" stroke={appearance.hair} strokeWidth="1.8" fill="none" />
                  <path d="M 14 -15 Q 22 20 17 40" stroke={appearance.hair} strokeWidth="1.5" fill="none" />
                </g>
              )}
              {base === "creepy_child" && (
                <path
                  d="M -26 -2 C -27 -27, 0 -31, 27 -27 C 26 -10, 26 -2, 24 -5 L -24 -5 Z"
                  fill={appearance.hair}
                />
              )}
              {base === "ghost_wraith" && (
                <path
                  d="M -22 -4 C -24 -27, -8 -33, 2 -31 C 15 -32, 24 -24, 22 -4 C 16 -14, 8 -18, -2 -13 C -10 -18, -17 -14, -22 -4 Z"
                  fill={appearance.hair}
                  opacity="0.85"
                />
              )}
            </>
          )}

          {/* Jiangshi Hat sits cleanly atop the head */}
          {base === "jiangshi_corpse" && (
            <g className="rig-jiangshi-hat">
              <path
                d="M -32 -16 C -22 -39, 22 -39, 32 -16 Z"
                fill="#1E293B"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <rect x="-24" y="-21" width="48" height="5" rx="2" fill="#334155" />
              <circle cx="0" cy="-38" r="5" fill={COLOR_PALETTE.accent_blood_red} />
              <line x1="0" y1="-38" x2="26" y2="-19" stroke={COLOR_PALETTE.accent_eerie_gold} strokeWidth="2.5" />
            </g>
          )}

          {/* White Funeral Mourning Headband (Khăn tang trắng quấn ngang trán có 2 vạt rủ) */}
          {activeCostume === "outfit_funeral_white" && (
            <g className="rig-funeral-headband">
              <path
                d="M -23 -8 Q 0 -12 23 -8 L 22 -2 Q 0 -6 -22 -2 Z"
                fill="#F8FAFC"
                stroke="#94A3B8"
                strokeWidth="1"
              />
              <ellipse cx="-18" cy="-5" rx="3.5" ry="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
              <path
                d="M -18 -4 Q -28 14 -22 36 L -17 35 Q -23 15 -15 -4 Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.8"
                opacity="0.95"
              />
              <path
                d="M -19 -3 Q -32 20 -28 44 L -23 43 Q -27 21 -16 -3 Z"
                fill="#E2E8F0"
                stroke="#94A3B8"
                strokeWidth="0.8"
                opacity="0.9"
              />
            </g>
          )}

          <FaceRig face={face} facialAction={facialAction} />
        </g>
      )}

      {/* 7. HEAD ACCESSORY SOCKET (Nón lá, Khăn tang, Mũ rơm, Bùa dán trán, Mẹt đội đầu) */}
      {!isHeadless && <HeadItemRenderer itemId={headItem} headPos={headPos} />}
      </g>

      {/* DEBUG SOCKETS & GIZMO OVERLAY */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx={SOCKETS.ground[0]} cy={SOCKETS.ground[1]} r="6" fill="#10B981" />
          <line x1="-20" y1="0" x2="20" y2="0" stroke="#10B981" strokeWidth="2" strokeDasharray="3,3" />
          <text x="10" y="-8" fill="#10B981" fontSize="11" fontFamily="monospace">Ground [0,0]</text>
          <circle cx={SOCKETS.hip[0]} cy={SOCKETS.hip[1]} r="4" fill="#3B82F6" />
          <circle cx={SOCKETS.shoulderL[0]} cy={SOCKETS.shoulderL[1]} r="4" fill="#F59E0B" />
          <circle cx={SOCKETS.shoulderR[0]} cy={SOCKETS.shoulderR[1]} r="4" fill="#F59E0B" />
          <circle cx={SOCKETS.neck[0]} cy={SOCKETS.neck[1]} r="4" fill="#EC4899" />
          <circle cx={SOCKETS.head[0]} cy={SOCKETS.head[1]} r="5" fill="#EF4444" />

          {/* Hand Grip Sockets (Left & Right) */}
          <g transform={`translate(${handSockets.left.x}, ${handSockets.left.y})`}>
            <circle cx="0" cy="0" r="6" fill="none" stroke="#A855F7" strokeWidth="1.8" strokeDasharray="2,2" />
            <circle cx="0" cy="0" r="2.2" fill="#A855F7" />
          </g>
          <g transform={`translate(${handSockets.right.x}, ${handSockets.right.y})`}>
            <circle cx="0" cy="0" r="6.5" fill="none" stroke="#22D3EE" strokeWidth="2" />
            <circle cx="0" cy="0" r="2.5" fill="#22D3EE" />
            <text x="9" y="4" fill="#67E8F9" fontSize="10" fontFamily="monospace">
              {`Hand${heldHand === "left" ? "L" : "R"}`}
            </text>
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * TORSO OUTFIT COLLECTION
 * Renders the costume over Chest/Torso (Y = -210 down to -90)
 * =========================================================
 */
const TorsoOutfit: React.FC<{
  costume: CostumeId;
  base: CharacterBaseId;
  pose: CharacterPoseId;
  palette: CostumePalette;
  appearance: BaseAppearance;
}> = ({ costume, base, palette, appearance }) => {
  const isDemon = base === "demon_shadow";
  const isBrute = base === "brute_hulking";
  const isSkeletal = base === "skeletal_emaciated";

  switch (costume) {
    case "outfit_flowing_ao_dai":
      return (
        <g className="costume-ao-dai-torso">
          <path
            d="M -18 -190 C -15 -150, -14 -120, -13 -90 L 13 -90 C 14 -120, 15 -150, 18 -190 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          <path d="M -8 -198 Q 0 -170 12 -185 L 0 -160 Z" fill={palette.secondary} />
          <line x1="-14" y1="-92" x2="14" y2="-92" stroke={palette.accent} strokeWidth="3.5" />
        </g>
      );

    case "outfit_shrouded_cloak":
      return (
        <g className="costume-shrouded-cloak-torso">
          <path
            d="M -35 -195 C -45 -140, -40 -100, -35 -85 L 35 -85 C 40 -100, 45 -140, 35 -195 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          <path
            d="M -22 -190 Q 0 -140 22 -190 L 12 -120 L -12 -120 Z"
            fill={palette.secondary}
            opacity="0.9"
          />
          <circle cx="0" cy="-180" r="3.5" fill={palette.accent} />
        </g>
      );

    case "outfit_mandarin_court":
      return (
        <g className="costume-mandarin-court-torso">
          <polygon
            points="-32,-195 -35,-90 35,-90 32,-195"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Rank Badge (Bổ Tử) on chest */}
          <rect x="-16" y="-165" width="32" height="32" fill={palette.secondary} stroke={palette.accent} strokeWidth="1.2" />
          <rect x="-14" y="-163" width="28" height="28" fill="none" stroke={palette.trim} strokeWidth="1.5" />
          <polygon points="-6,-149 0,-157 6,-149 0,-141" fill={palette.trim} />
          {/* Court Beads (Triều châu) */}
          <path d="M -18 -190 Q 0 -125 18 -190" stroke={palette.accent} strokeWidth="2.5" strokeDasharray="3,3" fill="none" />
          <line x1="-34" y1="-92" x2="34" y2="-92" stroke={palette.accent} strokeWidth="2" />
        </g>
      );

    case "outfit_monk_cassock":
      return (
        <g className="costume-monk-cassock-torso">
          <path
            d="M -22 -190 L -18 -90 L 18 -90 L 22 -190 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Crimson diagonal monastic stole */}
          <polygon points="-22,-190 -7,-190 18,-90 5,-90" fill={palette.accent} />
          {/* Buddhist prayer beads */}
          <path d="M -15 -190 Q 0 -130 15 -170" stroke="#D4AF37" strokeWidth="3" strokeDasharray="4,4" fill="none" />
          {/* Waist sash & yellow talisman */}
          <line x1="-18" y1="-92" x2="18" y2="-92" stroke={palette.secondary} strokeWidth="4" />
          <polygon points="-6,-95 2,-95 1,-74 -7,-74" fill={palette.trim} stroke={palette.accent} strokeWidth="0.8" />
        </g>
      );

    case "outfit_shredded_burial":
      return (
        <g className="costume-burial-shroud-torso">
          <path
            d="M -20 -185 L -16 -90 L 16 -90 L 20 -185 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          <line x1="-20" y1="-175" x2="16" y2="-120" stroke={palette.trim} strokeWidth="3" opacity="0.85" />
          <line x1="20" y1="-165" x2="-16" y2="-110" stroke={palette.secondary} strokeWidth="3" opacity="0.8" />
          <line x1="-18" y1="-135" x2="14" y2="-95" stroke={palette.trim} strokeWidth="2.5" opacity="0.8" />
          {/* Subtle blood stain & trailing strip */}
          <ellipse cx="-6" cy="-148" rx="5" ry="7" fill={palette.accent} opacity="0.7" />
          <path d="M -12 -150 Q -28 -110 -22 -75" stroke={palette.trim} strokeWidth="2.5" fill="none" opacity="0.75" className="anim-sway-subtle" />
        </g>
      );

    case "outfit_ancient_armor":
      return (
        <g className="costume-ancient-armor-torso">
          <path
            d="M -26 -195 C -30 -160, -25 -120, -20 -90 L 20 -90 C 25 -120, 30 -160, 26 -195 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Bronze Heart-Protecting Mirror Crest */}
          <circle cx="0" cy="-145" r="14" fill={palette.secondary} stroke={palette.accent} strokeWidth="2.5" />
          <line x1="-8" y1="-150" x2="6" y2="-138" stroke="#090B0E" strokeWidth="2" />
          {/* Waist Belt with Crimson Sash & Bronze Buckle */}
          <rect x="-22" y="-96" width="44" height="12" fill={palette.trim} />
          <polygon points="-7,-96 0,-103 7,-96 0,-89" fill={palette.accent} />
          <line x1="-20" y1="-175" x2="20" y2="-175" stroke={palette.accent} strokeWidth="2" strokeDasharray="4,3" />
        </g>
      );

    case "outfit_child_pajamas":
      return (
        <g className="costume-child-pajamas-torso">
          {/* Exposed pale shoulders underneath Áo Yếm */}
          <path d="M -19 -185 L 19 -185 L 17 -160 L -17 -160 Z" fill={appearance.skinShadow} />
          {/* Traditional Crimson Áo Yếm */}
          <path
            d="M -16 -175 C -18 -140, -15 -110, -14 -85 L 14 -85 C 15 -110, 18 -140, 16 -175 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <path d="M -8 -175 Q 0 -150 8 -175 Z" fill={palette.accent} opacity="0.9" />
          <line x1="-12" y1="-175" x2="0" y2="-195" stroke={palette.accent} strokeWidth="2" />
          <line x1="12" y1="-175" x2="0" y2="-195" stroke={palette.accent} strokeWidth="2" />
          <circle cx="0" cy="-88" r="3.5" fill={palette.trim} />
        </g>
      );

    case "outfit_doctor_coat":
      return (
        <g className="costume-doctor-coat-torso">
          {/* Main Lab Coat Body */}
          <path
            d="M -22 -190 C -24 -150, -20 -115, -18 -90 L 18 -90 C 20 -115, 24 -150, 22 -190 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* V-neck opening with dark scrub shirt inside */}
          <polygon points="-8,-190 8,-190 0,-155" fill={palette.pantsPrimary} />
          {/* Lapels */}
          <path d="M -16 -190 L -6 -150 L -12 -120" stroke={palette.secondary} strokeWidth="1.5" fill="none" />
          <path d="M 16 -190 L 6 -150 L 12 -120" stroke={palette.secondary} strokeWidth="1.5" fill="none" />
          {/* Stethoscope draped around neck */}
          <path d="M -12 -190 Q -15 -145 0 -138 Q 15 -145 12 -190" fill="none" stroke={palette.trim} strokeWidth="2.5" />
          <circle cx="0" cy="-136" r="3.5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
          {/* Blood Splatters on Doctor's Coat */}
          <circle cx="-8" cy="-110" r="2.5" fill={palette.accent} />
          <path d="M 5 -125 Q 7 -105 6 -95" stroke={palette.accent} strokeWidth="2" fill="none" />
          <circle cx="10" cy="-105" r="1.8" fill={palette.accent} />
        </g>
      );

    case "outfit_patient_gown":
      return (
        <g className="costume-patient-gown-torso">
          {/* Loose Baggy Hospital Patient Gown */}
          <path
            d="M -25 -188 C -26 -150, -22 -115, -20 -90 L 20 -90 C 22 -115, 26 -150, 25 -188 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Open Round Collar with Ties */}
          <ellipse cx="0" cy="-188" rx="10" ry="5" fill={appearance.skinShadow} />
          {/* Vertical Pale Hospital Faint Stripes */}
          {[-12, -4, 4, 12].map((x) => (
            <line key={x} x1={x} y1="-180" x2={x} y2="-90" stroke={palette.secondary} strokeWidth="1.2" opacity="0.65" />
          ))}
          {/* Creepy Stain */}
          <circle cx="-6" cy="-120" r="3" fill={palette.accent} opacity="0.75" />
        </g>
      );

    case "outfit_modern_casual":
      return (
        <g className="costume-modern-casual-torso">
          {/* Modern Zipper Hoodie / Jacket */}
          <path
            d="M -24 -190 C -26 -150, -21 -115, -18 -90 L 18 -90 C 21 -115, 26 -150, 24 -190 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Front Center Zipper Line */}
          <line x1="0" y1="-190" x2="0" y2="-90" stroke={palette.secondary} strokeWidth="2" />
          <circle cx="0" cy="-155" r="2" fill={palette.accent} />
          {/* Kangaroo Pockets */}
          <path d="M -15 -115 L -6 -90 L 6 -90 L 15 -115" stroke={palette.trim} strokeWidth="1.5" fill="none" />
          {/* Dangling White Drawstrings */}
          <path d="M -4 -185 Q -7 -160 -5 -145" stroke={palette.accent} strokeWidth="1.5" fill="none" />
          <path d="M 4 -185 Q 7 -160 5 -145" stroke={palette.accent} strokeWidth="1.5" fill="none" />
        </g>
      );

    case "outfit_traditional_ba_ba":
      return (
        <g className="costume-traditional-ba-ba-torso">
          {/* Classic Southern Vietnamese White Áo Bà Ba (Collarless round neck, softly waisted tunic) */}
          <path
            d="M -20 -188 C -19 -155, -16 -125, -18 -90 L 18 -90 C 16 -125, 19 -155, 20 -188 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Collarless round neckline (Cổ tròn không bâu đặc trưng áo bà ba) */}
          <path d="M -8 -188 Q 0 -177 8 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="1" />
          {/* Raglan sleeve shoulder seams */}
          <line x1="-8" y1="-186" x2="-19" y2="-165" stroke={palette.secondary} strokeWidth="1.3" />
          <line x1="8" y1="-186" x2="19" y2="-165" stroke={palette.secondary} strokeWidth="1.3" />
          {/* Center-front vertical button placket (Hàng nút dọc chính giữa) */}
          <line x1="0" y1="-179" x2="0" y2="-90" stroke={palette.trim} strokeWidth="1.2" />
          {[-170, -154, -138, -122, -106].map((by) => (
            <circle key={by} cx="0" cy={by} r="1.7" fill={palette.accent} stroke={palette.secondary} strokeWidth="0.6" />
          ))}
          {/* Two signature front square patch pockets near waist */}
          <rect x="-14" y="-114" width="9" height="10" rx="1.5" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <rect x="5" y="-114" width="9" height="10" rx="1.5" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          {/* Soft eerie damp mist fold shadows */}
          <path d="M -12 -162 Q -10 -138 -12 -118" fill="none" stroke={palette.secondary} strokeWidth="1.2" opacity="0.7" />
          <path d="M 12 -162 Q 10 -138 12 -118" fill="none" stroke={palette.secondary} strokeWidth="1.2" opacity="0.7" />
        </g>
      );

    case "outfit_funeral_white":
      return (
        <g className="costume-funeral-white-torso">
          {/* Loose White Coarse Funeral Mourning Tunic (Áo tang trắng xô gai truyền thống) */}
          <path
            d="M -22 -188 C -21 -155, -18 -125, -20 -88 L 20 -88 C 18 -125, 21 -155, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Deep V-neck coarse mourning collar */}
          <path d="M -9 -188 L 0 -168 L 9 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="1" />
          {/* Rough hemp cord tied across waist */}
          <path d="M -18 -122 Q 0 -118 18 -122" fill="none" stroke="#A8A29E" strokeWidth="2.2" />
          <path d="M -3 -122 Q -5 -105 -2 -94" fill="none" stroke="#A8A29E" strokeWidth="1.8" />
          <path d="M 1 -122 Q 4 -102 2 -92" fill="none" stroke="#A8A29E" strokeWidth="1.8" />
          {/* Frayed raw hem at bottom */}
          <line x1="-20" y1="-88" x2="20" y2="-88" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,2" />
          {/* Vertical fabric fold shadows */}
          <path d="M -10 -165 Q -8 -135 -11 -95" fill="none" stroke={palette.secondary} strokeWidth="1.3" opacity="0.65" />
          <path d="M 10 -165 Q 8 -135 11 -95" fill="none" stroke={palette.secondary} strokeWidth="1.3" opacity="0.65" />
        </g>
      );

    case "outfit_apron_casual":
      return (
        <g className="costume-apron-casual-torso">
          {/* Simple everyday shirt / Áo bà ba */}
          <path
            d="M -21 -188 C -20 -155, -17 -125, -18 -90 L 18 -90 C 17 -125, 20 -155, 21 -188 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Simple collar / neckline */}
          <path d="M -8 -188 Q 0 -178 8 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="1" />
          {/* Apron bib & neck strap */}
          <path
            d="M -10 -184 L -12 -162 L 12 -162 L 10 -184"
            fill="none"
            stroke={palette.accent}
            strokeWidth="1.8"
          />
          {/* Apron main body & waist skirt */}
          <path
            d="M -12 -162 L 12 -162 L 15 -125 L 19 -74 L -19 -74 L -15 -125 Z"
            fill={palette.accent}
            stroke="#57534E"
            strokeWidth="1.2"
          />
          {/* Waist ties */}
          <line x1="-18" y1="-124" x2="18" y2="-124" stroke="#78716C" strokeWidth="2.4" />
          {/* Front loose-change pocket (Túi đựng tiền lẻ tạp hóa) */}
          <rect x="-12" y="-114" width="24" height="18" rx="2" fill="#A8A29E" stroke="#57534E" strokeWidth="1.1" />
          <line x1="0" y1="-114" x2="0" y2="-96" stroke="#78716C" strokeWidth="0.9" />
          {/* Subtle coin/bill corner peeking out */}
          <rect x="3" y="-117" width="6" height="4" rx="0.5" fill="#86EFAC" opacity="0.7" />
        </g>
      );

    case "outfit_street_vendor_ao_ba_ba":
      return (
        <g className="costume-street-vendor-ao-ba-ba-torso">
          <path
            d="M -21 -188 C -20 -155, -18 -125, -20 -88 L 20 -88 C 18 -125, 20 -155, 21 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Rounded collar & subtle center placket */}
          <path d="M -8 -188 Q 0 -179 8 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="0.9" />
          <line x1="0" y1="-179" x2="0" y2="-135" stroke={palette.secondary} strokeWidth="1.1" />
          {/* Crossbody fabric strap & hip pouch (túi vải đeo ngang hông) */}
          <line x1="-18" y1="-186" x2="18" y2="-112" stroke="#18181B" strokeWidth="3.5" />
          <rect x="6" y="-115" width="16" height="20" rx="2.5" fill="#1F2937" stroke="#64748B" strokeWidth="1" />
          <path d="M 6 -108 L 22 -108" stroke="#475569" strokeWidth="1" />
        </g>
      );

    case "outfit_motorbike_jacket":
      return (
        <g className="costume-motorbike-jacket-torso">
          {/* Inner old shirt */}
          <path d="M -20 -188 L 20 -188 L 18 -92 L -18 -92 Z" fill="#64748B" opacity="0.6" />
          {/* Worn windbreaker jacket */}
          <path
            d="M -23 -188 L -7 -188 L -5 -90 L -21 -90 Z M 23 -188 L 7 -188 L 5 -90 L 21 -90 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Folded collar lapels */}
          <polygon points="-13,-188 -5,-174 -15,-170" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <polygon points="13,-188 5,-174 15,-170" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          {/* Slanted pockets */}
          <line x1="-18" y1="-116" x2="-9" y2="-104" stroke={palette.trim} strokeWidth="1.2" />
          <line x1="18" y1="-116" x2="9" y2="-104" stroke={palette.trim} strokeWidth="1.2" />
        </g>
      );

    case "outfit_loan_shark_polo":
      return (
        <g className="costume-loan-shark-polo-torso">
          <path
            d="M -24 -188 C -23 -154, -19 -124, -19 -90 L 19 -90 C 19 -124, 23 -154, 24 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Open polo collar */}
          <path d="M -10 -188 L 0 -164 L 10 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="1" />
          {/* Thick gold chain */}
          <path d="M -9 -185 Q 0 -169 9 -185" fill="none" stroke={palette.accent} strokeWidth="2.4" />
          <path d="M -7 -186 Q 0 -173 7 -186" fill="none" stroke="#FDE047" strokeWidth="1" opacity="0.7" />
        </g>
      );

    case "outfit_neighborhood_leader_shirt":
      return (
        <g className="costume-neighborhood-leader-shirt-torso">
          <path
            d="M -21 -188 C -20 -155, -18 -125, -18 -92 L 18 -92 C 18 -125, 20 -155, 21 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Neat buttoned collar & center line */}
          <polygon points="-10,-188 0,-181 -12,-177" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <polygon points="10,-188 0,-181 12,-177" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <line x1="0" y1="-181" x2="0" y2="-92" stroke={palette.secondary} strokeWidth="1" />
          {/* Chest pocket with pen clipped */}
          <rect x="5" y="-164" width="10" height="12" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <line x1="9" y1="-169" x2="9" y2="-160" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="9" cy="-169" r="1" fill="#FACC15" />
        </g>
      );

    case "outfit_neighbor_floral_blouse":
      return (
        <g className="costume-neighbor-floral-blouse-torso">
          <path
            d="M -21 -188 C -20 -155, -18 -125, -20 -88 L 20 -88 C 18 -125, 20 -155, 21 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          <path d="M -8 -188 Q 0 -177 8 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="0.9" />
          {/* Subtle small floral dots pattern */}
          {[
            [-11, -166], [6, -158], [-5, -142], [11, -134], [-12, -118], [4, -110], [-3, -98],
          ].map(([fx, fy], idx) => (
            <g key={idx} transform={`translate(${fx}, ${fy})`} opacity="0.55">
              <circle cx="0" cy="0" r="1.6" fill={palette.accent} />
              <circle cx="-1.5" cy="-1" r="0.9" fill="#CBD5E1" />
              <circle cx="1.5" cy="-1" r="0.9" fill="#CBD5E1" />
            </g>
          ))}
        </g>
      );

    case "outfit_electrician_uniform":
      return (
        <g className="costume-electrician-uniform-torso">
          <path
            d="M -22 -188 C -21 -155, -19 -125, -19 -90 L 19 -90 C 19 -125, 21 -155, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Neat buttoned collar & placket */}
          <polygon points="-10,-188 0,-180 -12,-176" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <polygon points="10,-188 0,-180 12,-176" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <line x1="0" y1="-180" x2="0" y2="-90" stroke={palette.secondary} strokeWidth="1.2" />
          {[-170, -152, -134, -116].map((by) => (
            <circle key={by} cx="0" cy={by} r="1.1" fill={palette.trim} />
          ))}
          {/* Reflective safety band across chest */}
          <rect x="-20" y="-142" width="40" height="4" fill="#94A3B8" opacity="0.45" />
          {/* Chest pocket with voltage tester & lightning badge */}
          <rect x="-15" y="-166" width="10" height="12" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <line x1="-10" y1="-171" x2="-10" y2="-161" stroke={palette.accent} strokeWidth="1.5" />
          <polygon points="10,-166 7,-160 11,-160 8,-154 13,-161 9,-161" fill={palette.accent} opacity="0.85" />
          {/* Utility belt */}
          <rect x="-19" y="-96" width="38" height="5" fill="#09090B" stroke={palette.trim} strokeWidth="0.7" />
        </g>
      );

    case "outfit_office_blouse_trousers":
      return (
        <g className="costume-office-blouse-torso">
          <path
            d="M -20 -188 C -19 -156, -15 -132, -16 -92 L 16 -92 C 15 -132, 19 -156, 20 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.1"
          />
          {/* Tailored pointed collar */}
          <polygon points="-9,-188 0,-176 -12,-172" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <polygon points="9,-188 0,-176 12,-172" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <line x1="0" y1="-176" x2="0" y2="-92" stroke={palette.secondary} strokeWidth="0.9" />
          {[-164, -148, -132, -116].map((by) => (
            <circle key={by} cx="0" cy={by} r="1" fill={palette.accent} />
          ))}
          {/* Neat dark waistband */}
          <rect x="-16" y="-96" width="32" height="4" fill={palette.pantsPrimary} />
        </g>
      );

    case "outfit_mechanic_workwear":
      return (
        <g className="costume-mechanic-workwear-torso">
          <path
            d="M -22 -188 C -21 -154, -19 -124, -18 -90 L 18 -90 C 19 -124, 21 -154, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Open work collar */}
          <path d="M -9 -188 L 0 -170 L 9 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="0.9" />
          {/* Rolled-sleeve cuff accents near shoulders & chest pocket */}
          <rect x="5" y="-164" width="10" height="11" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          {/* Dark grease & oil stains */}
          <ellipse cx="-9" cy="-148" rx="6" ry="4" fill={palette.accent} opacity="0.65" />
          <ellipse cx="4" cy="-120" rx="8" ry="5" fill={palette.accent} opacity="0.55" />
          <circle cx="-12" cy="-106" r="3.5" fill={palette.accent} opacity="0.6" />
          <path d="M -5 -135 Q 2 -128 8 -134" stroke={palette.accent} strokeWidth="2.2" fill="none" opacity="0.5" />
        </g>
      );

    case "outfit_faded_dark_ba_ba":
    case "outfit_faded_purple_ba_ba":
    case "outfit_countryside_floral_ba_ba":
      return (
        <g className={`costume-${costume}-torso`}>
          <path
            d="M -20 -188 C -21 -155, -22 -120, -24 -80 L -4 -80 L 0 -86 L 4 -80 L 24 -80 C 22 -120, 21 -155, 20 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Traditional Ba Ba round neckline & center button placket */}
          <path d="M -8 -188 Q 0 -180 8 -188" fill="none" stroke={palette.trim} strokeWidth="1.2" />
          <line x1="0" y1="-182" x2="0" y2="-86" stroke={palette.secondary} strokeWidth="1" />
          {[-172, -158, -144, -130].map((by) => (
            <circle key={by} cx="0" cy={by} r="1.2" fill={palette.accent} />
          ))}
          {/* Side pocket */}
          <rect x="-15" y="-122" width="10" height="11" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.7" />
          {/* Tiny floral dots for countryside floral ba ba */}
          {costume === "outfit_countryside_floral_ba_ba" &&
            [
              [-9, -162],
              [10, -155],
              [-11, -138],
              [8, -125],
              [-6, -104],
              [11, -98],
            ].map(([fx, fy], idx) => (
              <circle key={idx} cx={fx} cy={fy} r="1.6" fill={palette.accent} opacity="0.75" />
            ))}
        </g>
      );

    case "outfit_90s_worker_shirt":
    case "outfit_dusty_laborer_clothes":
      return (
        <g className={`costume-${costume}-torso`}>
          <path
            d="M -22 -188 C -23 -154, -22 -120, -21 -84 L 21 -84 C 22 -120, 23 -154, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          <path d="M -9 -188 L 0 -173 L 9 -188 Z" fill={appearance.skinShadow} stroke={palette.trim} strokeWidth="0.9" />
          <line x1="0" y1="-173" x2="0" y2="-84" stroke={palette.secondary} strokeWidth="1" />
          {costume === "outfit_90s_worker_shirt" &&
            [-14, -6, 6, 14].map((sx) => (
              <line key={sx} x1={sx} y1="-186" x2={sx} y2="-86" stroke={palette.accent} strokeWidth="0.7" opacity="0.35" />
            ))}
          {costume === "outfit_dusty_laborer_clothes" && (
            <>
              <ellipse cx="-8" cy="-118" rx="7" ry="4" fill={palette.accent} opacity="0.32" />
              <ellipse cx="9" cy="-102" rx="6" ry="3.5" fill={palette.accent} opacity="0.28" />
            </>
          )}
        </g>
      );

    case "outfit_delivery_shipper_jacket":
      return (
        <g className="costume-delivery-shipper-jacket-torso">
          <path
            d="M -23 -188 C -24 -152, -22 -122, -20 -88 L 20 -88 C 22 -122, 24 -152, 23 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.3"
          />
          {/* High windbreaker zip collar */}
          <rect x="-8" y="-191" width="16" height="6" rx="1.5" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <line x1="0" y1="-185" x2="0" y2="-88" stroke={palette.trim} strokeWidth="1.2" />
          {/* Reflective chest stripe */}
          <rect x="-21" y="-154" width="42" height="4" fill={palette.accent} opacity="0.75" />
        </g>
      );

    case "outfit_electrician_coverall":
      return (
        <g className="costume-electrician-coverall-torso">
          <path
            d="M -22 -188 C -22 -152, -20 -122, -19 -88 L 19 -88 C 20 -122, 22 -152, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.3"
          />
          <path d="M -8 -188 L 0 -173 L 8 -188 Z" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <line x1="0" y1="-173" x2="0" y2="-88" stroke={palette.secondary} strokeWidth="1.2" />
          {/* Utility tool belt & side pouch */}
          <rect x="-20" y="-96" width="40" height="5" fill="#09090B" stroke="#475569" strokeWidth="0.8" />
          <rect x="8" y="-98" width="10" height="12" rx="1" fill="#1E293B" stroke={palette.accent} strokeWidth="0.8" />
        </g>
      );

    case "outfit_electrician_vest_polo":
      return (
        <g className="costume-electrician-vest-polo-torso">
          <path
            d="M -22 -188 C -21 -154, -19 -124, -18 -90 L 18 -90 C 19 -124, 21 -154, 22 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Safety vest panels */}
          <rect x="-18" y="-186" width="14" height="88" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <rect x="4" y="-186" width="14" height="88" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          {/* Reflective yellow safety bands */}
          <rect x="-18" y="-134" width="14" height="4" fill={palette.accent} opacity="0.85" />
          <rect x="4" y="-134" width="14" height="4" fill={palette.accent} opacity="0.85" />
        </g>
      );

    case "outfit_plaid_elder_blouse":
      return (
        <g className="costume-plaid-elder-blouse-torso">
          <path
            d="M -20 -188 C -21 -155, -21 -122, -22 -84 L 22 -84 C 21 -122, 21 -155, 20 -188 Z"
            fill={palette.primary}
            stroke={palette.trim}
            strokeWidth="1.2"
          />
          {/* Subtle plaid grid */}
          {[-12, 0, 12].map((px) => (
            <line key={px} x1={px} y1="-186" x2={px} y2="-85" stroke={palette.accent} strokeWidth="0.8" opacity="0.35" />
          ))}
          {[-165, -142, -118, -96].map((py) => (
            <line key={py} x1="-20" y1={py} x2="20" y2={py} stroke={palette.accent} strokeWidth="0.8" opacity="0.35" />
          ))}
        </g>
      );

    case "outfit_tattered_tunic":
    default:
      return (
        <g className="costume-tattered-tunic-torso">
          <path
            d={
              isDemon || isBrute
                ? "M -35 -195 C -45 -150, -32 -115, -22 -90 L 22 -90 C 32 -115, 45 -150, 35 -195 Z"
                : isSkeletal
                ? "M -18 -185 C -20 -150, -17 -115, -13 -92 L 13 -92 C 17 -115, 20 -150, 18 -185 Z"
                : "M -22 -185 C -25 -150, -20 -115, -16 -92 L 16 -92 C 20 -115, 25 -150, 22 -185 Z"
            }
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          {/* Patched darker fold & hemp rope belt */}
          <path d="M -18 -120 L -6 -88 L 0 -92 L 7 -87 L 18 -120 Z" fill={palette.secondary} />
          <path d="M -8 -185 L 0 -164 L 8 -185 Z" fill={appearance.skinShadow} />
          <line x1="-17" y1="-93" x2="17" y2="-93" stroke={palette.accent} strokeWidth="3" strokeDasharray="4,2" />
        </g>
      );
  }
};

/**
 * Articulated 2-joint walking legs (Hip -> Knee -> Foot) driven by walkPhase
 */
const ArticulatedWalkingLegs: React.FC<{
  walkPhase: number;
  pantsPrimary: string;
  pantsSecondary: string;
  shoeColor: string;
  soleColor?: string;
  thighWidth?: number;
  shinWidth?: number;
  outline?: string;
}> = ({
  walkPhase,
  pantsPrimary,
  pantsSecondary,
  shoeColor,
  soleColor,
  thighWidth = 10,
  shinWidth = 8.5,
  outline = "none",
}) => {
  const renderLeg = (phaseSign: 1 | -1, color: string, hipOffsetX: number) => {
    const hipDeg = Math.sin(walkPhase) * 15 * phaseSign;
    const kneeDeg = Math.max(0, Math.cos(walkPhase) * phaseSign) * 14;
    const halfThigh = thighWidth / 2;
    const halfShin = shinWidth / 2;
    return (
      <g transform={`translate(${hipOffsetX}, -90) rotate(${hipDeg.toFixed(2)})`}>
        <path
          d={`M ${-halfThigh} 0 L ${-halfShin} 44 L ${halfShin} 44 L ${halfThigh} 0 Z`}
          fill={color}
          stroke={outline}
          strokeWidth={outline === "none" ? 0 : 0.8}
        />
        <g transform={`translate(0, 44) rotate(${kneeDeg.toFixed(2)})`}>
          <path
            d={`M ${-halfShin} 0 L ${-halfShin * 0.82} 43 L ${halfShin * 0.82} 43 L ${halfShin} 0 Z`}
            fill={color}
            stroke={outline}
            strokeWidth={outline === "none" ? 0 : 0.8}
          />
          <ellipse cx="4" cy="44" rx="8" ry="3.5" fill={shoeColor} />
          {soleColor && (
            <line x1="-3" y1="47" x2="11" y2="47" stroke={soleColor} strokeWidth="1.8" strokeLinecap="round" />
          )}
        </g>
      </g>
    );
  };

  return (
    <g className="anim-articulated-walk-legs">
      {renderLeg(-1, pantsSecondary, -4)}
      {renderLeg(1, pantsPrimary, 4)}
    </g>
  );
};

/**
 * =========================================================
 * LOWER BODY & SKIRT / TROUSERS OUTFIT COLLECTION
 * Socket: Hip [0, -90] -> Ground [0, 0]
 * =========================================================
 */
const LowerBodyOutfit: React.FC<{
  costume: CostumeId;
  base: CharacterBaseId;
  pose: CharacterPoseId;
  palette: CostumePalette;
  appearance: BaseAppearance;
  walkPhase?: number;
}> = ({ costume, base, pose, palette, appearance, walkPhase = 0 }) => {
  const isWalking = pose === "pose_walking";
  const isShivering = pose === "pose_shivering";
  const isSitting = pose === "pose_sitting";
  const isSittingBed = pose === "pose_sitting_bed";
  const isSittingTwisted =
    pose === "pose_sitting_twisted_legs" ||
    (pose as string) === "pose_twisted_legs_floating";
  const isClimbingStairs = pose === "pose_climbing_stairs";
  const isBalancingBridge = pose === "pose_balancing_bridge";
  const isKneeling = pose === "pose_kneeling";
  const isSquatting = pose === "pose_squatting";

  // Seated Cross-Legged on Bed / Mat Horror / Traditional Pose override
  if (isSittingBed) {
    return (
      <g className="bed-cross-legged">
        {/* Surface Contact Shadow under crossed legs on bed/floor */}
        <ellipse cx="0" cy="-62" rx="48" ry="7" fill="#000000" opacity="0.4" />

        {/* Left Folded Leg (thigh angled left-down to knee, shin crossed across front to right) */}
        <g opacity="0.9">
          {/* Left Thigh from Hip (-12, -90) to Left Knee (-42, -72) */}
          <path
            d="M -12 -90 L -42 -72 L -38 -62 L -6 -82 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Left Knee round cap */}
          <ellipse cx="-40" cy="-67" rx="6" ry="5" fill={palette.pantsSecondary} />
          {/* Left Shin folded inward across lap: from (-40, -67) to (+22, -64) */}
          <path
            d="M -40 -70 L 22 -62 L 20 -54 L -38 -60 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Left Foot tucked under right knee */}
          <polygon points="22,-62 30,-64 28,-57 20,-54" fill="#11131A" />
        </g>

        {/* Right Folded Leg (thigh angled right-down to knee, shin crossed over front to left) */}
        <g>
          {/* Right Thigh from Hip (12, -90) to Right Knee (42, -72) */}
          <path
            d="M 6 -90 L 42 -72 L 38 -60 L 0 -82 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Right Knee round cap */}
          <ellipse cx="40" cy="-66" rx="6" ry="5.5" fill={palette.pantsPrimary} />
          {/* Right Shin folded inward over lap: from (40, -66) to (-24, -60) */}
          <path
            d="M 40 -69 L -24 -59 L -22 -51 L 38 -58 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Right Foot tucked under left knee */}
          <polygon points="-24,-59 -32,-61 -30,-54 -22,-51" fill="#181512" />
        </g>

        {/* Costume Lap Fabric Over Drapes */}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -18 -90 C -4 -88, 16 -88, 20 -90 C 38 -78, 36 -62, 28 -56 L -28 -56 C -36 -62, -38 -78, -18 -90 Z"
            fill={palette.primary}
            opacity="0.92"
            stroke={appearance.outline}
            strokeWidth="1"
          />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path
            d="M -16 -90 C -6 -86, 6 -86, 16 -90 L 22 -72 C 10 -68, -10 -68, -22 -72 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
        )}
      </g>
    );
  }

  // Deformed Twisted Legs Floating Horror Pose override
  if (isSittingTwisted) {
    return (
      <g className="twisted-floating-legs">
        {/* Floor shadow under floating feet */}
        <ellipse cx="-45" cy="-2" rx="20" ry="4" fill="#000000" opacity="0.35" />

        {/* Back Leg (Reversed 180 deg, extending backward -X) */}
        <g opacity="0.85">
          {/* Back Thigh extending backward */}
          <path
            d="M 6 -90 L -28 -76 L -32 -62 L 4 -74 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Back Knee & Shin angled backward & down */}
          <path
            d="M -28 -76 L -48 -34 L -38 -32 L -20 -72 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Back Ankle & Foot reversed, hovering in mid-air (y = -26, well above floor y = 0) */}
          <path
            d="M -48 -34 C -56 -36, -66 -40, -70 -38 C -72 -35, -66 -28, -54 -28 L -38 -28 Z"
            fill="#11131A"
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Deformed ankle joint knob */}
          <ellipse cx="-34" cy="-66" rx="4" ry="3.5" fill={appearance.skinShadow} opacity="0.4" />
        </g>

        {/* Front Leg (Reversed 180 deg, extending backward -X) */}
        <g>
          {/* Front Thigh extending backward */}
          <path
            d="M -12 -90 L -38 -72 L -38 -56 L -10 -72 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Front Knee & Shin protruding backward & downward */}
          <path
            d="M -38 -72 L -56 -28 L -44 -26 L -26 -68 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Sharp protruding deformed knee bone socket */}
          <path
            d="M -38 -72 L -46 -64 L -36 -58 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Reversed Foot pointing backward (-X), levitating at y = -22 (clear gap above floor y=0) */}
          <path
            d="M -56 -28 C -66 -30, -78 -34, -82 -32 C -84 -29, -78 -22, -64 -22 L -44 -22 Z"
            fill="#181512"
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Bony heel protruding forward / twisted ankle */}
          <circle cx="-44" cy="-25" r="3.5" fill={appearance.skinShadow} opacity="0.5" />
          {/* Sinister mist / miasma wisps dangling from deformed floating feet */}
          <path
            d="M -72 -22 Q -68 -10 -65 -4"
            stroke="#0A0D14"
            strokeWidth="1.5"
            strokeDasharray="2,2"
            fill="none"
            opacity="0.45"
          />
          <path
            d="M -52 -22 Q -50 -12 -48 -4"
            stroke="#0A0D14"
            strokeWidth="1.2"
            strokeDasharray="2,2"
            fill="none"
            opacity="0.45"
          />
        </g>

        {/* Costume specific bunched hem on seat */}
        {costume === "outfit_modern_casual" && (
          <g>
            {/* Sneaker sole trim on reversed floating shoes */}
            <line x1="-80" y1="-31" x2="-46" y2="-23" stroke={palette.accent} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="-68" y1="-37" x2="-40" y2="-29" stroke={palette.accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
          </g>
        )}
        {costume === "outfit_doctor_coat" && (
          <path d="M -16 -90 L -30 -65 L -4 -65 L -2 -90 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="0.9" />
        )}
        {costume === "outfit_flowing_ao_dai" && (
          <path d="M -16 -90 C -22 -75, -28 -60, -26 -40 L -12 -40 C -10 -60, -8 -75, -6 -90 Z" fill={palette.primary} opacity="0.9" />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path d="M -18 -90 C -22 -78, -22 -68, -14 -64 L 6 -64 C 12 -68, 14 -78, 12 -90 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="0.9" />
        )}
      </g>
    );
  }

  // Climbing Stairs High Step Pose override (Leading leg raised high stepping up, trailing leg back)
  if (isClimbingStairs) {
    return (
      <g className="climbing-stairs-legs">
        {/* Contact Shadows: ground under trailing foot and step tread under raised foot */}
        <ellipse cx="-26" cy="1" rx="16" ry="3.5" fill="#000000" opacity="0.45" />
        <ellipse cx="32" cy="-33" rx="14" ry="3" fill="#000000" opacity="0.4" />

        {/* Trailing Back Leg (extending down-left to lower step/ground) */}
        <g opacity="0.9">
          {/* Thigh from Hip (-10, -90) to Trailing Knee (-22, -48) */}
          <path
            d="M -10 -90 L -24 -48 L -18 -46 L -4 -90 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          <ellipse cx="-21" cy="-47" rx="4.5" ry="4" fill={palette.pantsSecondary} />
          {/* Shin to Ankle (-24, -4) */}
          <path
            d="M -24 -48 L -28 -4 L -20 -4 L -18 -46 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Back foot on lower level */}
          <ellipse cx="-25" cy="-2" rx="7" ry="3" fill="#11131A" />
        </g>

        {/* Leading Front Leg (Raised high, knee bent, stepping on higher tread Y = -34) */}
        <g>
          {/* Front Thigh from Hip (4, -90) forward & upward to Raised Knee (26, -56) */}
          <path
            d="M 4 -90 L 26 -58 L 28 -48 L 6 -82 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Knee round cap */}
          <ellipse cx="27" cy="-53" rx="5.5" ry="5" fill={palette.pantsPrimary} />
          {/* Front Shin stepping vertically down onto step tread Y = -34 */}
          <path
            d="M 23 -52 L 28 -34 L 36 -34 L 31 -50 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Front Foot planted firmly on upper step */}
          <ellipse cx="33" cy="-34" rx="8" ry="3.5" fill="#181512" />
        </g>

        {/* Dynamic Costume Drapes for Climbing Stride */}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -16 -90 C -18 -60, -26 -25, -28 0 L -12 0 C -8 -30, 8 -55, 24 -52 L 18 -64 C 4 -68, -10 -75, -16 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
            opacity="0.92"
          />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path
            d="M -18 -90 C -14 -78, 6 -74, 22 -62 L 16 -50 C 4 -58, -12 -65, -18 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
        )}
        {costume === "outfit_modern_casual" && (
          <line x1="26" y1="-32" x2="40" y2="-32" stroke={palette.accent} strokeWidth="1.8" strokeLinecap="round" />
        )}
      </g>
    );
  }

  // Balancing Bridge Pose override (Narrow tightrope stance on shaky log, knees flexed)
  if (isBalancingBridge) {
    return (
      <g className="balancing-bridge-legs anim-tremble-subtle">
        {/* Tight contact shadow under feet along narrow bridge log */}
        <ellipse cx="2" cy="1" rx="24" ry="4" fill="#000000" opacity="0.55" />

        {/* Back Leg (Tense, slightly bent to lower center of mass) */}
        <g opacity="0.9">
          <path
            d="M -6 -90 L -16 -48 L -10 -46 L 0 -90 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          <ellipse cx="-13" cy="-47" rx="4.5" ry="4" fill={palette.pantsSecondary} />
          <path
            d="M -16 -48 L -14 -4 L -8 -4 L -10 -46 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          <ellipse cx="-11" cy="-2" rx="6.5" ry="3" fill="#11131A" />
        </g>

        {/* Front Leg (In-line tightrope stance, slightly forward) */}
        <g>
          <path
            d="M 2 -90 L 16 -48 L 10 -46 L -4 -90 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <ellipse cx="13" cy="-47" rx="4.5" ry="4" fill={palette.pantsPrimary} />
          <path
            d="M 16 -48 L 16 -4 L 10 -4 L 10 -46 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <ellipse cx="14" cy="-2" rx="6.5" ry="3" fill="#181512" />
        </g>

        {/* Costume draping slightly fluttering in bridge crosswind */}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -14 -90 C -18 -45, -20 -15, -22 0 L 22 0 C 20 -15, 18 -45, 14 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
            opacity="0.92"
          />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path
            d="M -16 -90 C -18 -75, -16 -64, -12 -62 L 12 -62 C 16 -64, 18 -75, 16 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
        )}
      </g>
    );
  }

  // Kneeling Pose override (Knees planted on ground, shins/feet folded back flat)
  if (isKneeling) {
    return (
      <g className="kneeling-legs">
        {/* Contact Shadow under knees & folded shins */}
        <ellipse cx="2" cy="1" rx="44" ry="6" fill="#000000" opacity="0.5" />

        {/* Back Leg (Left Leg folded underneath) */}
        <g opacity="0.9">
          {/* Thigh from Hip (-10, -90) forward-down to Knee (16, -4) */}
          <path
            d="M -10 -90 L 16 -6 L 16 0 L -4 -84 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Knee round cap on ground */}
          <ellipse cx="16" cy="-3" rx="5" ry="3.5" fill={palette.pantsSecondary} />
          {/* Shin flat on floor extending backward to foot (-22, -2) */}
          <path
            d="M 16 -5 L -20 -5 L -20 0 L 16 0 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Foot heel / sole facing up/back */}
          <ellipse cx="-22" cy="-2.5" rx="5.5" ry="2.8" fill="#11131A" />
        </g>

        {/* Front Leg (Right Leg folded underneath) */}
        <g>
          {/* Thigh from Hip (4, -90) forward-down to Knee (26, -4) */}
          <path
            d="M 4 -90 L 26 -6 L 26 0 L 8 -84 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Knee round cap on ground */}
          <ellipse cx="26" cy="-3" rx="5.5" ry="3.8" fill={palette.pantsPrimary} />
          {/* Shin flat on floor extending backward to foot (-14, -2) */}
          <path
            d="M 26 -6 L -12 -6 L -12 0 L 26 0 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Foot heel / sole facing up/back */}
          <ellipse cx="-14" cy="-2.5" rx="5.5" ry="2.8" fill="#181512" />
        </g>

        {/* Costume Lap & Draping over Kneeling Thighs */}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -14 -90 C -6 -86, 12 -82, 30 -65 C 34 -40, 32 -10, 26 0 L 12 0 C 18 -25, 16 -50, 8 -65 C 0 -70, -8 -75, -14 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1"
            opacity="0.92"
          />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path
            d="M -16 -90 C -6 -86, 10 -84, 22 -72 L 18 -58 C 8 -64, -6 -68, -16 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
        )}
        {costume === "outfit_shrouded_cloak" && (
          <path
            d="M -25 -90 C -12 -80, 16 -75, 34 -55 C 38 -30, 36 0, 30 0 L -22 0 C -28 -25, -28 -60, -25 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
        )}
      </g>
    );
  }

  // Squatting / Deep Crouch Horror Pose override (Knees raised high to chest, feet planted on floor)
  if (isSquatting) {
    return (
      <g className="squatting-legs">
        {/* Contact Shadow under planted feet */}
        <ellipse cx="2" cy="1" rx="36" ry="5" fill="#000000" opacity="0.6" />

        {/* Back Leg (Bent double: hip -> knee high -> foot ground) */}
        <g opacity="0.9">
          {/* Thigh sloping forward-up from Hip (-8, -82) to High Knee (-16, -96) */}
          <path
            d="M -8 -82 L -18 -98 L -12 -96 L -2 -78 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          <ellipse cx="-15" cy="-96" rx="5" ry="4.5" fill={palette.pantsSecondary} />
          {/* Shin dropping down from High Knee (-16, -96) to Back Foot (-14, 0) */}
          <path
            d="M -18 -96 L -16 0 L -10 0 L -12 -96 Z"
            fill={palette.pantsSecondary}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />
          {/* Back foot planted on ground */}
          <ellipse cx="-13" cy="-2" rx="7.5" ry="3.5" fill="#11131A" />
        </g>

        {/* Front Leg (Bent double: hip -> knee high near chest -> foot ground) */}
        <g>
          {/* Thigh sloping forward-up from Hip (6, -82) to High Front Knee (22, -96) */}
          <path
            d="M 2 -82 L 20 -98 L 26 -96 L 8 -76 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <ellipse cx="23" cy="-96" rx="5.5" ry="5" fill={palette.pantsPrimary} />
          {/* Shin dropping down from High Knee (22, -96) to Front Foot (18, 0) */}
          <path
            d="M 20 -96 L 14 0 L 22 0 L 26 -96 Z"
            fill={palette.pantsPrimary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Front foot planted firmly on ground */}
          <ellipse cx="18" cy="-2" rx="8" ry="3.8" fill="#181512" />
        </g>

        {/* Costume Drapes around Deep Crouch */}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -14 -82 C -18 -60, -22 -30, -20 0 L 22 0 C 24 -30, 20 -60, 16 -82 C 10 -76, -8 -76, -14 -82 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1"
            opacity="0.9"
          />
        )}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path
            d="M -16 -82 C -20 -70, -18 -60, -12 -58 L 16 -58 C 22 -60, 20 -70, 16 -82 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
        )}
        {costume === "outfit_modern_casual" && (
          <line x1="10" y1="-2" x2="26" y2="-2" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" />
        )}
      </g>
    );
  }

  // 1. Áo Dài / Tứ Thân (Flowing Long Panels over Dark Silk Trousers)
  if (costume === "outfit_flowing_ao_dai") {
    if (isSitting) {
      return (
        <g className="ao-dai-seated">
          {/* Inner dark silk trousers bent at knees */}
          <path d="M -8 -90 L 32 -78 L 30 -66 L -8 -78 Z" fill={palette.pantsSecondary} />
          <path d="M 22 -76 L 32 -78 L 32 0 L 22 0 Z" fill={palette.pantsSecondary} />
          <ellipse cx="36" cy="-2" rx="8" ry="3.5" fill="#11131A" />
          {/* Flowing front flap draped gracefully over lap and shins */}
          <path
            d="M -14 -90 C -4 -86, 18 -82, 38 -74 C 42 -50, 40 -20, 36 0 L 18 0 C 24 -25, 24 -55, 14 -70 C 0 -72, -10 -75, -14 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <polygon points="18,0 22,-6 26,0 30,-7 34,0 36,0 34,-5" fill={palette.secondary} />
        </g>
      );
    }
    return (
      <g className={isWalking ? "anim-skirt-walk" : isShivering ? "anim-skirt-shiver" : ""}>
        <line x1="-8" y1="-90" x2="-12" y2="0" stroke={palette.pantsPrimary} strokeWidth="8" />
        <line x1="8" y1="-90" x2="12" y2="0" stroke={palette.pantsSecondary} strokeWidth="8" />
        <path
          d="M -14 -90 C -18 -40, -25 -15, -28 0 L 28 0 C 25 -15, 18 -40, 14 -90 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <polygon points="-28,0 -23,-8 -18,0 -12,-7 -6,0 0,-9 6,0 12,-6 18,0 24,-7 28,0" fill={palette.secondary} />
      </g>
    );
  }

  // 2. Hooded Reaper Cloak (Floor-length trailing cloak)
  if (costume === "outfit_shrouded_cloak") {
    if (isSitting) {
      return (
        <g className="cloak-seated">
          <path
            d="M -28 -90 C -10 -82, 22 -78, 42 -68 C 46 -35, 42 -10, 38 0 L -25 0 C -34 -20, -32 -60, -28 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1.2"
          />
          <polygon points="-25,0 -16,-10 -6,0 6,-12 16,0 28,-10 38,0" fill={palette.secondary} />
        </g>
      );
    }
    return (
      <g className="cloak-trailing-skirt">
        <path
          d="M -35 -90 C -48 -45, -55 -15, -58 0 L 58 0 C 55 -15, 48 -45, 35 -90 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />
        <polygon points="-58,0 -50,-12 -42,0 -34,-14 -24,0 -12,-10 0,0 12,-12 24,0 36,-14 48,0 58,0" fill={palette.secondary} />
      </g>
    );
  }

  // 3. Mandarin Court Robe (Boxy Indigo Skirt + Court Boots)
  if (costume === "outfit_mandarin_court") {
    if (isSitting) {
      return (
        <g className="mandarin-court-seated">
          <path d="M -30 -90 L 38 -72 L 36 -6 L -30 -6 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="1.2" />
          <line x1="-30" y1="-10" x2="36" y2="-10" stroke={palette.accent} strokeWidth="2.5" />
          <polygon points="12,0 12,-12 28,-12 28,0" fill="#11131A" />
        </g>
      );
    }
    return (
      <g className="mandarin-court-skirt">
        <path d="M -35 -90 L -38 -6 L 38 -6 L 35 -90 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="1.2" />
        <line x1="-37" y1="-10" x2="37" y2="-10" stroke={palette.accent} strokeWidth="2.5" />
        <polygon points="-25,0 -25,-12 -8,-12 -6,0" fill="#11131A" />
        <polygon points="6,0 8,-12 25,-12 25,0" fill="#11131A" />
      </g>
    );
  }

  // 4. Ancient Armor War Skirt
  if (costume === "outfit_ancient_armor") {
    if (isSitting) {
      return (
        <g className="ancient-armor-seated">
          <polygon points="-16,-90 36,-74 34,-25 -16,-25" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
          <path d="M 22 -25 L 20 0 L 34 0 L 36 -25 Z" fill={palette.secondary} />
        </g>
      );
    }
    return (
      <g className="ancient-armor-skirt">
        <polygon points="-20,-90 -24,-25 -6,-25 -4,-90" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
        <polygon points="4,-90 6,-25 24,-25 20,-90" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
        <line x1="-15" y1="-85" x2="-15" y2="-30" stroke={palette.accent} strokeWidth="1.8" />
        <line x1="15" y1="-85" x2="15" y2="-30" stroke={palette.accent} strokeWidth="1.8" />
        <path d="M -14 -25 L -16 0 L -6 0 L -4 -25 Z" fill={palette.secondary} />
        <path d="M 14 -25 L 16 0 L 6 0 L 4 -25 Z" fill={palette.secondary} />
      </g>
    );
  }

  // 5. Shredded Burial Shrouds
  if (costume === "outfit_shredded_burial") {
    if (isSitting) {
      return (
        <g className="burial-shroud-seated">
          <path d="M -10 -90 L 34 -76 L 34 0 L 22 0 L 22 -72 L -10 -78 Z" fill={palette.pantsPrimary} />
          <ellipse cx="36" cy="-2" rx="7" ry="3" fill={appearance.skinShadow} />
          <path d="M -10 -90 Q 20 -70 34 -20" stroke={palette.trim} strokeWidth="2.5" fill="none" opacity="0.75" />
        </g>
      );
    }
    return (
      <g className="burial-shroud-legs">
        <line x1="-10" y1="-90" x2="-14" y2="-4" stroke={palette.pantsPrimary} strokeWidth="8" />
        <line x1="10" y1="-90" x2="14" y2="-4" stroke={palette.pantsSecondary} strokeWidth="8" />
        <ellipse cx="-14" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
        <ellipse cx="14" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
        <path d="M -12 -90 Q -25 -45 -18 0" stroke={palette.trim} strokeWidth="2.5" fill="none" opacity="0.75" />
        <path d="M 12 -90 Q 25 -45 18 0" stroke={palette.trim} strokeWidth="2.5" fill="none" opacity="0.75" />
      </g>
    );
  }

  // 6. Child Pajamas (Short Trousers + Bare Calves)
  if (costume === "outfit_child_pajamas" || base === "creepy_child") {
    if (isSitting) {
      return (
        <g className="child-pajamas-seated">
          {/* Bare calves & feet */}
          <path d="M 18 -45 L 20 0 L 26 0 L 25 -45 Z" fill={appearance.skin} />
          <path d="M 26 -45 L 28 0 L 34 0 L 33 -45 Z" fill={appearance.skinShadow} />
          <ellipse cx="26" cy="-2" rx="5" ry="2.5" fill={appearance.skinShadow} />
          <ellipse cx="34" cy="-2" rx="5" ry="2.5" fill={appearance.skinShadow} />
          {/* Shorts over lap */}
          <path d="M -10 -85 L 30 -72 L 28 -42 L -10 -65 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
        </g>
      );
    }
    return (
      <g>
        {/* Bare lower legs */}
        <path d="M -9 -40 L -10 0 L -4 0 L -5 -40 Z" fill={appearance.skin} />
        <path d="M 9 -40 L 10 0 L 4 0 L 5 -40 Z" fill={appearance.skinShadow} />
        {/* Knee-length shorts */}
        <path d="M -11 -85 L -13 -38 L -3 -38 L -3 -85 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
        <path d="M 11 -85 L 13 -38 L 3 -38 L 3 -85 Z" fill={palette.pantsSecondary} stroke={appearance.outline} strokeWidth="0.9" />
      </g>
    );
  }

  // 7. Doctor Coat Tails over Hospital Scrubs
  if (costume === "outfit_doctor_coat") {
    if (isSitting) {
      return (
        <g className="doctor-coat-seated">
          {/* Scrubs trousers */}
          <path d="M -10 -90 L 36 -74 L 36 0 L 24 0 L 24 -70 L -10 -78 Z" fill={palette.pantsPrimary} />
          <ellipse cx="40" cy="-2" rx="8" ry="3.5" fill="#0F172A" />
          {/* White coat over thighs */}
          <path d="M -16 -90 L 38 -74 L 36 -40 L -16 -60 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
          <circle cx="28" cy="-55" r="2" fill={palette.accent} />
        </g>
      );
    }
    return (
      <g className={isWalking ? "anim-male-walk" : isShivering ? "anim-leg-tremble" : ""}>
        {isWalking ? (
          <ArticulatedWalkingLegs
            walkPhase={walkPhase}
            pantsPrimary={palette.pantsPrimary}
            pantsSecondary={palette.pantsSecondary}
            shoeColor="#0F172A"
            thighWidth={9}
            shinWidth={8}
          />
        ) : (
          <>
            {/* Dark Hospital Scrub Trousers */}
            <line x1="-8" y1="-90" x2="-12" y2="-4" stroke={palette.pantsPrimary} strokeWidth="8" />
            <line x1="8" y1="-90" x2="12" y2="-4" stroke={palette.pantsSecondary} strokeWidth="8" />
            {/* Doctor Clogs / Shoes */}
            <ellipse cx="-13" cy="-2" rx="7" ry="3.5" fill="#0F172A" />
            <ellipse cx="13" cy="-2" rx="7" ry="3.5" fill="#0F172A" />
          </>
        )}
        {/* White Lab Coat Tails (slit in center) */}
        <polygon points="-18,-90 -22,-38 -6,-38 -4,-90" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
        <polygon points="4,-90 6,-38 22,-38 18,-90" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
        {/* Blood splatter drip on coat tail */}
        <circle cx="-14" cy="-45" r="2" fill={palette.accent} />
      </g>
    );
  }

  // 8. Patient Gown (Hem at Knee + Bare Ankles)
  if (costume === "outfit_patient_gown") {
    if (isSitting) {
      return (
        <g className="patient-gown-seated">
          {/* Bare Shins / Ankles dropping to floor */}
          <path d="M 18 -45 L 20 0 L 26 0 L 25 -45 Z" fill={appearance.skin} />
          <path d="M 28 -45 L 30 0 L 36 0 L 35 -45 Z" fill={appearance.skinShadow} />
          <ellipse cx="26" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
          <ellipse cx="36" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
          {/* Gown draping over lap */}
          <path d="M -18 -90 C -4 -85, 20 -82, 38 -72 C 40 -60, 36 -44, 30 -42 L 8 -42 C 4 -60, -2 -72, -16 -90 Z" fill={palette.primary} stroke={appearance.outline} strokeWidth="1" />
          <line x1="8" y1="-42" x2="30" y2="-42" stroke={palette.secondary} strokeWidth="1.5" />
        </g>
      );
    }
    return (
      <g className={isWalking ? "anim-skirt-walk" : isShivering ? "anim-leg-tremble" : ""}>
        {/* Bare Shins / Ankles */}
        <path d="M -9 -45 L -11 -3 L -5 -3 L -4 -45 Z" fill={appearance.skin} />
        <path d="M 9 -45 L 11 -3 L 5 -3 L 4 -45 Z" fill={appearance.skinShadow} />
        {/* Bare Feet or Hospital Slippers */}
        <ellipse cx="-10" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
        <ellipse cx="10" cy="-2" rx="6" ry="3" fill={appearance.skinShadow} />
        {/* Patient Gown Skirt */}
        <path
          d="M -20 -90 C -24 -65, -22 -45, -20 -42 L 20 -42 C 22 -45, 24 -65, 20 -90 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <line x1="-19" y1="-42" x2="19" y2="-42" stroke={palette.secondary} strokeWidth="1.5" />
      </g>
    );
  }

  // 9. Modern Casual (Slim Jeans + Modern Sneakers)
  if (costume === "outfit_modern_casual") {
    if (isSitting) {
      return (
        <g className="modern-casual-seated">
          {/* Back leg */}
          <path d="M -6 -90 L 30 -80 L 30 -66 L -6 -76 Z" fill={palette.pantsSecondary} />
          <path d="M 20 -76 L 30 -78 L 30 0 L 20 0 Z" fill={palette.pantsSecondary} />
          <ellipse cx="36" cy="-4" rx="8" ry="3.5" fill={palette.secondary} />
          <line x1="28" y1="-2" x2="44" y2="-2" stroke={palette.accent} strokeWidth="1.8" strokeLinecap="round" />
          {/* Front leg */}
          <path d="M -12 -88 L 38 -74 L 38 -58 L -12 -72 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
          <path d="M 26 -70 L 38 -72 L 38 0 L 26 0 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
          <ellipse cx="44" cy="-5" rx="9" ry="4" fill={palette.primary} />
          <line x1="35" y1="-2" x2="53" y2="-2" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    }
    if (isWalking) {
      return (
        <ArticulatedWalkingLegs
          walkPhase={walkPhase}
          pantsPrimary={palette.pantsPrimary}
          pantsSecondary={palette.pantsSecondary}
          shoeColor={palette.primary}
          soleColor={palette.accent}
          thighWidth={9.5}
          shinWidth={8}
        />
      );
    }
    return (
      <g className={isShivering ? "anim-leg-tremble" : ""}>
        {/* Dark Cargo / Denim Pants */}
        <line x1="-8" y1="-90" x2="-11" y2="-6" stroke={palette.pantsPrimary} strokeWidth="7.5" />
        <line x1="8" y1="-90" x2="11" y2="-6" stroke={palette.pantsSecondary} strokeWidth="7.5" />
        {/* Modern Sneakers with White Rubber Soles */}
        <ellipse cx="-12" cy="-5" rx="8" ry="4" fill={palette.primary} />
        <line x1="-19" y1="-2" x2="-5" y2="-2" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="12" cy="-5" rx="8" ry="4" fill={palette.secondary} />
        <line x1="5" y1="-2" x2="19" y2="-2" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  // 10. Traditional White Áo Bà Ba & Funeral Mourning Costume (Hem over wide black trousers)
  if (
    costume === "outfit_traditional_ba_ba" ||
    costume === "outfit_funeral_white" ||
    costume === "outfit_street_vendor_ao_ba_ba" ||
    costume === "outfit_neighbor_floral_blouse"
  ) {
    if (isSitting) {
      return (
        <g className="ba-ba-seated">
          {/* Wide-leg black silk trousers (Quần lãnh Mỹ A đen) bent at knees */}
          <path d="M -8 -90 L 32 -78 L 32 -64 L -8 -76 Z" fill={palette.pantsSecondary} />
          <path d="M 20 -76 L 32 -78 L 33 0 L 20 0 Z" fill={palette.pantsSecondary} />
          <path d="M -12 -88 L 38 -74 L 38 -56 L -12 -72 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
          <path d="M 24 -70 L 38 -72 L 39 0 L 24 0 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
          <ellipse cx="42" cy="-2" rx="8" ry="3.2" fill={appearance.skinShadow} />
          {/* Hip-length white Áo Bà Ba rounded hem draping over lap */}
          <path
            d="M -18 -90 C -4 -86, 12 -82, 22 -74 C 24 -64, 16 -58, 6 -60 L -14 -66 C -18 -72, -18 -82, -18 -90 Z"
            fill={palette.primary}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          <line x1="-2" y1="-87" x2="10" y2="-61" stroke={palette.trim} strokeWidth="1.1" />
        </g>
      );
    }
    return (
      <g className={isWalking ? "anim-skirt-walk" : isShivering ? "anim-leg-tremble" : ""}>
        {isWalking ? (
          <ArticulatedWalkingLegs
            walkPhase={walkPhase}
            pantsPrimary={palette.pantsPrimary}
            pantsSecondary={palette.pantsSecondary}
            shoeColor={appearance.skinShadow}
            thighWidth={14}
            shinWidth={13}
            outline={appearance.outline}
          />
        ) : (
          <>
            {/* Wide-leg flowing black silk trousers (Quần lụa đen ống rộng) */}
            <path
              d="M -15 -90 L -20 -42 L -21 -3 L -5 -3 L -4 -44 L -2 -90 Z"
              fill={palette.pantsPrimary}
              stroke={appearance.outline}
              strokeWidth="0.9"
            />
            <path
              d="M 2 -90 L 4 -44 L 5 -3 L 21 -3 L 20 -42 L 15 -90 Z"
              fill={palette.pantsSecondary}
              stroke={appearance.outline}
              strokeWidth="0.9"
            />
            {/* Bare feet / simple traditional sandals peeking beneath wide black hems */}
            <ellipse cx="-13" cy="-2" rx="6.5" ry="2.8" fill={appearance.skinShadow} />
            <ellipse cx="13" cy="-2" rx="6.5" ry="2.8" fill={appearance.skinShadow} />
          </>
        )}

        {/* Hip-length white Áo Bà Ba rounded hem with center placket & side slits */}
        <path
          d="M -18 -90 L -21 -67 C -21 -61, -15 -58, -9 -58 L -1 -58 L -1 -90 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <path
          d="M 1 -90 L 1 -58 L 9 -58 C 15 -58, 21 -61, 21 -67 L 18 -90 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Side slit accent & subtle button */}
        <line x1="0" y1="-90" x2="0" y2="-59" stroke={palette.trim} strokeWidth="1.2" />
        <circle cx="0" cy="-78" r="1.6" fill={palette.accent} />
        <circle cx="0" cy="-66" r="1.5" fill={palette.accent} />
      </g>
    );
  }

  // Default Peasant / Monk Trousers
  if (isSitting) {
    return (
      <g className="peasant-seated">
        {/* Back Leg */}
        <path d="M -6 -90 L 30 -80 L 30 -66 L -6 -76 Z" fill={palette.pantsSecondary} />
        <path d="M 20 -76 L 30 -78 L 30 0 L 20 0 Z" fill={palette.pantsSecondary} />
        <ellipse cx="36" cy="-2" rx="8" ry="3.5" fill="#11131A" />
        {/* Front Leg */}
        <path d="M -12 -88 L 38 -74 L 38 -58 L -12 -72 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
        <path d="M 26 -70 L 38 -72 L 38 0 L 26 0 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
        <ellipse cx="44" cy="-2" rx="9" ry="4" fill="#181512" />
      </g>
    );
  }

  if (isWalking) {
    return (
      <ArticulatedWalkingLegs
        walkPhase={walkPhase}
        pantsPrimary={palette.pantsPrimary}
        pantsSecondary={palette.pantsSecondary}
        shoeColor="#181512"
        thighWidth={base === "brute_hulking" ? 15 : base === "skeletal_emaciated" ? 5.5 : 11}
        shinWidth={base === "brute_hulking" ? 12 : base === "skeletal_emaciated" ? 4.5 : 9}
      />
    );
  }

  if (isShivering) {
    return (
      <g className="anim-leg-tremble">
        <path d="M -15 -92 L -8 -50 L -14 -4 L -4 -4 L -2 -50 L -3 -92 Z" fill={palette.pantsPrimary} />
        <path d="M 15 -92 L 6 -50 L 12 -4 L 4 -4 L 1 -50 L 3 -92 Z" fill={palette.pantsSecondary} />
        <ellipse cx="-9" cy="-2" rx="7" ry="3" fill="#181512" />
        <ellipse cx="8" cy="-2" rx="7" ry="3" fill="#181512" />
      </g>
    );
  }

  if (base === "skeletal_emaciated") {
    return (
      <g className="rig-skeletal-legs">
        <line x1="-12" y1="-92" x2="-10" y2="0" stroke={palette.pantsPrimary} strokeWidth="5" />
        <line x1="12" y1="-92" x2="10" y2="0" stroke={palette.pantsSecondary} strokeWidth="5" />
        <circle cx="-11" cy="-45" r="4.5" fill={appearance.skinShadow} />
        <circle cx="11" cy="-45" r="4.5" fill={appearance.skinShadow} />
        <ellipse cx="-10" cy="-2" rx="6" ry="2.5" fill="#181512" />
        <ellipse cx="10" cy="-2" rx="6" ry="2.5" fill="#181512" />
      </g>
    );
  }

  if (base === "brute_hulking") {
    return (
      <g className="rig-brute-legs">
        <path d="M -22 -92 L -25 -45 L -20 -4 L -8 -4 L -10 -45 L -7 -92 Z" fill={palette.pantsPrimary} />
        <path d="M 22 -92 L 25 -45 L 20 -4 L 8 -4 L 10 -45 L 7 -92 Z" fill={palette.pantsSecondary} />
        <ellipse cx="-14" cy="-2" rx="9" ry="4" fill="#181512" />
        <ellipse cx="14" cy="-2" rx="9" ry="4" fill="#181512" />
      </g>
    );
  }

  return (
    <g>
      <path d="M -15 -92 L -18 -45 L -16 -4 L -6 -4 L -8 -45 L -4 -92 Z" fill={palette.pantsPrimary} />
      <path d="M 15 -92 L 18 -45 L 16 -4 L 6 -4 L 8 -45 L 4 -92 Z" fill={palette.pantsSecondary} />
      <ellipse cx="-11" cy="-2" rx="7" ry="3" fill="#181512" />
      <ellipse cx="11" cy="-2" rx="7" ry="3" fill="#181512" />
    </g>
  );
};

/**
 * =========================================================
 * GHOST WRAITH TAIL
 * =========================================================
 */
const GhostTail: React.FC<{ palette: CostumePalette }> = ({ palette }) => {
  return (
    <g className="anim-ghost-tail">
      <path d="M -18 -90 C -35 -40, -45 10, -30 45 C -15 25, -20 -10, -5 -60 Z" fill={palette.pantsSecondary} opacity="0.82" />
      <path d="M -8 -90 C -15 -30, -5 30, 0 65 C 5 35, 15 -20, 8 -90 Z" fill={palette.pantsPrimary} opacity="0.9" />
      <path d="M 18 -90 C 35 -40, 48 15, 32 50 C 20 25, 15 -10, 5 -60 Z" fill={palette.pantsSecondary} opacity="0.78" />
    </g>
  );
};

const AttachedProp: React.FC<{ socket: HandSocketPoint; itemId?: HeldItemId }> = ({
  socket,
  itemId,
}) => {
  if (!itemId || itemId === "none") return null;
  return (
    <g transform={`translate(${socket.x}, ${socket.y}) rotate(${socket.rot})`}>
      <HandheldItemRenderer itemId={itemId} />
    </g>
  );
};

/**
 * =========================================================
 * ARMS & SLEEVES RIG (Matches Costume Color + Skin Hands + Hand Sockets)
 * =========================================================
 */
const ArmsRig: React.FC<{
  costume: CostumeId;
  base: CharacterBaseId;
  pose: CharacterPoseId;
  palette: CostumePalette;
  appearance: BaseAppearance;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
  walkPhase?: number;
}> = ({ costume, base, pose, palette, appearance, heldItem = "none", heldHand = "right", handSockets, walkPhase = 0 }) => {
  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const sleeveShadowColor = costume === "outfit_child_pajamas" ? appearance.skinShadow : palette.sleeveShadow;
  const handColor = appearance.skin;
  const handShadowColor = appearance.skinShadow;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;
  const hasItem = Boolean(heldItem && heldItem !== "none");
  const isChild = base === "creepy_child";

  // 1. Jiangshi rigid outstretched arms
  if (base === "jiangshi_corpse") {
    return (
      <g className="anim-arms-rigid">
        <polygon points="-25,-185 75,-185 75,-172 -25,-172" fill={sleeveColor} stroke={appearance.outline} strokeWidth="1" />
        <rect x="75" y="-184" width="12" height="11" rx="3" fill={handColor} />
        <polygon points="87,-184 106,-183 87,-180" fill="#1E293B" />
        <polygon points="87,-180 109,-178 87,-176" fill="#1E293B" />
        <polygon points="87,-176 105,-173 87,-172" fill="#1E293B" />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 2. Reaching out arms
  if (pose === "pose_reaching") {
    return (
      <g className="anim-arms-reaching">
        <path d="M -25 -185 C 10 -180, 48 -195, 86 -190 L 84 -178 C 46 -182, 10 -170, -20 -185 Z" fill={sleeveColor} />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="7" ry="5.5" fill={handColor} />
        <polygon points="96,-190 116,-195 100,-185" fill="#7C5E56" />
        <polygon points="96,-185 119,-185 99,-180" fill="#7C5E56" />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 4. Hanging pose
  if (pose === "pose_hanging") {
    return (
      <g>
        <line x1="-25" y1="-185" x2="-22" y2="-92" stroke={sleeveColor} strokeWidth="7" strokeLinecap="round" />
        <line x1="25" y1="-185" x2="22" y2="-92" stroke={sleeveShadowColor} strokeWidth="7" strokeLinecap="round" />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handColor} />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handShadowColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 5. Holding / Raising Item Forward Pose (e.g. holding lantern or talisman in the fog)
  if (pose === "pose_holding") {
    const raiseLeft = heldHand === "left";
    return (
      <g>
        {/* Back resting arm */}
        <path
          d={
            raiseLeft
              ? "M 22 -185 C 25 -150, 23 -125, 20 -100 L 14 -100 C 17 -125, 18 -150, 15 -185 Z"
              : "M -22 -185 C -25 -150, -23 -125, -20 -100 L -14 -100 C -17 -125, -18 -150, -15 -185 Z"
          }
          fill={sleeveShadowColor}
        />
        <circle
          cx={raiseLeft ? handSockets.right.x : handSockets.left.x}
          cy={raiseLeft ? handSockets.right.y : handSockets.left.y}
          r="4.5"
          fill={handShadowColor}
        />
        {/* Active raised forearm holding object out in front */}
        <path
          d={
            raiseLeft
              ? `M -12 -184 L 22 -144 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L 20 -155 L -4 -184 Z`
              : `M 18 -184 L 38 -144 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 34 -155 L 10 -184 Z`
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle
          cx={raiseLeft ? handSockets.left.x : handSockets.right.x}
          cy={raiseLeft ? handSockets.left.y : handSockets.right.y}
          r="4.8"
          fill={handColor}
        />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 6. Shivering pose
  if (pose === "pose_shivering") {
    return (
      <g className="anim-arms-tremble">
        <path d="M -24 -185 C -20 -160, -5 -145, 12 -150 C 14 -155, 10 -165, -8 -160 C -18 -170, -20 -180, -24 -185 Z" fill={sleeveColor} />
        <path d="M 24 -185 C 20 -160, 5 -140, -14 -145 C -16 -150, -10 -160, 8 -155 C 18 -168, 20 -180, 24 -185 Z" fill={sleeveShadowColor} />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handColor} />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 7. Walking pose (arms swing counter-phase with legs driven by walkPhase)
  if (pose === "pose_walking") {
    const leftArmSwing = -Math.sin(walkPhase) * (hasItem && heldHand === "left" ? 4 : 9);
    const rightArmSwing = Math.sin(walkPhase) * (hasItem && heldHand === "right" ? 4 : 8);
    return (
      <g className="anim-arms-walk">
        <g transform={`rotate(${leftArmSwing.toFixed(2)}, -22, -184)`}>
          <path d="M -25 -185 C -35 -150, -45 -120, -50 -102 L -42 -100 C -37 -120, -28 -145, -20 -185 Z" fill={sleeveColor} />
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.8" fill={handColor} />
          {heldHand === "left" && <AttachedProp socket={activeSocket} itemId={heldItem} />}
        </g>
        <g transform={`rotate(${rightArmSwing.toFixed(2)}, 22, -184)`}>
          <path d="M 25 -185 C 32 -150, 40 -120, 45 -104 L 38 -102 C 33 -120, 26 -145, 20 -185 Z" fill={sleeveShadowColor} />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handShadowColor} />
          {heldHand !== "left" && <AttachedProp socket={activeSocket} itemId={heldItem} />}
        </g>
      </g>
    );
  }

  // Sitting pose arms
  if (pose === "pose_sitting") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-sitting">
        {/* Back arm */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L 18 -144 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L 14 -155 L -14 -184 Z`
              : "M -22 -185 C -15 -150, -5 -115, 12 -88 L 18 -88 C 2 -115, -8 -150, -15 -185 Z"
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 28 -144 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 24 -155 L 10 -184 Z`
              : "M 20 -185 C 24 -150, 26 -115, 26 -86 L 32 -86 C 34 -115, 32 -150, 26 -185 Z"
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Bed Seated Cross-Legged arms
  if (pose === "pose_sitting_bed") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-sitting-bed">
        {/* Back arm resting toward knee or raised */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L 14 -144 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L 10 -155 L -14 -184 Z`
              : "M -22 -185 C -26 -155, -28 -125, -34 -95 L -28 -95 C -22 -125, -20 -155, -16 -185 Z"
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm resting toward knee or raised */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 26 -144 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 22 -155 L 10 -184 Z`
              : "M 20 -185 C 26 -155, 28 -125, 34 -95 L 28 -95 C 22 -125, 20 -155, 14 -185 Z"
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Deformed Sitting Twisted Legs arms
  if (pose === "pose_sitting_twisted_legs" || (pose as string) === "pose_twisted_legs_floating") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-twisted-seated">
        {/* Back arm hanging rigid or clawing back */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L 14 -144 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L 10 -155 L -14 -184 Z`
              : "M -24 -185 C -28 -150, -22 -120, -14 -88 L -8 -88 C -16 -120, -20 -150, -17 -185 Z"
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm resting stiff or holding */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 26 -144 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 22 -155 L 10 -184 Z`
              : "M 22 -185 C 20 -150, 16 -120, 12 -88 L 18 -88 C 24 -120, 26 -150, 28 -185 Z"
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Climbing Stairs arms (ascending posture, one arm reaching/holding, rear arm for momentum)
  if (pose === "pose_climbing_stairs") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-climb">
        {/* Back arm swinging backward or raised */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L -18 -150 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L -22 -158 L -14 -184 Z`
              : "M -22 -185 C -28 -155, -34 -125, -38 -98 L -32 -96 C -28 -125, -22 -155, -16 -185 Z"
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />

        {/* Front arm reaching forward/upward to banister or holding item */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 28 -155 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 22 -162 L 10 -184 Z`
              : `M 18 -184 C 24 -155, 30 -140, ${handSockets.right.x} ${handSockets.right.y} L ${handSockets.right.x - 4} ${handSockets.right.y + 5} C 24 -135, 18 -155, 10 -184 Z`
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Balancing Bridge arms (arms outstretched wide for balance over chasm)
  if (pose === "pose_balancing_bridge") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-balancing">
        {/* Left outstretched balance arm */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L -38 -155 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L -32 -162 L -14 -184 Z`
              : `M -22 -184 C -42 -170, -55 -152, ${handSockets.left.x} ${handSockets.left.y} L ${handSockets.left.x + 3} ${handSockets.left.y + 6} C -48 -146, -38 -164, -16 -184 Z`
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />

        {/* Right outstretched balance arm */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 32 -155 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 24 -162 L 10 -184 Z`
              : `M 18 -184 C 40 -170, 55 -152, ${handSockets.right.x} ${handSockets.right.y} L ${handSockets.right.x - 3} ${handSockets.right.y + 6} C 48 -146, 36 -164, 12 -184 Z`
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Kneeling pose arms (hands clasped in prayer / pleading or holding item reverently)
  if (pose === "pose_kneeling") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-kneel">
        {/* Back arm */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L -12 -150 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L -16 -158 L -14 -184 Z`
              : `M -22 -184 C -16 -160, -8 -145, ${handSockets.left.x} ${handSockets.left.y} L ${handSockets.left.x + 4} ${handSockets.left.y + 4} C -2 -140, -10 -155, -14 -184 Z`
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />

        {/* Front arm */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 24 -152 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 18 -158 L 10 -184 Z`
              : `M 18 -184 C 18 -160, 16 -145, ${handSockets.right.x} ${handSockets.right.y} L ${handSockets.right.x - 4} ${handSockets.right.y + 4} C 10 -140, 12 -155, 10 -184 Z`
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // Squatting / crouching pose arms (draped over knees or holding prop between knees)
  if (pose === "pose_squatting") {
    const raiseLeft = hasItem && heldHand === "left";
    const raiseRight = hasItem && heldHand === "right";
    return (
      <g className="anim-arms-squat">
        {/* Back arm draped over knee or holding */}
        <path
          d={
            raiseLeft
              ? `M -22 -184 L -20 -145 L ${handSockets.left.x} ${handSockets.left.y + 4} L ${handSockets.left.x - 4} ${handSockets.left.y - 5} L -24 -150 L -14 -184 Z`
              : `M -22 -184 C -22 -155, -20 -130, ${handSockets.left.x} ${handSockets.left.y} L ${handSockets.left.x + 4} ${handSockets.left.y + 4} C -14 -130, -16 -155, -14 -184 Z`
          }
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />

        {/* Front arm draped over knee or holding */}
        <path
          d={
            raiseRight
              ? `M 18 -184 L 28 -148 L ${handSockets.right.x} ${handSockets.right.y + 4} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 22 -155 L 10 -184 Z`
              : `M 18 -184 C 22 -155, 24 -130, ${handSockets.right.x} ${handSockets.right.y} L ${handSockets.right.x - 4} ${handSockets.right.y + 4} C 16 -130, 14 -155, 10 -184 Z`
          }
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 8. Floating pose
  if (pose === "pose_floating") {
    return (
      <g className="anim-arms-float">
        <path d="M -25 -185 C -50 -175, -75 -180, -90 -193 C -86 -198, -68 -190, -45 -190 C -35 -190, -26 -188, -22 -185 Z" fill={sleeveColor} />
        <path d="M 25 -185 C 50 -175, 75 -180, 90 -193 C 86 -198, 68 -190, 45 -190 C 35 -190, 26 -188, 22 -185 Z" fill={sleeveShadowColor} />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handColor} />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handShadowColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 9. Default standing arms (automatically bends active holding arm slightly outward to clear body silhouette)
  const rightArmPath =
    hasItem && heldHand === "right"
      ? `M 20 -184 L 33 -148 L ${handSockets.right.x} ${handSockets.right.y + 3} L ${handSockets.right.x - 4} ${handSockets.right.y - 5} L 28 -155 L 14 -184 Z`
      : isChild
      ? "M -18 -172 C -21 -148, -19 -128, -17 -111 L -12 -111 C -15 -128, -15 -148, -13 -172 Z"
      : "M 25 -185 C 28 -150, 26 -125, 22 -99 L 16 -99 C 20 -125, 21 -150, 18 -185 Z";

  const leftArmPath =
    hasItem && heldHand === "left"
      ? `M -20 -184 L -31 -148 L ${handSockets.left.x} ${handSockets.left.y + 3} L ${handSockets.left.x + 4} ${handSockets.left.y - 5} L -26 -155 L -14 -184 Z`
      : isChild
      ? "M 18 -172 C 21 -148, 19 -128, 17 -111 L 12 -111 C 15 -128, 15 -148, 13 -172 Z"
      : "M -25 -185 C -28 -150, -26 -125, -22 -99 L -16 -99 C -20 -125, -21 -150, -18 -185 Z";

  return (
    <g>
      <path d={leftArmPath} fill={sleeveShadowColor} />
      <path d={rightArmPath} fill={sleeveColor} />
      <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
      <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handColor} />
      <AttachedProp socket={activeSocket} itemId={heldItem} />
    </g>
  );
};

/**
 * =========================================================
 * INTERCHANGEABLE FACE RIG
 * =========================================================
 */
function resolveEyeAnimation(action?: FacialActionId, defaultBlink = true): string {
  if (action === "blink_nervous") return "anim-face-blink-rapid";
  if (action === "blink_natural" || (defaultBlink && (!action || action === "none"))) {
    return "anim-face-blink";
  }
  return "";
}

function resolvePupilAnimation(action?: FacialActionId): string {
  if (action === "darting_eyes") return "anim-pupil-dart";
  return "";
}

function resolveJawAnimation(action?: FacialActionId, faceType?: CharacterFaceId): string {
  if (action === "creepy_laugh") return "anim-creepy-laugh-jaw";
  if (action === "terrified_scream") return "anim-scream-jaw";
  if (action === "talking_jaw") return "anim-talking-jaw";
  if (faceType === "face_creepy_smile") return "anim-creepy-laugh-jaw";
  if (faceType === "face_screaming_gasp") return "anim-scream-jaw";
  if (faceType === "face_scared") return "anim-jaw-chatter";
  return "";
}

function renderFacialOverlay(action?: FacialActionId): React.ReactNode {
  if (action === "crying_tears") {
    return (
      <g className="face-tear-streams" pointerEvents="none">
        <path d="M -7 -1 Q -8 10 -7 20" stroke="#93C5FD" strokeWidth="1.2" fill="none" opacity="0.85" className="anim-tear-stream" />
        <circle cx="-7" cy="21" r="1.2" fill="#E0F2FE" />
        <path d="M 7 -1 Q 8 10 7 20" stroke="#93C5FD" strokeWidth="1.2" fill="none" opacity="0.85" className="anim-tear-stream" />
        <circle cx="7" cy="21" r="1.2" fill="#E0F2FE" />
      </g>
    );
  }
  if (action === "bleeding_tears") {
    return (
      <g className="face-blood-streams" pointerEvents="none">
        <path d="M -7 -1 Q -8 11 -7 24" stroke="#DC2626" strokeWidth="1.6" fill="none" className="anim-blood-tear-stream" />
        <circle cx="-7" cy="25" r="1.6" fill="#991B1B" />
        <path d="M 7 -1 Q 8 11 7 24" stroke="#DC2626" strokeWidth="1.6" fill="none" className="anim-blood-tear-stream" />
        <circle cx="7" cy="25" r="1.6" fill="#991B1B" />
      </g>
    );
  }
  return null;
}

const FaceRig: React.FC<{
  face: CharacterFaceId;
  facialAction?: FacialActionId;
}> = ({ face, facialAction }) => {
  switch (face) {
    case "face_screaming_gasp":
      return (
        <g className="face-screaming-gasp anim-jitter-slight">
          {/* Terrified high distress angled eyebrows (/  \) */}
          <path d="M -2 -16 Q -6 -15 -12 -11" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M 2 -16 Q 6 -15 12 -11" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" fill="none" />

          {/* Forehead dread crease lines */}
          <line x1="-1" y1="-18" x2="-1" y2="-14" stroke="#0F172A" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
          <line x1="1" y1="-18" x2="1" y2="-14" stroke="#0F172A" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
          <path d="M -9 -20 Q 0 -18 9 -20" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.75" />

          {/* Huge round staring white eyeballs */}
          <g className={resolveEyeAnimation(facialAction, true)}>
            <ellipse cx="-7" cy="-5" rx="6.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <ellipse cx="7" cy="-5" rx="6.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            {/* Shrunken black pupils inside staring eyes */}
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-7" cy="-5" r="2.2" fill="#000000" />
              <circle cx="-6.2" cy="-6" r="0.8" fill="#FFFFFF" />
              <circle cx="7" cy="-5" r="2.2" fill="#000000" />
              <circle cx="7.8" cy="-6" r="0.8" fill="#FFFFFF" />
            </g>
          </g>

          {/* Under-eye dread hollows */}
          <path d="M -12 3 Q -7 6 -2 3" stroke="#1E293B" strokeWidth="1.2" fill="none" opacity="0.85" />
          <path d="M 2 3 Q 7 6 12 3" stroke="#1E293B" strokeWidth="1.2" fill="none" opacity="0.85" />

          {/* Iconic Munch 'The Scream' elongated vertical black abyss mouth */}
          <g className={resolveJawAnimation(facialAction, "face_screaming_gasp")}>
            <path
              d="M -7.5 12 Q 0 8 7.5 12 Q 7 21 5 28 Q 0 30 -5 28 Q -7 21 -7.5 12 Z"
              fill="#050101"
              stroke="#0F172A"
              strokeWidth="1.4"
            />
            {/* Exposed trembling upper teeth */}
            <path d="M -4.8 11 Q 0 8.5 4.8 11 Q 0 11.8 -4.8 11 Z" fill="#F8FAFC" opacity="0.85" />

            {/* Deep dark crimson throat abyss (không phải lưỡi cười) */}
            <ellipse cx="0" cy="24" rx="3.5" ry="2.2" fill="#200404" />
          </g>

          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_faceless":
      return (
        <g className="face-faceless">
          <ellipse cx="0" cy="0" rx="18" ry="24" fill="#E2E8F0" opacity="0.92" />
        </g>
      );

    case "face_hair_draped_faceless":
      return (
        <g className="face-hair-draped-faceless">
          <ellipse cx="0" cy="0" rx="18" ry="23" fill="#030406" />
          <path
            d="M -21 -8 C -23 -28, 0 -33, 21 -8 L 24 62 L 15 48 L 9 70 L 1 54 L -6 72 L -14 50 L -21 66 Z"
            fill="#020203"
            stroke="#0F172A"
            strokeWidth="0.8"
          />
          <path d="M -11 -16 Q -14 24 -12 58" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
          <path d="M 0 -20 Q 1 26 -1 64" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
          <path d="M 11 -15 Q 14 24 12 56" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.55" />
        </g>
      );

    case "face_office_woman_calm":
      return (
        <g className="face-office-woman-calm">
          {/* Neat tied-back hair bun */}
          <circle cx="-15" cy="-10" r="8" fill="#09090B" />
          <path d="M -16 -14 Q 0 -26 16 -12 L 15 -2 Q 0 -10 -15 -2 Z" fill="#09090B" />
          {/* Calm evasive eyes & polite slight smile */}
          <ellipse cx="-6" cy="-2" rx="3" ry="1.8" fill="#E2E8F0" />
          <ellipse cx="6" cy="-2" rx="3" ry="1.8" fill="#E2E8F0" />
          <circle cx="-5" cy="-2" r="1.2" fill="#09090B" />
          <circle cx="7" cy="-2" r="1.2" fill="#09090B" />
          <path d="M -4 11 Q 0 13 5 10" stroke="#0F172A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );

    case "face_kind_mechanic_man":
      return (
        <g className="face-kind-mechanic-man">
          {/* Short graying hair */}
          <path d="M -16 -12 Q 0 -24 16 -12 L 15 -5 Q 0 -12 -15 -5 Z" fill="#1E293B" />
          {/* Gentle worried crow's-feet eyes */}
          <path d="M -10 -8 Q -6 -10 -2 -7" stroke="#0F172A" strokeWidth="1.3" fill="none" />
          <path d="M 2 -7 Q 6 -10 10 -8" stroke="#0F172A" strokeWidth="1.3" fill="none" />
          <ellipse cx="-6" cy="-2" rx="3" ry="2" fill="#CBD5E1" />
          <ellipse cx="6" cy="-2" rx="3" ry="2" fill="#CBD5E1" />
          <circle cx="-6" cy="-2" r="1.2" fill="#09090B" />
          <circle cx="6" cy="-2" r="1.2" fill="#09090B" />
          <path d="M -5 12 Q 0 10 5 12" stroke="#0F172A" strokeWidth="1.4" fill="none" />
        </g>
      );

    case "face_haggard_elder_mother":
      return (
        <g className="face-haggard-elder-mother">
          {/* Low silver hair bun */}
          <circle cx="-16" cy="4" r="7" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <path d="M -16 -12 Q 0 -24 16 -12" stroke="#CBD5E1" strokeWidth="4" fill="none" />
          {/* Deep sunken eyes & gaunt cheekbones */}
          <ellipse cx="-6" cy="-3" rx="4" ry="3" fill="#1E293B" opacity="0.65" />
          <ellipse cx="6" cy="-3" rx="4" ry="3" fill="#1E293B" opacity="0.65" />
          <circle cx="-6" cy="-3" r="1.5" fill="#E2E8F0" />
          <circle cx="6" cy="-3" r="1.5" fill="#E2E8F0" />
          <path d="M -10 5 Q -6 9 -3 7" stroke="#334155" strokeWidth="1" fill="none" />
          <path d="M 10 5 Q 6 9 3 7" stroke="#334155" strokeWidth="1" fill="none" />
          <path d="M -5 13 Q 0 10 5 13" stroke="#0F172A" strokeWidth="1.4" fill="none" />
        </g>
      );

    case "face_stubborn_young_man":
      return (
        <g className="face-stubborn-young-man">
          {/* 1990s parted hair */}
          <path d="M -16 -10 Q -4 -24 2 -14 Q 8 -23 16 -10 L 14 -4 Q 0 -11 -14 -4 Z" fill="#09090B" />
          {/* Furrowed stubborn brows */}
          <path d="M -10 -9 L -3 -5" stroke="#09090B" strokeWidth="2" strokeLinecap="round" />
          <path d="M 10 -9 L 3 -5" stroke="#09090B" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="-6" cy="-1" rx="2.8" ry="2" fill="#E2E8F0" />
          <ellipse cx="6" cy="-1" rx="2.8" ry="2" fill="#E2E8F0" />
          <circle cx="-6" cy="-1" r="1.2" fill="#09090B" />
          <circle cx="6" cy="-1" r="1.2" fill="#09090B" />
          <path d="M -5 12 Q 0 9 5 12" stroke="#0F172A" strokeWidth="1.6" fill="none" />
        </g>
      );

    case "face_sunburned_stranger":
      return (
        <g className="face-sunburned-stranger">
          <path d="M -16 -12 Q 0 -22 16 -12" stroke="#09090B" strokeWidth="4" fill="none" />
          <ellipse cx="0" cy="2" rx="15" ry="18" fill="#1C1917" opacity="0.28" />
          <ellipse cx="-6" cy="-2" rx="2.8" ry="1.8" fill="#CBD5E1" />
          <ellipse cx="6" cy="-2" rx="2.8" ry="1.8" fill="#CBD5E1" />
          <circle cx="-6" cy="-2" r="1.1" fill="#09090B" />
          <circle cx="6" cy="-2" r="1.1" fill="#09090B" />
          <line x1="-5" y1="12" x2="5" y2="12" stroke="#09090B" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case "face_confused_young_courier":
      return (
        <g className="face-confused-young-courier">
          <path d="M -16 -11 Q 0 -23 16 -11 L 14 -6 Q 0 -13 -14 -6 Z" fill="#09090B" />
          <path d="M -10 -9 Q -6 -12 -2 -8" stroke="#0F172A" strokeWidth="1.4" fill="none" />
          <path d="M 2 -8 Q 6 -10 10 -8" stroke="#0F172A" strokeWidth="1.4" fill="none" />
          <ellipse cx="-6" cy="-2" rx="3" ry="2.4" fill="#F8FAFC" />
          <ellipse cx="6" cy="-2" rx="3" ry="2.4" fill="#F8FAFC" />
          <circle cx="-5" cy="-2" r="1.2" fill="#09090B" />
          <circle cx="7" cy="-2" r="1.2" fill="#09090B" />
          <ellipse cx="0" cy="11" rx="3" ry="2" fill="#0F172A" />
        </g>
      );

    case "face_weathered_technician":
      return (
        <g className="face-weathered-technician">
          <path d="M -16 -12 Q 0 -22 16 -12" stroke="#18181B" strokeWidth="4" fill="none" />
          <path d="M -10 -8 L -3 -7 M 3 -7 L 10 -8" stroke="#09090B" strokeWidth="1.8" />
          <ellipse cx="-6" cy="-2" rx="3" ry="1.8" fill="#E2E8F0" />
          <ellipse cx="6" cy="-2" rx="3" ry="1.8" fill="#E2E8F0" />
          <circle cx="-6" cy="-2" r="1.2" fill="#09090B" />
          <circle cx="6" cy="-2" r="1.2" fill="#09090B" />
          {/* Light stubble */}
          <path d="M -10 8 Q 0 18 10 8" stroke="#334155" strokeWidth="1.2" strokeDasharray="1 2" fill="none" />
          <line x1="-5" y1="11" x2="5" y2="11" stroke="#09090B" strokeWidth="1.6" />
        </g>
      );

    case "face_nervous_junior_worker":
      return (
        <g className="face-nervous-junior-worker">
          <path d="M -16 -11 Q 0 -24 16 -11" stroke="#09090B" strokeWidth="3.5" fill="none" />
          <path d="M -10 -9 Q -6 -12 -2 -8" stroke="#0F172A" strokeWidth="1.4" fill="none" />
          <path d="M 2 -8 Q 6 -12 10 -9" stroke="#0F172A" strokeWidth="1.4" fill="none" />
          {/* Wide shocked eyes */}
          <circle cx="-6" cy="-2" r="3.8" fill="#F8FAFC" />
          <circle cx="6" cy="-2" r="3.8" fill="#F8FAFC" />
          <circle cx="-6" cy="-2" r="1.3" fill="#09090B" />
          <circle cx="6" cy="-2" r="1.3" fill="#09090B" />
          <ellipse cx="0" cy="12" rx="3.5" ry="4.5" fill="#09090B" />
        </g>
      );

    case "face_kind_middle_aged_mother":
      return (
        <g className="face-kind-middle-aged-mother">
          <circle cx="-15" cy="3" r="7" fill="#334155" />
          <path d="M -16 -12 Q 0 -24 16 -12" stroke="#1E293B" strokeWidth="4" fill="none" />
          {/* Slightly squinted gentle eyes */}
          <path d="M -9 -2 Q -6 -4 -3 -2" stroke="#09090B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M 3 -2 Q 6 -4 9 -2" stroke="#09090B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M -5 10 Q 0 14 5 10" stroke="#0F172A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      );

    case "face_toothless_grandma_calm":
      return (
        <g className="face-toothless-grandma-calm">
          <circle cx="-15" cy="2" r="6.5" fill="#E2E8F0" />
          <path d="M -16 -12 Q 0 -24 16 -12" stroke="#E2E8F0" strokeWidth="4" fill="none" />
          <ellipse cx="-6" cy="-2" rx="2.6" ry="1.8" fill="#E2E8F0" />
          <ellipse cx="6" cy="-2" rx="2.6" ry="1.8" fill="#E2E8F0" />
          <circle cx="-6" cy="-2" r="1.1" fill="#09090B" />
          <circle cx="6" cy="-2" r="1.1" fill="#09090B" />
          <path d="M -10 4 Q -6 7 -3 5" stroke="#475569" strokeWidth="0.9" fill="none" />
          <path d="M 10 4 Q 6 7 3 5" stroke="#475569" strokeWidth="0.9" fill="none" />
          <path d="M -4 11 Q 0 14 4 11" stroke="#0F172A" strokeWidth="1.4" fill="none" />
        </g>
      );

    case "face_glowing_hollow":
      return (
        <g className="face-glowing-hollow">
          <ellipse cx="-7" cy="-5" rx="5" ry="6" fill="#050709" />
          <ellipse cx="7" cy="-5" rx="5" ry="6" fill="#050709" />
          <circle cx="-7" cy="-5" r="3" fill={COLOR_PALETTE.accent_swamp_green} className="anim-flicker-ember" />
          <circle cx="7" cy="-5" r="3" fill={COLOR_PALETTE.accent_swamp_green} className="anim-flicker-ember" />
          <ellipse cx="0" cy="14" rx="7" ry="9" fill="#050709" />
          <ellipse cx="0" cy="14" rx="4" ry="6" fill={COLOR_PALETTE.accent_swamp_green} className="anim-flicker-ember" />
        </g>
      );

    case "face_talisman_covered":
      return (
        <g className="face-talisman anim-sway-subtle" transform="translate(0, -12)">
          <polygon points="-9,-12 9,-12 8,36 -8,36" fill={COLOR_PALETTE.accent_talisman_yellow} stroke="#854D0E" strokeWidth="0.8" />
          <polygon points="-8,36 -4,42 0,36 4,42 8,36" fill={COLOR_PALETTE.accent_talisman_yellow} />
          <line x1="0" y1="-6" x2="0" y2="30" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2.5" />
          <line x1="-5" y1="2" x2="5" y2="2" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2" />
          <line x1="-4" y1="12" x2="4" y2="12" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2" />
          <circle cx="0" cy="22" r="2.5" fill={COLOR_PALETTE.accent_blood_red} />
        </g>
      );

    case "face_scared":
      return (
        <g className="face-scared anim-jitter-slight">
          {/* Terrified distress angled eyebrows (/  \) - inner brows pulled high & tense */}
          <path d="M -2 -15 Q -6 -14 -11 -10" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M 2 -15 Q 6 -14 11 -10" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" fill="none" />

          {/* Forehead panic tension creases & brow furrow */}
          <line x1="-1" y1="-17" x2="-1" y2="-13" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
          <line x1="1" y1="-17" x2="1" y2="-13" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
          <path d="M -8 -19 Q 0 -17 8 -19" stroke="#1E293B" strokeWidth="1" fill="none" opacity="0.75" />

          {/* Cold sweat bead dripping down temple */}
          <path d="M -13 -8 Q -14 -4 -13 -1 Q -12 -4 -13 -8 Z" fill="#93C5FD" opacity="0.85" />

          {/* Bulging, wide staring terrified eyes */}
          <g className={resolveEyeAnimation(facialAction, false) || "anim-face-blink-rapid"}>
            <ellipse cx="-7" cy="-5" rx="5.8" ry="6.8" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="1.2" />
            <ellipse cx="7" cy="-5" rx="5.8" ry="6.8" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="1.2" />
            {/* Shrunken panicked pupils */}
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-7" cy="-5" r="1.5" fill="#000000" />
              <circle cx="-6.4" cy="-5.8" r="0.6" fill="#FFFFFF" />
              <circle cx="7" cy="-5" r="1.5" fill="#000000" />
              <circle cx="7.6" cy="-5.8" r="0.6" fill="#FFFFFF" />
            </g>
          </g>

          {/* Strained under-eye bags / fear tension lines */}
          <path d="M -11 3 Q -7 5.5 -3 3" stroke="#1E293B" strokeWidth="1.1" fill="none" opacity="0.85" />
          <path d="M 3 3 Q 7 5.5 11 3" stroke="#1E293B" strokeWidth="1.1" fill="none" opacity="0.85" />

          {/* Downturned trembling horror grimace (Khóe miệng trễ xuống rên siết) */}
          <g className={resolveJawAnimation(facialAction, "face_scared")}>
            {/* Dark open mouth with corners drooping downward (corners at Y=13.5, top lip center at Y=9) */}
            <path
              d="M -7 13.5 Q 0 9 7 13.5 Q 5.5 21 0 21.5 Q -5.5 21 -7 13.5 Z"
              fill="#070202"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
            {/* Subtle, smooth natural upper teeth rim (viền răng trên mảnh, tự nhiên, không chia khối quái dị) */}
            <path
              d="M -4.5 11.5 Q 0 9.2 4.5 11.5 Q 0 12.2 -4.5 11.5 Z"
              fill="#F8FAFC"
              opacity="0.85"
            />

            {/* Dark crimson throat depth */}
            <ellipse cx="0" cy="16.5" rx="3.2" ry="2" fill="#1C0303" />

            {/* Trembling chin crease */}
            <path d="M -3.5 24.5 Q 0 26 3.5 24.5" stroke="#1E293B" strokeWidth="1.1" fill="none" opacity="0.8" />
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_creepy_smile":
      return (
        <g className="face-creepy-smile">
          <g className={resolveEyeAnimation(facialAction, false)}>
            <path d="M -12 -7 Q -7 -12 -2 -7 Q -7 -5 -12 -7 Z" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="0.9" />
            <path d="M 2 -7 Q 7 -12 12 -7 Q 7 -5 2 -7 Z" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="0.9" />
          </g>
          <g className={resolveJawAnimation(facialAction, "face_creepy_smile")}>
            <path d="M -18 3 Q 0 26 18 3 Q 0 8 -18 3 Z" fill="#3B0505" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.2" />
            <polygon points="-14,5 -12,12 -10,6" fill={COLOR_PALETTE.accent_fog_white} />
            <polygon points="-9,6 -7,14 -5,7" fill={COLOR_PALETTE.accent_fog_white} />
            <polygon points="-4,7 -2,15 0,7" fill={COLOR_PALETTE.accent_fog_white} />
            <polygon points="1,7 3,15 5,7" fill={COLOR_PALETTE.accent_fog_white} />
            <polygon points="6,6 8,14 10,6" fill={COLOR_PALETTE.accent_fog_white} />
            <polygon points="11,5 13,12 15,5" fill={COLOR_PALETTE.accent_fog_white} />
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_bleeding_eyes":
      return (
        <g className="face-bleeding-eyes">
          <circle cx="-7" cy="-5" r="4.5" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="1" />
          <circle cx="7" cy="-5" r="4.5" fill={COLOR_PALETTE.accent_fog_white} stroke="#0F172A" strokeWidth="1" />
          <path d="M -8 -1 L -8 24 L -6 24 L -6 -1 Z" fill={COLOR_PALETTE.accent_blood_red} />
          <circle cx="-7" cy="25" r="1.8" fill={COLOR_PALETTE.accent_blood_red} />
          <path d="M 6 -1 L 6 22 L 8 22 L 8 -1 Z" fill={COLOR_PALETTE.accent_blood_red} />
          <circle cx="7" cy="23" r="1.8" fill={COLOR_PALETTE.accent_blood_red} />
          <path d="M -7 -1 Q -8 11 -7 25" stroke="#EF4444" strokeWidth="1.4" fill="none" className="anim-blood-tear-stream" />
          <path d="M 7 -1 Q 8 11 7 25" stroke="#EF4444" strokeWidth="1.4" fill="none" className="anim-blood-tear-stream" />
          <line x1="-5" y1="12" x2="5" y2="12" stroke="#1F1212" strokeWidth="1.3" />
        </g>
      );

    case "face_old_wrinkled":
      return (
        <g className="face-old-wrinkled">
          {/* Forehead wrinkles */}
          <path d="M -12 -18 Q 0 -15 12 -18" stroke="#4A3B32" strokeWidth="1" fill="none" opacity="0.8" />
          <path d="M -9 -14 Q 0 -11 9 -14" stroke="#4A3B32" strokeWidth="1" fill="none" opacity="0.8" />
          {/* Drooping old eyelids and dim eyes */}
          <g className={resolveEyeAnimation(facialAction, true)}>
            <path d="M -9 -6 Q -6 -9 -3 -6" stroke="#2B1D16" strokeWidth="1.2" fill="none" />
            <ellipse cx="-6" cy="-4" rx="2.2" ry="1.4" fill="#1C1917" />
            <circle cx="-6.5" cy="-4.5" r="0.6" fill="#CBD5E1" />
            <path d="M 3 -6 Q 6 -9 9 -6" stroke="#2B1D16" strokeWidth="1.2" fill="none" />
            <ellipse cx="6" cy="-4" rx="2.2" ry="1.4" fill="#1C1917" />
            <circle cx="5.5" cy="-4.5" r="0.6" fill="#CBD5E1" />
          </g>
          {/* Crow's feet wrinkles near eyes */}
          <path d="M -9 -5 L -14 -7 M -10 -4 L -15 -4 M -9 -3 L -13 -1" stroke="#4A3B32" strokeWidth="0.8" />
          <path d="M 9 -5 L 14 -7 M 10 -4 L 15 -4 M 9 -3 L 13 -1" stroke="#4A3B32" strokeWidth="0.8" />
          {/* Deep nasolabial folds */}
          <path d="M -7 4 Q -9 12 -5 18" stroke="#3A2820" strokeWidth="1.2" fill="none" />
          <path d="M 7 4 Q 9 12 5 18" stroke="#3A2820" strokeWidth="1.2" fill="none" />
          {/* Sunken toothless mouth */}
          <g className={resolveJawAnimation(facialAction, "face_old_wrinkled")}>
            <path d="M -5 14 Q 0 12 5 14" stroke="#1C1917" strokeWidth="1.8" fill="none" />
          </g>
          {/* Chin wrinkles */}
          <path d="M -4 20 Q 0 22 4 20" stroke="#4A3B32" strokeWidth="0.9" fill="none" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_rage_furious":
      return (
        <g className="face-rage-furious anim-jitter-slight">
          {/* Deep furrowed brow & sharp angry eyebrows angled down */}
          <polygon points="-12,-12 -2,-4 -2,-6 -12,-15" fill="#1F2937" />
          <polygon points="12,-12 2,-4 2,-6 12,-15" fill="#1F2937" />
          <line x1="-1" y1="-8" x2="-1" y2="-1" stroke="#450A0A" strokeWidth="1.5" />
          <line x1="1" y1="-8" x2="1" y2="-1" stroke="#450A0A" strokeWidth="1.5" />
          {/* Piercing bloodshot red-rimmed glare with darting/staring */}
          <g className={resolveEyeAnimation(facialAction, false)}>
            <ellipse cx="-6" cy="-3" rx="4.5" ry="3.5" fill="#450A0A" />
            <circle cx="-6" cy="-3" r="2.2" fill={COLOR_PALETTE.accent_blood_red} />
            <circle cx="-6" cy="-3" r="0.8" fill="#FFFFFF" />
            <ellipse cx="6" cy="-3" rx="4.5" ry="3.5" fill="#450A0A" />
            <circle cx="6" cy="-3" r="2.2" fill={COLOR_PALETTE.accent_blood_red} />
            <circle cx="6" cy="-3" r="0.8" fill="#FFFFFF" />
          </g>
          {/* Snarl teeth & menacing open grimace */}
          <g className={resolveJawAnimation(facialAction, "face_rage_furious")}>
            <path d="M -9 8 Q 0 4 9 8 Q 8 20 0 20 Q -8 20 -9 8 Z" fill="#2A0404" stroke="#7F1D1D" strokeWidth="1" />
            {/* Sharp fangs */}
            <polygon points="-7,8 -5,14 -4,8" fill="#F8FAFC" />
            <polygon points="4,8 5,14 7,8" fill="#F8FAFC" />
            <polygon points="-5,19 -4,15 -3,19" fill="#F8FAFC" />
            <polygon points="3,19 4,15 5,19" fill="#F8FAFC" />
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_pale_corpse":
      return (
        <g className="face-pale-corpse">
          {/* Dark bruised purplish eye hollows */}
          <ellipse cx="-7" cy="-4" rx="6.5" ry="5.5" fill="#1E1B2E" opacity="0.85" />
          <ellipse cx="7" cy="-4" rx="6.5" ry="5.5" fill="#1E1B2E" opacity="0.85" />
          {/* Wide dead glassy white pupilless eyes */}
          <g className={resolveEyeAnimation(facialAction, true)}>
            <ellipse cx="-7" cy="-4" rx="4.5" ry="4" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
            <circle cx="-7" cy="-4" r="1.5" fill="#94A3B8" opacity="0.5" />
            <ellipse cx="7" cy="-4" rx="4.5" ry="4" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.8" />
            <circle cx="7" cy="-4" r="1.5" fill="#94A3B8" opacity="0.5" />
          </g>
          {/* Cold bluish dead lips hanging slack */}
          <g className={resolveJawAnimation(facialAction, "face_pale_corpse")}>
            <path d="M -6 11 Q 0 9 6 11 Q 4 16 0 16 Q -4 16 -6 11 Z" fill="#2E1026" stroke="#4C1D45" strokeWidth="1" />
            <line x1="-7" y1="11" x2="7" y2="11" stroke="#0F0814" strokeWidth="1.2" />
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_weeping_ghost":
      return (
        <g className="face-weeping-ghost">
          {/* Sorrowful downward arched eyebrows */}
          <path d="M -11 -9 Q -6 -13 -2 -8" stroke="#1E293B" strokeWidth="1.2" fill="none" />
          <path d="M 11 -9 Q 6 -13 2 -8" stroke="#1E293B" strokeWidth="1.2" fill="none" />
          {/* Tightly closed weeping eyes */}
          <path d="M -9 -4 Q -6 -1 -3 -4" stroke="#0F172A" strokeWidth="1.8" fill="none" />
          <path d="M 3 -4 Q 6 -1 9 -4" stroke="#0F172A" strokeWidth="1.8" fill="none" />
          {/* Bleeding black sorrowful tear streams dripping down to chin */}
          <path d="M -6 -2 L -7 14 L -5 23 L -6 23 L -8 13 L -6 -2 Z" fill="#09090B" />
          <circle cx="-5.5" cy="25" r="1.5" fill="#09090B" />
          <path d="M 6 -2 L 7 12 L 5 21 L 6 21 L 8 11 L 6 -2 Z" fill="#09090B" />
          <circle cx="5.5" cy="23" r="1.4" fill="#09090B" />
          <path d="M -6 -2 Q -7 10 -6 20" stroke="#93C5FD" strokeWidth="1.2" fill="none" opacity="0.85" className="anim-tear-stream" />
          <path d="M 6 -2 Q 7 10 6 20" stroke="#93C5FD" strokeWidth="1.2" fill="none" opacity="0.85" className="anim-tear-stream" />
          {/* Melancholy trembling mouth */}
          <g className={resolveJawAnimation(facialAction, "face_weeping_ghost")}>
            <path d="M -5 13 Q 0 10 5 13 Q 0 15 -5 13 Z" fill="#1C1917" stroke="#451A03" strokeWidth="0.8" />
          </g>
        </g>
      );

    case "face_sewn_mouth":
      return (
        <g className="face-sewn-mouth anim-jitter-slight">
          {/* Wide terrified bulging eyes */}
          <g className={resolveEyeAnimation(facialAction, false)}>
            <ellipse cx="-7" cy="-5" rx="5.5" ry="6.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
            <ellipse cx="7" cy="-5" rx="5.5" ry="6.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-7" cy="-5" r="1.8" fill="#000000" />
              <circle cx="-6" cy="-6" r="0.8" fill="#FFFFFF" />
              <circle cx="7" cy="-5" r="1.8" fill="#000000" />
              <circle cx="8" cy="-6" r="0.8" fill="#FFFFFF" />
            </g>
          </g>
          {/* Lips clamped shut with stitch line */}
          <line x1="-12" y1="12" x2="12" y2="12" stroke="#450A0A" strokeWidth="2" />
          {/* Cross stitches (X stitches) with blood dots */}
          {[-9, -5, -1, 3, 7].map((x, i) => (
            <g key={i}>
              <line x1={x - 2} y1="8" x2={x + 2} y2="16" stroke="#000000" strokeWidth="1.6" />
              <line x1={x + 2} y1="8" x2={x - 2} y2="16" stroke="#000000" strokeWidth="1.6" />
              <circle cx={x} cy="8" r="0.9" fill={COLOR_PALETTE.accent_blood_red} />
              <circle cx={x} cy="16" r="0.9" fill={COLOR_PALETTE.accent_blood_red} />
            </g>
          ))}
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_haggard_gaunt":
      return (
        <g className="face-haggard-gaunt">
          {/* Deep dark hollow eye sockets */}
          <ellipse cx="-7" cy="-4" rx="7" ry="6" fill="#18181B" opacity="0.9" />
          <ellipse cx="7" cy="-4" rx="7" ry="6" fill="#18181B" opacity="0.9" />
          {/* Unnerving pinprick stare in darkness with darting pupils */}
          <g className={resolveEyeAnimation(facialAction, true)}>
            <circle cx="-7" cy="-4" r="2.8" fill="#E2E8F0" />
            <circle cx="7" cy="-4" r="2.8" fill="#E2E8F0" />
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-7" cy="-4" r="1.2" fill="#000000" />
              <circle cx="7" cy="-4" r="1.2" fill="#000000" />
            </g>
          </g>
          {/* Sharp prominent cheekbones */}
          <path d="M -15 2 L -7 6" stroke="#3F3F46" strokeWidth="1.5" />
          <path d="M 15 2 L 7 6" stroke="#3F3F46" strokeWidth="1.5" />
          {/* Sunken dry hollow cheeks */}
          <ellipse cx="-11" cy="9" rx="3" ry="5" fill="#18181B" opacity="0.35" />
          <ellipse cx="11" cy="9" rx="3" ry="5" fill="#18181B" opacity="0.35" />
          {/* Chapped parted lips */}
          <g className={resolveJawAnimation(facialAction, "face_haggard_gaunt")}>
            <ellipse cx="0" cy="14" rx="4" ry="2.5" fill="#18181B" stroke="#52525B" strokeWidth="0.8" />
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_headless":
      return null;

    case "face_weathered_vendor":
      return (
        <g className="face-weathered-vendor">
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <ellipse cx="-6" cy="-4" rx="2.8" ry="2.4" fill="#0F172A" />
              <ellipse cx="6" cy="-4" rx="2.8" ry="2.4" fill="#0F172A" />
              <circle cx="-5.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
              <circle cx="6.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
            </g>
          </g>
          <path d="M -10 -8 Q -6 -10 -2 -8" fill="none" stroke="#1E293B" strokeWidth="1.2" />
          <path d="M 2 -8 Q 6 -10 10 -8" fill="none" stroke="#1E293B" strokeWidth="1.2" />
          <path d="M -12 3 Q -9 6 -7 9 M 12 3 Q 9 6 7 9" fill="none" stroke="#3F3F46" strokeWidth="1" opacity="0.65" />
          <ellipse cx="0" cy="11" rx="2.5" ry="1.8" fill="#18181B" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_sly_middle_aged":
      return (
        <g className="face-sly-middle-aged">
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <ellipse cx="-6" cy="-4" rx="2.8" ry="1.8" fill="#0F172A" />
              <ellipse cx="6" cy="-4" rx="2.8" ry="1.8" fill="#0F172A" />
              <circle cx="-4.8" cy="-4" r="0.8" fill="#E2E8F0" />
              <circle cx="7.2" cy="-4" r="0.8" fill="#E2E8F0" />
            </g>
          </g>
          {/* Cocked sly eyebrows */}
          <path d="M -11 -9 Q -6 -12 -2 -7" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M 2 -8 Q 7 -13 11 -9" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          {/* Thin mustache */}
          <path d="M -6 7 Q 0 5 6 7" fill="none" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M -5 11 Q 0 13 6 10" fill="none" stroke="#1F172A" strokeWidth="1.3" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_stern_scarred":
      return (
        <g className="face-stern-scarred">
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <ellipse cx="-6" cy="-4" rx="2.6" ry="2" fill="#0F172A" />
              <ellipse cx="6" cy="-4" rx="2.6" ry="2" fill="#0F172A" />
              <circle cx="-6" cy="-4" r="0.8" fill="#E2E8F0" />
              <circle cx="6" cy="-4" r="0.8" fill="#E2E8F0" />
            </g>
          </g>
          {/* Thick furrowed brows */}
          <path d="M -12 -9 L -2 -6 M 12 -9 L 2 -6" stroke="#09090B" strokeWidth="2.2" strokeLinecap="round" />
          {/* Small cheek scar */}
          <path d="M 8 1 L 12 8" stroke="#7F1D1D" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="9" y1="3" x2="11" y2="2" stroke="#7F1D1D" strokeWidth="0.9" />
          <line x1="10" y1="6" x2="12" y2="5" stroke="#7F1D1D" strokeWidth="0.9" />
          <line x1="-5" y1="11" x2="5" y2="11" stroke="#18181B" strokeWidth="1.8" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_kind_elder_man":
      return (
        <g className="face-kind-elder-man">
          {/* Neat silver hair crown */}
          <path d="M -16 -9 Q 0 -22 16 -9 Q 10 -15 0 -15 Q -10 -15 -16 -9 Z" fill="#CBD5E1" opacity="0.85" />
          <g className={resolveEyeAnimation(facialAction, true)}>
            <path d="M -9 -4 Q -6 -6 -3 -4" fill="none" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 3 -4 Q 6 -6 9 -4" fill="none" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <path d="M -7 -12 Q 0 -13 7 -12" fill="none" stroke="#475569" strokeWidth="0.9" />
          <path d="M -5 10 Q 0 13 5 10" fill="none" stroke="#1F172A" strokeWidth="1.3" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_serene_monk":
      return (
        <g className="face-serene-monk">
          {/* Smooth bald head shine */}
          <path d="M -6 -14 Q 0 -16 6 -14" fill="none" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.45" />
          <g className={resolveEyeAnimation(facialAction, true)}>
            <path d="M -9 -4 Q -6 -2 -3 -4" fill="none" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 3 -4 Q 6 -2 9 -4" fill="none" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <path d="M -10 -8 Q -6 -10 -2 -8 M 2 -8 Q 6 -10 10 -8" fill="none" stroke="#334155" strokeWidth="1.1" />
          <path d="M -4 10 Q 0 12 4 10" fill="none" stroke="#1F172A" strokeWidth="1.2" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_gossip_neighbor":
      return (
        <g className="face-gossip-neighbor">
          {/* Low hair bun at back */}
          <circle cx="-16" cy="-1" r="6" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-6" cy="-4" r="2.4" fill="#0F172A" />
              <circle cx="6" cy="-4" r="2.4" fill="#0F172A" />
              <circle cx="-5.5" cy="-4.5" r="0.7" fill="#E2E8F0" />
              <circle cx="6.5" cy="-4.5" r="0.7" fill="#E2E8F0" />
            </g>
          </g>
          {/* Sympathetic slightly worried brows */}
          <path d="M -10 -7 L -2 -9 M 10 -7 L 2 -9" stroke="#1E293B" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M -4 11 Q 0 9 4 11" fill="none" stroke="#1F172A" strokeWidth="1.3" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_young_woman_braids":
      return (
        <g className="face-young-woman-braids">
          {/* Two long braided pigtails hanging down */}
          <path d="M -14 -4 Q -18 12 -16 28" fill="none" stroke="#0A0A0C" strokeWidth="4.2" strokeLinecap="round" strokeDasharray="3,2" />
          <path d="M 14 -4 Q 18 12 16 28" fill="none" stroke="#0A0A0C" strokeWidth="4.2" strokeLinecap="round" strokeDasharray="3,2" />
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-6" cy="-4" r="2.5" fill="#0F172A" />
              <circle cx="6" cy="-4" r="2.5" fill="#0F172A" />
              <circle cx="-5.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
              <circle cx="6.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
            </g>
          </g>
          <path d="M -9 -7 Q -6 -8 -3 -9 M 9 -7 Q 6 -8 3 -9" fill="none" stroke="#1E293B" strokeWidth="1.2" />
          <path d="M -4 11 Q 0 10 4 11" fill="none" stroke="#1F172A" strokeWidth="1.2" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_kind_young_mother":
      return (
        <g className="face-kind-young-mother">
          {/* Neat low hair bun */}
          <circle cx="-15" cy="-2" r="5.5" fill="#09090B" />
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-6" cy="-4" r="2.5" fill="#0F172A" />
              <circle cx="6" cy="-4" r="2.5" fill="#0F172A" />
              <circle cx="-5.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
              <circle cx="6.5" cy="-4.5" r="0.8" fill="#E2E8F0" />
            </g>
          </g>
          <path d="M -9 -8 Q -6 -10 -3 -8 M 3 -8 Q 6 -10 9 -8" fill="none" stroke="#1E293B" strokeWidth="1.1" />
          {/* Gentle warm smile */}
          <path d="M -5 9 Q 0 13 5 9" fill="none" stroke="#1F172A" strokeWidth="1.4" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_calm":
    default:
      return (
        <g className="face-calm">
          <g className={resolveEyeAnimation(facialAction, true)}>
            <g className={resolvePupilAnimation(facialAction)}>
              <circle cx="-6" cy="-4" r="2.6" fill="#0F172A" />
              <circle cx="6" cy="-4" r="2.6" fill="#0F172A" />
              <circle cx="-5.5" cy="-4.5" r="0.8" fill={COLOR_PALETTE.accent_fog_white} />
              <circle cx="6.5" cy="-4.5" r="0.8" fill={COLOR_PALETTE.accent_fog_white} />
            </g>
          </g>
          <g className={resolveJawAnimation(facialAction, "face_calm")}>
            {facialAction === "terrified_scream" ? (
              <g>
                <path d="M -7 13.5 Q 0 9 7 13.5 Q 5.5 21 0 21.5 Q -5.5 21 -7 13.5 Z" fill="#0A0202" stroke="#0F172A" strokeWidth="1.2" />
                <path d="M -4.5 11.5 Q 0 9.2 4.5 11.5 Q 0 12.2 -4.5 11.5 Z" fill="#F8FAFC" opacity="0.85" />
              </g>
            ) : facialAction === "creepy_laugh" ? (
              <path d="M -12 6 Q 0 18 12 6 Q 0 10 -12 6 Z" fill="#2E0505" stroke="#7F1D1D" strokeWidth="1" />
            ) : (
              <line x1="-4" y1="11" x2="4" y2="11" stroke="#1F172A" strokeWidth="1.4" strokeLinecap="round" />
            )}
          </g>
          {renderFacialOverlay(facialAction)}
        </g>
      );
  }
};

/**
 * =========================================================
 * CRAWLING LOW-PROFILE 2D HORIZONTAL RIG (BÒ TRƯỜN SÁT MẶT ĐẤT - GÓC NHÌN NGHIÊNG)
 * Low-slung horizontal crawler silhouette (~60-70px total height from Ground Y=0)
 * =========================================================
 */
interface CrawlingSideRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const CrawlingSideRig: React.FC<CrawlingSideRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isSkeletal = base === "skeletal_emaciated";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const sleeveShadowColor = costume === "outfit_child_pajamas" ? appearance.skinShadow : palette.sleeveShadow;
  const handColor = appearance.skin;
  const handShadowColor = appearance.skinShadow;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head center in low-slung horizontal crawling position (height ~60px above ground)
  const headPos = { x: 56, y: -60 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-crawling"
    >
      {/* 1. FLOOR CONTACT GROUND SHADOWS */}
      <ellipse cx="0" cy="-1.5" rx="95" ry="6" fill="#000000" opacity="0.4" />
      <ellipse cx="40" cy="-1.5" rx="60" ry="4.5" fill="#000000" opacity="0.32" />

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="15"
          cy="-40"
          rx="90"
          ry="45"
          fill="url(#ghost-aura-grad)"
          opacity="0.35"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="15" cy="-40" rx="95" ry="42" fill="#000000" />
        </g>
      )}

      {/* 2. REAR LEG (Left leg - darker silhouette trailing behind along ground) */}
      <g className="crawl-back-leg" opacity="0.88">
        {/* Rear Thigh extending back from hip (-38, -38) */}
        <path
          d="M -38 -40 L -72 -24 L -70 -14 L -36 -30 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Rear Shin / Calf trailing along floor to ankle (-102, -6) */}
        <path
          d="M -72 -24 L -102 -8 L -100 -2 L -70 -14 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Rear Foot dragging flat on floor */}
        <ellipse cx="-106" cy="-2.5" rx="9" ry="3" fill="#11131A" />
        {costume === "outfit_modern_casual" && (
          <line x1="-113" y1="-1" x2="-99" y2="-1" stroke={palette.accent} strokeWidth="1.5" strokeLinecap="round" />
        )}
      </g>

      {/* 3. REAR ARM (Left arm - supporting weight on floor) */}
      <g className="crawl-back-arm">
        {/* Upper arm from shoulder (16, -46) down/back to elbow (6, -22) */}
        <path
          d="M 14 -46 L 4 -24 L 10 -20 L 20 -42 Z"
          fill={sleeveShadowColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Forearm from elbow (6, -22) to hand (14, -4) */}
        <path
          d="M 4 -24 L 10 -4 L 18 -4 L 10 -20 Z"
          fill={sleeveShadowColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Back hand pressing floor */}
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5.5" ry="3.5" fill={handShadowColor} />
      </g>

      {/* 4. MAIN HORIZONTAL TORSO & ARCHED SPINE */}
      <g className="crawl-torso">
        {/* Main Arched Torso Flesh / Base Clothes */}
        <path
          d="M -40 -38 C -28 -60, 6 -64, 26 -46 L 24 -30 C 6 -40, -18 -38, -36 -28 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume specific details over horizontal arched back */}
        {costume === "outfit_modern_casual" && (
          <g>
            {/* Dark Hoodie Fold and Hood Draped behind neck */}
            <path
              d="M 8 -54 C 18 -58, 28 -56, 32 -48 C 30 -42, 22 -44, 16 -46 Z"
              fill={palette.secondary}
              stroke={appearance.outline}
              strokeWidth="0.8"
            />
            {/* White Hoodie Drawstrings dangling downward toward floor */}
            <line x1="22" y1="-38" x2="22" y2="-22" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="22" cy="-21" r="1.2" fill="#E2E8F0" />
            <line x1="18" y1="-38" x2="18" y2="-24" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="18" cy="-23" r="1.2" fill="#E2E8F0" />
            {/* Center zipper / seam */}
            <path d="M 22 -44 Q 18 -36 14 -30" stroke="#334155" strokeWidth="1.4" fill="none" />
          </g>
        )}

        {costume === "outfit_flowing_ao_dai" && (
          <g>
            {/* Long silk flaps draping over back and trailing along floor */}
            <path
              d="M 22 -44 C 4 -52, -22 -48, -48 -24 C -60 -15, -70 -5, -85 0 L -60 0 C -45 -10, -25 -25, 18 -32 Z"
              fill={palette.primary}
              opacity="0.9"
            />
            <polygon points="-85,0 -78,-5 -72,0 -66,-6 -60,0" fill={palette.secondary} />
          </g>
        )}

        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <g>
            {/* Soft white hip-length Áo Bà Ba hem draping over arched back */}
            <path
              d="M 22 -44 C 4 -52, -22 -48, -44 -28 C -46 -22, -40 -18, -32 -20 L 16 -32 Z"
              fill={palette.primary}
              stroke={appearance.outline}
              strokeWidth="0.9"
            />
            <rect x="-12" y="-44" width="8" height="8" rx="1.2" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          </g>
        )}

        {costume === "outfit_shrouded_cloak" && (
          <g>
            {/* Dark reaper cloak pooling back along floor */}
            <path
              d="M 24 -46 C -5 -62, -35 -55, -60 -30 C -80 -15, -100 -5, -120 0 L -95 0 C -70 -12, -40 -25, 20 -32 Z"
              fill={palette.primary}
            />
            <polygon points="-120,0 -112,-6 -104,0 -96,-8 -88,0" fill={palette.secondary} />
          </g>
        )}

        {costume === "outfit_patient_gown" && (
          <g>
            <path
              d="M 24 -46 C 4 -58, -20 -54, -36 -32 L -28 -28 C -14 -44, 4 -46, 20 -34 Z"
              fill={palette.primary}
            />
            <line x1="-10" y1="-50" x2="-6" y2="-35" stroke={palette.secondary} strokeWidth="2" />
          </g>
        )}

        {costume === "outfit_doctor_coat" && (
          <g>
            <circle cx="2" cy="-48" r="3" fill={palette.accent} />
            <circle cx="-16" cy="-42" r="2.2" fill={palette.accent} />
            <path d="M 12 -46 L -20 -38" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.6" />
          </g>
        )}

        {/* Hunched Back / Hump for Elder */}
        {isElder && (
          <path d="M -20 -56 C -10 -72, 10 -70, 18 -52 Z" fill={palette.secondary} />
        )}

        {/* Prominent Ribcage Lines for Skeletal Base */}
        {isSkeletal && (
          <g opacity="0.6">
            <path d="M 14 -52 Q 10 -40 18 -32" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
            <path d="M 2 -56 Q -2 -42 6 -34" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
            <path d="M -10 -54 Q -14 -40 -6 -34" stroke={appearance.outline} strokeWidth="1.8" fill="none" />
          </g>
        )}
      </g>

      {/* 5. FRONT LEG (Right leg - crawling forward in step) */}
      <g className="crawl-front-leg">
        {/* Thigh pushing forward from hip (-36, -34) to knee (-10, -22) */}
        <path
          d="M -36 -38 L -8 -26 L -10 -16 L -34 -28 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Shin dropping down to ground (-16, -4) */}
        <path
          d="M -8 -26 L -14 -6 L -20 -6 L -12 -16 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Foot gripping ground */}
        <ellipse cx="-16" cy="-2.5" rx="9" ry="3.5" fill="#181512" />
        {costume === "outfit_modern_casual" && (
          <line x1="-24" y1="-1" x2="-8" y2="-1" stroke={palette.accent} strokeWidth="1.8" strokeLinecap="round" />
        )}
      </g>

      {/* 6. FRONT ARM (Right arm - outstretched creeping forward on floor) */}
      <g className="crawl-front-arm">
        {/* Upper arm from shoulder (24, -46) to elbow (54, -28) */}
        <path
          d="M 24 -48 L 56 -30 L 52 -22 L 22 -40 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Forearm from elbow (54, -28) to wrist (80, -8) */}
        <path
          d="M 56 -30 L 82 -8 L 78 -4 L 52 -22 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Hand clawing the floor */}
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="6.5" ry="4.5" fill={handColor} />
        {/* Creeping outstretched claw fingers */}
        <polygon points="86,-4 98,-4 92,-8" fill={appearance.skinShadow} />
        <polygon points="85,-2 96,-1 90,-5" fill={appearance.skinShadow} />

        {/* Attached handheld item held at front reaching hand */}
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 7. NECK & HEAD & FACE (Low to ground at X=56, Y=-60) */}
      {isHeadless ? (
        <g transform="translate(46, -54)">
          <ellipse cx="0" cy="0" rx="8" ry="6" fill="#7F1D1D" />
          <path d="M 0 0 C 4 10, 8 18, 12 25" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="crawl-head-group" transform={`translate(${headPos.x}, ${headPos.y}) rotate(10)`}>
          {/* Neck connecting torso to head */}
          <path
            d="M -28 14 L -8 4 L -6 16 L -24 24 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Head ellipse */}
          <ellipse
            cx="0"
            cy="0"
            rx={isChild ? "22" : isElder ? "18" : "20"}
            ry={isChild ? "22" : isElder ? "20" : "22"}
            fill={appearance.skin}
            stroke={appearance.outline}
            strokeWidth="1.5"
          />

          {/* Hair */}
          {base === "female_adult" && (
            <g className="crawl-long-hair">
              {/* Stringy dark hair spilling forward and down toward floor */}
              <path
                d="M -16 -8 C -20 15, -10 38, 5 56 L 0 58 C -16 38, -26 15, -22 -8 Z"
                fill={appearance.hair}
              />
              <path
                d="M 10 -8 C 14 18, 22 42, 32 55 L 26 57 C 16 42, 6 18, 4 -8 Z"
                fill={appearance.hair}
              />
            </g>
          )}

          {base === "male_adult" && (
            <path
              d="M -18 -4 C -20 -20, -8 -24, 0 -24 C 12 -24, 18 -20, 18 -4 C 14 -12, 6 -14, 0 -14 C -6 -14, -14 -12, -18 -4 Z"
              fill={appearance.hair}
            />
          )}

          {base === "creepy_child" && (
            <path
              d="M -18 -2 C -22 -18, -4 -22, 2 -22 C 14 -22, 20 -16, 18 -2 C 12 -12, 4 -12, 0 -10 C -6 -12, -12 -10, -18 -2 Z"
              fill={appearance.hair}
            />
          )}

          {/* White Funeral Mourning Headband when lying down */}
          {costume === "outfit_funeral_white" && (
            <g className="lie-funeral-headband">
              <path d="M -16 -4 Q 0 -7 16 -4 L 15 2 Q 0 -1 -15 2 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
              <path d="M -15 -2 Q -24 6 -20 18 L -17 17 Q -20 7 -13 -2 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.9" />
            </g>
          )}

          {/* Face Expression Rig */}
          <FaceRig face={face} facialAction={facialAction} />
        </g>
      )}

      {/* 8. DEBUG SOCKETS & GIZMO OVERLAY */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <text x="10" y="-8" fill="#10B981" fontSize="10" fontFamily="monospace">Ground [0,0]</text>
          <circle cx="-38" cy="-38" r="4" fill="#3B82F6" />
          <text x="-48" y="-45" fill="#3B82F6" fontSize="9" fontFamily="monospace">Hip</text>
          <circle cx="24" cy="-48" r="4" fill="#F59E0B" />
          <text x="26" y="-54" fill="#F59E0B" fontSize="9" fontFamily="monospace">Shoulder</text>
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <text x={headPos.x + 8} y={headPos.y} fill="#EF4444" fontSize="9" fontFamily="monospace">Head</text>
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
          <text x={handSockets.right.x + 8} y={handSockets.right.y} fill="#67E8F9" fontSize="9" fontFamily="monospace">HandR</text>
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * LYING DOWN HORIZONTAL 2D RIG (TƯ THẾ NẰM NGỬA / CO RO TRÊN GIƯỜNG / SÀN NHÀ)
 * Horizontal profile view for sleeping, hiding in mosquito nets, or rigid corpse state.
 * Accommodates negative offsetY (e.g. offsetY: -80 on structure_bamboo_bed_net).
 * =========================================================
 */
interface LyingDownSideRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const LyingDownSideRig: React.FC<LyingDownSideRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isSkeletal = base === "skeletal_emaciated";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head center rested horizontally on pillow
  const headPos = { x: -58, y: -24 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-lying-down"
    >
      {/* 1. SURFACE CONTACT SHADOW UNDER BODY */}
      <ellipse cx="20" cy="-2" rx="105" ry="6" fill="#000000" opacity="0.45" />
      <ellipse cx="-45" cy="-2" rx="40" ry="4" fill="#000000" opacity="0.35" />

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="15"
          cy="-20"
          rx="105"
          ry="35"
          fill="url(#ghost-aura-grad)"
          opacity="0.35"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="15" cy="-20" rx="110" ry="32" fill="#000000" />
        </g>
      )}

      {/* 2. RUSTIC PILLOW / BOLSTER UNDER HEAD */}
      <ellipse cx="-60" cy="-12" rx="20" ry="9" fill="#15120D" stroke="#362619" strokeWidth="1.2" />
      <ellipse cx="-60" cy="-12" rx="10" ry="4" fill="#0A0806" />

      {/* 3. REAR LEG (Left Leg - resting along mattress) */}
      <g className="lie-back-leg" opacity="0.88">
        {/* Rear Thigh from Hip (20, -14) to Knee (62, -10) */}
        <path
          d="M 18 -18 L 62 -13 L 60 -5 L 18 -9 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Rear Shin from Knee (62, -10) to Ankle (98, -6) */}
        <path
          d="M 60 -13 L 98 -9 L 96 -3 L 60 -5 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Rear Foot relaxed slightly pointing up */}
        <polygon points="98,-9 108,-14 110,-9 96,-3" fill="#11131A" />
      </g>

      {/* 4. REAR ARM (Left Arm - resting along side/stomach) */}
      <g className="lie-back-arm" opacity="0.9">
        {/* Upper Arm from Shoulder (-34, -20) to Elbow (-12, -16) */}
        <path
          d="M -34 -22 L -10 -18 L -12 -12 L -34 -15 Z"
          fill={palette.secondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Forearm from Elbow to Hand near stomach (-8, -22) */}
        <path
          d="M -10 -18 L -6 -23 L -4 -19 L -10 -14 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5" ry="3.5" fill={handColor} />
      </g>

      {/* 5. MAIN TORSO & ABDOMEN (Horizontal chest with natural rounded shoulder) */}
      <g className="lie-torso">
        <path
          d="M -40 -17 
             C -38 -27, -24 -30, -6 -27 
             C 8 -25, 16 -21, 22 -18 
             L 22 -6 
             C 2 -5, -22 -5, -40 -9 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume Details for Lying Down */}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <g>
            {/* White Ba Ba shirt center button placket along chest */}
            <path d="M -34 -23 L 14 -16" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,3" />
            {/* Small fabric pocket on front hem */}
            <rect x="-4" y="-14" width="7" height="6" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          </g>
        )}

        {costume === "outfit_modern_casual" && (
          <g>
            {/* Hoodie / Jacket collar & zipper */}
            <line x1="-36" y1="-23" x2="16" y2="-17" stroke="#334155" strokeWidth="1.5" />
            <circle cx="-32" cy="-21" r="1.5" fill="#E2E8F0" />
          </g>
        )}

        {costume === "outfit_flowing_ao_dai" && (
          <g>
            {/* Silk flap pooling gracefully along the body */}
            <path
              d="M -34 -23 C -10 -31, 20 -25, 45 -14 L 35 -6 C 15 -14, -10 -15, -34 -12 Z"
              fill={palette.primary}
              opacity="0.9"
            />
          </g>
        )}

        {costume === "outfit_patient_gown" && (
          <line x1="-28" y1="-24" x2="12" y2="-17" stroke={palette.secondary} strokeWidth="1.8" />
        )}

        {/* Skeletal Emaciated Rib Lines */}
        {isSkeletal && (
          <g opacity="0.6">
            <line x1="-22" y1="-25" x2="-22" y2="-10" stroke={appearance.outline} strokeWidth="1.5" />
            <line x1="-10" y1="-26" x2="-10" y2="-9" stroke={appearance.outline} strokeWidth="1.5" />
            <line x1="2" y1="-24" x2="2" y2="-8" stroke={appearance.outline} strokeWidth="1.5" />
          </g>
        )}
      </g>

      {/* 6. FRONT LEG (Right Leg - relaxed slight knee bend) */}
      <g className="lie-front-leg">
        {/* Front Thigh from Hip (18, -19) to slightly raised Knee (64, -18) */}
        <path
          d="M 18 -19 L 64 -19 L 62 -10 L 18 -9 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="63" cy="-14.5" rx="4.5" ry="4.5" fill={palette.pantsPrimary} />
        {/* Front Shin from Knee (64, -18) down to Ankle (102, -10) */}
        <path
          d="M 63 -19 L 102 -11 L 100 -5 L 62 -10 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Front Foot pointing relaxed upward */}
        <polygon points="102,-11 112,-16 114,-11 100,-5" fill="#181512" />
        {costume === "outfit_modern_casual" && (
          <line x1="102" y1="-10" x2="112" y2="-14" stroke={palette.accent} strokeWidth="1.6" strokeLinecap="round" />
        )}
      </g>

      {/* 7. FRONT ARM (Right Arm - resting on chest or raised slightly when holding item) */}
      <g className="lie-front-arm">
        {/* Upper Arm from Shoulder (-30, -22) to Elbow (-6, -17) */}
        <path
          d="M -30 -23 L -6 -19 L -8 -12 L -30 -15 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Forearm from Elbow (-6, -17) to Hand socket */}
        <path
          d={`M -6 -19 L ${handSockets.right.x} ${handSockets.right.y - 2} L ${handSockets.right.x + 2} ${handSockets.right.y + 3} L -6 -13 Z`}
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Hand */}
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5.5" ry="3.8" fill={handColor} />

        {/* Attached handheld item if holding something while resting */}
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 8. NECK, HEAD & FACE (Resting horizontally at X = -58, Y = -24) */}
      {isHeadless ? (
        <g transform="translate(-48, -20)">
          <ellipse cx="0" cy="0" rx="6" ry="8" fill="#7F1D1D" />
          <path d="M 0 0 C -6 4, -12 6, -18 8" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="lie-head-group" transform={`translate(${headPos.x}, ${headPos.y})`}>
          {/* Neck connecting torso to head */}
          <path
            d="M 16 2 L 6 0 L 8 10 L 18 12 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Hair splaying out onto pillow/mattress */}
          {base === "female_adult" && (
            <g className="lie-female-hair">
              {/* Long dark hair splayed backwards onto pillow */}
              <path
                d="M 10 4 C -6 2, -24 -4, -32 -8 C -26 8, -12 18, 5 18 Z"
                fill={appearance.hair}
              />
              <path
                d="M 12 -8 C -2 -14, -18 -18, -28 -16 C -20 -8, -8 0, 8 2 Z"
                fill={appearance.hair}
              />
            </g>
          )}

          {base === "male_adult" && (
            <path
              d="M 12 -4 C 4 -16, -10 -18, -20 -10 C -16 -2, -8 4, 6 6 Z"
              fill={appearance.hair}
            />
          )}

          {base === "creepy_child" && (
            <path
              d="M 10 -2 C 2 -14, -8 -16, -18 -8 C -14 0, -6 4, 6 4 Z"
              fill={appearance.hair}
            />
          )}

          {/* Rotated head resting naturally on pillow (chin toward neck, face looking upward) */}
          <g transform="rotate(-78)">
            {/* Head ellipse */}
            <ellipse
              cx="0"
              cy="0"
              rx={isChild ? "18" : isElder ? "17" : "19"}
              ry={isChild ? "17" : isElder ? "18" : "18"}
              fill={appearance.skin}
              stroke={appearance.outline}
              strokeWidth="1.5"
            />

            {/* Wrinkles for elder */}
            {isElder && (
              <g stroke="#3A2E24" strokeWidth="0.9" fill="none" opacity="0.65">
                <path d="M -8 -6 C -4 -4, 4 -4, 8 -6" />
                <path d="M -6 6 C -2 8, 4 8, 8 6" />
              </g>
            )}

            {/* White Funeral Mourning Headband when lying down */}
            {costume === "outfit_funeral_white" && (
              <g className="lie-funeral-headband">
                <path d="M -16 -4 Q 0 -7 16 -4 L 15 2 Q 0 -1 -15 2 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
                <path d="M -15 -2 Q -24 6 -20 18 L -17 17 Q -20 7 -13 -2 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.9" />
              </g>
            )}

            {/* Face Expression Rig */}
            <FaceRig face={face} facialAction={facialAction} />
          </g>
        </g>
      )}

      {/* 9. DEBUG SOCKETS & GIZMO OVERLAY */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <text x="10" y="-8" fill="#10B981" fontSize="10" fontFamily="monospace">Ground [0,0]</text>
          <circle cx="20" cy="-18" r="4" fill="#3B82F6" />
          <text x="24" y="-22" fill="#3B82F6" fontSize="9" fontFamily="monospace">Hip</text>
          <circle cx="-30" cy="-24" r="4" fill="#F59E0B" />
          <text x="-32" y="-30" fill="#F59E0B" fontSize="9" fontFamily="monospace">Shoulder</text>
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <text x={headPos.x - 24} y={headPos.y - 10} fill="#EF4444" fontSize="9" fontFamily="monospace">Head</text>
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
          <text x={handSockets.right.x + 6} y={handSockets.right.y - 4} fill="#67E8F9" fontSize="9" fontFamily="monospace">HandR</text>
        </g>
      )}
    </g>
  );
};

interface LyingHammockSideRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: {
    left: { x: number; y: number; rot: number };
    right: { x: number; y: number; rot: number };
  };
}

const LyingHammockSideRig: React.FC<LyingHammockSideRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head center tilted slightly up on hammock head bolster
  const headPos = { x: -52, y: -26 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale * 1.22}, ${scale * 1.22})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-lying-hammock"
    >
      {/* 1. Ghost / Demon aura */}
      {isGhost && (
        <ellipse
          cx="0"
          cy="-18"
          rx="85"
          ry="30"
          fill="url(#ghost-aura-grad)"
          opacity="0.35"
          className="anim-pulse-slow"
        />
      )}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="0" cy="-18" rx="90" ry="28" fill="#000000" />
        </g>
      )}

      {/* 2. REAR LEG (Left Leg curved along rising hammock foot end) */}
      <g className="hammock-back-leg" opacity="0.88">
        {/* Thigh from Hip (6, -8) to Knee (38, -14) */}
        <path
          d="M 6 -12 L 38 -18 L 36 -10 L 6 -4 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Shin & Foot from Knee (38, -14) to Ankle/Foot (68, -24) */}
        <path
          d="M 36 -18 L 68 -28 L 66 -20 L 36 -10 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <polygon points="68,-28 76,-32 78,-26 66,-20" fill="#11131A" />
      </g>

      {/* 3. REAR ARM (Left Arm resting across torso or hammock edge) */}
      <g className="hammock-back-arm" opacity="0.9">
        <path
          d="M -30 -16 L -10 -14 L -8 -8 L -30 -10 Z"
          fill={palette.secondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <path
          d="M -10 -14 L -6 -20 L -2 -16 L -8 -8 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="4.5" ry="3.5" fill={handColor} />
      </g>

      {/* 4. MAIN TORSO (Curving down naturally in hammock belly) */}
      <g className="hammock-torso">
        <path
          d="M -36 -18 
             C -20 -18, -4 -12, 10 -6 
             L 10 4 
             C -4 2, -20 -4, -36 -6 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume details */}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path d="M -32 -17 L 6 -5" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,3" />
        )}
        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -32 -17 C -12 -22, 12 -14, 30 -6 L 22 2 C 8 -4, -10 -10, -32 -8 Z"
            fill={palette.primary}
            opacity="0.9"
          />
        )}
      </g>

      {/* 5. FRONT LEG (Right Leg curved upward) */}
      <g className="hammock-front-leg">
        {/* Front Thigh from Hip (10, -4) to Knee (42, -18) */}
        <path
          d="M 8 -8 L 42 -22 L 40 -12 L 8 2 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="41" cy="-17" rx="5" ry="4" fill={palette.pantsPrimary} />
        {/* Front Shin from Knee (42, -18) to Foot (74, -28) */}
        <path
          d="M 40 -22 L 74 -32 L 72 -24 L 38 -12 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Front Foot pointing relaxed upward along the hammock rising end */}
        <polygon points="74,-32 84,-36 86,-30 72,-24" fill="#181512" />
      </g>

      {/* 6. FRONT ARM (Right Arm folded gently over chest / stomach) */}
      <g className="hammock-front-arm">
        {/* Shoulder (-30, -14) to Elbow (-2, -8) */}
        <path
          d="M -32 -16 L -2 -10 L -4 -2 L -32 -8 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Elbow (-2, -8) to Hand socket */}
        <path
          d={`M -2 -10 L ${handSockets.right.x} ${handSockets.right.y - 2} L ${handSockets.right.x + 2} ${handSockets.right.y + 4} L 0 -2 Z`}
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5" ry="3.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 7. NECK & HEAD (Resting on Pillow at X = -52, Y = -26) */}
      {!isHeadless && (
        <g id="hammock-head-group">
          {/* Neck */}
          <path d="M -36 -18 L -46 -24 L -44 -18 L -36 -12 Z" fill={appearance.skinShadow} />
          {/* Head tilted resting naturally in hammock */}
          <g transform={`translate(${headPos.x}, ${headPos.y})`}>
            {/* Hair */}
            {base === "female_adult" && (
              <path
                d="M 10 4 C -6 2, -24 -4, -32 -8 C -26 8, -12 18, 5 18 Z"
                fill={appearance.hair}
              />
            )}
            {base === "male_adult" && (
              <path
                d="M 12 -4 C 4 -16, -10 -18, -20 -10 C -16 -2, -8 4, 6 6 Z"
                fill={appearance.hair}
              />
            )}
            <g transform="rotate(-72)">
              <ellipse
                cx="0"
                cy="0"
                rx={isChild ? "18" : isElder ? "17" : "19"}
                ry={isChild ? "17" : isElder ? "18" : "18"}
                fill={appearance.skin}
                stroke={appearance.outline}
                strokeWidth="1.5"
              />
              {isElder && (
                <g stroke="#3A2E24" strokeWidth="0.9" fill="none" opacity="0.65">
                  <path d="M -8 -6 C -4 -4, 4 -4, 8 -6" />
                  <path d="M -6 6 C -2 8, 4 8, 8 6" />
                </g>
              )}
              <FaceRig face={face} facialAction={facialAction} />
            </g>
          </g>
        </g>
      )}

      {/* 8. FRONT MESH OVERLAY: The front edge of the hammock wrapping softly over torso/legs below face */}
      <path
        d="M -78 -24 Q 0 8 80 -34"
        stroke="#2E4A3B"
        strokeWidth="3.2"
        fill="none"
        opacity="0.85"
      />
      <path
        d="M -76 -22 Q 0 6 78 -32"
        stroke="#16261E"
        strokeWidth="1.2"
        fill="none"
        opacity="0.75"
      />

      {/* Socket debug indicators */}
      {showSockets && (
        <g className="debug-sockets" pointerEvents="none">
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="3" fill="#3B82F6" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="3" fill="#10B981" />
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * 1. LYING GROUND HORIZONTAL 2D RIG (TƯ THẾ NẰM SÕNG SOÀI / GỤC NGÃ TRÊN ĐẤT)
 * =========================================================
 * Flat profile view on the ground WITHOUT pillow.
 * Used for knocked out, exhausted collapsed state, or corpse sprawled on the ground/floor.
 */
interface LyingGroundRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  shoulderItem?: ShoulderItemId;
  headItem?: HeadItemId;
  legItem?: LegItemId;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const LyingGroundRig: React.FC<LyingGroundRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  headItem = "none",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isSkeletal = base === "skeletal_emaciated";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head center directly on ground line (NO PILLOW)
  const headPos = { x: -62, y: -13 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-lying-ground"
    >
      {/* 1. SURFACE CONTACT SHADOW DIRECTLY UNDER FLAT BODY */}
      <ellipse cx="16" cy="-1.5" rx="108" ry="4.5" fill="#000000" opacity="0.65" />
      <ellipse cx="-40" cy="-1" rx="46" ry="3.5" fill="#000000" opacity="0.5" />
      {/* Cold damp / subtle dirt stain puddle on ground */}
      <ellipse cx="-10" cy="-1" rx="80" ry="3" fill="#140E0E" opacity="0.35" />

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="15"
          cy="-16"
          rx="110"
          ry="28"
          fill="url(#ghost-aura-grad)"
          opacity="0.35"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="15" cy="-16" rx="112" ry="26" fill="#000000" />
        </g>
      )}

      {/* 2. REAR LEG (Left Leg - flat on the ground) */}
      <g className="lie-ground-back-leg" opacity="0.88">
        <path
          d="M 18 -15 L 62 -11 L 60 -4 L 18 -6 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <path
          d="M 60 -11 L 98 -8 L 96 -2 L 60 -4 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Foot limp along floor */}
        <polygon points="98,-8 108,-10 110,-6 96,-2" fill="#11131A" />
      </g>

      {/* 3. REAR ARM (Left Arm - sprawled limp) */}
      <g className="lie-ground-back-arm" opacity="0.88">
        <path
          d="M -34 -16 L -10 -11 L -12 -6 L -34 -11 Z"
          fill={palette.secondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <path
          d="M -10 -11 L -16 -6 L -14 -2 L -8 -7 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5" ry="3.5" fill={handColor} />
      </g>

      {/* 4. MAIN TORSO (Flat low profile on ground) */}
      <g className="lie-ground-torso">
        <path
          d="M -38 -18 
             C -25 -22, -5 -21, 20 -14 
             L 22 -3 
             C -5 -3, -25 -3, -38 -5 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume Details */}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <g>
            <path d="M -34 -17 L 14 -10" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,3" />
            <rect x="-4" y="-10" width="7" height="6" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          </g>
        )}

        {costume === "outfit_modern_casual" && (
          <g>
            <line x1="-36" y1="-17" x2="16" y2="-11" stroke="#334155" strokeWidth="1.5" />
            <circle cx="-32" cy="-15" r="1.5" fill="#E2E8F0" />
          </g>
        )}

        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -34 -17 C -10 -23, 20 -18, 48 -10 L 38 -3 C 15 -8, -10 -8, -34 -8 Z"
            fill={palette.primary}
            opacity="0.9"
          />
        )}

        {costume === "outfit_patient_gown" && (
          <line x1="-28" y1="-18" x2="12" y2="-11" stroke={palette.secondary} strokeWidth="1.8" />
        )}

        {isSkeletal && (
          <g opacity="0.6">
            <line x1="-22" y1="-19" x2="-22" y2="-7" stroke={appearance.outline} strokeWidth="1.5" />
            <line x1="-10" y1="-20" x2="-10" y2="-6" stroke={appearance.outline} strokeWidth="1.5" />
            <line x1="2" y1="-18" x2="2" y2="-5" stroke={appearance.outline} strokeWidth="1.5" />
          </g>
        )}
      </g>

      {/* 5. FRONT LEG (Right Leg - sprawled forward) */}
      <g className="lie-ground-front-leg">
        <path
          d="M 18 -16 L 66 -13 L 64 -5 L 18 -7 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <path
          d="M 64 -13 L 102 -9 L 100 -3 L 64 -5 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <polygon points="102,-9 112,-11 114,-7 100,-3" fill="#181512" />
        {costume === "outfit_modern_casual" && (
          <line x1="102" y1="-8" x2="112" y2="-10" stroke={palette.accent} strokeWidth="1.6" strokeLinecap="round" />
        )}
      </g>

      {/* 6. FRONT ARM (Right Arm - resting limp across torso onto dirt) */}
      <g className="lie-ground-front-arm">
        <path
          d="M -30 -18 L -6 -13 L -8 -7 L -30 -11 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <path
          d="M -6 -13 L 24 -9 L 26 -4 L -6 -8 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5.5" ry="3.8" fill={handColor} />
        {/* Attached prop if holding item */}
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 7. NECK & HEAD & FACE (Resting directly on the ground at X = -62, Y = -13) */}
      {isHeadless ? (
        <g transform="translate(-50, -10)">
          <ellipse cx="0" cy="0" rx="6" ry="7" fill="#7F1D1D" />
          <path d="M 0 0 C -6 2, -12 4, -18 5" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="lie-ground-head-group" transform={`translate(${headPos.x}, ${headPos.y})`}>
          <path
            d="M 16 2 L 6 0 L 8 9 L 18 10 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Hair splaying out onto cold floor/dirt */}
          {base === "female_adult" && (
            <g className="lie-female-hair">
              <path
                d="M 10 3 C -8 1, -26 -3, -34 -5 C -28 7, -12 16, 5 15 Z"
                fill={appearance.hair}
              />
              <path
                d="M 12 -7 C -4 -11, -20 -13, -30 -11 C -22 -5, -8 1, 8 2 Z"
                fill={appearance.hair}
              />
            </g>
          )}

          {base === "male_adult" && (
            <path
              d="M 12 -4 C 4 -14, -10 -15, -20 -8 C -16 -2, -8 4, 6 6 Z"
              fill={appearance.hair}
            />
          )}

          {base === "creepy_child" && (
            <path
              d="M 10 -4 C 2 -14, -12 -14, -18 -6 C -14 -1, -6 4, 4 5 Z"
              fill={appearance.hair}
            />
          )}

          <g transform="rotate(-82)">
            {/* Head Ellipse */}
            <ellipse
              cx="0"
              cy="0"
              rx={isChild ? "18" : isElder ? "17" : "19"}
              ry={isChild ? "17" : isElder ? "18" : "18"}
              fill={appearance.skin}
              stroke={appearance.outline}
              strokeWidth="1.5"
            />

            {isElder && (
              <g stroke="#3A2E24" strokeWidth="0.9" fill="none" opacity="0.65">
                <path d="M -8 -6 C -4 -4, 4 -4, 8 -6" />
                <path d="M -6 6 C -2 8, 4 8, 8 6" />
              </g>
            )}

            {/* White Funeral Mourning Headband */}
            {costume === "outfit_funeral_white" && (
              <g className="lie-funeral-headband">
                <path d="M -16 -4 Q 0 -6 16 -4 L 15 2 Q 0 0 -15 2 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
                <path d="M -15 -2 Q -24 5 -20 16 L -17 15 Q -20 6 -13 -2 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.9" />
              </g>
            )}

            {/* Face Expression Rig */}
            <FaceRig face={face} facialAction={facialAction} />
          </g>
        </g>
      )}

      {/* Head Item */}
      {!isHeadless && <HeadItemRenderer itemId={headItem} headPos={headPos} />}

      {/* 8. DEBUG SOCKETS & GIZMO OVERLAY */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <text x="10" y="-8" fill="#10B981" fontSize="10" fontFamily="monospace">Ground [0,0]</text>
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * 2. SWIMMING 2D WATER RIG (TƯ THẾ BƠI LỘI / RẼ NƯỚC SÔNG ĐẦM)
 * =========================================================
 * Water-level profile: lower body kicking underwater, upper torso gliding forward,
 * rhythmic stroke arms with ripples and froth.
 */
interface SwimmingRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  shoulderItem?: ShoulderItemId;
  headItem?: HeadItemId;
  legItem?: LegItemId;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const SwimmingRig: React.FC<SwimmingRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  headItem = "none",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head tilted forward, scanning the water
  const headPos = { x: 14, y: -62 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-swimming anim-water-bob"
    >
      {/* 1. UNDERWATER FLUID SUBMERSION WASH (Dark murky river water covering lower body) */}
      <g className="underwater-elements" opacity="0.75">
        {/* Rear Kicking Leg underwater */}
        <path
          d="M -22 -28 L -68 -18 L -94 -24 L -92 -29 L -66 -24 Z"
          fill={palette.pantsSecondary}
          opacity="0.6"
        />
        {/* Front Kicking Leg underwater */}
        <path
          d="M -20 -30 L -62 -36 L -88 -42 L -86 -46 L -60 -40 Z"
          fill={palette.pantsPrimary}
          opacity="0.75"
        />
        {/* Underwater water tint veil */}
        <path
          d="M -115 -28 Q 0 -36 115 -28 L 115 50 L -115 50 Z"
          fill="#031622"
          opacity="0.7"
        />
      </g>

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="0"
          cy="-35"
          rx="95"
          ry="32"
          fill="url(#ghost-aura-grad)"
          opacity="0.38"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="0" cy="-35" rx="98" ry="30" fill="#000000" />
        </g>
      )}

      {/* 2. REAR ARM (Left arm - paddling/sweeping backward through water) */}
      <g className="swimming-back-arm anim-swimming-arm" opacity="0.85">
        <path
          d="M -18 -36 C -38 -44, -58 -38, -74 -30 L -72 -24 C -56 -32, -38 -36, -18 -30 Z"
          fill={palette.secondary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5.5" ry="3.8" fill={handColor} />
      </g>

      {/* 3. MAIN TORSO (Angled forward, slicing water surface) */}
      <g className="swimming-torso">
        <path
          d="M -28 -34 
             C -12 -42, 10 -42, 28 -36 
             L 24 -18 
             C 6 -22, -12 -22, -26 -18 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume Details */}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path d="M -24 -36 L 20 -33" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,3" />
        )}

        {costume === "outfit_modern_casual" && (
          <line x1="-24" y1="-36" x2="22" y2="-33" stroke="#334155" strokeWidth="1.5" />
        )}
      </g>

      {/* 4. FRONT ARM (Right arm - outstretched forward cutting the water surface) */}
      <g className="swimming-front-arm">
        <path
          d="M 18 -36 C 38 -46, 56 -44, 76 -36 L 74 -30 C 56 -38, 38 -38, 16 -30 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="6" ry="4" fill={handColor} />
        {/* Attached prop (e.g. lantern held above water) */}
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 5. NECK & HEAD & FACE (Raised out of water at X = 14, Y = -62) */}
      {isHeadless ? (
        <g transform="translate(18, -48)">
          <ellipse cx="0" cy="0" rx="7" ry="6" fill="#7F1D1D" />
          <path d="M 0 0 C 4 8, 8 14, 12 18" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="swimming-head-group" transform={`translate(${headPos.x}, ${headPos.y}) rotate(8)`}>
          {/* Neck */}
          <path
            d="M -8 16 L 4 14 L 6 25 L -6 27 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Wet hair swept backward */}
          {base === "female_adult" && (
            <g className="swimming-female-hair">
              <path
                d="M -12 -4 C -28 6, -46 14, -60 22 C -48 10, -30 2, -10 -8 Z"
                fill={appearance.hair}
              />
              <path
                d="M -8 -8 C -24 -2, -42 6, -56 12 C -42 2, -26 -4, -6 -10 Z"
                fill={appearance.hair}
              />
            </g>
          )}

          {base === "male_adult" && (
            <path
              d="M -14 -4 C -22 2, -32 6, -40 8 C -30 2, -20 -2, -10 -8 Z"
              fill={appearance.hair}
            />
          )}

          {/* Head Ellipse */}
          <ellipse
            cx="0"
            cy="0"
            rx={isChild ? "18" : isElder ? "17" : "19"}
            ry={isChild ? "17" : isElder ? "18" : "18"}
            fill={appearance.skin}
            stroke={appearance.outline}
            strokeWidth="1.5"
          />

          {/* Face Expression Rig */}
          <FaceRig face={face} facialAction={facialAction} />
        </g>
      )}

      {/* Head Item (e.g. Conical Hat) */}
      {!isHeadless && <HeadItemRenderer itemId={headItem} headPos={headPos} />}

      {/* 6. WATER SURFACE DISTURBANCE & RIPPLES (Gợn sóng rẽ nước) */}
      <g className="swimming-water-ripples" pointerEvents="none">
        {/* Primary Expanding Ripple Ring */}
        <ellipse
          cx="0"
          cy="-28"
          rx="82"
          ry="14"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.6"
          opacity="0.45"
          className="anim-water-ripple"
        />
        {/* Secondary Ripple Ring */}
        <ellipse
          cx="6"
          cy="-28"
          rx="52"
          ry="9"
          fill="none"
          stroke="#7DD3FC"
          strokeWidth="1.2"
          opacity="0.55"
        />
        {/* Sharp Water Surface Horizon Line */}
        <path
          d="M -105 -28 Q -50 -35 0 -28 Q 50 -21 105 -28"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1.6"
          opacity="0.65"
        />
        {/* Water Froth & Foam Bubbles */}
        <circle cx="58" cy="-28" r="2.8" fill="#E2E8F0" opacity="0.8" />
        <circle cx="70" cy="-26" r="2" fill="#BAE6FD" opacity="0.75" />
        <circle cx="-68" cy="-26" r="2.2" fill="#BAE6FD" opacity="0.7" />
        <circle cx="-82" cy="-27" r="1.8" fill="#E2E8F0" opacity="0.6" />
      </g>

      {/* 7. DEBUG SOCKETS */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * 3. DROWNING 2D WATER RIG (TƯ THẾ CHẾT ĐUỐI / NGOI NGÓP CHỚI VỚI)
 * =========================================================
 * Frantic struggling posture: head tilted far back gasping for breath,
 * arms flailing high above turbulent swirling water with bursting bubbles.
 */
interface DrowningRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  shoulderItem?: ShoulderItemId;
  headItem?: HeadItemId;
  legItem?: LegItemId;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const DrowningRig: React.FC<DrowningRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  headItem = "none",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head tilted far back, gasping in horror
  const headPos = { x: 0, y: -48 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-drowning anim-drowning-body"
    >
      {/* 1. DEEP SUBMERGED BODY (Shadow sinking into the murky abyss) */}
      <g className="drowning-underwater" opacity="0.85">
        <path
          d="M -22 -28 L -16 35 L 16 35 L 22 -28 Z"
          fill="#020810"
          opacity="0.8"
        />
        {/* Dark water abyss circle */}
        <ellipse cx="0" cy="-25" rx="85" ry="18" fill="#03161C" opacity="0.85" />
      </g>

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="0"
          cy="-30"
          rx="88"
          ry="30"
          fill="url(#ghost-aura-grad)"
          opacity="0.38"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="0" cy="-30" rx="90" ry="28" fill="#000000" />
        </g>
      )}

      {/* 2. SUBMERGED TORSO TOP */}
      <g className="drowning-torso">
        <path
          d="M -22 -32 C -12 -36, 12 -36, 22 -32 L 20 -15 C 8 -18, -8 -18, -20 -15 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />
      </g>

      {/* 3. DESPERATE FLAILING ARMS REACHING OUT OF WATER */}
      <g className="drowning-arms anim-drowning-arms">
        {/* LEFT ARM: Reaching high left with clawing fingers */}
        <g className="flail-left-arm">
          <path
            d="M -16 -28 C -22 -65, -34 -102, -28 -135 L -20 -134 C -26 -102, -15 -65, -10 -28 Z"
            fill={sleeveColor}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Splayed trembling fingers reaching toward the sky */}
          <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5.5" ry="4" fill={handColor} />
          <polygon points="-28,-135 -36,-148 -30,-142" fill={handColor} />
          <polygon points="-25,-136 -28,-151 -21,-141" fill={handColor} />
          <polygon points="-21,-134 -20,-149 -16,-140" fill={handColor} />
        </g>

        {/* RIGHT ARM: Reaching high right in frantic distress */}
        <g className="flail-right-arm">
          <path
            d="M 14 -28 C 18 -68, 28 -108, 24 -142 L 32 -141 C 36 -108, 26 -68, 20 -28 Z"
            fill={sleeveColor}
            stroke={appearance.outline}
            strokeWidth="1"
          />
          {/* Splayed fingers */}
          <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5.5" ry="4" fill={handColor} />
          <polygon points="24,-142 20,-156 26,-148" fill={handColor} />
          <polygon points="28,-141 34,-155 32,-146" fill={handColor} />
          <polygon points="31,-139 39,-150 36,-142" fill={handColor} />

          {/* Attached prop if holding something */}
          <AttachedProp socket={activeSocket} itemId={heldItem} />
        </g>
      </g>

      {/* 4. NECK & HEAD & FACE (Submerged to chin, gasping for air) */}
      {isHeadless ? (
        <g transform="translate(0, -32)">
          <ellipse cx="0" cy="0" rx="7" ry="5" fill="#7F1D1D" />
          <path d="M 0 0 C 0 8, 4 14, 6 20" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="drowning-head-group" transform={`translate(${headPos.x}, ${headPos.y}) rotate(-14)`}>
          {/* Neck */}
          <path
            d="M -6 14 L 6 14 L 5 24 L -5 24 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Wet hair clinging and dripping */}
          {base === "female_adult" && (
            <g className="drowning-female-hair">
              <path
                d="M -14 0 C -20 12, -22 24, -20 32 C -16 22, -12 12, -8 0 Z"
                fill={appearance.hair}
              />
              <path
                d="M 12 0 C 18 12, 22 24, 22 32 C 16 22, 12 12, 8 0 Z"
                fill={appearance.hair}
              />
            </g>
          )}

          {/* Head Ellipse */}
          <ellipse
            cx="0"
            cy="0"
            rx={isChild ? "18" : isElder ? "17" : "19"}
            ry={isChild ? "17" : isElder ? "18" : "18"}
            fill={appearance.skin}
            stroke={appearance.outline}
            strokeWidth="1.5"
          />

          {/* Face Expression Rig */}
          <FaceRig face={face} facialAction={facialAction} />
        </g>
      )}

      {/* Head Item */}
      {!isHeadless && <HeadItemRenderer itemId={headItem} headPos={headPos} />}

      {/* 5. TURBULENT WATER DISTURBANCES & CHURNING FOAM */}
      <g className="drowning-water-effects" pointerEvents="none">
        {/* Water Surface Cutting Edge */}
        <path
          d="M -80 -25 Q -40 -32 0 -25 Q 40 -18 80 -25"
          fill="none"
          stroke="#E0F2FE"
          strokeWidth="2"
          opacity="0.8"
        />

        {/* Bursting / Rising Water Bubbles */}
        <circle cx="-16" cy="-35" r="3.5" fill="#BAE6FD" opacity="0.85" className="anim-bubble-rise" />
        <circle cx="18" cy="-38" r="2.8" fill="#E0F2FE" opacity="0.8" className="anim-bubble-rise" />
        <circle cx="-5" cy="-48" r="2.2" fill="#FFFFFF" opacity="0.9" className="anim-bubble-rise" />
        <circle cx="8" cy="-32" r="3.6" fill="#BAE6FD" opacity="0.75" className="anim-bubble-rise" />
        <circle cx="-28" cy="-30" r="2" fill="#E0F2FE" opacity="0.7" className="anim-bubble-rise" />
        <circle cx="28" cy="-30" r="2.4" fill="#BAE6FD" opacity="0.7" className="anim-bubble-rise" />

        {/* Splashing Droplets */}
        <circle cx="-32" cy="-90" r="1.8" fill="#E0F2FE" opacity="0.75" />
        <circle cx="-22" cy="-110" r="1.5" fill="#BAE6FD" opacity="0.7" />
        <circle cx="28" cy="-100" r="1.8" fill="#E0F2FE" opacity="0.75" />
        <circle cx="34" cy="-120" r="1.4" fill="#BAE6FD" opacity="0.7" />
      </g>

      {/* 6. DEBUG SOCKETS */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
        </g>
      )}
    </g>
  );
};

/**
 * =========================================================
 * 4. FLOATING CORPSE 2D WATER RIG (TƯ THẾ XÁC CHẾT TRÔI SÔNG / TRÔI NỔI LỜ ĐỜ)
 * =========================================================
 * Lifeless body floating gently on water surface: soft horizontal drift,
 * limp submerged limbs, hair spreading freely like weed in current.
 */
interface FloatingCorpseRigProps {
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  scale: number;
  flip: number;
  opacity: number;
  heldItem?: HeldItemId;
  heldHand?: HeldHand;
  shoulderItem?: ShoulderItemId;
  headItem?: HeadItemId;
  legItem?: LegItemId;
  showSockets?: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  handSockets: { left: HandSocketPoint; right: HandSocketPoint };
}

const FloatingCorpseRig: React.FC<FloatingCorpseRigProps> = ({
  id,
  base,
  costume,
  face,
  facialAction,
  scale,
  flip,
  opacity,
  heldItem = "none",
  heldHand = "right",
  headItem = "none",
  showSockets = false,
  palette,
  appearance,
  handSockets,
}) => {
  const isGhost = base === "ghost_wraith";
  const isDemon = base === "demon_shadow";
  const isChild = base === "creepy_child";
  const isElder = base === "elder_hunched";
  const isHeadless = face === "face_headless";

  const sleeveColor = costume === "outfit_child_pajamas" ? appearance.skin : palette.sleeve;
  const handColor = appearance.skin;
  const activeSocket = heldHand === "left" ? handSockets.left : handSockets.right;

  // Head resting back limply in water
  const headPos = { x: -56, y: -16 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale})`}
      opacity={isGhost ? Math.min(opacity, 0.88) : opacity}
      className="character-rig rig-floating-corpse anim-corpse-drift"
    >
      {/* 1. UNDERWATER LIMP LIMBS TRAILING IN CURRENT */}
      <g className="corpse-submerged-limbs" opacity="0.75">
        {/* Limp Rear Leg trailing downward */}
        <path
          d="M 14 -14 C 32 -6, 48 14, 58 35 L 52 38 C 42 18, 28 -2, 10 -10 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Limp Front Leg trailing downward */}
        <path
          d="M 18 -16 C 38 -8, 56 12, 68 32 L 62 35 C 50 16, 34 -4, 14 -12 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Limp Rear Arm trailing down */}
        <path
          d="M -22 -14 C -20 4, -16 20, -18 32 L -14 31 C -12 20, -16 4, -18 -14 Z"
          fill={palette.secondary}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
      </g>

      {/* Ghost aura glow */}
      {isGhost && (
        <ellipse
          cx="0"
          cy="-18"
          rx="105"
          ry="32"
          fill="url(#ghost-aura-grad)"
          opacity="0.38"
          className="anim-pulse-slow"
        />
      )}

      {/* Demon dark smoky shadow aura */}
      {isDemon && (
        <g opacity="0.35" filter="url(#ghost-blur)">
          <ellipse cx="0" cy="-18" rx="108" ry="30" fill="#000000" />
        </g>
      )}

      {/* 2. FLOATING HORIZONTAL TORSO */}
      <g className="corpse-torso">
        <path
          d="M -34 -18 
             C -18 -24, 8 -24, 24 -16 
             L 22 -6 
             C 6 -8, -18 -8, -34 -8 Z"
          fill={palette.primary}
          stroke={appearance.outline}
          strokeWidth="1.2"
        />

        {/* Costume Details */}
        {(costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") && (
          <path d="M -30 -18 L 18 -13" stroke={palette.trim} strokeWidth="1.2" strokeDasharray="3,3" />
        )}

        {costume === "outfit_flowing_ao_dai" && (
          <path
            d="M -32 -18 C -10 -24, 18 -18, 42 -10 L 32 -4 C 14 -8, -10 -8, -32 -8 Z"
            fill={palette.primary}
            opacity="0.85"
          />
        )}
      </g>

      {/* 3. FRONT ARM (Dangling limply into current) */}
      <g className="corpse-front-arm">
        <path
          d="M 12 -14 C 18 2, 22 18, 20 28 L 16 27 C 18 18, 14 2, 8 -14 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5" ry="3.5" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>

      {/* 4. NECK & HEAD & FACE (Resting back in water at X = -56, Y = -16) */}
      {isHeadless ? (
        <g transform="translate(-46, -12)">
          <ellipse cx="0" cy="0" rx="6" ry="6" fill="#7F1D1D" />
          <path d="M 0 0 C -6 4, -12 6, -18 8" stroke="#DC2626" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g className="corpse-head-group" transform={`translate(${headPos.x}, ${headPos.y}) rotate(-10)`}>
          {/* Neck */}
          <path
            d="M 14 2 L 4 0 L 6 9 L 16 10 Z"
            fill={appearance.skinShadow}
            stroke={appearance.outline}
            strokeWidth="0.8"
          />

          {/* Floating dark hair drifting on water surface */}
          <g className="corpse-floating-hair" opacity="0.9">
            <path
              d="M 10 2 C -8 -2, -26 -4, -38 -2 C -28 6, -12 12, 4 12 Z"
              fill={appearance.hair}
            />
            <path
              d="M 12 -6 C -6 -10, -22 -10, -34 -6 C -24 0, -10 2, 8 2 Z"
              fill={appearance.hair}
            />
            <path
              d="M -12 2 C -24 6, -36 12, -45 20 C -36 14, -24 8, -10 4 Z"
              fill={appearance.hair}
              opacity="0.8"
            />
          </g>

          {/* Head Ellipse */}
          <ellipse
            cx="0"
            cy="0"
            rx={isChild ? "18" : isElder ? "17" : "19"}
            ry={isChild ? "17" : isElder ? "18" : "18"}
            fill={appearance.skin}
            stroke={appearance.outline}
            strokeWidth="1.5"
          />

          {/* Face Expression Rig */}
          <FaceRig face={face} facialAction={facialAction} />
        </g>
      )}

      {/* Head Item */}
      {!isHeadless && <HeadItemRenderer itemId={headItem} headPos={headPos} />}

      {/* 5. GENTLE RIVER SURFACE WAKES & RIVER WEEDS */}
      <g className="corpse-water-surface" pointerEvents="none">
        {/* Soft Surface Ripple */}
        <ellipse
          cx="0"
          cy="-14"
          rx="90"
          ry="11"
          fill="none"
          stroke="#334155"
          strokeWidth="1.3"
          opacity="0.45"
        />
        <path
          d="M -100 -14 Q -50 -18 0 -14 Q 50 -10 100 -14"
          fill="none"
          stroke="#64748B"
          strokeWidth="1"
          opacity="0.5"
        />
        {/* Small riverweed / floating scum specks */}
        <ellipse cx="-20" cy="-14" rx="6" ry="2" fill="#14532D" opacity="0.6" />
        <ellipse cx="40" cy="-13" rx="5" ry="1.8" fill="#166534" opacity="0.55" />
      </g>

      {/* 6. DEBUG SOCKETS */}
      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
          <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4" fill="#A855F7" />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill="#22D3EE" />
        </g>
      )}
    </g>
  );
};

/**
 * RIDING MOTORBIKE RIG (Nhân vật ngồi lái trên xe máy, bánh xe quay & động cơ rung nhẹ theo currentTime)
 */
const RidingMotorbikeRig: React.FC<{
  id?: string;
  base: CharacterBaseId;
  costume: CostumeId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  headItem?: HeadItemId;
  scale: number;
  flip: number;
  opacity: number;
  showSockets: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  currentTime: number;
}> = ({
  id,
  base,
  face,
  facialAction,
  headItem = "none",
  scale,
  flip,
  opacity,
  showSockets,
  palette,
  appearance,
  currentTime,
}) => {
  const wheelSpin = (currentTime * 360 * 2.5) % 360;
  const engineVibY = Math.sin(currentTime * 35) * 0.7;
  const isHeadless = face === "face_headless";
  const headPos = { x: 10, y: -158 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale}) translate(0, ${engineVibY.toFixed(2)})`}
      opacity={opacity}
      className="character-rig rig-riding-motorbike"
    >
      <ellipse cx="0" cy="2" rx="78" ry="5" fill="#040406" opacity="0.8" />
      {/* Headlight beam */}
      <polygon points="56,-86 240,-135 240,-20 56,-80" fill="#FEF08A" opacity="0.16" />

      {/* Spinning Rear & Front Wheels */}
      {[-44, 48].map((wx) => (
        <g key={wx} transform={`translate(${wx}, -23) rotate(${wheelSpin.toFixed(1)})`}>
          <circle cx="0" cy="0" r="22" fill="none" stroke="#090A0D" strokeWidth="6" />
          <circle cx="0" cy="0" r="16" fill="none" stroke="#334155" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="4" fill="#475569" />
          <line x1="-15" y1="0" x2="15" y2="0" stroke="#475569" strokeWidth="1.4" />
          <line x1="0" y1="-15" x2="0" y2="15" stroke="#475569" strokeWidth="1.4" />
        </g>
      ))}

      {/* Motorbike Frame */}
      <path d="M -58 -22 L -10 -20 L 4 -28 L -12 -32 Z" fill="#1E293B" stroke="#475569" strokeWidth="1" />
      <path d="M -60 -44 Q -42 -58 -18 -58 L 22 -55 L 36 -86 L 50 -83 L 36 -38 L -16 -34 Z" fill="#090A0D" stroke="#27272A" strokeWidth="1.5" />
      <path d="M -46 -59 Q -18 -64 12 -58 L 8 -51 L -44 -52 Z" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />
      <line x1="42" y1="-82" x2="50" y2="-23" stroke="#334155" strokeWidth="4" strokeLinecap="round" />

      {/* Rider Legs seated on motorbike & footpeg */}
      <path d="M -18 -62 L 6 -50 L 8 -26 L -4 -26 L -6 -42 L -22 -54 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
      <ellipse cx="7" cy="-24" rx="8" ry="3.5" fill="#181512" />

      {/* Rider Torso leaning slightly forward */}
      <path
        d="M -24 -60 C -22 -92, -16 -122, -6 -136 L 16 -132 C 12 -114, 4 -88, -6 -58 Z"
        fill={palette.primary}
        stroke={appearance.outline}
        strokeWidth="1.2"
      />

      {/* Rider Arms reaching handlebars */}
      <path d="M 4 -128 L 24 -106 L 44 -94 L 40 -88 L 18 -100 L -2 -122 Z" fill={palette.sleeve} stroke={appearance.outline} strokeWidth="1" />
      <circle cx="44" cy="-91" r="4.8" fill={appearance.skin} />
      <path d="M 32 -88 L 44 -98 L 52 -94" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="-85" r="5" fill="#1E293B" stroke="#64748B" strokeWidth="1" />

      {/* Rider Neck, Head & Face */}
      {isHeadless ? (
        <g transform="translate(8, 52)">
          <SeveredNeckStump base={base} appearance={appearance} />
        </g>
      ) : (
        <g>
          <path d="M 0 -134 L 4 -146 L 14 -144 L 10 -130 Z" fill={appearance.skinShadow} />
          <g transform={`translate(${headPos.x}, ${headPos.y})`}>
            <ellipse cx="0" cy="0" rx="18" ry="20" fill={appearance.skin} stroke={appearance.outline} strokeWidth="1.2" />
            <FaceRig face={face} facialAction={facialAction} />
          </g>
          <HeadItemRenderer itemId={headItem} headPos={headPos} />
        </g>
      )}

      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
        </g>
      )}
    </g>
  );
};

/**
 * DRIVING CAR EXTERIOR RIG (Hành động lái xe hơi nhìn từ ngoài vào: thấy người lái cầm vô lăng qua kính xe)
 */
const DrivingCarRig: React.FC<{
  id?: string;
  base: CharacterBaseId;
  face: CharacterFaceId;
  facialAction?: FacialActionId;
  headItem?: HeadItemId;
  scale: number;
  flip: number;
  opacity: number;
  showSockets: boolean;
  palette: CostumePalette;
  appearance: BaseAppearance;
  currentTime: number;
}> = ({
  id,
  base,
  face,
  facialAction,
  headItem = "none",
  scale,
  flip,
  opacity,
  showSockets,
  palette,
  appearance,
  currentTime,
}) => {
  const wheelSpin = (currentTime * 360 * 2.2) % 360;
  const vibY = Math.sin(currentTime * 30) * 0.5;
  const isHeadless = face === "face_headless";
  const headPos = { x: 14, y: -96 };

  return (
    <g
      id={id ? `actor-${id}` : undefined}
      transform={`scale(${flip * scale}, ${scale}) translate(0, ${vibY.toFixed(2)})`}
      opacity={opacity}
      className="character-rig rig-driving-car"
    >
      <ellipse cx="0" cy="2" rx="185" ry="7" fill="#040406" opacity="0.85" />
      {/* Headlight beam */}
      <polygon points="168,-52 440,-120 440,10 168,-40" fill="#FEF08A" opacity="0.18" />

      {/* Rear dark cabin interior */}
      <path d="M -100 -72 L -58 -118 L 46 -118 L 94 -72 Z" fill="#11151D" />

      {/* Driver visible inside front side window */}
      <g className="car-driver-inside">
        {/* Driver torso */}
        <path d="M -2 -68 L 4 -90 L 22 -88 L 20 -68 Z" fill={palette.primary} />
        {/* Steering wheel silhouette & driver hands gripping it */}
        <line x1="38" y1="-70" x2="28" y2="-88" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <path d="M 16 -84 L 30 -84" stroke={palette.sleeve} strokeWidth="5" strokeLinecap="round" />
        <circle cx="31" cy="-84" r="3.5" fill={appearance.skin} />
        {/* Driver Head & Face */}
        {isHeadless ? (
          <g transform={`translate(${headPos.x}, ${headPos.y + 98}) scale(0.72)`}>
            <SeveredNeckStump base={base} appearance={appearance} />
          </g>
        ) : (
          <g>
            <g transform={`translate(${headPos.x}, ${headPos.y}) scale(0.75)`}>
              <ellipse cx="0" cy="0" rx="18" ry="20" fill={appearance.skin} stroke={appearance.outline} strokeWidth="1.2" />
              <FaceRig face={face} facialAction={facialAction} />
            </g>
            {headItem !== "none" && (
              <g transform={`translate(${headPos.x}, ${headPos.y}) scale(0.75) translate(${-headPos.x}, ${-headPos.y})`}>
                <HeadItemRenderer itemId={headItem} headPos={headPos} />
              </g>
            )}
          </g>
        )}
      </g>

      {/* Outer Car Body Frame & Semi-transparent Window Glass */}
      <path
        d="M -166 -26 L -164 -64 L -116 -72 L -62 -124 L 46 -124 L 106 -72 L 166 -58 L 172 -26 Z M -96 -74 L -4 -74 L -4 -116 L -56 -116 Z M 4 -74 L 92 -74 L 44 -116 L 4 -116 Z"
        fill="#0B0D12"
        fillRule="evenodd"
        stroke="#27272A"
        strokeWidth="2"
      />
      {/* Subtle window glass reflection */}
      <path d="M 4 -74 L 4 -116 L 44 -116 L 92 -74 Z" fill="#94A3B8" opacity="0.14" stroke="#475569" strokeWidth="1" />
      <path d="M -96 -74 L -56 -116 L -4 -116 L -4 -74 Z" fill="#64748B" opacity="0.16" stroke="#475569" strokeWidth="1" />

      {/* Headlight & Taillight */}
      <ellipse cx="168" cy="-46" rx="5" ry="6" fill="#FEF08A" opacity="0.9" />
      <rect x="-168" y="-54" width="6" height="12" rx="1" fill="#991B1B" opacity="0.88" />

      {/* Spinning Car Wheels */}
      {[-106, 108].map((wx) => (
        <g key={wx} transform={`translate(${wx}, -26) rotate(${wheelSpin.toFixed(1)})`}>
          <circle cx="0" cy="0" r="26" fill="#050507" stroke="#1E293B" strokeWidth="3" />
          <circle cx="0" cy="0" r="14" fill="#18181B" stroke="#475569" strokeWidth="1.5" />
          <line x1="-13" y1="0" x2="13" y2="0" stroke="#64748B" strokeWidth="1.5" />
          <line x1="0" y1="-13" x2="0" y2="13" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="4" fill="#94A3B8" />
        </g>
      ))}

      {showSockets && (
        <g className="rig-debug-gizmo" pointerEvents="none">
          <circle cx="0" cy="0" r="5" fill="#10B981" />
          <circle cx={headPos.x} cy={headPos.y} r="5" fill="#EF4444" />
        </g>
      )}
    </g>
  );
};
