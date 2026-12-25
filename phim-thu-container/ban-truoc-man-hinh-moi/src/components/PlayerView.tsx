import React, { useState, useEffect, useRef } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { SceneRenderer } from "../engine/SceneRenderer";
import { soundEngine, resolveSceneAmbience, resolveSceneMusic } from "../engine/AudioSynthesizer";
import {
  DEFAULT_TTS_VOICE,
  VOICE_LEAD_IN_SEC,
  getCachedVoiceEntry,
  uploadCustomAudioForScene,
  uploadCustomAudioBatch,
  uploadSingleFullAudioForAllScenes,
  clearCustomSceneVoice,
  hasActiveFullAudioSession,
  shiftSceneSplitBoundary,
} from "../engine/ttsService";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize2,
  Sparkles,
  Zap,
  Film,
  Layers,
  Activity,
  CircleDot,
  Upload,
  X,
} from "lucide-react";

interface TtsStatusInfo {
  state: "idle" | "dubbing" | "ready" | "error";
  message: string;
}

interface PlayerViewProps {
  scenes: DirectorSceneScript[];
  currentSceneIndex: number;
  onSelectScene: (index: number) => void;
  showGizmo: boolean;
  onToggleGizmo: () => void;
  showVignette?: boolean;
  onToggleVignette?: () => void;
  onDisableAllShake?: () => void;
  ttsStatus?: TtsStatusInfo;
  onUpdateScenes?: (nextScenes: DirectorSceneScript[]) => void;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  scenes,
  currentSceneIndex,
  onSelectScene,
  showGizmo,
  onToggleGizmo,
  showVignette = true,
  onToggleVignette,
  onDisableAllShake,
  ttsStatus,
  onUpdateScenes,
}) => {
  const singleAudioInputRef = useRef<HTMLInputElement>(null);
  const batchAudioInputRef = useRef<HTMLInputElement>(null);
  const fullAudioInputRef = useRef<HTMLInputElement>(null);
  const [uploadFeedback, setUploadFeedback] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isLetterbox, setIsLetterbox] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggeredSfxRef = useRef<Set<number>>(new Set());
  const voiceStartedRef = useRef<boolean>(false);
  const prevTimeRef = useRef<number>(0);
  const userMutedRef = useRef<boolean>(false);
  const activeScene = scenes[currentSceneIndex] || scenes[0];
  const sceneDuration = activeScene?.duration_sec || 6;

  // Reset timeline & SFX triggers when switching scenes + preload scene audio buffers
  useEffect(() => {
    setCurrentTime(0);
    triggeredSfxRef.current.clear();
    voiceStartedRef.current = false;
    prevTimeRef.current = 0;
    soundEngine.stopSceneVoice();
  }, [currentSceneIndex]);

  useEffect(() => {
    if (activeScene) {
      void soundEngine.preloadScene(activeScene);
    }
  }, [activeScene]);

  // Sync Scene Ambience & Scheduled One-Shot SFX during playback
  useEffect(() => {
    if (!activeScene || isMuted || !isPlaying) {
      soundEngine.stopSceneAmbience();
      soundEngine.stopSceneMusic();
      soundEngine.stopSceneVoice();
      voiceStartedRef.current = false;
      return;
    }
    const { ambience, volume } = resolveSceneAmbience(activeScene);
    void soundEngine.setSceneAmbience(ambience, volume);
    const { music, volume: musicVolume } = resolveSceneMusic(activeScene);
    void soundEngine.setSceneMusic(music, musicVolume);
  }, [activeScene, isMuted, isPlaying]);

  useEffect(() => {
    if (currentTime < prevTimeRef.current - 0.15) {
      triggeredSfxRef.current.clear();
      voiceStartedRef.current = false;
      soundEngine.stopSceneVoice();
    }
    prevTimeRef.current = currentTime;

    if (!activeScene || isMuted || !isPlaying) return;

    // Trigger Gemini TTS voiceover synced to VOICE_LEAD_IN_SEC
    if (!voiceStartedRef.current && currentTime >= VOICE_LEAD_IN_SEC) {
      const voiceEntry = getCachedVoiceEntry(activeScene, DEFAULT_TTS_VOICE);
      if (voiceEntry) {
        voiceStartedRef.current = true;
        const offset = Math.max(0, currentTime - VOICE_LEAD_IN_SEC);
        soundEngine.playSceneVoice(voiceEntry.buffer, offset);
      }
    }

    const cues = activeScene.audio?.sfx;
    if (!cues || cues.length === 0) return;

    cues.forEach((cue, idx) => {
      if (triggeredSfxRef.current.has(idx)) return;

      const hasDuration = typeof cue.durationSec === "number" && cue.durationSec > 0;
      const windowEnd = hasDuration ? cue.atTimeSec + cue.durationSec! - 0.05 : cue.atTimeSec + 0.45;

      if (currentTime >= cue.atTimeSec && currentTime < windowEnd) {
        triggeredSfxRef.current.add(idx);
        const elapsed = Math.max(0, currentTime - cue.atTimeSec);
        const remainingDur = hasDuration ? Math.max(0.05, cue.durationSec! - elapsed) : undefined;
        void soundEngine.playSfx(cue.id, cue.volume ?? 1.0, remainingDur, elapsed);
      }
    });
  }, [currentTime, activeScene, isMuted, isPlaying]);

  useEffect(() => {
    return () => {
      soundEngine.stopSceneAmbience();
      soundEngine.stopSceneMusic();
      soundEngine.stopSceneVoice();
    };
  }, []);

  // Smooth ~60fps requestAnimationFrame playback loop for A -> B motion
  useEffect(() => {
    if (!isPlaying) return;

    let rafId: number | null = null;
    let lastTimestamp = performance.now();
    let hasTriggeredAdvance = false;

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      setCurrentTime((prev) => {
        const next = prev + dt * playbackSpeed;
        if (next >= sceneDuration) {
          if (scenes.length > 1) {
            if (!hasTriggeredAdvance) {
              hasTriggeredAdvance = true;
              const nextIndex = (currentSceneIndex + 1) % scenes.length;
              onSelectScene(nextIndex);
            }
            return 0;
          }
          return next % sceneDuration;
        }
        return next;
      });

      if (!hasTriggeredAdvance) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, currentSceneIndex, scenes.length, sceneDuration, playbackSpeed, onSelectScene]);

  const activeVoiceEntry = activeScene ? getCachedVoiceEntry(activeScene, DEFAULT_TTS_VOICE) : null;

  const handleUploadSingleAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeScene || !onUpdateScenes) return;
    try {
      const updated = await uploadCustomAudioForScene(activeScene, file, DEFAULT_TTS_VOICE);
      const nextScenes = scenes.map((sc, idx) => (idx === currentSceneIndex ? updated : sc));
      onUpdateScenes(nextScenes);
      voiceStartedRef.current = false;
      setUploadFeedback(`Đã nạp ${file.name} (${updated.duration_sec?.toFixed(1)}s)`);
      window.setTimeout(() => setUploadFeedback(""), 3500);
    } catch (err: any) {
      setUploadFeedback(`Lỗi đọc file audio: ${err?.message || "Không hỗ trợ định dạng"}`);
    }
  };

  const handleUploadBatchAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0 || !onUpdateScenes) return;
    try {
      const { scenes: nextScenes, matchedCount } = await uploadCustomAudioBatch(
        scenes,
        files,
        DEFAULT_TTS_VOICE
      );
      onUpdateScenes(nextScenes);
      voiceStartedRef.current = false;
      setUploadFeedback(`Đã nạp ${matchedCount}/${scenes.length} cảnh từ ${files.length} file`);
      window.setTimeout(() => setUploadFeedback(""), 4000);
    } catch (err: any) {
      setUploadFeedback(`Lỗi đọc file audio: ${err?.message || "Không hỗ trợ định dạng"}`);
    }
  };

  const handleUploadFullAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onUpdateScenes) return;
    try {
      setUploadFeedback("Đang khởi chạy Whisper nhận diện & so khớp kịch bản...");
      const { scenes: nextScenes, matchedCount, method } =
        await uploadSingleFullAudioForAllScenes(scenes, file, DEFAULT_TTS_VOICE, {
          useWhisper: true,
          onProgress: (msg) => setUploadFeedback(msg),
        });
      onUpdateScenes(nextScenes);
      voiceStartedRef.current = false;
      setUploadFeedback(
        method === "whisper"
          ? `Đã khớp Whisper + kịch bản (${matchedCount}/${scenes.length} cảnh)`
          : `Đã cắt DP theo khoảng lặng (${matchedCount}/${scenes.length} cảnh)`
      );
      window.setTimeout(() => setUploadFeedback(""), 5000);
    } catch (err: any) {
      setUploadFeedback(`Lỗi đọc file audio: ${err?.message || "Không hỗ trợ định dạng"}`);
    }
  };

  const handleShiftSplit = (boundary: "start" | "end", direction: -1 | 1) => {
    if (!onUpdateScenes) return;
    const updated = shiftSceneSplitBoundary(scenes, currentSceneIndex, boundary, direction);
    if (!updated) return;
    onUpdateScenes(updated);
    setCurrentTime(0);
    voiceStartedRef.current = false;
    soundEngine.stopSceneVoice();
    setUploadFeedback(
      `Đã dịch điểm ${boundary === "start" ? "bắt đầu" : "kết thúc"} cảnh (${updated[currentSceneIndex]?.duration_sec?.toFixed(1)}s)`
    );
    window.setTimeout(() => setUploadFeedback(""), 2500);
  };

  // Audio mute sync
  const toggleAudio = () => {
    const nextMuted = !isMuted;
    userMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => console.error(err));
    } else {
      document.exitFullscreen().catch((err) => console.error(err));
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full">
      {/* Top Banner Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-900/60 border border-neutral-800/80 px-5 py-3 rounded-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-red-600 animate-pulse" />
          <h2 className="text-lg font-semibold tracking-wide text-neutral-100 flex items-center gap-2">
            <Film className="w-5 h-5 text-red-500" />
            <span>Rạp Chiếu Phim Bóng Đen</span>
          </h2>
          <span className="text-xs bg-red-950 text-red-300 border border-red-800/60 px-2.5 py-0.5 rounded-full font-mono">
            {activeScene?.scene_id}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Voiceover status in PlayerView (only shown when audio is loaded) */}
          {ttsStatus && ttsStatus.state === "ready" && (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-emerald-950/70 text-emerald-300 border-emerald-700/50"
              title={ttsStatus.message}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="max-w-[220px] truncate">{ttsStatus.message}</span>
            </div>
          )}

          {/* Upload custom voiceover audio (1 scene or batch) */}
          {onUpdateScenes && (
            <>
              <input
                ref={singleAudioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleUploadSingleAudio}
              />
              <input
                ref={batchAudioInputRef}
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={handleUploadBatchAudio}
              />
              <input
                ref={fullAudioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleUploadFullAudio}
              />
              <button
                type="button"
                onClick={() => fullAudioInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-200 border border-emerald-600/60 transition-all"
                title="Chỉ cần tải 1 file audio lồng tiếng chung cho toàn bộ phim — hệ thống tự cắt theo khoảng lặng & lời thoại từng cảnh"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Tải 1 Audio Chung</span>
              </button>
              <button
                type="button"
                onClick={() => singleAudioInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-200 border border-cyan-700/60 transition-all"
                title="Tải file audio lồng tiếng (.mp3, .wav, .m4a...) cho cảnh hiện tại và tự động khớp thời lượng"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {activeVoiceEntry?.voiceName === "custom_upload"
                    ? `Audio cảnh (${activeVoiceEntry.durationSec.toFixed(1)}s)`
                    : "Tải Audio Cảnh"}
                </span>
              </button>
              {activeVoiceEntry?.voiceName === "custom_upload" && (
                <button
                  type="button"
                  onClick={() => {
                    if (!activeScene) return;
                    clearCustomSceneVoice(activeScene, DEFAULT_TTS_VOICE);
                    voiceStartedRef.current = false;
                    soundEngine.stopSceneVoice();
                    onUpdateScenes([...scenes]);
                  }}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-red-900/80 text-neutral-300 hover:text-white border border-neutral-700 transition-all"
                  title="Gỡ bỏ audio đã tải của cảnh này"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => batchAudioInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-800 hover:bg-neutral-700 text-cyan-300 border border-neutral-700 transition-all"
                title="Chọn nhiều file audio cùng lúc để tự động gán cho các cảnh (theo tên scene_01, scene_02... hoặc theo thứ tự)"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Tải Audio Loạt</span>
              </button>
            </>
          )}

          {hasActiveFullAudioSession() && onUpdateScenes && (
            <div className="flex items-center gap-1 bg-neutral-900/90 border border-neutral-700/80 rounded-lg px-2 py-1 text-[11px] text-neutral-300">
              <span className="text-neutral-400 mr-0.5">Đầu:</span>
              <button
                type="button"
                onClick={() => handleShiftSplit("start", -1)}
                className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-cyan-900/80 text-cyan-300"
                title="Lùi điểm bắt đầu sang khoảng lặng trước"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => handleShiftSplit("start", 1)}
                className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-cyan-900/80 text-cyan-300"
                title="Tiến điểm bắt đầu sang khoảng lặng sau"
              >
                ▶
              </button>
              <span className="text-neutral-500 mx-1">|</span>
              <span className="text-neutral-400 mr-0.5">Cuối:</span>
              <button
                type="button"
                onClick={() => handleShiftSplit("end", -1)}
                className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-cyan-900/80 text-cyan-300"
                title="Lùi điểm kết thúc sang khoảng lặng trước"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => handleShiftSplit("end", 1)}
                className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-cyan-900/80 text-cyan-300"
                title="Tiến điểm kết thúc sang khoảng lặng sau"
              >
                ▶
              </button>
            </div>
          )}

          {uploadFeedback && (
            <span className="text-[11px] font-medium text-cyan-300 bg-cyan-950/60 border border-cyan-800/60 px-2.5 py-1 rounded-lg">
              {uploadFeedback}
            </span>
          )}

          {/* Audio toggle button */}
          <button
            onClick={toggleAudio}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              !isMuted
                ? "bg-red-700/80 text-white shadow-lg shadow-red-900/30"
                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
            }`}
            title="Âm thanh rùng rợn giả lập qua Web Audio API thuần"
          >
            {!isMuted ? <Volume2 className="w-4 h-4 text-white animate-pulse" /> : <VolumeX className="w-4 h-4" />}
            <span>{!isMuted ? "Âm thanh: BẬT" : "Bật âm thanh"}</span>
          </button>

          {/* Trigger Thunder */}
          <button
            onClick={() => soundEngine.triggerThunder()}
            disabled={isMuted}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-300 transition-all"
            title="Tạo tiếng sấm sét rền rĩ"
          >
            <Zap className="w-4 h-4 text-yellow-500" />
            <span>Sấm Sét</span>
          </button>

          {/* Gizmo Toggle */}
          <button
            onClick={onToggleGizmo}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              showGizmo
                ? "bg-emerald-800/80 text-emerald-200 border border-emerald-600/50"
                : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
            }`}
            title="Hiện tọa độ Y=800, các slot neo và socket nhân vật"
          >
            <Layers className="w-4 h-4" />
            <span>{showGizmo ? "Tắt Lưới Neo" : "Hiện Lưới Neo"}</span>
          </button>

          {/* Vignette Filter Toggle */}
          {onToggleVignette && (
            <button
              onClick={onToggleVignette}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                showVignette
                  ? "bg-neutral-800 hover:bg-neutral-700 text-purple-300 border border-purple-600/40"
                  : "bg-neutral-850 hover:bg-neutral-800 text-neutral-400 opacity-60 border border-neutral-700/50"
              }`}
              title="Bật/Tắt hiệu ứng tối 4 góc màn hình điện ảnh (Cinematic Vignette Filter)"
            >
              <CircleDot className={`w-4 h-4 ${showVignette ? "text-purple-400" : "text-neutral-500"}`} />
              <span>{showVignette ? "Tối Góc: Bật" : "Tối Góc: Tắt"}</span>
            </button>
          )}

          {/* Quick Disable All Shake if any scene has shake */}
          {scenes.some(
            (s) =>
              (s.camera?.shake && s.camera.shake !== "none") ||
              Boolean(s.camera?.keyframes?.some((kf) => kf.shake && kf.shake !== "none"))
          ) && onDisableAllShake && (
            <button
              onClick={onDisableAllShake}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-950/70 hover:bg-amber-900/90 text-amber-300 border border-amber-800/60 shadow-lg shadow-amber-950/30 transition-all"
              title="Tắt toàn bộ hiệu ứng rung lắc ống kính cho tất cả phân cảnh để ổn định hình ảnh"
            >
              <Activity className="w-4 h-4 text-amber-400" />
              <span>Tắt Rung Lắc</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Cinematic Viewport */}
      <div
        ref={containerRef}
        className={`relative w-full rounded-2xl overflow-hidden border border-neutral-800/80 bg-black shadow-2xl transition-all duration-300 ${
          isLetterbox ? "p-4 md:p-8 bg-neutral-950" : ""
        }`}
      >
        {/* The 2D Procedural SVG Horror Engine */}
        <div className="relative w-full overflow-hidden">
          <SceneRenderer
            script={activeScene}
            showGizmo={showGizmo}
            showSubtitles={true}
            showVignette={showVignette}
            currentTime={currentTime}
            interactiveDrag={false}
          />
        </div>
      </div>

      {/* Playback Controls & Timeline Scrubber */}
      <div className="bg-neutral-900/70 border border-neutral-800/80 p-4 md:p-5 rounded-2xl flex flex-col gap-4 backdrop-blur-md">
        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-neutral-400 w-10 text-right">
            {currentTime.toFixed(1)}s
          </span>
          <div
            className="flex-1 h-2 bg-neutral-800 hover:h-3 rounded-full overflow-hidden cursor-pointer transition-all relative"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pos = (e.clientX - rect.left) / rect.width;
              setCurrentTime(pos * sceneDuration);
            }}
          >
            <div
              className="h-full bg-gradient-to-r from-red-800 to-red-600 rounded-full transition-all duration-75"
              style={{ width: `${(currentTime / sceneDuration) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono text-neutral-400 w-10">
            {sceneDuration.toFixed(1)}s
          </span>
        </div>

        {/* Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Main Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const prevIndex = (currentSceneIndex - 1 + scenes.length) % scenes.length;
                onSelectScene(prevIndex);
                setCurrentTime(0);
              }}
              className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-all"
              title="Cảnh trước"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                const nextPlaying = !isPlaying;
                if (nextPlaying && isMuted && !userMutedRef.current) {
                  setIsMuted(false);
                  soundEngine.setMuted(false);
                }
                setIsPlaying(nextPlaying);
              }}
              className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-medium flex items-center gap-2 shadow-lg shadow-red-900/30 transition-all"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
              <span>{isPlaying ? "Tạm dừng" : "Phát phim"}</span>
            </button>

            <button
              onClick={() => {
                const nextIndex = (currentSceneIndex + 1) % scenes.length;
                onSelectScene(nextIndex);
                setCurrentTime(0);
              }}
              className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-all"
              title="Cảnh kế tiếp"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Speed & Options */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-neutral-800/80 rounded-xl p-1 border border-neutral-700/60">
              {[0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`px-2.5 py-1 text-xs rounded-lg font-mono transition-all ${
                    playbackSpeed === spd
                      ? "bg-red-700 text-white font-bold"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsLetterbox(!isLetterbox)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                isLetterbox
                  ? "bg-neutral-700 text-neutral-100 border-neutral-500"
                  : "bg-neutral-800 text-neutral-400 border-neutral-700 hover:text-neutral-200"
              }`}
            >
              Letterbox
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-all"
              title="Toàn màn hình"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Scene Playlist / Timeline Thumbnails */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-red-500" />
          <span>Danh Sách Cảnh Trong Phim ({scenes.length} cảnh)</span>
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {scenes.map((sc, idx) => {
            const isCur = idx === currentSceneIndex;
            return (
              <div
                key={sc.scene_id}
                onClick={() => {
                  onSelectScene(idx);
                  setCurrentTime(0);
                }}
                className={`cursor-pointer rounded-xl p-3 border transition-all ${
                  isCur
                    ? "bg-red-950/40 border-red-600/70 shadow-lg shadow-red-950/40 ring-1 ring-red-600/40"
                    : "bg-neutral-900/60 border-neutral-800/80 hover:bg-neutral-800/60 hover:border-neutral-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono font-bold text-red-400">
                    #{idx + 1}
                  </span>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    {sc.duration_sec || 6}s | {sc.lighting.sky_preset}
                  </span>
                </div>
                <h4 className="text-sm font-medium text-neutral-100 truncate">
                  {sc.title || sc.scene_id}
                </h4>
                <p className="text-xs text-neutral-400 truncate mt-1">
                  {sc.dialogue || "Không có lời thoại"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
