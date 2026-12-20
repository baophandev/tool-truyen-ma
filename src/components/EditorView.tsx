import React, { useState, useEffect } from "react";
import type {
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
} from "../engine/types";
import { CAMERA_SHOT_PRESETS } from "../engine/cameraUtils";
import { generateTimedSubtitleCues } from "../engine/subtitleUtils";
import { SceneRenderer, type DragSnapMode } from "../engine/SceneRenderer";
import { ALL_SLOTS, GROUND_Y } from "../engine/constants";
import { HELD_ITEM_CATALOG } from "../engine/graphics/HandheldItems";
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
} from "lucide-react";

interface EditorViewProps {
  scene: DirectorSceneScript;
  onChangeScene: (updated: DirectorSceneScript) => void;
  onResetScene: () => void;
  onOpenAiDirector?: (mode?: "description_film" | "environments_manager" | "re_direct_scene" | "full_film" | "append_scene") => void;
  onDisableAllShake?: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  scene,
  onChangeScene,
  onResetScene,
  onOpenAiDirector,
  onDisableAllShake,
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
    const adjustedActors = scene.actors.map((ac) => {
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
    onChangeScene({ ...scene, duration_sec: clamped, actors: adjustedActors });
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
          if (!supportsVerticalOffset(merged.pose) && updatedMotion.targetOffsetY) {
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
      if (!supportsVerticalOffset(merged.pose) && merged.offsetY) {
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
      if (getSlotType(merged.slot) === "ground" && merged.offsetY) {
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
        label: `Công trình #${selectedEntity.index + 1} (${STRUCTURE_RULES[st.asset_id].name})`,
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
      label: `Chi tiết "${DETAIL_RULES[dt.asset_id].name}"`,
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

          <button
            onClick={onResetScene}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-all border border-neutral-700"
            title="Khôi phục cảnh về ban đầu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi Phục Mặc Định</span>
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
                        <option value="outfit_port_guard_windbreaker">Áo gió trực bãi đêm & quần tối màu (outfit_port_guard_windbreaker)</option>
                        <option value="outfit_torn_blue_raincoat">Áo mưa xanh rách một vạt (outfit_torn_blue_raincoat)</option>
                        <option value="outfit_dark_long_raincoat">Áo mưa dài sẫm màu kiểu măng-tô (outfit_dark_long_raincoat)</option>
                        <option value="outfit_senior_customs_suit">Trang phục công vụ cấp cao cố vấn hải quan (outfit_senior_customs_suit)</option>
                        <option value="outfit_grey_tshirt_work_pants">Áo thun xám & quần lao động lái xe ben (outfit_grey_tshirt_work_pants)</option>
                        <option value="outfit_reflective_vest_rain_gear">Áo gile phản quang đội kỹ thuật hiện trường (outfit_reflective_vest_rain_gear)</option>
                        <option value="outfit_mototaxi_jacket_raincoat">Áo khoác/áo mưa sờn bác xe ôm đêm (outfit_mototaxi_jacket_raincoat)</option>
                        <option value="outfit_port_blue_uniform">Đồng phục công nhân cảng xanh dương (outfit_port_blue_uniform)</option>
                        <option value="outfit_dark_inspector_coat">Âu phục/áo khoác tối màu cán bộ thanh tra (outfit_dark_inspector_coat)</option>
                        <option value="outfit_police_rain_uniform">Đồng phục áo mưa chỉ huy tổ khám nghiệm (outfit_police_rain_uniform)</option>
                        <option value="outfit_young_customs_shirt">Áo sơ mi công vụ điều tra viên hải quan (outfit_young_customs_shirt)</option>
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
                        <option value="face_weary_investigator">Gương mặt trầm tĩnh, sắc bén & thiếu ngủ (face_weary_investigator)</option>
                        <option value="face_senior_official_glasses">Gương mặt trung niên đeo kính gọng mảnh (face_senior_official_glasses)</option>
                        <option value="face_hollow_deadpan">Gương mặt thô ráp, ánh mắt rỗng không (face_hollow_deadpan)</option>
                        <option value="face_nervous_young_officer">Gương mặt thanh niên trẻ lo lắng, cảnh giác (face_nervous_young_officer)</option>
                        <option value="face_weathered_middle_aged">Gương mặt trung niên dãi nắng gió (face_weathered_middle_aged)</option>
                        <option value="face_tired_worker">Gương mặt công nhân ca đêm mệt mỏi (face_tired_worker)</option>
                        <option value="face_stern_bureaucratic">Gương mặt thanh tra lạnh lùng nghiêm nghị (face_stern_bureaucratic)</option>
                        <option value="face_obscured_shadow">Gương mặt khuất bóng đen dưới vành ô (face_obscured_shadow)</option>
                        <option value="face_stern_commander">Gương mặt chỉ huy trung niên rắn rỏi, nghiêm nghị (face_stern_commander)</option>
                        <option value="face_shocked_wide">Sửng sốt trợn tròn mắt (face_shocked_wide)</option>
                        <option value="face_suspicious_squint">Nheo mắt nghi ngờ / Dò xét (face_suspicious_squint)</option>
                        <option value="face_smirk_sinister">Cười nhếch mép nham hiểm (face_smirk_sinister)</option>
                        <option value="face_grief_sorrow">Đau khổ / Sầu bi thẫn thờ (face_grief_sorrow)</option>
                        <option value="face_terrified_sweat">Kinh hãi toát mồ hôi lạnh (face_terrified_sweat)</option>
                        <option value="face_whispering_secret">Thì thầm bí mật / Căng thẳng (face_whispering_secret)</option>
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
                          })
                        }
                        className="bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600"
                      >
                        <option value="pose_standing">Đứng quan sát (pose_standing)</option>
                        <option value="pose_sitting">Ngồi ghế / sàn xe (pose_sitting)</option>
                        <option value="pose_sitting_twisted_legs">Ngồi chân xoay ngược lơ lửng (pose_sitting_twisted_legs)</option>
                        <option value="pose_holding">Cầm / Giơ đồ vật phía trước (pose_holding)</option>
                        <option value="pose_pointing">Chỉ tay phía trước (pose_pointing)</option>
                        <option value="pose_covering_face">Ôm mặt / Che mắt kinh hãi (pose_covering_face)</option>
                        <option value="pose_praying">Chắp tay vái lạy / Cầu khẩn (pose_praying)</option>
                        <option value="pose_beckoning">Vẫy tay gọi hồn ma mị (pose_beckoning)</option>
                        <option value="pose_arms_crossed">Khoanh tay trước ngực (pose_arms_crossed)</option>
                        <option value="pose_hand_on_chin">Chống cằm suy tư / Điều tra (pose_hand_on_chin)</option>
                        <option value="pose_hands_in_pockets">Đút tay túi áo / Quần (pose_hands_in_pockets)</option>
                        <option value="pose_defensive_push">Giơ hai tay chắn / Đẩy lùi (pose_defensive_push)</option>
                        <option value="pose_phone_to_ear">Áp tay nghe điện thoại / Bộ đàm (pose_phone_to_ear)</option>
                        <option value="pose_clutching_chest">Ôm ngực hoảng hốt / Đau đớn (pose_clutching_chest)</option>
                        <option value="pose_kneeling">Quỳ gối sụp lạy (pose_kneeling)</option>
                        <option value="pose_running">Chạy trốn hoảng loạn (pose_running)</option>
                        <option value="pose_crouching">Ngồi xổm / Thu mình nấp (pose_crouching)</option>
                        <option value="pose_limping">Bước khập khiễng / Kéo lê chân (pose_limping)</option>
                        <option value="pose_shivering">Run rẩy co ro (pose_shivering)</option>
                        <option value="pose_walking">Bước đi chậm rãi (pose_walking)</option>
                        <option value="pose_floating">Bay lơ lửng dập dềnh (pose_floating)</option>
                        <option value="pose_crawling">Bò trườn rạp sàn góc ngang (pose_crawling)</option>
                        <option value="pose_reaching">Vươn tay bắt hồn (pose_reaching)</option>
                        <option value="pose_hanging">Bị treo lơ lửng rũ đầu (pose_hanging)</option>
                        <option value="pose_lying_down">Nằm ngửa / Co ro trên giường (pose_lying_down)</option>
                      </select>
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

                    {/* Modular Wearable Accessories (Shoulder / Head / Leg) */}
                    <div className="grid grid-cols-1 gap-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-semibold text-neutral-300">Túi / Vai (Shoulder Item):</label>
                        <select
                          value={selectedActor.shoulderItem || "none"}
                          onChange={(e) => updateActor(selectedActor.id, { shoulderItem: e.target.value as ShoulderItemId })}
                          className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                        >
                          <option value="none">Không đeo túi (none)</option>
                          <option value="shoulder_waterproof_crossbody_bag">Túi vải chống thấm đeo chéo ngực (shoulder_waterproof_crossbody_bag)</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-semibold text-neutral-300">Mũ / Đầu (Head Item):</label>
                        <select
                          value={selectedActor.headItem || "none"}
                          onChange={(e) => updateActor(selectedActor.id, { headItem: e.target.value as HeadItemId })}
                          className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                        >
                          <option value="none">Không đội mũ (none)</option>
                          <option value="head_old_helmet">Mũ bảo hiểm cũ tối màu (head_old_helmet)</option>
                          <option value="head_yellow_hardhat">Mũ bảo hộ công nhân cảng màu vàng (head_yellow_hardhat)</option>
                          <option value="head_police_cap">Mũ kê-pi công vụ / chỉ huy khám nghiệm (head_police_cap)</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-semibold text-neutral-300">Giày / Ủng (Leg Item):</label>
                        <select
                          value={selectedActor.legItem || "none"}
                          onChange={(e) => updateActor(selectedActor.id, { legItem: e.target.value as LegItemId })}
                          className="bg-black border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                        >
                          <option value="none">Mặc định (none)</option>
                          <option value="leg_rubber_rain_boots">Ủng cao su đi mưa cảng biển (leg_rubber_rain_boots)</option>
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
                          {supportsVerticalOffset(selectedActor.pose)
                            ? `${selectedActor.offsetY || 0}px`
                            : "Khóa Y=800px (Tiếp đất)"}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={isAirPose(selectedActor.pose) ? -160 : -140}
                        max={isAirPose(selectedActor.pose) ? 180 : 40}
                        step="5"
                        disabled={!supportsVerticalOffset(selectedActor.pose)}
                        value={supportsVerticalOffset(selectedActor.pose) ? selectedActor.offsetY || 0 : 0}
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
                                  const targetY = supportsVerticalOffset(selectedActor.pose)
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
                                    supportsVerticalOffset(selectedActor.pose) ? assigned.offsetY : 0
                                  );
                                }}
                                className="w-full accent-cyan-400"
                              />
                            </div>

                            {supportsVerticalOffset(selectedActor.pose) && (
                              <div className="flex flex-col gap-1">
                                <div className="flex justify-between text-xs text-neutral-300">
                                  <span>Độ cao Y Đích B (Offset):</span>
                                  <span className="font-mono text-cyan-300">
                                    {motion.targetOffsetY || 0}px
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={isAirPose(selectedActor.pose) ? -160 : -140}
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
                                      <option value="pose_running">Chạy trốn (pose_running)</option>
                                      <option value="pose_limping">Khập khiễng / Lê chân (pose_limping)</option>
                                      <option value="pose_kneeling">Quỳ gối (pose_kneeling)</option>
                                      <option value="pose_crouching">Thu mình nấp (pose_crouching)</option>
                                      <option value="pose_sitting">Ngồi (pose_sitting)</option>
                                      <option value="pose_sitting_twisted_legs">Ngồi chân xoay ngược lơ lửng (pose_sitting_twisted_legs)</option>
                                      <option value="pose_holding">Cầm đồ vật giơ trước (pose_holding)</option>
                                      <option value="pose_pointing">Chỉ tay phía trước (pose_pointing)</option>
                                      <option value="pose_covering_face">Ôm mặt kinh hãi (pose_covering_face)</option>
                                      <option value="pose_praying">Chắp tay vái lạy (pose_praying)</option>
                                      <option value="pose_beckoning">Vẫy tay gọi hồn (pose_beckoning)</option>
                                      <option value="pose_arms_crossed">Khoanh tay trước ngực (pose_arms_crossed)</option>
                                      <option value="pose_hand_on_chin">Chống cằm suy tư (pose_hand_on_chin)</option>
                                      <option value="pose_hands_in_pockets">Đút tay túi áo (pose_hands_in_pockets)</option>
                                      <option value="pose_defensive_push">Giơ tay chắn / Đẩy lùi (pose_defensive_push)</option>
                                      <option value="pose_phone_to_ear">Nghe điện thoại / Bộ đàm (pose_phone_to_ear)</option>
                                      <option value="pose_clutching_chest">Ôm ngực hoảng hốt (pose_clutching_chest)</option>
                                      <option value="pose_crawling">Bò trườn (pose_crawling)</option>
                                      <option value="pose_reaching">Vươn vuốt tiến tới (pose_reaching)</option>
                                      <option value="pose_shivering">Run rẩy tiến bước (pose_shivering)</option>
                                      <option value="pose_standing">Trượt giữ nguyên dáng (pose_standing)</option>
                                      <option value="pose_lying_down">Nằm ngửa / Nằm cứng đờ (pose_lying_down)</option>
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
                        <option value="structure_guard_desk_monitors">Bàn trực gỗ & dãy màn hình CCTV cũ (structure_guard_desk_monitors)</option>
                        <option value="structure_shack_iron_door_locker">Cửa sắt chòi trực & tủ sắt hồ sơ khóa (structure_shack_iron_door_locker)</option>
                        <option value="structure_shack_window_blue_curtain">Cửa sổ kính chòi trực kèm rèm vải xanh dày (structure_shack_window_blue_curtain)</option>
                        <option value="structure_container_stack_wall">Chồng container rỉ sét 4-5 tầng (structure_container_stack_wall)</option>
                        <option value="structure_shipping_container_bn8402">Thùng container thép xanh xám BN 8402 (structure_shipping_container_bn8402)</option>
                        <option value="structure_barbed_wire_fence_gate">Hàng rào thép gai & cổng phụ hàn xích khóa (structure_barbed_wire_fence_gate)</option>
                        <option value="structure_container_heavy_doors">Cửa sắt đôi khoang container nhìn từ bên trong (structure_container_heavy_doors)</option>
                        <option value="structure_container_back_wall_tarp">Vách trong container, bạt đen rách & mũi tên phấn (structure_container_back_wall_tarp)</option>
                        <option value="structure_official_office_desk">Bàn làm việc gỗ lớn cố vấn hải quan (structure_official_office_desk)</option>
                        <option value="structure_metal_filing_cabinet">Tủ sắt tài liệu hải quan cao (structure_metal_filing_cabinet)</option>
                        <option value="structure_office_swivel_chair">Ghế xoay văn phòng cũ (structure_office_swivel_chair)</option>
                        <option value="structure_tilted_tin_fence">Hàng rào tôn công nghiệp xiêu vẹo (structure_tilted_tin_fence)</option>
                        <option value="structure_old_motorbike">Xe máy cũ bật đèn pha vàng đục (structure_old_motorbike)</option>
                        <option value="structure_overpass_pillar_crashed_truck">Trụ bê tông cầu vượt & xe tải trắng bẹp dúm (structure_overpass_pillar_crashed_truck)</option>
                        <option value="structure_dumped_sand_truck">Xe ben chở cát móp đầu bật đèn pha (structure_dumped_sand_truck)</option>
                        <option value="structure_iron_bridge_railing_alley">Lan can cầu sắt & hẻm tối chân kè (structure_iron_bridge_railing_alley)</option>
                        <option value="structure_port_iron_gate_padlock">Cổng sắt lớn Bãi Bảy treo ổ khóa đồng (structure_port_iron_gate_padlock)</option>
                        <option value="structure_scrapyard_container_welding">Thùng container xanh xám bị cắt bốn góc (structure_scrapyard_container_welding)</option>
                        <option value="structure_guard_shack_exterior">Mặt ngoài chòi trực mái tôn cảng biển có hiên nhỏ (structure_guard_shack_exterior)</option>
                        <option value="structure_dark_sedan_car">Xe ô tô con tối màu bí ẩn đỗ ven đường (structure_dark_sedan_car)</option>
                        <option value="structure_ambulance_van">Xe cứu thương đỗ xa dưới cầu vượt (structure_ambulance_van)</option>
                        <option value="structure_forklift_silhouette">Xe nâng hàng công nghiệp tối màu (structure_forklift_silhouette)</option>
                        <option value="table_shack_wooden_desk">Góc mặt bàn gỗ cũ chòi trực Bãi Bảy (table_shack_wooden_desk)</option>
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
                      {DETAIL_RULES[dt.asset_id].name} ({dt.slot})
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
                    + {DETAIL_RULES[did].name}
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
                                    offsetY: 0,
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
                            : "Khóa Y=800px (Tiếp đất)"}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-160"
                        max="180"
                        step="5"
                        disabled={getSlotType(selectedDetail.slot) === "ground"}
                        value={getSlotType(selectedDetail.slot) === "air" ? selectedDetail.offsetY || 0 : 0}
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
                            📍 {env.name} ({env.theme} | {env.lighting.sky_preset})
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
                      <option value="theme_port_guard_shack">Không gian trong chòi trực mái tôn cảng biển (theme_port_guard_shack)</option>
                      <option value="theme_seaport_container_yard">Bãi container cảng biển đêm mưa (theme_seaport_container_yard)</option>
                      <option value="theme_container_interior">Bên trong khoang container thép tối (theme_container_interior)</option>
                      <option value="theme_seaport_canal_road">Đường công vụ ven kênh cảng đêm mưa (theme_seaport_canal_road)</option>
                      <option value="theme_overpass_highway_night">Gầm cầu vượt đại lộ cảng đêm mưa (theme_overpass_highway_night)</option>
                      <option value="theme_scrapyard_industrial">Bãi phế liệu sắt thép ngoại ô (theme_scrapyard_industrial)</option>
                      <option value="theme_customs_office_interior">Không gian văn phòng cố vấn hải quan cấp cao (theme_customs_office_interior)</option>
                    </select>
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
                    <option value="flickering_fluorescent">Đèn Tuýp Huỳnh Quang Chập Chờn (flickering_fluorescent - Bệnh viện, siêu thị)</option>
                    <option value="dim_indoor_night">Ánh Vàng Đêm Mờ Ảo (dim_indoor_night - Khách sạn, nhà hàng)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-4 bg-black/40 border border-neutral-800/80 p-4 rounded-xl">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-neutral-300">
                    <span>Mật độ sương mù (Fog Density):</span>
                    <span className="font-mono text-cyan-400">{scene.lighting.fog_density.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={scene.lighting.fog_density}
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
                      <option value="follow_actor">Bám Theo Nhân Vật Di Chuyển</option>
                      <option value="dutch_roll">Xoay Nghiêng Ống Kính Dần (Dutch Roll)</option>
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
                            value={kf.target_actor_id || ""}
                            onChange={(e) =>
                              updateKf({
                                target_actor_id: e.target.value || undefined,
                              })
                            }
                            className="bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-neutral-200"
                          >
                            <option value="">Toàn cảnh / Tâm</option>
                            {scene.actors.map((a) => (
                              <option key={a.id} value={a.id}>
                                Bám: {a.id}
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

              {/* AI Direct Description Action & Environment Library */}
              <div className="mt-2 bg-gradient-to-br from-purple-950/40 via-red-950/30 to-black border border-purple-800/60 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-purple-950/20">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-900/60 border border-purple-500/40 flex items-center justify-center shrink-0 mt-0.5">
                    <Compass className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">
                        Cỗ Máy Tạo Video 2D Theo Mô Tả Trực Tiếp (Gemini)
                      </h4>
                      <span className="text-[10px] bg-purple-900/80 text-purple-200 border border-purple-700/60 px-1.5 py-0.2 rounded font-mono">
                        Khóa Bối Cảnh
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Mô tả trực tiếp nhân vật làm gì trong scene (vd: "Cho lữ khách cầm đèn bão chạy hoảng loạn từ trái sang phải, bóng ma bay phía sau") để AI bố trí ngay!
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAiDirector?.("environments_manager")}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-all"
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-300" />
                    <span>Thư Viện Bối Cảnh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenAiDirector?.("re_direct_scene")}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-gradient-to-r from-purple-700 via-pink-700 to-red-700 hover:from-purple-600 hover:via-pink-600 hover:to-red-600 text-white text-xs font-bold shadow-md shadow-purple-950/50 border border-purple-400/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>✨ AI Bố Trí Cảnh Này</span>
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
