import { useState, useEffect, useCallback } from "react";
import type { DirectorSceneScript, MusicId, ThemeId, SkyPresetId, CharacterBaseId, CostumeId, CharacterFaceId, CharacterPoseId, StructureId } from "./engine/types";
import { DEFAULT_HORROR_SCENES } from "./engine/defaultScenes";
import { carryVoices, copyVoice } from "./engine/ttsService";
import { joinScenes, uniqueIds, type JoinResult } from "./engine/filmAssembly";
import { useFilm } from "./components/useFilm";
import { FilmLibrary } from "./components/FilmLibrary";
import { FilmBar } from "./components/FilmBar";
import { scheduleRealtimeGoogleDocsSync } from "./engine/googleDocsSync";
import {
  DEFAULT_TTS_VOICE,
  getCachedVoiceEntry,
} from "./engine/ttsService";
import { resolveSceneAmbience } from "./engine/AudioSynthesizer";
import { PlayerView } from "./components/PlayerView";
import { EditorView } from "./components/EditorView";
import { SceneStudio } from "./components/studio/SceneStudio";
import { ExporterView } from "./components/ExporterView";
import { AiDirectorModal, type AiModalMode } from "./components/AiDirectorModal";
import {
  Film,
  Sliders,
  Download,
  Skull,
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Compass,
  FolderOpen,
  FilePlus2,
} from "lucide-react";

type ActiveTab = "player" | "editor" | "exporter";

function createTemplateScene(sceneNumber: number): DirectorSceneScript {
  const presets: Array<{
    theme: ThemeId;
    sky: SkyPresetId;
    structure: StructureId;
    structSlot: "far_left" | "center" | "far_right";
    base: CharacterBaseId;
    costume: CostumeId;
    face: CharacterFaceId;
    pose: CharacterPoseId;
  }> = [
    {
      theme: "rural_graveyard",
      sky: "foggy_night",
      structure: "ancient_tomb",
      structSlot: "center",
      base: "female_adult",
      costume: "outfit_flowing_ao_dai",
      face: "face_creepy_smile",
      pose: "pose_standing",
    },
    {
      theme: "abandoned_village",
      sky: "stormy_dark",
      structure: "dilapidated_hut",
      structSlot: "far_left",
      base: "creepy_child",
      costume: "outfit_child_pajamas",
      face: "face_faceless",
      pose: "pose_shivering",
    },
    {
      theme: "cursed_swamp",
      sky: "eclipse_abyss",
      structure: "creepy_well",
      structSlot: "center",
      base: "jiangshi_corpse",
      costume: "outfit_mandarin_court",
      face: "face_talisman_covered",
      pose: "pose_reaching",
    },
  ];

  const pick = presets[(sceneNumber - 1) % presets.length];
  return {
    scene_id: `scene_${String(sceneNumber).padStart(2, "0")}_${Date.now().toString().slice(-4)}`,
    title: `Cảnh ${sceneNumber}: Khung Hình Mới`,
    duration_sec: 6,
    theme: pick.theme,
    lighting: {
      sky_preset: pick.sky,
      fog_density: 0.65,
      thunder_flash: false,
    },
    environment_items: [
      {
        asset_id: pick.structure,
        slot: pick.structSlot,
        scale: 1,
      },
    ],
    actors: [
      {
        id: `actor_${sceneNumber}_1`,
        base: pick.base,
        costume: pick.costume,
        face: pick.face,
        pose: pick.pose,
        facing: "right",
        slot: "mid_left",
        scale: 1,
      },
    ],
    details: [],
    dialogue: `Cảnh ${sceneNumber}... Một bóng đen mới xuất hiện trong sương mù.`,
    narrative_note: "",
  };
}

const studioButton = "min-h-9 px-3 py-1.5 rounded-lg bg-[#262c30] hover:bg-[#323a3f] border border-[#3b4449] text-[#eef1f2] text-[13px]";
const FIRST_PLACEHOLDER = uniqueIds(DEFAULT_HORROR_SCENES);
const PLACEHOLDER = [createTemplateScene(1)];

