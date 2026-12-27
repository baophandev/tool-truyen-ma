import type {
  ActorConfig,
  CameraAngle,
  CameraForegroundConfig,
  CameraKeyframe,
  CameraLookRoom,
  CameraOperatorOptions,
  CameraShakeIntensity,
  CameraShotType,
  DetailItemConfig,
  DirectorCameraConfig,
  EnvironmentItemConfig,
} from "./types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, MAX_ZOOM } from "./constants";
import { targetsOf } from "./contacts";
import { getSlotCoordinates } from "./layoutRouter";
import { applyEasing, evaluateActorAtTime, type Point2D } from "./motionUtils";
import { bodyPartAt, type BodyPart } from "./silhouette/actorPose";
import { BODY_PROFILES, getPoseTargets, RIG_SCALE, solveSkeleton } from "./silhouette/skeleton";
import type { CharacterBaseId, CharacterPoseId } from "./types";

/** Vật sát ống kính, đã tính xong vị trí trên màn hình */
export interface EvaluatedForeground {
  config: CameraForegroundConfig;
  /** Giây kể từ đầu góc máy */
  age: number;
  opacity: number;
  /** Quãng dịch trên màn hình so với đầu góc máy: vật gần trôi nhanh hơn cảnh */
  shiftX: number;
  shiftY: number;
  scale: number;
  /** Vị trí ngang của nhân vật chính trên màn hình lúc bắt đầu góc máy */
  subjectX: number;
}

/** Điểm nét. Tổng `weight` luôn bằng 1; hai mục cùng lúc nghĩa là đang chuyển nét. */
export interface FocusWeight {
  on: string;
  strength: number;
  weight: number;
}

export interface EvaluatedCameraState {
  target: Point2D;
  zoom: number;
  dutchAngle: number;
  shakeOffset: Point2D;
  shakeAngle: number;
  shot: CameraShotType;
  motionProgress: number;
  isMoving: boolean;
  /** -1 máy thấp, 0 ngang tầm mắt, 1 máy cao */
  pitch: number;
  /** Nhoè ngang khi quất máy (px) */
  whipBlur: number;
  /** 0 mở mắt, 1 nhắm hẳn */
  eyelid: number;
  foregrounds: EvaluatedForeground[];
  /** Rỗng = cảnh không dùng nét, mọi thứ rõ như bình thường */
  focus: FocusWeight[];
  /** Đúng khoảnh khắc cú giật mạnh vừa đập vào máy */
  isImpact: boolean;
  // Multi-shot metadata (populated when camera.keyframes has entries)
  activeShotIndex?: number;
  totalShots?: number;
  /** Lớp nền phình thêm bao nhiêu so với bình thường (dolly zoom) */
  bgZoom: number;
  // Parallax transform strings ready to inject into SVG <g>
  worldTransform: string;
  skyTransform: string;
  bgTransform: string;
  fgTransform: string;
  // Viewport bounds in world coordinate (for Gizmo / Safe Area Frame)
  viewportBounds: {
    minX: number;
    minY: number;
    width: number;
    height: number;
  };
}

export interface CameraShotPresetInfo {
  name: string;
  description: string;
  defaultZoom: number;
  yOffset: number; // Offset relative to actor ground anchor [Y=800]
  defaultDutch: number;
}

export const CAMERA_SHOT_PRESETS: Record<CameraShotType, CameraShotPresetInfo> = {
  extreme_wide: {
    name: "Đại cảnh (Extreme Wide)",
    description: "Bao quát mênh mông, nhân vật cô độc lọt thỏm giữa không gian kinh hoàng",
    defaultZoom: 0.88,
    yOffset: -160,
    defaultDutch: 0,
  },
  wide: {
    name: "Toàn cảnh (Wide / Master)",
    description: "Khung nhìn tiêu chuẩn toàn bộ sân khấu 1920x1080",
    defaultZoom: 1.0,
    yOffset: 0,
    defaultDutch: 0,
  },
  medium_wide: {
    name: "Trung toàn cảnh (Medium Wide / Cowboy)",
    description: "Đóng khung từ đầu gối lên, thấy rõ nhân vật tương tác với môi trường",
    defaultZoom: 1.45,
    yOffset: -130,
    defaultDutch: 0,
  },
  medium: {
    name: "Trung cảnh (Medium Shot)",
    description: "Đóng khung từ thắt lưng lên, tập trung vào cử chỉ tay, vũ khí, bùa chú",
    defaultZoom: 1.9,
    yOffset: -175,
    defaultDutch: 0,
  },
  close_up: {
    name: "Cận cảnh (Close-Up)",
    description: "Đóng khung từ ngực lên đỉnh đầu, thấy rõ biểu cảm kinh hoàng, chớp mắt, há hốc",
    defaultZoom: 2.85,
    yOffset: -235,
    defaultDutch: 0,
  },
  extreme_close_up: {
    name: "Đặc tả (Extreme Close-Up)",
    description: "Tập trung tối đa vào đôi mắt rỉ máu, nụ cười quái đản, hoặc mũi dao găm",
    defaultZoom: 4.3,
    yOffset: -250,
    defaultDutch: 0,
  },
  dutch_tilt: {
    name: "Góc nghiêng ma mị (Dutch Angle)",
    description: "Ống kính nghiêng tạo cảm giác điên loạn, bất an, tà khí bóp méo không gian",
    defaultZoom: 1.6,
    yOffset: -140,
    defaultDutch: -7.5,
  },
  bust: { name: "Bán thân (Medium Close-Up)", description: "Từ ngực lên đầu, thấy vai và bắt đầu thấy mắt", defaultZoom: 5.6, yOffset: -220, defaultDutch: 0 },
  face: { name: "Cận mặt", description: "Khuôn mặt chiếm khung: mắt, mày, miệng, nước mắt", defaultZoom: 10.5, yOffset: -240, defaultDutch: 0 },
  eyes: { name: "Đặc tả mắt", description: "Chỉ còn đôi mắt: ánh nhìn, cái chớp, giọt nước mắt", defaultZoom: 19, yOffset: -245, defaultDutch: 0 },
  hands: { name: "Cận bàn tay", description: "Bàn tay đang làm việc: gõ phím, vặn khoá, siết lại", defaultZoom: 8.6, yOffset: -150, defaultDutch: 0 },
  feet: { name: "Cận bàn chân", description: "Bước chân đi, chân lùi, chân khựng", defaultZoom: 4.8, yOffset: -30, defaultDutch: 0 },
};

