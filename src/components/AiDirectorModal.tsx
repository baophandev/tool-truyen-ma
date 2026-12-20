import React, { useState, useEffect } from "react";
import type {
  DirectorSceneScript,
  NamedEnvironmentPreset,
  NamedCharacterPreset,
  CameraShotType,
} from "../engine/types";
import {
  generateSceneFromDescription,
  generateNamedEnvironmentFromPrompt,
  generateCharacterPresetFromDescription,
  generateProjectRaccordFromBreakdown,
  getStoredApiKey,
  getStoredModel,
  type ProjectRaccordResult,
} from "../engine/geminiDirector";
import { validateDirectorScript } from "../engine/layoutRouter";
import {
  countWords,
} from "../engine/voicePacingUtils";
import {
  loadStoredNamedEnvironments,
  loadDemoNamedEnvironments,
  resetStoredNamedEnvironments,
  addOrUpdateNamedEnvironment,
  deleteNamedEnvironment,
  applyEnvironmentToScene,
  extractEnvironmentFromScene,
  setProjectNamedEnvironments,
  isProjectIsolated,
} from "../engine/environmentPresets";
import {
  loadStoredNamedCharacters,
  loadDemoNamedCharacters,
  resetStoredNamedCharacters,
  addOrUpdateNamedCharacter,
  deleteNamedCharacter,
  extractCharacterFromActor,
  applyCharacterToActor,
  setProjectNamedCharacters,
} from "../engine/characterPresets";
import {
  Sparkles,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  X,
  Sliders,
  Compass,
  BookmarkPlus,
  Trash2,
  Plus,
  Check,
  Copy,
  Camera,
  Users,
  UserPlus,
  UserCheck,
  Clapperboard,
} from "lucide-react";

export type AiModalMode =
  | "pre_production"
  | "description_film"
  | "environments_manager"
  | "characters_manager"
  | "re_direct_scene"
  | "full_film"
  | "append_scene";

interface AiDirectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentScene: DirectorSceneScript;
  currentSceneIndex: number;
  totalScenesCount: number;
  onApplyNewFilm: (newScenes: DirectorSceneScript[]) => void;
  onApplySingleScene: (updatedScene: DirectorSceneScript) => void;
  onAppendScene: (newScene: DirectorSceneScript) => void;
  onAppendScenes?: (newScenes: DirectorSceneScript[]) => void;
  initialMode?: AiModalMode;
}

interface SceneDraftSpec {
  environmentId: string;
  actionDescription: string;
  duration_sec: number;
  title: string;
  dialogue?: string;
  cameraShot?: CameraShotType | "auto";
}