export function App() {
  const store = useFilm(PLACEHOLDER, FIRST_PLACEHOLDER);
  const { film, setScenes, currentId } = store;
  const scenes = film.scenes;
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("player");
  /** Bảng đầy đủ kiểu cũ thay cho màn hình Sửa cảnh, cho những thứ hiếm khi dùng */
  const [fullPanel, setFullPanel] = useState<boolean>(false);
  const [currentSceneIndex, setCurrentSceneIndex] = useState<number>(0);
  const [showGizmo, setShowGizmo] = useState<boolean>(false);
  const [showVignette, setShowVignette] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("limbo_show_vignette");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [aiModalMode, setAiModalMode] = useState<AiModalMode>("pre_production");
  const [ttsStatus, setTtsStatus] = useState<{
    state: "idle" | "dubbing" | "ready" | "error";
    message: string;
  }>({ state: "idle", message: "" });

  // Reflect local uploaded voiceover status without calling external TTS API
  useEffect(() => {
    const cachedCount = scenes.filter((sc) =>
      Boolean(getCachedVoiceEntry(sc, DEFAULT_TTS_VOICE))
    ).length;
    if (cachedCount > 0) {
      setTtsStatus({
        state: "ready",
        message: `Đã nạp audio (${cachedCount}/${scenes.length} cảnh)`,
      });
    } else {
      setTtsStatus({ state: "idle", message: "" });
    }
  }, [scenes]);

  // Global real-time Google Docs sync listener for Environment/Character records & new projects
  useEffect(() => {
    const handleRecordsUpdated = (e: Event) => {
      const reason = (e as CustomEvent<{ reason?: string }>).detail?.reason || "Cập nhật record dự án";
      scheduleRealtimeGoogleDocsSync(reason);
    };
    window.addEventListener("limbo-records-updated", handleRecordsUpdated);
    return () => window.removeEventListener("limbo-records-updated", handleRecordsUpdated);
  }, []);

  const handleToggleVignette = () => {
    setShowVignette((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("limbo_show_vignette", String(next));
      } catch {
        // safe catch
      }
      return next;
    });
  };

  const safeSceneIndex = Math.min(currentSceneIndex, Math.max(0, scenes.length - 1));
  const currentScene = scenes[safeSceneIndex] || scenes[0];

  useEffect(() => {
    if (safeSceneIndex !== currentSceneIndex) {
      setCurrentSceneIndex(safeSceneIndex);
    }
  }, [safeSceneIndex, currentSceneIndex]);

  const handleUpdateCurrentScene = (updated: DirectorSceneScript, label = `Đã sửa cảnh ${safeSceneIndex + 1}`) => {
    setScenes((prev) => {
      const next = [...prev];
      next[safeSceneIndex] = updated;
      return next;
    }, { label });
  };

  const handleTravel = useCallback((go: () => number | null) => {
    const index = go();
    if (index !== null) setCurrentSceneIndex(index);
  }, []);
  // Ctrl+Z, Ctrl+Y. Đang gõ chữ thì để ô chữ tự hoàn tác
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!(e.ctrlKey || e.metaKey) || e.altKey || (key !== "z" && key !== "y")) return;
      const el = e.target as HTMLElement;
      if (el.isContentEditable || el.tagName === "TEXTAREA" || (el instanceof HTMLInputElement && !["range", "checkbox", "button"].includes(el.type))) return;
      e.preventDefault();
      handleTravel(key === "y" || e.shiftKey ? store.redo : store.undo);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleTravel, store.redo, store.undo]);

  const handleUseMusicForWholeFilm = (music: MusicId, volume: number) => {
    setScenes((prev) =>
      prev.map((sc) => {
        const { ambience, volume: ambience_volume } = resolveSceneAmbience(sc);
        return { ...sc, audio: { ambience, ambience_volume, ...sc.audio, music, music_volume: volume } };
      }),
      { label: "Đã đổi nhạc cả phim" }
    );
  };

  const handleDisableAllShake = () => {
    setScenes((prev) =>
      prev.map((sc) => ({
        ...sc,
        camera: sc.camera
          ? {
              ...sc.camera,
              shake: "none",
              ...(sc.camera.keyframes
                ? {
                    keyframes: sc.camera.keyframes.map((kf) => ({
                      ...kf,
                      shake: "none",
                    })),
                  }
                : {}),
            }
          : undefined,
      })),
      { label: "Đã tắt rung cả phim" }
    );
  };

  const handleOpenAiDirector = (mode: AiModalMode = "description_film") => {
    setAiModalMode(mode);
    setIsAiModalOpen(true);
  };

  const showScene = (index: number) => {
    setCurrentSceneIndex(index);
    setActiveTab("player");
  };

  /** Phim khác mở ra thì đứng ở cảnh đầu */
  useEffect(() => {
    setCurrentSceneIndex(0);
  }, [film.id]);

  /** Thay toàn bộ cảnh của phim đang mở. Cảnh nào lời kể không đổi thì giữ giọng */
  const handleReplaceFilm = (newScenes: DirectorSceneScript[]) => {
    if (newScenes.length === 0) return;
    const named = uniqueIds(newScenes);
    setScenes((prev) => carryVoices(prev, named), { label: "Đã thay cảnh cả phim", loaded: true });
    showScene(0);
    setIsAiModalOpen(false);
  };

  /** Phim đang mở được lưu lại, các cảnh này thành một phim mới dùng cùng rắc-co */
  const handleApplyAsNewFilm = async (newScenes: DirectorSceneScript[]) => {
    if (newScenes.length === 0 || !(await store.newFilm({ keepRaccord: true }))) return false;
    setScenes(newScenes, { label: "Đã nạp phim", loaded: true });
    showScene(0);
    setIsAiModalOpen(false);
    return true;
  };

  /** Ghép một lượt Gemini: cảnh đã có thì thay đúng chỗ, cảnh mới thì nối tiếp hoặc chèn vào đoạn bị sót */
  const handleJoinScenes = (newScenes: DirectorSceneScript[]): JoinResult => {
    const joined = joinScenes(film.placeholder ? [] : scenes, newScenes, film.script);
    setScenes((prev) => carryVoices(film.placeholder ? [] : prev, joined.scenes), { label: "Đã nạp thêm cảnh", loaded: true });
    setCurrentSceneIndex(joined.firstIndex);
    return joined;
  };

  // Giọng xử lý mất vài phút. Lúc xong, phim có thể đã thêm cảnh hoặc đã đổi sang phim khác
  const handleVoiceScenes = useCallback((filmId: string, voiced: DirectorSceneScript[]) => {
    if (currentId() !== filmId) return;
    const byId = new Map(voiced.map((s) => [s.scene_id, s]));
    setScenes((prev) => prev.map((s) => byId.get(s.scene_id) ?? s), { resetHistory: true });
  }, [currentId, setScenes]);

  /** Bản đầu của cảnh đang mở. null khi cảnh không đến từ JSON, hoặc chưa sửa gì */
  const firstVersion = store.originalOf(currentScene);
  const canRestore = firstVersion !== null && firstVersion !== currentScene && JSON.stringify(firstVersion) !== JSON.stringify(currentScene);
  const handleRestoreScene = () => {
    if (firstVersion) handleUpdateCurrentScene(firstVersion, `Đã lấy lại bản đầu của cảnh ${safeSceneIndex + 1}`);
  };

  const handleAddScene = () => {
    const newScene = createTemplateScene(scenes.length + 1);
    const nextIdx = scenes.length;
    setScenes((prev) => [...prev, newScene], { label: "Đã thêm cảnh" });
    setCurrentSceneIndex(nextIdx);
    setActiveTab("editor");
  };

  const handleDuplicateCurrentScene = () => {
    const cloned: DirectorSceneScript = JSON.parse(JSON.stringify(currentScene));
    cloned.scene_id = `${currentScene.scene_id}_copy_${Date.now().toString().slice(-4)}`;
    copyVoice(currentScene.scene_id, cloned.scene_id);
    cloned.title = `${currentScene.title || `Cảnh ${safeSceneIndex + 1}`} (Bản sao)`;
    const insertAt = safeSceneIndex + 1;
    setScenes((prev) => [
      ...prev.slice(0, insertAt),
      cloned,
      ...prev.slice(insertAt),
    ], { label: `Đã nhân bản cảnh ${safeSceneIndex + 1}` });
    setCurrentSceneIndex(insertAt);
    setActiveTab("editor");
  };

  const handleDeleteCurrentScene = () => {
    if (scenes.length <= 1) return;
    setScenes((prev) => prev.filter((_, idx) => idx !== safeSceneIndex), { label: `Đã xoá cảnh ${safeSceneIndex + 1}` });
    setCurrentSceneIndex((prevIdx) => Math.max(0, Math.min(prevIdx, scenes.length - 2)));
  };

  const handleMoveCurrentScene = (direction: -1 | 1) => {
    const targetIdx = safeSceneIndex + direction;
    if (targetIdx < 0 || targetIdx >= scenes.length) return;
    setScenes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(safeSceneIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    }, { label: `Đã dời cảnh ${safeSceneIndex + 1}` });
    setCurrentSceneIndex(targetIdx);
  };

  const handleImportScene = (newScene: DirectorSceneScript) => {
    handleJoinScenes([newScene]);
    setActiveTab("player");
  };

  const handleNewFilm = async () => {
    if (!(await store.newFilm())) return;
    setActiveTab("player");
    setIsLibraryOpen(false);
  };

  const inStudio = activeTab === "editor" && !fullPanel;
  const showTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setFullPanel(false);
  };
  const totalFilmDuration = scenes.reduce((sum, s) => sum + (s.duration_sec || 6), 0);

  return (
    <div className={`text-neutral-200 flex flex-col font-sans selection:bg-red-800 selection:text-white ${inStudio ? "h-screen overflow-hidden bg-[#15181a]" : "min-h-screen bg-[#07080c] pb-16"}`}>
      {!inStudio && (
        <>
      {/* HEADER / NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-[#090b12]/90 backdrop-blur-md border-b border-neutral-800/80 px-4 md:px-8 py-3.5 transition-all">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-red-950 flex items-center justify-center border border-red-600/40 shadow-lg shadow-red-950/60">
              <Skull className="w-5 h-5 text-red-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white m-0">
                  LIMBO ENGINE 2D
                </h1>
                <span className="text-[10px] bg-red-950 text-red-400 font-mono px-2 py-0.5 rounded border border-red-800/50">
                  PURE CODE SVG
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 tracking-wide">
                Hệ Thống Đồ Họa & Router Layout Hoạt Hình Kinh Dị Bóng Đen
              </p>
            </div>
          </div>

          {/* Quick AI Director Launcher & Tab Navigation */}
          <div className="flex flex-wrap items-center gap-3">
            {ttsStatus.state !== "idle" && (
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium border ${
                  ttsStatus.state === "dubbing"
                    ? "bg-amber-950/60 text-amber-300 border-amber-700/60 animate-pulse"
                    : ttsStatus.state === "ready"
                      ? "bg-emerald-950/60 text-emerald-300 border-emerald-700/50"
                      : "bg-red-950/60 text-red-300 border-red-700/60"
                }`}
                title={ttsStatus.message}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    ttsStatus.state === "dubbing"
                      ? "bg-amber-400"
                      : ttsStatus.state === "ready"
                        ? "bg-emerald-400"
                        : "bg-red-400"
                  }`}
                />
                <span className="max-w-[220px] truncate">{ttsStatus.message}</span>
              </div>
            )}

            <button
              onClick={() => handleOpenAiDirector("pre_production")}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-600 via-amber-600 to-purple-600 hover:from-red-500 hover:via-amber-500 hover:to-purple-500 text-white shadow-lg shadow-red-950/50 border border-amber-400/40 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
              title="Nạp file JSON Rắc-co (Bước 0) và JSON Cảnh Quay (Bước 1)"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              <span>📥 Nạp JSON Phim (Bước 0 & 1)</span>
            </button>

            <button
              onClick={() => setIsLibraryOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-neutral-900/90 hover:bg-neutral-800 text-amber-200 border border-amber-800/60 transition-all"
              title="Mở phim khác, nhân bản, xoá, hoặc xuất nhiều phim liền một lúc"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Kho Phim</span>
            </button>

            {/* Tab Navigation Switches */}
            <nav className="flex items-center bg-black/60 p-1.5 rounded-xl border border-neutral-800/80">
              {/* Tab 1: Xem Phim */}
              <button
                onClick={() => showTab("player")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === "player"
                    ? "bg-red-700 text-white shadow-lg shadow-red-950/50"
                    : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50"
                }`}
              >
                <Film className="w-4 h-4" />
                <span>1. Xem Đoạn Phim</span>
              </button>

              {/* Tab 2: Điều Chỉnh Cảnh Vật */}
              <button
                onClick={() => showTab("editor")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === "editor"
                    ? "bg-red-700 text-white shadow-lg shadow-red-950/50"
                    : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50"
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>2. Sửa Cảnh</span>
              </button>

              {/* Tab 3: Xuất Phim */}
              <button
                onClick={() => showTab("exporter")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === "exporter"
                    ? "bg-red-700 text-white shadow-lg shadow-red-950/50"
                    : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50"
                }`}
              >
                <Download className="w-4 h-4" />
                <span>3. Xuất Phim & Video</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* SCENE SEQUENCER BAR (GLOBAL ACROSS ALL TABS) */}
      <div className="border-b border-neutral-800/70 bg-[#080a10]/95 px-4 md:px-8 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider shrink-0 mr-1">
              Chuỗi Cảnh ({scenes.length}):
            </span>

            {scenes.map((sc, idx) => {
              const isActive = idx === safeSceneIndex;
              const dur = sc.duration_sec || 6;
              return (
                <button
                  key={`${sc.scene_id}-${idx}`}
                  onClick={() => setCurrentSceneIndex(idx)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all ${
                    isActive
                      ? "bg-red-800/80 border-red-500 text-white font-semibold shadow-md shadow-red-950/50"
                      : "bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:bg-neutral-800 hover:text-white"
                  }`}
                  title={sc.title || sc.scene_id}
                >
                  <span>Cảnh {idx + 1}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-cyan-300">
                    {dur}s
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    {sc.actors.length}NV
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="flex items-center gap-1 text-[11px] font-mono text-neutral-400 mr-2">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Tổng: {totalFilmDuration.toFixed(1)}s
            </span>

            <button
              onClick={() => handleOpenAiDirector("environments_manager")}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-amber-300 border border-amber-800/60 text-xs font-semibold transition-all shadow"
              title="Mở thư viện các bối cảnh chung dùng lại để áp dụng cho cảnh"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Thư Viện Bối Cảnh</span>
            </button>

            <button
              onClick={() => handleOpenAiDirector("description_film")}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-800 to-red-800 hover:from-purple-700 hover:to-red-700 text-white text-xs font-semibold transition-all shadow border border-purple-500/40"
              title="Tạo phân cảnh video từ mô tả hành động nhân vật"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Tạo Video Theo Mô Tả</span>
            </button>

            <button
              onClick={handleAddScene}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-all shadow"
              title="Tạo một Scene mới với bối cảnh & nhân vật riêng"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Cảnh Mới</span>
            </button>

            <button
              onClick={handleDuplicateCurrentScene}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-xs transition-all"
              title="Nhân bản cảnh hiện tại thành một cảnh tiếp theo"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Nhân bản</span>
            </button>

            <button
              onClick={() => handleMoveCurrentScene(-1)}
              disabled={safeSceneIndex === 0}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-35 text-neutral-300 border border-neutral-700 transition-all"
              title="Đẩy cảnh hiện tại lên trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => handleMoveCurrentScene(1)}
              disabled={safeSceneIndex >= scenes.length - 1}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-35 text-neutral-300 border border-neutral-700 transition-all"
              title="Đẩy cảnh hiện tại ra sau"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleDeleteCurrentScene}
              disabled={scenes.length <= 1}
              className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/80 disabled:opacity-35 text-red-300 border border-red-800/50 transition-all"
              title="Xóa cảnh hiện tại"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-neutral-800 mx-1" />

            <button
              onClick={() => void handleNewFilm()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-xs text-neutral-300 border border-neutral-800 transition-all"
              title="Phim đang mở được lưu trong Kho Phim, rồi mở một phim trống với rắc-co trống"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Phim Mới</span>
            </button>
          </div>
        </div>
      </div>
        </>
      )}

      <FilmBar store={store} onUndo={() => handleTravel(store.undo)} onRedo={() => handleTravel(store.redo)}>
        {inStudio && (
          <nav className="flex items-center gap-1.5" aria-label="Các màn hình">
            <button type="button" className={studioButton} onClick={() => handleOpenAiDirector("pre_production")}>Nạp JSON</button>
            <button type="button" className={studioButton} onClick={() => setIsLibraryOpen(true)}>Kho phim</button>
            <span className="w-px h-6 bg-[#3b4449] mx-1" />
            <button type="button" className={studioButton} onClick={() => showTab("player")}>Xem phim</button>
            <button type="button" aria-current="page" className="min-h-9 px-3 py-1.5 rounded-lg bg-[#eef1f2] text-[#15181a] text-[13px] font-semibold">Sửa cảnh</button>
            <button type="button" className={studioButton} onClick={() => showTab("exporter")}>Xuất phim</button>
          </nav>
        )}
      </FilmBar>

      {inStudio && (
        <SceneStudio
          key={film.id}
          scenes={scenes}
          current={safeSceneIndex}
          onSelectScene={setCurrentSceneIndex}
          onChangeScene={handleUpdateCurrentScene}
          onChangeAll={(change, label) => setScenes(change, { label })}
          onUseMusicForWholeFilm={handleUseMusicForWholeFilm}
          onRestoreScene={canRestore ? handleRestoreScene : undefined}
          onAddScene={handleAddScene}
          onDuplicateScene={handleDuplicateCurrentScene}
          onDeleteScene={handleDeleteCurrentScene}
          onMoveScene={handleMoveCurrentScene}
          onOpenFullPanel={() => setFullPanel(true)}
          showVignette={showVignette}
        />
      )}

      {/* MAIN VIEW CONTAINER */}
      {!inStudio && <main className="flex-1 px-4 md:px-8 py-6 max-w-7xl mx-auto w-full">
        {/* VIEW 1: FILM PLAYER */}
        {activeTab === "player" && (
          <PlayerView
            key={film.id}
            scenes={scenes}
            currentSceneIndex={safeSceneIndex}
            onSelectScene={(idx) => setCurrentSceneIndex(idx)}
            showGizmo={showGizmo}
            onToggleGizmo={() => setShowGizmo(!showGizmo)}
            showVignette={showVignette}
            onToggleVignette={handleToggleVignette}
            onDisableAllShake={handleDisableAllShake}
            ttsStatus={ttsStatus}
            onUpdateScenes={(voiced) => handleVoiceScenes(film.id, voiced)}
          />
        )}

        {/* VIEW 2: SCENE & LAYOUT EDITOR */}
        {activeTab === "editor" && (
          <>
          <button type="button" className={`${studioButton} mb-4`} onClick={() => setFullPanel(false)}>Về màn hình Sửa cảnh</button>
          <EditorView
            key={film.id}
            scene={currentScene}
            onChangeScene={handleUpdateCurrentScene}
            onUseMusicForWholeFilm={handleUseMusicForWholeFilm}
            onRestoreScene={canRestore ? handleRestoreScene : undefined}
            onOpenAiDirector={handleOpenAiDirector}
            onDisableAllShake={handleDisableAllShake}
            showVignette={showVignette}
            onToggleVignette={handleToggleVignette}
          />
          </>
        )}

        {/* VIEW 3: FILM EXPORTER */}
        {activeTab === "exporter" && (
          <ExporterView
            key={film.id}
            filmName={film.name}
            script={film.script}
            scenes={scenes}
            currentScene={currentScene}
            onImportScene={handleImportScene}
            onOpenAiDirector={handleOpenAiDirector}
            showVignette={showVignette}
            onToggleVignette={handleToggleVignette}
          />
        )}
      </main>}

      {/* GEMINI AI DIRECTOR MODAL */}
      <AiDirectorModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        filmId={film.id}
        filmName={film.name}
        filmScenes={film.placeholder ? [] : scenes}
        script={film.script}
        onChangeScript={store.setScript}
        onStartFilm={(name) => store.newFilm({ name })}
        onRenameFilm={store.setName}
        onApplyAsNewFilm={handleApplyAsNewFilm}
        onReplaceFilm={handleReplaceFilm}
        onJoinScenes={handleJoinScenes}
        initialMode={aiModalMode}
      />

      {isLibraryOpen && <FilmLibrary store={store} showVignette={showVignette} onNewFilm={handleNewFilm} onClose={() => setIsLibraryOpen(false)} />}

      {store.saveState === "loading" && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 text-sm text-neutral-200">Đang mở phim và giọng đọc...</div>
      )}

      {/* FOOTER SPECS */}
      {!inStudio && <footer className="mt-auto border-t border-neutral-900 bg-[#06070a] px-6 py-4 text-center text-xs text-neutral-500 font-mono">
        <div className="flex flex-wrap items-center justify-center gap-6">
          <span>Khung hình: 1920x1080 (16:9)</span>
          <span>Trục tiếp đất: Y = 800px [bottom-center]</span>
          <span>100% Thuần SVG / CSS / Web Audio API</span>
          <span>Gemini Director JSON Contract v1.0</span>
        </div>
      </footer>}
    </div>
  );
}

export default App;
