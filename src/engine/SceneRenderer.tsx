import React, { useState, useRef, useEffect, useMemo } from "react";
import type {
  DirectorSceneScript,
  GroundSlotId,
  SelectedEntity,
  SlotId,
  EnvironmentItemConfig,
  ActorConfig,
  DetailItemConfig,
} from "./types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, ALL_SLOTS } from "./constants";
import { getSlotCoordinates } from "./layoutRouter";
import {
  STRUCTURE_RULES,
  DETAIL_RULES,
  AIR_LOWEST_Y,
  coordsToSlotAssignment,
  findNearestAllowedSlot,
  getAllowedSlotsForActor,
  getAllowedSlotsForDetail,
  getAllowedSlotsForStructure,
  getSlotType,
  isSlotAllowed,
  supportsContinuousAirPlacement,
  supportsContinuousGroundPlacement,
} from "./placementRules";
import { SvgDefs } from "./graphics/SvgDefs";
import { SkyLayer, BackgroundLayer, MainGroundLayer, ForegroundLayer } from "./graphics/Environments";
import { WeatherLayer } from "./graphics/WeatherLayer";
import { StructureRenderer } from "./graphics/Structures";
import { CharacterRig } from "./graphics/CharacterRig";
import { DetailRenderer } from "./graphics/Details";
import { SpaceDividerRenderer } from "./graphics/SpaceDivider";
import { POVHandLayer } from "./graphics/POVHandLayer";
import {
  TableSurfaceLayer,
  TabletopEdgeHandsLayer,
  TabletopPropRenderer,
  TABLETOP_PROP_CATALOG,
} from "./graphics/TabletopLayer";
import { soundEngine } from "./AudioSynthesizer";
import { evaluateActorAtTime } from "./motionUtils";
import { poseActor } from "./silhouette/actorPose";
import { propsNow, settleScene, targetsOf } from "./contacts";
import { steppingAside } from "./visible";
import { aimable, detailKey, hangScene, structureKey } from "./hangings";
import { carCamera, carViewAt, seatCar } from "./car";
import { outsideAt } from "./outside";
import { aimAtProps, evaluateCameraAtTime, CAMERA_SHOT_PRESETS, depthFromZIndex, FOCUS_DEPTH, focusBlurPx } from "./cameraUtils";
import { CameraForeground, Eyelids } from "./graphics/CameraForeground";
import {
  generateTimedSubtitleCues,
  getActiveSubtitleCue,
  SUBTITLE_LOOK,
  wrapSubtitle,
} from "./subtitleUtils";

import { DEFAULT_ART_STYLE, isIndoor, LIGHT_SOURCES } from "./silhouette/style";
import { keyLightOf, keySideOf, placeOf } from "./places";
import { backdropToWorld, castShadow, FloorLight, keyPower, LightShaft, resolveKeyLight } from "./silhouette/SetLight";
import { SilhouetteDefs } from "./silhouette/SilhouetteDefs";
import { CarScene } from "./silhouette/CarScene";
import { CabinSeats, SeatArm } from "./silhouette/CabinSeats";
import {
  SilhouetteBackdrop,
  SilhouetteDust,
  SilhouetteForeground,
  SilhouetteGround,
  SilhouetteSky,
} from "./silhouette/SilhouetteWorld";
import { CeilingCord, HouseBehind, SilhouetteDetail, SilhouetteStructure } from "./silhouette/SilhouetteAssets";
import { SilhouetteCharacter } from "./silhouette/SilhouetteCharacter";
import { attachCarriedActors } from "./pairPoses";
import { propStateAt, roomLightAt } from "./sceneEvents";

/** Nơi hợp với cửa ván then cài */
const RUSTIC_PLACES = new Set<string>(["thatched_house", "temple", "guard_hut", "village", "field", "forest", "graveyard", "riverside", "warehouse"]);

export type DragSnapMode = "strict_slot" | "allowed_offset";

interface SceneRendererProps {
  script: DirectorSceneScript;
  showGizmo?: boolean;
  showSubtitles?: boolean;
  showVignette?: boolean;
  showCameraHud?: boolean;
  currentTime?: number;
  selectedEntity?: SelectedEntity;
  activeActorId?: string | null;
  activeMotionHandle?: "start" | "target";
  interactiveDrag?: boolean;
  dragSnapMode?: DragSnapMode;
  onSelectEntity?: (entity: SelectedEntity) => void;
  onSelectActor?: (actorId: string) => void;
  onSelectSlot?: (slotId: SlotId) => void;
  onUpdateActorPosition?: (actorId: string, slot: SlotId, offsetX: number, offsetY: number) => void;
  onUpdateActorTargetPosition?: (actorId: string, targetSlot: SlotId, targetOffsetX: number, targetOffsetY: number) => void;
  onUpdateStructurePosition?: (structIndex: number, slot: GroundSlotId, offsetX: number, offsetY: number) => void;
  onUpdateDetailPosition?: (detailId: string, slot: SlotId, offsetX: number, offsetY: number) => void;
  onUpdateTabletopPropPosition?: (propId: string, x: number, y: number) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  /**
   * Màn hình Sửa cảnh: hình sạch, không vòng tròn, không mã, và kéo được ngay tại giây đang xem.
   * `baseOf` cho biết kéo người lúc này là dời chỗ nào: chỗ đứng đầu cảnh, hay đích của lần đi gần nhất. null thì không kéo được.
   */
  studio?: { baseOf: (actorId: string) => { slot: SlotId; offsetX?: number; offsetY?: number } | null };
}

interface DragSession {
  type: "actor" | "actor_target" | "structure" | "detail" | "tabletop_prop";
  id: string; // actorId, detailId, or String(index)
  index?: number;
  entityLabel: string;
  allowedSlots: SlotId[];
  ruleReason: string;
  initialPointerSvg: { x: number; y: number };
  initialEntityCoords: { x: number; y: number };
  currentCoords: { x: number; y: number };
  candidateSlot: SlotId;
  offsetX: number;
  offsetY: number;
  isSnapped: boolean;
  isOverAllowedZone: boolean;
  hasMoved: boolean;
  /** Chỗ đang thấy trên hình lệch bao nhiêu so với chỗ ghi trong cảnh (đang đi, hoặc được dời cho chạm bàn) */
  shift: { x: number; y: number };
}

/** Đang ở mấy giây nhìn nơi chốn từ bên ngoài thì vẽ nơi đó. Không có món nào của cảnh trong hình nên cũng không kéo, không chọn được */
export const SceneRenderer: React.FC<SceneRendererProps> = (props) => {
  const outside = outsideAt(props.script, props.currentTime);
  return outside ? <SceneStage {...props} script={outside} interactiveDrag={false} selectedEntity={undefined} onSelectEntity={undefined} /> : <SceneStage {...props} />;
};