export const AiDirectorModal: React.FC<AiDirectorModalProps> = ({
  isOpen,
  onClose,
  currentScene,
  currentSceneIndex,
  totalScenesCount,
  onApplyNewFilm,
  onApplySingleScene,
  onAppendScenes,
  initialMode = "description_film",
}) => {
  // Map legacy mode names if passed
  const normalizeInitialMode = (
    m: AiModalMode
  ): "pre_production" | "description_film" | "environments_manager" | "characters_manager" | "re_direct_scene" => {
    if (m === "full_film" || m === "append_scene") return "description_film";
    return m;
  };

  const [mode, setMode] = useState<
    "pre_production" | "description_film" | "environments_manager" | "characters_manager" | "re_direct_scene"
  >(() => normalizeInitialMode(initialMode));
  const [apiKey] = useState<string>(getStoredApiKey);
  const [model] = useState<string>(getStoredModel);

  // Environments library state
  const [namedEnvironments, setNamedEnvironments] = useState<NamedEnvironmentPreset[]>(loadStoredNamedEnvironments);

  // Characters / Cast library state (Khóa Rắc-co)
  const [namedCharacters, setNamedCharacters] = useState<NamedCharacterPreset[]>(loadStoredNamedCharacters);
  const [customCharPrompt, setCustomCharPrompt] = useState<string>("");
  const [customCharSaveName, setCustomCharSaveName] = useState<string>("");
  const [selectedActorToSaveIndex, setSelectedActorToSaveIndex] = useState<number>(0);
  const [charSaveSuccess, setCharSaveSuccess] = useState<string | null>(null);

  const [, setSceneCount] = useState<number>(3);
  const [, setSceneDrafts] = useState<SceneDraftSpec[]>([]);
  const [rawStoryInput, setRawStoryInput] = useState<string>("");
  const [, setLastBreakdownStory] = useState<string>("");
  const [breakdownNotice, setBreakdownNotice] = useState<string | null>(null);
  const [, setAssetAudit] = useState<any>(null);

  // Single Scene Action Director state
  const [singleSceneEnvId, setSingleSceneEnvId] = useState<string>(() => {
    const envs = loadStoredNamedEnvironments();
    return envs[0]?.id || "env_graveyard_foggy";
  });
  const [singleSceneAction, setSingleSceneAction] = useState<string>(
    "Cho bóng ma quấn vải liệm bay từ trên cao xuống rượt đuổi lữ khách, lữ khách cầm đèn bão hoảng loạn cắm đầu bỏ chạy."
  );
  const [singleSceneDuration, setSingleSceneDuration] = useState<number>(currentScene.duration_sec || 6);
  const [singleSceneCameraShot, setSingleSceneCameraShot] = useState<CameraShotType | "auto">("auto");

  // New environment creation state
  const [newEnvPrompt, setNewEnvPrompt] = useState<string>(
    "Ngôi miếu hoang cô hồn dưới ánh trăng máu đỏ rực, có lều tranh xiêu vẹo ở bìa trái và bùa vàng treo phấp phới"
  );
  const [customEnvSaveName, setCustomEnvSaveName] = useState<string>("");
  const [envSaveSuccess, setEnvSaveSuccess] = useState<string | null>(null);

  // Loading & Result state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedScenes, setGeneratedScenes] = useState<DirectorSceneScript[] | null>(null);
  const [generatedSingleScene, setGeneratedSingleScene] = useState<DirectorSceneScript[] | null>(null);

  // Pre-production Breakdown state
  const [breakdownInput, setBreakdownInput] = useState<string>("");
  const [isAnalyzingBreakdown, setIsAnalyzingBreakdown] = useState<boolean>(false);
  const [projectRaccordResult, setProjectRaccordResult] = useState<ProjectRaccordResult | null>(null);
  const [preProdNotice, setPreProdNotice] = useState<string | null>(null);

  // Sync mode whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(normalizeInitialMode(initialMode));
      setErrorMessage(null);
      setNamedEnvironments(loadStoredNamedEnvironments());
      setNamedCharacters(loadStoredNamedCharacters());
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // Handle direct JSON import in Tab 1 (no Gemini API key needed)
  const handleImportJsonTab1 = () => {
    const raw = rawStoryInput.trim();
    if (!raw) {
      setErrorMessage("Vui lòng dán JSON kịch bản vào ô nhập liệu trước khi bấm Đọc JSON.");
      return;
    }
    setErrorMessage(null);
    setBreakdownNotice(null);

    try {
      let jsonStr = raw;
      const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/i);
      if (fenceMatch) jsonStr = fenceMatch[1].trim();
      const parsed = JSON.parse(jsonStr);

      const rawList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.scenes)
        ? parsed.scenes
        : Array.isArray(parsed?.drafts)
        ? parsed.drafts
        : [parsed];

      const isFullScript = rawList.some(
        (item: any) => item && typeof item === "object" && (item.theme || item.actors || item.environment_items)
      );

      if (isFullScript) {
        const normalizedScenes: DirectorSceneScript[] = [];
        for (const item of rawList) {
          const res = validateDirectorScript(item);
          if (res.normalized) {
            normalizedScenes.push(res.normalized);
          }
        }
        if (normalizedScenes.length === 0) {
          setErrorMessage("JSON không chứa phân cảnh DirectorSceneScript hợp lệ.");
          return;
        }
        setGeneratedScenes(normalizedScenes);
        setSceneCount(normalizedScenes.length);
        setSceneDrafts(
          normalizedScenes.map((s) => ({
            environmentId: namedEnvironments[0]?.id || "",
            title: s.title || s.scene_id,
            actionDescription: s.narrative_note || s.title || "Cảnh nhập từ JSON",
            dialogue: s.dialogue || "",
            duration_sec: s.duration_sec || 6,
            cameraShot: s.camera?.shot || "auto",
          }))
        );
        setBreakdownNotice(`📥 Đã đọc trực tiếp ${normalizedScenes.length} phân cảnh JSON (không cần API Key)! Xem trước hoặc bấm Áp Dụng ngay bên dưới.`);
      } else {
        const drafts = rawList
          .filter((d: any) => d && typeof d === "object")
          .map((d: any, idx: number) => ({
            environmentId: d.environmentId || namedEnvironments[0]?.id || "",
            title: d.title || `Cảnh ${idx + 1}`,
            actionDescription: d.actionDescription || d.description || d.dialogue || "",
            dialogue: d.dialogue || "",
            duration_sec: Number(d.duration_sec) || 6,
            cameraShot: (d.cameraShot || "auto") as CameraShotType | "auto",
          }));
        if (drafts.length === 0) {
          setErrorMessage("Không tìm thấy danh sách phân cảnh hợp lệ trong JSON.");
          return;
        }
        setSceneCount(drafts.length);
        setSceneDrafts(drafts);
        setLastBreakdownStory(raw);
        setBreakdownNotice(`📥 Đã đọc trực tiếp ${drafts.length} phân cảnh nháp từ JSON (không cần API Key).`);
      }
    } catch (err: any) {
      setErrorMessage(`Lỗi cú pháp JSON: ${err.message}`);
    }
  };

  // Helper to paste breakdown text from clipboard
  const handlePasteBreakdownFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setBreakdownInput(text.trim());
          setErrorMessage(null);
        }
      }
    } catch {
      // Ignore clipboard read errors
    }
  };

  // Handle analyzing pre-production breakdown
  const handleAnalyzeBreakdown = async () => {
    if (!breakdownInput.trim()) {
      setErrorMessage("Vui lòng dán nội dung bảng bóc tách kịch bản.");
      return;
    }

    setIsAnalyzingBreakdown(true);
    setErrorMessage(null);
    setPreProdNotice(null);

    try {
      const result = await generateProjectRaccordFromBreakdown(breakdownInput, {
        apiKey,
        model,
      });

      if (!result.success) {
        setErrorMessage(result.error || "Không thể phân tích bảng bóc tách.");
      } else {
        setProjectRaccordResult(result);
      }
    } catch (err: any) {
      setErrorMessage(`Lỗi phân tích bảng bóc tách: ${err.message}`);
    } finally {
      setIsAnalyzingBreakdown(false);
    }
  };

  const saveRaccordFilesToRepo = async (payload: {
    culturalTheme?: string;
    summary?: string;
    characters: NamedCharacterPreset[];
    environments: NamedEnvironmentPreset[];
  }): Promise<string[] | null> => {
    try {
      const res = await fetch("/api/save-racco", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data?.files) ? data.files : null;
    } catch {
      return null;
    }
  };

  // Apply clean project raccord (isolated project mode)
  const handleApplyCleanProjectRaccord = async () => {
    if (!projectRaccordResult) return;
    const chars = projectRaccordResult.characters || [];
    const envs = projectRaccordResult.environments || [];

    if (chars.length === 0 && envs.length === 0) return;

    if (envs.length > 0) {
      setProjectNamedEnvironments(envs);
      setNamedEnvironments(envs);
    }
    if (chars.length > 0) {
      setProjectNamedCharacters(chars);
      setNamedCharacters(chars);
    }

    const savedFiles = await saveRaccordFilesToRepo({
      culturalTheme: projectRaccordResult.culturalTheme,
      summary: projectRaccordResult.summary,
      characters: chars,
      environments: envs,
    });

    const repoSaveNote = savedFiles
      ? ` Đã tự động lưu 2 file rắc-co vào repo: ${savedFiles.join(" & ")}.`
      : "";

    setPreProdNotice(
      `🎉 Đã thiết lập thành công Dự Án Mới! Đã lưu ${chars.length} diễn viên và ${envs.length} bối cảnh chuẩn văn hóa (${projectRaccordResult.culturalTheme}). Toàn bộ bối cảnh không liên quan đã được dọn sạch!${repoSaveNote}`
    );

    // Switch to description_film after 1.5s
    setTimeout(() => {
      setMode("description_film");
    }, 1500);
  };

  // Append to existing library
  const handleAppendToExistingLibrary = async () => {
    if (!projectRaccordResult) return;
    const chars = projectRaccordResult.characters || [];
    const envs = projectRaccordResult.environments || [];

    let updatedEnvs = [...namedEnvironments];
    for (const env of envs) {
      updatedEnvs = addOrUpdateNamedEnvironment(env);
    }
    setNamedEnvironments(updatedEnvs);

    let updatedChars = [...namedCharacters];
    for (const char of chars) {
      updatedChars = addOrUpdateNamedCharacter(char);
    }
    setNamedCharacters(updatedChars);

    const savedFiles = await saveRaccordFilesToRepo({
      culturalTheme: projectRaccordResult.culturalTheme,
      summary: projectRaccordResult.summary,
      characters: updatedChars,
      environments: updatedEnvs,
    });

    const repoSaveNote = savedFiles
      ? ` Đã tự động lưu 2 file rắc-co vào repo: ${savedFiles.join(" & ")}.`
      : "";

    setPreProdNotice(
      `✅ Đã bổ sung ${chars.length} diễn viên và ${envs.length} bối cảnh vào thư viện hiện có!${repoSaveNote}`
    );
  };

  // Reset assistant state to start a clean new film
  const handleResetAssistant = () => {
    const confirmReset = window.confirm(
      "Bạn có chắc muốn làm mới toàn bộ trợ thủ AI để viết phim mới?\n\n- Toàn bộ cốt truyện và các phân cảnh đã điền sẽ được xóa sạch.\n- Thư viện bối cảnh và dàn diễn viên dùng lại (rắc-co) sẽ được khôi phục về danh sách chuẩn mặc định."
    );
    if (!confirmReset) return;

    const freshEnvs = resetStoredNamedEnvironments();
    const freshChars = resetStoredNamedCharacters();
    void fetch("/api/delete-racco", { method: "POST" }).catch(() => {});
    setNamedEnvironments(freshEnvs);
    setNamedCharacters(freshChars);
    setRawStoryInput("");
    setLastBreakdownStory("");
    setBreakdownNotice(null);
    setAssetAudit(null);
    setErrorMessage(null);
    setGeneratedScenes(null);
    setSceneCount(3);
    const env1 = freshEnvs[0]?.id || "env_graveyard_foggy";
    setSceneDrafts([
      {
        environmentId: env1,
        title: "Cảnh 1: Khởi Đầu",
        actionDescription: "",
        dialogue: "",
        duration_sec: 6,
      },
    ]);
  };

  // Explicitly load demo catalog if user wants to explore generic presets
  const handleLoadDemoCatalog = () => {
    const confirmLoad = window.confirm(
      "Nạp bộ thư viện mẫu demo (12 diễn viên và 17 bối cảnh)?\n\nLưu ý: Bộ mẫu này chứa nhiều thể loại khác nhau (bệnh viện, xe buýt, siêu thị...). Nếu bạn đang làm dự án riêng, nên dùng Tab '0. Tiền Kỳ Rắc-co' để AI tạo rắc-co chuẩn hơn."
    );
    if (!confirmLoad) return;

    const chars = loadDemoNamedCharacters();
    const envs = loadDemoNamedEnvironments();
    setNamedCharacters(chars);
    setNamedEnvironments(envs);
  };

  // Generate Single Scene from Description
  const handleGenerateSingleScene = async () => {
    if (!singleSceneAction.trim()) {
      setErrorMessage("Vui lòng nhập mô tả hành động của nhân vật trong cảnh này.");
      return;
    }

    const envMap = new Map(namedEnvironments.map((e) => [e.id, e]));
    const env = envMap.get(singleSceneEnvId) || namedEnvironments[0];

    setIsLoading(true);
    setErrorMessage(null);
    setGeneratedSingleScene(null);
    setLoadingStep("Gemini đang bố trí nhân vật theo mô tả...");

    try {
      const result = await generateSceneFromDescription(env, singleSceneAction, {
        duration_sec: singleSceneDuration,
        title: currentScene.title,
        apiKey,
        model,
        sceneIndex: currentSceneIndex,
        cameraShot: singleSceneCameraShot,
      });

      if (!result.success || !result.scene) {
        setErrorMessage(result.error || "Không thể tạo cảnh.");
      } else {
        setGeneratedSingleScene([result.scene]);
      }
    } catch (err: any) {
      setErrorMessage(`Lỗi: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  // Create new Named Environment from AI Prompt
  const handleCreateEnvFromPrompt = async () => {
    if (!newEnvPrompt.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);
    setLoadingStep("Gemini đang thiết kế bối cảnh 2D mới...");

    try {
      const res = await generateNamedEnvironmentFromPrompt(newEnvPrompt, {
        apiKey,
        model,
      });

      if (res.success && res.environment) {
        const updated = addOrUpdateNamedEnvironment(res.environment);
        setNamedEnvironments(updated);
        setEnvSaveSuccess(`Đã tạo thành công bối cảnh: "${res.environment.name}"!`);
        setTimeout(() => setEnvSaveSuccess(null), 3500);
      } else {
        setErrorMessage(res.error || "Không thể tạo bối cảnh mới.");
      }
    } catch (err: any) {
      setErrorMessage(`Lỗi: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  // Save current scene environment as a reusable set
  const handleSaveCurrentSceneEnv = () => {
    const name = customEnvSaveName.trim() || `Bối Cảnh Tùy Chỉnh (${new Date().toLocaleTimeString("vi-VN")})`;
    const env = extractEnvironmentFromScene(currentScene, name);
    const updated = addOrUpdateNamedEnvironment(env);
    setNamedEnvironments(updated);
    setCustomEnvSaveName("");
    setEnvSaveSuccess(`Đã lưu bối cảnh: "${name}" vào thư viện dùng lại!`);
    setTimeout(() => setEnvSaveSuccess(null), 3500);
  };

  // Delete environment
  const handleDeleteEnv = (id: string) => {
    const updated = deleteNamedEnvironment(id);
    setNamedEnvironments(updated);
  };

  // Apply environment directly to current scene
  const handleApplyEnvToCurrentScene = (env: NamedEnvironmentPreset) => {
    const updated = applyEnvironmentToScene(currentScene, env);
    onApplySingleScene(updated);
    setEnvSaveSuccess(`Đã áp dụng bối cảnh "${env.name}" vào Cảnh ${currentSceneIndex + 1}!`);
    setTimeout(() => setEnvSaveSuccess(null), 3000);
  };

  // AI Create Character from Prompt
  const handleCreateCharacterFromPrompt = async () => {
    if (!customCharPrompt.trim()) {
      setErrorMessage("Vui lòng nhập mô tả diễn viên cần tạo.");
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setLoadingStep("AI đang thiết kế ngoại hình & trang phục diễn viên...");
    try {
      const res = await generateCharacterPresetFromDescription(customCharPrompt, {
        apiKey,
        model,
      });

      if (res.success && res.character) {
        const updated = addOrUpdateNamedCharacter(res.character);
        setNamedCharacters(updated);
        setCustomCharPrompt("");
        setCharSaveSuccess(`Đã tạo thành công diễn viên: "${res.character.name}"!`);
        setTimeout(() => setCharSaveSuccess(null), 3500);
      } else {
        setErrorMessage(res.error || "Không thể tạo diễn viên mới.");
      }
    } catch (err: any) {
      setErrorMessage(`Lỗi: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  // Save selected actor from current scene into Named Characters
  const handleSaveCurrentActorToCast = () => {
    const actor = currentScene.actors?.[selectedActorToSaveIndex] || currentScene.actors?.[0];
    if (!actor) {
      setErrorMessage("Cảnh hiện tại không có nhân vật nào để lưu.");
      return;
    }
    const name = customCharSaveName.trim() || `Diễn Viên (${actor.id || "Mới"})`;
    const newChar = extractCharacterFromActor(actor, name);
    const updated = addOrUpdateNamedCharacter(newChar);
    setNamedCharacters(updated);
    setCustomCharSaveName("");
    setCharSaveSuccess(`Đã lưu "${newChar.name}" vào Dàn diễn viên Rắc-co!`);
    setTimeout(() => setCharSaveSuccess(null), 3500);
  };

  // Delete character
  const handleDeleteCharacter = (id: string) => {
    const updated = deleteNamedCharacter(id);
    setNamedCharacters(updated);
  };

  // Apply character directly to current scene's selected or first actor
  const handleApplyCharacterToCurrentScene = (char: NamedCharacterPreset) => {
    if (!currentScene.actors || currentScene.actors.length === 0) {
      setErrorMessage("Cảnh hiện tại chưa có diễn viên nào để áp dụng tạo hình.");
      return;
    }
    const targetIdx = Math.min(selectedActorToSaveIndex, currentScene.actors.length - 1);
    const targetActor = currentScene.actors[targetIdx];
    const updatedActor = applyCharacterToActor(targetActor, char);
    const nextActors = [...currentScene.actors];
    nextActors[targetIdx] = updatedActor;
    onApplySingleScene({
      ...currentScene,
      actors: nextActors,
    });
    setCharSaveSuccess(`Đã áp dụng tạo hình "${char.name}" vào Cảnh ${currentSceneIndex + 1}!`);
    setTimeout(() => setCharSaveSuccess(null), 3000);
  };

  // Confirm Handlers
  const handleConfirmApplyFilm = () => {
    if (generatedScenes && generatedScenes.length > 0) {
      onApplyNewFilm(generatedScenes);
      onClose();
    }
  };

  const handleConfirmAppendFilm = () => {
    if (generatedScenes && generatedScenes.length > 0) {
      if (onAppendScenes) {
        onAppendScenes(generatedScenes);
      } else {
        onApplyNewFilm(generatedScenes);
      }
      onClose();
    }
  };

  const handleConfirmApplySingle = () => {
    if (generatedSingleScene && generatedSingleScene[0]) {
      onApplySingleScene(generatedSingleScene[0]);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b0d14] border border-neutral-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl shadow-black overflow-hidden">
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-[#0d101a]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-purple-900 flex items-center justify-center border border-red-500/40 shadow-lg shadow-red-950/60">
              <Compass className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight m-0">
                  NẠP KỊCH BẢN JSON & RẮC-CO DỰ ÁN
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/60">
                  PURE JSON ENGINE
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Bước 0: Nạp file JSON Rắc-co (diễn viên & bối cảnh) • Bước 1: Nạp file JSON Cảnh Quay để dựng phim ngay.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          {/* TOP STATUS BANNER */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-950/90 border border-neutral-800/80 rounded-xl px-4 py-2.5">
            <div className="flex items-center gap-3 text-[11px] text-neutral-400 font-mono">
              <span className="text-emerald-400 font-semibold">● Chế độ thuần JSON (Không cần API Key)</span>
              <span>• Thư viện: <strong className="text-white">{namedEnvironments.length} bối cảnh</strong></span>
              <span>• Rắc-co: <strong className="text-purple-300">{namedCharacters.length} diễn viên</strong></span>
            </div>
            <button
              type="button"
              onClick={handleResetAssistant}
              className="text-neutral-400 hover:text-red-300 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-red-950/80 border border-neutral-800 hover:border-red-700/80 transition-all text-[11px] flex items-center gap-1.5 font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Dự Án</span>
            </button>
          </div>

          {/* MODE TABS SWITCHER (2 MAIN STEPS) */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-950/80 rounded-xl border border-neutral-800">
            {/* BƯỚC 0: NẠP JSON RẮC-CO */}
            <button
              onClick={() => {
                setMode("pre_production");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === "pre_production"
                  ? "bg-gradient-to-r from-amber-600 via-red-600 to-purple-800 text-white shadow-md shadow-amber-950/50"
                  : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850"
              }`}
            >
              <Clapperboard className="w-4 h-4 text-amber-300" />
              <span>Bước 0: Nạp JSON Rắc-co</span>
            </button>

            {/* BƯỚC 1: NẠP JSON CẢNH QUAY */}
            <button
              onClick={() => {
                setMode("description_film");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === "description_film"
                  ? "bg-gradient-to-r from-emerald-700 to-cyan-800 text-white shadow-md shadow-emerald-950/50"
                  : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850"
              }`}
            >
              <Play className="w-4 h-4 text-emerald-300" />
              <span>Bước 1: Nạp JSON Cảnh Quay</span>
            </button>
          </div>

          {/* TAB 0: PRE-PRODUCTION BREAKDOWN & RACCORD GENERATOR */}
          {mode === "pre_production" && (
            <div className="flex flex-col gap-4">
              <div className="bg-gradient-to-b from-amber-950/40 via-neutral-950 to-neutral-950 border border-amber-800/50 rounded-2xl p-5 flex flex-col gap-4 shadow-xl shadow-amber-950/20">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-amber-600/20 border border-amber-500/40 rounded-xl">
                      <Clapperboard className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
                        BƯỚC 0: NẠP JSON RẮC-CO (DIỄN VIÊN & BỐI CẢNH)
                        {isProjectIsolated() && (
                          <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            🔒 Đang Khóa Rắc-co Độc Lập
                          </span>
                        )}
                      </h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Dán hoặc chọn file JSON Rắc-co (chứa <code>characters</code> và <code>environments</code>) để tạo dàn diễn viên và bối cảnh cố định cho dự án.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-emerald-500/50 text-xs text-emerald-300 font-medium hover:bg-neutral-800 transition-all cursor-pointer">
                      <span>📁 Chọn File .json</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setBreakdownInput(reader.result);
                            }
                          };
                          reader.readAsText(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handlePasteBreakdownFromClipboard}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-amber-500/50 text-xs text-neutral-300 font-medium hover:bg-neutral-800 transition-all"
                      title="Dán nhanh JSON từ Clipboard"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Dán Từ Clipboard</span>
                    </button>
                    {breakdownInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setBreakdownInput("");
                          setProjectRaccordResult(null);
                          setPreProdNotice(null);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-red-500/50 text-xs text-neutral-400 hover:text-red-300 font-medium hover:bg-neutral-800 transition-all"
                        title="Xóa trắng khung nhập"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* TEXTAREA FOR SCRIPT BREAKDOWN */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-300">
                      Nội dung Bảng Bóc Tách Thực Thể:
                    </span>
                    <span className="text-neutral-500 font-mono text-[11px]">
                      {countWords(breakdownInput)} từ
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    value={breakdownInput}
                    onChange={(e) => setBreakdownInput(e.target.value)}
                    placeholder="Dán nội dung bảng bóc tách vào đây... (Ví dụ: Danh sách nhân vật, ngoại hình, trang phục, danh sách bối cảnh thôn quê/đô thị, đạo cụ cầm tay...)"
                    className="w-full bg-black/80 border border-neutral-800 rounded-xl p-3.5 text-xs text-neutral-200 font-mono focus:outline-none focus:border-amber-500 resize-y leading-relaxed"
                  />
                </div>

                {/* ACTION BUTTON */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-neutral-400 italic">
                    Hệ thống đọc trực tiếp JSON Rắc-co để tạo nhân vật & bối cảnh.
                  </span>
                  <button
                    type="button"
                    onClick={handleAnalyzeBreakdown}
                    disabled={isAnalyzingBreakdown || !breakdownInput.trim()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <span>📥 Đọc JSON Rắc-co</span>
                  </button>
                </div>
              </div>

              {/* SUCCESS / NOTICE BANNER */}
              {preProdNotice && (
                <div className="p-3.5 bg-emerald-950/60 border border-emerald-600/60 rounded-xl text-xs text-emerald-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{preProdNotice}</span>
                  </div>
                  <button
                    onClick={() => setMode("description_film")}
                    className="text-xs font-bold underline text-emerald-300 hover:text-white"
                  >
                    Chuyển Sang Dựng Phim Ngay →
                  </button>
                </div>
              )}

              {/* GENERATED RACCORD PREVIEW PANEL */}
              {projectRaccordResult && (
                <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-5 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-200 uppercase tracking-wider">
                          KẾT QUẢ LẮP GHÉP RẮC-CO TIỀN KỲ
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-medium font-mono">
                          {projectRaccordResult.culturalTheme}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 mt-1">
                        {projectRaccordResult.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyCleanProjectRaccord}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 transition-all"
                      >
                        <Check className="w-4 h-4" />
                        <span>✨ Áp Dụng Làm Dự Án Mới (Khuyên dùng)</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAppendToExistingLibrary}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs text-neutral-300 font-medium transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm Vào Kho Hiện Có</span>
                      </button>
                    </div>
                  </div>

                  {/* SECTION 1: CAST (DIỄN VIÊN) */}
                  <div className="flex flex-col gap-2.5">
                    <h4 className="text-xs font-bold text-purple-300 flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-400" />
                      DÀN DIỄN VIÊN ĐỀ XUẤT ({projectRaccordResult.characters?.length || 0})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(projectRaccordResult.characters || []).map((char, cIdx) => (
                        <div
                          key={char.id || cIdx}
                          className="bg-black/60 border border-purple-900/40 rounded-xl p-3 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-neutral-200">
                              {char.name}
                            </span>
                            <span className="text-[10px] font-mono text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40">
                              {char.id}
                            </span>
                          </div>
                          {char.description && (
                            <p className="text-[11px] text-neutral-400 line-clamp-2">
                              {char.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                            <span className="bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                              Thân: <b className="text-neutral-100">{char.base}</b>
                            </span>
                            <span className="bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                              Đồ: <b className="text-neutral-100">{char.costume}</b>
                            </span>
                            {char.face && (
                              <span className="bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                                Mặt: <b className="text-neutral-100">{char.face}</b>
                              </span>
                            )}
                            {char.defaultHeldItem && char.defaultHeldItem !== "none" && (
                              <span className="bg-amber-950/60 text-amber-300 border border-amber-800/40 px-2 py-0.5 rounded">
                                Cầm: <b>{char.defaultHeldItem}</b>
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 2: ENVIRONMENTS (BỐI CẢNH) */}
                  <div className="flex flex-col gap-2.5 pt-2 border-t border-neutral-800/60">
                    <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-2">
                      <Compass className="w-4 h-4 text-cyan-400" />
                      DÀN BỐI CẢNH DÙNG LẠI ĐỀ XUẤT ({projectRaccordResult.environments?.length || 0})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(projectRaccordResult.environments || []).map((env, eIdx) => (
                        <div
                          key={env.id || eIdx}
                          className="bg-black/60 border border-cyan-900/40 rounded-xl p-3 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-neutral-200">
                              {env.name}
                            </span>
                            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                              {env.id}
                            </span>
                          </div>
                          {env.description && (
                            <p className="text-[11px] text-neutral-400 line-clamp-2">
                              {env.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                            <span className="bg-neutral-800 text-cyan-300 px-2 py-0.5 rounded">
                              Theme: <b>{env.theme}</b>
                            </span>
                            <span className="bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                              Sky: <b>{env.lighting?.sky_preset || "foggy_night"}</b>
                            </span>
                            {env.environment_items?.map((item, iIdx) => (
                              <span
                                key={iIdx}
                                className="bg-neutral-850 text-amber-200/90 border border-neutral-750 px-2 py-0.5 rounded font-mono"
                              >
                                🏗️ {item.asset_id} [{item.slot}]
                              </span>
                            ))}
                            {env.details?.map((detail, dIdx) => (
                              <span
                                key={dIdx}
                                className="bg-neutral-850 text-purple-200/90 border border-neutral-750 px-2 py-0.5 rounded font-mono"
                              >
                                🕯️ {detail.asset_id}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 1: BƯỚC 1 - NẠP JSON CẢNH QUAY (PURE JSON) */}
          {mode === "description_film" && (
            <div className="flex flex-col gap-4">
              <div className="bg-gradient-to-b from-emerald-950/30 via-neutral-950 to-neutral-950 border border-emerald-800/50 rounded-2xl p-5 flex flex-col gap-4 shadow-xl shadow-emerald-950/20">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-emerald-600/20 border border-emerald-500/40 rounded-xl">
                      <Play className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-emerald-200 flex items-center gap-2 m-0">
                        BƯỚC 1: NẠP JSON CẢNH QUAY (DIRECTOR SCENE SCRIPT)
                      </h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5 m-0">
                        Dán hoặc chọn file JSON cảnh quay (<code>DirectorSceneScript</code>, mảng <code>[...]</code> hoặc <code>{"{ scenes: [...] }"}</code>) để dựng phim trực tiếp.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-emerald-500/50 text-xs text-emerald-300 font-medium hover:bg-neutral-800 transition-all cursor-pointer">
                      <span>📁 Chọn File .json</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setRawStoryInput(reader.result);
                            }
                          };
                          reader.readAsText(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const text = await navigator.clipboard.readText();
                          if (text) setRawStoryInput(text);
                        } catch {
                          setErrorMessage("Không thể tự động đọc Clipboard. Vui lòng dán (Ctrl+V) vào ô bên dưới.");
                        }
                      }}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-amber-500/50 text-xs text-neutral-300 font-medium hover:bg-neutral-800 transition-all"
                      title="Dán nhanh JSON cảnh quay từ Clipboard"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Dán Từ Clipboard</span>
                    </button>
                    {rawStoryInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setRawStoryInput("");
                          setGeneratedScenes(null);
                          setBreakdownNotice(null);
                          setErrorMessage(null);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-red-500/50 text-xs text-neutral-400 hover:text-red-300 font-medium hover:bg-neutral-800 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  rows={10}
                  value={rawStoryInput}
                  onChange={(e) => setRawStoryInput(e.target.value)}
                  placeholder='Dán JSON cảnh quay vào đây (ví dụ: { "scene_id": "scene_01", "theme": "...", "actors": [...], "environment_items": [...] } hoặc mảng nhiều cảnh [...])...'
                  className="w-full bg-black/80 border border-neutral-800 rounded-xl p-3.5 text-xs text-neutral-200 font-mono focus:outline-none focus:border-emerald-500 resize-y leading-relaxed"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-neutral-400 italic">
                    Tất cả cảnh sẽ được chuẩn hóa tự động qua validator trước khi đưa vào Player/Studio.
                  </span>
                  <button
                    type="button"
                    onClick={handleImportJsonTab1}
                    disabled={!rawStoryInput.trim()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-700 hover:from-emerald-500 hover:to-cyan-600 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <span>📥 Đọc JSON Cảnh Quay</span>
                  </button>
                </div>

                {breakdownNotice && (
                  <div className="p-2.5 bg-emerald-950/70 border border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-emerald-200 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{breakdownNotice}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: REUSABLE NAMED ENVIRONMENTS MANAGER */}
          {mode === "environments_manager" && (
            <div className="flex flex-col gap-5">
              {/* Alert Feedback */}
              {envSaveSuccess && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-emerald-200">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{envSaveSuccess}</span>
                </div>
              )}

              {/* TOP: CREATION TOOLBAR */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* TOOL 1: CREATE BY AI DESCRIPTION */}
                <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Tạo Bối Cảnh Mới Từ Mô Tả Của Bạn</span>
                  </div>
                  <textarea
                    rows={2}
                    value={newEnvPrompt}
                    onChange={(e) => setNewEnvPrompt(e.target.value)}
                    placeholder="Mô tả bối cảnh muốn tạo (ví dụ: Miếu hoang đổ nát lúc trăng máu có bùa dán lơ lửng và giếng cạn...)"
                    className="w-full bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-red-600 resize-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateEnvFromPrompt}
                    disabled={isLoading}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-800 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isLoading ? "Đang tạo..." : "✨ AI Tạo Bối Cảnh Này"}</span>
                  </button>
                </div>

                {/* TOOL 2: SAVE CURRENT STUDIO SCENE ENVIRONMENT */}
                <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <BookmarkPlus className="w-4 h-4 text-cyan-400" />
                    <span>Lưu Bối Cảnh Đang Mở Trong Studio</span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Lưu toàn bộ Theme ({currentScene.theme}), Bầu trời ({currentScene.lighting.sky_preset}) và các công trình của Cảnh {currentSceneIndex + 1} thành một mẫu dùng lại.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customEnvSaveName}
                      onChange={(e) => setCustomEnvSaveName(e.target.value)}
                      placeholder="Đặt tên bối cảnh (ví dụ: Bãi Tha Ma Của Tôi)..."
                      className="flex-1 bg-black border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-cyan-600"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCurrentSceneEnv}
                      className="shrink-0 flex items-center gap-1.5 py-2 px-3 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-semibold transition-all shadow"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Lưu Bối Cảnh</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* LIST OF SAVED ENVIRONMENTS */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-300">
                    Danh Sách Bối Cảnh Chung Đang Có Trong Thư Viện ({namedEnvironments.length}):
                  </span>
                  <div className="flex items-center gap-2">
                    {namedEnvironments.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Xóa toàn bộ bối cảnh trong dự án này để bắt đầu danh sách bối cảnh mới hoàn toàn?")) {
                            const fresh = resetStoredNamedEnvironments();
                            setNamedEnvironments(fresh);
                          }
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/50 text-[11px] transition-all font-medium"
                        title="Xóa toàn bộ bối cảnh trong dự án"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa sạch</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadDemoCatalog}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-amber-300 border border-neutral-700 text-[11px] transition-all font-medium"
                      title="Nạp bộ 17 bối cảnh mẫu demo"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Nạp mẫu demo</span>
                    </button>
                  </div>
                </div>

                {namedEnvironments.length === 0 ? (
                  <div className="p-8 text-center bg-black/40 border border-neutral-800 rounded-2xl flex flex-col items-center gap-2.5">
                    <Compass className="w-8 h-8 text-neutral-600" />
                    <span className="text-xs font-bold text-neutral-300">Dự án mới chưa có bối cảnh nào (0 Bối Cảnh)</span>
                    <p className="text-[11px] text-neutral-500 max-w-md m-0">
                      Dự án mới hoàn toàn sạch, không bị lẫn bối cảnh của dự án khác. Hãy sang Tab <b>"0. Tiền Kỳ Rắc-co"</b> để AI tự động bóc tách kịch bản của bạn và lắp ghép bối cảnh chuẩn, hoặc bấm nút nạp mẫu demo bên dưới nếu muốn thử nghiệm.
                    </p>
                    <button
                      type="button"
                      onClick={handleLoadDemoCatalog}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-cyan-300 border border-cyan-800/50 text-xs font-semibold transition-all mt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nạp 17 Bối Cảnh Mẫu Demo</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {namedEnvironments.map((env) => (
                    <div
                      key={env.id}
                      className="bg-black/60 border border-neutral-800 hover:border-neutral-700 rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-all"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Compass className="w-4 h-4 text-amber-400" />
                            <span>{env.name}</span>
                          </h4>
                          {env.id.startsWith("env_custom_") && (
                            <button
                              onClick={() => handleDeleteEnv(env.id)}
                              className="text-neutral-500 hover:text-red-400 p-1 transition-all"
                              title="Xóa bối cảnh tùy chỉnh này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {env.description && (
                          <p className="text-[11px] text-neutral-400 leading-relaxed m-0">
                            {env.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1 font-mono text-[10px]">
                          <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-amber-300">
                            {env.theme}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-cyan-300">
                            {env.lighting.sky_preset}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300">
                            {env.environment_items.length} công trình
                          </span>
                          {env.details && (
                            <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
                              {env.details.length} đạo cụ
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleApplyEnvToCurrentScene(env)}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold transition-all"
                      >
                        <Compass className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Áp Dụng Cho Cảnh {currentSceneIndex + 1} Hiện Tại</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              </div>
            </div>
          )}

          {/* TAB 2: CHARACTERS / CAST MANAGER (KHÓA RẮC-CO DIỄN VIÊN DÙNG LẠI) */}
          {mode === "characters_manager" && (
            <div className="flex flex-col gap-4">
              {/* HEADER EXPLANATION */}
              <div className="bg-gradient-to-r from-purple-950/60 to-neutral-950 p-4 rounded-2xl border border-purple-800/60 flex items-start justify-between gap-3 shadow-lg shadow-purple-950/30">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-900/60 border border-purple-700/60 flex items-center justify-center text-purple-300 shrink-0 mt-0.5">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-wide m-0 flex items-center gap-2">
                      <span>DÀN DIỄN VIÊN DÙNG LẠI (KHÓA RẮC-CO DIỄN VIÊN 100%)</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-900 text-purple-200 border border-purple-700">
                        {namedCharacters.length} Diễn Viên
                      </span>
                    </h3>
                    <p className="text-xs text-neutral-300 m-0 mt-1 leading-relaxed">
                      Để làm phim dài 20–30 phút chia nhỏ nhiều hồi, dàn diễn viên này được <strong>lưu vĩnh viễn</strong> cho dự án. Khi AI phân tích kịch bản mới, nó sẽ tự động khóa đúng khung thân (base) và trang phục (costume) của các nhân vật này, đảm bảo không bao giờ bị lệch rắc-co! Khi bạn nhấn <strong>Reset Dự Án / Làm Phim Mới</strong>, dàn diễn viên sẽ được dọn dẹp sạch sẽ để bắt đầu kịch bản mới.
                    </p>
                  </div>
                </div>
              </div>

              {/* SUCCESS NOTICE */}
              {charSaveSuccess && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-emerald-200 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{charSaveSuccess}</span>
                </div>
              )}

              {/* TOOLS GRID: CREATE & SAVE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* TOOL 1: AI GENERATE CHARACTER */}
                <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>AI Thiết Kế Diễn Viên Mới Theo Ý Bạn</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 m-0">
                    Mô tả tạo hình và tính cách (ví dụ: <em>Viên thám tử mặc áo hoodie xám cầm đèn pin, nét mặt sợ hãi</em>...)
                  </p>
                  <textarea
                    rows={2}
                    value={customCharPrompt}
                    onChange={(e) => setCustomCharPrompt(e.target.value)}
                    placeholder="Mô tả nhân vật bạn muốn tạo (ví dụ: Cô dâu ma áo dài trắng rách, bác sĩ phẫu thuật áo blouse máu...)"
                    className="w-full bg-black border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-purple-600 resize-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCharacterFromPrompt}
                    disabled={isLoading}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-purple-800 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-amber-300" />
                    <span>{isLoading ? "Đang tạo..." : "✨ AI Tạo Diễn Viên Này"}</span>
                  </button>
                </div>

                {/* TOOL 2: SAVE FROM CURRENT STUDIO SCENE */}
                <div className="bg-neutral-950/80 border border-neutral-800 rounded-xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <BookmarkPlus className="w-4 h-4 text-cyan-400" />
                    <span>Lưu Diễn Viên Từ Cảnh {currentSceneIndex + 1} Đang Mở</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 m-0">
                    Lưu nhân vật đang được chọn trong Studio thành một diễn viên dùng lại để các cảnh sau tái sử dụng.
                  </p>
                  {currentScene.actors && currentScene.actors.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedActorToSaveIndex}
                          onChange={(e) => setSelectedActorToSaveIndex(Number(e.target.value))}
                          className="bg-black border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none"
                        >
                          {currentScene.actors.map((act, i) => (
                            <option key={act.id || i} value={i}>
                              #{i + 1}: {act.id} ({act.base} - {act.costume || "mặc định"})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={customCharSaveName}
                          onChange={(e) => setCustomCharSaveName(e.target.value)}
                          placeholder="Đặt tên diễn viên..."
                          className="flex-1 bg-black border border-neutral-800 rounded-lg px-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-cyan-600"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveCurrentActorToCast}
                        className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-semibold transition-all shadow"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Lưu Vào Dàn Diễn Viên Khóa Rắc-co</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-500 italic">Cảnh hiện tại không có diễn viên nào để lưu.</p>
                  )}
                </div>
              </div>

              {/* LIST OF SAVED CHARACTERS */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-300">
                    Dàn Diễn Viên Khóa Rắc-co Trong Thư Viện ({namedCharacters.length}):
                  </span>
                  <div className="flex items-center gap-2">
                    {namedCharacters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Xóa toàn bộ diễn viên trong dự án này để bắt đầu dàn nhân vật mới hoàn toàn?")) {
                            const fresh = resetStoredNamedCharacters();
                            setNamedCharacters(fresh);
                          }
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/50 text-[11px] transition-all font-medium"
                        title="Xóa toàn bộ diễn viên trong dự án"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa sạch</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadDemoCatalog}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-purple-300 border border-neutral-700 text-[11px] transition-all font-medium"
                      title="Nạp bộ 12 diễn viên mẫu demo"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Nạp mẫu demo</span>
                    </button>
                  </div>
                </div>

                {namedCharacters.length === 0 ? (
                  <div className="p-8 text-center bg-black/40 border border-neutral-800 rounded-2xl flex flex-col items-center gap-2.5">
                    <Users className="w-8 h-8 text-neutral-600" />
                    <span className="text-xs font-bold text-neutral-300">Dự án mới chưa có diễn viên nào (0 Diễn Viên)</span>
                    <p className="text-[11px] text-neutral-500 max-w-md m-0">
                      Dự án mới hoàn toàn sạch, không bị lẫn nhân vật của dự án khác. Hãy sang Tab <b>"0. Tiền Kỳ Rắc-co"</b> để AI tự động bóc tách kịch bản của bạn và tạo nhân vật, hoặc bấm nút nạp mẫu demo bên dưới nếu muốn thử nghiệm.
                    </p>
                    <button
                      type="button"
                      onClick={handleLoadDemoCatalog}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-purple-300 border border-purple-800/50 text-xs font-semibold transition-all mt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nạp 12 Diễn Viên Mẫu Demo</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {namedCharacters.map((char) => (
                    <div
                      key={char.id}
                      className="bg-black/60 border border-neutral-800 hover:border-purple-800/60 rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-all"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Users className="w-4 h-4 text-purple-400" />
                            <span>{char.name}</span>
                          </h4>
                          {char.id.startsWith("char_custom_") && (
                            <button
                              onClick={() => handleDeleteCharacter(char.id)}
                              className="text-neutral-500 hover:text-red-400 p-1 transition-all"
                              title="Xóa diễn viên tùy chỉnh này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {char.description && (
                          <p className="text-[11px] text-neutral-400 leading-relaxed m-0">
                            {char.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1 font-mono text-[10px]">
                          <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-amber-300">
                            Khung: {char.base}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-cyan-300">
                            Đồ: {char.costume}
                          </span>
                          {char.face && (
                            <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300">
                              Mặt: {char.face.replace("face_", "")}
                            </span>
                          )}
                          {char.defaultHeldItem && char.defaultHeldItem !== "none" && (
                            <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-red-300">
                              Cầm: {char.defaultHeldItem.replace("item_", "")}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleApplyCharacterToCurrentScene(char)}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold transition-all hover:text-purple-300 hover:border-purple-600"
                        title="Gán tạo hình diễn viên này vào nhân vật của cảnh hiện tại"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-purple-400" />
                        <span>Áp Dụng Cho Diễn Viên Cảnh {currentSceneIndex + 1}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              </div>
            </div>
          )}
          {mode === "re_direct_scene" && (
            <div className="flex flex-col gap-4">
              <div className="p-3 bg-neutral-950/70 border border-neutral-800/80 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-neutral-200">
                    Đang chọn cảnh {currentSceneIndex + 1}:
                  </span>{" "}
                  <span className="text-cyan-300 font-mono">
                    "{currentScene.title || currentScene.scene_id}"
                  </span>
                </div>

                {/* Environment Selector */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-400">Bối Cảnh Khóa:</span>
                  <select
                    value={singleSceneEnvId}
                    onChange={(e) => setSingleSceneEnvId(e.target.value)}
                    className="bg-black border border-neutral-700 rounded-lg px-2.5 py-1 text-xs text-amber-200 font-medium focus:outline-none"
                  >
                    {namedEnvironments.map((env) => (
                      <option key={env.id} value={env.id}>
                        📍 {env.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-200">
                  Mô Tả: Bạn muốn nhân vật làm gì trong cảnh này?
                </label>
                <textarea
                  rows={3}
                  value={singleSceneAction}
                  onChange={(e) => setSingleSceneAction(e.target.value)}
                  placeholder="Ví dụ: Cho bóng ma quấn vải liệm bay từ trên cao xuống rượt đuổi lữ khách, lữ khách cầm đèn bão hoảng loạn tháo chạy..."
                  className="w-full bg-black border border-neutral-800 rounded-xl p-3 text-xs text-neutral-200 focus:outline-none focus:border-red-600 resize-none leading-relaxed"
                />
              </div>

              {/* Quick Suggestion Chips */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Cho bóng ma sà xuống từ trên cao rượt đuổi lữ khách",
                  "Lữ khách cầm đèn bão sắt bước đi từ trái sang phải rồi dừng lại",
                  "Cương thi nhảy cứng đờ từ bên phải ra chặn đường",
                  "Pháp sư cầm kiếm gỗ đào và bùa vàng lao tới trấn áp",
                ].map((txt, i) => (
                  <button
                    key={i}
                    onClick={() => setSingleSceneAction(txt)}
                    className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[11px] text-neutral-300 transition-all"
                  >
                    + {txt}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-400">Thời lượng cảnh:</span>
                  <input
                    type="number"
                    min="3"
                    max="20"
                    value={singleSceneDuration}
                    onChange={(e) => setSingleSceneDuration(parseFloat(e.target.value) || 6)}
                    className="w-16 bg-black border border-neutral-800 rounded-lg px-2 py-1 text-center text-xs text-cyan-300 font-bold focus:outline-none"
                  />
                  <span className="text-xs text-neutral-400">giây</span>
                </div>

                <div className="flex items-center gap-1.5 bg-neutral-900/90 border border-purple-900/60 rounded-lg px-2.5 py-1">
                  <Camera className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="text-xs text-neutral-400">Góc máy:</span>
                  <select
                    value={singleSceneCameraShot}
                    onChange={(e) => setSingleSceneCameraShot(e.target.value as any)}
                    className="bg-transparent text-xs text-purple-200 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="auto">🎬 AI Tự Đạo Diễn Đa Góc Máy (Auto)</option>
                    <option value="wide">🎥 Toàn cảnh (Wide 1.0x)</option>
                    <option value="extreme_wide">🎥 Đại cảnh (Extreme Wide 0.88x)</option>
                    <option value="medium_wide">🎥 Trung toàn (Medium Wide 1.45x)</option>
                    <option value="medium">🎥 Trung cảnh (Medium 1.9x)</option>
                    <option value="close_up">🎥 Cận cảnh (Close-Up 2.85x)</option>
                    <option value="extreme_close_up">🎥 Đặc tả (Extreme Close-Up 4.3x)</option>
                    <option value="dutch_tilt">🎥 Góc nghiêng ma mị trái (Dutch -7.5°)</option>
                    <option value="dutch_tilt_right">🎥 Góc nghiêng ma mị phải (Dutch +8.5°)</option>
                    <option value="low_angle">🎥 Góc hất từ dưới lên (Low Angle)</option>
                    <option value="high_angle">🎥 Góc từ trên cao xuống (High Angle)</option>
                    <option value="ground_level">🎥 Góc sát mặt đất (Ground Level)</option>
                    <option value="overhead_sky">🎥 Góc ngước lên bầu trời (Overhead Sky)</option>
                    <option value="two_shot">🎥 Góc đối đầu 2 nhân vật (Two-Shot)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleGenerateSingleScene}
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-red-700 to-purple-800 hover:from-red-600 hover:to-purple-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-950/60"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {isLoading
                    ? "Gemini Đang Bố Trí Diễn Viên..."
                    : `Tạo Lại Cảnh ${currentSceneIndex + 1} Theo Mô Tả Này`}
                </span>
              </button>
            </div>
          )}

          {/* LOADING ANIMATION */}
          {isLoading && (
            <div className="p-6 bg-red-950/20 border border-red-900/40 rounded-2xl flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
              <p className="text-xs font-medium text-red-200 font-mono tracking-wide text-center">
                {loadingStep || "Đang xử lý phân cảnh..."}
              </p>
            </div>
          )}

          {/* ERROR DISPLAY */}
          {errorMessage && (
            <div className="p-4 bg-red-950/50 border border-red-800 rounded-xl flex items-start gap-2.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="font-semibold text-white">Chưa thể tạo kịch bản:</span>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          {/* GENERATED RESULTS PREVIEW */}
          {(generatedScenes || generatedSingleScene) && (
            <div className="flex flex-col gap-4 pt-2 border-t border-neutral-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">
                    Kết Quả Tạo Phân Cảnh (
                    {(generatedScenes || generatedSingleScene)!.length} phân cảnh hoàn tất)
                  </span>
                </div>

                {generatedScenes && (
                  <div className="flex flex-wrap items-center gap-2">
                    {onAppendScenes && totalScenesCount > 0 && (
                      <button
                        type="button"
                        onClick={handleConfirmAppendFilm}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold shadow-lg shadow-purple-950/60 transition-all border border-purple-500/50"
                        title="Giữ nguyên các cảnh cũ và nối thêm các cảnh này vào sau (thích hợp làm phim dài chia nhỏ nhiều hồi)"
                      >
                        <Plus className="w-3.5 h-3.5 text-amber-300" />
                        <span>➕ Nối Tiếp Vào Sau Phim ({totalScenesCount} cũ + {generatedScenes.length} mới)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleConfirmApplyFilm}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/60 transition-all"
                      title="Thay thế toàn bộ phim hiện tại bằng các cảnh vừa tạo"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{totalScenesCount > 0 ? "Thay Thế Toàn Bộ Phim" : "Áp Dụng Vào Phim Ngay"} ({generatedScenes.length} Cảnh)</span>
                    </button>
                  </div>
                )}

                {generatedSingleScene && (
                  <button
                    onClick={handleConfirmApplySingle}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/60 transition-all"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Cập Nhật Vào Cảnh {currentSceneIndex + 1}</span>
                  </button>
                )}
              </div>

              {/* Notice for User */}
              <div className="p-3 bg-cyan-950/30 border border-cyan-800/40 rounded-xl text-xs text-cyan-200 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  <strong>Bối cảnh được giữ nguyên 100%:</strong> Các cảnh có cùng tên bối cảnh sẽ có công trình và bầu trời giống nhau hoàn toàn. Bạn có thể sang ngay{" "}
                  <strong className="text-white">Tab 2: "Điều Chỉnh Vị Trí Cảnh"</strong> để kéo thả tinh chỉnh lại thủ công nếu muốn.
                </span>
              </div>

              {/* Scene Cards Preview */}
              <div className="grid grid-cols-1 gap-3 max-h-72 overflow-y-auto pr-1">
                {(generatedScenes || generatedSingleScene)!.map((sc, idx) => (
                  <div
                    key={`${sc.scene_id}-${idx}`}
                    className="bg-black/60 border border-neutral-800 rounded-xl p-3.5 flex flex-col gap-2 hover:border-neutral-700 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-red-950 text-red-400 border border-red-800/60 font-mono text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-white">
                          {sc.title || sc.scene_id}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        {sc.camera && sc.camera.shot && (
                          <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800/80 font-mono text-[10px] flex items-center gap-1">
                            🎥 {sc.camera.shot.toUpperCase()} ({sc.camera.zoom ? `${sc.camera.zoom.toFixed(2)}x` : "1.0x"}{sc.camera.dutch_angle ? ` | ${sc.camera.dutch_angle > 0 ? "+" : ""}${sc.camera.dutch_angle}°` : ""}{sc.camera.shake && sc.camera.shake !== "none" ? ` | ⚡${sc.camera.shake}` : ""})
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-neutral-800">
                          {sc.duration_sec || 6}s
                        </span>
                        <span className="px-2 py-0.5 rounded bg-neutral-900 text-amber-300 border border-neutral-800">
                          {sc.theme}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-neutral-900 text-cyan-300 border border-neutral-800">
                          {sc.lighting.sky_preset}
                        </span>
                      </div>
                    </div>

                    {sc.dialogue && (
                      <p className="text-[11px] text-red-200 italic font-serif bg-neutral-950/80 px-3 py-1.5 rounded border-l-2 border-red-700 m-0">
                        "{sc.dialogue}"
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400">
                      <span>Diễn viên ({sc.actors.length}):</span>
                      {sc.actors.map((act) => (
                        <span
                          key={act.id}
                          className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-200 font-mono text-[10px]"
                        >
                          {act.id} ({act.base})
                          {act.heldItem && act.heldItem !== "none" ? ` 🗡️ ${act.heldItem.replace("item_", "")}` : ""}
                          {act.motion ? ` ➔ ${act.motion.targetSlot}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
