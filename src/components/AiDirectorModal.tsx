import React, { useState, useEffect, useMemo, useRef } from "react";
import type {
  DirectorSceneScript,
  NamedEnvironmentPreset,
  NamedCharacterPreset,
} from "../engine/types";
import { validateDirectorScript } from "../engine/layoutRouter";
import { dressFilm } from "../engine/places";
import { fillFilm } from "../engine/autoDirect";
import { repairFilm, repairIncoming } from "../engine/repairFilm";
import { rawScenesOf, readGeminiReply, type GeminiReply } from "../engine/geminiReply";
import { isSameScene, lookalikes, tellsNewPart, uniqueIds, type JoinResult } from "../engine/filmAssembly";
import { getCachedVoiceEntry } from "../engine/ttsService";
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
import { Check, ClipboardPaste, Copy, Trash2, Upload } from "lucide-react";
import { button, Heading, input, link, Note, Notice, primary, Segments, sidebar } from "./studio/ui";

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
type SceneChoice = "replace" | "new";
const SCENE_CHOICES = [["replace", "Thay cảnh cũ"], ["new", "Thêm cảnh mới"]] as const;

interface SceneWarnings {
  label: string;
  items: string[];
}

interface AiDirectorModalProps {
  isOpen: boolean;
  onWatch: () => void;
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
  onJoinScenes: (scenes: DirectorSceneScript[], replacing?: ReadonlyMap<string, string>) => JoinResult;
  initialMode?: AiModalMode;
}

type StepMode = "pre_production" | "description_film";

function normalizeStepMode(m?: AiModalMode): StepMode {
  if (m === "pre_production") return "pre_production";
  return "description_film";
}

function parseJsonInput(input: string): { reply?: GeminiReply; error?: string } {
  if (!input?.trim()) return { error: "Ô này đang trống. Hãy dán JSON hoặc chọn file." };
  try {
    const reply = readGeminiReply(input);
    if (reply.values.length === 0) return { error: "Không thấy khối JSON nào trong đoạn vừa dán. Hãy chép cả câu trả lời của Gemini." };
    return { reply };
  } catch (err) {
    return { error: `Không thể đọc cú pháp JSON. ${err instanceof Error ? err.message : err}. Hãy nhờ Gemini xuất lại khối JSON này.` };
  }
}