const PART_SHOTS: ReadonlySet<CameraShotType> = new Set<BodyPart>(["bust", "face", "eyes", "hands", "feet"]);
export const isPartShot = (shot: CameraShotType | undefined): shot is BodyPart => shot !== undefined && PART_SHOTS.has(shot);

export const SHAKE_AMPLITUDES: Record<CameraShakeIntensity, number> = {
  none: 0,
  subtle_handheld: 6,
  creepy_tremor: 5.0,
  heavy_jumpscare: 18.0,
};

/**
 * Computes deterministic multi-frequency harmonic shake offset and rotation.
 * - 'none': Completely stable, zero jitter (default).
 * - 'subtle_handheld': Slow organic handheld breathing sway (~0.3-0.7 Hz), no high-frequency jitter.
 * - 'creepy_tremor': Eerie shivering tremor (~2-4 Hz).
 * - 'heavy_jumpscare': Violent shock impact / earthquake tremor (~5-8 Hz).
 */
export function generateCameraShake(
  intensity: CameraShakeIntensity = "none",
  timeSec: number = 0
): { offset: Point2D; angle: number } {
  const amp = SHAKE_AMPLITUDES[intensity] || 0;
  if (amp <= 0) {
    return { offset: { x: 0, y: 0 }, angle: 0 };
  }

  const t = timeSec;

  if (intensity === "subtle_handheld") {
    // Smooth, organic handheld breathing drift - never rapid mechanical vibration
    const dx = amp * (Math.sin(t * 1.9) * 0.6 + Math.sin(t * 3.1 + 1.3) * 0.3 + Math.sin(t * 5.3) * 0.1);
    const dy = amp * (Math.cos(t * 1.5) * 0.6 + Math.cos(t * 2.7 + 0.6) * 0.3 + Math.cos(t * 4.9) * 0.1);
    const dAngle = amp * 0.04 * Math.sin(t * 1.4);
    return { offset: { x: dx, y: dy }, angle: dAngle };
  }

  if (intensity === "creepy_tremor") {
    // Eerie cold shiver / ghostly tremor
    const dx = amp * (Math.sin(t * 11.2) * 0.6 + Math.sin(t * 19.5) * 0.4);
    const dy = amp * (Math.cos(t * 13.4) * 0.6 + Math.cos(t * 22.1) * 0.4);
    const dAngle = amp * 0.05 * Math.sin(t * 9.8);
    return { offset: { x: dx, y: dy }, angle: dAngle };
  }

  // Heavy jumpscare / earthquake shock: high-energy multi-frequency impact
  const dx = amp * (Math.sin(t * 19.3) * 0.65 + Math.sin(t * 37.7) * 0.35);
  const dy = amp * (Math.cos(t * 23.1) * 0.65 + Math.cos(t * 43.9) * 0.35);
  const dAngle = amp * 0.075 * Math.sin(t * 16.5);

  return {
    offset: { x: dx, y: dy },
    angle: dAngle,
  };
}

/**
 * Clamps target point to ensure camera frame stays comfortably within cinematic boundaries.
 */
export function clampCameraFocus(
  target: Point2D,
  zoom: number,
  margin = 40
): Point2D {
  const safeZoom = Math.max(0.5, Math.min(MAX_ZOOM, zoom));
  const halfW = (CANVAS_WIDTH / safeZoom) / 2;
  const halfH = (CANVAS_HEIGHT / safeZoom) / 2;

  // With environments overscan extended to [-400, 2320], we allow generous focus coverage
  // while safely preventing off-screen runaway panning
  const minX = Math.min(margin + halfW * 0.35, 960);
  const maxX = Math.max(CANVAS_WIDTH - margin - halfW * 0.35, 960);
  const minY = Math.min(margin + halfH * 0.35, 540);
  const maxY = Math.max(CANVAS_HEIGHT - margin - halfH * 0.35, 540);

  // Gần tới mép thì máy chậm dần rồi mới dừng, thay vì đâm sầm vào giới hạn
  const soft = (v: number, min: number, max: number) => {
    const band = Math.min(80, (max - min) / 4);
    if (band <= 0) return Math.max(min, Math.min(max, v));
    if (v > max - band) return max - band + band * Math.tanh((v - max + band) / band);
    if (v < min + band) return min + band - band * Math.tanh((min + band - v) / band);
    return v;
  };
  return { x: soft(target.x, minX, maxX), y: soft(target.y, minY, maxY) };
}

const NO_TARGET_SHOTS: ReadonlySet<CameraShotType> = new Set(["wide", "extreme_wide"]);

/** Phần khung hình nhiều nhất được dành cho mặt đất trống phía dưới chân nhân vật. */
const MAX_GROUND_SHARE = 0.26;

/** Đường ngang giữa khung sao cho mặt đất chiếm đúng MAX_GROUND_SHARE. Ở zoom 1 là 541, trùng tâm sân khấu. */
const groundLimitY = (zoom: number, share = MAX_GROUND_SHARE): number =>
  GROUND_Y - (0.5 - share) * (CANVAS_HEIGHT / Math.max(0.5, zoom));

/** Máy thấp: đất chỉ còn một dải mỏng, người sừng sững. Máy cao: đất tràn khung, người nhỏ lại. Luôn chừa đủ chỗ cho cái đầu */
const angledY = (angle: CameraAngle, zoom: number): number =>
  angle === "low" ? groundLimitY(zoom, 0.07) : groundLimitY(zoom, Math.max(0.2, Math.min(0.5, 1 - (330 * zoom) / CANVAS_HEIGHT)));

const headCache = new Map<string, Point2D>();
/** Vị trí đầu so với chân (px, nhìn sang phải) theo vóc người và tư thế. */
function headOffset(base: CharacterBaseId, pose: CharacterPoseId): Point2D {
  const key = `${base}|${pose}`;
  let p = headCache.get(key);
  if (!p) {
    const body = BODY_PROFILES[base] ?? BODY_PROFILES.male_adult;
    const { head } = solveSkeleton(getPoseTargets(pose, { time: 0 }), body);
    const k = RIG_SCALE * body.stature;
    p = { x: head.x * k, y: head.y * k };
    headCache.set(key, p);
  }
  return p;
}

