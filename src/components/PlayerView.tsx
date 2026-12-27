import React, { useState, useEffect, useMemo, useRef } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { SceneRenderer } from "../engine/SceneRenderer";
import { FootageView } from "./FootageView";
import { isInserted } from "../engine/footage";
import { useSceneSound } from "./useSceneSound";
import { soundEngine } from "../engine/AudioSynthesizer";
import {
  DEFAULT_TTS_VOICE,
  getCachedVoiceEntry,
  uploadCustomAudioForScene,
  uploadCustomAudioBatch,
  uploadSingleFullAudioForAllScenes,
  clearCustomSceneVoice,
  canShiftVoice,
  VoiceCancelled,
  shiftSceneSplitBoundary,
} from "../engine/ttsService";
import { warmUpWhisper } from "../engine/whisperClient";
import { Maximize2, Pause, Play, SkipBack, SkipForward, Upload, Volume2, VolumeX, X } from "lucide-react";
import { SceneStrip } from "./studio/SceneStrip";
import { button, Fold, Heading, input, Note, Notice, primary, Segments, sidebar, Tick } from "./studio/ui";
import { useThumbnails } from "./studio/useThumbnails";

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

type VoiceScope = "empty" | "all" | "range";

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
  /** Nạp giọng cho những cảnh nào. null là để công cụ tự chọn */
  const [scopePicked, setScopePicked] = useState<VoiceScope | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isLetterbox, setIsLetterbox] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const userMutedRef = useRef<boolean>(false);
  const activeScene = scenes[currentSceneIndex] || scenes[0];
  const sceneDuration = activeScene?.duration_sec || 6;

  // Đổi cảnh thì về đầu cảnh
  useEffect(() => {
    setCurrentTime(0);
  }, [currentSceneIndex]);
  const restartVoice = useSceneSound(activeScene, currentTime, isPlaying, isMuted);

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

  // Phim làm nhiều lượt thì giọng cũng nạp nhiều đợt: đợt sau chỉ vào những cảnh chưa có giọng
  const speaking = scenes.filter((s) => s.dialogue?.trim() && !isInserted(s));
  const unvoiced = speaking.filter((s) => !getCachedVoiceEntry(s));
  const partly = unvoiced.length > 0 && unvoiced.length < speaking.length;
  const scope: VoiceScope = scopePicked === "empty" && !partly ? "all" : scopePicked ?? (partly ? "empty" : "all");
  const numberOf = (s: DirectorSceneScript) => scenes.indexOf(s) + 1;
  const [rangeFrom, rangeTo] = range ?? [unvoiced[0] ? numberOf(unvoiced[0]) : 1, scenes.length];
  const targetScenes = scope === "all" ? scenes : scope === "empty" ? unvoiced : scenes.slice(Math.max(0, rangeFrom - 1), rangeTo);
  const voiceTargets = scope === "all" ? undefined : new Set(targetScenes.map((s) => s.scene_id));
  const overwritten = targetScenes.filter((s) => getCachedVoiceEntry(s)).length;

  const activeVoiceEntry = activeScene ? getCachedVoiceEntry(activeScene, DEFAULT_TTS_VOICE) : null;

  const handleUploadSingleAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeScene || !onUpdateScenes) return;
    try {
      const updated = await uploadCustomAudioForScene(activeScene, file, DEFAULT_TTS_VOICE);
      const nextScenes = scenes.map((sc, idx) => (idx === currentSceneIndex ? updated : sc));
      onUpdateScenes(nextScenes);
      restartVoice();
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
        DEFAULT_TTS_VOICE,
        voiceTargets
      );
      onUpdateScenes(nextScenes);
      restartVoice();
      setScopePicked(null);
      setUploadFeedback(`Đã nạp ${matchedCount}/${targetScenes.length} cảnh từ ${files.length} file`);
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
      setUploadFeedback("Đang đọc file giọng...");
      const { scenes: nextScenes, matchedCount, method } =
        await uploadSingleFullAudioForAllScenes(scenes, file, DEFAULT_TTS_VOICE, {
          useWhisper: true,
          only: voiceTargets,
          onOdd: (message) => window.confirm(message),
          onProgress: (msg) => setUploadFeedback(msg),
        });
      onUpdateScenes(nextScenes);
      restartVoice();
      setScopePicked(null);
      setUploadFeedback(
        method === "whisper"
          ? `Đã khớp giọng với lời thoại (${matchedCount} cảnh)`
          : `Đã cắt theo quãng nghỉ (${matchedCount} cảnh), chưa nghe kiểm tra được`
      );
      window.setTimeout(() => setUploadFeedback(""), 5000);
    } catch (err: any) {
      if (err instanceof VoiceCancelled) { setUploadFeedback(""); return; }
      setUploadFeedback(`Lỗi đọc file audio: ${err?.message || "Không hỗ trợ định dạng"}`);
    }
  };

  const handleShiftSplit = (boundary: "start" | "end", direction: -1 | 1) => {
    if (!onUpdateScenes) return;
    const updated = shiftSceneSplitBoundary(scenes, currentSceneIndex, boundary, direction);
    if (!updated) return;
    onUpdateScenes(updated);
    setCurrentTime(0);
    restartVoice();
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

  const picture = useThumbnails(scenes, isPlaying);
  const filmLength = scenes.reduce((sum, s) => sum + (s.duration_sec || 6), 0);
  const step = (by: -1 | 1) => {
    onSelectScene((currentSceneIndex + by + scenes.length) % scenes.length);
    setCurrentTime(0);
  };
  const togglePlay = () => {
    const nextPlaying = !isPlaying;
    if (nextPlaying && isMuted && !userMutedRef.current) {
      setIsMuted(false);
      soundEngine.setMuted(false);
    }
    setIsPlaying(nextPlaying);
  };
  // Phím cách: chạy, dừng, giống màn hình Sửa cảnh
  const toggleRef = useRef(togglePlay);
  toggleRef.current = togglePlay;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || el.closest("input:not([type=range]), textarea, select, summary, [role=dialog]")) return;
      e.preventDefault();
      toggleRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Đang dừng thì bỏ lớp chuyển cảnh, nếu không đầu cảnh chỉ thấy màn đen */
  const shown = useMemo(() => (isPlaying ? activeScene : { ...activeScene, transitionIn: undefined }), [activeScene, isPlaying]);
  const hasVoice = ttsStatus?.state === "ready";
  const ownVoice = activeVoiceEntry?.voiceName === "custom_upload" ? activeVoiceEntry : null;
  const shaking = scenes.some(
    (s) => (s.camera?.shake && s.camera.shake !== "none") || Boolean(s.camera?.keyframes?.some((kf) => kf.shake && kf.shake !== "none"))
  );

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[132px_minmax(0,1fr)_312px]">
      <SceneStrip scenes={scenes} current={currentSceneIndex} onPick={(i) => { onSelectScene(i); setCurrentTime(0); }} picture={picture} />

      <main className="min-w-0 min-h-0 flex flex-col gap-2.5 px-3.5 py-2.5">
        <div className="shrink-0 min-h-9 flex items-center justify-between gap-3">
          <h1 className="m-0 min-w-0 truncate text-base font-semibold">{currentSceneIndex + 1}. {activeScene?.title || "Cảnh chưa đặt tên"}</h1>
          <span className="shrink-0 text-[13px] text-ink3">{scenes.length} cảnh, {Math.floor(filmLength / 60)} phút {Math.round(filmLength % 60)} giây</span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center" style={{ containerType: "size" }}>
          <div ref={containerRef} className={`bg-black flex items-center justify-center ${isLetterbox ? "p-6" : ""}`} style={{ width: "min(100cqw, calc(100cqh * 16 / 9))" }}>
            <div className="relative w-full overflow-hidden" onClick={togglePlay}>
              {activeScene.footage ? <FootageView key={activeScene.footage.file} scene={activeScene} time={currentTime} playing={isPlaying} muted={isMuted} speed={playbackSpeed} /> : <SceneRenderer
                script={shown}
                showGizmo={showGizmo}
                showCameraHud={showGizmo}
                showSubtitles={true}
                showVignette={showVignette}
                currentTime={currentTime}
                interactiveDrag={false}
              />}
            </div>
          </div>
        </div>

        <div className="shrink-0 rounded-lg bg-panel px-3 py-2.5 flex flex-col gap-2">
          <div className="flex items-center gap-3 text-[13px] text-ink3">
            <span className="w-16 text-right">{currentTime.toFixed(1)} giây</span>
            <input
              type="range" aria-label="Tua trong cảnh" className="flex-1 accent-pick" min={0} max={sceneDuration} step={0.05} value={Math.min(currentTime, sceneDuration)}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
            />
            <span className="w-16">{sceneDuration.toFixed(1)} giây</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={button} onClick={() => step(-1)} title="Cảnh trước" aria-label="Cảnh trước"><SkipBack className="w-4 h-4" /></button>
            <button type="button" className={`${primary} min-w-32`} onClick={togglePlay} title="Phím cách">{isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}{isPlaying ? "Dừng" : "Phát phim"}</button>
            <button type="button" className={button} onClick={() => step(1)} title="Cảnh kế tiếp" aria-label="Cảnh kế tiếp"><SkipForward className="w-4 h-4" /></button>
            <button type="button" className={button} onClick={toggleAudio} aria-pressed={!isMuted}>{isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}{isMuted ? "Đang tắt tiếng" : "Đang bật tiếng"}</button>
            <span className="ml-auto flex items-center gap-2">
              <Segments label="Tốc độ" value={playbackSpeed} options={[[0.5, "0,5x"], [1, "1x"], [2, "2x"]]} onPick={setPlaybackSpeed} />
              <button type="button" className={button} onClick={toggleFullscreen} title="Toàn màn hình" aria-label="Toàn màn hình"><Maximize2 className="w-4 h-4" /></button>
            </span>
          </div>
        </div>
      </main>

      <aside aria-label="Giọng đọc và cách xem" className={sidebar}>
        {onUpdateScenes && (
          <section className="flex flex-col gap-2.5">
            <Heading>Giọng đọc</Heading>
            <input ref={singleAudioInputRef} type="file" accept="audio/*" className="hidden" onChange={handleUploadSingleAudio} />
            <input ref={batchAudioInputRef} type="file" accept="audio/*" multiple className="hidden" onChange={handleUploadBatchAudio} />
            <input ref={fullAudioInputRef} type="file" accept="audio/*" className="hidden" onChange={handleUploadFullAudio} />
            {uploadFeedback
              ? <Notice tone={uploadFeedback.startsWith("Lỗi") ? "danger" : "good"}>{uploadFeedback}</Notice>
              : <Note>{hasVoice ? ttsStatus?.message : "Phim chưa có giọng. Tải một file cho cả phim, công cụ tự cắt theo lời từng cảnh."}</Note>}
            {speaking.length > 1 && speaking.length > unvoiced.length && (
              <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
                <span>Nạp giọng cho:</span>
                <Segments label="Nạp giọng cho" value={scope} options={[...(partly ? [["empty", "Chưa có giọng"] as const] : []), ["all", "Cả phim"], ["range", "Tự chọn"]]} onPick={setScopePicked} />
                {scope === "range" && (
                  <div className="flex items-center gap-1.5">
                    Từ cảnh
                    <input type="number" aria-label="Từ cảnh" className={`${input} w-16!`} min={1} max={scenes.length} value={rangeFrom || ""} onChange={(e) => setRange([Number(e.target.value), rangeTo])} />
                    tới cảnh
                    <input type="number" aria-label="Tới cảnh" className={`${input} w-16!`} min={1} max={scenes.length} value={rangeTo || ""} onChange={(e) => setRange([rangeFrom, Number(e.target.value)])} />
                  </div>
                )}
                <span className={overwritten ? "text-warn" : "text-ink3"}>
                  {scope === "empty" && `${unvoiced.length} cảnh, từ cảnh ${numberOf(unvoiced[0])} tới cảnh ${numberOf(unvoiced.at(-1)!)}. Giọng các cảnh khác giữ nguyên.`}
                  {scope !== "empty" && (overwritten ? `${overwritten} cảnh đang có giọng sẽ bị thay bằng giọng mới.` : "Giọng các cảnh khác giữ nguyên.")}
                </span>
              </div>
            )}
            <button type="button" className={button} disabled={!targetScenes.length} onClick={() => { warmUpWhisper(); fullAudioInputRef.current?.click(); }}><Upload className="w-4 h-4" />{voiceTargets ? `Tải một file cho ${targetScenes.length} cảnh này` : "Tải một file cho cả phim"}</button>
            <button type="button" className={button} title="Ghép theo tên file scene_01, scene_02, hoặc theo thứ tự" onClick={() => batchAudioInputRef.current?.click()}><Upload className="w-4 h-4" />Tải nhiều file, mỗi cảnh một file</button>
            <div className="flex gap-1.5">
              <button type="button" className={`${button} flex-1`} disabled={isInserted(activeScene)} onClick={() => singleAudioInputRef.current?.click()}><Upload className="w-4 h-4" />{ownVoice ? `Đổi giọng cảnh ${currentSceneIndex + 1} (${ownVoice.durationSec.toFixed(1)} giây)` : `Tải riêng cho cảnh ${currentSceneIndex + 1}`}</button>
              {ownVoice && (
                <button
                  type="button" className={`${button} text-danger!`} title="Gỡ giọng của cảnh này" aria-label="Gỡ giọng của cảnh này"
                  onClick={() => {
                    if (!activeScene) return;
                    clearCustomSceneVoice(activeScene, DEFAULT_TTS_VOICE);
                    restartVoice();
                    soundEngine.stopSceneVoice();
                    onUpdateScenes([...scenes]);
                  }}
                ><X className="w-4 h-4" /></button>
              )}
            </div>
            {canShiftVoice(activeScene) && (
              <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
                <span>Giọng cảnh {currentSceneIndex + 1} bị cắt lệch thì dời chỗ cắt:</span>
                {([["start", "Chỗ bắt đầu"], ["end", "Chỗ kết thúc"]] as const).map(([edge, name]) => (
                  <div key={edge} className="flex items-center gap-1.5">
                    <span className="flex-1">{name}</span>
                    <button type="button" className={button} onClick={() => handleShiftSplit(edge, -1)}>Sớm hơn</button>
                    <button type="button" className={button} onClick={() => handleShiftSplit(edge, 1)}>Muộn hơn</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="border-t border-line">
          <Fold name="Cách xem">
            {onToggleVignette && <Tick name="Tối bốn góc hình" on={showVignette} onSet={onToggleVignette} />}
            <Tick name="Chừa viền đen quanh hình" on={isLetterbox} onSet={setIsLetterbox} />
            <Tick name="Hiện lưới toạ độ và tên góc máy" on={showGizmo} onSet={onToggleGizmo} />
            {shaking && onDisableAllShake && <button type="button" className={button} onClick={onDisableAllShake}>Tắt rung máy cả phim</button>}
            <button type="button" className={button} disabled={isMuted} title={isMuted ? "Bật tiếng trước đã" : undefined} onClick={() => soundEngine.triggerThunder()}>Nghe thử tiếng sấm</button>
          </Fold>
        </div>

        <section className="flex flex-col gap-1.5">
          <Heading>Lời kể</Heading>
          <ol className="m-0 p-0 list-none flex flex-col">
            {scenes.map((sc, idx) => (
              <li key={sc.scene_id}>
                <button
                  type="button" aria-current={idx === currentSceneIndex} onClick={() => { onSelectScene(idx); setCurrentTime(0); }}
                  className={`w-full rounded-md px-2 py-1.5 text-left text-[13px] flex gap-2 focus-visible:outline-2 focus-visible:outline-white ${idx === currentSceneIndex ? "bg-picked text-ink" : "text-ink2 hover:bg-raised"}`}
                >
                  <span className="w-5 shrink-0 text-right text-ink3">{idx + 1}</span>
                  <span className="min-w-0">{sc.dialogue || <span className="text-ink3">{isInserted(sc) ? `Đoạn chèn: ${sc.title}` : "Không có lời"}</span>}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </aside>
    </div>
  );
};
