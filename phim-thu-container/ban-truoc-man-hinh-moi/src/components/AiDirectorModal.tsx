import React, { useState, useEffect, useMemo, useRef } from "react";
import type {
  DirectorSceneScript,
  NamedEnvironmentPreset,
  NamedCharacterPreset,
} from "../engine/types";
import { validateDirectorScript } from "../engine/layoutRouter";
import { dressFilm } from "../engine/places";
import { fillFilm } from "../engine/autoDirect";
import { readGeminiReply, type GeminiReply } from "../engine/geminiReply";
import { isSameScene, uniqueIds, type JoinResult } from "../engine/filmAssembly";
import { FilmCheckPanel } from "./FilmCheckPanel";
import { CopyButton } from "./CopyButton";
import { ScriptProgressPanel } from "./ScriptProgressPanel";
import {
  loadStoredNamedEnvironments,
  resetStoredNamedEnvironments,
  addOrUpdateNamedEnvironment,
  setProjectNamedEnvironments,
  isProjectIsolated,
} from "../engine/environmentPresets";
import {
  loadStoredNamedCharacters,
  resetStoredNamedCharacters,
  addOrUpdateNamedCharacter,
  setProjectNamedCharacters,
} from "../engine/characterPresets";
import {
  saveRaccordFilesToDisk,
  resetRaccordFilesOnDisk,
} from "../engine/raccordStorage";
import {
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  X,
  Compass,
  Trash2,
  Plus,
  Check,
  Copy,
  Users,
  Clapperboard,
  FileJson,
  Upload,
  Film,
} from "lucide-react";

export type AiModalMode =
  | "pre_production"
  | "description_film"
  | "environments_manager"
  | "characters_manager"
  | "re_direct_scene"
  | "full_film"
  | "append_scene";

interface ParsedRaccordData {
  title: string;
  culturalTheme: string;
  summary: string;
  characters: NamedCharacterPreset[];
  environments: NamedEnvironmentPreset[];
}

/** Những món trong một cảnh mà công cụ không có nên đã bỏ hoặc thay */
interface SceneWarnings {
  label: string;
  items: string[];
}

interface AiDirectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  filmId: string;
  filmName: string;
  /** Các cảnh đang có trong phim. Rỗng khi phim chưa có cảnh nào của mình */
  filmScenes: DirectorSceneScript[];
  /** Kịch bản gốc của phim */
  script: string;
  onChangeScript: (script: string) => void;
  /** Lưu phim đang mở rồi mở phim trống. Trả về false nếu người dùng ở lại phim cũ */
  onStartFilm: (name?: string) => Promise<boolean>;
  onRenameFilm: (name: string) => void;
  onApplyAsNewFilm: (scenes: DirectorSceneScript[]) => Promise<boolean>;
  onReplaceFilm: (scenes: DirectorSceneScript[]) => void;
  onJoinScenes: (scenes: DirectorSceneScript[]) => JoinResult;
  initialMode?: AiModalMode;
}

type StepMode = "pre_production" | "description_film";

function normalizeStepMode(m?: AiModalMode): StepMode {
  if (m === "pre_production") return "pre_production";
  return "description_film";
}

function parseJsonInput(input: string): { reply?: GeminiReply; error?: string } {
  if (!input?.trim()) return { error: "Khung nhập đang để trống. Vui lòng dán JSON hoặc tải lên file .json." };
  try {
    const reply = readGeminiReply(input);
    if (reply.values.length === 0) return { error: "Không thấy khối JSON nào trong đoạn vừa dán. Hãy chép cả câu trả lời của Gemini." };
    return { reply };
  } catch (err) {
    return { error: `Không thể đọc cú pháp JSON. ${err instanceof Error ? err.message : err}. Hãy nhờ Gemini xuất lại khối JSON này.` };
  }
}

const isRaccord = (v: any) => Boolean(v && !Array.isArray(v) && !v.scenes && !v.sceneScripts && (Array.isArray(v.characters) || Array.isArray(v.environments)));
const looksLikeScene = (s: any) => Boolean(s && typeof s === "object" && !Array.isArray(s) && (s.actors || s.environment_items || s.theme || s.scene_id));
/** Mọi cảnh trong câu trả lời, gộp các khối theo đúng thứ tự */
const rawScenesOf = (values: unknown[]): any[] =>
  values.flatMap((v: any) => (Array.isArray(v) ? v : Array.isArray(v?.scenes) ? v.scenes : Array.isArray(v?.sceneScripts) ? v.sceneScripts : [v])).filter(looksLikeScene);