/** Tỷ lệ khung hình chừa ra phía nhân vật đang nhìn. */
const LOOK_ROOM: Record<CameraShotType, number> = {
  extreme_wide: 0,
  wide: 0.05,
  medium_wide: 0.1,
  medium: 0.1,
  close_up: 0.07,
  extreme_close_up: 0,
  dutch_tilt: 0.08,
  bust: 0.12,
  face: 0.05,
  eyes: 0,
  hands: 0.04,
  feet: 0.06,
};

/** Độ nhạy của máy (1/giây). Máy tới nơi trễ khoảng 2 / độ nhạy giây. */
const FOLLOW_RESPONSE = { smooth: 5, loose: 2.4 } as const;
const LOOK_RESPONSE = 3;

/**
 * Lò xo tắt dần tới hạn, viết dưới dạng trung bình có trọng số của QUÁ KHỨ.
 * Nhờ vậy vị trí máy chỉ phụ thuộc thời gian của cảnh: tua tới đâu, xuất phim hay xem trước cũng ra đúng một hình.
 */
function smoothOverPast(sample: (timeSec: number) => number, timeSec: number, response: number): number {
  // Lưới thời gian neo cố định vào cảnh và trọng số lấy theo tích phân đúng của từng ô:
  // nhân vật quay lưng hay đổi tư thế đột ngột thì máy vẫn trôi êm, không nhảy theo từng ô
  const STEP = 0.05;
  const settled = (age: number) => 1 - (1 + response * age) * Math.exp(-response * age);
  const oldest = timeSec - 8 / response;
  let result = 0;
  let newer = 0;
  for (let cell = Math.floor(timeSec / STEP); ; cell--) {
    const start = cell * STEP;
    if (start <= 0 || start < oldest) return result + (1 - newer) * sample(Math.max(0, start));
    const upTo = settled(timeSec - start);
    result += (upTo - newer) * sample(start + STEP / 2);
    newer = upTo;
  }
}

function trackActor(
  actor: ActorConfig,
  config: DirectorCameraConfig | CameraKeyframe,
  shot: CameraShotType,
  zoom: number,
  currentTimeSec: number | undefined,
  durationSec: number
): Point2D {
  const preset = CAMERA_SHOT_PRESETS[shot] || CAMERA_SHOT_PRESETS.wide;
  const panX = config.pan_x || 0;
  const panY = config.pan_y || 0;
  const wantedRoom: CameraLookRoom = config.look_room ?? "auto";
  const room = wantedRoom === "auto" ? (panX ? "none" : "front") : wantedRoom;
  const roomPx =
    room === "none" || actor.view === "back" ? 0 : (LOOK_ROOM[shot] * CANVAS_WIDTH) / zoom * (room === "behind" ? -1 : 1);
  if (isPartShot(shot)) {
    const t0 = currentTimeSec ?? 0;
    // Tay cử động nhanh nên máy bám lỏng hơn, để thấy bàn tay động trong khung chứ không phải khung động theo tay
    const response = shot === "hands" ? 2.2 : shot === "feet" ? 6 : 4;
    const memo = new Map<number, Point2D>();
    const part = (t: number) => {
      let p = memo.get(t);
      if (!p) memo.set(t, (p = bodyPartAt(actor, shot, t, durationSec)));
      return p;
    };
    const lookX = (t: number) => part(t).x + (evaluateActorAtTime(actor, t, durationSec).facing === "left" ? -roomPx : roomPx);
    if (config.follow === "locked") return { x: lookX(t0) + panX, y: part(t0).y + panY };
    // Người chồm tới, giật lùi nhanh thì máy chỉ được trễ trong một khoảng nhỏ của khung, không để mặt hay tay trôi ra góc
    const keepClose = (now: number, late: number, frame: number) => now + EASY_LIMIT(late - now, (0.13 * frame) / zoom);
    return {
      x: keepClose(lookX(t0), smoothOverPast(lookX, t0, response), CANVAS_WIDTH) + panX,
      y: keepClose(part(t0).y, smoothOverPast((t) => part(t).y, t0, response), CANVAS_HEIGHT) + panY,
    };
  }
  const adultHead = headOffset("male_adult", "pose_standing").y;

  const at = (t: number | undefined) => evaluateActorAtTime(actor, t, durationSec);
  const x = (t: number | undefined) => at(t).groundCoords.x;
  const look = (t: number | undefined) => (at(t).facing === "left" ? -roomPx : roomPx);
  const y = (t: number | undefined) => {
    const ev = at(t);
    // Có pan_y nghĩa là người viết đã tự căn: giữ nguyên độ cao chuẩn. Không có thì ngắm theo vóc người và tư thế
    if (panY) return ev.groundCoords.y + preset.yOffset;
    const ratio = (headOffset(actor.base, ev.pose).y * (actor.scale ?? 1)) / adultHead;
    return ev.groundCoords.y + preset.yOffset * Math.max(0.15, Math.min(1.5, ratio));
  };
  const lying = (t: number | undefined) => {
    const ev = at(t);
    if (!ev.pose.startsWith("pose_lying") && ev.pose !== "pose_floating_corpse" && ev.pose !== "pose_slumped_desk") return 0;
    return headOffset(actor.base, ev.pose).x * 0.8 * (actor.scale ?? 1) * (ev.facing === "left" ? -1 : 1);
  };

  const follow = config.follow ?? "smooth";
  if (currentTimeSec === undefined || follow === "locked") {
    return { x: x(currentTimeSec) + look(currentTimeSec) + lying(currentTimeSec) + panX, y: y(currentTimeSec) + panY };
  }
  const response = FOLLOW_RESPONSE[follow];
  return {
    x:
      smoothOverPast((t) => x(t) + lying(t), currentTimeSec, response) +
      (roomPx ? smoothOverPast(look, currentTimeSec, LOOK_RESPONSE) : 0) +
      panX,
    y: smoothOverPast(y, currentTimeSec, response) + panY,
  };
}

