import React, { useState, useEffect, useRef } from "react";
import type { DirectorSceneScript, FilmGenreId } from "../engine/types";
import { SceneRenderer } from "../engine/SceneRenderer";
import { createExportStage } from "../engine/exportStage";
import {
  downloadJson,
  exportSvgFile,
  exportPngSnapshot,
  exportYouTubeThumbnailPng,
  renderYouTubeThumbnailCanvas,
  recordScenesToVideo,
  type VideoExportFormat,
} from "../engine/exportUtils";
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
import {
  Download,
  Video,
  FileCode,
  Image as ImageIcon,
  Copy,
  Check,
  AlertCircle,
  Sparkles,
  Bot,
  RefreshCw,
  CircleDot,
  CloudUpload,
  ExternalLink,
  Link2,
  Unlink,
} from "lucide-react";

interface ExporterViewProps {
  filmName: string;
  /** Kịch bản gốc, để báo chỗ sót trước khi xuất */
  script: string;
  scenes?: DirectorSceneScript[];
  currentScene: DirectorSceneScript;
  onImportScene: (newScene: DirectorSceneScript) => void;
  onOpenAiDirector?: (mode?: "full_film" | "re_direct_scene" | "append_scene") => void;
  showVignette?: boolean;
  onToggleVignette?: () => void;
}

