import { useState, useEffect, useCallback, useRef } from "react";
import type { DirectorSceneScript, FootageConfig, MusicId, ThemeId, SkyPresetId, CharacterBaseId, CostumeId, CharacterFaceId, CharacterPoseId, StructureId } from "./engine/types";
import { DEFAULT_HORROR_SCENES } from "./engine/defaultScenes";
import { carryVoices, copyVoice, splitVoice } from "./engine/ttsService";
import { joinScenes, lookalikes, uniqueIds, type JoinResult } from "./engine/filmAssembly";
import { markByHand } from "./engine/handEdits";
import { importFootage, insertedScene, storyScenes } from "./engine/footage";
import { splitScene } from "./engine/splitScene";
import type { SplitScene } from "./components/studio/SplitPanel";
import type { TakeFootage } from "./components/studio/FootagePanel";
import { useFilm } from "./components/useFilm";
import { listFilms } from "./engine/filmStorage";
import { resetRaccordFilesOnDisk } from "./engine/raccordStorage";
import { FilmLibrary } from "./components/FilmLibrary";
import { FilmBar, type Screen } from "./components/FilmBar";
import { scheduleRealtimeGoogleDocsSync } from "./engine/googleDocsSync";
import {
  DEFAULT_TTS_VOICE,
  getCachedVoiceEntry,
} from "./engine/ttsService";
import { resolveSceneAmbience } from "./engine/AudioSynthesizer";
import { PlayerView } from "./components/PlayerView";
import { EditorView } from "./components/EditorView";
import { SceneStudio } from "./components/studio/SceneStudio";
import { SceneStrip } from "./components/studio/SceneStrip";
import { button } from "./components/studio/ui";
import { useThumbnails } from "./components/studio/useThumbnails";
import { CoverView } from "./components/cover/CoverView";
import { CastView } from "./components/cast/CastView";
import { IntroView } from "./components/intro/IntroView";
import { usedIntro } from "./engine/intro/spec";
import { ExporterView } from "./components/ExporterView";
import { AiDirectorModal, type AiModalMode } from "./components/AiDirectorModal";
import { saveRaccordFilesToDisk } from "./engine/raccordStorage";
import type { LoadedEpisode } from "./engine/readyFilms";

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

const FIRST_PLACEHOLDER = uniqueIds(DEFAULT_HORROR_SCENES);
const PLACEHOLDER = [createTemplateScene(1)];
const NO_SCENES: DirectorSceneScript[] = [];

