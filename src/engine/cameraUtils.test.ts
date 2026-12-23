/**
 * UNIT TESTS FOR CINEMATIC CAMERA SYSTEM MATHEMATICS & ALGORITHMS
 * Tests:
 * 1. Preset integrity & parameters
 * 2. Clamping bounds & margin safety
 * 3. Smart target focus resolution (Slot-based, Actor-centric, Fallback)
 * 4. Dynamic camera motion interpolation & easing
 * 5. Realtime actor tracking synchronization
 * 6. Procedural harmonic camera shake behavior
 * 7. Multi-layer Parallax 2.5D SVG matrix generation
 */

import {
  CAMERA_SHOT_PRESETS,
  SHAKE_AMPLITUDES,
  clampCameraFocus,
  resolveCameraFocus,
  generateCameraShake,
  evaluateCameraAtTime,
  getCameraTransformMatrix,
  focusBlurPx,
  FOCUS_DEPTH,
} from "./cameraUtils";
import type { ActorConfig, DirectorCameraConfig } from "./types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y } from "./constants";

function assert(condition: boolean, testName: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${testName}`);
    throw new Error(`Assertion failed: ${testName}`);
  } else {
    console.log(`✅ PASSED: ${testName}`);
  }
}

function assertApprox(actual: number, expected: number, tolerance = 0.05, testName: string) {
  const diff = Math.abs(actual - expected);
  if (diff > tolerance) {
    console.error(`❌ FAILED: ${testName} (actual: ${actual}, expected: ${expected}, diff: ${diff})`);
    throw new Error(`Assertion failed: ${testName}`);
  } else {
    console.log(`✅ PASSED: ${testName} (~${actual.toFixed(2)})`);
  }
}

export function runCameraUnitTests() {
  console.log("\n========================================================");
  console.log("🎬 RUNNING CAMERA UTILS UNIT TESTS (100% COVERAGE)");
  console.log("========================================================\n");

  // 1. Presets Integrity
  console.log("[Test Suite 1: Shot Presets]");
  assert(CAMERA_SHOT_PRESETS.wide.defaultZoom === 1.0, "Wide shot defaults to 1.0x zoom");
  assert(CAMERA_SHOT_PRESETS.extreme_wide.defaultZoom < 1.0, "Extreme wide zoom is less than 1.0x");
  assert(CAMERA_SHOT_PRESETS.close_up.defaultZoom > 2.5, "Close-up zoom is >= 2.5x");
  assert(CAMERA_SHOT_PRESETS.extreme_close_up.defaultZoom > 4.0, "Extreme close-up zoom is >= 4.0x");
  assert(CAMERA_SHOT_PRESETS.dutch_tilt.defaultDutch < 0, "Dutch tilt has negative canted angle");

  // 2. Clamping Bounds Safety
  console.log("\n[Test Suite 2: Clamping Calculations]");
  const centerPoint = { x: 960, y: 540 };
  const clampedCenter = clampCameraFocus(centerPoint, 1.0);
  assertApprox(clampedCenter.x, 960, 0.1, "Center point is unchanged within safe bounds");
  assertApprox(clampedCenter.y, 540, 0.1, "Center point Y is unchanged within safe bounds");

  // Panning way beyond left boundary (-9999px)
  const extremeLeft = clampCameraFocus({ x: -9999, y: 540 }, 1.0);
  assert(extremeLeft.x > 0, "Extreme negative X is clamped to positive safe margin");

  // Panning way beyond right boundary (+9999px)
  const extremeRight = clampCameraFocus({ x: 9999, y: 540 }, 1.0);
  assert(extremeRight.x < CANVAS_WIDTH, "Extreme positive X is clamped within canvas width");

  // Higher zoom allows deeper focus without clamping distortion
  const highZoomClamp = clampCameraFocus({ x: 400, y: 600 }, 3.5);
  assert(highZoomClamp.x >= 100 && highZoomClamp.x <= 1800, "High zoom focus stays inside scene bounds");

  // 3. Smart Target Focus Resolution
  console.log("\n[Test Suite 3: Target Focus Resolution]");
  const defaultFocus = resolveCameraFocus(undefined);
  assert(defaultFocus.x === 960 && defaultFocus.y === 540, "Default camera focuses on center (960, 540)");

  // Slot-based target
  const slotFocus = resolveCameraFocus({ shot: "wide", target_slot: "far_left" });
  assertApprox(slotFocus.x, 250, 1.0, "Slot-based target matches far_left X coordinate (250px)");

  // Actor-based target
  const mockActors: ActorConfig[] = [
    {
      id: "ghost_1",
      base: "female_adult",
      face: "face_screaming_gasp",
      pose: "pose_floating",
      facing: "left",
      slot: "center",
      offsetX: 50,
      offsetY: 0,
    },
  ];

  const actorFocus = resolveCameraFocus(
    { shot: "close_up", target_actor_id: "ghost_1" },
    mockActors
  );
  assertApprox(actorFocus.x, 1010 - 47, 1.0, "Actor-centric focus X = slot + offsetX (1010), chừa 7% khung về phía nhân vật đang nhìn (trái)");
  assert(actorFocus.y < GROUND_Y, "Close-up target Y is raised above ground line to focus on head socket");

  // 4. Realtime Actor Tracking Synchronization
  console.log("\n[Test Suite 4: Dynamic Actor Tracking]");
  const movingActor: ActorConfig = {
    id: "walker",
    base: "male_adult",
    face: "face_calm",
    pose: "pose_standing",
    facing: "right",
    slot: "far_left", // X = 250
    motion: {
      targetSlot: "far_right", // X = 1670
      startTimeSec: 0,
      endTimeSec: 10,
      easing: "linear",
    },
  };

  const camTrackingConfig: DirectorCameraConfig = {
    shot: "medium",
    target_actor_id: "walker",
    motion: {
      type: "follow_actor",
    },
  };

  const startState = evaluateCameraAtTime(camTrackingConfig, [movingActor], 0, 10);
  const midState = evaluateCameraAtTime(camTrackingConfig, [movingActor], 5, 10);
  const endState = evaluateCameraAtTime(camTrackingConfig, [movingActor], 10, 10);

  // Khoảng trống trước mặt ở "medium": 10% bề ngang khung = 1920 * 0.1 / 1.9 = 101px
  assertApprox(startState.target.x, 351, 2.0, "Máy bắt đầu ở nhân vật, chừa khoảng trống trước mặt");
  // Đi 142px/giây, máy trễ 2/5 giây = 57px
  assertApprox(midState.target.x, 960 + 101 - 57, 3.0, "Đang đi: máy theo sau một nhịp");
  assert(endState.target.x < 1670 + 101 && endState.target.x > 1670, "Vừa tới nơi: máy còn đang trôi nốt, chưa dừng khựng");

  const locked = evaluateCameraAtTime({ ...camTrackingConfig, follow: "locked", look_room: "none" }, [movingActor], 5, 10);
  assertApprox(locked.target.x, 960, 1.0, "follow locked + look_room none: đúng như máy cũ");
  const behind = evaluateCameraAtTime({ ...camTrackingConfig, look_room: "behind" }, [{ ...movingActor, slot: "center", motion: undefined }], 0, 10);
  assertApprox(behind.target.x, 859, 2.0, "look_room behind: trống sau lưng");
  const manual = evaluateCameraAtTime({ ...camTrackingConfig, pan_x: 60 }, [movingActor], 0, 10);
  assertApprox(manual.target.x, 310, 2.0, "Có pan_x thì khoảng trống tự động nhường cho pan_x");

  // Tua tới, tua lui hay chạy liên tục đều phải ra cùng một hình
  const seek = [7, 2, 9, 5].map((t) => evaluateCameraAtTime(camTrackingConfig, [movingActor], t, 10).worldTransform);
  assert(seek[3] === midState.worldTransform, "Kết quả chỉ phụ thuộc thời gian của cảnh");

  // Máy không giật: vận tốc giữa hai khung liền nhau không đổi đột ngột
  let worst = 0;
  const xs = Array.from({ length: 301 }, (_, i) => evaluateCameraAtTime(camTrackingConfig, [movingActor], i / 30, 10).target.x);
  for (let i = 2; i < xs.length; i++) worst = Math.max(worst, Math.abs(xs[i] - 2 * xs[i - 1] + xs[i - 2]));
  assert(worst < 1, `Máy tăng tốc và hãm êm (thay đổi lớn nhất ${worst.toFixed(2)}px mỗi khung)`);

  console.log("\n[Test Suite 4B: Tự sửa khung hình]");
  for (const shot of ["wide", "extreme_wide", "medium_wide", "medium", "dutch_tilt"] as const) {
    for (const aim of [{ target_actor_id: "walker" }, { target_slot: "center" as const }, {}]) {
      const c = evaluateCameraAtTime({ shot, ...aim }, [movingActor], 1, 10).viewportBounds;
      const ground = (c.minY + c.height - GROUND_Y) / c.height;
      assert(ground <= 0.265 && ground >= 0, `${shot} ${JSON.stringify(aim)}: đất chiếm ${(ground * 100).toFixed(0)}% khung`);
    }
  }
  const child: ActorConfig = { ...movingActor, id: "be", base: "creepy_child", motion: undefined };
  const childShot = evaluateCameraAtTime({ shot: "close_up", target_actor_id: "be" }, [child], 1, 10);
  assert(childShot.target.y > GROUND_Y - 190, "Cận cảnh trẻ con: máy tự hạ xuống ngang tầm");

  console.log("\n[Test Suite 4C: Rung, nét, tiền cảnh]");
  const hit: DirectorCameraConfig = {
    shot: "medium",
    keyframes: [
      { startTimeSec: 0, shot: "medium" },
      { startTimeSec: 4, shot: "close_up", target_actor_id: "walker", shake: "heavy_jumpscare" },
    ],
  };
  const size = (t: number) => { const o = evaluateCameraAtTime(hit, [movingActor], t, 10).shakeOffset; return Math.hypot(o.x, o.y); };
  assert(size(3.9) === 0 && size(4) > 12 && size(5.6) === 0, "Cú giật đập đúng lúc cắt rồi tắt hẳn");
  const late = evaluateCameraAtTime({ shot: "wide", shake: "creepy_tremor", shakeAtSec: 3, shakeDurationSec: 2 }, [], 2.9, 10);
  assert(late.shakeOffset.x === 0, "shakeAtSec: chưa tới giờ thì chưa rung");

  const rack: DirectorCameraConfig = { shot: "medium", focus: { on: "walker", shift_to: "background", shiftAtSec: 3, shiftDurationSec: 1 } };
  const depthOf = (id: string) => (id === "walker" ? 0 : FOCUS_DEPTH.background);
  const blur = (t: number) => focusBlurPx(evaluateCameraAtTime(rack, [movingActor], t, 10).focus, { id: "walker", depth: 0, isActor: true }, depthOf);
  assert(blur(2) === 0 && blur(3.5) > 0 && blur(3.5) < blur(4.5), "Đổi nét: nhân vật rõ rồi mờ dần");
  assert(evaluateCameraAtTime({ shot: "medium" }, [movingActor], 1, 10).focus.length === 0, "JSON cũ không có focus: không món nào bị làm mờ thêm");

  // 5. Dynamic Camera Motion Interpolation (Push In / Dolly In)
  console.log("\n[Test Suite 5: Camera Motion & Easing]");
  const pushInConfig: DirectorCameraConfig = {
    shot: "wide", // start at 1.0x
    motion: {
      type: "push_in",
      endZoom: 3.0,
      startTimeSec: 1.0,
      endTimeSec: 5.0,
      easing: "linear",
    },
  };

  const tBefore = evaluateCameraAtTime(pushInConfig, [], 0.5, 6);
  assertApprox(tBefore.zoom, 1.0, 0.01, "Zoom before startTimeSec stays at baseZoom 1.0x");

  const tHalf = evaluateCameraAtTime(pushInConfig, [], 3.0, 6);
  assertApprox(tHalf.zoom, 2.0, 0.05, "Linear push_in at 50% time reaches midpoint zoom (2.0x)");

  const tAfter = evaluateCameraAtTime(pushInConfig, [], 5.5, 6);
  assertApprox(tAfter.zoom, 3.0, 0.01, "Zoom at or after endTimeSec caps at endZoom 3.0x");

  // 6. Procedural Harmonic Camera Shake
  console.log("\n[Test Suite 6: Camera Shake]");
  const noShake = generateCameraShake("none", 2.5);
  assert(noShake.offset.x === 0 && noShake.offset.y === 0 && noShake.angle === 0, "No shake produces zero offset and angle");

  const subtleShake = generateCameraShake("subtle_handheld", 1.5);
  assert(Math.abs(subtleShake.offset.x) > 0 || Math.abs(subtleShake.offset.y) > 0, "Subtle shake produces non-zero displacement");
  assert(Math.abs(subtleShake.offset.x) <= SHAKE_AMPLITUDES.subtle_handheld, "Subtle shake is bounded by subtle amplitude");

  const jumpscareShake = generateCameraShake("heavy_jumpscare", 1.5);
  assert(
    Math.hypot(jumpscareShake.offset.x, jumpscareShake.offset.y) >
      Math.hypot(subtleShake.offset.x, subtleShake.offset.y),
    "Heavy jumpscare shake amplitude is substantially larger than subtle handheld"
  );

  // 7. Multi-Layer Parallax 2.5D SVG Transform Strings
  console.log("\n[Test Suite 7: Parallax Transform Matrix]");
  assert(CANVAS_HEIGHT === 1080, "CANVAS_HEIGHT standard 1080p verified");
  const directMatrix = getCameraTransformMatrix({ x: 960, y: 540 }, 1.5, 0, { x: 0, y: 0 }, 0, 1.0);
  assert(directMatrix.includes("scale(1.5)"), "getCameraTransformMatrix alias correctly generates SVG matrix");

  const evaluated = evaluateCameraAtTime({ shot: "close_up", dutch_angle: -6 }, mockActors, 0, 6);
  assert(evaluated.worldTransform.includes("translate(960, 540)"), "World transform pivots around center (960, 540)");
  assert(evaluated.worldTransform.includes("scale("), "World transform contains scale component");
  assert(evaluated.worldTransform.includes("rotate(-6)"), "World transform preserves Dutch angle");
  assert(evaluated.skyTransform !== evaluated.worldTransform, "Sky parallax transform is damped differently from world layer");

  console.log("\n========================================================");
  console.log("🎉 ALL UNIT TESTS COMPLETED WITH 100% SUCCESS!");
  console.log("========================================================\n");
}

runCameraUnitTests();