export const ExporterView: React.FC<ExporterViewProps> = ({
  filmName,
  script,
  scenes,
  currentScene,
  onImportScene,
  onOpenAiDirector,
  showVignette = true,
  onToggleVignette,
}) => {
  const sceneList = scenes && scenes.length > 0 ? scenes : [currentScene];
  const totalFilmDuration = sceneList.reduce((sum, s) => sum + (s.duration_sec || 6), 0);
  const seconds = (sec: number) => `${Math.round(sec * 10) / 10}s`;

  const svgElementRef = useRef<SVGSVGElement | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [exportMode, setExportMode] = useState<"all_scenes" | "current_scene">("all_scenes");
  const sceneDuration = currentScene.duration_sec || 6;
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

  // YouTube Thumbnail Studio State
  const [thumbZoom, setThumbZoom] = useState<number>(1.2);
  const [thumbOffsetX, setThumbOffsetX] = useState<number>(0);
  const [thumbOffsetY, setThumbOffsetY] = useState<number>(0);
  const [thumbHookText, setThumbHookText] = useState<string>(GENRE_PACKS[detectFilmGenre(sceneList)].thumbnail.hook);
  const [thumbBadgeText, setThumbBadgeText] = useState<string>("TẬP MỚI");
  const [thumbAccent, setThumbAccent] = useState<"yellow" | "red" | "white">("yellow");
  const [thumbRedVignette, setThumbRedVignette] = useState<boolean>(GENRE_PACKS[detectFilmGenre(sceneList)].thumbnail.redVignette);
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState<string | null>(null);
  const [copiedYtField, setCopiedYtField] = useState<string | null>(null);

  const retentionReport = auditYouTubeRetention(sceneList);
  const [genreChoice, setGenreChoice] = useState<FilmGenreId | null>(null);
  const genre = genreChoice ?? detectFilmGenre(sceneList);
  const ytPackaging = generateYouTubePackaging(sceneList, genre);

  const handleChangeGenre = (next: FilmGenreId) => {
    // Chữ ảnh bìa người dùng đã tự gõ thì không đè lên
    if (thumbHookText === GENRE_PACKS[genre].thumbnail.hook) setThumbHookText(GENRE_PACKS[next].thumbnail.hook);
    setThumbRedVignette(GENRE_PACKS[next].thumbnail.redVignette);
    setGenreChoice(next);
  };

  const copyYtText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedYtField(key);
    setTimeout(() => setCopiedYtField(null), 1800);
  };

  const handleRefreshThumbPreview = async () => {
    if (!svgElementRef.current) return;
    try {
      const canvas = await renderYouTubeThumbnailCanvas(svgElementRef.current, {
        zoom: thumbZoom,
        offsetX: thumbOffsetX,
        offsetY: thumbOffsetY,
        redVignette: thumbRedVignette,
        hookText: thumbHookText,
        badgeText: thumbBadgeText,
        accentColor: thumbAccent,
      });
      setThumbPreviewUrl(canvas.toDataURL("image/png"));
    } catch {
      // Ignore preview error
    }
  };

  const handleDownloadThumbnail = async () => {
    if (!svgElementRef.current) return;
    try {
      await exportYouTubeThumbnailPng(
        svgElementRef.current,
        `${currentScene.scene_id || "youtube"}_thumbnail_1280x720.png`,
        {
          zoom: thumbZoom,
          offsetX: thumbOffsetX,
          offsetY: thumbOffsetY,
          redVignette: thumbRedVignette,
          hookText: thumbHookText,
          badgeText: thumbBadgeText,
          accentColor: thumbAccent,
        }
      );
    } catch (err) {
      console.error(err);
      alert("Không thể xuất Thumbnail.");
    }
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
    if (!svgElementRef.current) return;
    const stage = createExportStage(showVignette);
    try {
      setIsRecording(true);
      setRecordProgress(0);
      setExportSecondsLeft(null);
      setExportSceneIndex(0);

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

      const totalSec = segments.reduce((sum, s) => sum + s.durationSec, 0);
      const startedAt = performance.now();
      let lastUiAt = 0;

      const { blob: videoBlob, extension, silentReason } = await recordScenesToVideo(
        stage.getSvg,
        segments,
        (pct, info) => {
          // Trang chỉ cập nhật mỗi giây một lần, vì mỗi lần cập nhật đều làm chậm việc xuất
          const now = performance.now();
          if (now - lastUiAt < 1000 && pct < 100) return;
          lastUiAt = now;
          setRecordProgress(pct);
          if (info) setExportSceneIndex(info.sceneIndex);
          const done = info ? info.globalTimeSec / totalSec : 0;
          const spent = (now - startedAt) / 1000;
          if (spent > 5 && done > 0) setExportSecondsLeft(Math.round((spent * (1 - done)) / done));
        },
        (sceneIdx, localTimeSec) => stage.show(segments[sceneIdx].scene, localTimeSec),
        exportFormat,
        () => exportPreviewRef.current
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
      console.error("Lỗi khi quay video:", err);
      alert("Quá trình xuất video gặp lỗi. Vui lòng thử lại.");
    } finally {
      stage.destroy();
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  // Handle PNG Snapshot
  const handleSnapshotPng = async () => {
    if (!svgElementRef.current) return;
    try {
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

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* Hidden/Referenced Canvas Viewport for Exporter */}
      <div className="bg-neutral-900/60 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-red-500" />
            <h3 className="font-semibold text-neutral-100">Cửa Sổ Nguồn Xuất Film (1920x1080 ViewBox)</h3>
          </div>
          <div className="flex items-center gap-3">
            {onToggleVignette && (
              <button
                onClick={onToggleVignette}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  showVignette
                    ? "bg-neutral-800 hover:bg-neutral-700 text-purple-300 border border-purple-600/40"
                    : "bg-neutral-850 hover:bg-neutral-800 text-neutral-400 opacity-60 border border-neutral-700/50"
                }`}
                title="Bật/Tắt hiệu ứng tối 4 góc màn hình điện ảnh khi xuất film"
              >
                <CircleDot className={`w-3.5 h-3.5 ${showVignette ? "text-purple-400" : "text-neutral-500"}`} />
                <span>{showVignette ? "Tối Góc: Bật" : "Tối Góc: Tắt"}</span>
              </button>
            )}
            <span className="text-xs text-neutral-400 font-mono">
              {currentScene.scene_id} ({currentScene.lighting.sky_preset})
            </span>
          </div>
        </div>

        <div className="w-full max-w-4xl mx-auto rounded-xl overflow-hidden border border-neutral-800 shadow-xl">
          {/* Custom renderer that captures SVG ref */}
          <div className="relative w-full aspect-video">
            {isRecording ? (
              <canvas
                ref={exportPreviewRef}
                width={exportFormat === "shorts_9_16" ? 540 : 960}
                height={exportFormat === "shorts_9_16" ? 960 : 540}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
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
      </div>

      <ExportChecks scenes={sceneList} script={script} />

      {/* Export Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Record Video */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-red-400 font-semibold mb-2">
              <Video className="w-5 h-5" />
              <h4>Xuất Video (MP4 H.264)</h4>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Render từng khung hình SVG 1920x1080 ở chuẩn 30 FPS bằng WebCodecs H.264 &amp; MP4 Muxer (tự động dự phòng WebM nếu trình duyệt cũ).
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {/* Format Selector: 16:9 YouTube vs 9:16 Shorts */}
            <div className="grid grid-cols-2 gap-1.5 bg-neutral-950/70 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportFormat("landscape_16_9")}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                  exportFormat === "landscape_16_9"
                    ? "bg-amber-600 text-white shadow"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                📺 16:9 (1920×1080)
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportFormat("shorts_9_16")}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                  exportFormat === "shorts_9_16"
                    ? "bg-amber-600 text-white shadow"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                📱 9:16 Shorts (1080×1920)
              </button>
            </div>

            {/* Export Mode Selector */}
            <div className="grid grid-cols-2 gap-1.5 bg-neutral-950/70 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportMode("all_scenes")}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                  exportMode === "all_scenes"
                    ? "bg-red-700 text-white shadow"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
                title="Gộp toàn bộ các cảnh đang dàn dựng thành 1 video duy nhất"
              >
                Gộp tất cả ({sceneList.length} cảnh · {seconds(totalFilmDuration)})
              </button>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setExportMode("current_scene")}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                  exportMode === "current_scene"
                    ? "bg-red-700 text-white shadow"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
                title="Chỉ xuất riêng cảnh hiện tại đang chọn"
              >
                Cảnh hiện tại ({seconds(sceneDuration)})
              </button>
            </div>

            {exportMode === "current_scene" ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-300">
                <span>Thời lượng ghi hình:</span>
                <div className="flex items-center gap-1 font-mono">
                  {Array.from(new Set([sceneDuration, 3, 5, 10])).map((sec) => (
                    <button
                      key={sec}
                      onClick={() => setRecordDuration(sec)}
                      className={`px-2 py-0.5 rounded ${
                        recordDuration === sec
                          ? "bg-red-700 text-white font-bold"
                          : "bg-neutral-800 text-neutral-400 hover:text-white"
                      }`}
                      title={sec === sceneDuration ? "Đúng bằng duration_sec của cảnh hiện tại" : undefined}
                    >
                      {sec === sceneDuration ? `Cảnh (${seconds(sec)})` : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-neutral-400 bg-neutral-950/50 border border-neutral-800/80 rounded-lg px-3 py-2 flex items-center justify-between">
                <span>Tổng thời lượng gộp:</span>
                <span className="font-mono font-semibold text-cyan-300">
                  {sceneList.length} cảnh = {seconds(totalFilmDuration)}
                </span>
              </div>
            )}

            {isRecording && (
              <div className="flex flex-col gap-1">
                <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-red-600 h-full transition-all duration-100"
                    style={{ width: `${recordProgress}%` }}
                  />
                </div>
                <span className="text-[11px] text-center text-red-400 font-mono">
                  {exportMode === "all_scenes" && sceneList.length > 1
                    ? `Đang xuất Cảnh ${exportSceneIndex + 1}/${sceneList.length}: ${recordProgress}%...`
                    : `Đang ghi hình: ${recordProgress}%...`}
                  {exportSecondsLeft !== null &&
                    ` còn khoảng ${exportSecondsLeft >= 60 ? `${Math.ceil(exportSecondsLeft / 60)} phút` : `${exportSecondsLeft} giây`}`}
                </span>
              </div>
            )}

            <button
              onClick={handleRecordVideo}
              disabled={isRecording}
              className="w-full py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-900/30"
            >
              <Download className="w-4 h-4" />
              <span>
                {isRecording
                  ? "Đang xuất phim..."
                  : exportMode === "all_scenes"
                  ? `Quay & Tải Phim Gộp (${seconds(totalFilmDuration)})`
                  : `Quay & Tải Cảnh (${recordDuration}s)`}
              </span>
            </button>
          </div>
        </div>

        {/* Card 2: Snapshots (PNG & SVG) */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-neutral-200 font-semibold mb-2">
              <ImageIcon className="w-5 h-5 text-amber-500" />
              <h4>Ảnh Chụp Frame (1920x1080)</h4>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Trích xuất khung hình độ nét cao định dạng PNG hoặc file vector SVG gốc thuần code.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={handleSnapshotPng}
              className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 transition-all border border-neutral-700"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Tải Ảnh PNG (1920x1080)</span>
            </button>

            <button
              onClick={handleExportSvg}
              className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 transition-all border border-neutral-700"
            >
              <FileCode className="w-4 h-4 text-emerald-400" />
              <span>Tải File Vector SVG Gốc</span>
            </button>
          </div>
        </div>

        {/* Card 3: Director Script JSON */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-neutral-200 font-semibold mb-2">
              <FileCode className="w-5 h-5 text-blue-400" />
              <h4>Kịch Bản Director (JSON)</h4>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Xuất hoặc sao chép hợp đồng dữ liệu JSON chuẩn để nạp vào Gemini API hoặc lưu trữ kịch bản.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={handleCopyJson}
              className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 transition-all border border-neutral-700"
            >
              {copiedScript ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedScript ? "Đã sao chép JSON!" : "Sao chép Script JSON"}</span>
            </button>

            <button
              onClick={() => downloadJson(currentScene, `${currentScene.scene_id}.json`)}
              className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 transition-all border border-neutral-700"
            >
              <Download className="w-4 h-4 text-blue-400" />
              <span>Tải file scene_script.json</span>
            </button>
          </div>
        </div>
      </div>

      {/* YOUTUBE PRODUCER SUITE: RETENTION AUDIT, PACKAGING & THUMBNAIL STUDIO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel 1: Retention Audit */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>Kiểm Tra Giữ Chân (Retention QA)</span>
            </h4>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${
                retentionReport.score >= 85
                  ? "bg-emerald-950 text-emerald-300 border border-emerald-700/60"
                  : retentionReport.score >= 65
                  ? "bg-amber-950 text-amber-300 border border-amber-700/60"
                  : "bg-red-950 text-red-300 border border-red-700/60"
              }`}
            >
              {retentionReport.score}/100
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-400 bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800/70">
            <div>Hook 15s đầu: <b className={retentionReport.stats.hasStrongHook ? "text-emerald-400" : "text-red-400"}>{retentionReport.stats.hasStrongHook ? "Đạt" : "Yếu"}</b></div>
            <div>Góc máy dùng: <b className="text-cyan-300">{retentionReport.stats.uniqueShotsCount}</b></div>
            <div>Cảnh tĩnh &gt;9s: <b className={retentionReport.stats.staticLongScenes > 0 ? "text-amber-400" : "text-emerald-400"}>{retentionReport.stats.staticLongScenes}</b></div>
            <div>Cảnh im lặng: <b className="text-neutral-200">{retentionReport.stats.silentScenes}</b></div>
          </div>
          <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
            {retentionReport.issues.length === 0 ? (
              <p className="text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-3">
                ✨ Nhịp điệu phim rất tốt! Hook mạnh, góc máy đa dạng và không có đoạn tĩnh gây tụt view.
              </p>
            ) : (
              retentionReport.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
                    issue.severity === "high"
                      ? "bg-red-950/30 border-red-800/60 text-red-200"
                      : issue.severity === "medium"
                      ? "bg-amber-950/30 border-amber-800/60 text-amber-200"
                      : "bg-neutral-950/60 border-neutral-800 text-neutral-300"
                  }`}
                >
                  <div className="font-semibold mb-0.5">{issue.title}</div>
                  <div className="opacity-85">{issue.suggestion}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel 2: YouTube Packaging (Chapters, Titles, Description, Tags) */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-400" />
              <span>Đóng Gói YouTube (Timestamps &amp; SEO)</span>
            </h4>
            <select
              value={genre}
              onChange={(e) => handleChangeGenre(e.target.value as FilmGenreId)}
              title="Thể loại phim: tên gợi ý, mô tả và thẻ sẽ viết theo thể loại này"
              className="bg-black border border-neutral-700 rounded-lg px-2 py-1 text-[11px] text-neutral-200"
            >
              {Object.entries(GENRE_PACKS).map(([id, pack]) => (
                <option key={id} value={id}>{pack.label}</option>
              ))}
            </select>
          </div>
          <div className="text-[11px] text-neutral-400">
            Tiêu đề gợi ý CTR cao:
          </div>
          <div className="flex flex-col gap-1.5 max-h-28 overflow-y-auto pr-1">
            {ytPackaging.suggestedTitles.slice(0, 3).map((t, i) => (
              <button
                key={i}
                type="button"
                onClick={() => copyYtText(`title_${i}`, t)}
                className="text-left text-[11px] text-neutral-200 bg-neutral-950/70 hover:bg-neutral-800 border border-neutral-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 transition-all"
              >
                <span className="truncate">{t}</span>
                <span className="text-[10px] text-amber-400 shrink-0">
                  {copiedYtField === `title_${i}` ? "Đã chép" : "Copy"}
                </span>
              </button>
            ))}
          </div>
          <div className="text-[11px] text-neutral-400">
            Mục lục Timestamps ({ytPackaging.chapters.length} mốc):
          </div>
          <pre className="text-[11px] font-mono text-cyan-300 bg-neutral-950/80 border border-neutral-800 rounded-xl p-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap">
            {ytPackaging.chaptersText}
          </pre>
          <div className="grid grid-cols-2 gap-2 mt-auto">
            <button
              type="button"
              onClick={() => copyYtText("desc", ytPackaging.description)}
              className="py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-100 border border-neutral-700 flex items-center justify-center gap-1.5"
            >
              {copiedYtField === "desc" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedYtField === "desc" ? "Đã chép Mô tả!" : "Copy Mô tả + Mốc"}</span>
            </button>
            <button
              type="button"
              onClick={() => copyYtText("tags", ytPackaging.tags)}
              className="py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-100 border border-neutral-700 flex items-center justify-center gap-1.5"
            >
              {copiedYtField === "tags" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedYtField === "tags" ? "Đã chép Tags!" : "Copy Tags SEO"}</span>
            </button>
          </div>
        </div>

        {/* Panel 3: YouTube Thumbnail Studio (1280x720) */}
        <div className="bg-neutral-900/70 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-yellow-400" />
              <span>Studio Thumbnail (1280×720)</span>
            </h4>
            <button
              type="button"
              onClick={handleRefreshThumbPreview}
              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] font-semibold text-neutral-200 border border-neutral-700"
            >
              Xem thử
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={thumbHookText}
              onChange={(e) => setThumbHookText(e.target.value)}
              placeholder="Chữ Hook (2-4 từ)..."
              className="bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500"
            />
            <input
              type="text"
              value={thumbBadgeText}
              onChange={(e) => setThumbBadgeText(e.target.value)}
              placeholder="Nhãn góc (TẬP MỚI)..."
              className="bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-300">
            <span>Zoom {thumbZoom.toFixed(2)}x</span>
            <input
              type="range"
              min="1"
              max="2.2"
              step="0.05"
              value={thumbZoom}
              onChange={(e) => setThumbZoom(parseFloat(e.target.value))}
              className="flex-1 accent-yellow-500"
            />
            <select
              value={thumbAccent}
              onChange={(e) => setThumbAccent(e.target.value as "yellow" | "red" | "white")}
              className="bg-neutral-950 border border-neutral-800 rounded px-1.5 py-1 text-[11px] text-white"
            >
              <option value="yellow">Chữ Vàng</option>
              <option value="red">Chữ Đỏ</option>
              <option value="white">Chữ Trắng</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={thumbRedVignette}
                onChange={(e) => setThumbRedVignette(e.target.checked)}
                className="accent-red-600"
              />
              <span>Viền đỏ kinh dị</span>
            </label>
            <div className="flex items-center gap-1">
              <span>X:</span>
              <input
                type="number"
                value={thumbOffsetX}
                onChange={(e) => setThumbOffsetX(Number(e.target.value) || 0)}
                className="w-12 bg-neutral-950 border border-neutral-800 rounded px-1 py-0.5 text-[11px] text-white"
              />
              <span>Y:</span>
              <input
                type="number"
                value={thumbOffsetY}
                onChange={(e) => setThumbOffsetY(Number(e.target.value) || 0)}
                className="w-12 bg-neutral-950 border border-neutral-800 rounded px-1 py-0.5 text-[11px] text-white"
              />
            </div>
          </div>
          {thumbPreviewUrl && (
            <div className="rounded-xl overflow-hidden border border-neutral-700 bg-black">
              <img src={thumbPreviewUrl} alt="Thumbnail Preview" className="w-full aspect-video object-cover" />
            </div>
          )}
          <button
            type="button"
            onClick={handleDownloadThumbnail}
            className="mt-auto w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-950/30"
          >
            <Download className="w-4 h-4" />
            <span>Tải Thumbnail 1280×720 (.PNG)</span>
          </button>
        </div>
      </div>

      {/* Import & Gemini LLM Bridge */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Gemini Director Prompt Generator */}
        <div className="bg-neutral-900/60 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-neutral-100 font-semibold text-sm">
              <Bot className="w-5 h-5 text-purple-400" />
              <span>Prompt Chuẩn Dành Cho Gemini Director</span>
            </div>
            <button
              onClick={handleCopyPrompt}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 transition-all border border-neutral-700"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPrompt ? "Đã chép Prompt!" : "Sao Chép Prompt"}</span>
            </button>
          </div>
          <p className="text-xs text-neutral-400">
            Sao chép đoạn chỉ lệnh kèm từ điển tài nguyên này và gửi cho Gemini để AI sinh kịch bản cảnh mới hợp lệ 100%.
          </p>
          <pre className="p-3 bg-black/60 rounded-xl text-[11px] font-mono text-neutral-300 max-h-56 overflow-y-auto border border-neutral-800/70 select-all whitespace-pre-wrap">
            {geminiSystemPrompt}
          </pre>
        </div>

        {/* Right: Import & Validate Script JSON */}
        <div className="bg-neutral-900/60 border border-neutral-800/80 p-5 rounded-2xl flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-neutral-100 font-semibold text-sm">
              <Sparkles className="w-5 h-5 text-red-400" />
              <span>Nạp & Render Kịch Bản Từ Gemini</span>
            </div>
            <div className="flex items-center gap-2">
              {onOpenAiDirector && (
                <button
                  onClick={() => onOpenAiDirector("full_film")}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-purple-800 to-red-800 hover:from-purple-700 hover:to-red-700 text-xs font-semibold text-white transition-all border border-purple-500/50 shadow"
                >
                  <Bot className="w-3.5 h-3.5 text-purple-300" />
                  <span>✨ Mở AI Đạo Diễn</span>
                </button>
              )}
              <button
                onClick={handleImport}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-800 hover:bg-red-700 text-xs font-semibold text-white transition-all shadow-md shadow-red-950/40"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Nạp & Render Ngay</span>
              </button>
            </div>
          </div>

          <textarea
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder="Dán mã JSON kịch bản do Gemini sinh ra vào đây..."
            rows={7}
            className="w-full bg-black/70 border border-neutral-800 rounded-xl p-3 text-xs font-mono text-neutral-200 focus:outline-none focus:border-red-600 transition-all resize-none"
          />

          {/* Validation Feedback */}
          {importErrors.length > 0 && (
            <div className="p-3 bg-red-950/50 border border-red-800/60 rounded-xl flex flex-col gap-1 text-xs text-red-300">
              <div className="flex items-center gap-1.5 font-semibold text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span>Phát hiện lỗi kịch bản:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 font-mono text-[11px]">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {importSuccess && (
            <div className="p-3 bg-emerald-950/50 border border-emerald-800/60 rounded-xl flex items-center gap-2 text-xs text-emerald-300">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Kịch bản hợp lệ! Đã nạp thành công vào Engine đồ họa.</span>
            </div>
          )}
        </div>
      </div>

      {/* Google Docs Real-time Sync Panel for Gemini Web */}
      <div className="bg-neutral-900/70 border border-emerald-900/50 p-5 rounded-2xl flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CloudUpload className="w-5 h-5 text-emerald-400" />
            <div>
              <h4 className="text-sm font-semibold text-neutral-100">
                Đồng Bộ Google Docs Real-Time (Cho Gemini Web)
              </h4>
              <p className="text-xs text-neutral-400">
                Tự động ghi <code className="text-emerald-300">GEMINI_DIRECTOR_ASSETS.md</code> cùng toàn bộ record Environment &amp; Character lên Google Docs mỗi khi tạo dự án hoặc lưu record mới.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                gdocsConnected
                  ? "bg-emerald-950/60 border-emerald-700/70 text-emerald-300"
                  : "bg-neutral-800 border-neutral-700 text-neutral-400"
              }`}
            >
              {gdocsConnected ? "Đã kết nối Google Docs" : "Chưa kết nối"}
            </span>
            {gdocsConfig.documentId && (
              <button
                onClick={() => {
                  const link = getGoogleDocUrl(gdocsConfig.documentId);
                  navigator.clipboard.writeText(link);
                  setCopiedDocLink(true);
                  setTimeout(() => setCopiedDocLink(false), 2000);
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 border border-neutral-700"
              >
                {copiedDocLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDocLink ? "Đã chép Link Doc!" : "Chép Link cho Gemini Web"}</span>
              </button>
            )}
            {gdocsConfig.documentId && (
              <a
                href={getGoogleDocUrl(gdocsConfig.documentId)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-blue-300 border border-neutral-700"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở Doc</span>
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setGdocsConfig(saveGoogleDocsConfig({ mode: "apps_script" }))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              gdocsConfig.mode === "apps_script"
                ? "bg-emerald-950/70 border-emerald-600 text-emerald-200"
                : "bg-black/50 border-neutral-800 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            Apps Script Web App (Đơn giản - Khuyên dùng)
          </button>
          <button
            onClick={() => setGdocsConfig(saveGoogleDocsConfig({ mode: "oauth" }))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              gdocsConfig.mode === "oauth"
                ? "bg-emerald-950/70 border-emerald-600 text-emerald-200"
                : "bg-black/50 border-neutral-800 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            Google Cloud OAuth API
          </button>
          {gdocsConfig.mode === "apps_script" && (
            <button
              onClick={() => {
                navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
                setCopiedAppsScript(true);
                setTimeout(() => setCopiedAppsScript(false), 2500);
              }}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-amber-300 border border-neutral-700"
            >
              {copiedAppsScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAppsScript ? "Đã chép code Apps Script!" : "Chép code Apps Script"}</span>
            </button>
          )}
        </div>

        {gdocsConfig.mode === "apps_script" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-neutral-300">
                Web App #1 — Records Env &amp; Char (<code className="text-emerald-300">VITE_GOOGLE_DOCS_WEBHOOK_URL</code>):
              </label>
              <input
                type="text"
                value={gdocsConfig.webhookUrl}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ webhookUrl: e.target.value }))}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="bg-black/70 border border-neutral-800 rounded-xl px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-neutral-300">
                Web App #2 — GEMINI_DIRECTOR_ASSETS (<code className="text-emerald-300">tùy chọn tách Doc</code>):
              </label>
              <input
                type="text"
                value={gdocsConfig.assetsWebhookUrl}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ assetsWebhookUrl: e.target.value }))}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="bg-black/70 border border-neutral-800 rounded-xl px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-neutral-300">
                Google Doc URL (tùy chọn để mở nhanh / chép link):
              </label>
              <input
                type="text"
                value={gdocsConfig.documentId}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ documentId: e.target.value }))}
                placeholder="https://docs.google.com/document/d/.../edit"
                className="bg-black/70 border border-neutral-800 rounded-xl px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-neutral-300">
                Google OAuth Client ID (Web Application):
              </label>
              <input
                type="text"
                value={gdocsConfig.clientId}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ clientId: e.target.value }))}
                placeholder="1234567890-abcxyz.apps.googleusercontent.com"
                className="bg-black/70 border border-neutral-800 rounded-xl px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-neutral-300">
                Google Doc URL hoặc Document ID đích:
              </label>
              <input
                type="text"
                value={gdocsConfig.documentId}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ documentId: e.target.value }))}
                placeholder="https://docs.google.com/document/d/.../edit hoặc Document ID"
                className="bg-black/70 border border-neutral-800 rounded-xl px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={gdocsConfig.autoSync}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ autoSync: e.target.checked }))}
                className="accent-emerald-500"
              />
              <span>Tự động đồng bộ real-time khi tạo dự án &amp; lưu record</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={gdocsConfig.includeAssetsSpec}
                onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ includeAssetsSpec: e.target.checked }))}
                className="accent-emerald-500"
              />
              <span>Ghi kèm Assets</span>
            </label>
            <select
              value={gdocsConfig.selectedAssetsFile}
              onChange={(e) => setGdocsConfig(saveGoogleDocsConfig({ selectedAssetsFile: e.target.value }))}
              className="bg-black/80 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-emerald-300 focus:outline-none focus:border-emerald-600"
            >
              <option value="all">Tất cả file (director_assets/*)</option>
              {getDirectorAssetFiles().map((f) => (
                <option key={f.filename} value={f.filename}>
                  {f.filename}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {gdocsConfig.mode === "oauth" && !gdocsConnected ? (
              <button
                onClick={handleGdocsConnect}
                disabled={gdocsBusy || !gdocsConfig.clientId.trim()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-xs font-semibold text-white transition-all"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{gdocsBusy ? "Đang kết nối..." : "Kết nối Google Docs"}</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handleGdocsSyncNow}
                  disabled={
                    gdocsBusy ||
                    (gdocsConfig.mode === "apps_script"
                      ? !gdocsConfig.webhookUrl.trim() && !gdocsConfig.assetsWebhookUrl.trim()
                      : !gdocsConfig.documentId.trim())
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-xs font-semibold text-white transition-all"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{gdocsBusy ? "Đang ghi..." : "Trích xuất & Ghi lên Google Docs"}</span>
                </button>
                {gdocsConfig.mode === "oauth" && (
                  <button
                    onClick={() => disconnectGoogleDocs()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 border border-neutral-700"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    <span>Ngắt kết nối</span>
                  </button>
                )}
              </>
            )}

            <button
              onClick={handleDownloadContextBundle}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 border border-neutral-700"
            >
              <Download className="w-3.5 h-3.5 text-neutral-400" />
              <span>Tải .MD dự phòng</span>
            </button>
          </div>
        </div>

        {(gdocsConfig.lastSyncedAt || gdocsConfig.lastSyncError) && (
          <div
            className={`p-3 rounded-xl border text-xs flex flex-col gap-0.5 ${
              gdocsConfig.lastSyncStatus === "error"
                ? "bg-red-950/40 border-red-800/60 text-red-300"
                : "bg-emerald-950/30 border-emerald-800/50 text-emerald-300"
            }`}
          >
            {gdocsConfig.lastSyncStatus === "error" ? (
              <span>Lỗi đồng bộ: {gdocsConfig.lastSyncError}</span>
            ) : (
              <span>
                Đã đồng bộ lên Google Docs lúc <strong>{gdocsConfig.lastSyncedAt}</strong>
                {gdocsConfig.lastSyncReason ? ` (${gdocsConfig.lastSyncReason})` : ""}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