/**
 * Resolves focus center point in world coordinate for a given camera config.
 * `flat`: cảnh nhìn từ trên xuống mặt bàn, không có mặt đất Y=800.
 */
export function resolveTargetPoint(
  cameraConfig: DirectorCameraConfig | CameraKeyframe | undefined,
  actors: ActorConfig[] = [],
  currentTimeSec?: number,
  durationSec: number = 6,
  zoomNow?: number,
  flat = false
): Point2D {
  const shot = cameraConfig?.shot || "wide";
  const preset = CAMERA_SHOT_PRESETS[shot] || CAMERA_SHOT_PRESETS.wide;
  const zoom = zoomNow ?? cameraConfig?.zoom ?? preset.defaultZoom;
  const panX = cameraConfig?.pan_x || 0;
  const panY = cameraConfig?.pan_y || 0;

  if (flat) return { x: CANVAS_WIDTH / 2 + panX, y: CANVAS_HEIGHT / 2 + panY };

  // Không để nửa dưới khung là đất trống. pan_y dương là cố ý nhìn xuống (dấu chân, vật rơi) nên được giữ nguyên
  const angle = cameraConfig?.angle;
  if (isPartShot(shot)) {
    const subject = actors.find((a) => a.id === cameraConfig?.target_actor_id) ?? (cameraConfig?.target_point ? undefined : actors[0]);
    if (subject) return trackActor(subject, cameraConfig!, shot, zoom, currentTimeSec, durationSec);
  }
  const frame = (p: Point2D): Point2D => (angle && angle !== "eye" ? { x: p.x, y: angledY(angle, zoom) + panY } : panY > 0 ? p : { x: p.x, y: Math.min(p.y, groundLimitY(zoom)) });

  // 1. Target by Specific Actor (Dynamic Tracking)
  if (cameraConfig?.target_actor_id) {
    const actor = actors.find((a) => a.id === cameraConfig.target_actor_id);
    if (actor) return frame(trackActor(actor, cameraConfig, shot, zoom, currentTimeSec, durationSec));
  }

  // Ngắm món đồ: đặt nó đúng giữa khung
  if (cameraConfig?.target_point) {
    return { x: cameraConfig.target_point.x + panX, y: cameraConfig.target_point.y + panY };
  }

  // 2. Target by Specific Slot
  if (cameraConfig?.target_slot) {
    const slotCoords = getSlotCoordinates(cameraConfig.target_slot);
    return frame({ x: slotCoords.x + panX, y: slotCoords.y + preset.yOffset + panY });
  }

  // 3. Fallback: If close-up/medium shot but no target specified, lock to first actor
  if (cameraConfig && (shot === "close_up" || shot === "extreme_close_up" || shot === "medium") && actors.length > 0) {
    return frame(trackActor(actors[0], cameraConfig, shot, zoom, currentTimeSec, durationSec));
  }

  // 4. Default: giữa sân khấu, đường chân trời tự giữ nguyên chỗ khi zoom
  const limit = groundLimitY(zoom);
  const y = NO_TARGET_SHOTS.has(shot) ? (Math.abs(zoom - 1) < 0.001 ? CANVAS_HEIGHT / 2 : limit) : Math.min(limit, GROUND_Y + preset.yOffset);
  return { x: CANVAS_WIDTH / 2 + panX, y: angle && angle !== "eye" ? angledY(angle, zoom) + panY : y + panY };
}

/**
 * Standard alias for resolveTargetPoint
 */
export const resolveCameraFocus = resolveTargetPoint;

/**
 * Builds SVG transform string with screen center pivot (960, 540) and parallax damping.
 */
export function buildLayerTransform(
  target: Point2D,
  zoom: number,
  dutchAngle: number,
  shakeOffset: Point2D,
  shakeAngle: number,
  parallaxFactor: number = 1.0,
  extra: { zoom?: number; shiftX?: number; squash?: number } = {}
): string {
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2;

  // Parallax shifts target relative to center
  const effTargetX = cx + (target.x - cx) * parallaxFactor;
  const effTargetY = cy + (target.y - cy) * parallaxFactor;

  // Parallax also softly scales zoom (distant skies zoom less)
  const effZoom = (1 + (zoom - 1) * Math.min(1.0, parallaxFactor * 1.1)) * (extra.zoom ?? 1);
  const scale = extra.squash && extra.squash !== 1 ? `${effZoom}, ${effZoom * extra.squash}` : `${effZoom}`;

  const finalDutch = dutchAngle + shakeAngle * parallaxFactor;
  const finalShakeX = shakeOffset.x * parallaxFactor;
  const finalShakeY = shakeOffset.y * parallaxFactor;

  return `translate(${cx + finalShakeX}, ${cy + finalShakeY}) rotate(${finalDutch}) scale(${scale}) translate(${-effTargetX - (extra.shiftX ?? 0)}, ${-effTargetY})`;
}

/**
 * Standard alias for buildLayerTransform
 */
export const getCameraTransformMatrix = buildLayerTransform;

interface SingleShotEval {
  pitch: number;
  /** Nền xa co giãn và trôi riêng: dùng cho dolly_zoom và arc */
  bgZoom: number;
  bgShift: number;
  target: Point2D;
  zoom: number;
  dutchAngle: number;
  shot: CameraShotType;
  shake: { offset: Point2D; angle: number };
  isImpact: boolean;
  foregrounds: EvaluatedForeground[];
  focus: FocusWeight[];
  motionProgress: number;
  isMoving: boolean;
}

const HIT_SEC = 1.4;

/**
 * Rung đúng lúc. "heavy_jumpscare" trong một keyframe là một cú đập rồi tắt dần;
 * đặt ở cấp cảnh mà không ghi giờ thì rung suốt cảnh (động đất).
 */