export function App() {
  const store = useFilm(PLACEHOLDER, FIRST_PLACEHOLDER);
  const { film, setScenes, currentId } = store;
  const scenes = film.scenes;
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<Screen>("player");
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
  const [aiModalMode, setAiModalMode] = useState<AiModalMode>("ready");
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
        message: `Đã nạp audio (${cachedCount}/${storyScenes(scenes).length} cảnh)`,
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

  /** Cảnh do người dùng tự sửa. Chỗ họ đã bỏ thì ghi dấu lại, để công cụ không tự thêm trở lại */
  const handleUpdateCurrentScene = (updated: DirectorSceneScript, label = `Đã sửa cảnh ${safeSceneIndex + 1}`) => {
    setScenes((prev) => {
      const next = [...prev];
      next[safeSceneIndex] = markByHand(prev[safeSceneIndex], updated);
      return next;
    }, { label });
  };

  const handleTravel = useCallback((go: (viewing: number) => number | null) => {
    const index = go(currentSceneIndex);
    if (index !== null) setCurrentSceneIndex(index);
  }, [currentSceneIndex]);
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
        return markByHand(sc, { ...sc, audio: { ambience, ambience_volume, ...sc.audio, music, music_volume: volume } });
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
    setActiveTab("load");
  };

  const showScene = (index: number) => {
    setCurrentSceneIndex(index);
    setActiveTab("player");
  };

  /** Phim khác mở ra thì đứng ở cảnh đầu */
  useEffect(() => {
    setCurrentSceneIndex(0);
  }, [film.id]);

  /** Mở công cụ lên mà chưa có phim nào thì đứng sẵn ở bước nạp phim */
  const started = useRef(false);
  useEffect(() => {
    if (started.current || store.saveState === "loading") return;
    started.current = true;
    if (film.placeholder) setActiveTab("load");
  }, [store.saveState, film.placeholder]);

  /** Thay toàn bộ cảnh của phim đang mở. Cảnh nào lời kể không đổi thì giữ giọng */
  const handleReplaceFilm = (newScenes: DirectorSceneScript[]) => {
    if (newScenes.length === 0) return;
    const named = uniqueIds(newScenes);
    setScenes((prev) => carryVoices(prev, named), { label: "Đã thay cảnh cả phim", loaded: true });
    showScene(0);
  };

  /** Phim đang mở được lưu lại, các cảnh này thành một phim mới dùng cùng rắc-co */
  const handleApplyAsNewFilm = async (newScenes: DirectorSceneScript[]) => {
    if (newScenes.length === 0 || !(await store.newFilm({ keepRaccord: true }))) return false;
    setScenes(newScenes, { label: "Đã nạp phim", loaded: true });
    showScene(0);
    return true;
  };

  /** Một tập có sẵn trong thư mục json/: thành phim mới có đủ rắc-co, kịch bản và cảnh */
  const handleLoadReady = async (name: string, { characters, environments, script, scenes: newScenes }: LoadedEpisode) => {
    if (newScenes.length === 0 || !(await store.newFilm({ name, script, raccord: { characters, environments } }))) return false;
    void saveRaccordFilesToDisk(environments, characters);
    setScenes(newScenes, { label: "Đã nạp phim", loaded: true });
    setCurrentSceneIndex(0);
    return true;
  };

  /** Ghép một lượt Gemini: cảnh đã có thì thay đúng chỗ, cảnh mới thì nối tiếp hoặc chèn vào đoạn bị sót */
  const handleJoinScenes = (newScenes: DirectorSceneScript[], replacing?: ReadonlyMap<string, string>): JoinResult => {
    const joined = joinScenes(film.placeholder ? [] : scenes, newScenes, film.script, replacing);
    setScenes((prev) => carryVoices(film.placeholder ? [] : prev, joined.scenes), { label: joined.added ? "Đã nạp thêm cảnh" : `Đã thay ${joined.replaced} cảnh`, loaded: true });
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
  // Cảnh đã cắt đôi mà nửa sau còn trong phim thì lấy lại bản đầu sẽ thành kể hai lần
  const halved = scenes.some((s) => s.scene_id.startsWith(`${currentScene.scene_id}_cat_`));
  const canRestore = !halved && firstVersion !== null && firstVersion !== currentScene && JSON.stringify(firstVersion) !== JSON.stringify(currentScene);
  const handleRestoreScene = () => {
    if (firstVersion) setScenes((prev) => prev.map((s, i) => (i === safeSceneIndex ? firstVersion : s)), { label: `Đã lấy lại bản đầu của cảnh ${safeSceneIndex + 1}` });
  };

  const handleAddScene = () => {
    const newScene = createTemplateScene(scenes.length + 1);
    const nextIdx = scenes.length;
    setScenes((prev) => [...prev, newScene], { label: "Đã thêm cảnh" });
    setCurrentSceneIndex(nextIdx);
    setActiveTab("editor");
  };

  const readClips = async (files: File[]): Promise<FootageConfig[]> => {
    const clips: FootageConfig[] = [];
    for (const file of files) {
      try {
        clips.push(await importFootage(file));
      } catch (err) {
        throw new Error(`${file.name}: ${err instanceof Error ? err.message : err}`);
      }
    }
    return clips;
  };

  /** Cắt một cảnh thành hai, có video, ảnh thì chèn vào giữa. Hoàn tác một lần là xong cả cụm */
  const handleSplitScene: SplitScene = async (sceneId, cut, files) => {
    const filmId = currentId();
    const added = (await readClips(files)).map(insertedScene);
    if (currentId() !== filmId) return;
    let at = -1;
    setScenes((prev) => {
      at = prev.findIndex((s) => s.scene_id === sceneId);
      const halves = at < 0 ? null : splitScene(prev[at], cut.at, cut.words, `${sceneId}_cat_${Date.now().toString(36).slice(-5)}`);
      if (!halves) return prev;
      const [first, second] = cut.voiceAt === undefined ? halves : splitVoice(...halves, cut.voiceAt);
      return [...prev.slice(0, at), first, ...added, second, ...prev.slice(at + 1)];
    }, { label: added.length ? `Đã cắt cảnh và chèn ${added.length} đoạn vào giữa` : "Đã cắt cảnh thành hai", voices: true });
    if (at >= 0) setCurrentSceneIndex(at + 1);
  };

  /** Chèn video, ảnh sau một cảnh, hoặc thay hình của chính cảnh đó. Đọc file mất vài giây nên tìm lại cảnh theo mã */
  const handleTakeFootage: TakeFootage = async (sceneId, files, how) => {
    const filmId = currentId();
    const clips = await readClips(how === "insert" ? files : files.slice(0, 1));
    if (currentId() !== filmId) return;
    if (how === "replace") {
      setScenes((prev) => prev.map((s) => {
        if (s.scene_id !== sceneId) return s;
        // Đoạn chèn đổi sang file khác thì dài theo file mới
        if (s.footage?.inserted) return { ...insertedScene(clips[0]), scene_id: s.scene_id };
        return { ...s, footage: { ...clips[0], ...(s.footage && { sound: s.footage.sound, fit: s.footage.fit }) } };
      }), { label: "Đã thay hình bằng file của bạn" });
      return;
    }
    const added = clips.map(insertedScene);
    setScenes((prev) => {
      // Phim chưa có cảnh nào thì cảnh mẫu nhường chỗ
      if (film.placeholder) return added;
      const at = prev.findIndex((s) => s.scene_id === sceneId) + 1 || prev.length;
      return [...prev.slice(0, at), ...added, ...prev.slice(at)];
    }, { label: added.length > 1 ? `Đã chèn ${added.length} đoạn` : "Đã chèn đoạn của bạn" });
    setCurrentSceneIndex(film.placeholder ? 0 : scenes.findIndex((s) => s.scene_id === sceneId) + 1);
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

  const handleMoveScene = (from: number, to: number) => {
    if (to < 0 || to >= scenes.length) return;
    setScenes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    }, { label: `Đã dời cảnh ${from + 1} thành cảnh ${to + 1}` });
    setCurrentSceneIndex(to);
  };

  const handleImportScene = (newScene: DirectorSceneScript) => {
    const [like] = lookalikes(film.placeholder ? [] : scenes, [newScene]);
    const replace = like && window.confirm(`Cảnh này ${like.by === "id" ? "trùng mã" : "trùng lời kể"} với cảnh ${like.at + 1} trong phim.\n\nBấm OK để thay cảnh ${like.at + 1}. Bấm Huỷ để thêm thành cảnh mới.`);
    handleJoinScenes([newScene], replace ? new Map([[newScene.scene_id, scenes[like.at].scene_id]]) : undefined);
    setActiveTab("player");
  };

  const handleNewFilm = async () => {
    if (!(await store.newFilm())) return;
    handleOpenAiDirector("ready");
    setIsLibraryOpen(false);
  };

  /** Xoá thật phim đang mở và hai file rắc-co trong raccord_exports, rồi bắt đầu lại từ phim trống */
  const [resets, setResets] = useState(0);
  const resetting = useRef(false);
  const handleReset = async () => {
    if (resetting.current) return;
    resetting.current = true;
    try {
      const videos = (await listFilms()).films.find((f) => f.id === currentId())?.videos ?? [];
      const what = film.placeholder && !film.raccord.characters.length && !film.raccord.environments.length && !film.script.trim() && !film.thumbnails.length && !film.intros.length
        ? "Phim đang mở là phim trống."
        : `Sẽ xoá hẳn phim "${film.name}": ${film.placeholder ? 0 : scenes.length} cảnh, rắc-co, kịch bản, giọng đọc, ảnh bìa và intro.`;
      if (!window.confirm([
        what,
        ...(videos.length ? [`Xoá cả ${videos.length} video đã xuất nằm trong Kho phim:\n${videos.map((v) => `- ${v}`).join("\n")}\nMuốn giữ thì chép video ra chỗ khác trước.`] : []),
        "Xoá 2 file rắc-co trong thư mục raccord_exports.",
        "Các phim khác trong Kho phim giữ nguyên. Xoá rồi không lấy lại được. Bạn chắc chắn muốn xoá?",
      ].join("\n\n"))) return;
      await store.eraseFilm();
      setResets((n) => n + 1);
      handleOpenAiDirector("pre_production");
      const files = await resetRaccordFilesOnDisk();
      if (!files.ok) window.alert(`Đã xoá phim, nhưng chưa xoá được file rắc-co trong raccord_exports: ${files.error}`);
    } catch (err) {
      window.alert(`Chưa reset xong: ${err instanceof Error ? err.message : err}`);
    } finally {
      resetting.current = false;
    }
  };

  // Bảng đầy đủ chỉ sửa được cảnh vẽ
  const inFullPanel = activeTab === "editor" && fullPanel && !currentScene.footage;
  const inStudio = activeTab === "editor" && !inFullPanel;
  const picture = useThumbnails(scenes, !inFullPanel);
  const showTab = (tab: Screen) => {
    // Mới có rắc-co mà chưa có cảnh là đang nạp tay dở dang. Còn lại thì mở danh sách phim có sẵn
    if (tab === "load") setAiModalMode(film.placeholder && (film.raccord.characters.length || film.raccord.environments.length) ? "description_film" : "ready");
    setActiveTab(tab);
    setFullPanel(false);
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-ground text-ink text-sm font-sans">
      <FilmBar
        store={store} screen={activeTab} onScreen={showTab} onOpenLibrary={() => setIsLibraryOpen(true)} onNewFilm={() => void handleNewFilm()} onReset={() => void handleReset()}
        onUndo={() => handleTravel(store.undo)} onRedo={() => handleTravel(store.redo)}
      />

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
          onTakeFootage={handleTakeFootage}
          onSplitScene={handleSplitScene}
          onDuplicateScene={handleDuplicateCurrentScene}
          onDeleteScene={handleDeleteCurrentScene}
          onMoveScene={handleMoveScene}
          onOpenFullPanel={() => setFullPanel(true)}
          showVignette={showVignette}
        />
      )}

        {activeTab === "player" && (
          <PlayerView
            key={film.id}
            scenes={scenes}
            currentSceneIndex={safeSceneIndex}
            onSelectScene={setCurrentSceneIndex}
            showGizmo={showGizmo}
            onToggleGizmo={() => setShowGizmo(!showGizmo)}
            showVignette={showVignette}
            onToggleVignette={handleToggleVignette}
            onDisableAllShake={handleDisableAllShake}
            ttsStatus={ttsStatus}
            onUpdateScenes={(voiced) => handleVoiceScenes(film.id, voiced)}
          />
        )}

        {inFullPanel && (
          <div className="flex-1 min-h-0 grid grid-cols-[132px_minmax(0,1fr)]">
          <SceneStrip scenes={scenes} current={safeSceneIndex} onPick={setCurrentSceneIndex} picture={picture} />
          <main className="min-h-0 overflow-y-auto p-4">
          <button type="button" className={`${button} mb-4`} onClick={() => setFullPanel(false)}>Về màn hình Sửa cảnh</button>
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
          </main>
          </div>
        )}

        {activeTab === "cast" && (
          <CastView
            key={film.id}
            filmId={film.id}
            scenes={film.placeholder ? NO_SCENES : scenes}
            characters={film.raccord.characters}
            onChange={store.setCast}
            onOpenScene={(index) => { setCurrentSceneIndex(index); showTab("editor"); }}
            onLoadFilm={() => showTab("load")}
          />
        )}

        {activeTab === "cover" && (
          <CoverView
            key={film.id}
            filmName={film.name}
            script={film.script}
            scenes={film.placeholder ? NO_SCENES : scenes}
            characters={film.raccord.characters}
            currentSceneIndex={safeSceneIndex}
            thumbnails={film.thumbnails}
            onChange={store.setThumbnails}
            onLoadFilm={() => showTab("load")}
          />
        )}

        {activeTab === "intro" && (
          <IntroView
            key={film.id}
            filmName={film.name}
            script={film.script}
            scenes={film.placeholder ? NO_SCENES : scenes}
            characters={film.raccord.characters}
            intros={film.intros}
            onChange={store.setIntros}
            onLoadFilm={() => showTab("load")}
          />
        )}

        {activeTab === "exporter" && (
          <ExporterView
            key={film.id}
            filmName={film.name}
            script={film.script}
            scenes={scenes}
            currentScene={currentScene}
            currentSceneIndex={safeSceneIndex}
            onSelectScene={setCurrentSceneIndex}
            onImportScene={handleImportScene}
            onOpenAiDirector={handleOpenAiDirector}
            onOpenCover={() => showTab("cover")}
            intro={film.placeholder ? undefined : usedIntro(film.intros)}
            characters={film.raccord.characters}
            onOpenIntro={() => showTab("intro")}
            showVignette={showVignette}
            onToggleVignette={handleToggleVignette}
          />
        )}

      <AiDirectorModal
        key={resets}
        isOpen={activeTab === "load"}
        onWatch={() => showScene(safeSceneIndex)}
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
        onLoadReady={handleLoadReady}
        onOpenFilm={async (id) => { if (await store.openFilm(id)) showScene(0); }}
        initialMode={aiModalMode}
      />

      {isLibraryOpen && <FilmLibrary store={store} showVignette={showVignette} onNewFilm={handleNewFilm} onClose={() => setIsLibraryOpen(false)} />}

      {store.saveState === "loading" && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ground/90 text-ink">Đang mở phim và giọng đọc...</div>
      )}
    </div>
  );
}

export default App;
