import React from "react";
import type { CharacterBaseId } from "../types";

export interface TwoBoneAngles {
  deg1: number;
  deg2: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface BaseLimbProportions {
  shoulderL: Point2D;
  shoulderR: Point2D;
  upperArmLen: number;
  forearmLen: number;
  upperArmWidth: number;
  elbowWidth: number;
  wristWidth: number;
  hipOffsetX: number;
  hipY: number;
  thighLen: number;
  shinLen: number;
  thighWidth: number;
  kneeWidth: number;
  ankleWidth: number;
}

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes 2-bone analytical Inverse Kinematics angles (in degrees) for an SVG limb
 * whose rest pose points straight down (+Y).
 * - bendDir = -1: Elbow-style bend (forearm bends forward toward +X, deg2 <= 0)
 * - bendDir = 1: Knee-style bend (shin bends backward toward -X, deg2 >= 0)
 */
export function solveTwoBoneIK(
  origin: Point2D,
  target: Point2D,
  L1: number,
  L2: number,
  bendDir: 1 | -1
): TwoBoneAngles {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const minReach = Math.abs(L1 - L2) + 0.05;
  const maxReach = L1 + L2 - 0.05;
  const dist = clamp(Math.hypot(dx, dy), minReach, maxReach);

  // Angle from +Y axis in SVG clockwise rotation
  const baseAngle = Math.atan2(-dx, dy);

  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const angleA = Math.acos(cosA);

  const cosB = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
  const angleB = Math.acos(cosB);
  const jointBend = Math.PI - angleB;

  if (bendDir === -1) {
    return {
      deg1: (baseAngle + angleA) * RAD_TO_DEG,
      deg2: -jointBend * RAD_TO_DEG,
    };
  }
  return {
    deg1: (baseAngle - angleA) * RAD_TO_DEG,
    deg2: jointBend * RAD_TO_DEG,
  };
}

/**
 * Forward Kinematics: computes the world-space end point (wrist/ankle) and mid joint (elbow/knee)
 * for a 2-bone limb resting along +Y.
 */
export function computeTwoBoneFK(
  origin: Point2D,
  L1: number,
  L2: number,
  deg1: number,
  deg2: number
): { joint: Point2D; end: Point2D } {
  const r1 = deg1 * DEG_TO_RAD;
  const r12 = (deg1 + deg2) * DEG_TO_RAD;
  const joint = {
    x: origin.x - L1 * Math.sin(r1),
    y: origin.y + L1 * Math.cos(r1),
  };
  const end = {
    x: joint.x - L2 * Math.sin(r12),
    y: joint.y + L2 * Math.cos(r12),
  };
  return { joint, end };
}

/**
 * Proportions for each CharacterBaseId so 2-bone arms & legs fit the silhouette naturally.
 */
export function getBaseLimbProportions(base: CharacterBaseId): BaseLimbProportions {
  if (base === "creepy_child") {
    return {
      shoulderL: { x: -16, y: -172 },
      shoulderR: { x: 16, y: -172 },
      upperArmLen: 32,
      forearmLen: 30,
      upperArmWidth: 5.5,
      elbowWidth: 4.8,
      wristWidth: 4,
      hipOffsetX: 4,
      hipY: -90,
      thighLen: 44,
      shinLen: 43,
      thighWidth: 8.5,
      kneeWidth: 7,
      ankleWidth: 5.5,
    };
  }
  if (base === "brute_hulking") {
    return {
      shoulderL: { x: -29, y: -186 },
      shoulderR: { x: 29, y: -186 },
      upperArmLen: 48,
      forearmLen: 46,
      upperArmWidth: 11,
      elbowWidth: 9.5,
      wristWidth: 8,
      hipOffsetX: 6,
      hipY: -90,
      thighLen: 45,
      shinLen: 43,
      thighWidth: 15,
      kneeWidth: 12.5,
      ankleWidth: 10,
    };
  }
  if (base === "skeletal_emaciated") {
    return {
      shoulderL: { x: -20, y: -185 },
      shoulderR: { x: 20, y: -185 },
      upperArmLen: 46,
      forearmLen: 45,
      upperArmWidth: 4.6,
      elbowWidth: 4.2,
      wristWidth: 3.4,
      hipOffsetX: 4,
      hipY: -90,
      thighLen: 45,
      shinLen: 43,
      thighWidth: 5.5,
      kneeWidth: 5,
      ankleWidth: 4,
    };
  }
  if (base === "elder_hunched") {
    return {
      shoulderL: { x: -16, y: -174 },
      shoulderR: { x: 18, y: -174 },
      upperArmLen: 42,
      forearmLen: 40,
      upperArmWidth: 7,
      elbowWidth: 6,
      wristWidth: 4.8,
      hipOffsetX: 4,
      hipY: -88,
      thighLen: 44,
      shinLen: 42,
      thighWidth: 9.5,
      kneeWidth: 8,
      ankleWidth: 6.5,
    };
  }
  return {
    shoulderL: { x: -21, y: -184 },
    shoulderR: { x: 21, y: -184 },
    upperArmLen: 45,
    forearmLen: 43,
    upperArmWidth: 7.8,
    elbowWidth: 6.6,
    wristWidth: 5.4,
    hipOffsetX: 4.5,
    hipY: -90,
    thighLen: 45,
    shinLen: 43,
    thighWidth: 10.5,
    kneeWidth: 8.8,
    ankleWidth: 7.2,
  };
}

export interface LimbSegment2BoneProps {
  origin: Point2D;
  L1: number;
  L2: number;
  deg1: number;
  deg2: number;
  w1: number;
  wJoint: number;
  w2: number;
  fill: string;
  outline?: string;
  strokeWidth?: number;
  jointFill?: string;
  className?: string;
  /** Optional children rendered at the end of segment 2 (wrist/ankle) in local limb space */
  children?: React.ReactNode;
}

/**
 * Reusable 2-bone hierarchical SVG limb with tapered segments and a seamless circular
 * joint cap at the elbow/knee so large bends never leave gaps or sharp artifacts.
 */
export const LimbSegment2Bone: React.FC<LimbSegment2BoneProps> = ({
  origin,
  L1,
  L2,
  deg1,
  deg2,
  w1,
  wJoint,
  w2,
  fill,
  outline = "none",
  strokeWidth = 0.85,
  jointFill,
  className,
  children,
}) => {
  const hw1 = w1 / 2;
  const hwJ = wJoint / 2;
  const hw2 = w2 / 2;
  const hasOutline = outline !== "none";

  return (
    <g
      className={className}
      transform={`translate(${origin.x.toFixed(2)}, ${origin.y.toFixed(2)}) rotate(${deg1.toFixed(2)})`}
    >
      {/* Segment 1: Upper arm / Thigh */}
      <path
        d={`M ${-hw1} 0 L ${-hwJ} ${L1} L ${hwJ} ${L1} L ${hw1} 0 Z`}
        fill={fill}
        stroke={outline}
        strokeWidth={hasOutline ? strokeWidth : 0}
        strokeLinejoin="round"
      />
      {/* Shoulder / Hip cap */}
      <circle cx="0" cy="0" r={hw1} fill={fill} />

      {/* Joint 2: Elbow / Knee */}
      <g transform={`translate(0, ${L1.toFixed(2)}) rotate(${deg2.toFixed(2)})`}>
        {/* Seamless joint cap */}
        <circle
          cx="0"
          cy="0"
          r={hwJ}
          fill={jointFill ?? fill}
          stroke={outline}
          strokeWidth={hasOutline ? strokeWidth * 0.6 : 0}
        />
        {/* Segment 2: Forearm / Shin */}
        <path
          d={`M ${-hwJ} 0 L ${-hw2} ${L2} L ${hw2} ${L2} L ${hwJ} 0 Z`}
          fill={fill}
          stroke={outline}
          strokeWidth={hasOutline ? strokeWidth : 0}
          strokeLinejoin="round"
        />
        {/* End socket (Wrist / Ankle) */}
        {children && <g transform={`translate(0, ${L2.toFixed(2)})`}>{children}</g>}
      </g>
    </g>
  );
};