function evaluateShake(
  own: CameraShakeIntensity | undefined,
  inherited: CameraShakeIntensity | undefined,
  options: CameraOperatorOptions,
  currentTime: number,
  windowStartSec: number,
  isKeyframe: boolean
): { shake: { offset: Point2D; angle: number }; isImpact: boolean } {
  const intensity = own ?? inherited ?? "none";
  const timed = options.shakeAtSec !== undefined || options.shakeDurationSec !== undefined;
  const start = options.shakeAtSec ?? (own !== undefined ? windowStartSec : 0);
  const since = currentTime - start;
  const still = { shake: { offset: { x: 0, y: 0 }, angle: 0 }, isImpact: false };
  if (intensity === "none" || since < 0) return still;

  const heavy = intensity === "heavy_jumpscare";
  let gain = 1;
  if (options.shakeDurationSec !== undefined) {
    const left = options.shakeDurationSec - since;
    if (left <= 0) return still;
    gain = Math.min(1, left / Math.max(0.15, options.shakeDurationSec * 0.35));
  } else if (heavy && (timed || (isKeyframe && own !== undefined))) {
    if (since > HIT_SEC) return still;
    gain = Math.exp(-3 * since) * (1 - since / HIT_SEC) * 1.6;
  }
  if (!heavy && timed) gain *= Math.min(1, since / 0.4);
  const raw = generateCameraShake(intensity, heavy ? since : currentTime);
  return {
    shake: { offset: { x: raw.offset.x * gain, y: raw.offset.y * gain }, angle: raw.angle * gain },
    isImpact: heavy && since < 0.16,
  };
}

function evaluateFocus(
  options: CameraOperatorOptions,
  currentTime: number,
  windowStartSec: number,
  windowEndSec: number
): FocusWeight[] {
  const focus = options.focus;
  if (!focus) return [];
  const strength = focus.strength ?? 1;
  if (!focus.shift_to) return [{ on: focus.on, strength, weight: 1 }];
  const start = focus.shiftAtSec ?? (windowStartSec + windowEndSec) / 2;
  const k = applyEasing((currentTime - start) / Math.max(0.1, focus.shiftDurationSec ?? 0.8), "ease_in_out");
  return [
    { on: focus.on, strength, weight: 1 - k },
    { on: focus.shift_to, strength, weight: k },
  ].filter((f) => f.weight > 0);
}

const EASY_LIMIT = (value: number, limit: number) => limit * Math.tanh(value / limit);

/** Vật sát ống kính trôi nhanh hơn cảnh khi máy đi, và nở ra nhanh hơn khi máy tiến vào. */
function evaluateForeground(
  config: CameraForegroundConfig | undefined,
  now: { target: Point2D; zoom: number },
  start: { target: Point2D; zoom: number },
  subjectWorldX: number | undefined,
  age: number
): EvaluatedForeground[] {
  if (!config || config.type === "none") return [];
  const free = config.type === "iron_bars"; // song sắt lặp vô tận nên không cần giới hạn
  const rawX = -(now.target.x - start.target.x) * now.zoom * 1.5;
  const rawY = -(now.target.y - start.target.y) * now.zoom * 1.5;
  return [
    {
      config,
      age,
      opacity: 1,
      shiftX: free ? rawX : EASY_LIMIT(rawX, config.type === "leaves" ? 420 : 130),
      shiftY: EASY_LIMIT(rawY, 120),
      scale: Math.max(0.75, Math.min(2.4, 1 + (now.zoom / start.zoom - 1) * 1.6)),
      subjectX: Math.max(
        480,
        Math.min(1440, CANVAS_WIDTH / 2 + ((subjectWorldX ?? start.target.x) - start.target.x) * start.zoom)
      ),
    },
  ];
}

/**
 * Evaluates a single shot config (either a standalone DirectorCameraConfig or one CameraKeyframe)
 * within the time window [windowStartSec, windowEndSec].
 */
