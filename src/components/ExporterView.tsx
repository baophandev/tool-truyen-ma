import React, { useState, useEffect, useRef } from "react";
import type { DirectorSceneScript, FilmGenreId, NamedCharacterPreset } from "../engine/types";
import { SceneRenderer } from "../engine/SceneRenderer";
import { footageStill, heardScene } from "../engine/footage";
import { FootageView } from "./FootageView";
import { createExportStage } from "../engine/exportStage";
import {
  downloadFile,
  downloadJson,
  drawCinemaSubtitle,
  exportSvgFile,
  exportPngSnapshot,
  ExportStopped,
  recordScenesToVideo,
  type VideoExportFormat,
} from "../engine/exportUtils";
import { clearParts, partKeys, partsSize, whichSaved } from "../engine/exportParts";
import { introSegment } from "../engine/intro/render";
import { introSeconds, type IntroSpec } from "../engine/intro/spec";
import { castOf } from "../engine/thumbnail/spec";
import { auditYouTubeRetention } from "../engine/retentionAudit";
import { detectFilmGenre, generateYouTubePackaging, GENRE_PACKS } from "../engine/youtubePackaging";
import { fileNameOf } from "../engine/filmStorage";
import { ExportChecks } from "./ExportChecks";
import { validateDirectorScript } from "../engine/layoutRouter";
import {
  loadGoogleDocsConfig,
  saveGoogleDocsConfig,
  connectGoogleDocs,
  disconnectGoogleDocs,
  isGoogleDocsConnected,
  syncToGoogleDocs,
  getGoogleDocUrl,
  buildGoogleDocPayload,
  getDirectorAssetFiles,
  APPS_SCRIPT_TEMPLATE,
  type GoogleDocsConfig,
} from "../engine/googleDocsSync";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { SceneStrip } from "./studio/SceneStrip";
import { button, Field, Fold, Heading, input, link, Note, Notice, Pick, primary, Progress, Segments, sidebar, Tick } from "./studio/ui";
import { useThumbnails } from "./studio/useThumbnails";

interface ExporterViewProps {
  filmName: string;
  /** Kịch bản gốc, để báo chỗ sót trước khi xuất */
  script: string;
  scenes?: DirectorSceneScript[];
  currentScene: DirectorSceneScript;
  currentSceneIndex: number;
  onSelectScene: (index: number) => void;
  onImportScene: (newScene: DirectorSceneScript) => void;
  onOpenCover: () => void;
  /** Intro đang được chọn cho phim */
  intro?: IntroSpec;
  characters: NamedCharacterPreset[];
  onOpenIntro: () => void;
  onOpenAiDirector?: (mode?: "full_film" | "re_direct_scene" | "append_scene") => void;
  showVignette?: boolean;
  onToggleVignette?: () => void;
}