const isRaccord = (v: any) => Boolean(v && !Array.isArray(v) && !v.scenes && !v.sceneScripts && (Array.isArray(v.characters) || Array.isArray(v.environments)));
const readFiles = async (files: FileList) =>
  (await Promise.all([...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map((f) => f.text()))).join("\n```\n");

export const AiDirectorModal: React.FC<AiDirectorModalProps> = ({
  isOpen,
  onWatch,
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
  }, [isOpen, initialMode, filmId]);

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
  // Sửa chỗ JSON ghi trái với lời kể hoặc trái với cảnh bên cạnh, rồi mới bù chỗ thiếu
  const [mend, setMend] = useState<boolean>(true);
  const repaired = useMemo(() => repairFilm(dressed, { cast: namedCharacters, skip: skipFill }), [dressed, namedCharacters, skipFill]);
  const mended = mend ? repaired.scenes : dressed;
  const film = useMemo(() => fillFilm(mended, skipFill), [mended, skipFill]);
  const readyScenes = fill ? film.scenes : mended;
  // Cảnh có vẻ là bản sửa mà lời kể hoặc mã đã khác: người dùng quyết thay cảnh cũ hay thêm cảnh mới
  const alike = useMemo(() => lookalikes(filmScenes, parsedScenes ?? []), [filmScenes, parsedScenes]);
  const guess = useMemo((): SceneChoice | undefined => (tellsNewPart(filmScenes, alike, script) ? "new" : undefined), [filmScenes, alike, script]);
  const [choices, setChoices] = useState<Record<string, SceneChoice>>({});
  useEffect(() => setChoices({}), [parsedScenes]);
  const choiceOf = (id: string) => choices[id] ?? guess;
  const undecided = alike.filter((l) => !choiceOf(l.scene.scene_id)).length;
  const replacing = useMemo(() => new Map(alike.filter((l) => (choices[l.scene.scene_id] ?? guess) === "replace").map((l) => [l.scene.scene_id, filmScenes[l.at].scene_id])), [alike, choices, guess, filmScenes]);
  /** Nối tiếp hoặc thay cảnh trong phim đang có: tông màu theo phim đó. Thay cả phim thì không dính gì tới phim cũ. */
  const joining = useMemo(() => {
    if (!filmScenes.length || !parsedScenes?.length) return null;
    const joined = dressFilm(parsedScenes, namedEnvironments, filmScenes);
    // Cảnh đang có trong phim chỉ để đối chiếu, không bị sửa theo
    const repair = repairIncoming(filmScenes, joined, script, { cast: namedCharacters, skip: skipFill }, replacing);
    const base = mend ? repair.scenes : joined;
    const filled = fillFilm(base, skipFill, undefined, repair.place);
    return { repair, scenes: fill ? filled.scenes : base, added: filled.added };
  }, [filmScenes, parsedScenes, namedEnvironments, namedCharacters, script, skipFill, mend, fill, replacing]);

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
      culturalTheme: parsed.culturalTheme || "Rắc-co",
      summary:
        parsed.summary ||
        `${chars.length} nhân vật, ${envs.length} bối cảnh.`,
      characters: chars,
      environments: envs,
    };

    setParsedRaccord(result);
    void autoSaveRaccordToFolder(envs, chars);
    setRaccordNotice(
      `Đã đọc ${chars.length} nhân vật và ${envs.length} bối cảnh. Xem lại bên dưới rồi bấm nút xanh ở cuối trang.`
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
      `Phim đã dùng rắc-co này (${chars.length} nhân vật, ${envs.length} bối cảnh). Đang chuyển sang Bước 1...`
    );
    // Dùng xong thì dọn ô, để phim sau không nạp nhầm rắc-co của phim này
    setRaccordInput("");
    setParsedRaccord(null);

    setTimeout(() => {
      setMode("description_film");
      setRaccordNotice(null);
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
      `Đã thêm ${chars.length} nhân vật và ${envs.length} bối cảnh vào phim đang mở.`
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
        "Xoá hết nhân vật và bối cảnh trong rắc-co của phim này?"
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
    setRaccordNotice("Đã xoá rắc-co của phim này.");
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
      setScenesNotice(`Đã thay ${scenes.length} cảnh vừa sửa vào đúng chỗ. Cả lượt vẫn là ${parsedScenes.length} cảnh.`);
      return;
    }

    setParsedScenes(scenes);
    setSkipFill(new Set());
    setSceneWarnings(warnings);
    const warningSuffix =
      errors.length > 0 ? ` (Bỏ qua ${errors.length} cảnh lỗi: ${errors.join("; ")})` : "";
    setScenesNotice(
      `Đã đọc ${scenes.length} cảnh. Xem lại rồi bấm nút xanh ở cuối trang.${reply.repaired ? " JSON có vài lỗi cú pháp nhỏ, công cụ đã tự sửa." : ""}${warningSuffix}`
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

  // Mọi cảnh vừa nạp đều thay cho một cảnh đã có: đây là bản sửa
  const swaps = (parsedScenes ?? []).filter((s) => replacing.has(s.scene_id) || filmScenes.some((f) => isSameScene(f, s))).length;
  const isRepair = filmHasScenes && Boolean(parsedScenes?.length) && swaps === parsedScenes!.length;

  const handleConfirmJoin = () => {
    if (!parsedScenes || parsedScenes.length === 0) return;
    const r = onJoinScenes(joining?.scenes ?? readyScenes, replacing);
    clearParsed();
    setScenesNotice(
      [
        r.added > 0 && `Đã thêm ${r.added} cảnh${r.insertedAfter === null ? " vào cuối phim" : r.insertedAfter === 0 ? " vào đầu phim, đúng chỗ kịch bản bị sót" : `, chèn sau cảnh ${r.insertedAfter}, đúng chỗ kịch bản bị sót`}.`,
        r.replaced > 0 && `Đã thay ${r.replaced} cảnh bằng bản mới.`,
        r.renamed > 0 && `${r.renamed} cảnh có mã trùng cảnh cũ nên đã được đặt mã mới.`,
        `Phim có ${r.scenes.length} cảnh. Dán lượt tiếp theo vào khung trên, hoặc sang bước Xem phim.`,
      ].filter(Boolean).join(" ")
    );
  };

  const totalParsedDuration = (parsedScenes || []).reduce(
    (sum, s) => sum + (s.duration_sec || 6),
    0
  );

  const hasRaccord = namedCharacters.length + namedEnvironments.length > 0;
  const steps = [
    { id: "pre_production" as const, name: "Bước 0: Rắc-co", note: hasRaccord ? `${namedCharacters.length} nhân vật, ${namedEnvironments.length} bối cảnh` : "Chưa có" },
    { id: "description_film" as const, name: "Bước 1: Cảnh quay", note: filmHasScenes ? `Phim có ${filmScenes.length} cảnh` : "Chưa có" },
  ];
  /** Ô dán JSON và các nút của nó, hai bước dùng chung một kiểu */
  const source = (o: { value: string; onChange: (text: string) => void; fileRef: React.RefObject<HTMLInputElement | null>; onFile: (e: React.ChangeEvent<HTMLInputElement>) => void; onPaste: () => void; onClear: () => void; onRead: () => void; read: string; done: boolean; label: string; placeholder: string }) => (
    <>
      <div className="flex flex-wrap gap-2">
        <input ref={o.fileRef} type="file" accept=".json,.txt,.md,application/json,text/plain" multiple onChange={o.onFile} className="hidden" />
        <button type="button" className={button} onClick={() => o.fileRef.current?.click()}><Upload className="w-4 h-4" />Chọn file</button>
        <button type="button" className={button} onClick={o.onPaste}><ClipboardPaste className="w-4 h-4" />Dán</button>
        {o.value && <button type="button" className={button} onClick={o.onClear}><Trash2 className="w-4 h-4" />Xoá ô này</button>}
        <button type="button" className={`${o.done ? button : primary} ml-auto`} onClick={o.onRead} disabled={!o.value.trim()}>{o.read}</button>
      </div>
      <textarea rows={o.done ? 4 : 12} value={o.value} onChange={(e) => o.onChange(e.target.value)} aria-label={o.label} placeholder={o.placeholder} className={`${input} font-mono text-[13px] resize-y leading-relaxed`} />
    </>
  );

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_380px]">
      <main className="min-w-0 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-5 flex flex-col gap-4">
            <div role="group" aria-label="Các bước nạp phim" className="grid grid-cols-2 gap-2">
              {steps.map((s) => (
                <button key={s.id} type="button" aria-pressed={mode === s.id} onClick={() => setMode(s.id)}
                  className={`rounded-lg border-2 px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-white ${mode === s.id ? "bg-panel border-pick" : "bg-rail border-line hover:border-ink3"}`}>
                  <span className="block text-[15px] font-semibold">{s.name}</span>
                  <span className="block text-[13px] text-ink3">{s.note}</span>
                </button>
              ))}
            </div>

            {mode === "pre_production" && (
              <>
                <Note>Dán câu trả lời của Gemini có danh sách nhân vật và bối cảnh. Rắc-co giữ cho nhân vật và nơi chốn giống nhau suốt phim.</Note>
                {source({
                  value: raccordInput, label: "JSON rắc-co", placeholder: "Dán JSON rắc-co vào đây, hoặc bấm Chọn file", read: "Đọc rắc-co", done: Boolean(parsedRaccord),
                  onChange: (text) => { setRaccordInput(text); if (raccordError) setRaccordError(null); },
                  fileRef: raccordFileInputRef, onFile: handleRaccordFileUpload, onPaste: () => void handlePasteFromClipboard("raccord"),
                  onClear: () => { setRaccordInput(""); setParsedRaccord(null); setRaccordError(null); setRaccordNotice(null); },
                  onRead: () => processRaccordJsonText(raccordInput),
                })}
                {raccordError && <Notice tone="danger">{raccordError}</Notice>}
                {raccordNotice && <Notice tone="good">{raccordNotice} {!parsedRaccord && <button type="button" className={link} onClick={() => setMode("description_film")}>Sang Bước 1</button>}</Notice>}
                {parsedRaccord && (
                  <section className="flex flex-col gap-4">
                    <div>
                      <Heading>{parsedRaccord.title || "Rắc-co vừa đọc"}</Heading>
                      <Note>{parsedRaccord.culturalTheme}. {parsedRaccord.summary}</Note>
                    </div>
                    {[
                      { name: "Nhân vật", list: parsedRaccord.characters.map((c) => ({ id: c.id, name: c.name, about: [c.base, c.costume, c.face].filter(Boolean).join(", ") })) },
                      { name: "Bối cảnh", list: parsedRaccord.environments.map((e) => ({ id: e.id, name: e.name, about: `${e.theme}, ${e.lighting?.sky_preset || "foggy_night"}` })) },
                    ].map((group) => (
                      <div key={group.name} className="flex flex-col gap-2">
                        <h3 className="m-0 text-[13px] font-semibold text-ink2">{group.name} ({group.list.length})</h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                          {group.list.map((x, i) => (
                            <div key={x.id || i} className="rounded-lg bg-panel border border-line px-3 py-2 min-w-0">
                              <div className="font-semibold">{x.name}</div>
                              <div className="text-xs text-ink3 break-words">{x.id}<br />{x.about}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </section>
                )}
              </>
            )}

            {mode === "description_film" && (
              <>
                <Note>Dán nguyên câu trả lời từng lượt của Gemini. Lượt sau tự nối vào phim đang mở.</Note>
                {source({
                  value: scenesInput, label: "JSON cảnh quay", placeholder: "Dán JSON cảnh quay vào đây, hoặc bấm Chọn file", read: "Đọc cảnh quay", done: Boolean(parsedScenes?.length),
                  onChange: (text) => { setScenesInput(text); if (scenesError) setScenesError(null); },
                  fileRef: scenesFileInputRef, onFile: handleScenesFileUpload, onPaste: () => void handlePasteFromClipboard("scenes"),
                  onClear: () => { setScenesInput(""); setParsedScenes(null); setScenesError(null); setScenesNotice(null); },
                  onRead: () => processScenesJsonText(scenesInput),
                })}
                {scenesError && <Notice tone="danger">{scenesError}</Notice>}
                {scenesNotice && <Notice tone="good">{scenesNotice} {!parsedScenes && filmHasScenes && <button type="button" className={link} onClick={onWatch}>Xem phim</button>}</Notice>}
                {cutPrompt && (
                  <Notice tone="warn">
                    <div className="flex flex-col items-start gap-2">
                      Gemini bị ngắt giữa chừng nên lượt này còn thiếu cảnh. Các cảnh viết xong vẫn dùng được: nối chúng vào phim rồi xin phần còn lại.
                      <CopyButton text={cutPrompt} label="Chép lời nhắc xin phần còn lại" />
                    </div>
                  </Notice>
                )}
                {parsedScenes && sceneWarnings.length > 0 && (
                  <Notice tone="warn">
                    <div className="flex flex-col items-start gap-2">
                      <b className="text-ink">{sceneWarnings.reduce((n, w) => n + w.items.length, 0)} chỗ trong {sceneWarnings.length} cảnh sẽ khác với JSON</b>
                      <div className="max-h-52 w-full overflow-y-auto flex flex-col gap-2">
                        {sceneWarnings.map((w) => (
                          <div key={w.label}>
                            <div className="font-semibold">{w.label}</div>
                            <ul className="list-disc pl-5 m-0">{w.items.map((item) => <li key={item}>{item}</li>)}</ul>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={handleCopyWarnings} className={button}>
                        {warningsCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{warningsCopied ? "Đã chép" : "Chép để gửi Gemini sửa"}
                      </button>
                      Vẫn dùng được phim này. Muốn đúng ý thì sửa các chỗ này trong JSON rồi nạp lại.
                    </div>
                  </Notice>
                )}
                {parsedScenes && parsedScenes.length > 0 && (
                  <>
                    {alike.length > 0 && (
                      <section aria-label="Cảnh giống cảnh đã có" className="flex flex-col gap-2.5 rounded-lg border border-edge p-3 text-[13px] text-ink2">
                        <Heading>{alike.length} cảnh vừa dán giống cảnh đã có trong phim</Heading>
                        <Note>{guess ? "Lời của các cảnh này là đoạn kịch bản phim chưa kể, nên công cụ coi là cảnh mới. Không đúng thì chọn lại." : "Nếu đây là bản sửa thì chọn Thay cảnh cũ. Bản cũ vẫn lấy lại được bằng nút Hoàn tác."}</Note>
                        {alike.length > 1 && (
                          <div className="flex flex-wrap gap-2">
                            {SCENE_CHOICES.map(([value, name]) => <button key={value} type="button" className={button} onClick={() => setChoices(Object.fromEntries(alike.map((l) => [l.scene.scene_id, value])))}>{name} hết {alike.length} cảnh</button>)}
                          </div>
                        )}
                        <ul className="m-0 p-0 list-none flex flex-col divide-y divide-line max-h-96 overflow-y-auto">
                          {alike.map(({ scene: s, at, by }) => {
                            const old = filmScenes[at];
                            return (
                              <li key={s.scene_id} className="py-2.5 flex flex-col gap-1.5">
                                <span className="font-semibold text-ink">{by === "id" ? "Trùng mã" : "Trùng lời kể"} với cảnh {at + 1}. {old.title}</span>
                                <span>Lời cũ: {old.dialogue || "không có lời"}</span>
                                {by === "id" && <span className="text-ink">Lời mới: {s.dialogue || "không có lời"}</span>}
                                <span className="self-start"><Segments label={`Cảnh ${at + 1}`} value={choiceOf(s.scene_id) ?? ""} options={SCENE_CHOICES} onPick={(v) => { if (v) setChoices({ ...choices, [s.scene_id]: v }); }} /></span>
                                {by === "id" && choiceOf(s.scene_id) === "replace" && getCachedVoiceEntry(old) && <span className="text-warn">Cảnh này đang có giọng đọc lời cũ. Thay xong phải nạp giọng mới cho cảnh.</span>}
                                {by === "id" && choiceOf(s.scene_id) === "replace" && old.footage && <span className="text-warn">Cảnh này đang dùng video hoặc ảnh của bạn. Thay xong phải chọn lại file.</span>}
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    )}
                    <FilmCheckPanel scenes={parsedScenes} filled={joining?.scenes ?? readyScenes} added={joining?.added ?? film.added} repair={joining?.repair ?? repaired} mend={mend} onToggleMend={setMend} fill={fill} onToggleFill={setFill} skip={skipFill} onChangeSkip={setSkipFill} />
                    <section className="flex flex-col gap-2">
                      <Heading>{parsedScenes.length} cảnh vừa đọc, dài {Math.round(totalParsedDuration)} giây</Heading>
                      <ol className="m-0 p-0 list-none rounded-lg border border-line divide-y divide-line">
                        {parsedScenes.map((sc, idx) => (
                          <li key={sc.scene_id || idx} className="px-3 py-2 flex gap-3">
                            <span className="w-6 shrink-0 text-ink3 text-right">{idx + 1}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{sc.title || sc.scene_id}</span>
                              {sc.dialogue && <span className="block text-[13px] text-ink2 line-clamp-2">{sc.dialogue}</span>}
                            </span>
                            <span className="shrink-0 text-right text-xs text-ink3">{sc.duration_sec || 6} giây<br />{sc.actors?.length || 0} nhân vật</span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Việc tiếp theo luôn nằm dưới cùng, không phải cuộn đi tìm */}
        {mode === "pre_production" && parsedRaccord && (
          <footer className="shrink-0 border-t border-line bg-panel px-5 py-3 flex flex-wrap items-center justify-end gap-2">
            <button type="button" className={button} onClick={handleAppendRaccordToLibrary}>Thêm vào rắc-co đang có</button>
            <button type="button" className={primary} onClick={() => void handleApplyCleanProjectRaccord()}>{filmHasScenes ? "Làm phim mới với rắc-co này" : "Dùng rắc-co này"}</button>
          </footer>
        )}
        {mode === "description_film" && parsedScenes && parsedScenes.length > 0 && (
          <footer className="shrink-0 border-t border-line bg-panel px-5 py-3 flex flex-wrap items-center justify-end gap-2">
            {filmHasScenes && !isRepair && (
              <button type="button" className={`${button} text-danger!`} onClick={handleConfirmReplaceFilm}>Thay hết cảnh cũ</button>
            )}
            {filmHasScenes && <button type="button" className={button} title="Phim đang mở vẫn được giữ trong Kho phim" onClick={() => void handleConfirmApplyFilm()}>Làm thành phim mới</button>}
            {filmHasScenes
              ? <button type="button" className={primary} disabled={undecided > 0} onClick={handleConfirmJoin}>{undecided ? `Chọn thay hay thêm cho ${undecided} cảnh ở trên` : isRepair ? `Thay ${parsedScenes.length} cảnh đã sửa` : swaps ? `Thay ${swaps} cảnh, thêm ${parsedScenes.length - swaps} cảnh` : `Nối ${parsedScenes.length} cảnh vào phim đang mở`}</button>
              : <button type="button" className={primary} onClick={() => void handleConfirmApplyFilm()}>Đưa {parsedScenes.length} cảnh vào phim</button>}
          </footer>
        )}
      </main>

      <aside aria-label="Kịch bản và rắc-co của phim" className={sidebar}>
        <ScriptProgressPanel script={script} onChangeScript={onChangeScript} scenes={filmScenes} />
        <section className="border-t border-line pt-3.5 flex flex-col gap-2.5">
          <Heading>Rắc-co của phim</Heading>
          {hasRaccord ? (
            <>
              <Note>{isProjectIsolated() ? "Đang khoá cho riêng phim này." : "Đang dùng chung."}</Note>
              <dl className="m-0 text-[13px] flex flex-col gap-1.5">
                <div><dt className="text-ink3">Nhân vật</dt><dd className="m-0">{namedCharacters.map((c) => c.name).join(", ") || "Chưa có"}</dd></div>
                <div><dt className="text-ink3">Bối cảnh</dt><dd className="m-0">{namedEnvironments.map((e) => e.name).join(", ") || "Chưa có"}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={button} onClick={() => void handleCopyCurrentRaccord()}>{copyFeedback ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copyFeedback ? "Đã chép" : "Chép rắc-co"}</button>
                <button type="button" className={`${button} text-danger!`} onClick={handleResetRaccordLibrary}><Trash2 className="w-4 h-4" />Xoá rắc-co</button>
              </div>
            </>
          ) : <Note>Phim này chưa có rắc-co. Nạp ở Bước 0.</Note>}
        </section>
      </aside>
    </div>
  );
};