function evaluateSingleShot(
  shotConfig: DirectorCameraConfig | CameraKeyframe | undefined,
  actors: ActorConfig[],
  currentTimeSec: number | undefined,
  sceneDurationSec: number,
  windowStartSec: number,
  windowEndSec: number,
  scene?: DirectorCameraConfig,
  flat = false,
  isStartProbe = false
): SingleShotEval {
  // Keyframe không ghi thì lấy theo cài đặt chung của cảnh. Giờ rung đi cùng với kiểu rung, không trộn hai nơi
  const ownShake = shotConfig?.shake;
  const shakeSource = scene && ownShake === undefined ? scene : shotConfig;
  const options: CameraOperatorOptions = {
    follow: shotConfig?.follow ?? scene?.follow,
    look_room: shotConfig?.look_room ?? scene?.look_room,
    angle: shotConfig?.angle ?? scene?.angle,
    foreground: shotConfig?.foreground ?? scene?.foreground,
    focus: shotConfig?.focus ?? scene?.focus,
    shakeAtSec: shakeSource?.shakeAtSec,
    shakeDurationSec: shakeSource?.shakeDurationSec,
  };
  const shot = shotConfig?.shot || "wide";
  const preset = CAMERA_SHOT_PRESETS[shot] || CAMERA_SHOT_PRESETS.wide;

  // Đồ vật nhỏ hơn người nhiều, cùng một cỡ cảnh thì máy phải vào gần hơn mới thấy rõ
  // Cận cảnh thì món đồ chiếm chừng một phần ba bề ngang
  const small = shot === "close_up" && shotConfig?.prop_width ? (CANVAS_WIDTH * 0.32) / shotConfig.prop_width / preset.defaultZoom : undefined;
  const propZoom = shotConfig?.target_point && !shotConfig.target_actor_id ? (small === undefined ? 1.55 : Math.max(1.2, Math.min(2.45, small))) : 1;
  const subject = actors.find((a) => a.id === shotConfig?.target_actor_id) ?? (shotConfig?.target_point ? undefined : actors[0]);
  // Trẻ con, người thấp thì cận mặt phải vào gần hơn mới đầy khung
  const partZoom = isPartShot(shot) && subject ? 1 / Math.max(0.6, Math.min(1.3, (BODY_PROFILES[subject.base]?.stature ?? 1) * (subject.scale ?? 1) * (shot === "face" || shot === "eyes" ? BODY_PROFILES[subject.base]?.headScale ?? 1 : 1))) : 1;
  const baseZoom = shotConfig?.zoom ?? Math.min(isPartShot(shot) ? MAX_ZOOM : small ? 7 : 6, preset.defaultZoom * propZoom * partZoom);
  const baseDutch = shotConfig?.dutch_angle ?? preset.defaultDutch;

  const motion = shotConfig?.motion;
  const currentTime = currentTimeSec ?? 0;

  const panShift: Point2D = { x: 0, y: 0 };
  let currentZoom = baseZoom;
  let currentDutch = baseDutch;
  let motionProgress = 0;
  let isMoving = false;
  let bgZoom = 1;
  let bgShift = 0;

  if (motion && motion.type !== "static") {
    const defaultStart = windowStartSec;
    const defaultEnd = Math.max(windowStartSec, windowEndSec);
    const inside = (sec: number) => (motion.across ? sec : Math.max(0, Math.min(sceneDurationSec, sec)));
    const startSec = inside(motion.startTimeSec ?? defaultStart);
    const rawEnd = motion.endTimeSec ?? defaultEnd;
    const endSec = Math.max(startSec, inside(rawEnd));

    let rawProgress = 0;
    if (endSec <= startSec) {
      rawProgress = currentTime >= startSec ? 1 : 0;
    } else if (currentTime <= startSec) {
      rawProgress = 0;
    } else if (currentTime >= endSec) {
      rawProgress = 1;
    } else {
      rawProgress = (currentTime - startSec) / (endSec - startSec);
    }

    const easedProgress = applyEasing(rawProgress, motion.easing ?? "ease_in_out");
    motionProgress = easedProgress;
    isMoving = rawProgress > 0 && rawProgress < 1;

    // Target end state evaluation
    let endZoom = motion.endZoom;
    if (endZoom === undefined && motion.endShot) {
      endZoom = CAMERA_SHOT_PRESETS[motion.endShot]?.defaultZoom;
    }

    const endDutch = motion.endDutchAngle ?? baseDutch;

    switch (motion.type) {
      case "push_in": {
        const targetZoom = endZoom ?? (isPartShot(shot) ? baseZoom * 1.18 : Math.min(small ? 8.5 : propZoom > 1 ? 6 : 4.5, baseZoom * (propZoom > 1 ? 1.3 : 1.6)));
        currentZoom = baseZoom + (targetZoom - baseZoom) * easedProgress;
        break;
      }
      case "crash_zoom": {
        // Lao vào trong một phần tư giây, quá tay một chút rồi giật về
        const u = Math.max(0, currentTime - startSec) / 0.26;
        const k = u <= 0 ? 0 : u < 1 ? 1 - (1 - u) ** 3 : 1 + 0.07 * Math.exp(-(u - 1) * 2.2) * Math.sin((u - 1) * 5);
        currentZoom = baseZoom + ((endZoom ?? Math.min(MAX_ZOOM, baseZoom * 2)) - baseZoom) * k;
        break;
      }
      case "dolly_zoom": {
        currentZoom = baseZoom * (1 + 0.1 * easedProgress);
        bgZoom = 1 + 0.95 * easedProgress;
        break;
      }
      case "arc": {
        currentZoom = baseZoom * (1 + 0.06 * Math.sin(easedProgress * Math.PI));
        bgShift = (motion.endPanX ?? 420) * (easedProgress - 0.5);
        currentDutch = baseDutch + (easedProgress - 0.5) * 2.4;
        break;
      }
      case "drift": {
        panShift.x = ((motion.endPanX ?? 90) / Math.max(1, baseZoom * 0.6)) * (rawProgress - 0.5);
        break;
      }
      case "pull_out": {
        const targetZoom = endZoom ?? Math.max(0.9, baseZoom * 0.65);
        currentZoom = baseZoom + (targetZoom - baseZoom) * easedProgress;
        break;
      }
      case "pan_left": {
        const deltaX = motion.endPanX ?? -320;
        panShift.x = deltaX * easedProgress;
        break;
      }
      case "pan_right": {
        const deltaX = motion.endPanX ?? 320;
        panShift.x = deltaX * easedProgress;
        break;
      }
      case "tilt_up": {
        const deltaY = motion.endPanY ?? -220;
        panShift.y = deltaY * easedProgress;
        break;
      }
      case "tilt_down": {
        const deltaY = motion.endPanY ?? 220;
        panShift.y = deltaY * easedProgress;
        break;
      }
      case "follow_actor": {
        // Dynamic actor tracking is automatically evaluated at currentTime inside resolveTargetPoint
        if (endZoom !== undefined) {
          currentZoom = baseZoom + (endZoom - baseZoom) * easedProgress;
        }
        break;
      }
    }

    if (endDutch !== baseDutch) {
      currentDutch = baseDutch + (endDutch - baseDutch) * easedProgress;
    }
  }

  // Tính điểm ngắm SAU khi biết zoom, để khoảng trống trước mặt và đường chân trời luôn đúng với khung đang thấy
  const base = resolveTargetPoint(
    shotConfig ? { ...shotConfig, follow: options.follow, look_room: options.look_room, angle: options.angle } : undefined,
    actors, currentTimeSec, sceneDurationSec, currentZoom, flat
  );
  const target = clampCameraFocus({ x: base.x + panShift.x, y: base.y + panShift.y }, currentZoom);

  let foregrounds: EvaluatedForeground[] = [];
  if (!isStartProbe && !flat && options.foreground && options.foreground.type !== "none") {
    const start = evaluateSingleShot(
      shotConfig, actors, windowStartSec, sceneDurationSec, windowStartSec, windowEndSec, scene, flat, true
    );
    foregrounds = evaluateForeground(
      options.foreground, { target, zoom: currentZoom }, start,
      actors.length ? evaluateActorAtTime(subject ?? actors[0], windowStartSec, sceneDurationSec).groundCoords.x : undefined,
      currentTime - windowStartSec
    );
  }

  // Cận mặt, cận tay thì nền tự mờ như ống kính thật
  let focusNow = flat ? [] : evaluateFocus(options, currentTime, windowStartSec, windowEndSec);
  if (!flat && !options.focus && subject && isPartShot(shot) && shot !== "feet") focusNow = [{ on: subject.id, strength: shot === "bust" ? 0.55 : 0.8, weight: 1 }];
  return {
    pitch: options.angle === "low" ? -1 : options.angle === "high" ? 1 : 0,
    bgZoom,
    bgShift,
    target,
    zoom: currentZoom,
    dutchAngle: currentDutch,
    shot,
    ...evaluateShake(ownShake, scene?.shake, options, currentTime, windowStartSec, scene !== undefined),
    foregrounds,
    focus: focusNow,
    motionProgress,
    isMoving,
  };
}

