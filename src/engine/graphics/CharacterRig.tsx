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
  if (pose === "pose_crawling") {
    return {
      left: { x: 14, y: -4, rot: 0 },
      right: { x: 86, y: -6, rot: 15 },
    };
  }
  if (pose === "pose_lying_down") {
    return {
      left: { x: -6, y: -22, rot: 0 },
      right: { x: 16, y: -22, rot: 0 },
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
  if (pose === "pose_pointing") {
    return {
      left: { x: -19, y: -96, rot: 0 },
      right: { x: 96, y: -178, rot: 85 },
    };
  }
  if (pose === "pose_covering_face") {
    return {
      left: { x: -8, y: -216, rot: -15 },
      right: { x: 14, y: -216, rot: 15 },
    };
  }
  if (pose === "pose_praying") {
    return {
      left: { x: 24, y: -162, rot: -10 },
      right: { x: 28, y: -162, rot: -10 },
    };
  }
  if (pose === "pose_beckoning") {
    return {
      left: { x: -19, y: -96, rot: 0 },
      right: { x: 54, y: -192, rot: -20 },
    };
  }
  if (pose === "pose_arms_crossed") {
    return {
      left: { x: 16, y: -146, rot: 0 },
      right: { x: -16, y: -146, rot: 0 },
    };
  }
  if (pose === "pose_hand_on_chin") {
    return {
      left: { x: 10, y: -146, rot: 0 },
      right: { x: 6, y: -214, rot: -15 },
    };
  }
  if (pose === "pose_hands_in_pockets") {
    return {
      left: { x: -14, y: -102, rot: 0 },
      right: { x: 14, y: -102, rot: 0 },
    };
  }
  if (pose === "pose_defensive_push") {
    return {
      left: { x: 48, y: -172, rot: 0 },
      right: { x: 58, y: -164, rot: 0 },
    };
  }
  if (pose === "pose_phone_to_ear") {
    return {
      left: { x: -19, y: -96, rot: 0 },
      right: { x: 18, y: -228, rot: -15 },
    };
  }
  if (pose === "pose_clutching_chest") {
    return {
      left: { x: -18, y: -102, rot: 0 },
      right: { x: 4, y: -162, rot: 0 },
    };
  }
  if (pose === "pose_kneeling") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    return {
      left: hasItem && heldHand === "left" ? { x: 32, y: -140, rot: 0 } : { x: 18, y: -148, rot: -10 },
      right: hasItem && heldHand === "right" ? { x: 36, y: -140, rot: 0 } : { x: 24, y: -148, rot: -10 },
    };
  }
  if (pose === "pose_running") {
    return {
      left: { x: -48, y: -124, rot: -28 },
      right: { x: 52, y: -136, rot: 25 },
    };
  }
  if (pose === "pose_crouching") {
    const hasItem = Boolean(heldItem && heldItem !== "none");
    return {
      left: hasItem && heldHand === "left" ? { x: 32, y: -120, rot: 0 } : { x: 10, y: -108, rot: 0 },
      right: hasItem && heldHand === "right" ? { x: 36, y: -120, rot: 0 } : { x: 22, y: -108, rot: 0 },
    };
  }
  if (pose === "pose_limping") {
    return {
      left: { x: -30, y: -94, rot: -8 },
      right: { x: 34, y: -106, rot: 12 },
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
  if (pose === "pose_sitting_twisted_legs" || (pose as string) === "pose_twisted_legs_floating") poseClass = "rig-twisted-legs";
  if (pose === "pose_running") poseClass = "rig-running";
  if (pose === "pose_limping") poseClass = "rig-limping";
  if (pose === "pose_kneeling") poseClass = "rig-kneeling";
  if (pose === "pose_crouching") poseClass = "rig-crouching";

  const upperBodyYOffset = pose === "pose_kneeling" ? 44 : pose === "pose_crouching" ? 48 : 0;
  const upperBodyTilt = pose === "pose_kneeling" ? 5 : pose === "pose_crouching" ? 8 : pose === "pose_limping" ? 4 : 0;
  const upperBodyTransform =
    upperBodyYOffset !== 0 || upperBodyTilt !== 0
      ? `translate(0, ${upperBodyYOffset}) rotate(${upperBodyTilt}, 0, -90)`
      : undefined;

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
          />
        )}
        {legItem === "leg_rubber_rain_boots" && !isGhost && (
          <g className="rig-leg-rain-boots">
            <rect x="-17" y="-36" width="12" height="36" rx="2" fill="#09090B" stroke="#334155" strokeWidth="1" />
            <rect x="5" y="-36" width="12" height="36" rx="2" fill="#09090B" stroke="#334155" strokeWidth="1" />
            <line x1="-15" y1="-28" x2="-7" y2="-28" stroke="#475569" strokeWidth="1.2" />
            <line x1="7" y1="-28" x2="15" y2="-28" stroke="#475569" strokeWidth="1.2" />
          </g>
        )}
      </g>

      <g transform={upperBodyTransform}>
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
        {/* Modular Shoulder Item: Waterproof Crossbody Bag */}
        {shoulderItem === "shoulder_waterproof_crossbody_bag" && (
          <g className="rig-shoulder-crossbody-bag">
            <line x1="-18" y1="-186" x2="20" y2="-112" stroke="#09090B" strokeWidth="4.5" />
            <rect x="6" y="-128" width="22" height="18" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
            <line x1="8" y1="-120" x2="26" y2="-120" stroke="#64748B" strokeWidth="1.2" />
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
        />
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

          {/* Modular Headgear Items */}
          {headItem === "head_old_helmet" && (
            <g className="rig-head-old-helmet">
              <path d="M -25 -6 C -25 -32, 25 -32, 25 -6 Z" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
              <rect x="-26" y="-8" width="52" height="5" rx="2" fill="#0F172A" />
              <path d="M -14 14 Q 0 25 14 14" fill="none" stroke="#334155" strokeWidth="2" />
            </g>
          )}
          {headItem === "head_yellow_hardhat" && (
            <g className="rig-head-yellow-hardhat">
              <path d="M -24 -8 C -24 -34, 24 -34, 24 -8 Z" fill="#CA8A04" stroke="#713F12" strokeWidth="1.4" />
              <rect x="-28" y="-10" width="56" height="5" rx="2" fill="#EAB308" stroke="#713F12" strokeWidth="1" />
              <line x1="0" y1="-29" x2="0" y2="-10" stroke="#FEF08A" strokeWidth="2" opacity="0.6" />
            </g>
          )}
          {headItem === "head_police_cap" && (
            <g className="rig-head-police-cap">
              <path d="M -23 -8 L -26 -24 Q 0 -30 26 -24 L 23 -8 Z" fill="#1B2E26" stroke="#334155" strokeWidth="1.3" />
              <path d="M -22 -8 L 30 -6 Q 24 -2 10 -4 L -22 -6 Z" fill="#090D0B" />
              <circle cx="0" cy="-18" r="3" fill="#D4AF37" opacity="0.8" />
            </g>
          )}
        </g>
      )}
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

    case "outfit_port_guard_windbreaker":
      return (
        <g className="costume-port-guard-windbreaker">
          <path d="M -23 -188 L 23 -188 L 21 -86 L -21 -86 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.3" />
          <path d="M -10 -188 L 0 -174 L 10 -188 Z" fill={palette.secondary} />
          <line x1="0" y1="-174" x2="0" y2="-86" stroke={palette.accent} strokeWidth="1.2" />
          <rect x="-17" y="-122" width="12" height="14" rx="1.5" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
          <rect x="5" y="-122" width="12" height="14" rx="1.5" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.9" />
        </g>
      );

    case "outfit_torn_blue_raincoat":
      return (
        <g className="costume-torn-blue-raincoat">
          <path d="M -25 -188 L 25 -188 L 27 -78 L 12 -90 L 0 -76 L -14 -92 L -26 -74 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.3" opacity="0.92" />
          <line x1="0" y1="-186" x2="0" y2="-84" stroke={palette.secondary} strokeWidth="1.6" />
        </g>
      );

    case "outfit_dark_long_raincoat":
      return (
        <g className="costume-dark-long-raincoat">
          <path d="M -26 -190 L 26 -190 L 24 -38 L -24 -38 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.4" />
          <path d="M -12 -190 L 0 -168 L 12 -190" fill="none" stroke={palette.accent} strokeWidth="1.4" />
          <line x1="0" y1="-168" x2="0" y2="-38" stroke={palette.secondary} strokeWidth="1.5" />
        </g>
      );

    case "outfit_senior_customs_suit":
      return (
        <g className="costume-senior-customs-suit">
          <path d="M -23 -188 L 23 -188 L 20 -88 L -20 -88 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.2" />
          <polygon points="-9,-188 0,-152 9,-188" fill="#E2E8F0" />
          <line x1="0" y1="-182" x2="0" y2="-154" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="11" cy="-164" r="2" fill={palette.trim} />
        </g>
      );

    case "outfit_grey_tshirt_work_pants":
      return (
        <g className="costume-grey-tshirt-work-pants">
          <path d="M -22 -186 L 22 -186 L 19 -92 L -19 -92 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.2" />
          <path d="M -8 -186 Q 0 -177 8 -186" fill="none" stroke={palette.secondary} strokeWidth="1.8" />
        </g>
      );

    case "outfit_reflective_vest_rain_gear":
      return (
        <g className="costume-reflective-vest-rain-gear">
          <path d="M -23 -188 L 23 -188 L 21 -88 L -21 -88 Z" fill={palette.secondary} />
          <path d="M -20 -184 L 20 -184 L 19 -108 L -19 -108 Z" fill={palette.primary} opacity="0.9" />
          <rect x="-20" y="-142" width="40" height="6" fill={palette.accent} opacity="0.92" />
          <rect x="-20" y="-124" width="40" height="6" fill={palette.accent} opacity="0.92" />
        </g>
      );

    case "outfit_mototaxi_jacket_raincoat":
      return (
        <g className="costume-mototaxi-jacket-raincoat">
          <path d="M -24 -188 L 24 -188 L 22 -84 L -22 -84 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.2" />
          <line x1="-18" y1="-156" x2="18" y2="-156" stroke={palette.accent} strokeWidth="1.5" opacity="0.7" />
        </g>
      );

    case "outfit_port_blue_uniform":
      return (
        <g className="costume-port-blue-uniform">
          <path d="M -22 -188 L 22 -188 L 20 -88 L -20 -88 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.2" />
          <rect x="-19" y="-154" width="38" height="5" fill={palette.accent} opacity="0.8" />
        </g>
      );

    case "outfit_dark_inspector_coat":
      return (
        <g className="costume-dark-inspector-coat">
          <path d="M -23 -188 L 23 -188 L 21 -74 L -21 -74 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.3" />
          <polygon points="-8,-188 0,-158 8,-188" fill={palette.accent} />
        </g>
      );

    case "outfit_police_rain_uniform":
      return (
        <g className="costume-police-rain-uniform">
          <path d="M -24 -188 L 24 -188 L 22 -68 L -22 -68 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.3" />
          {/* Epaulettes */}
          <rect x="-24" y="-190" width="11" height="4" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <rect x="13" y="-190" width="11" height="4" rx="1" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          {/* Waist belt & vertical placket */}
          <line x1="0" y1="-186" x2="0" y2="-68" stroke={palette.secondary} strokeWidth="1.8" />
          <rect x="-22" y="-122" width="44" height="5" fill="#090D0B" />
        </g>
      );

    case "outfit_young_customs_shirt":
      return (
        <g className="costume-young-customs-shirt">
          {/* Crisp dark charcoal/navy dress shirt */}
          <path d="M -22 -188 L 22 -188 L 19 -90 L -19 -90 Z" fill={palette.primary} stroke={palette.trim} strokeWidth="1.2" />
          {/* Folded collar */}
          <polygon points="-10,-188 -2,-175 0,-188" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          <polygon points="10,-188 2,-175 0,-188" fill={palette.secondary} stroke={palette.trim} strokeWidth="0.8" />
          {/* Center button placket */}
          <line x1="0" y1="-175" x2="0" y2="-95" stroke={palette.trim} strokeWidth="1.1" />
          {[-164, -148, -132, -116].map((by, idx) => (
            <circle key={idx} cx="0" cy={by} r="1.4" fill={palette.accent} opacity="0.85" />
          ))}
          {/* Square-buckle belt */}
          <rect x="-19" y="-96" width="38" height="5.5" fill="#09090B" />
          <rect x="-4" y="-97" width="8" height="7" fill="none" stroke="#94A3B8" strokeWidth="1.4" />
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
}> = ({ costume, base, pose, palette, appearance }) => {
  const isWalking = pose === "pose_walking";
  const isShivering = pose === "pose_shivering";
  const isSitting = pose === "pose_sitting";
  const isSittingTwisted =
    pose === "pose_sitting_twisted_legs" ||
    (pose as string) === "pose_twisted_legs_floating";

  // New Leg Poses: Kneeling, Crouching, Running, Limping
  if (pose === "pose_kneeling") {
    return (
      <g className="rig-kneeling-legs">
        {/* Back leg thigh -> knee on ground -> folded shin */}
        <path
          d="M 4 -48 L 16 -6 L 4 -4 L -4 -44 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <path
          d="M 16 -6 L -14 -4 L -14 -11 L 10 -12 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        {/* Front leg thigh -> knee on ground -> folded shin */}
        <path
          d="M -10 -48 L 6 -4 L -6 -2 L -18 -44 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <path
          d="M 6 -4 L -26 -2 L -26 -10 L 0 -10 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="-28" cy="-4" rx="5" ry="3.5" fill="#181512" />
      </g>
    );
  }

  if (pose === "pose_crouching") {
    return (
      <g className="rig-crouching-legs">
        {/* Back leg bent sharply */}
        <path
          d="M 0 -46 L 28 -58 L 24 -44 L -2 -36 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <path
          d="M 28 -58 L 24 -4 L 14 -4 L 18 -48 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <ellipse cx="22" cy="-2" rx="7" ry="3" fill="#11131A" />
        {/* Front leg bent sharply */}
        <path
          d="M -14 -46 L 22 -60 L 18 -44 L -14 -32 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <path
          d="M 22 -60 L 16 -4 L 5 -4 L 12 -48 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="14" cy="-2" rx="8" ry="3.5" fill="#181512" />
      </g>
    );
  }

  if (pose === "pose_running") {
    return (
      <g className="anim-male-walk">
        {/* Back leg pushing off behind */}
        <path
          d="M -6 -92 L -28 -52 L -52 -12 L -40 -6 L -18 -48 L 4 -90 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <ellipse cx="-48" cy="-8" rx="8" ry="3.5" fill="#11131A" />
        {/* Front leg striding forward */}
        <path
          d="M -4 -92 L 32 -52 L 42 -6 L 29 -4 L 20 -48 L -14 -90 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="38" cy="-4" rx="8.5" ry="3.5" fill="#181512" />
      </g>
    );
  }

  if (pose === "pose_limping") {
    return (
      <g className="rig-limping-legs">
        {/* Dragged twisted back leg */}
        <path
          d="M -8 -90 L -24 -40 L -46 -4 L -35 -2 L -16 -38 L 0 -90 Z"
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <ellipse cx="-42" cy="-2" rx="7.5" ry="3" fill="#11131A" />
        {/* Front planted weight-bearing leg */}
        <path
          d="M 2 -90 L 14 -44 L 16 -4 L 5 -4 L 4 -44 L -6 -90 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        <ellipse cx="14" cy="-2" rx="8" ry="3.5" fill="#181512" />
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
        {/* Dark Hospital Scrub Trousers */}
        <line x1="-8" y1="-90" x2="-12" y2="-4" stroke={palette.pantsPrimary} strokeWidth="8" />
        <line x1="8" y1="-90" x2="12" y2="-4" stroke={palette.pantsSecondary} strokeWidth="8" />
        {/* Doctor Clogs / Shoes */}
        <ellipse cx="-13" cy="-2" rx="7" ry="3.5" fill="#0F172A" />
        <ellipse cx="13" cy="-2" rx="7" ry="3.5" fill="#0F172A" />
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
    return (
      <g className={isWalking ? "anim-male-walk" : isShivering ? "anim-leg-tremble" : ""}>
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
  if (costume === "outfit_traditional_ba_ba" || costume === "outfit_funeral_white") {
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
        {/* Wide-leg flowing black silk trousers (Quần lụa đen ống rộng) */}
        <path
          d={
            isWalking
              ? "M -15 -90 L -26 -42 L -34 -3 L -18 -3 L -12 -44 L -3 -90 Z"
              : "M -15 -90 L -20 -42 L -21 -3 L -5 -3 L -4 -44 L -2 -90 Z"
          }
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <path
          d={
            isWalking
              ? "M 3 -90 L 16 -42 L 28 -3 L 12 -3 L 6 -44 L -2 -90 Z"
              : "M 2 -90 L 4 -44 L 5 -3 L 21 -3 L 20 -42 L 15 -90 Z"
          }
          fill={palette.pantsSecondary}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        {/* Bare feet / simple traditional sandals peeking beneath wide black hems */}
        <ellipse cx={isWalking ? "-26" : "-13"} cy="-2" rx="6.5" ry="2.8" fill={appearance.skinShadow} />
        <ellipse cx={isWalking ? "20" : "13"} cy="-2" rx="6.5" ry="2.8" fill={appearance.skinShadow} />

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
      <g className="anim-male-walk">
        <g className="anim-walk-leg-back">
          <path d="M -6 -92 L -10 -45 L -9 -4 L 3 -4 L 2 -45 L 4 -92 Z" fill={palette.pantsSecondary} stroke={appearance.outline} strokeWidth="0.9" />
          <ellipse cx="-2" cy="-2" rx="7" ry="3.2" fill="#11131A" />
        </g>
        <g className="anim-walk-leg-front">
          <path d="M -4 -92 L -2 -45 L -3 -4 L 9 -4 L 10 -45 L 6 -92 Z" fill={palette.pantsPrimary} stroke={appearance.outline} strokeWidth="0.9" />
          <ellipse cx="4" cy="-2" rx="7.5" ry="3.5" fill="#181512" />
        </g>
      </g>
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
}> = ({ costume, base, pose, palette, appearance, heldItem = "none", heldHand = "right", handSockets }) => {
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

  // 7. Walking pose
  if (pose === "pose_walking") {
    return (
      <g className="anim-arms-walk">
        <g className="anim-walk-arm-back">
          <path d="M -25 -185 C -27 -150, -28 -120, -26 -102 L -18 -102 C -19 -120, -19 -145, -18 -185 Z" fill={sleeveShadowColor} stroke={appearance.outline} strokeWidth="0.8" />
          <circle cx="-22" cy="-99" r="4.5" fill={handShadowColor} />
          {heldHand === "left" && hasItem && (
            <g transform="translate(-22, -99)">
              <HandheldItemRenderer itemId={heldItem} />
            </g>
          )}
        </g>
        <g className="anim-walk-arm-front">
          <path d="M 18 -185 C 20 -150, 21 -120, 19 -102 L 27 -102 C 28 -120, 28 -145, 25 -185 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
          <circle cx="23" cy="-99" r="4.8" fill={handColor} />
          {heldHand !== "left" && hasItem && (
            <g transform="translate(23, -99)">
              <HandheldItemRenderer itemId={heldItem} />
            </g>
          )}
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

  // 8b. Hand Action Poses: Pointing, Covering Face, Praying, Beckoning
  if (pose === "pose_pointing") {
    return (
      <g className="anim-arms-pointing">
        {/* Back arm resting */}
        <path
          d="M -24 -185 C -27 -150, -25 -125, -21 -99 L -15 -99 C -19 -125, -20 -150, -17 -185 Z"
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm extended straight pointing forward */}
        <path
          d="M 18 -186 L 90 -182 L 90 -173 L 18 -176 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        {/* Hand & sharp pointing index finger */}
        <circle cx="92" cy="-178" r="5" fill={handColor} />
        <polygon points="94,-181 114,-179 94,-175" fill={handColor} stroke={appearance.outline} strokeWidth="0.6" />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_covering_face") {
    return (
      <g className="anim-arms-covering">
        {/* Back arm raised to face */}
        <path
          d="M -22 -184 L -32 -204 L -10 -218 L -4 -212 L -22 -200 L -14 -184 Z"
          fill={sleeveShadowColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <ellipse cx={handSockets.left.x} cy={handSockets.left.y} rx="5" ry="6.5" fill={handShadowColor} />
        {/* Front arm raised to cover face */}
        <path
          d="M 22 -184 L 34 -202 L 16 -218 L 10 -212 L 24 -198 L 14 -184 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <ellipse cx={handSockets.right.x} cy={handSockets.right.y} rx="5.5" ry="7" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_praying") {
    return (
      <g className="anim-arms-praying">
        {/* Back arm bent forward to chest */}
        <path
          d="M -18 -184 L -4 -148 L 24 -160 L 22 -168 L 0 -158 L -10 -184 Z"
          fill={sleeveShadowColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        {/* Front arm bent forward to meet hands */}
        <path
          d="M 18 -184 L 8 -148 L 28 -160 L 26 -168 L 12 -158 L 24 -184 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        {/* Clasped praying palms */}
        <polygon
          points="24,-158 31,-174 34,-159"
          fill={handColor}
          stroke={appearance.outline}
          strokeWidth="0.8"
        />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_beckoning") {
    return (
      <g>
        {/* Back arm resting */}
        <path
          d="M -24 -185 C -27 -150, -25 -125, -21 -99 L -15 -99 C -19 -125, -20 -150, -17 -185 Z"
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm raised bent with beckoning claw fingers */}
        <g className="anim-arms-beckoning">
          <path
            d="M 18 -184 L 46 -170 L 54 -192 L 47 -194 L 40 -178 L 22 -188 Z"
            fill={sleeveColor}
            stroke={appearance.outline}
            strokeWidth="0.9"
          />
          <circle cx={handSockets.right.x} cy={handSockets.right.y} r="5" fill={handColor} />
          <path d="M 52 -196 Q 46 -204 42 -199" stroke={handColor} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M 56 -194 Q 50 -203 46 -197" stroke={handColor} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_arms_crossed") {
    return (
      <g className="anim-arms-crossed">
        <path d="M -22 -184 L -22 -148 L 16 -144 L 16 -152 L -14 -154 L -14 -184 Z" fill={sleeveShadowColor} stroke={appearance.outline} strokeWidth="0.9" />
        <path d="M 22 -184 L 22 -148 L -16 -144 L -16 -152 L 14 -154 L 14 -184 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.5" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_hand_on_chin") {
    return (
      <g className="anim-arms-chin">
        <path d="M -22 -184 L -20 -148 L 12 -146 L 12 -153 L -13 -154 L -14 -184 Z" fill={sleeveShadowColor} stroke={appearance.outline} strokeWidth="0.9" />
        <path d="M 20 -184 L 30 -158 L 8 -212 L 2 -209 L 21 -162 L 12 -184 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.6" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_hands_in_pockets") {
    return (
      <g className="anim-arms-pockets">
        <path d="M -22 -185 C -26 -152, -24 -126, -15 -102 L -9 -104 C -16 -126, -17 -152, -14 -185 Z" fill={sleeveShadowColor} stroke={appearance.outline} strokeWidth="0.8" />
        <path d="M 22 -185 C 26 -152, 24 -126, 15 -102 L 9 -104 C 16 -126, 17 -152, 14 -185 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
      </g>
    );
  }

  if (pose === "pose_defensive_push") {
    return (
      <g className="anim-arms-defensive">
        <path d="M -18 -184 L 16 -166 L 48 -172 L 46 -179 L 16 -174 L -11 -184 Z" fill={sleeveShadowColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <path d="M 18 -184 L 34 -162 L 58 -164 L 58 -172 L 36 -170 L 23 -186 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <path d="M 58 -174 L 62 -182 M 60 -168 L 64 -175" stroke={handColor} strokeWidth="2" strokeLinecap="round" />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_phone_to_ear") {
    return (
      <g className="anim-arms-phone">
        <path d="M -24 -185 C -27 -150, -25 -125, -21 -99 L -15 -99 C -19 -125, -20 -150, -17 -185 Z" fill={sleeveShadowColor} />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <path d="M 20 -184 L 34 -174 L 20 -226 L 13 -224 L 25 -178 L 12 -184 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_clutching_chest") {
    return (
      <g className="anim-arms-clutch">
        <path d="M -22 -185 C -26 -150, -24 -125, -19 -102 L -13 -102 C -17 -125, -18 -150, -15 -185 Z" fill={sleeveShadowColor} />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <path d="M 20 -184 L 26 -160 L 4 -158 L 4 -166 L 18 -166 L 13 -184 Z" fill={sleeveColor} stroke={appearance.outline} strokeWidth="0.9" />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  // 8c. Leg-Pose Matching Arms: Kneeling, Running, Crouching, Limping
  if (pose === "pose_kneeling") {
    return (
      <g className="anim-arms-praying">
        <path
          d="M -18 -184 L -4 -144 L 18 -148 L 16 -155 L 0 -152 L -10 -184 Z"
          fill={sleeveShadowColor}
        />
        <path
          d="M 18 -184 L 10 -144 L 26 -148 L 24 -155 L 14 -152 L 24 -184 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_running") {
    return (
      <g className="anim-arms-walk">
        {/* Back arm swinging behind */}
        <path
          d="M -20 -184 L -40 -148 L -50 -126 L -43 -123 L -33 -145 L -14 -182 Z"
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        {/* Front arm pumping forward */}
        <path
          d="M 18 -184 L 38 -146 L 54 -136 L 50 -129 L 32 -140 L 12 -180 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_crouching") {
    return (
      <g>
        <path
          d="M -20 -184 L -10 -138 L 10 -108 L 15 -112 L -3 -140 L -12 -184 Z"
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <path
          d="M 20 -184 L 28 -138 L 22 -108 L 16 -110 L 21 -138 L 12 -184 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
        <AttachedProp socket={activeSocket} itemId={heldItem} />
      </g>
    );
  }

  if (pose === "pose_limping") {
    return (
      <g>
        <path
          d="M -24 -184 C -28 -150, -32 -120, -30 -94 L -23 -94 C -25 -120, -22 -150, -18 -184 Z"
          fill={sleeveShadowColor}
        />
        <circle cx={handSockets.left.x} cy={handSockets.left.y} r="4.5" fill={handShadowColor} />
        <path
          d="M 22 -184 C 28 -152, 34 -126, 36 -106 L 29 -106 C 28 -126, 22 -152, 16 -184 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="0.9"
        />
        <circle cx={handSockets.right.x} cy={handSockets.right.y} r="4.8" fill={handColor} />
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

    case "face_weary_investigator":
      return (
        <g className="face-weary-investigator">
          <line x1="-10" y1="-8" x2="-3" y2="-6.5" stroke="#0F172A" strokeWidth="1.6" />
          <line x1="10" y1="-8" x2="3" y2="-6.5" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="-6" cy="-4" r="2.2" fill="#0F172A" />
          <circle cx="6" cy="-4" r="2.2" fill="#0F172A" />
          <path d="M -9 0 Q -6 2 -3 0" fill="none" stroke="#475569" strokeWidth="1" />
          <path d="M 3 0 Q 6 2 9 0" fill="none" stroke="#475569" strokeWidth="1" />
          <line x1="-5" y1="11" x2="5" y2="11" stroke="#1E293B" strokeWidth="1.5" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_senior_official_glasses":
      return (
        <g className="face-senior-official-glasses">
          <circle cx="-6.5" cy="-4" r="5" fill="none" stroke="#CBD5E1" strokeWidth="1.1" />
          <circle cx="6.5" cy="-4" r="5" fill="none" stroke="#CBD5E1" strokeWidth="1.1" />
          <line x1="-1.5" y1="-4" x2="1.5" y2="-4" stroke="#CBD5E1" strokeWidth="1.1" />
          <circle cx="-6.5" cy="-4" r="1.8" fill="#0F172A" />
          <circle cx="6.5" cy="-4" r="1.8" fill="#0F172A" />
          <path d="M -5 10 Q 0 12 5 10" fill="none" stroke="#1E293B" strokeWidth="1.3" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_hollow_deadpan":
      return (
        <g className="face-hollow-deadpan">
          <circle cx="-6.5" cy="-4" r="2.8" fill="#09090B" />
          <circle cx="6.5" cy="-4" r="2.8" fill="#09090B" />
          <line x1="-6" y1="11" x2="6" y2="11" stroke="#09090B" strokeWidth="1.8" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_nervous_young_officer":
      return (
        <g className="face-nervous-young-officer">
          <line x1="-10" y1="-9" x2="-3" y2="-7" stroke="#0F172A" strokeWidth="1.3" />
          <line x1="10" y1="-9" x2="3" y2="-7" stroke="#0F172A" strokeWidth="1.3" />
          <circle cx="-5.5" cy="-4" r="2.3" fill="#0F172A" />
          <circle cx="6.5" cy="-4" r="2.3" fill="#0F172A" />
          <path d="M -4 11 Q 0 9.5 4 11" fill="none" stroke="#1E293B" strokeWidth="1.4" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_weathered_middle_aged":
      return (
        <g className="face-weathered-middle-aged">
          <circle cx="-6" cy="-4" r="2.2" fill="#0F172A" />
          <circle cx="6" cy="-4" r="2.2" fill="#0F172A" />
          <path d="M -10 13 Q 0 18 10 13" fill="none" stroke="#334155" strokeWidth="1.5" strokeDasharray="2,2" />
          <line x1="-5" y1="10" x2="5" y2="10" stroke="#1E293B" strokeWidth="1.4" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_tired_worker":
      return (
        <g className="face-tired-worker">
          <line x1="-9" y1="-5" x2="-3" y2="-4" stroke="#0F172A" strokeWidth="1.5" />
          <line x1="9" y1="-5" x2="3" y2="-4" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="-6" cy="-3" r="2" fill="#0F172A" />
          <circle cx="6" cy="-3" r="2" fill="#0F172A" />
          <path d="M -4 12 Q 0 10 4 12" fill="none" stroke="#1E293B" strokeWidth="1.3" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_stern_bureaucratic":
      return (
        <g className="face-stern-bureaucratic">
          <line x1="-10" y1="-7" x2="-3" y2="-6" stroke="#09090B" strokeWidth="2" />
          <line x1="10" y1="-7" x2="3" y2="-6" stroke="#09090B" strokeWidth="2" />
          <rect x="-8" y="-5" width="5" height="2.2" fill="#09090B" />
          <rect x="3" y="-5" width="5" height="2.2" fill="#09090B" />
          <line x1="-6" y1="11" x2="6" y2="11" stroke="#09090B" strokeWidth="1.8" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_obscured_shadow":
      return (
        <g className="face-obscured-shadow">
          <circle cx="0" cy="0" r="22" fill="#050507" />
        </g>
      );

    case "face_stern_commander":
      return (
        <g className="face-stern-commander">
          <line x1="-11" y1="-8" x2="-3" y2="-5.5" stroke="#09090B" strokeWidth="2.2" />
          <line x1="11" y1="-8" x2="3" y2="-5.5" stroke="#09090B" strokeWidth="2.2" />
          <circle cx="-6" cy="-3.5" r="2.1" fill="#09090B" />
          <circle cx="6" cy="-3.5" r="2.1" fill="#09090B" />
          <line x1="-6" y1="11" x2="6" y2="11" stroke="#09090B" strokeWidth="1.7" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_shocked_wide":
      return (
        <g className="face-shocked-wide">
          <path d="M -11 -11 Q -6 -15 -2 -11" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M 2 -11 Q 6 -15 11 -11" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="-6.5" cy="-4" r="4.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="6.5" cy="-4" r="4.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="-6.5" cy="-4" r="1.4" fill="#09090B" />
          <circle cx="6.5" cy="-4" r="1.4" fill="#09090B" />
          <ellipse cx="0" cy="11.5" rx="4.2" ry="5" fill="#18080A" stroke="#0F172A" strokeWidth="1" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_suspicious_squint":
      return (
        <g className="face-suspicious-squint">
          <line x1="-11" y1="-8" x2="-3" y2="-6" stroke="#0F172A" strokeWidth="1.6" />
          <path d="M 2 -9 Q 7 -12 11 -9" fill="none" stroke="#0F172A" strokeWidth="1.6" />
          <rect x="-9" y="-5" width="6" height="2" rx="1" fill="#09090B" />
          <rect x="3" y="-5" width="6" height="2.4" rx="1" fill="#09090B" />
          <line x1="-6" y1="11" x2="5" y2="10" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_smirk_sinister":
      return (
        <g className="face-smirk-sinister">
          <line x1="-10" y1="-8" x2="-3" y2="-6" stroke="#09090B" strokeWidth="1.6" />
          <line x1="10" y1="-9" x2="3" y2="-6.5" stroke="#09090B" strokeWidth="1.6" />
          <circle cx="-6" cy="-4" r="2.2" fill="#09090B" />
          <circle cx="6" cy="-4" r="2.2" fill="#09090B" />
          <path d="M -5 11 Q 3 12 9 7" fill="none" stroke="#09090B" strokeWidth="1.8" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_grief_sorrow":
      return (
        <g className="face-grief-sorrow">
          <line x1="-11" y1="-5" x2="-3" y2="-9" stroke="#0F172A" strokeWidth="1.5" />
          <line x1="11" y1="-5" x2="3" y2="-9" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M -9 -3 Q -6 -1 -3 -3" fill="none" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M 3 -3 Q 6 -1 9 -3" fill="none" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M -6 13 Q 0 9 6 13" fill="none" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_terrified_sweat":
      return (
        <g className="face-terrified-sweat">
          <circle cx="-6" cy="-4" r="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="6" cy="-4" r="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="-6" cy="-4" r="1.2" fill="#09090B" />
          <circle cx="6" cy="-4" r="1.2" fill="#09090B" />
          <path d="M 14 -8 C 16 -4, 16 -1, 14 0 C 12 -1, 12 -4, 14 -8 Z" fill="#38BDF8" opacity="0.85" />
          <path d="M -6 11 Q -3 9 0 11 Q 3 13 6 11" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          {renderFacialOverlay(facialAction)}
        </g>
      );

    case "face_whispering_secret":
      return (
        <g className="face-whispering-secret">
          <line x1="-10" y1="-7" x2="-3" y2="-7" stroke="#0F172A" strokeWidth="1.4" />
          <line x1="3" y1="-7" x2="10" y2="-7" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="-4.5" cy="-4" r="2.2" fill="#09090B" />
          <circle cx="7.5" cy="-4" r="2.2" fill="#09090B" />
          <ellipse cx="2" cy="11" rx="2.8" ry="2.2" fill="#18080A" stroke="#0F172A" strokeWidth="1" />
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

      {/* 5. MAIN TORSO & ABDOMEN (Horizontal chest rising gently with breath) */}
      <g className="lie-torso">
        {/* Base Torso Shape: Shoulders (-38, -24) to Hips (22, -16) */}
        <path
          d="M -38 -24 
             C -25 -30, -5 -29, 20 -20 
             L 22 -6 
             C -5 -5, -25 -6, -38 -10 Z"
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

      {/* 6. FRONT LEG (Right Leg - resting horizontally on top) */}
      <g className="lie-front-leg">
        {/* Front Thigh from Hip (20, -18) to Knee (65, -14) */}
        <path
          d="M 18 -20 L 66 -16 L 64 -8 L 18 -11 Z"
          fill={palette.pantsPrimary}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Front Shin from Knee (65, -14) to Ankle (102, -10) */}
        <path
          d="M 64 -16 L 102 -11 L 100 -5 L 64 -8 Z"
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

      {/* 7. FRONT ARM (Right Arm - resting folded across chest) */}
      <g className="lie-front-arm">
        {/* Upper Arm from Shoulder (-30, -24) to Elbow (-6, -18) */}
        <path
          d="M -30 -24 L -6 -20 L -8 -13 L -30 -16 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Forearm from Elbow (-6, -20) across chest to Hand (14, -22) */}
        <path
          d="M -6 -20 L 14 -24 L 16 -19 L -6 -15 Z"
          fill={sleeveColor}
          stroke={appearance.outline}
          strokeWidth="1"
        />
        {/* Hand resting on chest */}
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