const readFiles = async (files: FileList) =>
  (await Promise.all([...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map((f) => f.text()))).join("\n```\n");

export const AiDirectorModal: React.FC<AiDirectorModalProps> = ({
  isOpen,
  onClose,
  filmId,
  filmName,
  filmScenes,
  script,
  onChangeScript,
  onStartFilm,
  onRenameFilm,
  onApplyAsNewFilm,
  onReplaceFilm,
  onJoinScenes,
  initialMode = "pre_production",
}) => {
  const [mode, setMode] = useState<StepMode>(() => normalizeStepMode(initialMode));

  useEffect(() => {
    if (isOpen) {
      setMode(normalizeStepMode(initialMode));
    }
  }, [isOpen, initialMode]);

  // Active locked Raccord state
  const [namedEnvironments, setNamedEnvironments] = useState<NamedEnvironmentPreset[]>(loadStoredNamedEnvironments);
  const [namedCharacters, setNamedCharacters] = useState<NamedCharacterPreset[]>(loadStoredNamedCharacters);

  /** Cảnh bị ngắt giữa chừng nên đã bỏ, kèm lời nhắc để xin lại */
  const [cutPrompt, setCutPrompt] = useState<string | null>(null);
  // Đổi phim thì rắc-co cũng đổi theo
  useEffect(() => {
    setNamedEnvironments(loadStoredNamedEnvironments());
    setNamedCharacters(loadStoredNamedCharacters());
  }, [filmId, isOpen]);
  useEffect(() => setCutPrompt(null), [filmId]);

  // Step 0: Raccord JSON state
  const [raccordInput, setRaccordInput] = useState<string>("");
  const [parsedRaccord, setParsedRaccord] = useState<ParsedRaccordData | null>(null);
  const [raccordError, setRaccordError] = useState<string | null>(null);
  const [raccordNotice, setRaccordNotice] = useState<string | null>(null);
  const raccordFileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 1: Scenes JSON state
  const [scenesInput, setScenesInput] = useState<string>("");
  const [parsedScenes, setParsedScenes] = useState<DirectorSceneScript[] | null>(null);
  const [scenesError, setScenesError] = useState<string | null>(null);
  const [scenesNotice, setScenesNotice] = useState<string | null>(null);
  const scenesFileInputRef = useRef<HTMLInputElement | null>(null);

  const [sceneWarnings, setSceneWarnings] = useState<SceneWarnings[]>([]);
  const [warningsCopied, setWarningsCopied] = useState<boolean>(false);
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);

  // Bù chỗ thiếu: bật sẵn, tắt được cả phim, từng cảnh hoặc từng chỗ
  const [fill, setFill] = useState<boolean>(true);
  const [skipFill, setSkipFill] = useState<Set<string>>(new Set());
  // Nơi chốn, phía ánh sáng, tông màu: điền từ Rắc-co và lời kể cho cảnh nào JSON chưa ghi
  const dressed = useMemo(() => dressFilm(parsedScenes ?? [], namedEnvironments), [parsedScenes, namedEnvironments]);
  const film = useMemo(() => fillFilm(dressed, skipFill), [dressed, skipFill]);
  const readyScenes = fill ? film.scenes : dressed;
  /** Nối tiếp hoặc thay cảnh trong phim đang có: tông màu theo phim đó. Thay cả phim thì không dính gì tới phim cũ. */
  const joiningScenes = () => {
    const joined = dressFilm(parsedScenes ?? [], namedEnvironments, filmScenes);
    return fill ? fillFilm(joined, skipFill).scenes : joined;
  };

  if (!isOpen) return null;

  const autoSaveRaccordToFolder = async (
    envs: NamedEnvironmentPreset[],
    chars: NamedCharacterPreset[]
  ) => {
    if ((envs && envs.length > 0) || (chars && chars.length > 0)) {
      await saveRaccordFilesToDisk(envs || [], chars || []);
    }
  };

  const extractScenes = (
    reply: GeminiReply
  ): { scenes: DirectorSceneScript[]; errors: string[]; warnings: SceneWarnings[]; cutId: string | null } => {
    const all = rawScenesOf(reply.values);
    const rawScenes = all.filter((s) => !reply.cut.has(s));
    const broken = all.find((s) => reply.cut.has(s));
    const lastWhole = rawScenes[rawScenes.length - 1]?.scene_id;
    // Ngắt ngay giữa hai cảnh thì không có cảnh nào dở, nhưng lượt vẫn thiếu
    const cutId = reply.wasCut ? broken?.scene_id ?? (lastWhole ? `ngay sau ${lastWhole}` : "đầu tiên") : null;

    const validScenes: DirectorSceneScript[] = [];
    const errors: string[] = [];
    const warnings: SceneWarnings[] = [];

    rawScenes.forEach((s, idx) => {
      const cloned = { ...s };
      if (!cloned.scene_id) {
        cloned.scene_id = `scene_${String(idx + 1).padStart(2, "0")}_${Date.now().toString().slice(-4)}`;
      }
      if (!cloned.duration_sec) {
        cloned.duration_sec = 6;
      }
      const val = validateDirectorScript(cloned);
      if (val.normalized) {
        validScenes.push(val.normalized);
        if (val.warnings.length > 0) {
          warnings.push({ label: `Cảnh ${idx + 1}. ${val.normalized.title || val.normalized.scene_id}`, items: val.warnings });
        }
      } else {
        errors.push(`Cảnh ${idx + 1}: ${val.errors.join("; ")}`);
      }
    });

    return { scenes: uniqueIds(validScenes), errors, warnings, cutId };
  };

  // --- STEP 0 HANDLERS (JSON RACCORD) ---
  const processRaccordJsonText = (rawText: string) => {
    setRaccordError(null);
    setRaccordNotice(null);

    const parseRes = parseJsonInput(rawText);
    if (!parseRes.reply) {
      setRaccordError(parseRes.error || "Không thể đọc JSON Rắc-co.");
      return;
    }
    const { reply } = parseRes;
    const parsed: any = reply.values.find(isRaccord);

    // Dán nhầm JSON cảnh quay vào bước này thì chuyển sang bước 1
    if (!parsed && rawScenesOf(reply.values).length > 0) {
      setScenesInput(rawText);
      setMode("description_film");
      processScenesJsonText(rawText);
      return;
    }
    if (!parsed) {
      setRaccordError(
        "JSON Bước 0 chưa hợp lệ: cần chứa ít nhất mảng 'characters' (diễn viên) hoặc 'environments' (bối cảnh)."
      );
      return;
    }
    if (reply.wasCut && (reply.cut.has(parsed) || !Array.isArray(parsed.environments))) {
      setRaccordError("Gemini bị ngắt giữa chừng nên rắc-co chưa đủ. Hãy nhờ Gemini xuất lại Khối 1 từ đầu.");
      return;
    }

    const chars: NamedCharacterPreset[] = Array.isArray(parsed.characters)
      ? parsed.characters
      : [];
    const envs: NamedEnvironmentPreset[] = Array.isArray(parsed.environments)
      ? parsed.environments
      : [];

    const result: ParsedRaccordData = {
      title: typeof parsed.title === "string" ? parsed.title.trim() : "",
      culturalTheme: parsed.culturalTheme || "Dự Án JSON",
      summary:
        parsed.summary ||
        `Đã đọc ${chars.length} diễn viên và ${envs.length} bối cảnh từ JSON.`,
      characters: chars,
      environments: envs,
    };

    setParsedRaccord(result);
    void autoSaveRaccordToFolder(envs, chars);
    setRaccordNotice(
      `✅ Đã đọc JSON Rắc-co (${chars.length} diễn viên, ${envs.length} bối cảnh) và lưu vào raccord_exports/. Nhấn "Áp Dụng Làm Dự Án Mới" để khóa Rắc-co và chuyển sang Bước 1.`
    );
  };

  const handleRaccordFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const text = await readFiles(e.target.files);
    e.target.value = "";
    setRaccordInput(text);
    processRaccordJsonText(text);
  };

  const handleApplyCleanProjectRaccord = async () => {
    if (!parsedRaccord) return;
    const { characters: chars, environments: envs } = parsedRaccord;
    if (chars.length === 0 && envs.length === 0) return;

    // Phim đang mở đã có cảnh thì cất nó vào Kho Phim, rắc-co mới thuộc về phim mới
    if (filmScenes.length > 0) {
      if (!(await onStartFilm(parsedRaccord.title || undefined))) return;
    } else if (parsedRaccord.title) {
      onRenameFilm(parsedRaccord.title);
    }
    setProjectNamedEnvironments(envs);
    setNamedEnvironments(envs);
    setProjectNamedCharacters(chars);
    setNamedCharacters(chars);

    void autoSaveRaccordToFolder(envs, chars);
    setRaccordNotice(
      `🎉 Đã khóa Rắc-co Dự Án Mới (${chars.length} diễn viên, ${envs.length} bối cảnh). Đang chuyển sang Bước 1...`
    );

    setTimeout(() => {
      setMode("description_film");
    }, 900);
  };

  const handleAppendRaccordToLibrary = () => {
    if (!parsedRaccord) return;
    const { characters: chars, environments: envs } = parsedRaccord;
    if (chars.length === 0 && envs.length === 0) return;

    let updatedEnvs = [...namedEnvironments];
    for (const env of envs) {
      updatedEnvs = addOrUpdateNamedEnvironment(env);
    }
    setNamedEnvironments(updatedEnvs);

    let updatedChars = [...namedCharacters];
    for (const ch of chars) {
      updatedChars = addOrUpdateNamedCharacter(ch);
    }
    setNamedCharacters(updatedChars);

    void autoSaveRaccordToFolder(updatedEnvs, updatedChars);
    setRaccordNotice(
      `✅ Đã thêm ${chars.length} diễn viên và ${envs.length} bối cảnh vào phim đang mở.`
    );
  };

  const handleCopyCurrentRaccord = async () => {
    const payload = {
      characters: namedCharacters,
      environments: namedEnvironments,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleResetRaccordLibrary = () => {
    if (
      !window.confirm(
        "Xóa sạch toàn bộ Diễn viên và Bối cảnh Rắc-co đang lưu?"
      )
    ) {
      return;
    }
    resetStoredNamedEnvironments();
    resetStoredNamedCharacters();
    void resetRaccordFilesOnDisk();
    setNamedEnvironments([]);
    setNamedCharacters([]);
    setParsedRaccord(null);
    setRaccordNotice("Đã dọn sạch kho Rắc-co về 0.");
  };

  // --- STEP 1 HANDLERS (JSON SCENES) ---
  const processScenesJsonText = (rawText: string) => {
    setScenesError(null);
    setScenesNotice(null);

    const parseRes = parseJsonInput(rawText);
    setCutPrompt(null);
    if (!parseRes.reply) {
      setScenesError(parseRes.error || "Không thể đọc JSON Cảnh Quay.");
      return;
    }
    const { reply } = parseRes;

    // Dán nhầm rắc-co vào bước này thì chuyển về bước 0
    if (rawScenesOf(reply.values).length === 0 && reply.values.some(isRaccord)) {
      setRaccordInput(rawText);
      processRaccordJsonText(rawText);
      setMode("pre_production");
      return;
    }

    const { scenes, errors, warnings, cutId } = extractScenes(reply);
    if (scenes.length === 0) {
      setScenesError(
        errors.length > 0
          ? `Các phân cảnh không hợp lệ: ${errors.join(" | ")}`
          : "JSON không đúng định dạng cảnh quay. Cần mảng [ { scene_id, theme, actors, ... } ] hoặc object { scenes: [...] }."
      );
      return;
    }

    if (cutId) {
      setCutPrompt(
        `Khối JSON vừa rồi bị ngắt ở cảnh ${cutId}. Hãy xuất lại từ cảnh đó cho tới hết lượt, trong một khối \`\`\`json\`\`\` duy nhất, đúng định dạng cũ. Không xuất lại các cảnh đã xong trước đó.`
      );
    }

    // Gemini gửi lại vài cảnh đã sửa: thay đúng cảnh cũ, giữ nguyên các cảnh khác
    if (parsedScenes && scenes.length < parsedScenes.length && scenes.every((s) => parsedScenes.some((p) => isSameScene(p, s)))) {
      setParsedScenes(parsedScenes.map((p) => scenes.find((s) => isSameScene(p, s)) ?? p));
      setSceneWarnings(warnings);
      setScenesNotice(`✅ Đã thay ${scenes.length} cảnh vừa sửa vào đúng chỗ. Cả lượt vẫn là ${parsedScenes.length} cảnh.`);
      return;
    }

    setParsedScenes(scenes);
    setSkipFill(new Set());
    setSceneWarnings(warnings);
    const warningSuffix =
      errors.length > 0 ? ` (Bỏ qua ${errors.length} cảnh lỗi: ${errors.join("; ")})` : "";
    setScenesNotice(
      `✅ Đã nạp thành công ${scenes.length} cảnh quay từ JSON!${reply.repaired ? " JSON có vài lỗi cú pháp nhỏ, công cụ đã tự sửa." : ""}${warningSuffix}`
    );
  };

  const handleScenesFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const text = await readFiles(e.target.files);
    e.target.value = "";
    setScenesInput(text);
    processScenesJsonText(text);
  };

  const handlePasteFromClipboard = async (target: "raccord" | "scenes") => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          if (target === "raccord") {
            setRaccordInput(text.trim());
            setRaccordError(null);
          } else {
            setScenesInput(text.trim());
            setScenesError(null);
          }
        }
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyWarnings = async () => {
    const report = sceneWarnings.map((w) => `${w.label}\n${w.items.map((i) => `- ${i}`).join("\n")}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(
        `Công cụ báo những chỗ sau trong JSON không dùng được. Hãy sửa lại các cảnh này, chỉ dùng tên có trong từ điển asset, và trả lại JSON đầy đủ của những cảnh đã sửa:\n\n${report}`
      );
      setWarningsCopied(true);
      setTimeout(() => setWarningsCopied(false), 2000);
    } catch {
      // Trình duyệt không cho chép thì người dùng vẫn đọc được danh sách trên màn hình
    }
  };

  // Đưa vào phim rồi thì lần dán sau so với phim đang có, không so với JSON cũ
  const clearParsed = () => {
    setParsedScenes(null);
    setSceneWarnings([]);
    setScenesNotice(null);
    setScenesInput("");
  };

  const filmHasScenes = filmScenes.length > 0;
  const handleConfirmApplyFilm = async () => {
    if (!parsedScenes || parsedScenes.length === 0) return;
    if (!filmHasScenes) onReplaceFilm(readyScenes);
    else if (!(await onApplyAsNewFilm(readyScenes))) return;
    clearParsed();
  };
  const handleConfirmReplaceFilm = () => {
    if (!window.confirm(`Thay hết ${filmScenes.length} cảnh của phim "${filmName}" bằng ${readyScenes.length} cảnh vừa nạp?\n\nCác cảnh cũ sẽ mất. Muốn giữ bản cũ thì nhân bản phim trong Kho Phim trước.`)) return;
    onReplaceFilm(readyScenes);
    clearParsed();
  };

  // Mọi cảnh vừa nạp đều đã có trong phim, cùng mã và cùng lời kể: đây là bản sửa
  const isRepair = filmHasScenes && Boolean(parsedScenes?.length) && parsedScenes!.every((s) => filmScenes.some((f) => isSameScene(f, s)));

  const handleConfirmJoin = () => {
    if (!parsedScenes || parsedScenes.length === 0) return;
    const r = onJoinScenes(joiningScenes());
    clearParsed();
    setScenesNotice(
      [
        r.added > 0 && `Đã thêm ${r.added} cảnh${r.insertedAfter === null ? " vào cuối phim" : r.insertedAfter === 0 ? " vào đầu phim, đúng chỗ kịch bản bị sót" : `, chèn sau cảnh ${r.insertedAfter}, đúng chỗ kịch bản bị sót`}.`,
        r.replaced > 0 && `Đã thay ${r.replaced} cảnh bằng bản mới.`,
        r.renamed > 0 && `${r.renamed} cảnh có mã trùng cảnh cũ nên đã được đặt mã mới.`,
        `Phim có ${r.scenes.length} cảnh. Dán lượt tiếp theo vào khung trên, hoặc đóng cửa sổ này để xem phim.`,
      ].filter(Boolean).join(" ")
    );
  };

  const totalParsedDuration = (parsedScenes || []).reduce(
    (sum, s) => sum + (s.duration_sec || 6),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#0d0f17] border border-neutral-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl shadow-black overflow-hidden">
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800/80 bg-[#090b12]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 via-red-700 to-purple-800 flex items-center justify-center border border-amber-500/40 shadow-md">
              <FileJson className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white m-0">
                Nạp Dữ Liệu Phim Bằng JSON
              </h2>
              <p className="text-[11px] text-neutral-400 m-0">
                Quy trình 2 bước thuần JSON: Bước 0 (Nạp Rắc-co) → Bước 1 (Nạp Cảnh Quay)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {/* 2-STEP SWITCHER */}
          <div className="grid grid-cols-2 gap-2.5 p-1.5 bg-neutral-950/90 rounded-xl border border-neutral-800">
            <button
              type="button"
              onClick={() => setMode("pre_production")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === "pre_production"
                  ? "bg-gradient-to-r from-amber-600 via-red-600 to-purple-800 text-white shadow-md shadow-amber-950/50"
                  : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900"
              }`}
            >
              <Clapperboard className="w-4 h-4 text-amber-300" />
              <span>Bước 0: Nạp JSON Rắc-co</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-amber-200">
                {namedCharacters.length} NV • {namedEnvironments.length} BC
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode("description_film")}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition-all ${
                mode === "description_film"
                  ? "bg-gradient-to-r from-red-700 to-purple-800 text-white shadow-md shadow-red-950/50"
                  : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900"
              }`}
            >
              <Film className="w-4 h-4 text-amber-300" />
              <span>Bước 1: Nạp JSON Cảnh Quay</span>
              {parsedScenes && parsedScenes.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {parsedScenes.length} cảnh
                </span>
              )}
            </button>
          </div>

          {/* ========================================================== */}
          {/* STEP 0: RACCORD JSON                                       */}
          {/* ========================================================== */}
          {mode === "pre_production" && (
            <div className="flex flex-col gap-4">
              <div className="bg-gradient-to-b from-amber-950/30 via-neutral-950 to-neutral-950 border border-amber-800/50 rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-amber-600/20 border border-amber-500/40 rounded-xl">
                      <Clapperboard className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-amber-200 flex flex-wrap items-center gap-2 m-0">
                        BƯỚC 0: NẠP FILE JSON RẮC-CO (NHÂN VẬT & BỐI CẢNH)
                        {isProjectIsolated() && (
                          <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            🔒 Đang Khóa Rắc-co Dự Án
                          </span>
                        )}
                      </h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5 m-0">
                        Chọn file <code className="text-amber-300">.json</code> Rắc-co hoặc dán trực tiếp JSON chứa <code className="text-purple-300">characters</code> và <code className="text-cyan-300">environments</code>.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={raccordFileInputRef}
                      type="file"
                      accept=".json,.txt,.md,application/json,text/plain"
                      multiple
                      onChange={handleRaccordFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => raccordFileInputRef.current?.click()}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/60 text-xs text-amber-200 font-semibold transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-300" />
                      <span>Chọn File JSON</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePasteFromClipboard("raccord")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-amber-500/50 text-xs text-neutral-300 font-medium hover:bg-neutral-800 transition-all"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Dán Clipboard</span>
                    </button>

                    {raccordInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setRaccordInput("");
                          setParsedRaccord(null);
                          setRaccordError(null);
                          setRaccordNotice(null);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-red-500/50 text-xs text-neutral-400 hover:text-red-300 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* JSON Textarea */}
                <textarea
                  rows={8}
                  value={raccordInput}
                  onChange={(e) => {
                    setRaccordInput(e.target.value);
                    if (raccordError) setRaccordError(null);
                  }}
                  placeholder={`Dán nội dung JSON Rắc-co vào đây hoặc nhấn "Chọn File JSON" ở trên...\nVí dụ:\n{\n  "characters": [ ... ],\n  "environments": [ ... ]\n}`}
                  className="w-full bg-black/80 border border-neutral-800 rounded-xl p-3.5 text-xs text-neutral-200 font-mono focus:outline-none focus:border-amber-500 resize-y leading-relaxed"
                />

                {raccordError && (
                  <div className="p-3 bg-red-950/80 border border-red-700 rounded-xl text-xs text-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{raccordError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyCurrentRaccord}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] text-neutral-300 font-medium transition-all"
                    >
                      {copyFeedback ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Đã Copy Rắc-co!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-purple-400" />
                          <span>Copy Rắc-co Hiện Tại</span>
                        </>
                      )}
                    </button>

                    {(namedCharacters.length > 0 || namedEnvironments.length > 0) && (
                      <button
                        type="button"
                        onClick={handleResetRaccordLibrary}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-red-950/60 border border-neutral-800 hover:border-red-700/60 text-[11px] text-neutral-400 hover:text-red-300 font-medium transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Rắc-co</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => processRaccordJsonText(raccordInput)}
                    disabled={!raccordInput.trim()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 via-red-600 to-purple-700 hover:from-amber-500 hover:to-purple-600 text-white font-bold text-xs shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <FileJson className="w-4 h-4 text-amber-200" />
                    <span>📥 Nạp & Kiểm Tra JSON Rắc-co</span>
                  </button>
                </div>
              </div>

              {raccordNotice && (
                <div className="p-3.5 bg-emerald-950/60 border border-emerald-600/60 rounded-xl text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{raccordNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode("description_film")}
                    className="text-xs font-bold underline text-emerald-300 hover:text-white"
                  >
                    Sang Bước 1: Nạp Cảnh Quay →
                  </button>
                </div>
              )}

              {/* PREVIEW PARSED RACCORD */}
              {parsedRaccord && (
                <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-5 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-200 uppercase tracking-wider">
                          DỮ LIỆU RẮC-CO ĐÃ ĐỌC TỪ JSON
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-mono">
                          {parsedRaccord.culturalTheme}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 mt-1 m-0">{parsedRaccord.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyCleanProjectRaccord}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold text-xs shadow-lg transition-all"
                      >
                        <Check className="w-4 h-4" />
                        <span>✨ Áp Dụng Làm Dự Án Mới</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAppendRaccordToLibrary}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs text-neutral-300 font-medium transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm Vào Phim Đang Mở</span>
                      </button>
                    </div>
                  </div>

                  {/* CHARACTERS */}
                  <div className="flex flex-col gap-2.5">
                    <h4 className="text-xs font-bold text-purple-300 flex items-center gap-2 m-0">
                      <Users className="w-4 h-4 text-purple-400" />
                      DIỄN VIÊN ({parsedRaccord.characters.length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {parsedRaccord.characters.map((char, cIdx) => (
                        <div
                          key={char.id || cIdx}
                          className="bg-black/60 border border-purple-900/40 rounded-xl p-3 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-neutral-200">{char.name}</span>
                            <span className="text-[10px] font-mono text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40">
                              {char.id}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10px]">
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
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ENVIRONMENTS */}
                  <div className="flex flex-col gap-2.5 pt-2 border-t border-neutral-800/60">
                    <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-2 m-0">
                      <Compass className="w-4 h-4 text-cyan-400" />
                      BỐI CẢNH ({parsedRaccord.environments.length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {parsedRaccord.environments.map((env, eIdx) => (
                        <div
                          key={env.id || eIdx}
                          className="bg-black/60 border border-cyan-900/40 rounded-xl p-3 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-neutral-200">{env.name}</span>
                            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                              {env.id}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10px]">
                            <span className="bg-neutral-800 text-cyan-300 px-2 py-0.5 rounded">
                              Theme: <b>{env.theme}</b>
                            </span>
                            <span className="bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
                              Sky: <b>{env.lighting?.sky_preset || "foggy_night"}</b>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* STEP 1: SCENES JSON                                        */}
          {/* ========================================================== */}
          {mode === "description_film" && (
            <div className="flex flex-col gap-4">
              {/* Active Raccord Info Bar */}
              <div className="bg-purple-950/40 border border-purple-800/60 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-neutral-300 text-[11px]">
                    <strong className="text-purple-300">Rắc-co đang áp dụng:</strong>{" "}
                    {namedCharacters.length} diễn viên • {namedEnvironments.length} bối cảnh
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMode("pre_production")}
                  className="text-purple-300 hover:text-white underline text-[11px] font-mono transition-all"
                >
                  ← Quay lại Bước 0 (Nạp JSON Rắc-co)
                </button>
              </div>

              {/* Scenes JSON Input Card */}
              <div className="bg-gradient-to-b from-purple-950/30 via-neutral-950 to-neutral-950 border border-purple-800/50 rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-purple-600/20 border border-purple-500/40 rounded-xl">
                      <Film className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white m-0">
                        BƯỚC 1: NẠP FILE JSON CẢNH QUAY
                      </h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5 m-0">
                        Chọn file <code className="text-amber-300">.json</code> hoặc dán mảng JSON các cảnh quay (<code className="text-purple-300">[ &#123; scene_id, theme, actors, ... &#125; ]</code>) để tạo phim.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={scenesFileInputRef}
                      type="file"
                      accept=".json,.txt,.md,application/json,text/plain"
                      multiple
                      onChange={handleScenesFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => scenesFileInputRef.current?.click()}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/60 text-xs text-amber-200 font-semibold transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-300" />
                      <span>Chọn File JSON</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePasteFromClipboard("scenes")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-purple-500/50 text-xs text-neutral-300 font-medium hover:bg-neutral-800 transition-all"
                    >
                      <Copy className="w-3.5 h-3.5 text-purple-400" />
                      <span>Dán Clipboard</span>
                    </button>

                    {scenesInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setScenesInput("");
                          setParsedScenes(null);
                          setScenesError(null);
                          setScenesNotice(null);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-red-500/50 text-xs text-neutral-400 hover:text-red-300 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  rows={9}
                  value={scenesInput}
                  onChange={(e) => {
                    setScenesInput(e.target.value);
                    if (scenesError) setScenesError(null);
                  }}
                  placeholder={`Dán nội dung JSON cảnh quay vào đây hoặc nhấn "Chọn File JSON" ở trên...\nVí dụ:\n[\n  {\n    "scene_id": "scene_01",\n    "title": "Cảnh 1: Bóng Đêm Nghĩa Địa",\n    "duration_sec": 6,\n    "theme": "rural_graveyard",\n    "actors": [ ... ],\n    "dialogue": "..."\n  }\n]`}
                  className="w-full bg-black/80 border border-neutral-800 rounded-xl p-3.5 text-xs text-neutral-200 font-mono focus:outline-none focus:border-purple-500 resize-y leading-relaxed"
                />

                {scenesError && (
                  <div className="p-3 bg-red-950/80 border border-red-700 rounded-xl text-xs text-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{scenesError}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => processScenesJsonText(scenesInput)}
                    disabled={!scenesInput.trim()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-700 via-amber-700 to-purple-800 hover:from-red-600 hover:to-purple-700 text-white font-bold text-xs shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <FileJson className="w-4 h-4 text-amber-200" />
                    <span>📥 Nạp JSON Cảnh Quay</span>
                  </button>
                </div>
              </div>

              <ScriptProgressPanel script={script} onChangeScript={onChangeScript} scenes={filmScenes} />

              {scenesNotice && (
                <div className="p-3.5 bg-emerald-950/60 border border-emerald-600/60 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{scenesNotice}</span>
                </div>
              )}

              {cutPrompt && (
                <div className="p-4 bg-amber-950/50 border border-amber-600/70 rounded-xl text-xs text-amber-100 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    Gemini bị ngắt giữa chừng nên lượt này còn thiếu cảnh. Các cảnh viết xong vẫn dùng được: nối chúng vào phim rồi xin phần còn lại.
                  </span>
                  <CopyButton text={cutPrompt} label="Chép lời nhắc xin phần còn lại" />
                </div>
              )}

              {parsedScenes && sceneWarnings.length > 0 && (
                <div className="p-4 bg-amber-950/50 border border-amber-600/70 rounded-xl text-xs text-amber-100 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      {sceneWarnings.reduce((n, w) => n + w.items.length, 0)} chỗ trong {sceneWarnings.length} cảnh sẽ khác với JSON
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWarnings}
                      className="px-3 py-1.5 rounded-lg bg-amber-800/60 hover:bg-amber-700/70 font-semibold flex items-center gap-1.5"
                    >
                      {warningsCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {warningsCopied ? "Đã chép" : "Chép để gửi Gemini sửa"}
                    </button>
                  </div>
                  <div className="max-h-52 overflow-y-auto flex flex-col gap-2 pr-1">
                    {sceneWarnings.map((w) => (
                      <div key={w.label}>
                        <div className="font-semibold text-amber-300">{w.label}</div>
                        <ul className="list-disc pl-5 m-0 text-amber-100/90">
                          {w.items.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <span className="text-[11px] text-amber-200/70">
                    Vẫn áp dụng phim được. Muốn đúng ý thì sửa các chỗ này trong JSON rồi nạp lại.
                  </span>
                </div>
              )}

              {parsedScenes && parsedScenes.length > 0 && (
                <FilmCheckPanel scenes={parsedScenes} filled={readyScenes} added={film.added} fill={fill} onToggleFill={setFill} skip={skipFill} onChangeSkip={setSkipFill} />
              )}

              {/* PREVIEW PARSED SCENES & APPLY */}
              {parsedScenes && parsedScenes.length > 0 && (
                <div className="bg-neutral-900/90 border border-emerald-700/50 rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                        DANH SÁCH CẢNH QUAY SẴN SÀNG ({parsedScenes.length} CẢNH • {totalParsedDuration}s)
                      </span>
                    </div>
                  </div>

                  <div className="max-h-64 overflow-y-auto flex flex-col gap-2 pr-1">
                    {parsedScenes.map((sc, idx) => (
                      <div
                        key={sc.scene_id || idx}
                        className="bg-black/60 border border-neutral-800 rounded-xl p-3 flex flex-col gap-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-amber-200">
                            {idx + 1}. {sc.title || sc.scene_id}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10px] font-mono">
                            <span className="px-2 py-0.5 rounded bg-neutral-800 text-cyan-300">
                              {sc.theme}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-neutral-800 text-purple-300">
                              {sc.actors?.length || 0} diễn viên
                            </span>
                            <span className="px-2 py-0.5 rounded bg-neutral-800 text-amber-300">
                              {sc.duration_sec || 6}s
                            </span>
                          </div>
                        </div>
                        {sc.dialogue && (
                          <p className="text-[11px] text-neutral-400 line-clamp-2 m-0">
                            “{sc.dialogue}”
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {filmHasScenes && (
                      <button
                        type="button"
                        onClick={handleConfirmJoin}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-lg"
                      >
                        {isRepair ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        <span>
                          {isRepair
                            ? `Thay ${parsedScenes.length} cảnh đã sửa vào phim "${filmName}", giữ nguyên các cảnh khác`
                            : `Nối vào phim "${filmName}" (đang có ${filmScenes.length} cảnh, thêm ${parsedScenes.length})`}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleConfirmApplyFilm()}
                      className={filmHasScenes
                        ? "flex-1 py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                        : "flex-1 py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"}
                    >
                      <Play className="w-4 h-4" />
                      <span>{filmHasScenes ? "Làm thành một phim mới (phim đang mở vẫn được giữ)" : `Áp dụng ${parsedScenes.length} cảnh vào phim để xem`}</span>
                    </button>
                    {filmHasScenes && !isRepair && (
                      <button
                        type="button"
                        onClick={handleConfirmReplaceFilm}
                        className="py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-red-950/60 border border-neutral-800 text-neutral-400 hover:text-red-300 text-xs flex items-center justify-center transition-all"
                      >
                        Thay hết cảnh của phim đang mở
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