function blendForegrounds(prev: EvaluatedForeground[], next: EvaluatedForeground[], t: number): EvaluatedForeground[] {
  const same = prev[0] && next[0] && JSON.stringify(prev[0].config) === JSON.stringify(next[0].config);
  if (same) {
    // Cùng một vật: giữ nó trên hình và lướt vị trí, không mờ đi rồi hiện lại
    const mix = (a: number, b: number) => a + (b - a) * t;
    const [a, b] = [prev[0], next[0]];
    return [{ ...b, shiftX: mix(a.shiftX, b.shiftX), shiftY: mix(a.shiftY, b.shiftY), scale: mix(a.scale, b.scale), subjectX: mix(a.subjectX, b.subjectX) }];
  }
  return [
    ...prev.map((f) => ({ ...f, opacity: f.opacity * (1 - t) })),
    ...next.map((f) => ({ ...f, opacity: f.opacity * t })),
  ];
}

function blendFocus(prev: FocusWeight[], next: FocusWeight[], t: number): FocusWeight[] {
  if (!prev.length && !next.length) return [];
  const all: FocusWeight[] = [{ on: "all", strength: 1, weight: 1 }];
  return [
    ...(prev.length ? prev : all).map((f) => ({ ...f, weight: f.weight * (1 - t) })),
    ...(next.length ? next : all).map((f) => ({ ...f, weight: f.weight * t })),
  ];
}

/** Độ sâu trong cảnh: âm là gần ống kính, dương là xa. Dùng để tính độ mờ. */
export const FOCUS_DEPTH = { foreground: -1.6, ground: 0, background: 2.4, sky: 3 } as const;

export function depthFromZIndex(zIndex: number): number {
  if (zIndex >= 30) return -0.4;
  if (zIndex >= 18) return 0;
  if (zIndex >= 10) return 0.8;
  return 1.6;
}

/**
 * Độ mờ (px trên màn hình) của một món khi máy đang lấy nét ở `focus`.
 * `depthOf` trả về độ sâu của món đang được lấy nét, undefined nếu không tìm thấy.
 */
export function focusBlurPx(
  focus: FocusWeight[],
  item: { id?: string; depth: number; isActor?: boolean },
  depthOf: (id: string) => number | undefined
): number {
  let px = 0;
  for (const f of focus) {
    const depth = f.on === "all" || (item.id !== undefined && f.on === item.id) ? undefined : depthOf(f.on);
    if (depth === undefined) continue;
    // Hai người đứng cùng lớp vẫn phải tách nét, nếu không đổi nét sẽ không thấy gì
    const gap = Math.max(Math.abs(item.depth - depth), item.isActor ? 1 : 0);
    px += f.weight * f.strength * 5.5 * gap;
  }
  return Math.min(18, px);
}

/** Chỗ để nhìn vào, chạm vào của một món đồ */
/** Đồ nhỏ trong cảnh rộng bao nhiêu px, để cận cảnh vào đủ gần. Công trình thì giữ cỡ cảnh như thường */
function propWidth(id: string | undefined, details: DetailItemConfig[]): number | undefined {
  const d = id === undefined ? undefined : details.find((x) => x.id === id) ?? details.find((x) => x.asset_id === id);
  if (!d || d.slot.startsWith("air")) return undefined;
  const { x0, x1, y0, y1 } = targetsOf([d], [])[0].box;
  return Math.max(x1 - x0, (y1 - y0) * 1.7);
}

function propPoint(id: string | undefined, details: DetailItemConfig[], structures: EnvironmentItemConfig[]): Point2D | undefined {
  if (!id) return undefined;
  const d = details.find((x) => x.id === id) ?? details.find((x) => x.asset_id === id);
  if (d) {
    const c = getSlotCoordinates(d.slot, d.offsetX, d.offsetY);
    return { x: c.x, y: c.y - 34 * (d.scale ?? 1) };
  }
  const s = structures.find((x) => x.asset_id === id);
  if (!s) return undefined;
  const c = getSlotCoordinates(s.slot, s.offsetX, s.offsetY);
  return { x: c.x, y: c.y - 150 * (s.scale ?? 1) };
}

/** Điền toạ độ cho các góc máy ngắm đồ vật, theo chỗ món đồ đang đứng lúc này */
export function aimAtProps<T extends DirectorCameraConfig | undefined>(
  camera: T,
  details: DetailItemConfig[] = [],
  structures: EnvironmentItemConfig[] = []
): T {
  if (!camera || !(camera.target_prop || camera.keyframes?.some((k) => k.target_prop))) return camera;
  return {
    ...camera,
    target_point: propPoint(camera.target_prop, details, structures),
    prop_width: propWidth(camera.target_prop, details),
    keyframes: camera.keyframes?.map((k) => (k.target_prop ? { ...k, target_point: propPoint(k.target_prop, details, structures), prop_width: propWidth(k.target_prop, details) } : k)),
  };
}

/**
 * Computes the full evaluated camera state at a given playback timestamp.
 * Supports both classic single-shot DirectorCameraConfig and Multi-Shot camera.keyframes timelines.
 */
