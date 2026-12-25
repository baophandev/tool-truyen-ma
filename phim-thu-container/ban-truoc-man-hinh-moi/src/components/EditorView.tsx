import React, { useState, useEffect } from "react";
import type {
  MusicId,
  DirectorSceneScript,
  SlotId,
  GroundSlotId,
  CharacterBaseId,
  CostumeId,
  CharacterFaceId,
  CharacterPoseId,
  StructureId,
  DetailId,
  ThemeId,
  SkyPresetId,
  ActorConfig,
  ActorMotionConfig,
  EasingType,
  HeldItemId,
  HeldHand,
  ShoulderItemId,
  HeadItemId,
  LegItemId,
  AccentColorId,
  AccentPartId,
  EnvironmentItemConfig,
  DetailItemConfig,
  SelectedEntity,
  SubtitleStyleId,
  SubtitleAnimId,
  WeatherEffectId,
  FacialActionId,
  CameraShotType,
  CameraMotionType,
  CameraShakeIntensity,
  CameraKeyframe,
  CameraTransitionType,
  SpaceDividerConfig,
  SpaceDividerStyle,
  ArtStyleId,
  ScenePerspective,
  POVConfig,
  POVHandMode,
  POVSleeveStyle,
  POVHandMotion,
  TabletopConfig,
  TabletopSurfaceId,
  TabletopPropId,
  TabletopPropConfig,
} from "../engine/types";
import { ACCENT_COLOR_CATALOG, DEFAULT_ART_STYLE } from "../engine/silhouette/style";
import { ACCENT_PART_CATALOG } from "../engine/silhouette/wardrobe";
import { CAMERA_SHOT_PRESETS } from "../engine/cameraUtils";
import { ActingPanel } from "./ActingPanel";
import { CameraOperatorControls } from "./CameraOperatorControls";
import { SceneSoundPanel } from "./SceneSoundPanel";
import { generateTimedSubtitleCues } from "../engine/subtitleUtils";
import { KEY_LIGHT_NAMES, PLACES, placeOf, TONES, VALID_KEY_LIGHTS, VALID_PLACES, VALID_TONES } from "../engine/places";
import type { FilmToneId, KeyLightId, KeySideId, PlaceId } from "../engine/types";
import { SceneRenderer, type DragSnapMode } from "../engine/SceneRenderer";
import { ALL_SLOTS, GROUND_Y } from "../engine/constants";
import { HELD_ITEM_CATALOG } from "../engine/graphics/HandheldItems";
import {
  POV_SLEEVE_CATALOG,
  POV_HAND_MOTION_CATALOG,
} from "../engine/graphics/POVHandLayer";
import {
  TABLETOP_SURFACE_CATALOG,
  TABLETOP_PROP_CATALOG,
} from "../engine/graphics/TabletopLayer";
import {
  SHOULDER_ITEM_CATALOG,
  HEAD_ITEM_CATALOG,
  LEG_ITEM_CATALOG,
} from "../engine/graphics/BodySocketItems";
import { getDefaultCostumeForBase, getSlotCoordinates } from "../engine/layoutRouter";
import {
  loadStoredNamedEnvironments,
  applyEnvironmentToScene,
} from "../engine/environmentPresets";
import {
  loadStoredNamedCharacters,
  applyCharacterToActor,
  addOrUpdateNamedCharacter,
  extractCharacterFromActor,
} from "../engine/characterPresets";
import {
  STRUCTURE_RULES,
  DETAIL_RULES,
  coordsToSlotAssignment,
  findNearestAllowedSlot,
  findOpenGroundX,
  getAllowedSlotsForActor,
  getAllowedSlotsForDetail,
  getAllowedSlotsForStructure,
  getSlotType,
  isAirPose,
  supportsVerticalOffset,
  isSlotAllowed,
  supportsContinuousGroundPlacement,
} from "../engine/placementRules";
import {
  Sliders,
  User,
  Trees,
  Sparkles,
  CloudMoon,
  Plus,
  Trash2,
  RotateCcw,
  Eye,
  Type,
  Lock,
  CheckCircle2,
  Magnet,
  Play,
  Pause,
  ArrowRight,
  Compass,
  Camera,
  CircleDot,
  BringToFront,
  SendToBack,
  ArrowUp,
  ArrowDown,
  Layers,
} from "lucide-react";