export const ExporterView: React.FC<ExporterViewProps> = ({
  filmName,
  script,
  scenes,
  currentScene,
  currentSceneIndex,
  onSelectScene,
  onImportScene,
  onOpenCover,
  intro,
  characters,
  onOpenIntro,
  onOpenAiDirector,
  showVignette = true,
  onToggleVignette,
}) => {
  const sceneList = scenes && scenes.length > 0 ? scenes : [currentScene];
  const [withIntro, setWithIntro] = useState<boolean>(true);
  const introSec = intro && withIntro ? introSeconds(intro) : 0;
  const totalFilmDuration = introSec + sceneList.reduce((sum, s) => sum + (s.duration_sec || 6), 0);
  const seconds = (sec: number) => `${Math.round(sec * 10) / 10}s`;

  const svgElementRef = useRef<SVGSVGElement | null>(null);
  const [tab, setTab] = useState<"video" | "youtube" | "more">("video");
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [exportMode, setExportMode] = useState<"all_scenes" | "current_scene">("all_scenes");
  const sceneDuration = currentScene.duration_sec || 6;
  /** Giây được lấy làm hình đại diện cho cảnh dùng video của người dùng */
  const stillAt = sceneDuration * 0.4;
  const [recordDuration, setRecordDuration] = useState<number>(sceneDuration);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [importJsonText, setImportJsonText] = useState<string>("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccess, setImportSuccess] = useState<boolean>(false);

  const [exportSceneIndex, setExportSceneIndex] = useState<number>(0);
  const exportPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const [exportSecondsLeft, setExportSecondsLeft] = useState<number | null>(null);
  const [exportFormat, setExportFormat] = useState<VideoExportFormat>("landscape_16_9");

  /** Đang giữ bao nhiêu phần đã xuất: byte trong máy, và mấy cảnh của phim này dùng lại được */
  const [kept, setKept] = useState<{ bytes: number; scenes: number }>({ bytes: 0, scenes: 0 });
  const [exportNotice, setExportNotice] = useState<{ tone: "good" | "danger"; text: string } | null>(null);
  const stopper = useRef<AbortController | null>(null);
  useEffect(() => {
    if (isRecording) return;
    let live = true;
    // Đang sửa liên tục thì chờ yên rồi mới dò
    const timer = window.setTimeout(async () => {
      const list = (scenes?.length ? scenes : [currentScene]).map((scene) => ({ scene, durationSec: Math.max(0.5, scene.duration_sec || 6) }));
      const [bytes, found] = await Promise.all([partsSize(), partKeys(list, exportFormat, showVignette).then(whichSaved)]);
      if (live) setKept({ bytes, scenes: found });
    }, 300);
    return () => { live = false; window.clearTimeout(timer); };
  }, [scenes, currentScene, exportFormat, showVignette, isRecording]);

  const [copiedYtField, setCopiedYtField] = useState<string | null>(null);

  const retentionReport = auditYouTubeRetention(sceneList);
  const [genreChoice, setGenreChoice] = useState<FilmGenreId | null>(null);
  const genre = genreChoice ?? detectFilmGenre(sceneList);
  const ytPackaging = generateYouTubePackaging(sceneList, genre, undefined, introSec);

  const copyYtText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedYtField(key);
    setTimeout(() => setCopiedYtField(null), 1800);
  };

  // Google Docs Sync State
  const [gdocsConfig, setGdocsConfig] = useState<GoogleDocsConfig>(() => loadGoogleDocsConfig());
  const [gdocsConnected, setGdocsConnected] = useState<boolean>(() => isGoogleDocsConnected());
  const [gdocsBusy, setGdocsBusy] = useState<boolean>(false);
  const [copiedDocLink, setCopiedDocLink] = useState<boolean>(false);
  const [copiedAppsScript, setCopiedAppsScript] = useState<boolean>(false);

  useEffect(() => {
    const refreshStatus = () => {
      setGdocsConfig(loadGoogleDocsConfig());
      setGdocsConnected(isGoogleDocsConnected());
    };
    window.addEventListener("limbo-gdocs-status", refreshStatus);
    return () => window.removeEventListener("limbo-gdocs-status", refreshStatus);
  }, []);

  const handleGdocsConnect = async () => {
    try {
      setGdocsBusy(true);
      await connectGoogleDocs(gdocsConfig.clientId);
      setGdocsConnected(true);
      if (gdocsConfig.documentId) {
        await syncToGoogleDocs("Kết nối & đồng bộ lần đầu");
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Kết nối Google Docs thất bại.");
    } finally {
      setGdocsBusy(false);
    }
  };

  const handleGdocsSyncNow = async () => {
    try {
      setGdocsBusy(true);
      await syncToGoogleDocs("Trích xuất thủ công từ Export");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Không thể ghi lên Google Docs.");
    } finally {
      setGdocsBusy(false);
    }
  };

  const handleDownloadContextBundle = () => {
    const payload = buildGoogleDocPayload(gdocsConfig.includeAssetsSpec, gdocsConfig.selectedAssetsFile);
    const blob = new Blob([payload], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      gdocsConfig.selectedAssetsFile && gdocsConfig.selectedAssetsFile !== "all"
        ? gdocsConfig.selectedAssetsFile
        : "GEMINI_DIRECTOR_AND_RECORDS.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Sync export duration when switching scenes or changing duration_sec
  useEffect(() => {
    if (!isRecording) {
      setRecordDuration(currentScene.duration_sec || 6);
    }
  }, [currentScene.scene_id, currentScene.duration_sec, isRecording]);

  // Handle Video Recording
  const handleRecordVideo = async () => {
    const stage = createExportStage(showVignette);
    const stop = (stopper.current = new AbortController());
    setExportNotice(null);
    const opening = exportMode === "all_scenes" && intro && withIntro ? introSegment(intro, { scenes: sceneList, cast: castOf(sceneList, characters) }) : null;
    /** Số đoạn đứng trước cảnh 1 */
    const lead = opening ? 1 : 0;
    try {
      setIsRecording(true);
      setRecordProgress(0);
      setExportSecondsLeft(null);
      setExportSceneIndex(-lead);

      const segments =
        exportMode === "all_scenes"
          ? sceneList.map((sc) => ({
              scene: sc,
              durationSec: sc.duration_sec || 6,
            }))
          : [
              {
                scene: currentScene,
                durationSec: recordDuration,
              },
            ];

      const parts = opening ? [opening.segment, ...segments] : segments;
      const totalSec = parts.reduce((sum, s) => sum + s.durationSec, 0);
      const startedAt = performance.now();
      let lastUiAt = 0;

      const { blob: videoBlob, extension, silentReason } = await recordScenesToVideo(
        stage.getSvg,
        parts,
        (pct, info) => {
          // Trang chỉ cập nhật mỗi giây một lần, vì mỗi lần cập nhật đều làm chậm việc xuất
          const now = performance.now();
          if (now - lastUiAt < 1000 && pct < 100) return;
          lastUiAt = now;
          setRecordProgress(pct);
          if (info) setExportSceneIndex(info.sceneIndex - lead);
          const spent = (now - startedAt) / 1000;
          if (info && spent > 5) setExportSecondsLeft(Math.round((spent * info.leftFrames) / info.madeFrames));
        },
        (sceneIdx, localTimeSec) => stage.show(segments[sceneIdx - lead].scene, localTimeSec),
        exportFormat,
        () => exportPreviewRef.current,
        { signal: stop.signal, keep: { showVignette } }
      );

      const formatTag = exportFormat === "shorts_9_16" ? "_shorts9x16" : "";
      const filename =
        exportMode === "all_scenes" && sceneList.length > 1
          ? `${fileNameOf(filmName)}${formatTag}.${extension}`
          : `${fileNameOf(filmName)}_${currentScene.scene_id || "canh_phim"}_${seconds(totalSec)}${formatTag}.${extension}`;

      const url = URL.createObjectURL(videoBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      if (silentReason) alert(`Phim vừa tải về KHÔNG CÓ TIẾNG.\n\n${silentReason}`);
    } catch (err) {
      if (err instanceof ExportStopped) setExportNotice({ tone: "good", text: "Đã dừng. Các cảnh đã xong vẫn được giữ, bấm Xuất là làm tiếp từ chỗ dở." });
      else {
        console.error("Lỗi khi quay video:", err);
        setExportNotice({ tone: "danger", text: `Xuất phim gặp lỗi: ${err instanceof Error ? err.message : err}. Các cảnh đã xong vẫn được giữ, bấm Xuất lại là làm tiếp từ chỗ dở.` });
      }
    } finally {
      stage.destroy();
      opening?.close();
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  // Handle PNG Snapshot
  const handleSnapshotPng = async () => {
    try {
      if (currentScene.footage) {
        const canvas = await footageStill(currentScene.footage, stillAt, 1920, 1080);
        drawCinemaSubtitle(canvas.getContext("2d")!, heardScene(currentScene).dialogue, 1920, 1080, stillAt, sceneDuration);
        canvas.toBlob((blob) => blob && downloadFile(blob, `${currentScene.scene_id}_frame.png`, "image/png"), "image/png");
        return;
      }
      if (!svgElementRef.current) return;
      await exportPngSnapshot(
        svgElementRef.current,
        `${currentScene.scene_id || "scene"}_frame.png`,
        1920,
        1080,
        currentScene.dialogue
      );
    } catch (err) {
      console.error(err);
      alert("Không thể xuất PNG.");
    }
  };

  // Handle SVG Export
  const handleExportSvg = () => {
    if (!svgElementRef.current) return;
    exportSvgFile(svgElementRef.current, `${currentScene.scene_id || "scene"}.svg`);
  };

  // Handle JSON Copy
  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(currentScene, null, 2));
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  // Handle Gemini Director Prompt Copy
  const geminiSystemPrompt = `Bạn là Gemini Director - Đạo diễn Kịch bản Hoạt hình Kinh dị Bóng Đen (Silhouette Minimalist Horror).
Hệ thống đồ họa 2D thuần code có các tài nguyên và tọa độ cố định:
- Khung hình: 1920x1080 (16:9), Ground Y = 800px.
- Themes: "rural_graveyard" | "abandoned_village" | "cursed_swamp" | "modern_indoor" | "vehicle_interior" | "urban_night_market" | "thatched_house_interior"
- Sky presets: "blood_moon" | "foggy_night" | "stormy_dark" | "eclipse_abyss"
- Structures: "creepy_banyan_tree" | "ancient_tomb" | "dilapidated_hut" | "abandoned_shrine" | "broken_wooden_bridge" | "scarecrow_of_the_damned" | "creepy_well" | "haunted_gallows_tree" | "structure_wooden_sampan" | "structure_monkey_bridge"
- Details (Props): "detail_black_crow" | "detail_will_o_wisp" | "detail_blood_lantern" | "detail_incense_bowl" | "detail_skull_pile" | "detail_hanging_talisman" | "detail_muddy_water_puddle" | "detail_oil_lamp" | "detail_vintage_radio" | "detail_water_hyacinth" | "detail_child_sandals" | "detail_offering_tray_toys" | "detail_matchbox" | "detail_water_droplets"
- Ground Slots (Y=800): "far_left" (250), "mid_left" (600), "center" (960), "mid_right" (1320), "far_right" (1670)
- Air Slots: "air_left" (400, 350), "air_center" (960, 280), "air_right" (1520, 350)
- Placement Constraints:
  * "creepy_banyan_tree", "haunted_gallows_tree" -> chỉ đặt ở far_left | far_right
  * "ancient_tomb", "abandoned_shrine", "creepy_well" -> chỉ đặt ở mid_left | center | mid_right
  * "dilapidated_hut", "broken_wooden_bridge" -> chỉ đặt ở far_left | center | far_right
  * "detail_incense_bowl" -> mid_left | center | mid_right; "detail_skull_pile" -> 5 Ground Slots; "detail_hanging_talisman" -> 3 Air Slots; "detail_blood_lantern" -> Ground hoặc air_left | air_right
  * Nhân vật "pose_floating" | "pose_hanging" -> Air Slots; các tư thế khác -> Ground Slots (Y=800)
- Actor Bases: "male_adult" | "female_adult" | "ghost_wraith" | "creepy_child" | "jiangshi_corpse" | "demon_shadow"
- Actor Costumes: "outfit_tattered_tunic" | "outfit_flowing_ao_dai" | "outfit_shrouded_cloak" | "outfit_mandarin_court" | "outfit_monk_cassock" | "outfit_shredded_burial" | "outfit_ancient_armor" | "outfit_child_pajamas" | "outfit_doctor_coat" | "outfit_patient_gown" | "outfit_modern_casual" | "outfit_traditional_ba_ba" | "outfit_funeral_white"
- Actor Faces: "face_calm" | "face_scared" | "face_creepy_smile" | "face_bleeding_eyes" | "face_faceless" | "face_glowing_hollow" | "face_talisman_covered" | "face_headless"
- Actor Poses: "pose_standing" | "pose_sitting" | "pose_sitting_twisted_legs" | "pose_shivering" | "pose_walking" | "pose_floating" | "pose_crawling" | "pose_reaching" | "pose_hanging" | "pose_holding"
- Actor Facing: "left" | "right"
- Actor Handheld Items (Gắn vào Hand Socket):
  "heldItem": "none" | "item_storm_lantern" | "item_paper_lantern" | "item_soul_candle" | "item_peach_wood_sword" | "item_yellow_talisman" | "item_rusty_sickle" | "item_axe" | "item_golden_axe" | "item_silver_axe" | "item_ritual_bell" | "item_tattered_doll" | "item_tattered_umbrella" | "item_flashlight" | "item_scalpel" | "item_smartphone" | "item_severed_head" | "item_mysterious_note" | "item_offering_toys" | "item_areca_palm_fan" | "item_fresh_ginger" | "item_oil_lamp" | "item_incense_sticks" | "item_book" | "item_betel_quid" | "item_water_spinach_bundle" | "item_water_lily_flowers"
  "heldHand": "right" | "left" (mặc định "right")
- Actor Motion (Tùy chọn di chuyển từ Điểm A -> Điểm B trong cảnh):
  "motion": { "targetSlot": SlotId, "targetOffsetX": number, "targetOffsetY": number, "startTimeSec": number, "endTimeSec": number, "easing": "linear"|"ease_in_out"|"ease_in"|"ease_out", "autoFaceTarget": true, "movingPose": CharacterPoseId }

HÃY XUẤT RA CHÍNH XÁC MỘT ĐOẠN JSON DUY NHẤT theo cấu trúc DirectorSceneScript:
{
  "scene_id": "scene_gemini_01",
  "title": "Tên Cảnh",
  "duration_sec": 6,
  "theme": "cursed_swamp",
  "lighting": {
    "sky_preset": "eclipse_abyss",
    "fog_density": 0.8
  },
  "environment_items": [
    { "asset_id": "abandoned_shrine", "slot": "center" }
  ],
  "actors": [
    {
      "id": "actor_jiangshi",
      "base": "jiangshi_corpse",
      "costume": "outfit_mandarin_court",
      "face": "face_talisman_covered",
      "pose": "pose_standing",
      "facing": "left",
      "slot": "mid_right"
    }
  ],
  "details": [
    { "id": "detail_1", "asset_id": "detail_hanging_talisman", "slot": "air_center" },
    { "id": "detail_2", "asset_id": "detail_incense_bowl", "slot": "center", "offsetX": 80 }
  ],
  "dialogue": "Lời thoại rùng rợn...",
  "narrative_note": "Mô tả bối cảnh..."
}`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(geminiSystemPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  // Handle Import JSON
  const handleImport = () => {
    setImportErrors([]);
    setImportSuccess(false);

    try {
      const parsed = JSON.parse(importJsonText);
      const result = validateDirectorScript(parsed);
      if (!result.valid) {
        setImportErrors(result.errors);
      } else if (result.normalized) {
        onImportScene(result.normalized);
        setImportErrors(result.warnings);
        setImportSuccess(true);
        setTimeout(() => setImportSuccess(false), 3000);
      }
    } catch (err: any) {
      setImportErrors([`Lỗi cú pháp JSON: ${err.message}`]);
    }
  };

  const picture = useThumbnails(sceneList, isRecording);
  const wholeFilm = exportMode === "all_scenes";
  const timeLeft = exportSecondsLeft === null ? "" : `, còn khoảng ${exportSecondsLeft >= 60 ? `${Math.ceil(exportSecondsLeft / 60)} phút` : `${exportSecondsLeft} giây`}`;
  const copyIcon = (done: boolean) => (done ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />);
  const gdocsText = (name: string, key: "webhookUrl" | "assetsWebhookUrl" | "documentId" | "clientId", placeholder: string) => (
    <Field name={name}>
      <input type="text" className={input} value={gdocsConfig[key]} placeholder={placeholder} onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ [key]: e.target.value }))} />
    </Field>
  );

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[132px_minmax(0,1fr)_380px]">
      <SceneStrip scenes={sceneList} current={currentSceneIndex} onPick={onSelectScene} picture={picture} />

      <main className="min-w-0 min-h-0 flex flex-col gap-2.5 px-3.5 py-2.5">
        <div className="shrink-0 min-h-9 flex items-center justify-between gap-3">
          <h1 className="m-0 min-w-0 truncate text-base font-semibold">
            {isRecording ? (exportSceneIndex < 0 ? "Đang xuất intro" : wholeFilm && sceneList.length > 1 ? `Đang xuất cảnh ${exportSceneIndex + 1}/${sceneList.length}` : "Đang xuất") : `${currentSceneIndex + 1}. ${currentScene.title || "Cảnh chưa đặt tên"}`}
          </h1>
          <span className="shrink-0 text-[13px] text-ink3">{isRecording ? `${recordProgress}%${timeLeft}` : ""}</span>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center" style={{ containerType: "size" }}>
          <div className="relative aspect-video overflow-hidden" style={{ width: "min(100cqw, calc(100cqh * 16 / 9))" }}>
            {isRecording ? (
              <canvas
                ref={exportPreviewRef}
                width={exportFormat === "shorts_9_16" ? 540 : 960}
                height={exportFormat === "shorts_9_16" ? 960 : 540}
                className="w-full h-full object-contain bg-black"
              />
            ) : currentScene.footage ? <FootageView key={currentScene.footage.file} scene={currentScene} time={stillAt} /> : (
              <SceneRenderer
                script={currentScene}
                showGizmo={false}
                showSubtitles={true}
                showVignette={showVignette}
                showCameraHud={false}
                interactiveDrag={false}
                svgRef={svgElementRef}
              />
            )}
          </div>
        </div>
      </main>

      <aside aria-label="Xuất phim" className={sidebar}>
        <Segments label="Việc cần làm" value={tab} options={[["video", "Video"], ["youtube", "Đăng YouTube"], ["more", "Khác"]]} onPick={setTab} />

        {tab === "video" && (
          <>
            <ExportChecks scenes={sceneList} script={script} />
            <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
              Khung hình
              <Segments label="Khung hình" disabled={isRecording} value={exportFormat} options={[["landscape_16_9", "Ngang 16:9"], ["shorts_9_16", "Dọc 9:16"]]} onPick={setExportFormat} />
            </div>
            <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
              Xuất phần nào
              <Segments label="Xuất phần nào" disabled={isRecording} value={exportMode} options={[["all_scenes", `Cả phim (${sceneList.length} cảnh)`], ["current_scene", `Chỉ cảnh ${currentSceneIndex + 1}`]]} onPick={setExportMode} />
            </div>
            {wholeFilm && (intro
              ? <Tick name={`Mở đầu bằng intro (${seconds(introSeconds(intro)).replace("s", " giây").replace(".", ",")})`} on={withIntro} onSet={(on) => { if (!isRecording) setWithIntro(on); }} />
              : <Note>Phim chưa có intro. <button type="button" className={link} disabled={isRecording} onClick={onOpenIntro}>Làm intro</button></Note>)}
            {wholeFilm
              ? <Note>Phim dài {Math.floor(totalFilmDuration / 60)} phút {Math.round(totalFilmDuration % 60)} giây.</Note>
              : (
                <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
                  Dài bao lâu
                  <Segments label="Dài bao lâu" disabled={isRecording} value={recordDuration} options={Array.from(new Set([sceneDuration, 3, 5, 10])).map((sec) => [sec, sec === sceneDuration ? `Cả cảnh (${seconds(sec)})` : seconds(sec)] as const)} onPick={setRecordDuration} />
                </div>
              )}
            {onToggleVignette && <Tick name="Tối bốn góc hình" on={showVignette} onSet={onToggleVignette} />}
            {isRecording && (
              <>
                <Progress value={recordProgress} />
                <Note>Để nguyên tab này và đừng cho máy ngủ tới khi file được tải về.</Note>
                <button type="button" className={button} onClick={() => stopper.current?.abort()}>Dừng, lần sau làm tiếp</button>
              </>
            )}
            {exportNotice && <Notice tone={exportNotice.tone}>{exportNotice.text}</Notice>}
            {!isRecording && wholeFilm && kept.scenes > 0 && <Note>{kept.scenes === sceneList.length ? "Hình của cả phim đã xuất sẵn, chỉ còn ghép với tiếng." : `${kept.scenes} trên ${sceneList.length} cảnh đã xuất sẵn, lần này chỉ làm các cảnh còn lại.`}</Note>}
            <button type="button" className={primary} onClick={handleRecordVideo} disabled={isRecording}>
              <Download className="w-4 h-4" />{isRecording ? `Đang xuất ${recordProgress}%` : wholeFilm ? "Xuất cả phim" : `Xuất cảnh ${currentSceneIndex + 1}`}
            </button>
            {!isRecording && kept.bytes > 0 && (
              <Note>Trình duyệt đang giữ {kept.bytes >= 1e9 ? `${(kept.bytes / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} GB` : `${Math.max(1, Math.round(kept.bytes / 1e6))} MB`} hình đã xuất để lần sau khỏi làm lại. <button type="button" className={link} onClick={async () => { await clearParts().catch(() => {}); setKept({ bytes: 0, scenes: 0 }); }}>Xoá phần đang giữ</button></Note>
            )}
            <div className="border-t border-line pt-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <Heading>Khả năng giữ người xem</Heading>
                <b className={`text-base ${retentionReport.score >= 85 ? "text-good" : retentionReport.score >= 65 ? "text-warn" : "text-danger"}`}>{retentionReport.score}/100</b>
              </div>
              <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-[13px] text-ink2">
                <dt>Mở đầu 15 giây</dt><dd className="m-0 text-ink text-right">{retentionReport.stats.hasStrongHook ? "Đạt" : "Yếu"}</dd>
                <dt>Số cỡ góc máy</dt><dd className="m-0 text-ink text-right">{retentionReport.stats.uniqueShotsCount}</dd>
                <dt>Cảnh đứng yên quá 9 giây</dt><dd className="m-0 text-ink text-right">{retentionReport.stats.staticLongScenes}</dd>
                <dt>Cảnh không có lời</dt><dd className="m-0 text-ink text-right">{retentionReport.stats.silentScenes}</dd>
              </dl>
              {retentionReport.issues.map((issue, idx) => (
                <Notice key={idx} tone={issue.severity === "high" ? "danger" : "warn"}><b className="text-ink">{issue.title}</b><br />{issue.suggestion}</Notice>
              ))}
            </div>
          </>
        )}

        {tab === "youtube" && (
          <>
            <Pick name="Thể loại phim" value={genre} options={Object.entries(GENRE_PACKS).map(([id, pack]) => [id, pack.label] as const)} onPick={(v) => setGenreChoice(v as FilmGenreId)} />
            <section className="flex flex-col gap-2">
              <Heading>Tiêu đề, bấm để chép</Heading>
              {ytPackaging.suggestedTitles.slice(0, 3).map((t, i) => (
                <button key={i} type="button" onClick={() => copyYtText(`title_${i}`, t)} className={`${button} justify-between! text-left`}>
                  <span className="min-w-0">{t}</span>{copyIcon(copiedYtField === `title_${i}`)}
                </button>
              ))}
            </section>
            <section className="flex flex-col gap-2">
              <Heading>Mô tả và thẻ</Heading>
              <pre aria-label="Mốc thời gian" className="m-0 rounded-lg bg-well border border-line p-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap font-sans text-[13px] text-ink2">{ytPackaging.chaptersText}</pre>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={button} title="Kèm các mốc thời gian ở trên" onClick={() => copyYtText("desc", ytPackaging.description)}>{copyIcon(copiedYtField === "desc")}{copiedYtField === "desc" ? "Đã chép" : "Chép mô tả"}</button>
                <button type="button" className={button} onClick={() => copyYtText("tags", ytPackaging.tags)}>{copyIcon(copiedYtField === "tags")}{copiedYtField === "tags" ? "Đã chép" : "Chép thẻ"}</button>
              </div>
            </section>
            <section className="border-t border-line pt-3.5 flex flex-col gap-2">
              <Heading>Ảnh bìa</Heading>
              <button type="button" className={button} onClick={onOpenCover}>Sang bước Ảnh bìa để làm và tải ảnh</button>
            </section>
          </>
        )}

        {tab === "more" && (
          <>
            <section className="flex flex-col gap-2">
              <Heading>Cảnh {currentSceneIndex + 1}</Heading>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={button} disabled={isRecording} onClick={handleSnapshotPng}><Download className="w-4 h-4" />Ảnh PNG</button>
                <button type="button" className={button} disabled={isRecording || Boolean(currentScene.footage)} onClick={handleExportSvg}><Download className="w-4 h-4" />Ảnh SVG</button>
                <button type="button" className={button} onClick={() => downloadJson(currentScene, `${currentScene.scene_id}.json`)}><Download className="w-4 h-4" />File JSON</button>
                <button type="button" className={button} onClick={handleCopyJson}>{copyIcon(copiedScript)}{copiedScript ? "Đã chép" : "Chép JSON"}</button>
              </div>
            </section>
            <div className="border-t border-line">
              <Fold name="Nạp nhanh JSON của một cảnh">
                <textarea value={importJsonText} onChange={(e) => setImportJsonText(e.target.value)} aria-label="JSON của một cảnh" placeholder="Dán JSON của một cảnh vào đây" rows={7} className={`${input} font-mono text-xs resize-y`} />
                {importErrors.length > 0 && <Notice tone={importSuccess ? "warn" : "danger"}><ul className="m-0 pl-4 list-disc">{importErrors.map((err, i) => <li key={i}>{err}</li>)}</ul></Notice>}
                {importSuccess && <Notice tone="good">Đã nạp cảnh vào phim.</Notice>}
                <button type="button" className={button} onClick={handleImport}>Nạp cảnh này</button>
                {onOpenAiDirector && <button type="button" className={`${link} self-start`} onClick={() => onOpenAiDirector("full_film")}>Nạp nhiều cảnh thì sang bước Nạp phim</button>}
              </Fold>
              <Fold name="Lời nhắc ngắn cho Gemini viết một cảnh">
                <pre className="m-0 rounded-lg bg-well border border-line p-2.5 max-h-56 overflow-y-auto whitespace-pre-wrap text-xs text-ink2 select-all">{geminiSystemPrompt}</pre>
                <button type="button" className={button} onClick={handleCopyPrompt}>{copyIcon(copiedPrompt)}{copiedPrompt ? "Đã chép" : "Chép lời nhắc"}</button>
              </Fold>
              <Fold name={`Ghi lên Google Docs (${gdocsConnected ? "đã kết nối" : "chưa kết nối"})`}>
                <Note>Tự ghi danh sách món đồ, nhân vật và bối cảnh lên Google Docs để Gemini đọc.</Note>
                <Segments label="Cách kết nối" value={gdocsConfig.mode} options={[["apps_script", "Apps Script"], ["oauth", "Google OAuth"]]} onPick={(mode) => setGdocsConfig(saveGoogleDocsConfig({ mode }))} />
                {gdocsConfig.mode === "apps_script" ? (
                  <>
                    {gdocsText("Web App ghi nhân vật, bối cảnh", "webhookUrl", "https://script.google.com/macros/s/.../exec")}
                    {gdocsText("Web App ghi danh sách món đồ (không bắt buộc)", "assetsWebhookUrl", "https://script.google.com/macros/s/.../exec")}
                    {gdocsText("Link Google Doc (không bắt buộc)", "documentId", "https://docs.google.com/document/d/.../edit")}
                    <button
                      type="button" className={button}
                      onClick={() => {
                        navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
                        setCopiedAppsScript(true);
                        setTimeout(() => setCopiedAppsScript(false), 2500);
                      }}
                    >{copyIcon(copiedAppsScript)}{copiedAppsScript ? "Đã chép" : "Chép mã Apps Script"}</button>
                  </>
                ) : (
                  <>
                    {gdocsText("Google OAuth Client ID", "clientId", "1234567890-abcxyz.apps.googleusercontent.com")}
                    {gdocsText("Link hoặc ID của Google Doc", "documentId", "https://docs.google.com/document/d/.../edit")}
                  </>
                )}
                {gdocsConfig.documentId && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button" className={button}
                      onClick={() => {
                        navigator.clipboard.writeText(getGoogleDocUrl(gdocsConfig.documentId));
                        setCopiedDocLink(true);
                        setTimeout(() => setCopiedDocLink(false), 2000);
                      }}
                    >{copyIcon(copiedDocLink)}{copiedDocLink ? "Đã chép" : "Chép link"}</button>
                    <a href={getGoogleDocUrl(gdocsConfig.documentId)} target="_blank" rel="noreferrer" className={button}><ExternalLink className="w-4 h-4" />Mở Doc</a>
                  </div>
                )}
                <Tick name="Tự ghi mỗi khi rắc-co đổi" on={gdocsConfig.autoSync} onSet={(autoSync) => setGdocsConfig(saveGoogleDocsConfig({ autoSync }))} />
                <Tick name="Ghi kèm danh sách món đồ" on={gdocsConfig.includeAssetsSpec} onSet={(includeAssetsSpec) => setGdocsConfig(saveGoogleDocsConfig({ includeAssetsSpec }))} />
                <Pick name="File món đồ" value={gdocsConfig.selectedAssetsFile} options={[["all", "Tất cả"], ...getDirectorAssetFiles().map((f) => [f.filename, f.filename] as const)]} onPick={(selectedAssetsFile) => setGdocsConfig(saveGoogleDocsConfig({ selectedAssetsFile }))} />
                {gdocsConfig.mode === "oauth" && !gdocsConnected ? (
                  <button type="button" className={button} onClick={handleGdocsConnect} disabled={gdocsBusy || !gdocsConfig.clientId.trim()}>{gdocsBusy ? "Đang kết nối" : "Kết nối Google Docs"}</button>
                ) : (
                  <>
                    <button
                      type="button" className={button} onClick={handleGdocsSyncNow}
                      disabled={gdocsBusy || (gdocsConfig.mode === "apps_script" ? !gdocsConfig.webhookUrl.trim() && !gdocsConfig.assetsWebhookUrl.trim() : !gdocsConfig.documentId.trim())}
                    >{gdocsBusy ? "Đang ghi" : "Ghi lên Google Docs ngay"}</button>
                    {gdocsConfig.mode === "oauth" && <button type="button" className={button} onClick={() => disconnectGoogleDocs()}>Ngắt kết nối</button>}
                  </>
                )}
                <button type="button" className={button} onClick={handleDownloadContextBundle}><Download className="w-4 h-4" />Tải file .md thay cho Google Docs</button>
                {gdocsConfig.lastSyncStatus === "error" && gdocsConfig.lastSyncError && <Notice tone="danger">Chưa ghi được: {gdocsConfig.lastSyncError}</Notice>}
                {gdocsConfig.lastSyncStatus !== "error" && gdocsConfig.lastSyncedAt && <Notice tone="good">Đã ghi lúc {gdocsConfig.lastSyncedAt}{gdocsConfig.lastSyncReason ? ` (${gdocsConfig.lastSyncReason})` : ""}</Notice>}
              </Fold>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