export function evaluateCameraAtTime(
  cameraConfig: DirectorCameraConfig | undefined,
  actors: ActorConfig[] = [],
  currentTimeSec?: number,
  durationSec: number = 6,
  flat = false
): EvaluatedCameraState {
  const safeDuration = Math.max(0.5, durationSec);
  const currentTime = currentTimeSec ?? 0;

  let evalState: SingleShotEval;
  let activeShotIndex: number | undefined;
  let totalShots: number | undefined;
  let whipBlur = 0;
  let eyelid = 0;

  const rawKeyframes = cameraConfig?.keyframes;
  if (rawKeyframes && rawKeyframes.length > 0) {
    const sorted = [...rawKeyframes].sort((a, b) => a.startTimeSec - b.startTimeSec);
    totalShots = sorted.length;

    // Locate the active keyframe at currentTime
    let idx = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (currentTime >= sorted[i].startTimeSec) {
        idx = i;
      } else {
        break;
      }
    }
    activeShotIndex = idx;

    const activeKf = sorted[idx];
    const segStart = Math.max(0, activeKf.startTimeSec);
    const segEnd = idx < sorted.length - 1 ? Math.max(segStart, sorted[idx + 1].startTimeSec) : safeDuration;

    // Chớp mắt: nhắm ngay trước cú cắt, mở ngay sau
    if (sorted[idx + 1]?.transition === "blink") eyelid = Math.max(0, 1 - (segEnd - currentTime) / 0.12);
    if (idx > 0 && activeKf.transition === "blink") eyelid = Math.max(eyelid, 1 - (currentTime - segStart) / 0.24);
    eyelid = Math.min(1, eyelid);

    const currentEval = evaluateSingleShot(
      activeKf,
      actors,
      currentTimeSec,
      safeDuration,
      segStart,
      segEnd,
      cameraConfig,
      flat
    );

    // Smooth camera transition from previous keyframe when transition === "smooth"
    if (idx > 0 && (activeKf.transition === "smooth" || activeKf.transition === "whip")) {
      const whip = activeKf.transition === "whip";
      const transDur = Math.max(0.15, Math.min(whip ? 0.34 : activeKf.transitionDurationSec ?? 1.0, Math.max(0.15, segEnd - segStart)));
      const elapsed = currentTime - segStart;

      if (elapsed >= 0 && elapsed < transDur) {
        const prevKf = sorted[idx - 1];
        const prevStart = Math.max(0, prevKf.startTimeSec);
        const prevEval = evaluateSingleShot(
          prevKf,
          actors,
          currentTimeSec, // góc cũ vẫn tiếp tục bám người đang đi trong lúc lướt, nếu không máy sẽ khựng lại
          safeDuration,
          prevStart,
          segStart,
          cameraConfig,
          flat
        );

        const t = applyEasing(elapsed / transDur, activeKf.easing ?? "ease_in_out");
        if (whip) whipBlur = Math.sin((elapsed / transDur) * Math.PI) * 60;
        const mix = (a: number, b: number) => a + (b - a) * t;
        evalState = {
          pitch: mix(prevEval.pitch, currentEval.pitch),
          bgZoom: mix(prevEval.bgZoom, currentEval.bgZoom),
          bgShift: mix(prevEval.bgShift, currentEval.bgShift),
          target: {
            x: prevEval.target.x + (currentEval.target.x - prevEval.target.x) * t,
            y: prevEval.target.y + (currentEval.target.y - prevEval.target.y) * t,
          },
          zoom: prevEval.zoom + (currentEval.zoom - prevEval.zoom) * t,
          dutchAngle: prevEval.dutchAngle + (currentEval.dutchAngle - prevEval.dutchAngle) * t,
          shot: t >= 0.5 ? currentEval.shot : prevEval.shot,
          shake: {
            offset: {
              x: prevEval.shake.offset.x + (currentEval.shake.offset.x - prevEval.shake.offset.x) * t,
              y: prevEval.shake.offset.y + (currentEval.shake.offset.y - prevEval.shake.offset.y) * t,
            },
            angle: prevEval.shake.angle + (currentEval.shake.angle - prevEval.shake.angle) * t,
          },
          isImpact: currentEval.isImpact,
          foregrounds: blendForegrounds(prevEval.foregrounds, currentEval.foregrounds, t),
          focus: blendFocus(prevEval.focus, currentEval.focus, t),
          motionProgress: t,
          isMoving: true,
        };
      } else {
        evalState = currentEval;
      }
    } else {
      evalState = currentEval;
    }
  } else {
    evalState = evaluateSingleShot(
      cameraConfig,
      actors,
      currentTimeSec,
      safeDuration,
      0,
      safeDuration,
      undefined,
      flat
    );
  }

  const currentTarget = evalState.target;
  const currentZoom = evalState.zoom;
  const currentDutch = evalState.dutchAngle;

  const shake = evalState.shake;

  // Parallax layer transforms
  // Parallax factors:
  // Sky: 0.15 (distant celestial bodies drift very subtly)
  // Background: 0.45 (distant mountains / bamboo groves)
  // World: 1.0 (main ground line, structures, actors, details)
  // Foreground: 1.35 (fog waves, creeping branches move faster)
  const skyTransform = buildLayerTransform(currentTarget, currentZoom, currentDutch, shake.offset, shake.angle, 0.15, { zoom: 1 + (evalState.bgZoom - 1) * 0.6, shiftX: evalState.bgShift * 0.5 });
  const bgTransform = buildLayerTransform(currentTarget, currentZoom, currentDutch, shake.offset, shake.angle, 0.45, { zoom: evalState.bgZoom, shiftX: evalState.bgShift });
  const worldTransform = buildLayerTransform(currentTarget, currentZoom, currentDutch, shake.offset, shake.angle, 1.0, { squash: evalState.pitch > 0 ? 1 - 0.09 * evalState.pitch : 1 - 0.09 * evalState.pitch });
  const fgTransform = buildLayerTransform(currentTarget, currentZoom, currentDutch, shake.offset, shake.angle, 1.35);

  // Viewport bounds in world coordinate system
  const vpWidth = CANVAS_WIDTH / Math.max(0.1, currentZoom);
  const vpHeight = CANVAS_HEIGHT / Math.max(0.1, currentZoom);
  const viewportBounds = {
    minX: currentTarget.x - vpWidth / 2,
    minY: currentTarget.y - vpHeight / 2,
    width: vpWidth,
    height: vpHeight,
  };

  return {
    target: currentTarget,
    zoom: currentZoom,
    dutchAngle: currentDutch,
    shakeOffset: shake.offset,
    shakeAngle: shake.angle,
    shot: evalState.shot,
    motionProgress: evalState.motionProgress,
    isMoving: evalState.isMoving,
    pitch: evalState.pitch,
    whipBlur,
    eyelid,
    foregrounds: evalState.foregrounds,
    focus: evalState.focus,
    isImpact: evalState.isImpact,
    activeShotIndex,
    totalShots,
    bgZoom: evalState.bgZoom,
    worldTransform,
    skyTransform,
    bgTransform,
    fgTransform,
    viewportBounds,
  };
}