interface EditorViewProps {
  scene: DirectorSceneScript;
  onChangeScene: (updated: DirectorSceneScript) => void;
  onUseMusicForWholeFilm?: (music: MusicId, volume: number) => void;
  /** Không có khi cảnh chưa sửa gì, hoặc không đến từ JSON */
  onRestoreScene?: () => void;
  onOpenAiDirector?: (mode?: "pre_production" | "description_film" | "environments_manager" | "re_direct_scene" | "full_film" | "append_scene") => void;
  onDisableAllShake?: () => void;
  showVignette?: boolean;
  onToggleVignette?: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  scene,
  onChangeScene,
  onUseMusicForWholeFilm,
  onRestoreScene,
  onOpenAiDirector,
  onDisableAllShake,
  showVignette = true,
  onToggleVignette,
}) => {
  const [activeTab, setActiveTab] = useState<"actors" | "structures" | "details" | "lighting" | "camera" | "story">("actors");
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(() => {
    if (scene.actors.length > 0) return { type: "actor", id: scene.actors[0].id };
    if (scene.environment_items.length > 0) return { type: "structure", index: 0 };
    if (scene.details && scene.details.length > 0) return { type: "detail", id: scene.details[0].id };
    return null;
  });
  const [activeMotionHandle, setActiveMotionHandle] = useState<"start" | "target">("start");
  const [previewTime, setPreviewTime] = useState<number | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState<boolean>(false);
  const [selectedActorId, setSelectedActorId] = useState<string | null>(
    scene.actors.length > 0 ? scene.actors[0].id : null
  );
  const [selectedStructureIdx, setSelectedStructureIdx] = useState<number>(0);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(
    scene.details && scene.details.length > 0 ? scene.details[0].id : null
  );
  const [showGizmo, setShowGizmo] = useState<boolean>(true);
  const [dragSnapMode, setDragSnapMode] = useState<DragSnapMode>("allowed_offset");

  const sceneDetails = scene.details || [];

  // Re-sync selection cleanly when switching between scenes in the timeline
  useEffect(() => {
    const firstActorId = scene.actors[0]?.id ?? null;
    const firstDetailId = scene.details?.[0]?.id ?? null;
    setSelectedActorId(firstActorId);
    setSelectedStructureIdx(0);
    setSelectedDetailId(firstDetailId);

    if (firstActorId) {
      setSelectedEntity({ type: "actor", id: firstActorId });
    } else if (scene.environment_items.length > 0) {
      setSelectedEntity({ type: "structure", index: 0 });
    } else if (firstDetailId) {
      setSelectedEntity({ type: "detail", id: firstDetailId });
    } else {
      setSelectedEntity(null);
    }
    // Only reset selection when active scene_id changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.scene_id]);

  const sceneDuration = scene.duration_sec || 6;

  // Update Scene Duration (clamps [1, 60] seconds and keeps actor motion keyframes within bounds)
  const updateSceneDuration = (rawSec: number) => {
    if (Number.isNaN(rawSec)) return;
    const clamped = Math.max(1, Math.min(60, Math.round(rawSec * 2) / 2));
    const fit = <T extends { atSec: number }>(list: T[] | undefined) => list?.map((x) => (x.atSec > clamped - 0.3 ? { ...x, atSec: Math.max(0, clamped - 0.3) } : x));
    const adjustedActors = scene.actors.map((raw) => {
      const ac = raw.actions ? { ...raw, actions: fit(raw.actions) } : raw;
      if (!ac.motion) return ac;
      const start = Math.min(ac.motion.startTimeSec ?? 0, Math.max(0, clamped - 0.5));
      const end = Math.min(clamped, Math.max(start + 0.3, ac.motion.endTimeSec ?? clamped));
      return {
        ...ac,
        motion: {
          ...ac.motion,
          startTimeSec: Math.round(start * 10) / 10,
          endTimeSec: Math.round(end * 10) / 10,
        },
      };
    });
    if (previewTime !== null && previewTime > clamped) {
      setPreviewTime(clamped);
    }
    onChangeScene({ ...scene, duration_sec: clamped, actors: adjustedActors, ...(scene.events ? { events: fit(scene.events) } : {}) });
  };

  // Reset timeline preview & motion handle when changing scenes
  useEffect(() => {
    setIsPreviewPlaying(false);
    setPreviewTime(null);
    setActiveMotionHandle("start");
  }, [scene.scene_id]);

  // Smooth ~60fps requestAnimationFrame preview loop in Studio
  useEffect(() => {
    if (!isPreviewPlaying) return;
    let rafId: number | null = null;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      setPreviewTime((prev) => {
        const base = prev === null ? 0 : prev;
        const next = base + dt;
        return next >= sceneDuration ? 0 : next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isPreviewPlaying, sceneDuration]);

  const selectEntityUnified = (entity: SelectedEntity) => {
    setSelectedEntity(entity);
    if (!entity) return;
    if (entity.type === "actor") {
      setSelectedActorId(entity.id);
      setActiveTab("actors");
      const matched = scene.actors.find((a) => a.id === entity.id);
      if (!matched?.motion) {
        setActiveMotionHandle("start");
      }
    } else if (entity.type === "structure") {
      setSelectedStructureIdx(entity.index);
      setActiveTab("structures");
      setActiveMotionHandle("start");
    } else {
      setSelectedDetailId(entity.id);
      setActiveTab("details");
      setActiveMotionHandle("start");
    }
  };

  // Update Actor helper (auto-migrates slot & motion target if pose plane switches Ground <-> Air)
  const updateActor = (actorId: string, updates: Partial<ActorConfig>) => {
    const updatedActors = scene.actors.map((ac) => {
      if (ac.id !== actorId) return ac;
      const merged: ActorConfig = { ...ac, ...updates };
      if (updates.pose !== undefined || updates.base !== undefined) {
        const rule = getAllowedSlotsForActor(merged);
        if (!isSlotAllowed(merged.slot, rule.allowedSlots)) {
          const currCoords = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
          const nearest = findNearestAllowedSlot(currCoords.x, currCoords.y, rule.allowedSlots);
          merged.slot = nearest.slot.id;
          merged.offsetX = 0;
          merged.offsetY = 0;
        }
        if (merged.motion) {
          const updatedMotion: ActorMotionConfig = { ...merged.motion };
          if (!isSlotAllowed(updatedMotion.targetSlot, rule.allowedSlots)) {
            const targetCoords = getSlotCoordinates(
              updatedMotion.targetSlot,
              updatedMotion.targetOffsetX,
              updatedMotion.targetOffsetY
            );
            const nearestTarget = findNearestAllowedSlot(
              targetCoords.x,
              targetCoords.y,
              rule.allowedSlots
            );
            updatedMotion.targetSlot = nearestTarget.slot.id;
            updatedMotion.targetOffsetX = 0;
            updatedMotion.targetOffsetY = 0;
          }
          if (
            !supportsVerticalOffset(merged.pose, merged.interact_with) &&
            !supportsVerticalOffset(updatedMotion.movingPose, merged.interact_with) &&
            updatedMotion.targetOffsetY
          ) {
            updatedMotion.targetOffsetY = 0;
          }
          if (
            updatedMotion.movingPose &&
            isAirPose(updatedMotion.movingPose) !== isAirPose(merged.pose)
          ) {
            updatedMotion.movingPose = isAirPose(merged.pose) ? "pose_floating" : "pose_walking";
          }
          merged.motion = updatedMotion;
        }
      }
      if (!supportsVerticalOffset(merged.pose, merged.interact_with) && merged.offsetY) {
        merged.offsetY = 0;
      }
      return merged;
    });
    onChangeScene({ ...scene, actors: updatedActors });
  };

  // Update / Toggle Actor A -> B motion config
  const updateActorMotion = (
    actorId: string,
    motionUpdates: Partial<ActorMotionConfig> | null
  ) => {
    const targetActor = scene.actors.find((a) => a.id === actorId);
    if (!targetActor) return;

    if (motionUpdates === null) {
      const updatedActors = scene.actors.map((ac) => {
        if (ac.id !== actorId) return ac;
        const { motion: _removed, ...rest } = ac;
        return rest;
      });
      setActiveMotionHandle("start");
      onChangeScene({ ...scene, actors: updatedActors });
      return;
    }

    if (!targetActor.motion) {
      const rule = getAllowedSlotsForActor(targetActor);
      const startCoords = getSlotCoordinates(
        targetActor.slot,
        targetActor.offsetX,
        targetActor.offsetY
      );
      const deltaX = targetActor.facing === "left" ? -380 : 380;
      const defaultTargetX = Math.max(140, Math.min(1780, startCoords.x + deltaX));
      const assigned = coordsToSlotAssignment(
        defaultTargetX,
        startCoords.y,
        rule.allowedSlots
      );
      const defaultMotion: ActorMotionConfig = {
        targetSlot: assigned.slot,
        targetOffsetX: assigned.offsetX,
        targetOffsetY: isAirPose(targetActor.pose) ? assigned.offsetY : 0,
        startTimeSec: 0,
        endTimeSec: Math.max(1.5, Math.round(sceneDuration * 0.85 * 10) / 10),
        easing: "ease_in_out",
        autoFaceTarget: true,
        movingPose: isAirPose(targetActor.pose) ? targetActor.pose : "pose_walking",
        ...motionUpdates,
      };
      updateActor(actorId, { motion: defaultMotion });
      return;
    }

    updateActor(actorId, {
      motion: {
        ...targetActor.motion,
        ...motionUpdates,
      },
    });
  };

  // Direct Point B coordinate commit from canvas drag or Ground Runway click
  const updateActorTargetPosition = (
    actorId: string,
    targetSlot: SlotId,
    targetOffsetX: number,
    targetOffsetY: number
  ) => {
    updateActorMotion(actorId, {
      targetSlot,
      targetOffsetX,
      targetOffsetY,
    });
  };

  // Add Actor helper (auto-places cleanly along Ground Line without stacking)
  const addActor = () => {
    let idx = scene.actors.length + 1;
    while (scene.actors.some((a) => a.id === `actor_${idx}`)) {
      idx += 1;
    }
    const newId = `actor_${idx}`;
    const existingGroundXs = scene.actors
      .filter((a) => !isAirPose(a.pose))
      .map((a) => getSlotCoordinates(a.slot, a.offsetX, a.offsetY).x);
    const openX = findOpenGroundX(existingGroundXs);
    const assigned = coordsToSlotAssignment(openX, GROUND_Y, [
      "far_left",
      "mid_left",
      "center",
      "mid_right",
      "far_right",
    ]);

    const newActor: ActorConfig = {
      id: newId,
      base: "male_adult",
      costume: "outfit_tattered_tunic",
      face: "face_scared",
      pose: "pose_standing",
      facing: openX < 960 ? "right" : "left",
      slot: assigned.slot,
      offsetX: assigned.offsetX,
      offsetY: 0,
      scale: 1,
    };
    onChangeScene({ ...scene, actors: [...scene.actors, newActor] });
    selectEntityUnified({ type: "actor", id: newId });
  };

  // Remove Actor helper
  const removeActor = (actorId: string) => {
    const remaining = scene.actors.filter((a) => a.id !== actorId);
    onChangeScene({ ...scene, actors: remaining });
    if (selectedActorId === actorId) {
      const nextId = remaining.length > 0 ? remaining[0].id : null;
      setSelectedActorId(nextId);
      setSelectedEntity(nextId ? { type: "actor", id: nextId } : null);
    }
  };

  // Update Structure helper (auto-migrates slot if structure asset rule forbids current slot)
  const updateStructure = (idx: number, updates: Partial<EnvironmentItemConfig>) => {
    const updated = scene.environment_items.map((item, i) => {
      if (i !== idx) return item;
      const merged: EnvironmentItemConfig = { ...item, ...updates };
      if (updates.asset_id !== undefined) {
        const rule = getAllowedSlotsForStructure(merged.asset_id);
        if (!isSlotAllowed(merged.slot, rule.allowedSlots)) {
          const currCoords = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
          const nearest = findNearestAllowedSlot(currCoords.x, currCoords.y, rule.allowedSlots);
          merged.slot = nearest.slot.id as GroundSlotId;
          merged.offsetX = 0;
          merged.offsetY = 0;
        }
      }
      return merged;
    });
    onChangeScene({ ...scene, environment_items: updated });
  };

  // Add Structure helper
  const addStructure = () => {
    const newStruct: EnvironmentItemConfig = {
      asset_id: "creepy_banyan_tree",
      slot: "far_right",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    };
    const nextIdx = scene.environment_items.length;
    onChangeScene({
      ...scene,
      environment_items: [...scene.environment_items, newStruct],
    });
    selectEntityUnified({ type: "structure", index: nextIdx });
  };

  // Remove Structure helper
  const removeStructure = (idx: number) => {
    const remaining = scene.environment_items.filter((_, i) => i !== idx);
    onChangeScene({ ...scene, environment_items: remaining });
    const nextIdx = Math.max(0, remaining.length - 1);
    if (selectedStructureIdx >= remaining.length) {
      setSelectedStructureIdx(nextIdx);
    }
    if (selectedEntity?.type === "structure") {
      setSelectedEntity(remaining.length > 0 ? { type: "structure", index: nextIdx } : null);
    }
  };

  // Update Space Divider helper (chia 2 không gian kiến trúc độc lập)
  const updateSpaceDivider = (updates: Partial<SpaceDividerConfig> | null) => {
    if (updates === null) {
      const next = { ...scene };
      delete next.space_divider;
      onChangeScene(next);
      return;
    }
    const current: SpaceDividerConfig =
      typeof scene.space_divider === "object" && scene.space_divider !== null
        ? scene.space_divider
        : typeof scene.space_divider === "string"
        ? { enabled: true, slot: scene.space_divider as GroundSlotId, style: "wooden_pillar" }
        : { enabled: true, slot: "mid_left", style: "wooden_pillar" };
    onChangeScene({
      ...scene,
      space_divider: {
        ...current,
        ...updates,
      },
    });
  };

  // Update Detail helper (auto-migrates slot if detail rule forbids current slot)
  const updateDetail = (detailId: string, updates: Partial<DetailItemConfig>) => {
    const updatedDetails = sceneDetails.map((dt) => {
      if (dt.id !== detailId) return dt;
      const merged: DetailItemConfig = { ...dt, ...updates };
      if (updates.asset_id !== undefined) {
        const rule = getAllowedSlotsForDetail(merged.asset_id);
        if (!isSlotAllowed(merged.slot, rule.allowedSlots)) {
          const currCoords = getSlotCoordinates(merged.slot, merged.offsetX, merged.offsetY);
          const nearest = findNearestAllowedSlot(currCoords.x, currCoords.y, rule.allowedSlots);
          merged.slot = nearest.slot.id;
          merged.offsetX = 0;
          merged.offsetY = 0;
        }
      }
      // Trên mặt đất thì offsetY là độ cao của mặt bàn, mặt kệ. Không có chuyện lún xuống đất
      if (getSlotType(merged.slot) === "ground" && (merged.offsetY ?? 0) > 0) {
        merged.offsetY = 0;
      }
      return merged;
    });
    onChangeScene({ ...scene, details: updatedDetails });
  };

  // Add Detail helper
  const addDetail = (assetId: DetailId = "detail_black_crow") => {
    const newId = `detail_${Date.now().toString().slice(-4)}`;
    const defaultSlot = DETAIL_RULES[assetId].allowedSlots[0];
    const newDetail: DetailItemConfig = {
      id: newId,
      asset_id: assetId,
      slot: defaultSlot,
      offsetX: 0,
      offsetY: 0,
      scale: 1,
    };
    onChangeScene({ ...scene, details: [...sceneDetails, newDetail] });
    selectEntityUnified({ type: "detail", id: newId });
  };

  // Remove Detail helper
  const removeDetail = (detailId: string) => {
    const remaining = sceneDetails.filter((d) => d.id !== detailId);
    onChangeScene({ ...scene, details: remaining });
    if (selectedDetailId === detailId) {
      const nextId = remaining.length > 0 ? remaining[0].id : null;
      setSelectedDetailId(nextId);
      if (selectedEntity?.type === "detail") {
        setSelectedEntity(nextId ? { type: "detail", id: nextId } : null);
      }
    }
  };

  const selectedActor = scene.actors.find((a) => a.id === selectedActorId);
  const selectedStructure = scene.environment_items[selectedStructureIdx];
  const selectedDetail = sceneDetails.find((d) => d.id === selectedDetailId);

  // Move currently selected entity directly to an allowed slot
  const moveSelectedEntityToSlot = (slotId: SlotId) => {
    if (!selectedEntity) return;
    if (selectedEntity.type === "actor") {
      const actor = scene.actors.find((a) => a.id === selectedEntity.id);
      if (!actor) return;
      const rule = getAllowedSlotsForActor(actor);
      if (isSlotAllowed(slotId, rule.allowedSlots)) {
        updateActor(actor.id, { slot: slotId, offsetX: 0, offsetY: 0 });
      }
    } else if (selectedEntity.type === "structure") {
      const struct = scene.environment_items[selectedEntity.index];
      if (!struct) return;
      const rule = getAllowedSlotsForStructure(struct.asset_id);
      if (isSlotAllowed(slotId, rule.allowedSlots)) {
        updateStructure(selectedEntity.index, {
          slot: slotId as GroundSlotId,
          offsetX: 0,
          offsetY: 0,
        });
      }
    } else {
      const detail = sceneDetails.find((d) => d.id === selectedEntity.id);
      if (!detail) return;
      const rule = getAllowedSlotsForDetail(detail.asset_id);
      if (isSlotAllowed(slotId, rule.allowedSlots)) {
        updateDetail(detail.id, { slot: slotId, offsetX: 0, offsetY: 0 });
      }
    }
  };

  // Resolve current selection's placement rules for UI banner & quick buttons
  // Unified list of all entities in the scene sorted by effective Z-Index (ascending)
  const allSceneEntitiesSorted = React.useMemo(() => {
    type UnifiedSceneEntity = {
      type: "actor" | "structure" | "detail";
      idOrIndex: string | number;
      name: string;
      categoryLabel: string;
      zIndex: number;
    };

    const list: UnifiedSceneEntity[] = [];

    scene.environment_items.forEach((st, idx) => {
      const z = st.zIndex !== undefined ? st.zIndex : 10 + idx * 0.05;
      list.push({
        type: "structure",
        idOrIndex: idx,
        name: STRUCTURE_RULES[st.asset_id]?.name || st.asset_id,
        categoryLabel: "Công trình",
        zIndex: z,
      });
    });

    scene.actors.forEach((ac, idx) => {
      const z = ac.zIndex !== undefined ? ac.zIndex : 20 + idx * 0.05;
      list.push({
        type: "actor",
        idOrIndex: ac.id,
        name: ac.name || ac.id,
        categoryLabel: "Nhân vật",
        zIndex: z,
      });
    });

    sceneDetails.forEach((dt, idx) => {
      const z = dt.zIndex !== undefined ? dt.zIndex : 30 + idx * 0.05;
      list.push({
        type: "detail",
        idOrIndex: dt.id,
        name: DETAIL_RULES[dt.asset_id]?.name || dt.asset_id,
        categoryLabel: "Đạo cụ",
        zIndex: z,
      });
    });

    return list.sort((a, b) => a.zIndex - b.zIndex);
  }, [scene.environment_items, scene.actors, sceneDetails]);

  const selectedEntityOrderInfo = React.useMemo(() => {
    if (!selectedEntity) return null;
    const currentIndex = allSceneEntitiesSorted.findIndex((item) => {
      if (selectedEntity.type === "actor" && item.type === "actor") return item.idOrIndex === selectedEntity.id;
      if (selectedEntity.type === "structure" && item.type === "structure") return item.idOrIndex === selectedEntity.index;
      if (selectedEntity.type === "detail" && item.type === "detail") return item.idOrIndex === selectedEntity.id;
      return false;
    });
    if (currentIndex === -1) return null;

    const currentItem = allSceneEntitiesSorted[currentIndex];
    const entityBelow = currentIndex > 0 ? allSceneEntitiesSorted[currentIndex - 1] : null;
    const entityAbove = currentIndex < allSceneEntitiesSorted.length - 1 ? allSceneEntitiesSorted[currentIndex + 1] : null;

    return {
      currentIndex,
      total: allSceneEntitiesSorted.length,
      currentZ: currentItem.zIndex,
      entityBelow,
      entityAbove,
    };
  }, [allSceneEntitiesSorted, selectedEntity]);

  const handleReorderEntity = (action: "front" | "back" | "up" | "down" | number) => {
    if (!selectedEntity || !selectedEntityOrderInfo) return;

    const { currentIndex } = selectedEntityOrderInfo;
    let targetZ: number;

    if (typeof action === "number") {
      targetZ = action;
    } else if (action === "front") {
      const maxZ = allSceneEntitiesSorted[allSceneEntitiesSorted.length - 1]?.zIndex ?? 30;
      targetZ = Math.round(maxZ) + 5;
    } else if (action === "back") {
      const minZ = allSceneEntitiesSorted[0]?.zIndex ?? 10;
      targetZ = Math.max(1, Math.round(minZ) - 5);
    } else if (action === "up") {
      if (currentIndex < allSceneEntitiesSorted.length - 1) {
        const nextItem = allSceneEntitiesSorted[currentIndex + 1];
        targetZ = Math.round(nextItem.zIndex) + 1;
      } else {
        targetZ = Math.round(allSceneEntitiesSorted[currentIndex].zIndex) + 1;
      }
    } else {
      if (currentIndex > 0) {
        const prevItem = allSceneEntitiesSorted[currentIndex - 1];
        targetZ = Math.max(1, Math.round(prevItem.zIndex) - 1);
      } else {
        targetZ = Math.max(1, Math.round(allSceneEntitiesSorted[currentIndex].zIndex) - 1);
      }
    }

    if (selectedEntity.type === "actor") {
      updateActor(selectedEntity.id, { zIndex: targetZ });
    } else if (selectedEntity.type === "structure") {
      updateStructure(selectedEntity.index, { zIndex: targetZ });
    } else if (selectedEntity.type === "detail") {
      updateDetail(selectedEntity.id, { zIndex: targetZ });
    }
  };

  const currentRuleSummary: {
    label: string;
    currentSlot: SlotId;
    worldX: number;
    worldY: number;
    allowedSlots: SlotId[];
    reason: string;
  } | null = (() => {
    if (!selectedEntity) return null;
    if (selectedEntity.type === "actor") {
      const ac = scene.actors.find((a) => a.id === selectedEntity.id);
      if (!ac) return null;
      const rule = getAllowedSlotsForActor(ac);
      const coords = getSlotCoordinates(ac.slot, ac.offsetX, ac.offsetY);
      return {
        label: `Nhân vật "${ac.id}"`,
        currentSlot: ac.slot,
        worldX: Math.round(coords.x),
        worldY: Math.round(coords.y),
        ...rule,
      };
    }
    if (selectedEntity.type === "structure") {
      const st = scene.environment_items[selectedEntity.index];
      if (!st) return null;
      const rule = getAllowedSlotsForStructure(st.asset_id);
      const coords = getSlotCoordinates(st.slot, st.offsetX, st.offsetY);
      return {
        label: `Công trình #${selectedEntity.index + 1} (${STRUCTURE_RULES[st.asset_id]?.name || st.asset_id})`,
        currentSlot: st.slot,
        worldX: Math.round(coords.x),
        worldY: Math.round(coords.y),
        ...rule,
      };
    }
    const dt = sceneDetails.find((d) => d.id === selectedEntity.id);
    if (!dt) return null;
    const rule = getAllowedSlotsForDetail(dt.asset_id);
    const coords = getSlotCoordinates(dt.slot, dt.offsetX, dt.offsetY);
    return {
      label: `Chi tiết "${DETAIL_RULES[dt.asset_id]?.name || dt.asset_id}"`,
      currentSlot: dt.slot,
      worldX: Math.round(coords.x),
      worldY: Math.round(coords.y),
      ...rule,
    };
  })();

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-neutral-900/60 border border-neutral-800/80 px-5 py-3 rounded-2xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Sliders className="w-5 h-5 text-red-500" />
          <h2 className="font-semibold text-neutral-100">Phòng Điều Khiển Cảnh & Neo Vị Trí (Layout Studio)</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Drag Mode Switcher */}
          <div className="flex items-center bg-black/70 border border-neutral-800 rounded-xl p-0.5 text-xs">
            <button
              onClick={() => setDragSnapMode("allowed_offset")}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                dragSnapMode === "allowed_offset"
                  ? "bg-emerald-700/80 text-white font-semibold"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
              title="Kéo thả hoặc bấm đứng tại bất kỳ điểm nào trên Line Xanh Y=800px"
            >
              <span>Đứng Tự Do Trên Line</span>
            </button>
            <button
              onClick={() => setDragSnapMode("strict_slot")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
                dragSnapMode === "strict_slot"
                  ? "bg-amber-700/80 text-white font-semibold"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
              title="Kéo thả tự động hút cứng vào 5 mốc Slot"
            >
              <Magnet className="w-3.5 h-3.5" />
              <span>Hút 5 Điểm Neo</span>
            </button>
          </div>

          <button
            onClick={() => setShowGizmo(!showGizmo)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              showGizmo
                ? "bg-emerald-800/80 text-emerald-200 border border-emerald-600/50"
                : "bg-neutral-800 text-neutral-400 hover:text-white"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showGizmo ? "Ẩn Lưới Neo & Vùng Cho Phép" : "Hiện Lưới Neo & Vùng Cho Phép"}</span>
          </button>

          {onToggleVignette && (
            <button
              onClick={onToggleVignette}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                showVignette
                  ? "bg-neutral-800 hover:bg-neutral-700 text-purple-300 border border-purple-600/40"
                  : "bg-neutral-850 hover:bg-neutral-800 text-neutral-400 opacity-60 border border-neutral-700/50"
              }`}
              title="Bật/Tắt hiệu ứng tối 4 góc màn hình điện ảnh (Cinematic Vignette Filter)"
            >
              <CircleDot className={`w-3.5 h-3.5 ${showVignette ? "text-purple-400" : "text-neutral-500"}`} />
              <span>{showVignette ? "Tối Góc: Bật" : "Tối Góc: Tắt"}</span>
            </button>
          )}

          <button
            onClick={onRestoreScene}
            disabled={!onRestoreScene}
            className="disabled:opacity-40 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-all border border-neutral-700"
            title="Trả cảnh này về đúng như lúc nạp JSON. Hoàn tác được"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Lấy Lại Bản Đầu</span>
          </button>
        </div>
      </div>

      {/* Allowed Placement Rules Status Bar for Selected Entity */}
      {currentRuleSummary ? (
        <div className="flex flex-col gap-2.5 bg-emerald-950/30 border border-emerald-800/50 px-4 py-3 rounded-xl text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Đang chọn <strong className="text-white">{currentRuleSummary.label}</strong> — Tọa độ:{" "}
                <code className="px-1.5 py-0.5 bg-black/60 rounded text-emerald-300 font-mono">
                  X={currentRuleSummary.worldX}px, Y={currentRuleSummary.worldY}px ({currentRuleSummary.currentSlot})
                </code>
              </span>
            </div>
            <span className="text-[11px] text-emerald-300/80 italic">
              {supportsContinuousGroundPlacement(currentRuleSummary.allowedSlots)
                ? "✓ Đứng được tại mọi vị trí trên đường Line Y=800px (Kéo thả hoặc bấm trực tiếp lên đường line xanh)"
                : currentRuleSummary.reason}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-neutral-400 mr-1">Mốc neo nhanh:</span>
            {Object.values(ALL_SLOTS).map((slot) => {
              const allowed = isSlotAllowed(slot.id, currentRuleSummary.allowedSlots);
              const isCurrent = currentRuleSummary.currentSlot === slot.id;
              return (
                <button
                  key={`quick-slot-${slot.id}`}
                  disabled={!allowed}
                  onClick={() => moveSelectedEntityToSlot(slot.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[11px] transition-all border ${
                    !allowed
                      ? "bg-red-950/20 border-red-900/30 text-red-400/50 cursor-not-allowed line-through"
                      : isCurrent
                      ? "bg-emerald-600 border-emerald-400 text-white font-bold shadow"
                      : "bg-emerald-950/60 hover:bg-emerald-800/70 border-emerald-700/50 text-emerald-200 cursor-pointer"
                  }`}
                  title={
                    allowed
                      ? `Đặt tại ${slot.id} (${slot.x}, ${slot.y})`
                      : `Khóa: ${currentRuleSummary.reason}`
                  }
                >
                  {allowed ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Lock className="w-3 h-3 text-red-500/60" />
                  )}
                  <span>{slot.id}</span>
                </button>
              );
            })}
          </div>

          {/* Layer Z-Index / Layer Depth Controls */}
          {selectedEntityOrderInfo && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-800/40 mt-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Lớp Hiển Thị:</span>
                </div>
                <code className="px-2 py-0.5 bg-black/70 border border-amber-600/40 rounded text-amber-300 font-mono font-bold text-xs">
                  Z = {Math.round(selectedEntityOrderInfo.currentZ)}
                </code>
                {selectedEntityOrderInfo.entityBelow && (
                  <span className="text-[11px] text-neutral-300 bg-black/40 px-2 py-0.5 rounded border border-neutral-800">
                    Đang đè lên: <strong className="text-emerald-300">{selectedEntityOrderInfo.entityBelow.name}</strong>
                  </span>
                )}
                {selectedEntityOrderInfo.entityAbove && (
                  <span className="text-[11px] text-neutral-300 bg-black/40 px-2 py-0.5 rounded border border-neutral-800">
                    Nằm dưới: <strong className="text-purple-300">{selectedEntityOrderInfo.entityAbove.name}</strong>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleReorderEntity("back")}
                  title="Đưa xuống dưới cùng (Nằm sau tất cả các chi tiết khác)"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-200 border border-neutral-700 text-xs transition-all cursor-pointer"
                >
                  <SendToBack className="w-3.5 h-3.5 text-blue-400" />
                  <span>Dưới Cùng</span>
                </button>
                <button
                  onClick={() => handleReorderEntity("down")}
                  title="Lùi 1 lớp (Xuống dưới đối tượng kế cận)"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-200 border border-neutral-700 text-xs transition-all cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Lùi 1 Lớp</span>
                </button>
                <button
                  onClick={() => handleReorderEntity("up")}
                  title="Tiến 1 lớp (Lên trên đối tượng kế cận)"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-200 border border-neutral-700 text-xs transition-all cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tiến 1 Lớp</span>
                </button>
                <button
                  onClick={() => handleReorderEntity("front")}
                  title="Đưa lên trên cùng (Đè lên trước tất cả các chi tiết khác)"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-200 border border-neutral-700 text-xs transition-all cursor-pointer"
                >
                  <BringToFront className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Trên Cùng</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 bg-red-950/40 border border-red-900/50 px-4 py-2.5 rounded-xl text-xs text-red-200">
          <span className="text-base">🖱️</span>
          <span>
            <strong>Kéo Thả Theo Luật Vùng Cho Phép:</strong> Bấm chọn nhân vật, công trình hoặc chi tiết bất kỳ trên khung hình để xem ngay các vùng neo <strong className="text-emerald-300">✓ Xanh (Cho Phép)</strong> và kéo thả vị trí!
          </span>
        </div>
      )}

      {/* Main Visual Canvas Viewport */}
      <div className="w-full rounded-2xl overflow-hidden border border-neutral-800/80 shadow-2xl bg-black">
        <SceneRenderer
          script={scene}
          showGizmo={showGizmo}
          showSubtitles={true}
          showVignette={showVignette}
          currentTime={previewTime ?? undefined}
          selectedEntity={selectedEntity}
          activeMotionHandle={activeMotionHandle}
          interactiveDrag={previewTime === null}
          dragSnapMode={dragSnapMode}
          onSelectEntity={selectEntityUnified}
          onSelectSlot={(slotId) => moveSelectedEntityToSlot(slotId)}
          onUpdateActorPosition={(actorId, slot, offsetX, offsetY) => {
            updateActor(actorId, { slot, offsetX, offsetY });
            selectEntityUnified({ type: "actor", id: actorId });
          }}
          onUpdateActorTargetPosition={(actorId, targetSlot, targetOffsetX, targetOffsetY) => {
            updateActorTargetPosition(actorId, targetSlot, targetOffsetX, targetOffsetY);
            selectEntityUnified({ type: "actor", id: actorId });
          }}
          onUpdateStructurePosition={(idx, slot, offsetX, offsetY) => {
            updateStructure(idx, { slot, offsetX, offsetY });
            selectEntityUnified({ type: "structure", index: idx });
          }}
          onUpdateDetailPosition={(detailId, slot, offsetX, offsetY) => {
            updateDetail(detailId, { slot, offsetX, offsetY });
            selectEntityUnified({ type: "detail", id: detailId });
          }}
          onUpdateTabletopPropPosition={(propId, x, y) => {
            const curTbl: TabletopConfig = scene.tabletop_config || {
              surface: "old_wood_table",
              props: [],
              ambient_lamp: true,
              edge_hands: "none",
            };
            onChangeScene({
              ...scene,
              tabletop_config: {
                ...curTbl,
                props: curTbl.props.map((p) => (p.id === propId ? { ...p, x, y } : p)),
              },
            });
            selectEntityUnified({ type: "tabletop_prop", id: propId });
          }}
        />

        {/* Inline Studio Timeline Scrubber for A -> B Motion Preview */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-neutral-950/95 border-t border-neutral-800/80 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (isPreviewPlaying) {
                  setIsPreviewPlaying(false);
                } else {
                  if (previewTime === null) setPreviewTime(0);
                  setIsPreviewPlaying(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                isPreviewPlaying
                  ? "bg-amber-600 hover:bg-amber-500 text-white"
                  : "bg-cyan-700 hover:bg-cyan-600 text-white"
              }`}
              title="Xem thử chuyển động A -> B ngay trong Studio"
            >
              {isPreviewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPreviewPlaying ? "Tạm Dừng" : "Xem Thử A → B"}</span>
            </button>

            {previewTime !== null && (
              <button
                onClick={() => {
                  setIsPreviewPlaying(false);
                  setPreviewTime(null);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-600/50 font-medium transition-all"
                title="Quay lại chế độ kéo thả vị trí A và Đích B"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Trở Về Sửa A/B</span>
              </button>
            )}
          </div>

          <div className="flex-1 min-w-[200px] flex items-center gap-3">
            <span className="font-mono text-cyan-400 w-24 text-right shrink-0">
              {(previewTime ?? 0).toFixed(2)}s / {sceneDuration.toFixed(1)}s
            </span>
            <input
              type="range"
              min="0"
              max={sceneDuration}
              step="0.05"
              value={previewTime ?? 0}
              onChange={(e) => {
                setIsPreviewPlaying(false);
                setPreviewTime(parseFloat(e.target.value));
              }}
              className="flex-1 accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-neutral-400">
            <label className="flex items-center gap-1.5 bg-neutral-900 border border-neutral-800 px-2.5 py-1 rounded-lg text-neutral-300">
              <span>Thời lượng cảnh:</span>
              <input
                type="number"
                min="1"
                max="60"
                step="0.5"
                value={sceneDuration}
                onChange={(e) => updateSceneDuration(parseFloat(e.target.value))}
                className="w-12 bg-black border border-neutral-700 rounded px-1.5 py-0.5 text-center text-cyan-300 font-bold focus:outline-none focus:border-cyan-400"
              />
              <span>giây</span>
            </label>

            {previewTime === null ? (
              <span className="text-emerald-400">
                ● Chế độ Sửa Vị Trí ({selectedActor?.motion && activeMotionHandle === "target" ? "Đích B" : "Điểm A"})
              </span>
            ) : (
              <span className="text-cyan-300">
                ● Đang xem Timeline ({Math.round(((previewTime ?? 0) / sceneDuration) * 100)}%)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Controls Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Navigation Tabs (3 cols) */}
        <div className="lg:col-span-3 flex lg:flex-col gap-2 bg-neutral-900/70 border border-neutral-800/80 p-3 rounded-2xl">
          <button
            onClick={() => {
              setActiveTab("actors");
              if (selectedActor) setSelectedEntity({ type: "actor", id: selectedActor.id });
            }}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "actors"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <User className="w-4 h-4 text-red-400" />
            <span>Nhân Vật & Socket ({scene.actors.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("structures");
              if (selectedStructure) setSelectedEntity({ type: "structure", index: selectedStructureIdx });
            }}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "structures"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <Trees className="w-4 h-4 text-emerald-400" />
            <span>Công Trình & Bối Cảnh ({scene.environment_items.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("details");
              if (selectedDetail) setSelectedEntity({ type: "detail", id: selectedDetail.id });
            }}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "details"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Chi Tiết & Đạo Cụ ({sceneDetails.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("lighting")}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "lighting"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <CloudMoon className="w-4 h-4 text-blue-400" />
            <span>Bầu Trời, Sương Mù & Ánh Sáng</span>
          </button>

          <button
            onClick={() => setActiveTab("camera")}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "camera"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span>Góc Máy & Điện Ảnh (Camera)</span>
          </button>

          <button
            onClick={() => setActiveTab("story")}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-medium transition-all text-left ${
              activeTab === "story"
                ? "bg-red-800/80 text-white font-semibold shadow-lg shadow-red-950/40"
                : "text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200"
            }`}
          >
            <Type className="w-4 h-4 text-amber-400" />
            <span>Lời Thoại & Kịch Bản Cảnh</span>
          </button>
        </div>

        {/* Right Tab Content Panel (9 cols) */}
        <div className="lg:col-span-9 bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-5">
          {/* TAB 1: ACTORS & CHARACTER RIG */}
          {activeTab === "actors" && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-neutral-400 font-medium">Chọn nhân vật ({scene.actors.length}):</span>
                  {scene.actors.map((actor) => {
                    const acCoords = getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
                    return (
                      <button
                        key={actor.id}
                        onClick={() => selectEntityUnified({ type: "actor", id: actor.id })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                          selectedActorId === actor.id
                            ? "bg-red-700 text-white font-bold shadow-md shadow-red-950/50"
                            : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                        }`}
                      >
                        {actor.id} (X:{Math.round(acCoords.x)})
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={addActor}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-emerald-300 border border-neutral-700 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Nhân Vật</span>
                </button>
              </div>

              {selectedActor ? (
                <div className="flex flex-col gap-5">
                {/* RACCORD CAST QUICK-PICK / SAVE */}
                <div className="bg-purple-950/30 border border-purple-800/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-purple-300">🎭 Khóa Rắc-co Diễn Viên:</span>
                    <select
                      onChange={(e) => {
                        const chars = loadStoredNamedCharacters();
                        const picked = chars.find((c) => c.id === e.target.value);
                        if (picked && selectedActor) {
                          const updated = applyCharacterToActor(selectedActor, picked);
                          updateActor(selectedActor.id, updated);
                        }
                      }}
                      defaultValue=""
                      className="bg-black border border-purple-700/60 rounded-lg px-2.5 py-1 text-xs text-purple-200 focus:outline-none"
                    >
                      {loadStoredNamedCharacters().length === 0 ? (
                        <option value="" disabled>-- Chưa có diễn viên rắc-co (Tạo trong AI Director) --</option>
                      ) : (
                        <>
                          <option value="" disabled>-- Chọn diễn viên mẫu để gán đồng bộ --</option>
                          {loadStoredNamedCharacters().map((char) => (
                            <option key={char.id} value={char.id}>
                              👤 {char.name} ({char.base} | {char.costume})
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedActor) return;
                      const customName = window.prompt("Đặt tên diễn viên để lưu vào Thư viện Khóa Rắc-co:", `Diễn Viên (${selectedActor.id})`);
                      if (customName && customName.trim()) {
                        const newChar = extractCharacterFromActor(selectedActor, customName.trim());
                        addOrUpdateNamedCharacter(newChar);
                        alert(`Đã lưu "${newChar.name}" vào Dàn Diễn Viên Khóa Rắc-co!`);
                      }
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-900/40 hover:bg-purple-800 border border-purple-700/60 text-purple-200 text-xs font-semibold transition-all"
                    title="Lưu tạo hình nhân vật này vào Thư viện Diễn viên Dùng Lại"
                  >
                    <span>⭐ Lưu Vào Thư Viện Diễn Viên</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-4">
                    {/* Character Base */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        1. Khung Thân Thể (Base Mesh):
                      </label>
                      <select
                        value={selectedActor.base}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            base: e.target.value as CharacterBaseId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="male_adult">Nam thanh niên (male_adult - dáng gầy, bước đi)</option>
                        <option value="female_adult">Nữ thanh niên (female_adult - tà áo dài/váy buông)</option>
                        <option value="elder_hunched">Bà lão / Cụ già lưng còng (elder_hunched - gập người, tóc búi/bạc)</option>
                        <option value="brute_hulking">Đồ tể / Hộ pháp lực lưỡng (brute_hulking - vai u thịt bắp, cằm bạnh)</option>
                        <option value="skeletal_emaciated">Kẻ gầy trơ xương / Ngạ quỷ (skeletal_emaciated - khẳng khiu, lộ sườn)</option>
                        <option value="ghost_wraith">Bóng ma bay lượn (ghost_wraith - không chân, tà áo rách)</option>
                        <option value="creepy_child">Đứa trẻ ma (creepy_child - nhỏ bé, ôm búp bê rách)</option>
                        <option value="jiangshi_corpse">Cương thi áo quan (jiangshi_corpse - bùa trán, tay duỗi thẳng)</option>
                        <option value="demon_shadow">Quỷ bóng đen dị hình (demon_shadow - sừng cong, móng vuốt)</option>
                        <option value="ghost_faceless_shroud">Oan hồn không mặt tóc xõa (ghost_faceless_shroud - bí ẩn, không hình người)</option>
                      </select>
                    </div>

                    {/* Costume / Outfit Selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300 flex items-center justify-between">
                        <span>2. Bộ Sưu Tập Trang Phục (Costume):</span>
                        <span className="font-mono text-emerald-400 text-[11px]">
                          {selectedActor.costume || getDefaultCostumeForBase(selectedActor.base).split("_")[1]}
                        </span>
                      </label>
                      <select
                        value={selectedActor.costume || getDefaultCostumeForBase(selectedActor.base)}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            costume: e.target.value as CostumeId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="outfit_tattered_tunic">Áo tơi / Áo nông phu sờn rách (outfit_tattered_tunic)</option>
                        <option value="outfit_flowing_ao_dai">Áo dài cổ truyền tà rách ma mị (outfit_flowing_ao_dai)</option>
                        <option value="outfit_shrouded_cloak">Áo choàng trùm đầu tăm tối Reaper (outfit_shrouded_cloak)</option>
                        <option value="outfit_mandarin_court">Quan phục triều đình / Bổ tử phong kiến (outfit_mandarin_court)</option>
                        <option value="outfit_monk_cassock">Áo cà sa pháp sư / Đạo bào trừ tà (outfit_monk_cassock)</option>
                        <option value="outfit_shredded_burial">Vải liệm oan hồn / Áo niệm tử thi (outfit_shredded_burial)</option>
                        <option value="outfit_ancient_armor">Giáp tướng cổ vỡ nát / Chiến bào tử sĩ (outfit_ancient_armor)</option>
                        <option value="outfit_child_pajamas">Yếm hoa / Đồ trẻ thơ vương vết ố (outfit_child_pajamas)</option>
                        <option value="outfit_doctor_coat">Áo blouse bác sĩ vấy máu phẫu thuật (outfit_doctor_coat)</option>
                        <option value="outfit_patient_gown">Áo bệnh nhân sọc xanh lấm lem (outfit_patient_gown)</option>
                        <option value="outfit_modern_casual">Áo hoodie / Đồ hiện đại thường nhật (outfit_modern_casual)</option>
                        <option value="outfit_traditional_ba_ba">Áo bà ba trắng truyền thống & quần lụa đen (outfit_traditional_ba_ba)</option>
                        <option value="outfit_funeral_white">Áo tang trắng xô gai & dải khăn tang (outfit_funeral_white)</option>
                        <option value="outfit_apron_casual">Áo thường ngày đeo tạp dề bán hàng (outfit_apron_casual)</option>
                        <option value="outfit_street_vendor_ao_ba_ba">Trang phục cô bán vé số dạo (outfit_street_vendor_ao_ba_ba)</option>
                        <option value="outfit_motorbike_jacket">Áo khoác tài xế xe ôm cũ (outfit_motorbike_jacket)</option>
                        <option value="outfit_loan_shark_polo">Trang phục tay cho vay nóng (outfit_loan_shark_polo)</option>
                        <option value="outfit_neighborhood_leader_shirt">Áo sơ mi cán bộ tổ dân phố (outfit_neighborhood_leader_shirt)</option>
                        <option value="outfit_neighbor_floral_blouse">Áo kiểu hoa nhí phụ nữ xóm lao động (outfit_neighbor_floral_blouse)</option>
                        <option value="outfit_electrician_uniform">Đồng phục nhân viên điện lực (outfit_electrician_uniform)</option>
                        <option value="outfit_office_blouse_trousers">Trang phục nữ nhân viên văn phòng / kế toán (outfit_office_blouse_trousers)</option>
                        <option value="outfit_mechanic_workwear">Đồ lao động thợ sửa xe dính nhớt (outfit_mechanic_workwear)</option>
                        <option value="outfit_faded_dark_ba_ba">Áo bà ba nâu xám bạc màu (outfit_faded_dark_ba_ba)</option>
                        <option value="outfit_90s_worker_shirt">Áo sơ mi thập niên 90 & quần kaki (outfit_90s_worker_shirt)</option>
                        <option value="outfit_dusty_laborer_clothes">Trang phục công nhân bám bụi & dép lê (outfit_dusty_laborer_clothes)</option>
                        <option value="outfit_delivery_shipper_jacket">Áo khoác gió người giao hàng (outfit_delivery_shipper_jacket)</option>
                        <option value="outfit_electrician_coverall">Đồ bảo hộ kỹ thuật điện lực liền thân (outfit_electrician_coverall)</option>
                        <option value="outfit_electrician_vest_polo">Áo thun kèm áo gile kỹ thuật phản quang (outfit_electrician_vest_polo)</option>
                        <option value="outfit_countryside_floral_ba_ba">Áo bà ba hoa nhí xanh rêu (outfit_countryside_floral_ba_ba)</option>
                        <option value="outfit_faded_purple_ba_ba">Áo bà ba tím than sờn màu (outfit_faded_purple_ba_ba)</option>
                        <option value="outfit_plaid_elder_blouse">Áo vải kẻ ô nâu nhạt (outfit_plaid_elder_blouse)</option>
                      </select>
                    </div>

                    {/* Face */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        3. Biểu Cảm Khuôn Mặt (Head Socket):
                      </label>
                      <select
                        value={selectedActor.face}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            face: e.target.value as CharacterFaceId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="face_calm">Mặt bình thường (face_calm - mắt đen nhỏ vô hồn)</option>
                        <option value="face_scared">Kinh hãi (face_scared - mày nhíu hoảng loạn, khóe miệng trễ viền răng mảnh)</option>
                        <option value="face_screaming_gasp">😱 Há hốc kinh hoàng (face_screaming_gasp - Mắt mở trừng trợn đớp khí, họng thẳm đen)</option>
                        <option value="face_creepy_smile">Nụ cười ma quái (face_creepy_smile - xé dài tới mang tai)</option>
                        <option value="face_bleeding_eyes">Mắt chảy máu (face_bleeding_eyes - hai vệt máu đen rỉ xuống)</option>
                        <option value="face_old_wrinkled">Mặt già nua nếp nhăn (face_old_wrinkled - trán nhăn, đuôi mắt chùng, móm)</option>
                        <option value="face_rage_furious">Phẫn nộ trừng mắt (face_rage_furious - mắt đỏ xếch, nhe nanh gầm thét)</option>
                        <option value="face_pale_corpse">Mặt tử thi lạnh lẽo (face_pale_corpse - mắt trợn trắng dã, môi thâm sì)</option>
                        <option value="face_weeping_ghost">Oán phụ khóc than (face_weeping_ghost - nhắm nghiền đẫm lệ đen rỉ dài)</option>
                        <option value="face_sewn_mouth">Miệng khâu chỉ đen (face_sewn_mouth - mũi khâu chéo chữ X gớm ghiếc)</option>
                        <option value="face_haggard_gaunt">Hốc hác đói khát (face_haggard_gaunt - quầng thâm sâu, má hóp trơ gò má)</option>
                        <option value="face_faceless">Mặt trắng trơn vô diện (face_faceless - không ngũ quan)</option>
                        <option value="face_glowing_hollow">Hốc mắt miệng rực lửa ma trơi (face_glowing_hollow)</option>
                        <option value="face_talisman_covered">Dán bùa vàng chu sa che trán (face_talisman_covered)</option>
                        <option value="face_headless">Không đầu / Cổ đứt lìa (face_headless - Cuống cổ đứt lìa lộ xương, máu rỉ)</option>
                        <option value="face_weathered_vendor">Khuôn mặt cô bán vé số rám nắng (face_weathered_vendor)</option>
                        <option value="face_sly_middle_aged">Khuôn mặt đàn ông trung niên ranh mãnh (face_sly_middle_aged)</option>
                        <option value="face_stern_scarred">Khuôn mặt bặm trợn có sẹo (face_stern_scarred)</option>
                        <option value="face_kind_elder_man">Khuôn mặt cụ ông tổ trưởng hiền hậu (face_kind_elder_man)</option>
                        <option value="face_serene_monk">Khuôn mặt thầy trụ trì từ bi (face_serene_monk)</option>
                        <option value="face_gossip_neighbor">Khuôn mặt người hàng xóm thương cảm (face_gossip_neighbor)</option>
                        <option value="face_young_woman_braids">Khuôn mặt cô gái trẻ tóc bện đuôi sam 1983 (face_young_woman_braids)</option>
                        <option value="face_kind_young_mother">Khuôn mặt người phụ nữ trẻ hiền hậu 1983 (face_kind_young_mother)</option>
                        <option value="face_hair_draped_faceless">Đầu trống không mặt tóc xõa kín (face_hair_draped_faceless)</option>
                        <option value="face_office_woman_calm">Mặt nữ nhân viên văn phòng kín đáo (face_office_woman_calm)</option>
                        <option value="face_kind_mechanic_man">Mặt chú thợ sửa xe trầm buồn (face_kind_mechanic_man)</option>
                        <option value="face_haggard_elder_mother">Mặt người mẹ già gầy khắc khổ chờ con (face_haggard_elder_mother)</option>
                        <option value="face_stubborn_young_man">Mặt nam thanh niên bướng bỉnh năm 1998 (face_stubborn_young_man)</option>
                        <option value="face_sunburned_stranger">Mặt người đàn ông da đen sạm lầm lì (face_sunburned_stranger)</option>
                        <option value="face_confused_young_courier">Mặt thanh niên giao hàng ngơ ngác (face_confused_young_courier)</option>
                        <option value="face_weathered_technician">Mặt thợ kỹ thuật rắn rỏi hoài nghi (face_weathered_technician)</option>
                        <option value="face_nervous_junior_worker">Mặt thợ phụ trẻ xanh xao bàng hoàng (face_nervous_junior_worker)</option>
                        <option value="face_kind_middle_aged_mother">Mặt mẹ quê hiền từ hơi mờ mắt (face_kind_middle_aged_mother)</option>
                        <option value="face_toothless_grandma_calm">Mặt cụ bà móm mém hiền từ (face_toothless_grandma_calm)</option>
                      </select>
                    </div>

                    {/* Facial Action / Micro-Animation */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-neutral-300">
                          3b. Cử Động Gương Mặt (Facial Action):
                        </label>
                        <span className="text-[10px] bg-red-950/80 text-red-300 border border-red-800/60 px-1.5 py-0.2 rounded font-mono">
                          Micro-Anim
                        </span>
                      </div>
                      <select
                        value={selectedActor.facialAction || "none"}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            facialAction: e.target.value as FacialActionId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="none">Giữ nét mặt tĩnh (none)</option>
                        <option value="blink_natural">👀 Chớp mắt tự nhiên (blink_natural - nháy mắt tự nhiên đều đặn)</option>
                        <option value="blink_nervous">⚡ Chớp mắt lia lịa hoảng loạn (blink_nervous - nháy liên hồi)</option>
                        <option value="darting_eyes">👁️ Liếc mắt dáo dác qua lại (darting_eyes - dò xét bóng tối xung quanh)</option>
                        <option value="crying_tears">😭 Rơi lệ khóc ròng (crying_tears - dòng lệ trắng bạc tuôn chảy)</option>
                        <option value="bleeding_tears">🩸 Khóc rỉ máu (bleeding_tears - hai dòng huyết lệ đỏ tuôn rỉ)</option>
                        <option value="creepy_laugh">😈 Cười ma quái giật rung (creepy_laugh - hàm giật rung nhe răng)</option>
                        <option value="terrified_scream">😱 Há to đớp khí kinh hãi (terrified_scream - hàm run rẩy gào thét)</option>
                        <option value="talking_jaw">🗣️ Cử động môi nói / thì thào (talking_jaw - mở khép môi liên tục)</option>
                      </select>
                    </div>

                    {/* Pose */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        4. Tư Thế & Động Tác (Pose):
                      </label>
                      <select
                        value={selectedActor.pose}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            pose: e.target.value as CharacterPoseId,
                            carried_by:
                              e.target.value === "pose_piggyback_ride"
                                ? scene.actors.find((a) => a.id !== selectedActor.id && !a.carried_by)?.id
                                : undefined,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="pose_standing">Đứng quan sát (pose_standing)</option>
                        <option value="pose_sitting">Ngồi ghế / sàn xe (pose_sitting)</option>
                        <option value="pose_sitting_twisted_legs">Ngồi chân xoay ngược lơ lửng (pose_sitting_twisted_legs)</option>
                        <option value="pose_sitting_bed">Ngồi xếp bằng / khoanh chân trên giường (pose_sitting_bed)</option>
                        <option value="pose_holding">Cầm / Giơ đồ vật phía trước (pose_holding)</option>
                        <option value="pose_shivering">Run rẩy co ro (pose_shivering)</option>
                        <option value="pose_walking">Bước đi chậm rãi (pose_walking)</option>
                        <option value="pose_running">Chạy (pose_running)</option>
                        <option value="pose_hugging">Ôm người đứng trước mặt (pose_hugging)</option>
                        <option value="pose_piggyback_carry">Cõng người khác (pose_piggyback_carry)</option>
                        <option value="pose_piggyback_ride">Được cõng trên lưng (pose_piggyback_ride)</option>
                        <option value="pose_floating">Bay lơ lửng dập dềnh (pose_floating)</option>
                        <option value="pose_crawling">Bò trườn rạp sàn góc ngang (pose_crawling)</option>
                        <option value="pose_reaching">Vươn tay bắt hồn (pose_reaching)</option>
                        <option value="pose_hanging">Bị treo lơ lửng rũ đầu (pose_hanging)</option>
                        <option value="pose_lying_down">Nằm ngửa / Co ro trên giường (pose_lying_down)</option>
                        <option value="pose_lying_hammock">Nằm võng đung đưa miền quê (pose_lying_hammock)</option>
                        <option value="pose_climbing_stairs">Bước leo cầu thang / dốc cao (pose_climbing_stairs)</option>
                        <option value="pose_balancing_bridge">Đi thăng bằng trên cầu khỉ / cầu tre (pose_balancing_bridge)</option>
                        <option value="pose_kneeling">Quỳ gối lạy / khấn vái / xin tha (pose_kneeling)</option>
                        <option value="pose_squatting">Ngồi xổm / chồm hổm góc tối (pose_squatting)</option>
                        <option value="pose_lying_ground">Nằm sõng soài / gục ngã trên đất (pose_lying_ground)</option>
                        <option value="pose_swimming">Bơi lội / rẽ nước sông đầm (pose_swimming)</option>
                        <option value="pose_drowning">Chết đuối / ngoi ngóp chới với (pose_drowning)</option>
                        <option value="pose_floating_corpse">Xác chết trôi sông / trôi dạt (pose_floating_corpse)</option>
                        <option value="pose_riding_motorbike">Ngồi lái xe máy (pose_riding_motorbike)</option>
                        <option value="pose_driving_car">Lái xe hơi nhìn từ ngoài vào (pose_driving_car)</option>
                      </select>
                      {selectedActor.pose === "pose_piggyback_ride" && (
                        <label className="flex items-center gap-2 text-xs text-neutral-300">
                          Người cõng:
                          <select
                            value={selectedActor.carried_by ?? ""}
                            onChange={(e) => updateActor(selectedActor.id, { carried_by: e.target.value || undefined })}
                            className="flex-1 bg-black border border-neutral-800 rounded-lg p-2 text-neutral-200 focus:outline-none focus:border-red-600"
                          >
                            <option value="">Chưa chọn</option>
                            {scene.actors.filter((a) => a.id !== selectedActor.id && !a.carried_by).map((a) => (
                              <option key={a.id} value={a.id}>{a.name || a.id}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    {/* Facing Direction */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-neutral-300">
                        5. Hướng Nhìn (Facing):
                      </span>
                      <div className="flex items-center gap-1 bg-black p-1 rounded-lg border border-neutral-800">
                        <button
                          onClick={() => updateActor(selectedActor.id, { facing: "left" })}
                          className={`px-3 py-1 rounded text-xs transition-all ${
                            selectedActor.facing === "left"
                              ? "bg-red-700 text-white font-bold"
                              : "text-neutral-400 hover:text-white"
                          }`}
                        >
                          Sang Trái
                        </button>
                        <button
                          onClick={() => updateActor(selectedActor.id, { facing: "right" })}
                          className={`px-3 py-1 rounded text-xs transition-all ${
                            selectedActor.facing === "right"
                              ? "bg-red-700 text-white font-bold"
                              : "text-neutral-400 hover:text-white"
                          }`}
                        >
                          Sang Phải
                        </button>
                      </div>
                    </div>

                    {/* Side / Back view (phong cách bóng đen) */}
                    {(scene.artStyle ?? DEFAULT_ART_STYLE) === "silhouette" && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-semibold text-neutral-300">Góc Thấy Nhân Vật:</span>
                        <select
                          value={selectedActor.view ?? "side"}
                          onChange={(e) =>
                            updateActor(selectedActor.id, { view: e.target.value === "back" ? "back" : undefined })
                          }
                          className="bg-black border border-neutral-800 rounded-lg px-2 py-1 text-xs text-neutral-200"
                        >
                          <option value="side">Nhìn ngang</option>
                          <option value="back">Quay lưng về máy (đứng, cầm đồ, đi)</option>
                        </select>
                      </div>
                    )}

                    {/* Handheld Prop / Hand Socket */}
                    <div className="flex flex-col gap-2 bg-amber-950/15 border border-amber-800/35 p-3 rounded-xl">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-amber-200">
                          6. Đồ Vật Cầm Tay (Hand Socket):
                        </label>
                        <div className="flex items-center gap-1 bg-black p-0.5 rounded-lg border border-neutral-800">
                          <button
                            onClick={() => updateActor(selectedActor.id, { heldHand: "right" as HeldHand })}
                            className={`px-2 py-0.5 rounded text-[11px] transition-all ${
                              (selectedActor.heldHand || "right") === "right"
                                ? "bg-amber-600 text-white font-bold"
                                : "text-neutral-400 hover:text-white"
                            }`}
                          >
                            Tay trước (Phải)
                          </button>
                          <button
                            onClick={() => updateActor(selectedActor.id, { heldHand: "left" as HeldHand })}
                            className={`px-2 py-0.5 rounded text-[11px] transition-all ${
                              selectedActor.heldHand === "left"
                                ? "bg-amber-600 text-white font-bold"
                                : "text-neutral-400 hover:text-white"
                            }`}
                          >
                            Tay sau (Trái)
                          </button>
                        </div>
                      </div>

                      <select
                        value={selectedActor.heldItem || "none"}
                        onChange={(e) => {
                          const nextItem = e.target.value as HeldItemId;
                          updateActor(selectedActor.id, { heldItem: nextItem });
                        }}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                      >
                        {HELD_ITEM_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Shoulder Socket (Đồ vật vác / gánh trên vai) */}
                    <div className="flex flex-col gap-1.5 bg-yellow-950/15 border border-yellow-800/35 p-3 rounded-xl">
                      <label className="text-xs font-semibold text-yellow-200">
                        7. Đồ Vật Vác / Gánh Trên Vai (Shoulder Socket):
                      </label>
                      <select
                        value={selectedActor.shoulderItem || "none"}
                        onChange={(e) => {
                          const nextItem = e.target.value as ShoulderItemId;
                          updateActor(selectedActor.id, { shoulderItem: nextItem });
                        }}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-yellow-500"
                      >
                        {SHOULDER_ITEM_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Head Socket (Đồ vật đội / quấn trên đầu) */}
                    <div className="flex flex-col gap-1.5 bg-cyan-950/15 border border-cyan-800/35 p-3 rounded-xl">
                      <label className="text-xs font-semibold text-cyan-200">
                        8. Phụ Kiện Đội / Quấn Trên Đầu (Head Socket):
                      </label>
                      <select
                        value={selectedActor.headItem || "none"}
                        onChange={(e) => {
                          const nextItem = e.target.value as HeadItemId;
                          updateActor(selectedActor.id, { headItem: nextItem });
                        }}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500"
                      >
                        {HEAD_ITEM_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Leg Socket (Cùm xích / thương tích ở chân) */}
                    <div className="flex flex-col gap-1.5 bg-rose-950/15 border border-rose-800/35 p-3 rounded-xl">
                      <label className="text-xs font-semibold text-rose-200">
                        9. Cùm Xích / Thương Tích Ở Chân (Leg Socket):
                      </label>
                      <select
                        value={selectedActor.legItem || "none"}
                        onChange={(e) => {
                          const nextItem = e.target.value as LegItemId;
                          updateActor(selectedActor.id, { legItem: nextItem });
                        }}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-rose-500"
                      >
                        {LEG_ITEM_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Màu nhận dạng: phân biệt nhân vật khi tất cả đều là bóng đen */}
                    <div className="flex flex-col gap-1.5 bg-violet-950/15 border border-violet-800/35 p-3 rounded-xl">
                      <label className="text-xs font-semibold text-violet-200">
                        10. Màu Nhận Dạng (giữ nguyên suốt phim):
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          aria-label="Màu nhận dạng"
                          value={selectedActor.accentColor || "none"}
                          onChange={(e) =>
                            updateActor(selectedActor.id, { accentColor: e.target.value as AccentColorId })
                          }
                          className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-violet-500"
                        >
                          {ACCENT_COLOR_CATALOG.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Món đồ mang màu"
                          value={selectedActor.accentPart || "auto"}
                          disabled={!selectedActor.accentColor || selectedActor.accentColor === "none"}
                          onChange={(e) =>
                            updateActor(selectedActor.id, { accentPart: e.target.value as AccentPartId })
                          }
                          className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-violet-500 disabled:opacity-40"
                        >
                          {ACCENT_PART_CATALOG.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Slot Selection & Fine-tuning Sliders */}
                  <div className="flex flex-col gap-4 bg-black/40 border border-neutral-800/80 p-4 rounded-xl">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300 flex items-center justify-between">
                        <span>Vị Trí Neo Được Phép (Layout Slot):</span>
                        <span className="font-mono text-emerald-400 text-[11px]">{selectedActor.slot}</span>
                      </label>
                      {(() => {
                        const actorRule = getAllowedSlotsForActor(selectedActor);
                        return (
                          <>
                            <select
                              value={selectedActor.slot}
                              onChange={(e) =>
                                updateActor(selectedActor.id, {
                                  slot: e.target.value as SlotId,
                                  offsetX: 0,
                                  offsetY: 0,
                                })
                              }
                              className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                            >
                              <optgroup label="Mặt Đất (Ground Y=800px)">
                                {(["far_left", "mid_left", "center", "mid_right", "far_right"] as SlotId[]).map((sid) => {
                                  const ok = isSlotAllowed(sid, actorRule.allowedSlots);
                                  const s = ALL_SLOTS[sid];
                                  return (
                                    <option key={sid} value={sid} disabled={!ok}>
                                      {ok ? `✓ ${sid} (X=${s.x}, Y=${s.y})` : `✕ ${sid} (Khóa — chỉ cho phép ở trên không)`}
                                    </option>
                                  );
                                })}
                              </optgroup>
                              <optgroup label="Trên Không (Air Slots)">
                                {(["air_left", "air_center", "air_right"] as SlotId[]).map((sid) => {
                                  const ok = isSlotAllowed(sid, actorRule.allowedSlots);
                                  const s = ALL_SLOTS[sid];
                                  return (
                                    <option key={sid} value={sid} disabled={!ok}>
                                      {ok ? `✓ ${sid} (X=${s.x}, Y=${s.y})` : `✕ ${sid} (Khóa — nhân vật phải đứng đất Y=800)`}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            </select>
                            <span className="text-[11px] text-emerald-300/80 italic">{actorRule.reason}</span>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex flex-col gap-1">
                      {(() => {
                        const actorCoords = getSlotCoordinates(
                          selectedActor.slot,
                          selectedActor.offsetX,
                          selectedActor.offsetY
                        );
                        const actorRule = getAllowedSlotsForActor(selectedActor);
                        return (
                          <>
                            <div className="flex justify-between text-xs text-neutral-300">
                              <span>Vị trí ngang trên Line (Tọa độ X):</span>
                              <span className="font-mono text-emerald-400">
                                {Math.round(actorCoords.x)}px (gần {selectedActor.slot})
                              </span>
                            </div>
                            <input
                              type="range"
                              min="80"
                              max="1840"
                              step="5"
                              value={Math.round(actorCoords.x)}
                              onChange={(e) => {
                                const targetX = parseInt(e.target.value, 10);
                                const targetY = isAirPose(selectedActor.pose)
                                  ? actorCoords.y
                                  : GROUND_Y;
                                const assigned = coordsToSlotAssignment(
                                  targetX,
                                  targetY,
                                  actorRule.allowedSlots
                                );
                                updateActor(selectedActor.id, {
                                  slot: assigned.slot,
                                  offsetX: assigned.offsetX,
                                  offsetY: assigned.offsetY,
                                });
                              }}
                              className="w-full accent-red-600"
                            />
                            <div className="flex justify-between text-[10px] font-mono text-neutral-500">
                              <span>80px (Trái)</span>
                              <span>960px (Giữa)</span>
                              <span>1840px (Phải)</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Tinh chỉnh Y (Độ cao / Offset):</span>
                        <span className="font-mono text-emerald-400">
                          {supportsVerticalOffset(selectedActor.pose, selectedActor.interact_with)
                            ? `${selectedActor.offsetY || 0}px`
                            : "Khóa Y=800px (Tiếp đất)"}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={isAirPose(selectedActor.pose) ? -220 : -220}
                        max={isAirPose(selectedActor.pose) ? 180 : 40}
                        step="5"
                        disabled={!supportsVerticalOffset(selectedActor.pose, selectedActor.interact_with)}
                        value={supportsVerticalOffset(selectedActor.pose, selectedActor.interact_with) ? selectedActor.offsetY || 0 : 0}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            offsetY: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-red-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                      {selectedActor.pose === "pose_lying_down" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -80 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -80
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🛏️ Đặt Lên Giường (Y=-80px)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: 0 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === 0
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🩸 Nằm Trên Sàn (Y=0px)
                          </button>
                        </div>
                      )}
                      {selectedActor.pose === "pose_sitting" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: 0 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === 0
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🪑 Ngồi Ghế / Sàn (Y=0px)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -80 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -80
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🛏️ Ngồi Mép Giường (Y=-80px)
                          </button>
                        </div>
                      )}
                      {selectedActor.pose === "pose_sitting_bed" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -80 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -80
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🛏️ Ngồi Xếp Bằng Giường (Y=-80px)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: 0 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === 0
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🩸 Ngồi Chiếu Sàn (Y=0px)
                          </button>
                        </div>
                      )}
                      {selectedActor.pose === "pose_lying_hammock" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -60 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -60
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🌿 Nằm Trong Võng (Y=-60px)
                          </button>
                        </div>
                      )}
                      {selectedActor.pose === "pose_climbing_stairs" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -180 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -180
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🪜 Đỉnh Cầu Thang (Y=-180px)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: 0 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === 0
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🩸 Chân Cầu Thang (Y=0px)
                          </button>
                        </div>
                      )}
                      {selectedActor.pose === "pose_balancing_bridge" && (
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -115 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -115
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🌉 Thân Cầu Khỉ (Y=-115px)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActor(selectedActor.id, { offsetY: -110 })}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                              (selectedActor.offsetY ?? 0) === -110
                                ? "bg-red-800/90 text-white border-red-500 shadow"
                                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700"
                            }`}
                          >
                            🪵 Nhịp Cầu Gỗ (Y=-110px)
                          </button>
                        </div>
                      )}

                      {/* SMART FURNITURE DOCKING QUICK ACTIONS */}
                      <div className="mt-3 p-2.5 rounded-lg border border-neutral-800 bg-neutral-900/60">
                        <div className="text-[11px] font-semibold text-neutral-300 mb-1.5 flex items-center justify-between">
                          <span>✨ Tương Tác Nhanh (Ghế, Giường, Võng, Cầu Thang, Cầu Khỉ):</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const chair = scene.environment_items.find(
                                (i) => i.asset_id === "structure_wooden_chair" || i.asset_id === "dining_table_chairs"
                              );
                              updateActor(selectedActor.id, {
                                pose: "pose_sitting",
                                offsetY: 0,
                                ...(chair ? { slot: chair.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Ngồi vào Ghế (Y=0, pose_sitting)"
                          >
                            🪑 Ngồi Vào Ghế
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const bed = scene.environment_items.find(
                                (i) =>
                                   i.asset_id === "structure_wooden_bed" ||
                                  i.asset_id === "structure_bamboo_bed_net" ||
                                  i.asset_id === "hospital_operating_bed"
                              );
                              updateActor(selectedActor.id, {
                                pose: "pose_lying_down",
                                offsetY: -80,
                                ...(bed ? { slot: bed.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Nằm lên Giường (Y=-80px, pose_lying_down)"
                          >
                            🛏️ Nằm Lên Giường
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const bed = scene.environment_items.find(
                                (i) =>
                                  i.asset_id === "structure_wooden_bed" ||
                                  i.asset_id === "structure_bamboo_bed_net" ||
                                  i.asset_id === "hospital_operating_bed"
                              );
                              updateActor(selectedActor.id, {
                                pose: "pose_sitting_bed",
                                offsetY: -80,
                                ...(bed ? { slot: bed.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Ngồi xếp bằng trên Giường (Y=-80px, pose_sitting_bed)"
                          >
                            🧘 Ngồi Trên Giường
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const hammock = scene.environment_items.find((i) => i.asset_id === "structure_hammock");
                              updateActor(selectedActor.id, {
                                pose: "pose_lying_hammock",
                                offsetY: -60,
                                ...(hammock ? { slot: hammock.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Nằm trong Võng (Y=-60px, pose_lying_hammock)"
                          >
                            🌿 Nằm Vào Võng
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const stairs = scene.environment_items.find((i) => i.asset_id === "structure_wooden_stairs");
                              updateActor(selectedActor.id, {
                                pose: "pose_climbing_stairs",
                                offsetY: -180,
                                ...(stairs ? { slot: stairs.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Leo Lên Gác Cầu Thang (Y=-180px, pose_climbing_stairs)"
                          >
                            🪜 Leo Cầu Thang
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const bridge = scene.environment_items.find(
                                (i) => i.asset_id === "structure_monkey_bridge" || i.asset_id === "broken_wooden_bridge"
                              );
                              const isMonkey = bridge?.asset_id === "structure_monkey_bridge";
                              updateActor(selectedActor.id, {
                                pose: "pose_balancing_bridge",
                                offsetY: isMonkey ? -115 : -110,
                                ...(bridge ? { slot: bridge.slot } : {}),
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Bước Thăng Bằng Trên Cầu Khỉ/Cầu Gỗ (Y=-115px/-110px, pose_balancing_bridge)"
                          >
                            🌉 Đi Qua Cầu Khỉ
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_kneeling",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Quỳ Gối Khấn Vái / Xin Tha (Y=0, pose_kneeling)"
                          >
                            🧎 Quỳ Gối Khấn Vái
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_squatting",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Ngồi Xổm / Chồm Hổm Góc Tối (Y=0, pose_squatting)"
                          >
                            🧘 Ngồi Xổm Góc Tối
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_lying_ground",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Nằm Sõng Soài / Gục Ngã Trên Mặt Đất (Y=0, pose_lying_ground)"
                          >
                            🛌 Nằm Sõng Soài Đất
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_swimming",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Bơi Lội Rẽ Nước Sông Đầm (Y=0, pose_swimming)"
                          >
                            🏊 Bơi Lội Rẽ Nước
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_drowning",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Chết Đuối Ngoi Ngóp Cầu Cứu (Y=0, pose_drowning)"
                          >
                            🌊 Chết Đuối Ngoi Ngóp
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateActor(selectedActor.id, {
                                pose: "pose_floating_corpse",
                                offsetY: 0,
                              });
                            }}
                            className="py-1 px-2 rounded text-[11px] font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-left truncate transition-colors"
                            title="Xác Chết Đuối Trôi Sông / Trôi Lờ Đờ (Y=0, pose_floating_corpse)"
                          >
                            🥀 Xác Trôi Sông
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Kích thước (Scale):</span>
                        <span className="font-mono text-amber-400">{(selectedActor.scale || 1).toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.05"
                        value={selectedActor.scale || 1}
                        onChange={(e) =>
                          updateActor(selectedActor.id, {
                            scale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-red-600"
                      />
                    </div>

                    <button
                      onClick={() => removeActor(selectedActor.id)}
                      className="mt-2 py-2 px-3 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 text-xs font-medium flex items-center justify-center gap-1.5 border border-red-800/60 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa nhân vật này</span>
                    </button>
                  </div>
                </div>

                <ActingPanel
                  scene={scene}
                  actor={selectedActor}
                  duration={sceneDuration}
                  onChangeActor={(patch) => updateActor(selectedActor.id, patch)}
                  onChangeScene={onChangeScene}
                  onPreview={(atSec) => {
                    setPreviewTime(atSec);
                    setIsPreviewPlaying(true);
                  }}
                />

                {/* FULL-WIDTH A -> B MOTION KEYFRAME CARD */}
                <div className="bg-cyan-950/20 border border-cyan-800/50 rounded-2xl p-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-cyan-900/70 border border-cyan-500/40 text-cyan-200 font-mono text-[11px] font-bold">
                        A → B
                      </span>
                      <span className="text-xs font-bold text-cyan-200">
                        Chuyển Động Di Chuyển Từ Điểm A Sang Điểm B
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {selectedActor.motion && (
                        <>
                          <button
                            onClick={() => {
                              setIsPreviewPlaying(true);
                              setPreviewTime(0);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-semibold transition-all"
                          >
                            <Play className="w-3 h-3" />
                            <span>Chạy Thử Ngay</span>
                          </button>

                          <button
                            onClick={() => {
                              const m = selectedActor.motion;
                              if (!m) return;
                              updateActor(selectedActor.id, {
                                slot: m.targetSlot,
                                offsetX: m.targetOffsetX ?? 0,
                                offsetY: m.targetOffsetY ?? 0,
                                motion: {
                                  ...m,
                                  targetSlot: selectedActor.slot,
                                  targetOffsetX: selectedActor.offsetX ?? 0,
                                  targetOffsetY: selectedActor.offsetY ?? 0,
                                },
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-200 border border-cyan-800/50 text-[11px] font-medium transition-all"
                            title="Đảo vị trí Xuất Phát (A) và Đích Đến (B)"
                          >
                            ⇄ Đảo A ↔ B
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => {
                          if (selectedActor.motion) {
                            updateActorMotion(selectedActor.id, null);
                          } else {
                            updateActorMotion(selectedActor.id, {});
                            setActiveMotionHandle("target");
                            setIsPreviewPlaying(false);
                            setPreviewTime(null);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                          selectedActor.motion
                            ? "bg-red-950/60 hover:bg-red-900/70 text-red-200 border-red-800/60"
                            : "bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-400"
                        }`}
                      >
                        {selectedActor.motion ? "Tắt Di Chuyển" : "+ Bật Di Chuyển A → B"}
                      </button>
                    </div>
                  </div>

                  {selectedActor.motion ? (
                    (() => {
                      const motion = selectedActor.motion;
                      const actorRule = getAllowedSlotsForActor(selectedActor);
                      const pointACoords = getSlotCoordinates(
                        selectedActor.slot,
                        selectedActor.offsetX,
                        selectedActor.offsetY
                      );
                      const pointBCoords = getSlotCoordinates(
                        motion.targetSlot,
                        motion.targetOffsetX,
                        motion.targetOffsetY
                      );
                      const startTime = motion.startTimeSec ?? 0;
                      const endTime = motion.endTimeSec ?? sceneDuration;

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-cyan-900/40">
                          {/* Column A: Active Drag Handle + Destination Coords */}
                          <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-1.5">
                              <span className="text-[11px] font-semibold text-neutral-300">
                                Chọn điểm thao tác khi bấm lên đường Line sân khấu:
                              </span>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  onClick={() => {
                                    setIsPreviewPlaying(false);
                                    setPreviewTime(null);
                                    setActiveMotionHandle("start");
                                  }}
                                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                                    activeMotionHandle === "start"
                                      ? "bg-emerald-700 border-emerald-400 text-white shadow"
                                      : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800"
                                  }`}
                                >
                                  📍 Điểm A (X:{Math.round(pointACoords.x)})
                                </button>
                                <button
                                  onClick={() => {
                                    setIsPreviewPlaying(false);
                                    setPreviewTime(null);
                                    setActiveMotionHandle("target");
                                  }}
                                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                                    activeMotionHandle === "target"
                                      ? "bg-cyan-600 border-cyan-300 text-white shadow"
                                      : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800"
                                  }`}
                                >
                                  🏁 Đích B (X:{Math.round(pointBCoords.x)})
                                </button>
                              </div>
                              <p className="text-[11px] text-cyan-300/80">
                                Mẹo: Có thể kéo trực tiếp bóng mờ <strong>ĐÍCH B</strong> màu xanh ngọc trên khung hình!
                              </p>
                            </div>

                            <div className="flex flex-col gap-1">
                              <div className="flex justify-between text-xs text-neutral-300">
                                <span>Tọa độ ngang Đích B (Line X):</span>
                                <span className="font-mono text-cyan-300">
                                  {Math.round(pointBCoords.x)}px (gần {motion.targetSlot})
                                </span>
                              </div>
                              <input
                                type="range"
                                min="80"
                                max="1840"
                                step="5"
                                value={Math.round(pointBCoords.x)}
                                onChange={(e) => {
                                  const targetX = parseInt(e.target.value, 10);
                                  const canElevateMotion =
                                    supportsVerticalOffset(selectedActor.pose, selectedActor.interact_with) ||
                                    supportsVerticalOffset(motion.movingPose, selectedActor.interact_with);
                                  const targetY = canElevateMotion
                                    ? pointBCoords.y
                                    : GROUND_Y;
                                  const assigned = coordsToSlotAssignment(
                                    targetX,
                                    targetY,
                                    actorRule.allowedSlots
                                  );
                                  updateActorTargetPosition(
                                    selectedActor.id,
                                    assigned.slot,
                                    assigned.offsetX,
                                    canElevateMotion ? assigned.offsetY : 0
                                  );
                                }}
                                className="w-full accent-cyan-400"
                              />
                            </div>

                            {(supportsVerticalOffset(selectedActor.pose, selectedActor.interact_with) ||
                              supportsVerticalOffset(motion.movingPose, selectedActor.interact_with)) && (
                              <div className="flex flex-col gap-1">
                                <div className="flex justify-between text-xs text-neutral-300">
                                  <span>Độ cao Y Đích B (Offset):</span>
                                  <span className="font-mono text-cyan-300">
                                    {motion.targetOffsetY || 0}px
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={isAirPose(selectedActor.pose) ? -220 : -220}
                                  max={isAirPose(selectedActor.pose) ? 180 : 40}
                                  step="5"
                                  value={motion.targetOffsetY || 0}
                                  onChange={(e) =>
                                    updateActorMotion(selectedActor.id, {
                                      targetOffsetY: parseInt(e.target.value, 10),
                                    })
                                  }
                                  className="w-full accent-cyan-400"
                                />
                              </div>
                            )}
                          </div>

                          {/* Column B: Timing, Moving Pose & Easing */}
                          <div className="flex flex-col gap-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="flex flex-col gap-1">
                                <div className="flex justify-between text-xs text-neutral-300">
                                  <span>Bắt đầu rời A:</span>
                                  <span className="font-mono text-cyan-300">{startTime.toFixed(1)}s</span>
                                </div>
                                <input
                                  type="range"
                                  min="0"
                                  max={Math.max(0.5, sceneDuration - 0.5)}
                                  step="0.1"
                                  value={startTime}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    updateActorMotion(selectedActor.id, {
                                      startTimeSec: val,
                                      endTimeSec: Math.max(val + 0.3, endTime),
                                    });
                                  }}
                                  className="w-full accent-cyan-400"
                                />
                              </div>

                              <div className="flex flex-col gap-1">
                                <div className="flex justify-between text-xs text-neutral-300">
                                  <span>Chạm Đích B:</span>
                                  <span className="font-mono text-cyan-300">{endTime.toFixed(1)}s</span>
                                </div>
                                <input
                                  type="range"
                                  min={Math.min(sceneDuration, startTime + 0.3)}
                                  max={sceneDuration}
                                  step="0.1"
                                  value={endTime}
                                  onChange={(e) =>
                                    updateActorMotion(selectedActor.id, {
                                      endTimeSec: parseFloat(e.target.value),
                                    })
                                  }
                                  className="w-full accent-cyan-400"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="flex flex-col gap-1">
                                <label className="text-xs text-neutral-300">Tư thế khi di chuyển:</label>
                                <select
                                  value={motion.movingPose || selectedActor.pose}
                                  onChange={(e) =>
                                    updateActorMotion(selectedActor.id, {
                                      movingPose: e.target.value as CharacterPoseId,
                                    })
                                  }
                                  className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500"
                                >
                                  {isAirPose(selectedActor.pose) ? (
                                    <>
                                      <option value="pose_floating">Bay lơ lửng (pose_floating)</option>
                                      <option value="pose_hanging">Đung đưa trên cao (pose_hanging)</option>
                                    </>
                                  ) : (
                                    <>
                                      <option value="pose_walking">Bước đi (pose_walking)</option>
                                      <option value="pose_running">Chạy (pose_running)</option>
                                      <option value="pose_piggyback_carry">Cõng người khác đi (pose_piggyback_carry)</option>
                                      <option value="pose_sitting">Ngồi (pose_sitting)</option>
                                      <option value="pose_sitting_twisted_legs">Ngồi chân xoay ngược lơ lửng (pose_sitting_twisted_legs)</option>
                                      <option value="pose_holding">Cầm đồ vật giơ trước (pose_holding)</option>
                                      <option value="pose_crawling">Bò trườn (pose_crawling)</option>
                                      <option value="pose_reaching">Vươn vuốt tiến tới (pose_reaching)</option>
                                      <option value="pose_shivering">Run rẩy tiến bước (pose_shivering)</option>
                                      <option value="pose_standing">Trượt giữ nguyên dáng (pose_standing)</option>
                                      <option value="pose_lying_down">Nằm ngửa / Nằm cứng đờ (pose_lying_down)</option>
                                      <option value="pose_sitting_bed">Ngồi xếp bằng trên giường (pose_sitting_bed)</option>
                                      <option value="pose_lying_hammock">Nằm võng đung đưa (pose_lying_hammock)</option>
                                      <option value="pose_climbing_stairs">Leo cầu thang / dốc cao (pose_climbing_stairs)</option>
                                      <option value="pose_balancing_bridge">Đi thăng bằng qua cầu khỉ (pose_balancing_bridge)</option>
                                      <option value="pose_kneeling">Bò / Quỳ tiến tới (pose_kneeling)</option>
                                      <option value="pose_squatting">Ngồi xổm / chồm hổm tiến tới (pose_squatting)</option>
                                      <option value="pose_swimming">Bơi lội rẽ nước (pose_swimming)</option>
                                      <option value="pose_floating_corpse">Xác trôi lờ đờ (pose_floating_corpse)</option>
                                      <option value="pose_riding_motorbike">Ngồi lái xe máy (pose_riding_motorbike)</option>
                                      <option value="pose_driving_car">Lái xe hơi nhìn từ ngoài vào (pose_driving_car)</option>
                                      <option value="pose_lying_ground">Trườn bệt trên sàn (pose_lying_ground)</option>
                                      <option value="pose_drowning">Ngoi ngóp chìm dần (pose_drowning)</option>
                                    </>
                                  )}
                                </select>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-xs text-neutral-300">Nhịp gia tốc (Easing):</label>
                                <select
                                  value={motion.easing || "ease_in_out"}
                                  onChange={(e) =>
                                    updateActorMotion(selectedActor.id, {
                                      easing: e.target.value as EasingType,
                                    })
                                  }
                                  className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500"
                                >
                                  <option value="ease_in_out">Mượt hai đầu (ease_in_out)</option>
                                  <option value="linear">Đều đặn (linear)</option>
                                  <option value="ease_in">Nhanh dần (ease_in)</option>
                                  <option value="ease_out">Chậm dần khi tới B (ease_out)</option>
                                </select>
                              </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none pt-1">
                              <input
                                type="checkbox"
                                checked={motion.autoFaceTarget !== false}
                                onChange={(e) =>
                                  updateActorMotion(selectedActor.id, {
                                    autoFaceTarget: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 accent-cyan-400 rounded"
                              />
                              <span>Tự động quay mặt về hướng Điểm B khi di chuyển</span>
                            </label>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <p className="text-xs text-neutral-400">
                      Hiện tại nhân vật đang đứng tĩnh tại Điểm A. Bấm{" "}
                      <strong className="text-cyan-300">+ Bật Di Chuyển A → B</strong> để thiết lập đường chạy hoặc lướt ma mị theo thời gian cảnh.
                    </p>
                  )}
                </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-neutral-500">
                  Chưa có nhân vật nào. Bấm "Thêm Nhân Vật" để tạo mới.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STRUCTURES */}
          {activeTab === "structures" && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-neutral-400 font-medium">Chọn công trình:</span>
                  {scene.environment_items.map((item, idx) => (
                    <button
                      key={`struct-btn-${idx}`}
                      onClick={() => selectEntityUnified({ type: "structure", index: idx })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                        selectedStructureIdx === idx
                          ? "bg-emerald-800 text-white font-bold shadow-md shadow-emerald-950/50"
                          : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                      }`}
                    >
                      #{idx + 1} {item.asset_id.split("_")[0]} ({item.slot})
                    </button>
                  ))}
                </div>

                <button
                  onClick={addStructure}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-emerald-300 border border-neutral-700 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Công Trình</span>
                </button>
              </div>

              {selectedStructure ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        Loại Công Trình (Structure Asset):
                      </label>
                      <select
                        value={selectedStructure.asset_id}
                        onChange={(e) =>
                          updateStructure(selectedStructureIdx, {
                            asset_id: e.target.value as StructureId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="creepy_banyan_tree">Cây đa cổ thụ cành trơ trụi (creepy_banyan_tree)</option>
                        <option value="ancient_tomb">Ngôi mộ cổ nứt nẻ và bia đá (ancient_tomb)</option>
                        <option value="dilapidated_hut">Căn lều tranh xiêu vẹo (dilapidated_hut)</option>
                        <option value="abandoned_shrine">Miếu hoang cô hồn cổ kính (abandoned_shrine)</option>
                        <option value="broken_wooden_bridge">Cầu khỉ gãy nhịp qua đầm lầy (broken_wooden_bridge)</option>
                        <option value="scarecrow_of_the_damned">Bù nhìn rơm bị quỷ ám (scarecrow_of_the_damned)</option>
                        <option value="creepy_well">Giếng cạn oan hồn (creepy_well)</option>
                        <option value="haunted_gallows_tree">Cây treo cổ rủ cành liễu (haunted_gallows_tree)</option>
                        <option value="hospital_operating_bed">Giường mổ bệnh viện rỉ sét (hospital_operating_bed)</option>
                        <option value="hotel_reception_desk">Quầy lễ tân khách sạn u ám (hotel_reception_desk)</option>
                        <option value="supermarket_shelf_aisle">Dãy kệ hàng siêu thị hoang tàn (supermarket_shelf_aisle)</option>
                        <option value="creepy_elevator_doors">Cửa thang máy rùng rợn hé mở (creepy_elevator_doors)</option>
                        <option value="dining_table_chairs">Bàn ăn nhà hàng khăn rách (dining_table_chairs)</option>
                        <option value="bus_interior">Buồng lái tài xế & máy bán vé xe bus (bus_interior)</option>
                        <option value="creepy_bathtub">Bồn tắm rỉ sét ngập máu (creepy_bathtub)</option>
                        <option value="market_stall_tent">Quầy hàng / Lều bạt chợ đêm (market_stall_tent)</option>
                        <option value="abandoned_subway_station">Cổng vào & ga tàu điện ngầm bỏ hoang (abandoned_subway_station)</option>
                        <option value="rusty_train_tracks_tunnel">Đường ray tàu & đường hầm rỉ sét (rusty_train_tracks_tunnel)</option>
                        <option value="structure_old_apartment_gate">Cổng sắt chung cư cũ (structure_old_apartment_gate)</option>
                        <option value="structure_wooden_sampan">Xuồng ba lá / Ghe nước miền Tây (structure_wooden_sampan)</option>
                        <option value="structure_monkey_bridge">Cầu khỉ miền Tây (structure_monkey_bridge)</option>
                        <option value="structure_wooden_coffin">Cỗ quan tài gỗ đặt trong nhà (structure_wooden_coffin)</option>
                        <option value="structure_bamboo_bed_net">Giường tre nông thôn giăng mùng ngủ (structure_bamboo_bed_net)</option>
                        <option value="structure_wooden_latch_door">Cánh cửa gỗ cũ cài then ngang (structure_wooden_latch_door)</option>
                        <option value="structure_rural_passenger_bus">Xe đò khách cũ vùng quê (structure_rural_passenger_bus)</option>
                        <option value="structure_coconut_banana_grove">Rặng dừa nước và bụi chuối (structure_coconut_banana_grove)</option>
                        <option value="structure_wooden_chair">Ghế gỗ tựa (structure_wooden_chair)</option>
                        <option value="structure_wooden_bed">Giường ngủ gỗ (structure_wooden_bed)</option>
                        <option value="structure_small_wooden_table">Bàn gỗ nhỏ nông thôn (structure_small_wooden_table)</option>
                        <option value="structure_wooden_window">Cửa sổ gỗ ván lùa/chống nông thôn (structure_wooden_window)</option>
                        <option value="structure_ancestor_altar">Bàn thờ tổ tiên vách lá (structure_ancestor_altar)</option>
                        <option value="structure_hammock">Võng dù miền quê đung đưa (structure_hammock)</option>
                        <option value="structure_wooden_stairs">Cầu thang gỗ cũ kỹ rùng rợn (structure_wooden_stairs)</option>
                        <option value="structure_overgrown_ruins">Nền nhà hoang um tùm cỏ dại (structure_overgrown_ruins)</option>
                        <option value="structure_thatched_tile_house">Căn nhà lá lợp ngói máng cũ miền Tây (structure_thatched_tile_house)</option>
                        <option value="structure_grocery_counter">Quầy gỗ tiệm tạp hóa truyền thống (structure_grocery_counter)</option>
                        <option value="structure_rolling_shutter_door">Cửa cuốn sắt tiệm tạp hóa kèm ổ khóa (structure_rolling_shutter_door)</option>
                        <option value="structure_columbarium_wall">Tường hộc gửi tro cốt trong chùa (structure_columbarium_wall)</option>
                        <option value="structure_wooden_altar">Bàn thờ gỗ nhỏ (structure_wooden_altar)</option>
                        <option value="structure_wooden_wardrobe">Tủ gỗ hai cánh cũ (structure_wooden_wardrobe)</option>
                        <option value="structure_hospital_ward_bed">Giường bệnh viện thông thường (structure_hospital_ward_bed)</option>
                        <option value="structure_grocery_shelves">Kệ hàng tiệm tạp hóa truyền thống (structure_grocery_shelves)</option>
                        <option value="structure_alley_shophouse_facade">Mặt tiền nhà hẻm đô thị Sài Gòn cũ (structure_alley_shophouse_facade)</option>
                        <option value="structure_motorbike">Xe máy (structure_motorbike)</option>
                        <option value="structure_car_exterior">Xe hơi nhìn từ ngoài vào (structure_car_exterior)</option>
                        <option value="structure_rusted_iron_gate">Cổng sắt sơn xanh khóa xích gỉ (structure_rusted_iron_gate)</option>
                        <option value="structure_wall_electric_meter">Trụ tường gắn hộp công tơ điện cơ (structure_wall_electric_meter)</option>
                        <option value="structure_wooden_stool_hanging_bulb">Ghế đẩu gỗ & bóng đèn tròn treo dây cuộn (structure_wooden_stool_hanging_bulb)</option>
                        <option value="structure_white_sheet_furniture">Bộ bàn ghế gỗ phủ vải trắng (structure_white_sheet_furniture)</option>
                        <option value="structure_mechanic_repair_stall">Sạp sửa xe & quán nước cóc đầu hẻm (structure_mechanic_repair_stall)</option>
                        <option value="structure_two_story_abandoned_alley_house">Mặt tiền nhà 1 trệt 1 lầu bỏ hoang rêu phong cuối hẻm (structure_two_story_abandoned_alley_house)</option>
                        <option value="structure_office_desk_files">Bàn làm việc hành chính điện lực kèm ghế (structure_office_desk_files)</option>
                        <option value="structure_metal_filing_cabinet">Tủ sắt đứng đựng hồ sơ lưu trữ (structure_metal_filing_cabinet)</option>
                        <option value="structure_locked_storage_locker">Ngăn tủ kho vật tư khóa hai ổ (structure_locked_storage_locker)</option>
                        <option value="structure_clean_columbarium_wall">Tường hộc gửi tro cốt chùa trung tính (structure_clean_columbarium_wall)</option>
                        <option value="structure_utility_pole_transformer">Cột điện bê tông & trạm biến áp đầu hẻm (structure_utility_pole_transformer)</option>
                        <option value="structure_frosted_glass_door">Cửa chính kính mờ kéo rèm kín (góc nhìn trong nhà) (structure_frosted_glass_door)</option>
                        <option value="structure_shipping_container">Thùng công ten nơ thép 12m (BN-8402) (structure_shipping_container)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        Vị Trí Neo Cho Phép (Ground Y=800px):
                      </label>
                      {(() => {
                        const structRule = getAllowedSlotsForStructure(selectedStructure.asset_id);
                        return (
                          <>
                            <select
                              value={selectedStructure.slot}
                              onChange={(e) =>
                                updateStructure(selectedStructureIdx, {
                                  slot: e.target.value as GroundSlotId,
                                  offsetX: 0,
                                  offsetY: 0,
                                })
                              }
                              className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                            >
                              {(["far_left", "mid_left", "center", "mid_right", "far_right"] as GroundSlotId[]).map(
                                (sid) => {
                                  const ok = isSlotAllowed(sid, structRule.allowedSlots);
                                  const s = ALL_SLOTS[sid];
                                  return (
                                    <option key={sid} value={sid} disabled={!ok}>
                                      {ok ? `✓ ${sid} (X=${s.x}, Y=${s.y})` : `✕ ${sid} (Khóa theo quy tắc công trình)`}
                                    </option>
                                  );
                                }
                              )}
                            </select>
                            <span className="text-[11px] text-emerald-300/80 italic">{structRule.reason}</span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 bg-black/40 border border-neutral-800/80 p-4 rounded-xl">
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Tinh chỉnh X (Offset trong vùng cho phép):</span>
                        <span className="font-mono text-emerald-400">{selectedStructure.offsetX || 0}px</span>
                      </div>
                      <input
                        type="range"
                        min="-200"
                        max="200"
                        step="5"
                        value={selectedStructure.offsetX || 0}
                        onChange={(e) =>
                          updateStructure(selectedStructureIdx, {
                            offsetX: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-red-600"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        Hướng Quay (Facing):
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => updateStructure(selectedStructureIdx, { facing: "left" })}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                            selectedStructure.facing === "left"
                              ? "bg-red-700 border-red-500 text-white shadow-md shadow-red-950/40"
                              : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800"
                          }`}
                        >
                          ⇦ Quay Trái (left)
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStructure(selectedStructureIdx, { facing: "right" })}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                            (selectedStructure.facing || "right") === "right"
                              ? "bg-red-700 border-red-500 text-white shadow-md shadow-red-950/40"
                              : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800"
                          }`}
                        >
                          ⇨ Quay Phải (right)
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Kích thước (Scale):</span>
                        <span className="font-mono text-amber-400">{(selectedStructure.scale || 1).toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.05"
                        value={selectedStructure.scale || 1}
                        onChange={(e) =>
                          updateStructure(selectedStructureIdx, {
                            scale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-red-600"
                      />
                    </div>

                    <button
                      onClick={() => removeStructure(selectedStructureIdx)}
                      className="mt-2 py-2 px-3 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 text-xs font-medium flex items-center justify-center gap-1.5 border border-red-800/60 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa công trình này</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-neutral-500">
                  Chưa có công trình nào. Bấm "Thêm Công Trình" để đặt bối cảnh.
                </div>
              )}

              {/* Space Divider Configuration Card */}
              {(() => {
                const dividerCfg: SpaceDividerConfig | null =
                  typeof scene.space_divider === "object" && scene.space_divider !== null
                    ? scene.space_divider
                    : typeof scene.space_divider === "string"
                    ? { enabled: true, slot: scene.space_divider as GroundSlotId, style: "wooden_pillar" }
                    : scene.space_divider === true
                    ? { enabled: true, slot: "mid_left", style: "wooden_pillar" }
                    : null;
                const isDividerActive = Boolean(dividerCfg && dividerCfg.enabled !== false);

                return (
                  <div className="mt-6 p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-neutral-200">
                          Vách Ngăn Phân Chia 2 Không Gian (Space Divider):
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          Chia đôi sân khấu thành 2 không gian kiến trúc độc lập (vd: Ngoài hiên/bờ kênh vs Trong buồng nhà)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (isDividerActive) {
                            updateSpaceDivider(null);
                          } else {
                            updateSpaceDivider({ enabled: true, slot: "mid_left", style: "wooden_pillar", width: 64 });
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          isDividerActive
                            ? "bg-emerald-700 border-emerald-500 text-white shadow-md shadow-emerald-950/40"
                            : "bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700"
                        }`}
                      >
                        {isDividerActive ? "✓ Đang Bật Chia 2 Không Gian" : "+ Bật Vách Ngăn Chia Không Gian"}
                      </button>
                    </div>

                    {isDividerActive && dividerCfg && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-neutral-800">
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Vị trí vách chia (Slot):
                          </label>
                          <select
                            value={dividerCfg.slot || "mid_left"}
                            onChange={(e) => updateSpaceDivider({ slot: e.target.value as GroundSlotId })}
                            className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200"
                          >
                            <option value="far_left">far_left (X=250)</option>
                            <option value="mid_left">mid_left (X=600 - Khuyên dùng)</option>
                            <option value="center">center (X=960 - Chia đôi sân khấu)</option>
                            <option value="mid_right">mid_right (X=1320)</option>
                            <option value="far_right">far_right (X=1670)</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Kiểu dáng vách ngăn:
                          </label>
                          <select
                            value={dividerCfg.style || "wooden_pillar"}
                            onChange={(e) => updateSpaceDivider({ style: e.target.value as SpaceDividerStyle })}
                            className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200"
                          >
                            <option value="wooden_pillar">Cột gỗ lim lớn có bóng đổ (wooden_pillar)</option>
                            <option value="bamboo_partition">Vách nan nứa / liếp tre (bamboo_partition)</option>
                            <option value="brick_wall">Vách tường gạch cũ (brick_wall)</option>
                            <option value="black_silhouette">Cột silhouette đen Limbo (black_silhouette)</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Bề rộng vách ({dividerCfg.width || 64}px):
                          </label>
                          <input
                            type="range"
                            min="32"
                            max="140"
                            step="4"
                            value={dividerCfg.width || 64}
                            onChange={(e) => updateSpaceDivider({ width: parseInt(e.target.value, 10) })}
                            className="w-full accent-emerald-500"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Nhãn không gian bên TRÁI:
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: Ngoài Hiên / Bờ Kênh"
                            value={dividerCfg.label_left || ""}
                            onChange={(e) => updateSpaceDivider({ label_left: e.target.value })}
                            className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Nhãn không gian bên PHẢI:
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: Trong Buồng / Gian Nhà"
                            value={dividerCfg.label_right || ""}
                            onChange={(e) => updateSpaceDivider({ label_right: e.target.value })}
                            className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-neutral-300">
                            Tinh chỉnh X (Offset: {dividerCfg.offsetX || 0}px):
                          </label>
                          <input
                            type="range"
                            min="-150"
                            max="150"
                            step="5"
                            value={dividerCfg.offsetX || 0}
                            onChange={(e) => updateSpaceDivider({ offsetX: parseInt(e.target.value, 10) })}
                            className="w-full accent-emerald-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 3: DETAILS & PROPS */}
          {activeTab === "details" && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-neutral-400 font-medium">Chọn chi tiết:</span>
                  {sceneDetails.map((dt) => (
                    <button
                      key={`detail-btn-${dt.id}`}
                      onClick={() => selectEntityUnified({ type: "detail", id: dt.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                        selectedDetailId === dt.id
                          ? "bg-amber-700 text-white font-bold shadow-md shadow-amber-950/50"
                          : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                      }`}
                    >
                      {DETAIL_RULES[dt.asset_id]?.name || dt.asset_id} ({dt.slot})
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => addDetail("detail_black_crow")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-amber-300 border border-neutral-700 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Chi Tiết Mới</span>
                </button>
              </div>

              {/* Quick-Add Presets */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-neutral-400 mr-1">Thêm nhanh đạo cụ:</span>
                {(Object.keys(DETAIL_RULES) as DetailId[]).map((did) => (
                  <button
                    key={`add-${did}`}
                    onClick={() => addDetail(did)}
                    className="px-2.5 py-1 rounded-md bg-neutral-800/80 hover:bg-amber-900/50 border border-neutral-700 text-neutral-300 hover:text-amber-200 transition-all"
                  >
                    + {DETAIL_RULES[did]?.name || did}
                  </button>
                ))}
              </div>

              {selectedDetail ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        Loại Chi Tiết / Đạo Cụ (Detail Asset):
                      </label>
                      <select
                        value={selectedDetail.asset_id}
                        onChange={(e) =>
                          updateDetail(selectedDetail.id, {
                            asset_id: e.target.value as DetailId,
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                      >
                        {(Object.keys(DETAIL_RULES) as DetailId[]).map((did) => (
                          <option key={did} value={did}>
                            {DETAIL_RULES[did].name} ({did})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-neutral-300">
                        Vị Trí Neo Cho Phép (Layout Slot):
                      </label>
                      {(() => {
                        const detailRule = getAllowedSlotsForDetail(selectedDetail.asset_id);
                        return (
                          <>
                            <select
                              value={selectedDetail.slot}
                              onChange={(e) =>
                                updateDetail(selectedDetail.id, {
                                  slot: e.target.value as SlotId,
                                  offsetX: 0,
                                  offsetY: 0,
                                })
                              }
                              className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                            >
                              <optgroup label="Mặt Đất (Ground Y=800px)">
                                {(["far_left", "mid_left", "center", "mid_right", "far_right"] as SlotId[]).map(
                                  (sid) => {
                                    const ok = isSlotAllowed(sid, detailRule.allowedSlots);
                                    const s = ALL_SLOTS[sid];
                                    return (
                                      <option key={sid} value={sid} disabled={!ok}>
                                        {ok ? `✓ ${sid} (X=${s.x}, Y=${s.y})` : `✕ ${sid} (Khóa)`}
                                      </option>
                                    );
                                  }
                                )}
                              </optgroup>
                              <optgroup label="Trên Không (Air Slots)">
                                {(["air_left", "air_center", "air_right"] as SlotId[]).map((sid) => {
                                  const ok = isSlotAllowed(sid, detailRule.allowedSlots);
                                  const s = ALL_SLOTS[sid];
                                  return (
                                    <option key={sid} value={sid} disabled={!ok}>
                                      {ok ? `✓ ${sid} (X=${s.x}, Y=${s.y})` : `✕ ${sid} (Khóa)`}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            </select>
                            <span className="text-[11px] text-emerald-300/80 italic">{detailRule.reason}</span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 bg-black/40 border border-neutral-800/80 p-4 rounded-xl">
                    <div className="flex flex-col gap-1">
                      {(() => {
                        const detailRule = getAllowedSlotsForDetail(selectedDetail.asset_id);
                        const detailCoords = getSlotCoordinates(
                          selectedDetail.slot,
                          selectedDetail.offsetX,
                          selectedDetail.offsetY
                        );
                        const isContinuous =
                          getSlotType(selectedDetail.slot) === "ground" &&
                          supportsContinuousGroundPlacement(detailRule.allowedSlots);

                        if (isContinuous) {
                          return (
                            <>
                              <div className="flex justify-between text-xs text-neutral-300">
                                <span>Vị trí ngang trên Line (Tọa độ X):</span>
                                <span className="font-mono text-emerald-400">
                                  {Math.round(detailCoords.x)}px (gần {selectedDetail.slot})
                                </span>
                              </div>
                              <input
                                type="range"
                                min="80"
                                max="1840"
                                step="5"
                                value={Math.round(detailCoords.x)}
                                onChange={(e) => {
                                  const targetX = parseInt(e.target.value, 10);
                                  const assigned = coordsToSlotAssignment(
                                    targetX,
                                    GROUND_Y,
                                    detailRule.allowedSlots
                                  );
                                  updateDetail(selectedDetail.id, {
                                    slot: assigned.slot,
                                    offsetX: assigned.offsetX,
                                  });
                                }}
                                className="w-full accent-amber-500"
                              />
                            </>
                          );
                        }

                        return (
                          <>
                            <div className="flex justify-between text-xs text-neutral-300">
                              <span>Tinh chỉnh X (Offset trong vùng cho phép):</span>
                              <span className="font-mono text-emerald-400">{selectedDetail.offsetX || 0}px</span>
                            </div>
                            <input
                              type="range"
                              min="-200"
                              max="200"
                              step="5"
                              value={selectedDetail.offsetX || 0}
                              onChange={(e) =>
                                updateDetail(selectedDetail.id, {
                                  offsetX: parseInt(e.target.value, 10),
                                })
                              }
                              className="w-full accent-amber-500"
                            />
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Tinh chỉnh Y (Offset):</span>
                        <span className="font-mono text-emerald-400">
                          {getSlotType(selectedDetail.slot) === "air"
                            ? `${selectedDetail.offsetY || 0}px`
                            : selectedDetail.offsetY ? `cao hơn đất ${-selectedDetail.offsetY}px` : "sát đất"}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={getSlotType(selectedDetail.slot) === "ground" ? -420 : -160}
                        max={getSlotType(selectedDetail.slot) === "ground" ? 0 : 180}
                        step="2"
                        value={selectedDetail.offsetY || 0}
                        onChange={(e) =>
                          updateDetail(selectedDetail.id, {
                            offsetY: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-amber-500 disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>Kích thước (Scale):</span>
                        <span className="font-mono text-amber-400">{(selectedDetail.scale || 1).toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.05"
                        value={selectedDetail.scale || 1}
                        onChange={(e) =>
                          updateDetail(selectedDetail.id, {
                            scale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>

                    <button
                      onClick={() => removeDetail(selectedDetail.id)}
                      className="mt-2 py-2 px-3 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 text-xs font-medium flex items-center justify-center gap-1.5 border border-red-800/60 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa chi tiết này</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-neutral-500">
                  Chưa có chi tiết / đạo cụ nào trong cảnh này. Bấm "+ Quạ đen" hoặc nút thêm phía trên để bổ sung.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LIGHTING & ENVIRONMENT */}
          {activeTab === "lighting" && (
            <div className="flex flex-col gap-5">
              {/* Reusable Named Environment Quick Apply */}
              <div className="bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-black border border-amber-600/40 p-4 rounded-xl flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-white">
                      Khóa Bối Cảnh Chung Dùng Lại (Chống Lệch Cảnh)
                    </span>
                    <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-800/60 px-1.5 py-0.2 rounded font-mono">
                      Shared Set
                    </span>
                  </div>
                  {onOpenAiDirector && (
                    <button
                      type="button"
                      onClick={() => onOpenAiDirector("environments_manager")}
                      className="text-xs text-amber-300 hover:text-amber-200 underline font-mono flex items-center gap-1"
                    >
                      <span>Quản lý thư viện ({loadStoredNamedEnvironments().length} bối cảnh)</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-neutral-400 m-0">
                  Chọn bối cảnh có sẵn để áp dụng đồng bộ ngay lập tức cho cảnh này (Theme, Bầu trời, Công trình & Đạo cụ sẽ được khóa đúng chuẩn, giữ nguyên diễn viên):
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    onChange={(e) => {
                      const envs = loadStoredNamedEnvironments();
                      const selected = envs.find((env) => env.id === e.target.value);
                      if (selected) {
                        onChangeScene(applyEnvironmentToScene(scene, selected));
                      }
                    }}
                    defaultValue=""
                    className="flex-1 bg-black border border-amber-700/80 rounded-lg p-2 text-xs text-amber-200 font-semibold focus:outline-none focus:border-amber-400"
                  >
                    {loadStoredNamedEnvironments().length === 0 ? (
                      <option value="" disabled>-- Chưa có bối cảnh rắc-co (Tạo trong AI Director) --</option>
                    ) : (
                      <>
                        <option value="" disabled>-- Chọn bối cảnh mẫu để khóa khung cảnh --</option>
                        {loadStoredNamedEnvironments().map((env) => (
                          <option key={env.id} value={env.id}>
                            📍 {env.name} ({env.theme} | {env.lighting?.sky_preset || "mặc định"})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-neutral-300">
                      Chủ Đề Bối Cảnh (Theme):
                    </label>
                    <select
                      value={scene.theme}
                      onChange={(e) =>
                        onChangeScene({ ...scene, theme: e.target.value as ThemeId })
                      }
                      className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                    >
                      <option value="rural_graveyard">Bãi tha ma nông thôn (rural_graveyard)</option>
                      <option value="abandoned_village">Đường làng hoang vắng (abandoned_village)</option>
                      <option value="cursed_swamp">Đầm lầy u minh (cursed_swamp)</option>
                      <option value="modern_indoor">Hành lang & Không gian trong nhà hiện đại (modern_indoor)</option>
                      <option value="vehicle_interior">Khoang Xe Bus & Tàu Xe Kinh Dị (vehicle_interior)</option>
                      <option value="urban_night_market">Khu Chợ Đêm & Đường Phố Đô Thị (urban_night_market)</option>
                      <option value="thatched_house_interior">Không Gian Bên Trong Căn Nhà Lá (thatched_house_interior)</option>
                      <option value="theme_old_saigon_canal_alley">Con hẻm cũ nghèo ven kênh Quận 8 Sài Gòn (theme_old_saigon_canal_alley)</option>
                      <option value="theme_abandoned_saigon_house_interior">Nội thất nhà phố 1 trệt 1 lầu bỏ hoang Sài Gòn (theme_abandoned_saigon_house_interior)</option>
                      <option value="theme_vietnamese_temple_interior">Không gian gian gửi tro cốt chùa Việt Nam (theme_vietnamese_temple_interior)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-300">
                      Nơi chốn (tường, cửa sổ, đồ treo):
                      <select
                        value={scene.place ?? ""}
                        onChange={(e) => onChangeScene({ ...scene, place: (e.target.value || undefined) as PlaceId | undefined })}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="">Tự chọn ({PLACES[placeOf({ ...scene, place: undefined })].name})</option>
                        {VALID_PLACES.map((id) => <option key={id} value={id}>{PLACES[id].name}</option>)}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-300">
                      Tông màu phim:
                      <select
                        value={scene.tone ?? ""}
                        onChange={(e) => onChangeScene({ ...scene, tone: (e.target.value || undefined) as FilmToneId | undefined })}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="">Theo bầu trời</option>
                        {VALID_TONES.map((id) => <option key={id} value={id}>{TONES[id].name}</option>)}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-300">
                      Luồng sáng trong phòng:
                      <select
                        value={scene.lighting.key_light ?? ""}
                        onChange={(e) => onChangeScene({ ...scene, lighting: { ...scene.lighting, key_light: (e.target.value || undefined) as KeyLightId | undefined } })}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="">Tự chọn theo nơi chốn</option>
                        {VALID_KEY_LIGHTS.map((id) => <option key={id} value={id}>{KEY_LIGHT_NAMES[id]}</option>)}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-300">
                      Ánh sáng vào từ bên:
                      <select
                        value={scene.lighting.key_side ?? ""}
                        onChange={(e) => onChangeScene({ ...scene, lighting: { ...scene.lighting, key_side: (e.target.value || undefined) as KeySideId | undefined } })}
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="">Tự chọn bên trống</option>
                        <option value="left">Trái</option>
                        <option value="right">Phải</option>
                      </select>
                    </label>
                  </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-neutral-300">
                    Bầu Trời & Ánh Sáng (Sky Preset):
                  </label>
                  <select
                    value={scene.lighting.sky_preset}
                    onChange={(e) =>
                      onChangeScene({
                        ...scene,
                        lighting: {
                          ...scene.lighting,
                          sky_preset: e.target.value as SkyPresetId,
                        },
                      })
                    }
                    className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                  >
                    <option value="blood_moon">Trăng Máu U Uất (blood_moon - Gradient đỏ rực, trăng máu khổng lồ)</option>
                    <option value="foggy_night">Đêm Sương Lạnh Buốt (foggy_night - Gradient đen tím lạnh, trăng mờ nhạt)</option>
                    <option value="stormy_dark">Bão Đêm Sấm Chớp (stormy_dark - Trời dông tối om, chớp giật)</option>
                    <option value="eclipse_abyss">Nhật Thực Hắc Ám & Ma Trơi (eclipse_abyss - Lửa xanh lân tinh)</option>
                    <option value="clear_day">Ngày Nắng Trong Tự Nhiên (clear_day - Trời xanh trong, nắng sáng, mây trắng)</option>
                    <option value="golden_sunset">Hoàng Hôn Nắng Vàng (golden_sunset - Ráng chiều cam đỏ, tà dương buông)</option>
                    <option value="morning_dawn">Bình Minh Rạng Đông (morning_dawn - Hừng đông tím hồng, nắng sớm dịu)</option>
                    <option value="flickering_fluorescent">Đèn Tuýp Huỳnh Quang Chập Chờn (flickering_fluorescent - Bệnh viện, siêu thị)</option>
                    <option value="dim_indoor_night">Ánh Vàng Đêm Mờ Ảo (dim_indoor_night - Khách sạn, nhà hàng)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-4 bg-black/40 border border-neutral-800/80 p-4 rounded-xl">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-neutral-300">
                    <span>Mật độ sương mù (Fog Density):</span>
                    <span className="font-mono text-cyan-400">{(scene.lighting.fog_density ?? 0).toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={scene.lighting.fog_density ?? 0}
                    onChange={(e) =>
                      onChangeScene({
                        ...scene,
                        lighting: {
                          ...scene.lighting,
                          fog_density: parseFloat(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-red-600"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-semibold text-neutral-300">
                    Chớp Giật Sấm Sét (Thunder Flash):
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(scene.lighting.thunder_flash)}
                    onChange={(e) =>
                      onChangeScene({
                        ...scene,
                        lighting: {
                          ...scene.lighting,
                          thunder_flash: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-red-600 rounded"
                  />
                </div>

                {/* Weather Effect Selector */}
                <div className="flex flex-col gap-1.5 pt-3 border-t border-neutral-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-300">
                      Hiệu Ứng Khí Quyển & Thời Tiết (Weather):
                    </span>
                    <span className="text-[10px] bg-red-950/80 text-red-300 border border-red-800/60 px-1.5 py-0.2 rounded font-mono">
                      Procedural SVG
                    </span>
                  </div>
                  <select
                    value={scene.lighting.weather || "none"}
                    onChange={(e) =>
                      onChangeScene({
                        ...scene,
                        lighting: {
                          ...scene.lighting,
                          weather: e.target.value as WeatherEffectId,
                        },
                      })
                    }
                    className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600 font-mono"
                  >
                    <option value="none">Trời Yên Tĩnh (Không có hiệu ứng thời tiết)</option>
                    <option value="heavy_rain">🌧️ Mưa Rào Bão Tối (Vệt mưa xiên & văng nước tiếp đất)</option>
                    <option value="storm_thunder">⚡ Cuồng Phong Sấm Sét (Mưa dông dữ dội & chớp giật)</option>
                    <option value="blood_rain">🩸 Mưa Máu Nguyền Rủa (Vệt máu đỏ & vũng máu loang trên đất)</option>
                    <option value="floating_embers">🔥 Tàn Tro Lửa Âm Ty (Đốm than đỏ/vàng lập lòe cuộn gió)</option>
                    <option value="drifting_ash">🌫️ Tro Tàn Oan Khuất (Bụi tro xám bạc lả tả kiểu Silent Hill)</option>
                    <option value="haunted_mist">👻 Sương Mù Cuộn Xoáy (Dải sương mù lập thể ma quái đa tầng)</option>
                  </select>
                  <p className="text-[11px] text-neutral-400">
                    Thời tiết được sinh 100% bằng code vector SVG và chuyển động đồng bộ cả trong khi phát trực tiếp lẫn khi xuất video WebM.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: CINEMATIC CAMERA SYSTEM */}
        {activeTab === "camera" && (
          <div className="flex flex-col gap-5">
            {/* Header info */}
            <div className="bg-gradient-to-r from-cyan-950/40 via-neutral-900 to-black border border-cyan-800/50 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-cyan-950/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Hệ Thống Góc Máy Điện Ảnh (Cinematic Camera Engine)</span>
                    <span className="text-[10px] bg-cyan-900/80 text-cyan-200 border border-cyan-700/60 px-2 py-0.5 rounded font-mono">
                      Multi-Layer Parallax 2.5D
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Đổi cự ly toàn cảnh, trung cảnh, cận cảnh khuôn mặt ma mị, góc nghiêng Dutch Angle và rung giật jumpscare bằng 100% vector SVG sắc nét vô hạn!
                  </p>
                </div>
              </div>

              {/* Reset Camera Button */}
              {scene.camera &&
                (scene.camera.shot !== "wide" ||
                  (scene.camera.keyframes && scene.camera.keyframes.length > 0)) && (
                <button
                  type="button"
                  onClick={() => onChangeScene({ ...scene, camera: undefined })}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-neutral-300 transition-all shrink-0"
                  title="Trả về Cảnh toàn chuẩn (1920x1080)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Về Toàn Cảnh Mặc Định</span>
                </button>
              )}
            </div>

            {/* Section 0: Scene Perspective Mode (Side Stage vs POV Handheld vs Tabletop Top-down) */}
            <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-amber-300">
                  0. Góc Nhìn Sân Khấu (Perspective Mode):
                </label>
                <span className="text-[11px] text-neutral-400">
                  Chuyển đổi giữa cảnh toàn nhìn ngang, góc nhìn thứ nhất cầm đồ, hoặc cảnh quay mặt bàn
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-neutral-300">Phong Cách Hình (của phân cảnh này):</span>
                <select
                  value={scene.artStyle ?? DEFAULT_ART_STYLE}
                  onChange={(e) => onChangeScene({ ...scene, artStyle: e.target.value as ArtStyleId })}
                  className="bg-black border border-neutral-800 rounded-lg px-2 py-1 text-xs text-neutral-200"
                >
                  <option value="silhouette">Bóng đen viền sáng, nền sương (mặc định)</option>
                  <option value="classic">Hình cũ có mặt mũi</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: "side_stage" as ScenePerspective,
                      title: "Cảnh Nhìn Ngang (Side Stage)",
                      desc: "Mặc định: Toàn cảnh / Trung cảnh / Cận cảnh sân khấu 2D",
                    },
                    {
                      id: "pov_handheld" as ScenePerspective,
                      title: "Góc Nhìn Thứ Nhất (POV)",
                      desc: "Nhìn từ mắt nhân vật xuống tay đang cầm đèn pin, thư, điện thoại, bùa...",
                    },
                    {
                      id: "tabletop_topdown" as ScenePerspective,
                      title: "Cảnh Mặt Bàn (Top-down)",
                      desc: "Quay từ trên xuống mặt bàn gỗ, chiếu cói với thư, nến, dao, ảnh cũ...",
                    },
                  ] as const
                ).map((mode) => {
                  const currentPersp = scene.perspective || "side_stage";
                  const isActive = currentPersp === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        if (mode.id === "pov_handheld") {
                          onChangeScene({
                            ...scene,
                            perspective: "pov_handheld",
                            pov_config: scene.pov_config || {
                              hand_mode: "right_hand",
                              held_item: "item_flashlight",
                              sleeve_style: "modern_casual",
                              hand_motion: "breathing_sway",
                              show_flashlight_beam: true,
                            },
                          });
                        } else if (mode.id === "tabletop_topdown") {
                          onChangeScene({
                            ...scene,
                            perspective: "tabletop_topdown",
                            tabletop_config: scene.tabletop_config || {
                              surface: "old_wood_table",
                              ambient_lamp: true,
                              edge_hands: "both_resting",
                              props: [
                                {
                                  id: `tprop_${Date.now()}`,
                                  asset_id: "prop_mysterious_note",
                                  x: 960,
                                  y: 540,
                                  rotation: -4,
                                  scale: 1.15,
                                },
                                {
                                  id: `tprop_${Date.now() + 1}`,
                                  asset_id: "prop_candle_melted",
                                  x: 1320,
                                  y: 360,
                                  rotation: 0,
                                  scale: 1,
                                },
                              ],
                            },
                          });
                        } else {
                          onChangeScene({ ...scene, perspective: "side_stage" });
                        }
                      }}
                      className={`text-left p-2.5 rounded-lg border transition-all ${
                        isActive
                          ? "bg-amber-950/50 border-amber-500/80 text-amber-100 shadow-md"
                          : "bg-neutral-950/70 border-neutral-800 text-neutral-300 hover:border-neutral-700"
                      }`}
                    >
                      <div className="text-xs font-bold">{mode.title}</div>
                      <div className="text-[10px] text-neutral-400 mt-0.5 leading-snug">{mode.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Sub-panel: POV Handheld Config */}
              {(scene.perspective || "side_stage") === "pov_handheld" && (() => {
                const pov: POVConfig = scene.pov_config || {
                  hand_mode: "right_hand",
                  held_item: "item_flashlight",
                  sleeve_style: "modern_casual",
                  hand_motion: "breathing_sway",
                  show_flashlight_beam: true,
                };
                const updatePov = (patch: Partial<POVConfig>) =>
                  onChangeScene({ ...scene, pov_config: { ...pov, ...patch } });
                return (
                  <div className="mt-1 pt-3 border-t border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">Dáng Tay POV</label>
                      <select
                        value={pov.hand_mode || "right_hand"}
                        onChange={(e) => updatePov({ hand_mode: e.target.value as POVHandMode })}
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                      >
                        <option value="right_hand">Tay Phải (1 tay)</option>
                        <option value="left_hand">Tay Trái (1 tay)</option>
                        <option value="two_hands">Hai Tay (Đọc thư / Sách)</option>
                        <option value="steering_wheel">POV Lái Xe Hơi (Cầm Vô Lăng)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">Vật Đang Cầm</label>
                      <select
                        value={pov.held_item || "item_flashlight"}
                        onChange={(e) => updatePov({ held_item: e.target.value as HeldItemId })}
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                      >
                        {HELD_ITEM_CATALOG.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">Kiểu Tay Áo</label>
                      <select
                        value={pov.sleeve_style || "modern_casual"}
                        onChange={(e) => updatePov({ sleeve_style: e.target.value as POVSleeveStyle })}
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                      >
                        {POV_SLEEVE_CATALOG.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">Chuyển Động Tay</label>
                      <select
                        value={pov.hand_motion || "breathing_sway"}
                        onChange={(e) => updatePov({ hand_motion: e.target.value as POVHandMotion })}
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                      >
                        {POV_HAND_MOTION_CATALOG.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Chữ trên giấy / màn hình điện thoại (tuỳ chọn)
                      </label>
                      <input
                        type="text"
                        value={pov.note_text || ""}
                        onChange={(e) => updatePov({ note_text: e.target.value })}
                        placeholder="VD: ĐỪNG MỞ CỬA..."
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 cursor-pointer text-neutral-200">
                        <input
                          type="checkbox"
                          checked={pov.show_flashlight_beam !== false}
                          onChange={(e) => updatePov({ show_flashlight_beam: e.target.checked })}
                          className="accent-amber-500"
                        />
                        <span>Hiện quầng/tia sáng đèn</span>
                      </label>
                    </div>
                  </div>
                );
              })()}

              {/* Sub-panel: Tabletop Top-down Config */}
              {(scene.perspective || "side_stage") === "tabletop_topdown" && (() => {
                const tbl: TabletopConfig = scene.tabletop_config || {
                  surface: "old_wood_table",
                  props: [],
                  ambient_lamp: true,
                  edge_hands: "none",
                };
                const updateTbl = (patch: Partial<TabletopConfig>) =>
                  onChangeScene({ ...scene, tabletop_config: { ...tbl, ...patch } });
                const addProp = (assetId: TabletopPropId) => {
                  const newProp: TabletopPropConfig = {
                    id: `tprop_${Date.now().toString().slice(-6)}`,
                    asset_id: assetId,
                    x: 960 + Math.round((Math.random() - 0.5) * 320),
                    y: 520 + Math.round((Math.random() - 0.5) * 220),
                    rotation: 0,
                    scale: 1,
                  };
                  updateTbl({ props: [...tbl.props, newProp] });
                };
                const updateProp = (id: string, patch: Partial<TabletopPropConfig>) => {
                  updateTbl({
                    props: tbl.props.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                  });
                };
                const removeProp = (id: string) => {
                  updateTbl({ props: tbl.props.filter((p) => p.id !== id) });
                };

                return (
                  <div className="mt-1 pt-3 border-t border-neutral-800 flex flex-col gap-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-neutral-400 mb-1">Bề Mặt Bàn</label>
                        <select
                          value={tbl.surface}
                          onChange={(e) => updateTbl({ surface: e.target.value as TabletopSurfaceId })}
                          className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                        >
                          {TABLETOP_SURFACE_CATALOG.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-neutral-400 mb-1">Tay Đặt Mép Bàn (POV)</label>
                        <select
                          value={tbl.edge_hands || "none"}
                          onChange={(e) =>
                            updateTbl({
                              edge_hands: e.target.value as TabletopConfig["edge_hands"],
                            })
                          }
                          className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-100"
                        >
                          <option value="none">Không hiện tay</option>
                          <option value="both_resting">Hai tay đặt mép bàn</option>
                          <option value="left_resting">Tay trái đặt mép bàn</option>
                          <option value="right_resting">Tay phải đặt mép bàn</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-1">
                        <label className="flex items-center gap-2 cursor-pointer text-neutral-200">
                          <input
                            type="checkbox"
                            checked={tbl.ambient_lamp !== false}
                            onChange={(e) => updateTbl({ ambient_lamp: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span>Quầng sáng đèn ấm giữa bàn</span>
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-neutral-400">Thêm đồ lên bàn (kéo thả trực tiếp trên màn hình):</span>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            addProp(e.target.value as TabletopPropId);
                            e.target.value = "";
                          }
                        }}
                        className="bg-neutral-950 border border-amber-700/60 rounded-lg px-2.5 py-1 text-amber-200"
                      >
                        <option value="" disabled>
                          + Chọn đạo cụ mặt bàn...
                        </option>
                        {TABLETOP_PROP_CATALOG.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {tbl.props.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {tbl.props.map((p) => {
                          const meta = TABLETOP_PROP_CATALOG.find((m) => m.id === p.asset_id);
                          return (
                            <div
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-2 bg-neutral-950/80 border border-neutral-800 rounded-lg p-2"
                            >
                              <span className="font-semibold text-amber-200 text-[11px]">
                                {meta?.name || p.asset_id}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <label className="text-[10px] text-neutral-400">Xoay:</label>
                                <input
                                  type="number"
                                  value={p.rotation || 0}
                                  min={-180}
                                  max={180}
                                  onChange={(e) => updateProp(p.id, { rotation: Number(e.target.value) || 0 })}
                                  className="w-14 bg-neutral-900 border border-neutral-700 rounded px-1.5 py-0.5 text-[11px]"
                                />
                                <label className="text-[10px] text-neutral-400">Cỡ:</label>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0.5"
                                  max="2.5"
                                  value={p.scale ?? 1}
                                  onChange={(e) => updateProp(p.id, { scale: Number(e.target.value) || 1 })}
                                  className="w-12 bg-neutral-900 border border-neutral-700 rounded px-1.5 py-0.5 text-[11px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeProp(p.id)}
                                  className="text-red-400 hover:text-red-300 px-1.5 py-0.5 text-[11px]"
                                  title="Xóa đạo cụ"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Section 1: Shot Size Presets */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-cyan-200">
                  1. Chọn Cỡ Cảnh Chuẩn (Shot Sizes):
                </label>
                <span className="text-[11px] text-neutral-400 font-mono">
                  Đang chọn:{" "}
                  <strong className="text-cyan-300">
                    {CAMERA_SHOT_PRESETS[scene.camera?.shot || "wide"]?.name || "Toàn cảnh"}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {(Object.entries(CAMERA_SHOT_PRESETS) as [CameraShotType, typeof CAMERA_SHOT_PRESETS[CameraShotType]][]).map(
                  ([shotKey, info]) => {
                    const isSelected = (scene.camera?.shot || "wide") === shotKey;
                    return (
                      <button
                        key={`cam-shot-${shotKey}`}
                        type="button"
                        onClick={() => {
                          const current = scene.camera || {};
                          onChangeScene({
                            ...scene,
                            camera: {
                              ...current,
                              shot: shotKey,
                              zoom: info.defaultZoom,
                              dutch_angle: info.defaultDutch,
                            },
                          });
                        }}
                        className={`flex flex-col text-left p-3 rounded-xl border transition-all ${
                          isSelected
                            ? "bg-cyan-950/80 border-cyan-400 shadow-md shadow-cyan-950/50"
                            : "bg-black/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span
                            className={`text-xs font-bold ${
                              isSelected ? "text-cyan-300" : "text-neutral-200"
                            }`}
                          >
                            {info.name.split("(")[0].trim()}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-neutral-400 border border-neutral-800">
                            {info.defaultZoom}x
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-400 line-clamp-2 leading-relaxed">
                          {info.description}
                        </p>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Section 2: Target Focus Lock */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-black/40 border border-neutral-800 p-4 rounded-xl">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  2. Khóa Tiêu Điểm Theo Nhân Vật (Target Actor):
                </label>
                <select
                  value={scene.camera?.target_actor_id || ""}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    const current = scene.camera || { shot: "wide" };
                    onChangeScene({
                      ...scene,
                      camera: {
                        ...current,
                        target_actor_id: val || undefined,
                        target_slot: val ? undefined : current.target_slot,
                      },
                    });
                  }}
                  className="bg-black border border-neutral-700 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="">-- Trung tâm sân khấu (Không khóa nhân vật) --</option>
                  {scene.actors.map((actor) => (
                    <option key={`focus-actor-${actor.id}`} value={actor.id}>
                      🎯 Nhân vật: {actor.id} ({actor.slot} | {actor.base})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-neutral-400">
                  Khi chọn nhân vật, ống kính tự động nhắm thẳng tầm mặt. Nếu nhân vật di chuyển từ A → B, camera sẽ tự động trượt theo!
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  Khóa Tiêu Điểm Theo Mốc Neo Slot (Target Slot):
                </label>
                <select
                  value={scene.camera?.target_slot || ""}
                  disabled={Boolean(scene.camera?.target_actor_id)}
                  onChange={(e) => {
                    const val = e.target.value as SlotId;
                    const current = scene.camera || { shot: "wide" };
                    onChangeScene({
                      ...scene,
                      camera: {
                        ...current,
                        target_slot: val || undefined,
                      },
                    });
                  }}
                  className={`bg-black border border-neutral-700 rounded-lg p-2.5 text-xs font-mono focus:outline-none focus:border-cyan-500 ${
                    scene.camera?.target_actor_id
                      ? "opacity-40 cursor-not-allowed text-neutral-500"
                      : "text-neutral-200"
                  }`}
                >
                  <option value="">-- Trung tâm màn hình (Center) --</option>
                  {Object.values(ALL_SLOTS).map((slot) => (
                    <option key={`focus-slot-${slot.id}`} value={slot.id}>
                      Mốc neo: {slot.name} ({slot.id} - X:{slot.x})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-neutral-400">
                  {scene.camera?.target_actor_id
                    ? "(Đang ưu tiên bám theo nhân vật)"
                    : "Khóa khung nhìn vào một vị trí cụ thể trên sân khấu."}
                </p>
              </div>
            </div>

            {/* Section 3: Lens Sliders & Angle */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-neutral-950 border border-neutral-800 p-4 rounded-xl">
              {/* Zoom Slider */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-neutral-300">Độ Phóng Đại (Zoom):</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {(scene.camera?.zoom ?? CAMERA_SHOT_PRESETS[scene.camera?.shot || "wide"]?.defaultZoom ?? 1.0).toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="5.0"
                  step="0.05"
                  value={scene.camera?.zoom ?? CAMERA_SHOT_PRESETS[scene.camera?.shot || "wide"]?.defaultZoom ?? 1.0}
                  onChange={(e) => {
                    const current = scene.camera || { shot: "wide" };
                    onChangeScene({
                      ...scene,
                      camera: { ...current, zoom: parseFloat(e.target.value) },
                    });
                  }}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                  <span>0.8x (Bao quát)</span>
                  <span>1.0x</span>
                  <span>2.8x (Cận)</span>
                  <span>5.0x (Đặc tả)</span>
                </div>
              </div>

              {/* Dutch Angle Slider */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-neutral-300">Góc Nghiêng Ma Mị (Dutch Angle):</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {(scene.camera?.dutch_angle ?? CAMERA_SHOT_PRESETS[scene.camera?.shot || "wide"]?.defaultDutch ?? 0).toFixed(1)}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-15"
                  max="15"
                  step="0.5"
                  value={scene.camera?.dutch_angle ?? CAMERA_SHOT_PRESETS[scene.camera?.shot || "wide"]?.defaultDutch ?? 0}
                  onChange={(e) => {
                    const current = scene.camera || { shot: "wide" };
                    onChangeScene({
                      ...scene,
                      camera: { ...current, dutch_angle: parseFloat(e.target.value) },
                    });
                  }}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
                  <span>-15° (Nghiêng trái)</span>
                  <span>0° (Thẳng)</span>
                  <span>+15° (Nghiêng phải)</span>
                </div>
              </div>

              {/* Shake Intensity */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-neutral-300">Rung Lắc Ống Kính (Tremor / Shake):</span>
                  <span className={`font-mono font-bold ${scene.camera?.shake && scene.camera.shake !== "none" ? "text-amber-400" : "text-emerald-400"}`}>
                    {scene.camera?.shake || "none"}
                  </span>
                </div>
                <select
                  value={scene.camera?.shake || "none"}
                  onChange={(e) => {
                    const current = scene.camera || { shot: "wide" };
                    onChangeScene({
                      ...scene,
                      camera: { ...current, shake: e.target.value as CameraShakeIntensity },
                    });
                  }}
                  className="bg-black border border-neutral-700 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="none">Tĩnh Lặng (Không rung - Khuyên dùng)</option>
                  <option value="subtle_handheld">📹 Máy Quay Cầm Tay (Dao động nhẹ tự nhiên)</option>
                  <option value="creepy_tremor">👻 Rùng Rợn / Tà Khí (Run rẩy rùng mình)</option>
                  <option value="heavy_jumpscare">⚡ Động Đất / Jumpscare (Chấn động dữ dội)</option>
                </select>

                <div className="flex flex-wrap gap-2 pt-1">
                  {scene.camera?.shake && scene.camera.shake !== "none" && (
                    <button
                      onClick={() => {
                        const current = scene.camera || { shot: "wide" };
                        onChangeScene({
                          ...scene,
                          camera: { ...current, shake: "none" },
                        });
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 transition-all"
                    >
                      Tắt rung cảnh này
                    </button>
                  )}
                  {onDisableAllShake && (
                    <button
                      onClick={onDisableAllShake}
                      className="px-2.5 py-1 text-[11px] font-medium rounded bg-amber-950/70 hover:bg-amber-900/90 text-amber-300 border border-amber-800/60 transition-all"
                    >
                      Tắt rung toàn bộ phân cảnh trong phim
                    </button>
                  )}
                </div>

                <span className="text-[10px] text-neutral-400">
                  Mặc định luôn là &quot;Không rung&quot; để hình ảnh tĩnh và sắc nét. Chỉ bật rung khi có động đất, nổ hoặc jumpscare.
                </span>
              </div>
            </div>

            {/* Section 3B: Người cầm máy (quán tính, khoảng trống, tiền cảnh, lấy nét) */}
            <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl flex flex-col gap-3">
              <div>
                <h4 className="text-xs font-bold text-white">Người Cầm Máy</h4>
                <p className="text-[11px] text-neutral-400">
                  Áp dụng cho cả cảnh. Từng góc máy ở mục 5 có thể đặt riêng.
                </p>
              </div>
              <CameraOperatorControls
                scene={scene}
                value={scene.camera ?? {}}
                shake={scene.camera?.shake}
                duration={sceneDuration}
                onChange={(patch) => onChangeScene({ ...scene, camera: { ...(scene.camera || { shot: "wide" }), ...patch } })}
              />
            </div>

            {/* Section 4: Dynamic Camera Motion over Time */}
            <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <span>Chuyển Động Máy Quay Theo Thời Gian (Dynamic Camera Motion)</span>
                    {scene.camera?.motion && scene.camera.motion.type !== "static" && (
                      <span className="text-[10px] bg-emerald-900/80 text-emerald-200 px-1.5 py-0.2 rounded font-mono">
                        Active Motion
                      </span>
                    )}
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Máy quay tự động zoom tiến vào (Dolly In), lùi xa (Pull Out) hoặc lia quét từ từ trong suốt thời lượng cảnh.
                  </p>
                </div>

                {scene.camera?.motion ? (
                  <button
                    type="button"
                    onClick={() => {
                      const current = scene.camera || { shot: "wide" };
                      onChangeScene({
                        ...scene,
                        camera: { ...current, motion: undefined },
                      });
                    }}
                    className="text-xs text-red-400 hover:text-red-300 transition-all font-medium"
                  >
                    Tắt chuyển động
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const current = scene.camera || { shot: "wide" };
                      onChangeScene({
                        ...scene,
                        camera: {
                          ...current,
                          motion: {
                            type: "push_in",
                            endZoom: Math.min(4.5, (current.zoom || 1.0) * 1.6),
                            startTimeSec: 0,
                            endTimeSec: sceneDuration,
                            easing: "ease_in_out",
                          },
                        },
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-800 hover:bg-cyan-700 text-white text-xs font-semibold transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Thêm Chuyển Động Camera</span>
                  </button>
                )}
              </div>

              {scene.camera?.motion && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-neutral-850">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-neutral-300">
                      Kiểu Chuyển Động:
                    </label>
                    <select
                      value={scene.camera.motion.type}
                      onChange={(e) => {
                        const current = scene.camera!;
                        onChangeScene({
                          ...scene,
                          camera: {
                            ...current,
                            motion: {
                              ...current.motion!,
                              type: e.target.value as CameraMotionType,
                            },
                          },
                        });
                      }}
                      className="bg-black border border-neutral-700 rounded-lg p-2 text-xs text-neutral-200 font-mono"
                    >
                      <option value="push_in">Zoom Dần Vào (Push In / Dolly In)</option>
                      <option value="pull_out">Zoom Dần Ra (Pull Out / Dolly Out)</option>
                      <option value="pan_left">Lia Ống Kính Sang Trái</option>
                      <option value="pan_right">Lia Ống Kính Sang Phải</option>
                      <option value="tilt_up">Lia Ngước Lên Trời (Tilt Up)</option>
                      <option value="tilt_down">Lia Chúc Xuống Đất (Tilt Down)</option>
                      <option value="crash_zoom">Lao Vào Rồi Dừng Khựng (Crash Zoom)</option>
                      <option value="dolly_zoom">Nền Phình Ra, Choáng Váng (Dolly Zoom)</option>
                      <option value="arc">Vòng Quanh Nhân Vật (Arc)</option>
                      <option value="drift">Trôi Ngang Rất Chậm (Drift)</option>
                      <option value="follow_actor">Bám Theo Nhân Vật Di Chuyển</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-neutral-300">
                      Zoom Đích (End Zoom):
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.8"
                      max="5.0"
                      value={scene.camera.motion.endZoom ?? (scene.camera.zoom || 1.0) * 1.5}
                      onChange={(e) => {
                        const current = scene.camera!;
                        onChangeScene({
                          ...scene,
                          camera: {
                            ...current,
                            motion: {
                              ...current.motion!,
                              endZoom: parseFloat(e.target.value),
                            },
                          },
                        });
                      }}
                      className="bg-black border border-neutral-700 rounded-lg p-2 text-xs text-cyan-300 font-mono font-bold"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-neutral-300">
                      Thời Gian (Bắt đầu → Kết thúc):
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        max={sceneDuration}
                        step="0.5"
                        value={scene.camera.motion.startTimeSec ?? 0}
                        onChange={(e) => {
                          const current = scene.camera!;
                          onChangeScene({
                            ...scene,
                            camera: {
                              ...current,
                              motion: {
                                ...current.motion!,
                                startTimeSec: parseFloat(e.target.value),
                              },
                            },
                          });
                        }}
                        className="w-16 bg-black border border-neutral-700 rounded-lg p-2 text-xs text-neutral-200 font-mono text-center"
                      />
                      <span className="text-neutral-500 font-mono">→</span>
                      <input
                        type="number"
                        min="0"
                        max={sceneDuration}
                        step="0.5"
                        value={scene.camera.motion.endTimeSec ?? sceneDuration}
                        onChange={(e) => {
                          const current = scene.camera!;
                          onChangeScene({
                            ...scene,
                            camera: {
                              ...current,
                              motion: {
                                ...current.motion!,
                                endTimeSec: parseFloat(e.target.value),
                              },
                            },
                          });
                        }}
                        className="w-16 bg-black border border-neutral-700 rounded-lg p-2 text-xs text-neutral-200 font-mono text-center"
                      />
                      <span className="text-[11px] text-neutral-400 font-mono">giây</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-neutral-300">
                      Đường Cong Gia Tốc (Easing):
                    </label>
                    <select
                      value={scene.camera.motion.easing || "ease_in_out"}
                      onChange={(e) => {
                        const current = scene.camera!;
                        onChangeScene({
                          ...scene,
                          camera: {
                            ...current,
                            motion: {
                              ...current.motion!,
                              easing: e.target.value as EasingType,
                            },
                          },
                        });
                      }}
                      className="bg-black border border-neutral-700 rounded-lg p-2 text-xs text-neutral-200 font-mono"
                    >
                      <option value="ease_in_out">Mượt Mà Hai Đầu (Ease In Out)</option>
                      <option value="linear">Đều Đặn Tuyến Tính (Linear)</option>
                      <option value="ease_in">Chậm Ban Đầu, Nhanh Dần (Ease In)</option>
                      <option value="ease_out">Nhanh Ban Đầu, Hãm Phanh (Ease Out)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Section 5: Multi-Shot Camera Timeline (AI-Directed or Custom Keyframes) */}
            <div className="bg-gradient-to-br from-purple-950/30 to-cyan-950/20 border border-purple-800/50 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-purple-200 flex items-center gap-2">
                    <span>5. Đa Góc Máy Trong 1 Cảnh (Multi-Shot Camera Timeline):</span>
                    {scene.camera?.keyframes && scene.camera.keyframes.length > 0 && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-900/70 text-purple-200 border border-purple-700/60">
                        {scene.camera.keyframes.length} góc máy
                      </span>
                    )}
                  </label>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    AI Director tự động đạo diễn chuỗi cắt/lướt góc máy theo nhịp diễn biến của cảnh. Bạn cũng có thể bấm từng mốc để xem thử hoặc tinh chỉnh thêm.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const current = scene.camera || { shot: "wide", shake: "none" };
                      const existing = current.keyframes ? [...current.keyframes] : [];
                      if (existing.length === 0) {
                        const firstKf: CameraKeyframe = {
                          startTimeSec: 0,
                          transition: "cut",
                          shot: current.shot || "wide",
                          target_actor_id: current.target_actor_id,
                          target_slot: current.target_slot,
                          shake: current.shake || "none",
                        };
                        const midTime = Math.round((sceneDuration / 2) * 10) / 10;
                        const secondKf: CameraKeyframe = {
                          startTimeSec: midTime,
                          transition: "cut",
                          shot: "close_up",
                          target_actor_id: scene.actors?.[0]?.id,
                          shake: "none",
                        };
                        onChangeScene({
                          ...scene,
                          camera: { ...current, keyframes: [firstKf, secondKf] },
                        });
                        setPreviewTime(midTime + 0.05);
                      } else {
                        const sorted = [...existing].sort((a, b) => a.startTimeSec - b.startTimeSec);
                        const lastTime = sorted[sorted.length - 1].startTimeSec;
                        const nextTime = Math.min(
                          Math.max(0.5, Math.round((sceneDuration - 0.5) * 10) / 10),
                          Math.round(((lastTime + sceneDuration) / 2) * 10) / 10
                        );
                        const added: CameraKeyframe = {
                          startTimeSec: nextTime,
                          transition: "cut",
                          shot: "close_up",
                          target_actor_id: scene.actors?.[0]?.id,
                          shake: "none",
                        };
                        onChangeScene({
                          ...scene,
                          camera: {
                            ...current,
                            keyframes: [...sorted, added].sort((a, b) => a.startTimeSec - b.startTimeSec),
                          },
                        });
                        setPreviewTime(nextTime + 0.05);
                      }
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-semibold transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm Góc Máy</span>
                  </button>

                  {scene.camera?.keyframes && scene.camera.keyframes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!scene.camera) return;
                        const { keyframes: _removed, ...rest } = scene.camera;
                        onChangeScene({ ...scene, camera: rest });
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-red-950/70 text-neutral-300 hover:text-red-300 border border-neutral-700 text-[11px] transition-all"
                      title="Xóa timeline đa góc máy để quay về chế độ 1 góc máy đơn"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Về 1 Góc Máy</span>
                    </button>
                  )}
                </div>
              </div>

              {scene.camera?.keyframes && scene.camera.keyframes.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {[...scene.camera.keyframes]
                    .sort((a, b) => a.startTimeSec - b.startTimeSec)
                    .map((kf, idx, arr) => {
                      const segEnd = idx < arr.length - 1 ? arr[idx + 1].startTimeSec : sceneDuration;
                      const isActiveNow =
                        previewTime !== null &&
                        previewTime >= kf.startTimeSec &&
                        previewTime < segEnd;

                      const updateKf = (patch: Partial<CameraKeyframe>) => {
                        const nextList = arr.map((item, i) =>
                          i === idx ? { ...item, ...patch } : item
                        );
                        nextList.sort((a, b) => a.startTimeSec - b.startTimeSec);
                        onChangeScene({
                          ...scene,
                          camera: {
                            ...(scene.camera || { shot: nextList[0].shot }),
                            shot: nextList[0].shot,
                            keyframes: nextList,
                          },
                        });
                      };

                      return (
                        <div
                          key={`cam-kf-${idx}`}
                          className={`flex flex-wrap items-center gap-2 p-2.5 rounded-lg border transition-all ${
                            isActiveNow
                              ? "bg-purple-950/60 border-purple-400/80 shadow-md shadow-purple-950/40"
                              : "bg-black/60 border-neutral-800 hover:border-neutral-700"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setPreviewTime(Math.min(sceneDuration, kf.startTimeSec + 0.05))}
                            className="px-2 py-1 rounded bg-purple-900/70 hover:bg-purple-800 text-purple-200 font-mono text-[11px] font-bold shrink-0"
                            title="Bấm để tua màn hình xem góc máy này"
                          >
                            #{idx + 1} • {kf.startTimeSec.toFixed(1)}s–{segEnd.toFixed(1)}s
                          </button>

                          {kf.auto && <span title="Công cụ tự thêm góc máy này vì JSON thiếu góc" className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-[10px] text-cyan-300">tự bù</span>}

                          {/* Start time */}
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-neutral-400">Từ:</span>
                            <input
                              type="number"
                              min={0}
                              max={Math.max(0, sceneDuration - 0.5)}
                              step={0.5}
                              disabled={idx === 0}
                              value={kf.startTimeSec}
                              onChange={(e) =>
                                updateKf({
                                  startTimeSec: Math.max(0, Math.min(sceneDuration - 0.5, parseFloat(e.target.value) || 0)),
                                })
                              }
                              className="w-14 bg-black border border-neutral-700 disabled:opacity-50 rounded px-1.5 py-1 text-[11px] text-neutral-200 font-mono text-center"
                            />
                            <span className="text-[10px] text-neutral-500">s</span>
                          </div>

                          {/* Shot size */}
                          <select
                            value={kf.shot}
                            onChange={(e) => updateKf({ shot: e.target.value as CameraShotType })}
                            className="bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-cyan-200 font-medium"
                          >
                            {(Object.entries(CAMERA_SHOT_PRESETS) as [CameraShotType, typeof CAMERA_SHOT_PRESETS[CameraShotType]][]).map(
                              ([k, info]) => (
                                <option key={k} value={k}>
                                  {info.name.split("(")[0].trim()} ({info.defaultZoom}x)
                                </option>
                              )
                            )}
                          </select>

                          {/* Target Actor */}
                          <select
                            value={kf.target_actor_id || (kf.target_prop ? `prop:${kf.target_prop}` : "")}
                            onChange={(e) => {
                              const prop = e.target.value.startsWith("prop:") ? e.target.value.slice(5) : undefined;
                              updateKf({ target_actor_id: prop ? undefined : e.target.value || undefined, target_prop: prop });
                            }}
                            className="bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-neutral-200"
                          >
                            <option value="">Toàn cảnh / Tâm</option>
                            {scene.actors.map((a) => (
                              <option key={a.id} value={a.id}>
                                Bám: {a.id}
                              </option>
                            ))}
                            {(scene.details ?? []).map((d) => (
                              <option key={d.id} value={`prop:${d.id}`}>
                                Cận: {d.id}
                              </option>
                            ))}
                            {[...new Set(scene.environment_items.map((e) => e.asset_id))].map((id) => (
                              <option key={id} value={`prop:${id}`}>
                                Cận: {id}
                              </option>
                            ))}
                          </select>

                          {/* Transition (for cuts after #1) */}
                          {idx > 0 && (
                            <select
                              value={kf.transition || "cut"}
                              onChange={(e) => {
                                const tr = e.target.value as CameraTransitionType;
                                updateKf({
                                  transition: tr,
                                  transitionDurationSec: tr === "smooth" ? (kf.transitionDurationSec ?? 1.0) : undefined,
                                });
                              }}
                              className="bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-amber-300 font-mono"
                              title="Kiểu chuyển từ góc trước sang góc này"
                            >
                              <option value="cut">⚡ Cắt dứt khoát (Cut)</option>
                              <option value="smooth">🌊 Lướt mượt (Smooth)</option>
                              <option value="whip">Quất máy (Whip)</option>
                              <option value="blink">Chớp mắt (Blink)</option>
                            </select>
                          )}

                          {/* Delete cut (keep at least 1) */}
                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextList = arr.filter((_, i) => i !== idx);
                                if (nextList.length > 0) nextList[0].startTimeSec = 0;
                                onChangeScene({
                                  ...scene,
                                  camera: {
                                    ...(scene.camera || { shot: "wide" }),
                                    keyframes: nextList.length > 1 ? nextList : undefined,
                                  },
                                });
                              }}
                              className="ml-auto p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-red-950/50 transition-all"
                              title="Xóa góc máy này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <CameraOperatorControls
                            perShot
                            scene={scene}
                            value={kf}
                            shake={kf.shake}
                            duration={sceneDuration}
                            onChange={updateKf}
                          />
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-[11px] text-neutral-400 bg-black/40 border border-neutral-800/80 rounded-lg px-3 py-2.5">
                  Cảnh này hiện đang dùng <strong>1 góc máy duy nhất</strong>. Khi tạo phim bằng <strong>AI Đạo Diễn</strong> (chế độ Auto), AI sẽ tự suy luận và đạo diễn 2–4 góc máy cho những cảnh dài/nhiều diễn biến — hoặc bạn có thể bấm <em>"+ Thêm Góc Máy"</em> để tự thêm thủ công.
                </div>
              )}
            </div>
          </div>
        )}

          {/* TAB 4: STORY & DIALOGUE */}
          {activeTab === "story" && (
            <div className="flex flex-col gap-4">
              {/* Scene Duration Control */}
              <div className="bg-cyan-950/20 border border-cyan-800/40 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold text-cyan-200 block">
                      Thời Lượng Cảnh Này (duration_sec):
                    </label>
                    <span className="text-[11px] text-neutral-400">
                      Quy định thời gian phát trước khi tự chuyển cảnh, tổng chiều dài timeline A → B và thời lượng xuất video.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <input
                      type="number"
                      min="1"
                      max="60"
                      step="0.5"
                      value={sceneDuration}
                      onChange={(e) => updateSceneDuration(parseFloat(e.target.value))}
                      className="w-16 bg-black border border-cyan-700/70 rounded-lg px-2 py-1 text-center text-xs font-bold text-cyan-300 focus:outline-none focus:border-cyan-400"
                    />
                    <span className="text-xs text-neutral-300">giây</span>
                  </div>
                </div>

                <input
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  value={Math.min(30, sceneDuration)}
                  onChange={(e) => updateSceneDuration(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-neutral-400 mr-1">Mốc nhanh:</span>
                  {[3, 5, 6, 8, 10, 15].map((sec) => (
                    <button
                      key={`dur-preset-${sec}`}
                      onClick={() => updateSceneDuration(sec)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-all ${
                        sceneDuration === sec
                          ? "bg-cyan-700 border-cyan-400 text-white font-bold"
                          : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  Tiêu Đề Cảnh:
                </label>
                <input
                  type="text"
                  value={scene.title || ""}
                  onChange={(e) => onChangeScene({ ...scene, title: e.target.value })}
                  placeholder="Ví dụ: Cảnh 1: Lạc Bước Bãi Tha Ma"
                  className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-300">
                  Lời Thoại / Phụ Đề Điện Ảnh (Hiển thị đáy màn hình):
                </label>
                <input
                  type="text"
                  value={scene.dialogue || ""}
                  onChange={(e) => onChangeScene({ ...scene, dialogue: e.target.value })}
                  placeholder="Lời thoại rùng rợn..."
                  className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                />

                {/* Automatic Sequential Subtitle Cue Breakdown Preview */}
                {(() => {
                  const editorCues = generateTimedSubtitleCues(scene.dialogue, scene.duration_sec || 6);
                  if (editorCues.length <= 1) return null;
                  return (
                    <div className="flex flex-col gap-1.5 p-3 bg-purple-950/25 border border-purple-800/40 rounded-xl animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-purple-300 flex items-center gap-1.5">
                          <span>🎬 Đã tự động chia nhỏ ({editorCues.length} phân đoạn hiển thị tuần tự):</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-mono">
                          Bấm để tua xem thử
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 mt-1 max-h-36 overflow-y-auto pr-1">
                        {editorCues.map((cue) => {
                          const isActive =
                            previewTime !== null &&
                            previewTime >= cue.startTimeSec &&
                            previewTime < cue.endTimeSec;
                          return (
                            <div
                              key={cue.index}
                              onClick={() => setPreviewTime(cue.startTimeSec + 0.1)}
                              className={`flex items-start justify-between gap-2 p-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                                isActive
                                  ? "bg-purple-900/60 border border-purple-500/80 text-white font-medium shadow-sm"
                                  : "bg-black/40 hover:bg-neutral-900 text-neutral-300 border border-neutral-800/60"
                              }`}
                              title="Bấm để tua màn hình xem thử đoạn này"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-md bg-neutral-800 text-neutral-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                  {cue.index}
                                </span>
                                <span className="italic leading-relaxed truncate">"{cue.text}"</span>
                              </div>
                              <span className="font-mono text-[10px] text-amber-300 shrink-0">
                                {cue.startTimeSec.toFixed(1)}s - {cue.endTimeSec.toFixed(1)}s
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Subtitle Style & Animation Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1 p-3 bg-neutral-950/70 border border-neutral-800/80 rounded-xl">
                  {/* Style selector */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold text-neutral-400">
                      Phong Cách Viền Bóng Điện Ảnh:
                    </span>
                    <select
                      value={scene.subtitle_style || "auto"}
                      onChange={(e) =>
                        onChangeScene({
                          ...scene,
                          subtitle_style: e.target.value as SubtitleStyleId,
                        })
                      }
                      className="bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs rounded-lg p-2 focus:outline-none focus:border-red-600 font-mono"
                    >
                      <option value="auto">Tự động (Theo Bầu Trời Cảnh)</option>
                      <option value="blood_red">🩸 Viền Bóng Đỏ Máu (Trăng Máu / Oan Hồn)</option>
                      <option value="smoky_grey">🌫️ Viền Bóng Xám Khói (Sương Đêm / Âm Ty)</option>
                      <option value="emerald_phantom">💚 Lân Tinh Quỷ Dị (Nhật Thực / Cương Thi)</option>
                      <option value="candle_amber">🕯️ Vàng Nến Âm Ty (Bùa Chu Sa / Nến Hồn)</option>
                      <option value="cyan_fluorescent">⚡ Xanh Băng Huỳnh Quang (Bệnh Viện / Xe Buýt)</option>
                    </select>
                  </div>

                  {/* Animation selector */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold text-neutral-400">
                      Hiệu Ứng Xuất Hiện (Animation):
                    </span>
                    <select
                      value={scene.subtitle_anim || "typewriter_fade"}
                      onChange={(e) =>
                        onChangeScene({
                          ...scene,
                          subtitle_anim: e.target.value as SubtitleAnimId,
                        })
                      }
                      className="bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs rounded-lg p-2 focus:outline-none focus:border-red-600 font-mono"
                    >
                      <option value="typewriter_fade">✨ Gõ Chữ & Hiện Mờ (Typewriter Fade - Điện Ảnh)</option>
                      <option value="word_by_word">🔤 Từng Từ Nối Tiếp (Word by Word)</option>
                      <option value="smooth_fade">🌫️ Mờ Dần Toàn Câu (Smooth Fade)</option>
                      <option value="static">⏸️ Hiển Thị Tĩnh (Static Full)</option>
                    </select>
                  </div>

                  {/* Live Style Preview Strip */}
                  {scene.dialogue && (
                    <div className="col-span-1 sm:col-span-2 pt-2 border-t border-neutral-800/80 flex flex-col gap-1">
                      <span className="text-[10px] text-neutral-400 font-mono">
                        Xem trước phụ đề chữ trắng basic:
                      </span>
                      <div className="p-3 rounded-lg text-center bg-black/60 border border-neutral-900">
                        <span
                          className="text-white text-sm md:text-base font-normal tracking-wide select-none leading-relaxed"
                          style={{
                            fontFamily:
                              "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                            textShadow:
                              "0 1px 2px #000000, 0 0 4px #000000, 0 0 8px rgba(0,0,0,0.95)",
                          }}
                        >
                          "{scene.dialogue}"
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <SceneSoundPanel scene={scene} onChangeScene={onChangeScene} onUseMusicForWholeFilm={onUseMusicForWholeFilm} />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  Ghi Chú Đạo Diễn / Diễn Biến Cảnh:
                </label>
                <textarea
                  value={scene.narrative_note || ""}
                  onChange={(e) => onChangeScene({ ...scene, narrative_note: e.target.value })}
                  rows={3}
                  placeholder="Ghi chú bối cảnh và cảm xúc nhân vật..."
                  className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600 resize-none"
                />
              </div>

              {/* JSON Import Shortcut */}
              <div className="mt-2 bg-gradient-to-br from-purple-950/40 via-red-950/30 to-black border border-purple-800/60 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-purple-950/20">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-900/60 border border-purple-500/40 flex items-center justify-center shrink-0 mt-0.5">
                    <Compass className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">
                        Nạp Kịch Bản & Rắc-co Bằng JSON
                      </h4>
                      <span className="text-[10px] bg-purple-900/80 text-purple-200 border border-purple-700/60 px-1.5 py-0.2 rounded font-mono">
                        Bước 0 & Bước 1
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Nạp file JSON Rắc-co (Bước 0) hoặc file JSON Cảnh Quay (Bước 1) để tạo nhanh toàn bộ phim.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAiDirector?.("pre_production")}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-all"
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-300" />
                    <span>Bước 0: JSON Rắc-co</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenAiDirector?.("description_film")}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-to-r from-purple-700 via-pink-700 to-red-700 hover:from-purple-600 hover:via-pink-600 hover:to-red-600 text-white text-xs font-bold shadow-md shadow-purple-950/50 border border-purple-400/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>📥 Bước 1: JSON Cảnh Quay</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