const SceneStage: React.FC<SceneRendererProps> = ({
  script,
  showGizmo = false,
  showSubtitles = true,
  showVignette = true,
  showCameraHud = true,
  currentTime,
  selectedEntity,
  activeActorId = null,
  activeMotionHandle = "start",
  interactiveDrag = true,
  dragSnapMode = "allowed_offset",
  onSelectEntity,
  onSelectActor,
  onSelectSlot,
  onUpdateActorPosition,
  onUpdateActorTargetPosition,
  onUpdateStructurePosition,
  onUpdateDetailPosition,
  onUpdateTabletopPropPosition,
  svgRef: externalSvgRef,
  studio,
}) => {
  const { theme, lighting, dialogue } = script;
  // Món trùng với phông thì bỏ, món còn lại có chỗ tựa. Từ đây trở đi chỉ dùng danh sách này
  const hung = useMemo(() => hangScene(script), [script]);
  const { environment_items } = hung;
  // Kéo người cõng đi đâu thì người trên lưng theo tới đó
  // Trên xe thì ai ngồi cũng vào đúng một chiếc ghế
  const seated = hung.cabin?.actors ?? script.actors;
  const placed = useMemo(() => attachCarriedActors(seated ?? []), [seated]);
  // Đang chạy phim: dời chỗ, quay người, đặt tay cho chạm đúng vật. Đang sửa thì giữ nguyên chỗ người dùng đặt
  const playing = currentTime !== undefined;
  const settled = useMemo(
    () => (playing ? settleScene({ actors: placed, details: hung.details, environment_items: hung.environment_items, events: script.events, duration_sec: script.duration_sec }, placed) : undefined),
    [playing, placed, hung, script.events, script.duration_sec]
  );
  const actors = settled?.actors ?? placed;
  // Món đang được nhấc thì ở trên tay, món đã đặt thì ở chỗ mới. Máy quay, ánh sáng, hình vẽ cùng dùng danh sách này
  const props = settled && settled.tracks.length ? propsNow(settled, hung.details, currentTime!, script.duration_sec || 6) : undefined;
  const details = props?.details ?? hung.details;
  const perspective = script.perspective || "side_stage";
  const isSilhouette = (script.artStyle ?? DEFAULT_ART_STYLE) === "silhouette";
  const sceneTime = currentTime ?? 0;
  const sceneDuration = script.duration_sec || 6;
  // Đang sửa vị trí (không có đồng hồ) thì hiện đủ mọi món, kể cả món sẽ xuất hiện sau
  const events = settled?.events;
  const liveState = (...ids: (string | undefined)[]) => propStateAt(events, ids, sceneTime);
  const roomLight = roomLightAt(events, sceneTime, isSilhouette && currentTime !== undefined && lighting.sky_preset === "flickering_fluorescent");

  // Nguồn sáng thật trong cảnh: viền sáng của mỗi bóng đen quay về phía nguồn gần nhất
  const lightXs = useMemo(
    () =>
      [...environment_items, ...details.filter((d) => !hung.gone.has(detailKey(d.id)))]
        .filter((it) => LIGHT_SOURCES.has(it.asset_id))
        .map((it) => getSlotCoordinates(it.slot, it.offsetX, it.offsetY).x),
    [environment_items, details, hung]
  );
  // Nơi chốn và luồng sáng chính của phong cách bóng đen
  const place = placeOf(script);
  const indoor = isIndoor(place);
  const rustic = RUSTIC_PLACES.has(place);
  const keySide = keySideOf(script);
  const keyLight = isSilhouette && indoor && place !== "car" ? resolveKeyLight(place, keyLightOf(script), keySide, lighting, hung.yielded.has("window")) : null;
  const rimFilterAt = (x: number): string => {
    const nearest = lightXs.length ? lightXs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) : null;
    if (nearest !== null && Math.abs(nearest - x) < 620) {
      return nearest >= x ? "sil-rim-warm-right" : "sil-rim-warm-left";
    }
    if (keyLight && keyLight.id !== "top") return keyLight.x >= x ? "sil-rim-right" : "sil-rim-left";
    // Không có đèn gần: sáng theo trăng ở bên phải khung hình
    return x <= 1420 ? "sil-rim-right" : "sil-rim-left";
  };
  /** Bàn đã bày đồ của truyện hoặc có người gục lên thì bỏ chồng hồ sơ và ghế xoay vẽ sẵn, để thứ đang kể không bị lẫn */
  const tidyDesk = (item: EnvironmentItemConfig) => {
    if (item.asset_id !== "structure_office_desk_files") return false;
    const c = getSlotCoordinates(item.slot, item.offsetX, item.offsetY);
    const k = item.scale ?? 1;
    const top = c.y - 82 * k;
    const near = (x: number, reach: number) => Math.abs(x - c.x) < 104 * k + reach;
    return hung.details.some((d) => { const p = getSlotCoordinates(d.slot, d.offsetX, d.offsetY); return Math.abs(p.y - top) < 30 && near(p.x, 0); })
      || actors.some((p) => p.pose === "pose_slumped_desk" && near(getSlotCoordinates(p.slot, p.offsetX).x, 90));
  };
  /** Đồ nhỏ bày trên mặt bàn, mặt kệ: có viền sáng như người thì mới tách khỏi mặt bàn đen */
  const onTable = (d: DetailItemConfig) => !d.slot.startsWith("air") && (d.offsetY ?? 0) < -40 && !LIGHT_SOURCES.has(d.asset_id) && !/wall|mirror|calendar|ghost|aura|smoke|mist/.test(d.asset_id);
  const noDriver = (item: EnvironmentItemConfig) => hung.cabin?.manned || item.driver === "none";
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const activeSvgRef = externalSvgRef || internalSvgRef;
  const worldLayerRef = useRef<SVGGElement | null>(null);

  // Trong ô tô: mỗi góc nhìn là một khung hình vẽ riêng, máy quay ngắm theo chỗ ngồi chứ không theo slot
  const car = useMemo(() => {
    if (!isSilhouette || place !== "car" || perspective === "tabletop_topdown") return undefined;
    const plan = seatCar(script);
    return { plan, ...carCamera(plan, script.camera) };
  }, [script, isSilhouette, place, perspective]);
  // Realtime Evaluated Camera State
  const cameraState = car ? evaluateCameraAtTime(car.camera, [], currentTime, sceneDuration) : evaluateCameraAtTime(
    aimAtProps(script.camera, aimable(details, hung), aimable(environment_items, hung)),
    actors,
    currentTime,
    script.duration_sec || 6,
    perspective === "tabletop_topdown"
  );

  // Lấy nét: độ sâu của từng món suy ra từ zIndex (cùng giá trị mặc định với thứ tự vẽ bên dưới)
  const { focus, foregrounds } = cameraState;
  const depthOf = (id: string): number | undefined => {
    if (id === "foreground") return FOCUS_DEPTH.foreground;
    if (id === "background") return FOCUS_DEPTH.background;
    const actor = actors.find((a) => a.id === id);
    if (actor) return depthFromZIndex(actor.zIndex ?? 20);
    const detail = details.find((d) => d.id === id);
    if (detail) return depthFromZIndex(detail.zIndex ?? 30);
    const item = environment_items.find((e) => e.asset_id === id);
    return item ? depthFromZIndex(item.zIndex ?? 10) : undefined;
  };
  const blurOf = (depth: number, id?: string, isActor = false) => focusBlurPx(focus, { id, depth, isActor }, depthOf);
  /** Bộ lọc mờ cho một món trong lớp chính. Làm tròn 0,5px để các món dùng chung bộ lọc */
  const focusFilter = (depth: number, id?: string, isActor = false): string | undefined => {
    const px = Math.round(blurOf(depth, id, isActor) * 2);
    return px > 0 ? `url(#cam-focus-${px})` : undefined;
  };
  const backdropBlur = 1.3 + (focus.length ? Math.max(0, blurOf(FOCUS_DEPTH.background, "background") / (1 + (cameraState.zoom - 1) * 0.495) - 1) : 0);
  /** Người đang được quay qua vai thì không đứng thêm một lần nữa trong cảnh */
  const shoulderOpacity = (id: string) =>
    foregrounds.reduce((o, f) => (f.config.type === "shoulder" && f.config.actor_id === id ? Math.max(0, o - f.opacity) : o), 1);
  const toWorld = backdropToWorld(cameraState, cameraState.bgZoom);
  // Đèn trong phòng tắt thì chụp đèn trần tắt theo, còn trăng ngoài cửa sổ vẫn sáng
  const shaftPower = keyLight ? keyPower(keyLight, sceneTime, Boolean(lighting.thunder_flash)) * (keyLight.id === "top" ? 1 - roomLight.dark : 1) : 0;
  /** Bóng của một vật ngả ra xa ngọn đèn gần nhất, không có đèn thì theo cửa sổ hoặc trăng */
  const shadowAt = (x: number) => {
    const lamp = lightXs.length ? lightXs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) : null;
    const source = lamp !== null && Math.abs(lamp - x) > 24 && Math.abs(lamp - x) < 620 ? { x: lamp, y: GROUND_Y - 260 } : keyLight ?? (indoor ? null : { x: 1900, y: 60 });
    const s = castShadow(x, source);
    return { ...s, alpha: s.alpha * (1 - 0.6 * roomLight.dark) };
  };

  // Cận một món đồ thì ai đứng che nó phải tránh ra. Chỉ lúc chạy phim, đang sửa cảnh thì vẫn thấy đủ mọi người
  const aside = useMemo(() => (playing && isSilhouette && !car ? targetsOf(details, environment_items) : undefined), [playing, isSilhouette, car, details, environment_items]);
  const hiddenNow = aside ? steppingAside(script, actors, aside, sceneTime) : undefined;

  // Realtime Timed Subtitle Cues (Splits long paragraph into bite-sized sequential 1-line cues)
  const subtitleCues = React.useMemo(() => {
    return generateTimedSubtitleCues(dialogue, script.duration_sec || 6);
  }, [dialogue, script.duration_sec]);

  const activeCue = React.useMemo(() => {
    return getActiveSubtitleCue(subtitleCues, currentTime);
  }, [subtitleCues, currentTime]);

  const [dragSession, setDragSession] = useState<DragSession | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const lastSnapRef = useRef<boolean>(false);

  /** Chỗ vẽ món đang kéo */
  const dragAt = dragSession && { x: dragSession.currentCoords.x + dragSession.shift.x, y: dragSession.currentCoords.y + dragSession.shift.y };

  const effectiveSelection: SelectedEntity =
    selectedEntity !== undefined
      ? selectedEntity
      : activeActorId
      ? { type: "actor", id: activeActorId }
      : null;

  const getSelectionRuleInfo = (
    entity: SelectedEntity
  ): { allowedSlots: SlotId[]; reason: string; label: string } | null => {
    if (!entity) return null;
    if (entity.type === "actor") {
      const actor = actors.find((a) => a.id === entity.id);
      if (!actor) return null;
      const rule = getAllowedSlotsForActor(actor);
      return { ...rule, label: `Nhân vật: ${actor.id}` };
    }
    if (entity.type === "structure") {
      const struct = environment_items[entity.index];
      if (!struct) return null;
      const rule = getAllowedSlotsForStructure(struct.asset_id);
      return { ...rule, label: `Công trình: ${STRUCTURE_RULES[struct.asset_id]?.name || struct.asset_id}` };
    }
    if (entity.type === "tabletop_prop") {
      const prop = script.tabletop_config?.props.find((p) => p.id === entity.id);
      if (!prop) return null;
      const meta = TABLETOP_PROP_CATALOG.find((m) => m.id === prop.asset_id);
      return {
        allowedSlots: [],
        reason: "Đặt tự do trên toàn bộ bề mặt bàn (X, Y)",
        label: `Đồ vật trên bàn: ${meta?.name || prop.asset_id}`,
      };
    }
    const detail = details.find((d) => d.id === entity.id);
    if (!detail) return null;
    const rule = getAllowedSlotsForDetail(detail.asset_id);
    return { ...rule, label: `Chi tiết: ${DETAIL_RULES[detail.asset_id]?.name || detail.asset_id}` };
  };

  const activeSelectionRules = getSelectionRuleInfo(effectiveSelection);
  const activeRuleAllowedSlots = dragSession?.allowedSlots ?? activeSelectionRules?.allowedSlots ?? null;

  // Unified Layer 2 Render Entities sorted by zIndex / layer depth
  type UnifiedRenderItem =
    | { type: "structure"; item: EnvironmentItemConfig; index: number; z: number }
    | { type: "actor"; actor: ActorConfig; index: number; z: number }
    | { type: "detail"; detail: DetailItemConfig; index: number; z: number };

  const unifiedRenderEntities: UnifiedRenderItem[] = useMemo(() => {
    const list: UnifiedRenderItem[] = [];

    environment_items.forEach((item, index) => {
      if (hung.gone.has(structureKey(index))) return;
      const z = item.zIndex !== undefined ? item.zIndex : 10 + index * 0.05;
      list.push({ type: "structure", item, index, z });
    });

    actors.forEach((actor, index) => {
      const z = actor.zIndex !== undefined ? actor.zIndex : 20 + index * 0.05;
      list.push({ type: "actor", actor, index, z });
    });

    details.forEach((detail, index) => {
      if (hung.gone.has(detailKey(detail.id))) return;
      const z = detail.zIndex !== undefined ? detail.zIndex : 30 + index * 0.05;
      list.push({ type: "detail", detail, index, z });
    });

    return list.sort((a, b) => {
      if (studio) return a.z - b.z;
      const isDraggingA =
        (dragSession?.type === "structure" && a.type === "structure" && dragSession.index === a.index) ||
        (dragSession?.type === "actor" && a.type === "actor" && dragSession.id === a.actor.id) ||
        (dragSession?.type === "detail" && a.type === "detail" && dragSession.id === a.detail.id);
      const isDraggingB =
        (dragSession?.type === "structure" && b.type === "structure" && dragSession.index === b.index) ||
        (dragSession?.type === "actor" && b.type === "actor" && dragSession.id === b.actor.id) ||
        (dragSession?.type === "detail" && b.type === "detail" && dragSession.id === b.detail.id);

      if (isDraggingA && !isDraggingB) return 1;
      if (!isDraggingA && isDraggingB) return -1;
      return a.z - b.z;
    });
  }, [environment_items, actors, details, dragSession, studio, hung]);

  // Helper: Convert client PointerEvent to SVG World (0..1920, Y=800) coordinates, automatically inverting Camera Matrix
  const getSvgCoordinates = (e: React.PointerEvent | PointerEvent): { x: number; y: number } => {
    const svg = activeSvgRef.current;
    if (!svg) return { x: e.clientX, y: e.clientY };

    try {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const ctm = worldLayerRef.current?.getScreenCTM() || svg.getScreenCTM();
      if (ctm) {
        const transformed = pt.matrixTransform(ctm.inverse());
        return { x: transformed.x, y: transformed.y };
      }
    } catch {
      // Fallback
    }

    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const selectAndStartDrag = (
    e: React.PointerEvent,
    entity: Exclude<SelectedEntity, null>,
    entityCoords: { x: number; y: number },
    currentSlot: SlotId,
    offsetX = 0,
    offsetY = 0,
    sessionTypeOverride?: DragSession["type"],
    shift = { x: 0, y: 0 }
  ) => {
    const rule = getSelectionRuleInfo(entity);
    if (!rule) return;

    if (onSelectEntity) onSelectEntity(entity);
    if (entity.type === "actor" && onSelectActor) onSelectActor(entity.id);

    const svgPt = getSvgCoordinates(e);

    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // In case element capture is not supported
    }

    const sessionType = sessionTypeOverride || entity.type;

    const session: DragSession = {
      type: sessionType,
      id: entity.type === "structure" ? String(entity.index) : entity.id,
      index: entity.type === "structure" ? entity.index : undefined,
      entityLabel:
        sessionType === "actor_target" && entity.type === "actor"
          ? `Đích B: ${entity.id}`
          : rule.label,
      allowedSlots: rule.allowedSlots,
      ruleReason: rule.reason,
      initialPointerSvg: svgPt,
      initialEntityCoords: entityCoords,
      currentCoords: entityCoords,
      candidateSlot: isSlotAllowed(currentSlot, rule.allowedSlots)
        ? currentSlot
        : findNearestAllowedSlot(entityCoords.x, entityCoords.y, rule.allowedSlots).slot.id,
      offsetX,
      offsetY,
      isSnapped: offsetX === 0 && offsetY === 0,
      isOverAllowedZone: true,
      hasMoved: false,
      shift,
    };

    dragSessionRef.current = session;
    setDragSession(session);
    lastSnapRef.current = false;
  };

  // Start dragging Actor (Point A)
  const handleActorPointerDown = (e: React.PointerEvent, actorId: string) => {
    if (!interactiveDrag) return;
    e.stopPropagation();

    const actor = actors.find((a) => a.id === actorId);
    if (!actor) return;

    const own = studio ? studio.baseOf(actorId) : actor;
    if (!own) {
      onSelectEntity?.({ type: "actor", id: actorId });
      return;
    }
    const actorCoords = getSlotCoordinates(own.slot, own.offsetX, own.offsetY);
    const shown = studio ? evaluateActorAtTime(actor, currentTime, sceneDuration)[isSilhouette ? "groundCoords" : "coords"] : actorCoords;
    selectAndStartDrag(
      e,
      { type: "actor", id: actorId },
      actorCoords,
      own.slot,
      own.offsetX || 0,
      own.offsetY || 0,
      undefined,
      { x: shown.x - actorCoords.x, y: shown.y - actorCoords.y }
    );
  };

  // Start dragging Actor Motion Destination (Point B)
  const handleActorTargetPointerDown = (e: React.PointerEvent, actorId: string) => {
    if (!interactiveDrag) return;
    e.stopPropagation();

    const actor = actors.find((a) => a.id === actorId);
    if (!actor || !actor.motion) return;

    const targetCoords = getSlotCoordinates(
      actor.motion.targetSlot,
      actor.motion.targetOffsetX,
      actor.motion.targetOffsetY
    );
    selectAndStartDrag(
      e,
      { type: "actor", id: actorId },
      targetCoords,
      actor.motion.targetSlot,
      actor.motion.targetOffsetX || 0,
      actor.motion.targetOffsetY || 0,
      "actor_target"
    );
  };

  // Start dragging Structure
  const handleStructurePointerDown = (e: React.PointerEvent, index: number) => {
    if (!interactiveDrag) return;
    e.stopPropagation();

    const struct = environment_items[index];
    if (!struct) return;

    const structCoords = getSlotCoordinates(struct.slot, struct.offsetX, struct.offsetY);
    selectAndStartDrag(
      e,
      { type: "structure", index },
      structCoords,
      struct.slot,
      struct.offsetX || 0,
      struct.offsetY || 0
    );
  };

  // Start dragging Detail / Scene Prop
  const handleDetailPointerDown = (e: React.PointerEvent, detailId: string) => {
    if (!interactiveDrag) return;
    e.stopPropagation();

    const detail = hung.details.find((d) => d.id === detailId);
    if (!detail) return;

    const detailCoords = getSlotCoordinates(detail.slot, detail.offsetX, detail.offsetY);
    const now = details.find((d) => d.id === detailId) ?? detail;
    const shown = getSlotCoordinates(now.slot, now.offsetX, now.offsetY);
    const live = liveState(detail.id, detail.asset_id);
    selectAndStartDrag(
      e,
      { type: "detail", id: detailId },
      detailCoords,
      detail.slot,
      detail.offsetX || 0,
      detail.offsetY || 0,
      undefined,
      { x: shown.x + live.dx - detailCoords.x, y: shown.y + live.dy - detailCoords.y }
    );
  };

  const handleTabletopPropPointerDown = (e: React.PointerEvent, propId: string) => {
    e.stopPropagation();
    const prop = script.tabletop_config?.props.find((p) => p.id === propId);
    if (!prop) return;
    if (onSelectEntity) onSelectEntity({ type: "tabletop_prop", id: propId });
    if (!interactiveDrag) return;
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // Safe catch
    }
    const pt = getSvgCoordinates(e);
    const meta = TABLETOP_PROP_CATALOG.find((m) => m.id === prop.asset_id);
    const session: DragSession = {
      type: "tabletop_prop",
      id: propId,
      entityLabel: meta?.name || prop.asset_id,
      allowedSlots: [],
      ruleReason: "Đặt tự do trên mặt bàn",
      initialPointerSvg: pt,
      initialEntityCoords: { x: prop.x, y: prop.y },
      currentCoords: { x: prop.x, y: prop.y },
      candidateSlot: "center",
      offsetX: 0,
      offsetY: 0,
      isSnapped: false,
      isOverAllowedZone: true,
      hasMoved: false,
      shift: { x: 0, y: 0 },
    };
    dragSessionRef.current = session;
    setDragSession(session);
  };

  // Commit drag to parent state ONLY on release and strictly within allowed slots
  const commitDragSession = () => {
    const session = dragSessionRef.current;
    if (!session) return;

    dragSessionRef.current = null;
    setDragSession(null);

    if (!session.hasMoved) return;

    if (session.type === "tabletop_prop" && onUpdateTabletopPropPosition) {
      onUpdateTabletopPropPosition(
        session.id,
        Math.round(session.currentCoords.x),
        Math.round(session.currentCoords.y)
      );
      return;
    }

    const finalSlot = session.candidateSlot;
    const useZeroOffset = dragSnapMode === "strict_slot" || !session.isOverAllowedZone;
    const finalOffsetX = useZeroOffset ? 0 : session.offsetX;
    const finalOffsetY = useZeroOffset ? 0 : session.offsetY;

    if (useZeroOffset) {
      soundEngine.triggerSnapClick();
    }

    if (session.type === "actor" && onUpdateActorPosition) {
      onUpdateActorPosition(session.id, finalSlot, finalOffsetX, finalOffsetY);
    } else if (session.type === "actor_target" && onUpdateActorTargetPosition) {
      onUpdateActorTargetPosition(session.id, finalSlot, finalOffsetX, finalOffsetY);
    } else if (
      session.type === "structure" &&
      onUpdateStructurePosition &&
      session.index !== undefined
    ) {
      onUpdateStructurePosition(session.index, finalSlot as GroundSlotId, finalOffsetX, 0);
    } else if (session.type === "detail" && onUpdateDetailPosition) {
      onUpdateDetailPosition(session.id, finalSlot, finalOffsetX, finalOffsetY);
    }
  };

  // Click anywhere along continuous Ground Line Y = 800px to place selected actor (Point A/B) or detail there
  const handleGroundRunwayClick = (e: React.MouseEvent) => {
    if (!interactiveDrag || !effectiveSelection || !activeRuleAllowedSlots) return;
    if (!supportsContinuousGroundPlacement(activeRuleAllowedSlots)) return;
    e.stopPropagation();

    const pt = getSvgCoordinates(e as unknown as React.PointerEvent);
    const clickX = Math.max(80, Math.min(1840, Math.round(pt.x)));
    const assigned =
      dragSnapMode === "strict_slot"
        ? { slot: findNearestAllowedSlot(clickX, GROUND_Y, activeRuleAllowedSlots).slot.id, offsetX: 0, offsetY: 0 }
        : coordsToSlotAssignment(clickX, GROUND_Y, activeRuleAllowedSlots);

    soundEngine.triggerSnapClick();

    if (effectiveSelection.type === "actor") {
      if (activeMotionHandle === "target" && onUpdateActorTargetPosition) {
        onUpdateActorTargetPosition(effectiveSelection.id, assigned.slot, assigned.offsetX, 0);
      } else if (onUpdateActorPosition) {
        onUpdateActorPosition(effectiveSelection.id, assigned.slot, assigned.offsetX, 0);
      }
    } else if (effectiveSelection.type === "detail" && onUpdateDetailPosition) {
      onUpdateDetailPosition(effectiveSelection.id, assigned.slot, assigned.offsetX, 0);
    }
  };

  // Move drag handler (supports continuous ground/air placement & constrained structure slots)
  const handleSvgPointerMove = (e: React.PointerEvent) => {
    const session = dragSessionRef.current;
    if (!session) return;
    e.preventDefault();

    const currSvg = getSvgCoordinates(e);
    const dx = currSvg.x - session.initialPointerSvg.x;
    const dy = currSvg.y - session.initialPointerSvg.y;
    const hasMoved = session.hasMoved || Math.hypot(dx, dy) > 4;

    if (session.type === "tabletop_prop") {
      const nextX = Math.max(100, Math.min(1820, Math.round(session.initialEntityCoords.x + dx)));
      const nextY = Math.max(100, Math.min(980, Math.round(session.initialEntityCoords.y + dy)));
      const nextSession: DragSession = {
        ...session,
        currentCoords: { x: nextX, y: nextY },
        hasMoved,
      };
      dragSessionRef.current = nextSession;
      setDragSession(nextSession);
      return;
    }

    const targetX = Math.max(80, Math.min(1840, session.initialEntityCoords.x + dx));
    let targetY = Math.max(130, Math.min(GROUND_Y + 60, session.initialEntityCoords.y + dy));

    const hasGroundAllowed = session.allowedSlots.some((s) => getSlotType(s) === "ground");
    const hasAirAllowed = session.allowedSlots.some((s) => getSlotType(s) === "air");
    const isContinuousGround = supportsContinuousGroundPlacement(session.allowedSlots);
    const isContinuousAir = supportsContinuousAirPlacement(session.allowedSlots);

    // Đồ đặt trên bàn, người ngồi trên giường: kéo ngang thì giữ nguyên độ cao. Riêng đồ vật thì kéo lên xuống được
    const startLift = Math.min(0, session.initialEntityCoords.y - GROUND_Y);
    const wasOnGroundPlane = session.initialEntityCoords.y > 640;
    let liftedY = GROUND_Y;
    if (session.type === "detail") {
      const rawY = session.initialEntityCoords.y + dy;
      liftedY = Math.abs(dy) < 30 && wasOnGroundPlane ? session.initialEntityCoords.y : rawY > GROUND_Y - 25 ? GROUND_Y : Math.max(GROUND_Y - 420, Math.round(rawY));
    } else if (session.type !== "structure" && wasOnGroundPlane) {
      liftedY = GROUND_Y + startLift;
    }

    // Lock entity onto its allowed height/plane
    let onGround = false;
    if (hasGroundAllowed && !hasAirAllowed) {
      targetY = liftedY;
      onGround = true;
    } else if (hasAirAllowed && !hasGroundAllowed) {
      targetY = Math.max(140, Math.min(AIR_LOWEST_Y, targetY));
    } else if (targetY > 640) {
      targetY = liftedY;
      onGround = true;
    } else {
      targetY = Math.max(140, Math.min(580, targetY));
    }

    const isOnContinuousPlane =
      (onGround && isContinuousGround) ||
      (!onGround && isContinuousAir);

    // Closest ALLOWED slot
    const nearestPool = onGround
      ? session.allowedSlots.filter((s) => getSlotType(s) === "ground")
      : session.allowedSlots;
    const { slot: closestAllowed, distance: allowedDist } = findNearestAllowedSlot(
      targetX,
      onGround ? GROUND_Y : targetY,
      nearestPool
    );

    // Detect hover near a FORBIDDEN slot (only when not moving along a continuous allowed plane)
    const hoveringDisallowed = isOnContinuousPlane
      ? false
      : Object.values(ALL_SLOTS).some(
          (s) =>
            !isSlotAllowed(s.id, session.allowedSlots) &&
            Math.hypot(targetX - s.x, targetY - s.y) < 115
        );

    const isSnapped =
      dragSnapMode === "strict_slot"
        ? allowedDist < 130 && !hoveringDisallowed
        : false;

    const isOverAllowedZone =
      dragSnapMode === "strict_slot"
        ? !hoveringDisallowed && allowedDist < 240
        : isOnContinuousPlane || !hoveringDisallowed;

    let finalX: number;
    let finalY: number;
    let offsetX = 0;
    let offsetY = 0;

    if (isSnapped) {
      finalX = closestAllowed.x;
      finalY = closestAllowed.y;
    } else if (dragSnapMode === "strict_slot") {
      // Smooth cursor preview while showing snap target back to closestAllowed
      finalX = targetX;
      finalY = targetY;
    } else if (isOnContinuousPlane) {
      // Free continuous placement ANYWHERE along Ground Line Y=800 (or continuous Air space)
      const assigned = coordsToSlotAssignment(targetX, onGround ? GROUND_Y : targetY, nearestPool);
      finalX = targetX;
      finalY = targetY;
      offsetX = assigned.offsetX;
      offsetY = onGround ? targetY - GROUND_Y : assigned.offsetY;
    } else {
      // Partially constrained asset (e.g. structure or incense bowl limited to specific anchors)
      const clampedX = Math.max(-200, Math.min(200, Math.round(targetX - closestAllowed.x)));
      const clampedY =
        getSlotType(closestAllowed.id) === "ground"
          ? (onGround ? targetY - GROUND_Y : 0)
          : Math.max(-160, Math.min(180, Math.round(targetY - closestAllowed.y)));
      finalX = Math.max(80, Math.min(1840, closestAllowed.x + clampedX));
      finalY = closestAllowed.y + clampedY;
      offsetX = Math.round(finalX - closestAllowed.x);
      offsetY = clampedY;
    }

    if (isSnapped && !lastSnapRef.current) {
      soundEngine.triggerSnapClick();
    }
    lastSnapRef.current = isSnapped;

    const nextSession: DragSession = {
      ...session,
      currentCoords: { x: finalX, y: finalY },
      candidateSlot: closestAllowed.id,
      offsetX,
      offsetY,
      isSnapped,
      isOverAllowedZone,
      hasMoved,
    };

    dragSessionRef.current = nextSession;
    setDragSession(nextSession);
  };

  // End drag
  const handleSvgPointerUp = (e: React.PointerEvent) => {
    if (dragSessionRef.current) {
      try {
        (e.currentTarget as Element).releasePointerCapture(e.pointerId);
      } catch {
        // Safe catch
      }
      commitDragSession();
    }
  };

  // Cleanup drag if pointer leaves or cancels
  useEffect(() => {
    const handleGlobalUp = () => commitDragSession();
    window.addEventListener("pointerup", handleGlobalUp);
    return () => window.removeEventListener("pointerup", handleGlobalUp);
  });

  return (
    <div
      className={`relative w-full aspect-video select-none overflow-hidden bg-black shadow-2xl rounded-lg border border-neutral-800 ${
        dragSession ? "cursor-grabbing" : ""
      }`}
    >
      <svg
        ref={activeSvgRef}
        viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
        className="w-full h-full block"
        xmlns="http://www.w3.org/2000/svg"
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
      >
        {/* COMMON SVG DEFINITIONS */}
        <SvgDefs />
        {isSilhouette && <SilhouetteDefs sky={lighting.sky_preset} tone={script.tone} zoom={cameraState.zoom} />}
        {focus.length > 0 && (
          <defs>
            <filter id="cam-backdrop-blur" x="-5%" y="-5%" width="110%" height="110%">
              <feGaussianBlur stdDeviation={backdropBlur.toFixed(2)} />
            </filter>
            {Array.from({ length: 36 }, (_, i) => i + 1).map((px) => (
              <filter key={px} id={`cam-focus-${px}`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation={(px / 2 / cameraState.zoom).toFixed(2)} />
              </filter>
            ))}
          </defs>
        )}

        {cameraState.whipBlur > 1 && (
          <defs>
            <filter id="cam-whip" filterUnits="userSpaceOnUse" x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT}>
              <feGaussianBlur stdDeviation={`${cameraState.whipBlur.toFixed(0)} 0`} />
            </filter>
          </defs>
        )}
        <g filter={cameraState.whipBlur > 1 ? "url(#cam-whip)" : undefined}>
        {perspective === "tabletop_topdown" ? (
          <g id="layer-tabletop-world" ref={worldLayerRef} transform={cameraState.worldTransform}>
            <TableSurfaceLayer
              surface={script.tabletop_config?.surface || "old_wood_table"}
              ambientLamp={script.tabletop_config?.ambient_lamp !== false}
            />
            {[...(script.tabletop_config?.props || [])]
              .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0))
              .map((prop) => {
                const isSelected =
                  effectiveSelection?.type === "tabletop_prop" && effectiveSelection.id === prop.id;
                const isBeingDragged =
                  dragSession?.type === "tabletop_prop" && dragSession.id === prop.id;
                const displayX = isBeingDragged ? dragSession.currentCoords.x : prop.x;
                const displayY = isBeingDragged ? dragSession.currentCoords.y : prop.y;
                const live = liveState(prop.id, prop.asset_id);
                // Vừa được đặt lên bàn: trượt vào từ mép gần nhất rồi nằm yên
                const slide = live.arrived < 0.7 ? (1 - live.arrived / 0.7) ** 3 : 0;
                const fromX = Math.abs(prop.x - 960) < 160 ? 0 : prop.x < 960 ? -900 : 900;
                const jitter = live.shake ? Math.sin(sceneTime * 60) * 3 * live.shake : 0;

                return (
                  <g
                    key={`tprop-${prop.id}`}
                    data-entity={`tabletop_prop:${prop.id}`}
                    opacity={live.arrived === Infinity ? live.opacity : 1}
                    transform={`translate(${displayX + live.dx + fromX * slide + jitter}, ${displayY + live.dy + (fromX ? 0 : 760 * slide)}) rotate(${(prop.rotation || 0) + slide * 14})`}
                    className={`${interactiveDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                    onPointerDown={(e) => handleTabletopPropPointerDown(e, prop.id)}
                  >
                    {interactiveDrag && (
                      <rect x="-110" y="-110" width="220" height="220" fill="transparent" />
                    )}
                    {!studio && (isSelected || isBeingDragged) && (
                      <circle
                        cx="0"
                        cy="0"
                        r="86"
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="3.5"
                        strokeDasharray="7,5"
                        className="anim-pulse-slow"
                      />
                    )}
                    <TabletopPropRenderer
                      assetId={prop.asset_id}
                      scale={prop.scale || 1}
                      label={prop.label}
                      currentTime={currentTime}
                    />
                  </g>
                );
              })}
            <TabletopEdgeHandsLayer edgeHands={script.tabletop_config?.edge_hands || "none"} time={sceneTime} />
            {(roomLight.dark > 0 || roomLight.flash > 0) && (
              <rect x="-960" y="-540" width="3840" height="2160" fill={roomLight.flash > 0 ? "#F1F7F8" : "#030609"} opacity={roomLight.flash || roomLight.dark * 0.86} pointerEvents="none" />
            )}
          </g>
        ) : car ? (
          <g id="layer-car" ref={worldLayerRef} transform={cameraState.worldTransform} filter={cameraState.isImpact ? "url(#fear-chromatic-glitch)" : undefined}>
            <CarScene
              car={car.plan} view={carViewAt(car.shots, sceneTime)} lighting={lighting} tone={script.tone} time={sceneTime} dark={roomLight.dark}
              opacityOf={(id) => (currentTime === undefined ? 1 : liveState(id).opacity)} still={currentTime === undefined}
              onPress={interactiveDrag ? (e, id) => { e.stopPropagation(); onSelectEntity?.({ type: "actor", id }); onSelectActor?.(id); } : undefined}
            />
          </g>
        ) : (
          <>
        {/* LAYER 0 (z-index 0): SKY, MOON, CLOUDS, THUNDER (Damped Parallax: 0.15) */}
        <g id="layer-0-sky" transform={cameraState.skyTransform}>
          {isSilhouette ? (
            <SilhouetteSky place={place} tone={script.tone} lighting={lighting} time={sceneTime} />
          ) : (
            <SkyLayer
              skyPreset={lighting.sky_preset}
              thunderFlash={lighting.thunder_flash}
              theme={theme}
            />
          )}
        </g>

        {/* LAYER 1 (z-index 10): DISTANT BACKGROUND (Damped Parallax: 0.45 + Depth Blur + Atmospheric Perspective) */}
        <g id="layer-1-background" transform={cameraState.bgTransform} filter={focus.length ? "url(#cam-backdrop-blur)" : "url(#depth-blur-bg)"} opacity={isSilhouette ? 1 : 0.76}>
          {isSilhouette ? (
            <SilhouetteBackdrop place={place} tone={script.tone} lighting={lighting} time={sceneTime} lightX={lightXs[0]} lit={1 - roomLight.dark} flip={keySide === "left"} front={hung.cabin?.front} yielded={hung.yielded} />
          ) : (
            <BackgroundLayer
              theme={theme}
              skyPreset={lighting.sky_preset}
            />
          )}
        </g>

        {/* LAYER 2 (z-index 20): MAIN GROUND & MIDGROUND OBJECTS (Camera World Matrix: 1.0) */}
        <g
          id="layer-2-ground-world"
          ref={worldLayerRef}
          transform={cameraState.worldTransform}
          filter={
            cameraState.isImpact
              ? "url(#fear-chromatic-glitch)"
              : undefined
          }
        >
          {/* Main Ground Surface */}
          {isSilhouette ? <SilhouetteGround place={place} tone={script.tone} lighting={lighting} time={sceneTime} /> : <MainGroundLayer theme={theme} />}

          {keyLight && <FloorLight place={place} keyLight={keyLight} time={sceneTime} power={shaftPower} />}
          {keyLight && <LightShaft keyLight={keyLight} time={sceneTime} power={shaftPower} toWorld={toWorld} zoom={cameraState.zoom} />}

          {hung.cabin && <CabinSeats seats={hung.cabin.seats} cabin={hung.cabin} lighting={lighting} tone={script.tone} />}
          {hung.cabin?.addCockpit && (
            <g transform={`translate(${hung.cabin.cockpit!.x},${GROUND_Y})`} pointerEvents="none">
              <SilhouetteStructure id="bus_interior" scale={1} facing={hung.cabin.front} time={sceneTime} rimFilter={rimFilterAt(hung.cabin.cockpit!.x)} unmanned />
            </g>
          )}

          {/* WATER REFLECTION & SHIMMERING RIPPLES (Phản chiếu mặt nước dưới Y=800) */}
          {(theme === "cursed_swamp" || (isSilhouette && place === "riverside") ||
            details.some((d) => d.asset_id === "detail_muddy_water_puddle" || d.asset_id === "detail_fish_splash") ||
            environment_items.some((e) => e.asset_id === "structure_wooden_sampan")) && (
            <g id="water-reflection-layer" pointerEvents="none" opacity={0.55}>
              {/* Mặt nước tối phản chiếu ánh trời */}
              <rect x="0" y={GROUND_Y + 2} width={CANVAS_WIDTH} height="180" fill="#03060A" opacity="0.45" />
              {/* Sóng ánh sáng lung linh */}
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const t = currentTime ?? 0;
                const wx = 180 + i * 290 + Math.sin(t * 1.4 + i) * 18;
                const wy = GROUND_Y + 18 + (i % 3) * 26;
                return (
                  <ellipse
                    key={`ripple-${i}`}
                    cx={wx}
                    cy={wy}
                    rx={65 + (i % 2) * 35}
                    ry={2.2}
                    fill={lighting.sky_preset === "blood_moon" ? "#FCA5A5" : "#BAE6FD"}
                    opacity={0.14 + Math.sin(t * 2.2 + i) * 0.05}
                  />
                );
              })}
              {/* Bóng phản chiếu lộn ngược mờ của nhân vật tiếp đất */}
              {actors.map((act) => {
                const ev = evaluateActorAtTime(act, currentTime, script.duration_sec || 6);
                if (ev.coords.y < GROUND_Y - 25 || ev.coords.y > GROUND_Y + 25) return null;
                return (
                  <g
                    key={`reflect-${act.id}`}
                    transform={`translate(${ev.coords.x}, ${GROUND_Y + 6}) scale(${act.scale || 1}, -${(act.scale || 1) * 0.42})`}
                    opacity={0.18}
                  >
                    <ellipse cx="0" cy="-120" rx="22" ry="95" fill="#05080F" />
                  </g>
                );
              })}
            </g>
          )}

          {/* Interactive Click-Anywhere Ground Line Runway (underneath entities so drags always take priority) */}
          {interactiveDrag &&
            activeRuleAllowedSlots &&
            supportsContinuousGroundPlacement(activeRuleAllowedSlots) && (
              <rect
                x="60"
                y={GROUND_Y - 22}
                width="1800"
                height="44"
                rx="8"
                fill="rgba(16, 185, 129, 0.08)"
                className="cursor-crosshair"
                onClick={handleGroundRunwayClick}
              />
            )}

          {/* Unified Ground World Entities (Structures, Actors, Details sorted by Z-Index) */}
          <g id="unified-ground-entities-group">
            {unifiedRenderEntities.map((entity) => {
              if (entity.type === "structure") {
                const { item, index } = entity;
                const coords = getSlotCoordinates(item.slot, item.offsetX, item.offsetY);
                const isSelected =
                  !studio && effectiveSelection?.type === "structure" && effectiveSelection.index === index;
                const isBeingDragged = dragSession?.type === "structure" && dragSession.index === index;
                const live = liveState(item.asset_id);
                const displayCoords = isBeingDragged ? dragAt! : { x: coords.x + live.dx, y: coords.y + live.dy };

                return (
                  <g
                    key={`struct-${item.asset_id}-${index}`}
                    data-entity={`structure:${index}`}
                    opacity={live.opacity}
                    filter={focusFilter(depthFromZIndex(item.zIndex ?? 10), item.asset_id)}
                    transform={`translate(${displayCoords.x}, ${displayCoords.y})`}
                    className={`${interactiveDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                    onPointerDown={(e) => handleStructurePointerDown(e, index)}
                  >
                    {interactiveDrag && !studio && (
                      <rect x="-130" y="-280" width="260" height="290" fill="transparent" />
                    )}

                    {isSilhouette && !LIGHT_SOURCES.has(item.asset_id) && item.asset_id !== "structure_border_line" && (() => {
                      const cast = shadowAt(displayCoords.x);
                      return (
                        <g transform={`skewX(${cast.skew.toFixed(1)}) scale(1,${(-cast.length * 0.7).toFixed(2)})`} opacity={cast.alpha * 0.8} filter="url(#sil-shadow)" pointerEvents="none">
                          <SilhouetteStructure id={item.asset_id} scale={item.scale || 1} facing={item.facing} time={0} unmanned={noDriver(item)} rustic={rustic} tidy={tidyDesk(item)} />
                        </g>
                      );
                    })()}

                    {/* Selection / Drag Highlight Ring */}
                    {(isSelected || (isBeingDragged && !studio)) && (
                      <ellipse
                        cx="0"
                        cy="0"
                        rx="82"
                        ry="18"
                        fill="none"
                        stroke={
                          isBeingDragged
                            ? dragSession.isOverAllowedZone
                              ? "#10B981"
                              : "#EF4444"
                            : "#34D399"
                        }
                        strokeWidth="3.5"
                        strokeDasharray="7,4"
                        className="anim-pulse-slow"
                      />
                    )}

                    {hung.housed.has(structureKey(index)) && <g transform={`translate(0,${GROUND_Y - coords.y})`}><HouseBehind /></g>}
                    {isSilhouette ? (
                      <SilhouetteStructure
                        id={item.asset_id}
                        scale={item.scale || 1}
                        facing={item.facing}
                        isShaking={item.isShaking}
                        showAnchor={showGizmo || isSelected || (isBeingDragged && !studio)}
                        time={sceneTime}
                        rimFilter={rimFilterAt(displayCoords.x)}
                        live={live}
                        unmanned={noDriver(item)}
                        rustic={rustic}
                        tidy={tidyDesk(item)}
                      />
                    ) : (
                      <StructureRenderer
                        id={item.asset_id}
                        scale={item.scale || 1}
                        facing={item.facing}
                        isShaking={item.isShaking}
                        showAnchor={showGizmo || isSelected || (isBeingDragged && !studio)}
                      />
                    )}

                    {(showGizmo || isSelected) && !isBeingDragged && (
                      <text
                        x="0"
                        y="-240"
                        textAnchor="middle"
                        fill="#A7F3D0"
                        fontSize="13"
                        fontWeight="bold"
                        fontFamily="monospace"
                        filter="drop-shadow(0 2px 4px rgba(0,0,0,0.95))"
                      >
                        #{index + 1} {item.asset_id} ({item.slot})
                      </text>
                    )}
                  </g>
                );
              }

              if (entity.type === "actor") {
                const { actor } = entity;
                const evaluated = evaluateActorAtTime(actor, currentTime, script.duration_sec || 6);
                const isSelected = !studio && effectiveSelection?.type === "actor" && effectiveSelection.id === actor.id;
                const isBeingDragged = dragSession?.type === "actor" && dragSession.id === actor.id;
                const displayCoords = isBeingDragged
                  ? dragAt!
                  : isSilhouette
                  ? evaluated.groundCoords
                  : evaluated.coords;
                const isGhost = actor.base === "ghost_wraith" || actor.base === "ghost_faceless_shroud";

                return (
                  <g
                    key={`actor-${actor.id}`}
                    data-entity={`actor:${actor.id}`}
                    filter={focusFilter(depthFromZIndex(actor.zIndex ?? 20), actor.id, true)}
                    opacity={hiddenNow?.has(actor.id) ? 0 : shoulderOpacity(actor.id) * liveState(actor.id).opacity}
                    transform={`translate(${displayCoords.x}, ${displayCoords.y})`}
                    className={`${interactiveDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                    onPointerDown={(e) => handleActorPointerDown(e, actor.id)}
                  >
                    {/* Màn hình Sửa cảnh: bấm trúng khoảng hở giữa hai chân, giữa tay và thân vẫn là bấm vào người */}
                    {interactiveDrag && studio && <rect x={-34 * (actor.scale ?? 1)} y={-245 * (actor.scale ?? 1)} width={68 * (actor.scale ?? 1)} height={250 * (actor.scale ?? 1)} fill="transparent" />}
                    {interactiveDrag && !studio && (
                      <rect x="-60" y="-305" width="120" height="320" fill="transparent" />
                    )}

                    {/* Selection / Drag Highlight Ring */}
                    {(isSelected || (isBeingDragged && !studio)) && (
                      <ellipse
                        cx="0"
                        cy="0"
                        rx="52"
                        ry="15"
                        fill="none"
                        stroke={
                          isBeingDragged
                            ? dragSession.isOverAllowedZone
                              ? "#10B981"
                              : "#EF4444"
                            : "#EF4444"
                        }
                        strokeWidth="3.5"
                        strokeDasharray="6,4"
                        className="anim-pulse-slow"
                      />
                    )}

                    {/* Bóng người đổ dài trên sàn, ngả ra xa nguồn sáng. Máy đặt cao thì thấy rõ hơn */}
                    {isSilhouette && !isGhost && (() => {
                      const cast = shadowAt(displayCoords.x);
                      const high = Math.max(0, cameraState.pitch);
                      return (
                        <g transform={`skewX(${cast.skew.toFixed(1)}) scale(1,${(-cast.length - 0.15 * high).toFixed(2)})`} opacity={cast.alpha + 0.12 * high} filter="url(#sil-shadow)" pointerEvents="none">
                          <SilhouetteCharacter actor={{ ...actor, opacity: 1, accentColor: undefined, accentPart: undefined, heldItem: "none" }} state={evaluated} time={sceneTime} duration={currentTime === undefined ? undefined : sceneDuration} />
                        </g>
                      );
                    })()}

                    {/* Dynamic Ground Cast Shadow (Bóng đổ trên mặt đất Y=800) */}
                    {!(isSilhouette && isGhost) &&
                      evaluated.pose !== "pose_lying_ground" &&
                      evaluated.pose !== "pose_floating_corpse" &&
                      evaluated.pose !== "pose_hanging" &&
                      evaluated.pose !== "pose_floating" &&
                      evaluated.pose !== "pose_piggyback_ride" &&
                      evaluated.pose !== "pose_swimming" &&
                      evaluated.pose !== "pose_drowning" && (
                        <ellipse
                          cx={evaluated.facing === "right" ? 18 : -18}
                          cy={2}
                          rx={48 * (actor.scale || 1)}
                          ry={8 * (actor.scale || 1)}
                          fill="#020203"
                          opacity={0.52}
                          pointerEvents="none"
                        />
                      )}

                    {/* Character Rig with Dynamic Rim Light, Micro-life & Procedural Acting */}
                    {isSilhouette ? (
                      <SilhouetteCharacter
                        actor={actor}
                        state={evaluated}
                        time={sceneTime}
                        duration={currentTime === undefined ? undefined : sceneDuration}
                        faceDetail={Math.max(0, Math.min(1, (cameraState.zoom * (actor.scale ?? 1) - 1.7) / 1.4))}
                        rimFilter={rimFilterAt(displayCoords.x)}
                      />
                    ) : (
                    <g
                      filter={
                        lighting.sky_preset === "blood_moon"
                          ? "url(#rim-light-blood)"
                          : lighting.sky_preset === "golden_sunset" ||
                            lighting.sky_preset === "morning_dawn" ||
                            lighting.sky_preset === "dim_indoor_night"
                          ? "url(#rim-light-amber)"
                          : lighting.sky_preset === "flickering_fluorescent"
                          ? "url(#rim-light-cyan)"
                          : lighting.sky_preset === "eclipse_abyss"
                          ? "url(#rim-light-emerald)"
                          : "url(#rim-light-cold)"
                      }
                      className={
                        evaluated.pose === "pose_lying_ground" ||
                        evaluated.pose === "pose_floating_corpse" ||
                        evaluated.pose === "pose_hanging"
                          ? undefined
                          : evaluated.pose === "pose_shivering" ||
                            actor.face === "face_scared" ||
                            actor.face === "face_screaming_gasp"
                          ? "anim-fear-tremble"
                          : script.dialogue && script.dialogue.trim()
                          ? "anim-micro-breathe anim-speaking-nod"
                          : "anim-micro-breathe"
                      }
                    >
                      <CharacterRig
                        id={actor.id}
                        base={actor.base}
                        costume={actor.costume}
                        face={actor.face}
                        facialAction={
                          actor.facialAction && actor.facialAction !== "none"
                            ? actor.facialAction
                            : actor.face === "face_scared"
                            ? "darting_eyes"
                            : "blink_natural"
                        }
                        pose={evaluated.pose}
                        facing={evaluated.facing}
                        scale={actor.scale || 1}
                        opacity={actor.opacity !== undefined ? actor.opacity : 1}
                        heldItem={evaluated.heldItem ?? actor.heldItem}
                        heldHand={actor.heldHand}
                        shoulderItem={actor.shoulderItem}
                        headItem={actor.headItem}
                        legItem={actor.legItem}
                        showSockets={showGizmo || isSelected || (isBeingDragged && !studio)}
                        currentTime={currentTime}
                      />
                    </g>
                    )}

                    {actor.seat && !actor.seat.wheel && (() => {
                      const sits = (pose?: string) => (pose === "pose_sitting" || pose === "pose_sitting_twisted_legs" ? 1 : 0);
                      const k = evaluated.poseBlend ?? 1;
                      const on = evaluated.previousPose ? sits(evaluated.previousPose) * (1 - k) + sits(evaluated.pose) * k : sits(evaluated.pose);
                      // Người đã nâng lên ngang mặt ghế, nhưng tay ghế vẫn đứng trên sàn
                      return on > 0.5 && <g transform={`translate(0,${GROUND_Y - displayCoords.y})`}><SeatArm lighting={lighting} tone={script.tone} flip={evaluated.flip ?? (evaluated.facing === "left" ? -1 : 1)} opacity={Math.min(1, (on - 0.5) * 4)} /></g>;
                    })()}

                    {/* Label in Debug/Gizmo Mode */}
                    {(showGizmo || isSelected) && !isBeingDragged && (
                      <text
                        x="0"
                        y="-310"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="14"
                        fontWeight="bold"
                        fontFamily="monospace"
                        filter="drop-shadow(0 2px 4px rgba(0,0,0,0.9))"
                      >
                        {actor.id} ({actor.slot}{evaluated.hasMotion ? " → B" : ""})
                      </text>
                    )}
                  </g>
                );
              }

              if (entity.type === "detail") {
                const { detail } = entity;
                if (props?.hidden.has(detail.id)) return null;
                const coords = getSlotCoordinates(detail.slot, detail.offsetX, detail.offsetY);
                const isSelected = !studio && effectiveSelection?.type === "detail" && effectiveSelection.id === detail.id;
                const isBeingDragged = dragSession?.type === "detail" && dragSession.id === detail.id;
                const live = liveState(detail.id, detail.asset_id);
                const jitter = live.shake ? Math.sin(sceneTime * 55) * 2.5 * live.shake : 0;
                const displayCoords = isBeingDragged ? dragAt! : { x: coords.x + live.dx + jitter, y: coords.y + live.dy };

                return (
                  <g
                    key={`detail-${detail.id}`}
                    data-entity={`detail:${detail.id}`}
                    opacity={live.opacity}
                    filter={focusFilter(depthFromZIndex(detail.zIndex ?? 30), detail.id)}
                    transform={`translate(${displayCoords.x}, ${displayCoords.y})`}
                    className={`${interactiveDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                    onPointerDown={(e) => handleDetailPointerDown(e, detail.id)}
                  >
                    {interactiveDrag && (
                      studio ? <rect x="-30" y="-52" width="60" height="58" fill="transparent" /> : <rect x="-70" y="-140" width="140" height="165" fill="transparent" />
                    )}

                    {(isSelected || (isBeingDragged && !studio)) && (
                      <ellipse
                        cx="0"
                        cy="0"
                        rx="42"
                        ry="12"
                        fill="none"
                        stroke={
                          isBeingDragged
                            ? dragSession.isOverAllowedZone
                              ? "#10B981"
                              : "#EF4444"
                            : "#F59E0B"
                        }
                        strokeWidth="3"
                        strokeDasharray="5,4"
                        className="anim-pulse-slow"
                      />
                    )}

                    {isSilhouette && indoor && detail.slot.startsWith("air") && <CeilingCord id={detail.asset_id} scale={detail.scale || 1} />}
                    {hung.housed.has(detailKey(detail.id)) && <g transform={`translate(0,${GROUND_Y - displayCoords.y})`}><HouseBehind /></g>}
                    {isSilhouette ? (
                      <SilhouetteDetail
                        id={detail.asset_id}
                        scale={detail.scale || 1}
                        showAnchor={showGizmo || isSelected || (isBeingDragged && !studio)}
                        time={sceneTime}
                        height={GROUND_Y - displayCoords.y}
                        live={live}
                        rimFilter={onTable(detail) ? rimFilterAt(coords.x) : undefined}
                      />
                    ) : (
                      <DetailRenderer
                        id={detail.asset_id}
                        scale={detail.scale || 1}
                        showAnchor={showGizmo || isSelected || (isBeingDragged && !studio)}
                      />
                    )}

                    {(showGizmo || isSelected) && !isBeingDragged && (
                      <text
                        x="0"
                        y="-118"
                        textAnchor="middle"
                        fill="#FDE68A"
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="monospace"
                        filter="drop-shadow(0 2px 4px rgba(0,0,0,0.95))"
                      >
                        {DETAIL_RULES[detail.asset_id]?.name || detail.asset_id} ({detail.slot})
                      </text>
                    )}
                  </g>
                );
              }

              return null;
            })}
          </g>

          {/* TẮT ĐÈN: bóng tối phủ cả phòng, chừa lại quanh thứ đang tự phát sáng */}
          {roomLight.dark > 0 && (
            <g id="room-darkness" pointerEvents="none">
              <mask id="room-darkness-mask" maskUnits="userSpaceOnUse" x="-2000" y="-1500" width="6000" height="4000">
                <rect x="-2000" y="-1500" width="6000" height="4000" fill="#FFFFFF" />
                {details.map((d) => {
                  const live = liveState(d.id, d.asset_id);
                  const screen = d.asset_id === "detail_cctv_monitor";
                  if (live.opacity < 0.5 || (screen ? live.screen === "off" : !LIGHT_SOURCES.has(d.asset_id) || live.lit < 0.5)) return null;
                  const c = getSlotCoordinates(d.slot, d.offsetX, d.offsetY);
                  return <circle key={d.id} cx={c.x} cy={c.y - 34} r={screen ? 130 : 260} fill="url(#local-light-hole-grad)" />;
                })}
                {environment_items.map((item, i) => {
                  if (!LIGHT_SOURCES.has(item.asset_id)) return null;
                  const c = getSlotCoordinates(item.slot, item.offsetX, item.offsetY);
                  return <circle key={i} cx={c.x} cy={c.y - 150} r="280" fill="url(#local-light-hole-grad)" />;
                })}
                {/* Trăng ngoài cửa sổ không tắt theo đèn phòng */}
                {keyLight?.win && (() => {
                  const [x0, y0] = toWorld(keyLight.win.x, keyLight.win.y);
                  const [x1, y1] = toWorld(keyLight.win.x + keyLight.win.w, keyLight.win.y + keyLight.win.h);
                  return (
                    <>
                      <ellipse cx={(x0 + x1) / 2} cy={(y0 + y1) / 2} rx={(x1 - x0) * 1.5} ry={(y1 - y0) * 1.25} fill="url(#local-light-hole-grad)" opacity="0.8" />
                      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="#000000" opacity="0.6" filter="url(#sil-blur-near)" />
                      <LightShaft keyLight={keyLight} time={sceneTime} power={shaftPower} toWorld={toWorld} zoom={cameraState.zoom} cut />
                    </>
                  );
                })()}
                {actors.map((a) => {
                  const ev = evaluateActorAtTime(a, currentTime, sceneDuration);
                  const item = ev.heldItem ?? a.heldItem;
                  if (!item || !["item_flashlight", "item_oil_lamp", "item_storm_lantern", "item_soul_candle", "item_smartphone"].includes(item)) return null;
                  // Lỗ sáng nằm đúng bàn tay cầm đèn và chĩa đúng hướng đèn đang chĩa
                  const { sk, size, heldFront } = poseActor(a, ev, currentTime ?? 0, sceneDuration);
                  const dir = (ev.flip ?? (ev.facing === "left" ? -1 : 1)) < 0 ? -1 : 1;
                  const hand = heldFront ? sk.handF : sk.handB;
                  const elbow = heldFront ? sk.elbowF : sk.elbowB;
                  const aim = (Math.atan2(hand.y - elbow.y, hand.x - elbow.x) * 180) / Math.PI;
                  return (
                    <g key={a.id} transform={`translate(${ev.groundCoords.x + hand.x * dir * size},${ev.groundCoords.y + hand.y * size})`}>
                      <circle r={item === "item_flashlight" || item === "item_smartphone" ? 90 : 240} fill="url(#local-light-hole-grad)" />
                      {item === "item_flashlight" && <path transform={`scale(${dir},1) rotate(${aim.toFixed(1)})`} d="M0,-6L760,-170V170L0,6Z" fill="url(#flashlight-cone-mask-grad)" filter="url(#sil-blur-near)" />}
                    </g>
                  );
                })}
              </mask>
              <rect x="-2000" y="-1500" width="6000" height="4000" fill="#030609" opacity={0.76 * roomLight.dark} mask="url(#room-darkness-mask)" />
            </g>
          )}

          {keyLight && roomLight.dark > 0.01 && <FloorLight place={place} keyLight={keyLight} time={sceneTime} power={shaftPower * roomLight.dark * 0.7} />}
          {keyLight && <LightShaft keyLight={keyLight} time={sceneTime} power={shaftPower} toWorld={toWorld} zoom={cameraState.zoom} front />}

          {/* Motion Trajectories (A -> B Path Lines in Editor/Gizmo Mode) */}
          {((interactiveDrag && !studio) || showGizmo) && (
            <g id="motion-trajectories-group" pointerEvents="none">
              {actors.map((actor) => {
                if (!actor.motion || actor.carried_by) return null;
                const evaluated = evaluateActorAtTime(actor, currentTime, script.duration_sec || 6);
                const isSelected = !studio && effectiveSelection?.type === "actor" && effectiveSelection.id === actor.id;
                const isDraggingA = dragSession?.type === "actor" && dragSession.id === actor.id;
                const isDraggingB = dragSession?.type === "actor_target" && dragSession.id === actor.id;

                const startPt = isDraggingA ? dragAt! : evaluated.pointA;
                const endPt = isDraggingB ? dragAt! : evaluated.pointB;
                const dx = endPt.x - startPt.x;
                const dy = endPt.y - startPt.y;
                const dist = Math.hypot(dx, dy);

                return (
                  <g key={`motion-path-${actor.id}`} opacity={isSelected || isDraggingA || isDraggingB ? 0.95 : 0.45}>
                    {/* Dashed Path from A to B */}
                    <line
                      x1={startPt.x}
                      y1={startPt.y - 110}
                      x2={endPt.x}
                      y2={endPt.y - 110}
                      stroke="#22D3EE"
                      strokeWidth={isSelected || isDraggingB ? "3" : "2"}
                      strokeDasharray="10,7"
                    />
                    <line
                      x1={startPt.x}
                      y1={startPt.y}
                      x2={endPt.x}
                      y2={endPt.y}
                      stroke="#22D3EE"
                      strokeWidth="1.5"
                      strokeDasharray="5,5"
                      opacity="0.6"
                    />

                    {/* Start Marker A */}
                    <circle cx={startPt.x} cy={startPt.y} r="7" fill="#10B981" stroke="#022C22" strokeWidth="2" />
                    <text
                      x={startPt.x}
                      y={startPt.y + 24}
                      textAnchor="middle"
                      fill="#6EE7B7"
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      A ({Math.round(startPt.x)})
                    </text>

                    {/* Midpoint Arrow Direction Indicator */}
                    {dist > 40 && (
                      <g
                        transform={`translate(${(startPt.x + endPt.x) / 2}, ${(startPt.y + endPt.y) / 2 - 110}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
                      >
                        <polygon points="-8,-6 10,0 -8,6 -4,0" fill="#22D3EE" />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Draggable Destination Handles (Point B Ghosts in Interactive Editor Mode). Màn hình Sửa cảnh có điểm A, B riêng */}
          {interactiveDrag && !studio && (
            <g id="motion-targets-group">
              {actors.map((actor) => {
                if (!actor.motion || actor.carried_by) return null;
                const evaluated = evaluateActorAtTime(actor, currentTime, script.duration_sec || 6);
                const isSelected = !studio && effectiveSelection?.type === "actor" && effectiveSelection.id === actor.id;
                const isDraggingB = dragSession?.type === "actor_target" && dragSession.id === actor.id;
                const displayB = isDraggingB ? dragAt! : evaluated.pointB;
                const ghostFacing =
                  actor.motion.autoFaceTarget !== false && Math.abs(displayB.x - evaluated.pointA.x) > 4
                    ? displayB.x >= evaluated.pointA.x
                      ? "right"
                      : "left"
                    : actor.facing;

                return (
                  <g
                    key={`motion-target-${actor.id}`}
                    transform={`translate(${displayB.x}, ${displayB.y})`}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => handleActorTargetPointerDown(e, actor.id)}
                  >
                    <rect x="-56" y="-305" width="112" height="320" fill="transparent" />

                    {/* Ghost Silhouette at Point B */}
                    {isSilhouette ? (
                      <SilhouetteCharacter
                        actor={{ ...actor, opacity: isSelected || isDraggingB ? 0.36 : 0.18 }}
                        state={{ pose: actor.motion.movingPose || actor.pose, facing: ghostFacing }}
                        time={0}
                      />
                    ) : (
                    <CharacterRig
                      id={`ghost-b-${actor.id}`}
                      base={actor.base}
                      costume={actor.costume}
                      face={actor.face}
                      facialAction={actor.facialAction}
                      pose={actor.motion.movingPose || actor.pose}
                      facing={ghostFacing}
                      scale={actor.scale || 1}
                      opacity={isSelected || isDraggingB ? 0.36 : 0.18}
                      heldItem={actor.heldItem}
                      heldHand={actor.heldHand}
                      shoulderItem={actor.shoulderItem}
                      headItem={actor.headItem}
                      legItem={actor.legItem}
                      showSockets={false}
                    />
                    )}

                    {/* Target Ring & Pin */}
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="46"
                      ry="13"
                      fill="rgba(34, 211, 238, 0.14)"
                      stroke={isDraggingB && !dragSession.isOverAllowedZone ? "#EF4444" : "#22D3EE"}
                      strokeWidth={isSelected || isDraggingB ? "3" : "2"}
                      strokeDasharray="6,4"
                    />
                    <circle cx="0" cy="0" r="8" fill="#22D3EE" stroke="#083344" strokeWidth="2.5" />

                    {/* Interactive Handle Badge */}
                    <g transform="translate(0, -312)">
                      <rect
                        x="-58"
                        y="-16"
                        width="116"
                        height="24"
                        rx="6"
                        fill={isSelected && activeMotionHandle === "target" ? "#0891B2" : "#082F49"}
                        stroke="#22D3EE"
                        strokeWidth="1.8"
                      />
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fill="#ECFEFF"
                        fontSize="11"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {`ĐÍCH B (${Math.round(displayB.x)})`}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {/* SPACE DIVIDER: Cột / Vách Ngăn Phân Chia 2 Không Gian Độc Lập */}
          {script.space_divider && (
            <SpaceDividerRenderer
              config={script.space_divider}
              showLabels={showGizmo}
            />
          )}
        </g>

        {/* PROCEDURAL WEATHER & ATMOSPHERIC PARTICLE LAYER (Rain, Blood Rain, Embers, Ash, Haunted Mist) */}
        {((lighting.weather && lighting.weather !== "none") || lighting.sky_preset === "stormy_dark") &&
          !(isSilhouette && (lighting.weather === "haunted_mist" || (indoor && ["heavy_rain", "storm_thunder", undefined].includes(lighting.weather)))) && (
          <g id="layer-weather-atmospheric" pointerEvents="none">
            <WeatherLayer
              weather={lighting.weather || (lighting.sky_preset === "stormy_dark" ? "storm_thunder" : "none")}
              currentTime={currentTime}
              thunderFlash={lighting.thunder_flash}
              splash={Math.max(0, 1 - Math.abs((GROUND_Y - cameraState.target.y) * cameraState.zoom + CANVAS_HEIGHT / 2 - GROUND_Y) / 60)}
            />
          </g>
        )}

        {/* VOLUMETRIC LIGHT RAYS, FLOATING DUST MOTES & HALATION */}
        {isSilhouette && lighting.sky_preset === "dim_indoor_night" && !keyLight && <SilhouetteDust time={sceneTime} />}
        {!isSilhouette && (
        <g id="volumetric-light-rays" pointerEvents="none" opacity={lighting.sky_preset === "clear_day" ? 0.55 : 0.85}>
          {(() => {
            const rayGrad =
              lighting.sky_preset === "blood_moon"
                ? "url(#volumetric-ray-blood)"
                : lighting.sky_preset === "golden_sunset" ||
                  lighting.sky_preset === "morning_dawn" ||
                  lighting.sky_preset === "dim_indoor_night"
                ? "url(#volumetric-ray-amber)"
                : "url(#volumetric-ray-cold)";
            const t = currentTime ?? 0;
            const dustColor =
              lighting.sky_preset === "blood_moon"
                ? "#FECACA"
                : lighting.sky_preset === "dim_indoor_night" || lighting.sky_preset === "golden_sunset"
                ? "#FDE68A"
                : "#E0F2FE";
            return (
              <>
                <polygon points="180,0 440,0 980,1080 560,1080" fill={rayGrad} />
                <polygon points="1180,0 1390,0 1820,1080 1460,1080" fill={rayGrad} opacity="0.7" />
                {/* Halation 35mm quanh vùng sáng gắt */}
                {(lighting.sky_preset === "blood_moon" || lighting.sky_preset === "dim_indoor_night") && (
                  <circle
                    cx="1480"
                    cy="210"
                    r="240"
                    fill={lighting.sky_preset === "blood_moon" ? "url(#halation-blood-glow)" : "url(#halation-amber-glow)"}
                    style={{ mixBlendMode: "screen" }}
                  />
                )}
                {/* Hạt bụi li ti trôi trong tia sáng */}
                {Array.from({ length: 12 }).map((_, idx) => {
                  const baseX = idx < 6 ? 380 + idx * 75 : 1240 + (idx - 6) * 72;
                  const baseY = 140 + ((idx * 137) % 680);
                  const dx = Math.sin(t * 0.7 + idx * 1.3) * 26;
                  const dy = Math.cos(t * 0.55 + idx * 0.9) * 18;
                  return (
                    <circle
                      key={`dust-${idx}`}
                      cx={baseX + dx}
                      cy={baseY + dy}
                      r={1.3 + (idx % 3) * 0.55}
                      fill={dustColor}
                      opacity={0.28 + Math.sin(t * 1.5 + idx) * 0.14}
                    />
                  );
                })}
              </>
            );
          })()}
        </g>
        )}

        {/* DYNAMIC DARKNESS & LOCAL LIGHT MASK (Đèn pin / Đèn dầu / Đèn bão ban đêm) */}
        {!isSilhouette &&
          lighting.sky_preset !== "clear_day" &&
          lighting.sky_preset !== "golden_sunset" &&
          lighting.sky_preset !== "morning_dawn" &&
          (() => {
            const lightActors = actors.filter(
              (a) =>
                a.heldItem === "item_flashlight" ||
                a.heldItem === "item_oil_lamp" ||
                a.heldItem === "item_storm_lantern" ||
                a.heldItem === "item_soul_candle"
            );
            if (lightActors.length === 0) return null;
            const t = currentTime ?? 0;
            return (
              <g id="dynamic-local-darkness-overlay" pointerEvents="none">
                <defs>
                  <mask id="dynamic-local-darkness-mask">
                    <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#FFFFFF" />
                    {lightActors.map((act) => {
                      const ev = evaluateActorAtTime(act, currentTime, script.duration_sec || 6);
                      const handX = ev.coords.x + (ev.facing === "right" ? 36 : -36);
                      const handY = ev.coords.y - 115;
                      const flicker = Math.sin(t * 7.5) * 10;
                      if (act.heldItem === "item_flashlight") {
                        const dir = ev.facing === "right" ? 1 : -1;
                        return (
                          <g key={`mask-light-${act.id}`}>
                            <circle cx={handX} cy={handY} r={175} fill="url(#local-light-hole-grad)" />
                            <polygon
                              points={`${handX},${handY - 18} ${handX + dir * 680},${handY - 190} ${handX + dir * 680},${handY + 190} ${handX},${handY + 18}`}
                              fill="url(#flashlight-cone-mask-grad)"
                              transform={dir === -1 ? `translate(${handX * 2}, 0) scale(-1, 1)` : undefined}
                            />
                          </g>
                        );
                      }
                      return (
                        <circle
                          key={`mask-light-${act.id}`}
                          cx={handX}
                          cy={handY}
                          r={270 + flicker}
                          fill="url(#local-light-hole-grad)"
                        />
                      );
                    })}
                  </mask>
                </defs>
                <rect
                  x="0"
                  y="0"
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  fill="#020306"
                  opacity={0.78}
                  mask="url(#dynamic-local-darkness-mask)"
                />
              </g>
            );
          })()}

        {/* LAYER 3 (z-index 30): FOREGROUND MIST, DRY BRANCHES (Foreground Parallax: 1.35 + Depth Blur) */}
        <g id="layer-3-foreground" transform={cameraState.fgTransform} filter="url(#depth-blur-fg)">
          {isSilhouette ? (
            <SilhouetteForeground place={place} tone={script.tone} lighting={lighting} time={sceneTime} zoom={cameraState.zoom} showEdge={foregrounds.length === 0} />
          ) : (
            <ForegroundLayer
              fogDensity={lighting.fog_density ?? 0}
              skyPreset={lighting.sky_preset}
              theme={theme}
            />
          )}
        </g>
          </>
        )}

        {/* FIRST-PERSON POV FOREGROUND LAYER (Hands + Detailed Held Item) */}
        {perspective === "pov_handheld" && (
          <g filter={isSilhouette ? "url(#sil-ink)" : undefined}>
            <POVHandLayer
              config={script.pov_config || { held_item: "item_flashlight" }}
              currentTime={currentTime}
            />
          </g>
        )}

        {/* TIỀN CẢNH SÁT ỐNG KÍNH (song sắt, khe cửa, tán lá, vai người) */}
        {foregrounds.length > 0 && (
          <CameraForeground
            foregrounds={foregrounds}
            actors={actors}
            time={sceneTime}
            blurPx={focus.length ? Math.max(1.5, blurOf(FOCUS_DEPTH.foreground, "foreground")) : 8}
          />
        )}

        </g>
        {cameraState.eyelid > 0 && <Eyelids closed={cameraState.eyelid} />}

        {roomLight.flash > 0.01 && perspective !== "tabletop_topdown" && (
          <rect width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#F1F7F8" opacity={roomLight.flash} pointerEvents="none" />
        )}

        {/* SCREEN-SPACE CINEMATIC VIGNETTE (Tối 4 góc điện ảnh, neo cố định toàn màn hình 1920x1080) */}
        {showVignette && (
          <rect
            id="cinematic-lens-vignette"
            x="0"
            y="0"
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            fill={isSilhouette ? "url(#sil-vignette)" : "url(#vignette-grad)"}
            style={isSilhouette ? undefined : { mixBlendMode: "multiply" }}
            pointerEvents="none"
          />
        )}

        {/* PACING TRANSITIONS OVERLAY (fade_black, dip_red, flash_white, vignette_close) */}
        {script.transitionIn && script.transitionIn !== "cut" && script.transitionIn !== "smooth" && currentTime !== undefined && (() => {
          const t = Math.max(0, currentTime ?? 0);
          if (script.transitionIn === "fade_black" && t < 0.7) {
            const op = Math.max(0, 1 - t / 0.7);
            return <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#000000" opacity={op} pointerEvents="none" />;
          }
          if (script.transitionIn === "dip_red" && t < 0.65) {
            const op = Math.max(0, (1 - t / 0.65) * 0.72);
            return <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#7F1D1D" opacity={op} pointerEvents="none" />;
          }
          if (script.transitionIn === "flash_white" && t < 0.35) {
            const op = Math.max(0, (1 - t / 0.35) * 0.9);
            return <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#F8FAFC" opacity={op} pointerEvents="none" />;
          }
          if (script.transitionIn === "vignette_close" && t < 0.9) {
            const p = Math.min(1, t / 0.9);
            const r = 240 + p * 980;
            return (
              <path
                d={`M0,0 H${CANVAS_WIDTH} V${CANVAS_HEIGHT} H0 Z M960,540 m-${r},0 a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 -${r * 2},0`}
                fill="#000000"
                fillRule="evenodd"
                opacity={Math.max(0, 1 - p * 0.85)}
                pointerEvents="none"
              />
            );
          }
          return null;
        })()}

        {/* CHAPTER TITLE CARD OVERLAY (Thẻ hồi điện ảnh đầu cảnh) */}
        {script.chapterTitle && script.chapterTitle.trim() && (currentTime ?? 0) < 2.8 && (() => {
          const t = Math.max(0, currentTime ?? 0);
          const fadeIn = Math.min(1, t / 0.45);
          const fadeOut = t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.6) : 1;
          const op = Math.min(fadeIn, fadeOut);
          return (
            <g id="chapter-title-card" opacity={op} pointerEvents="none">
              <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#050507" opacity={0.42 * op} />
              <line x1="660" y1="485" x2="1260" y2="485" stroke="#991B1B" strokeWidth="2" opacity="0.85" />
              <text
                x="960"
                y="545"
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize="44"
                fontWeight="bold"
                letterSpacing="5"
                fontFamily="Georgia, 'Times New Roman', serif"
                style={{ filter: "drop-shadow(0 4px 14px rgba(0,0,0,0.95))" }}
              >
                {script.chapterTitle.trim().toUpperCase()}
              </text>
              <line x1="660" y1="575" x2="1260" y2="575" stroke="#991B1B" strokeWidth="2" opacity="0.85" />
            </g>
          );
        })()}

        {/* DEBUG GIZMO OVERLAY: GROUND PLANE & ALLOWED/LOCKED SLOT MARKERS */}
        {perspective !== "tabletop_topdown" && showGizmo && (
          <g id="debug-gizmo-layer" pointerEvents="all" transform={cameraState.worldTransform}>
            {/* Continuous Ground Runway Glow when Ground Line placement is allowed anywhere */}
            {activeRuleAllowedSlots && supportsContinuousGroundPlacement(activeRuleAllowedSlots) && (
              <line
                x1="80"
                y1={GROUND_Y}
                x2="1840"
                y2={GROUND_Y}
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.28"
                pointerEvents="none"
              />
            )}

            {/* Ground Plane Guide Line Y = 800px */}
            <line
              x1="0"
              y1={GROUND_Y}
              x2={CANVAS_WIDTH}
              y2={GROUND_Y}
              stroke="#10B981"
              strokeWidth="2.5"
              strokeDasharray="8,6"
              opacity={dragSession ? 0.95 : 0.8}
              pointerEvents="none"
            />
            <g pointerEvents="none">
              <rect x="20" y={GROUND_Y - 26} width="245" height="22" fill="#064E3B" rx="4" opacity="0.92" />
              <text x="28" y={GROUND_Y - 10} fill="#6EE7B7" fontSize="12" fontFamily="monospace" fontWeight="bold">
                {activeRuleAllowedSlots && supportsContinuousGroundPlacement(activeRuleAllowedSlots)
                  ? "LINE Y = 800px (ĐỨNG MỌI NƠI)"
                  : "GROUND PLANE Y = 800px"}
              </text>
            </g>

            {/* Slot Anchors Markers */}
            {Object.values(ALL_SLOTS).map((slot) => {
              const isGround = slot.type === "ground";
              const hasRule = Boolean(activeRuleAllowedSlots);
              const allowed = hasRule ? isSlotAllowed(slot.id, activeRuleAllowedSlots!) : true;
              const isTargetOfDrag = dragSession?.candidateSlot === slot.id;
              const isForbiddenHovered = Boolean(
                dragSession &&
                  !allowed &&
                  Math.hypot(dragAt!.x - slot.x, dragAt!.y - slot.y) < 115
              );

              const color = !allowed
                ? isForbiddenHovered
                  ? "#EF4444"
                  : "#991B1B"
                : hasRule
                ? "#10B981"
                : isGround
                ? "#10B981"
                : "#8B5CF6";

              return (
                <g
                  key={`gizmo-slot-${slot.id}`}
                  transform={`translate(${slot.x}, ${slot.y})`}
                  opacity={allowed ? 1 : isForbiddenHovered ? 0.95 : 0.45}
                  className={allowed ? "cursor-pointer" : "cursor-not-allowed"}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (allowed && onSelectSlot) {
                      soundEngine.triggerSnapClick();
                      onSelectSlot(slot.id);
                    }
                  }}
                >
                  {/* Allowed Zone Drop Pad Highlight when an entity is selected or dragged */}
                  {allowed && hasRule && (
                    isGround ? (
                      <ellipse
                        cx="0"
                        cy="0"
                        rx="64"
                        ry="18"
                        fill={isTargetOfDrag ? "rgba(16, 185, 129, 0.28)" : "rgba(16, 185, 129, 0.12)"}
                        stroke="#10B981"
                        strokeWidth={isTargetOfDrag ? "3" : "1.8"}
                        strokeDasharray="6,4"
                      />
                    ) : (
                      <circle
                        cx="0"
                        cy="0"
                        r="48"
                        fill={isTargetOfDrag ? "rgba(16, 185, 129, 0.22)" : "rgba(16, 185, 129, 0.08)"}
                        stroke="#10B981"
                        strokeWidth={isTargetOfDrag ? "3" : "1.8"}
                        strokeDasharray="6,4"
                      />
                    )
                  )}

                  {/* Forbidden Slot Hover Warning Ring */}
                  {isForbiddenHovered && (
                    <circle
                      cx="0"
                      cy="0"
                      r="44"
                      fill="rgba(239, 68, 68, 0.18)"
                      stroke="#EF4444"
                      strokeWidth="3"
                      strokeDasharray="5,4"
                    />
                  )}

                  {/* Magnet Active Pulse Ring on destination allowed slot during drag */}
                  {isTargetOfDrag && allowed && (
                    <circle
                      cx="0"
                      cy="0"
                      r="36"
                      fill="none"
                      stroke={dragSession?.isSnapped ? "#34D399" : "#F59E0B"}
                      strokeWidth="3.5"
                      strokeDasharray="5,5"
                      className="anim-pulse-slow"
                    />
                  )}

                  {/* Slot Crosshair or Forbidden Cross */}
                  <circle cx="0" cy="0" r={isTargetOfDrag ? "18" : "14"} fill={color} opacity="0.28" />
                  <circle cx="0" cy="0" r={isTargetOfDrag ? "7" : "5"} fill={color} />
                  {allowed ? (
                    <>
                      <line x1="-15" y1="0" x2="15" y2="0" stroke={color} strokeWidth="2" />
                      <line x1="0" y1="-15" x2="0" y2="15" stroke={color} strokeWidth="2" />
                    </>
                  ) : (
                    <>
                      <line x1="-11" y1="-11" x2="11" y2="11" stroke="#EF4444" strokeWidth="2.5" />
                      <line x1="11" y1="-11" x2="-11" y2="11" stroke="#EF4444" strokeWidth="2.5" />
                    </>
                  )}

                  {/* Slot Tag Pill */}
                  <g transform={`translate(0, ${isGround ? 28 : -28})`}>
                    <rect
                      x="-74"
                      y="-13"
                      width="148"
                      height="26"
                      fill={!allowed ? "#1C0B0E" : "#071310"}
                      stroke={color}
                      strokeWidth={isTargetOfDrag || isForbiddenHovered ? "2.5" : "1.5"}
                      rx="5"
                      opacity="0.96"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill={!allowed ? "#FCA5A5" : hasRule ? "#6EE7B7" : "#F3F4F6"}
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {!allowed
                        ? `✕ ${slot.id} (KHÓA)`
                        : hasRule
                        ? `✓ ${slot.id}`
                        : `${slot.id} (${slot.x},${slot.y})`}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* ACTIVE DRAG HUD & TETHER GUIDE */}
        {dragSession && (
          <g id="drag-feedback-hud" pointerEvents="none" transform={cameraState.worldTransform}>
            {/* Only draw snap-back tether if over forbidden zone or in strict 5-slot snap mode */}
            {(!dragSession.isOverAllowedZone || dragSnapMode === "strict_slot") && (
              <line
                x1={dragAt!.x}
                y1={dragAt!.y}
                x2={ALL_SLOTS[dragSession.candidateSlot].x}
                y2={ALL_SLOTS[dragSession.candidateSlot].y}
                stroke={dragSession.isOverAllowedZone ? "#10B981" : "#EF4444"}
                strokeWidth="2.5"
                strokeDasharray="6,4"
                opacity="0.85"
              />
            )}

            {/* Vertical Ground Projection Line */}
            {dragAt!.y < GROUND_Y && (
              <line
                x1={dragAt!.x}
                y1={dragAt!.y}
                x2={dragAt!.x}
                y2={GROUND_Y}
                stroke={dragSession.isOverAllowedZone ? "#10B981" : "#EF4444"}
                strokeWidth="1.8"
                strokeDasharray="4,4"
                opacity="0.65"
              />
            )}

            {/* Ground Contact Ripple at Y=800 */}
            <ellipse
              cx={dragAt!.x}
              cy={GROUND_Y}
              rx="34"
              ry="10"
              fill={dragSession.isOverAllowedZone ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)"}
              stroke={dragSession.isOverAllowedZone ? "#10B981" : "#EF4444"}
              strokeWidth="2"
            />

            {!dragSession.isOverAllowedZone && (
              <g transform={`translate(${dragAt!.x}, ${dragAt!.y - 60}) scale(${1 / cameraState.zoom})`}>
                <rect x="-150" y="-24" width="300" height="42" rx="8" fill="#1C0B0E" stroke="#EF4444" strokeWidth="2" />
                <text x="0" y="5" textAnchor="middle" fill="#FCA5A5" fontSize="22" fontWeight="bold">Chỗ này không đặt được</text>
              </g>
            )}
          </g>
        )}

        {/* CINEMATIC CAMERA HUD OVERLAY (Visible when Gizmo is on or custom/multi-shot camera is active, unless hidden for export) */}
        {showCameraHud &&
          (showGizmo ||
            (script.camera &&
              (script.camera.shot !== "wide" ||
                (script.camera.keyframes && script.camera.keyframes.length > 1)))) && (
          <g id="camera-hud-group" pointerEvents="none">
            {/* Top-Left Lens Status Badge */}
            <g transform="translate(24, 24)">
              <rect
                x="0"
                y="0"
                width={cameraState.totalShots && cameraState.totalShots > 1 ? "395" : "310"}
                height="36"
                rx="6"
                fill="#060910"
                stroke="#38BDF8"
                strokeWidth="1.5"
                opacity="0.92"
                filter="drop-shadow(0 2px 8px rgba(0,0,0,0.85))"
              />
              <circle
                cx="18"
                cy="18"
                r="4.5"
                fill={cameraState.isMoving ? "#F59E0B" : "#38BDF8"}
                className={cameraState.isMoving ? "anim-pulse-slow" : ""}
              />
              <text
                x="32"
                y="22"
                fill="#E0F2FE"
                fontSize="12"
                fontFamily="monospace"
                fontWeight="bold"
              >
                🎥 {cameraState.totalShots && cameraState.totalShots > 1
                  ? `GÓC ${(cameraState.activeShotIndex ?? 0) + 1}/${cameraState.totalShots} • `
                  : ""}
                {CAMERA_SHOT_PRESETS[cameraState.shot]?.name.split("(")[0].trim().toUpperCase() || "TOÀN CẢNH"} ({cameraState.zoom.toFixed(2)}x{cameraState.dutchAngle !== 0 ? ` | ${cameraState.dutchAngle > 0 ? "+" : ""}${cameraState.dutchAngle.toFixed(1)}°` : ""})
              </text>
            </g>

            {/* CINEMATIC CAMERA SAFE FRAME & GUIDES (SMPTE 90% Action Safe / 80% Title Safe) */}
            {showGizmo && (
              <g id="camera-safe-frame-guides" opacity="0.65">
                {/* 1. 90% Action Safe Area Boundary */}
                <rect
                  x="96"
                  y="54"
                  width="1728"
                  height="972"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1"
                  strokeDasharray="8,6"
                />
                <text x="108" y="72" fill="#38BDF8" fontSize="10" fontFamily="monospace">
                  90% ACTION SAFE
                </text>

                {/* 2. 80% Title Safe Area Boundary */}
                <rect
                  x="192"
                  y="108"
                  width="1536"
                  height="864"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                  opacity="0.6"
                />
                <text x="204" y="124" fill="#F59E0B" fontSize="10" fontFamily="monospace">
                  80% TITLE SAFE
                </text>

                {/* 3. Center Optical Crosshair */}
                <g stroke="#38BDF8" strokeWidth="1.2" opacity="0.75">
                  <line x1="940" y1="540" x2="980" y2="540" />
                  <line x1="960" y1="520" x2="960" y2="560" />
                  <circle cx="960" cy="540" r="14" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="3,3" />
                </g>

                {/* 4. Four Viewport Framing Brackets at Screen Edges */}
                {/* Top-Left Bracket */}
                <path d="M 40 70 L 40 40 L 70 40" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
                {/* Top-Right Bracket */}
                <path d="M 1850 40 L 1880 40 L 1880 70" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
                {/* Bottom-Left Bracket */}
                <path d="M 40 1010 L 40 1040 L 70 1040" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
                {/* Bottom-Right Bracket */}
                <path d="M 1850 1040 L 1880 1040 L 1880 1010" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
              </g>
            )}
          </g>
        )}
      </svg>

      {/* PHỤ ĐỀ: cùng cỡ chữ, cùng chỗ xuống dòng với bản xuất MP4 (SUBTITLE_LOOK) */}
      {showSubtitles && activeCue && (
        <div className="absolute inset-0 pointer-events-none z-20" style={{ containerType: "inline-size" }}>
          <p
            key={activeCue.index}
            className="absolute inset-x-0 m-0 text-center text-white select-none"
            style={{
              bottom: `${(SUBTITLE_LOOK.bottom / CANVAS_WIDTH) * 100}cqw`,
              fontSize: `${(SUBTITLE_LOOK.size / CANVAS_WIDTH) * 100}cqw`,
              lineHeight: SUBTITLE_LOOK.lineHeight,
              fontWeight: SUBTITLE_LOOK.weight,
              fontFamily: SUBTITLE_LOOK.font,
              WebkitTextStroke: `${((SUBTITLE_LOOK.outline * 2) / CANVAS_WIDTH) * 100}cqw rgba(4,7,10,0.88)`,
              paintOrder: "stroke fill",
              textShadow: "0 0.08em 0.3em rgba(0,0,0,0.85)",
            }}
          >
            {wrapSubtitle(activeCue.text, SUBTITLE_LOOK.lineChars).map((line, i) => (
              <span key={i} className="block">{line}</span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
};
