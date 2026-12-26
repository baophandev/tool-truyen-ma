/**
 * FILM & ASSET EXPORT UTILITIES
 * - SVG to PNG Snapshot
 * - SVG Download
 * - Realtime Video Recording via HTML5 Canvas & MediaRecorder
 */

import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import type { DirectorSceneScript } from "./types";
import {
  generateTimedSubtitleCues,
  getActiveSubtitleCue,
  SUBTITLE_LOOK,
  wrapSubtitle,
} from "./subtitleUtils";
import { renderFilmAudioBuffer } from "./AudioSynthesizer";
import { footagePainter, heardScene, missingFootage } from "./footage";

export type VideoExportFormat = "landscape_16_9" | "shorts_9_16";

export interface VideoExportSegment {
  scene: Partial<Pick<DirectorSceneScript, "dialogue" | "audio" | "weather" | "lighting" | "theme" | "actors" | "footage">>;
  durationSec: number;
  /** Đoạn tự vẽ hình của mình thay vì dựng cảnh, như intro. Vẽ kín cả khung `width` x `height` */
  draw?: (ctx: CanvasRenderingContext2D, localTimeSec: number, width: number, height: number) => Promise<void>;
  /** Hình thật của người dùng thì không phủ hạt phim lên */
  clean?: boolean;
}

export interface RecordedVideoResult {
  blob: Blob;
  extension: "mp4" | "webm";
  /** Có giá trị khi file ra bị câm: lý do để báo cho người dùng */
  silentReason?: string;
}

export function downloadFile(content: string | Blob, filename: string, mimeType: string) {
  const blob = typeof content === "string" ? new Blob([content], { type: mimeType }) : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJson(data: any, filename: string) {
  const jsonStr = JSON.stringify(data, null, 2);
  downloadFile(jsonStr, filename, "application/json");
}

export function exportSvgFile(svgElement: SVGSVGElement, filename: string) {
  const serializer = new XMLSerializer();
  let source = serializer.serializeToString(svgElement);
  if (!source.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
    source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  downloadFile(source, filename, "image/svg+xml;charset=utf-8");
}

export function drawCinemaSubtitle(
  ctx: CanvasRenderingContext2D,
  dialogue?: string,
  width = 1920,
  height = 1080,
  timeSec?: number,
  durationSec = 6
) {
  if (!dialogue || !dialogue.trim()) return;

  const cues = generateTimedSubtitleCues(dialogue, durationSec);
  const activeCue = getActiveSubtitleCue(cues, timeSec);
  if (!activeCue || !activeCue.text.trim()) return;

  ctx.save();
  const vertical = width < 1200;
  const size = vertical ? SUBTITLE_LOOK.verticalSize : (SUBTITLE_LOOK.size * width) / 1920;
  const lines = wrapSubtitle(activeCue.text, vertical ? SUBTITLE_LOOK.verticalLineChars : SUBTITLE_LOOK.lineChars);
  const step = size * SUBTITLE_LOOK.lineHeight;
  ctx.font = `${SUBTITLE_LOOK.weight} ${size}px ${SUBTITLE_LOOK.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = (SUBTITLE_LOOK.outline * 2 * size) / SUBTITLE_LOOK.size;
  lines.forEach((line, i) => {
    const y = height - (SUBTITLE_LOOK.bottom * size) / SUBTITLE_LOOK.size - step * (lines.length - 0.5 - i);
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = size * 0.3;
    ctx.shadowOffsetY = size * 0.08;
    ctx.strokeStyle = "rgba(4,7,10,0.88)";
    ctx.strokeText(line, width / 2, y);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(line, width / 2, y);
  });
  ctx.restore();
}

export async function exportPngSnapshot(
  svgElement: SVGSVGElement,
  filename: string,
  width = 1920,
  height = 1080,
  dialogue?: string
): Promise<void> {
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgElement);
  const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas 2d context");

  ctx.fillStyle = "#0A0A0C";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  drawCinemaSubtitle(ctx, dialogue, width, height, 0, 6);
  URL.revokeObjectURL(url);

  canvas.toBlob((blob) => {
    if (blob) {
      downloadFile(blob, filename, "image/png");
    }
  }, "image/png");
}

/**
 * Helper: find the active segment and local timestamp for a global timeline position.
 */
function resolveSegmentAtTime(
  segments: VideoExportSegment[],
  globalTimeSec: number
): { sceneIndex: number; segment: VideoExportSegment; localTimeSec: number } {
  let elapsed = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (globalTimeSec < elapsed + seg.durationSec || i === segments.length - 1) {
      return {
        sceneIndex: i,
        segment: seg,
        localTimeSec: Math.max(0, globalTimeSec - elapsed),
      };
    }
    elapsed += seg.durationSec;
  }
  return {
    sceneIndex: 0,
    segment: segments[0],
    localTimeSec: 0,
  };
}

/**
 * Seek all CSS/Web animations inside the live SVG to `localTimeSec` and bake
 * their computed transform, transformOrigin, opacity, and filter into a cloned
 * SVG so serialized <img> frames preserve all character, weather, and prop motion.
 */
function cloneSvgWithBakedAnimations(
  svgElement: SVGSVGElement,
  localTimeSec: number
): SVGSVGElement {
  const animations =
    typeof svgElement.getAnimations === "function"
      ? svgElement.getAnimations({ subtree: true })
      : [];

  const animatedTargets = new Set<Element>();
  const timeMs = Math.max(0, localTimeSec * 1000);

  for (const anim of animations) {
    try {
      anim.pause();
      anim.currentTime = timeMs;
      const target = (anim.effect as KeyframeEffect | null)?.target;
      if (target instanceof Element) {
        animatedTargets.add(target);
      }
    } catch {
      // Ignore non-seekable animations
    }
  }

  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  if (animatedTargets.size > 0) {
    const origAll = svgElement.querySelectorAll("*");
    const cloneAll = clone.querySelectorAll("*");
    const count = Math.min(origAll.length, cloneAll.length);

    for (let i = 0; i < count; i++) {
      const origEl = origAll[i];
      if (!animatedTargets.has(origEl)) continue;

      const cloneEl = cloneAll[i] as SVGElement;
      const cs = window.getComputedStyle(origEl);

      cloneEl.style.animation = "none";
      if (cs.transform && cs.transform !== "none") {
        cloneEl.style.transform = cs.transform;
      }
      if (cs.transformOrigin) {
        cloneEl.style.transformOrigin = cs.transformOrigin;
      }
      if (cs.opacity && cs.opacity !== "1") {
        cloneEl.style.opacity = cs.opacity;
      }
      if (cs.filter && cs.filter !== "none") {
        cloneEl.style.filter = cs.filter;
      }
    }
  }

  return clone;
}

/**
 * Resume any paused CSS/Web animations inside the live SVG after export finishes.
 */
function resumeSvgAnimations(svgElement: SVGSVGElement | null) {
  if (!svgElement || typeof svgElement.getAnimations !== "function") return;
  for (const anim of svgElement.getAnimations({ subtree: true })) {
    try {
      anim.play();
    } catch {
      // Ignore
    }
  }
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;
let backdropCanvas: HTMLCanvasElement | null = null;

function getAnimatedFilmGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedGrainCanvas) {
    const size = 128;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (gCtx) {
      const imgData = gCtx.createImageData(size, size);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 28;
      }
      gCtx.putImageData(imgData, 0, 0);
    }
    cachedGrainCanvas = c;
  }
  return ctx.createPattern(cachedGrainCanvas, "repeat");
}

/** Hình của cảnh đang dựng, với mọi chuyển động CSS đứng đúng giây `localTimeSec` */
export async function svgToImage(svgElement: SVGSVGElement, localTimeSec: number, serializer = new XMLSerializer()): Promise<HTMLImageElement> {
  const svgString = serializer.serializeToString(cloneSvgWithBakedAnimations(svgElement, localTimeSec));
  const url = URL.createObjectURL(new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = url;
    });
    if (typeof img.decode === "function") {
      await img.decode().catch(() => {});
    }
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Đưa hình ngang 16:9 vào khung xuất. Khung dọc thì hình nằm giữa, phía sau là chính nó làm nhoè */
export function drawStage(ctx: CanvasRenderingContext2D, img: CanvasImageSource, width: number, height: number) {
  ctx.fillStyle = "#0A0A0C";
  ctx.fillRect(0, 0, width, height);
  if (height <= width) {
    ctx.drawImage(img, 0, 0, width, height);
    return;
  }
  // Shorts 9:16 (1080x1920): Blurred atmospheric backdrop + crisp center crop / letterbox framing
  // Nền sẽ bị làm nhoè mạnh nên tô ở cỡ nhỏ là đủ, mắt không thấy khác mà đỡ tô cả khung lần thứ hai
  backdropCanvas ??= Object.assign(document.createElement("canvas"), { width: 960, height: 540 });
  backdropCanvas.getContext("2d")?.drawImage(img, 0, 0, 960, 540);
  ctx.save();
  ctx.filter = "blur(22px) brightness(0.42)";
  const bgScale = height / 1080;
  const bgW = 1920 * bgScale;
  ctx.drawImage(backdropCanvas, (width - bgW) / 2, 0, bgW, height);
  ctx.restore();

  // Main 16:9 stage centered + zoomed slightly (1.28x) for strong vertical presence
  const fgW = width * 1.32;
  const fgH = (fgW * 1080) / 1920;
  ctx.drawImage(img, (width - fgW) / 2, (height - fgH) / 2 - 40, fgW, fgH);
}

/** Animated 35mm Film Grain (subtle texture across frames) */
function drawGrain(ctx: CanvasRenderingContext2D, localTimeSec: number, width: number, height: number) {
  const grainPattern = getAnimatedFilmGrainPattern(ctx);
  if (!grainPattern) return;
  ctx.save();
  const ox = Math.floor((localTimeSec * 97) % 128);
  const oy = Math.floor((localTimeSec * 53) % 128);
  ctx.globalAlpha = 0.22;
  ctx.translate(ox, oy);
  ctx.fillStyle = grainPattern;
  ctx.fillRect(-ox, -oy, width + 128, height + 128);
  ctx.restore();
}

/**
 * Helper: render an SVG element + subtitle onto a 1920x1080 (or 1080x1920) 2D canvas.
 */
async function renderSvgFrameToCanvas(
  svgElement: SVGSVGElement,
  ctx: CanvasRenderingContext2D,
  serializer: XMLSerializer,
  width: number,
  height: number,
  dialogue: string | undefined,
  localTimeSec: number,
  durationSec: number
): Promise<void> {
  const img = await svgToImage(svgElement, localTimeSec, serializer);
  drawStage(ctx, img, width, height);
  drawCinemaSubtitle(ctx, dialogue, width, height > width ? height - 220 : height, localTimeSec, durationSec);
  drawGrain(ctx, localTimeSec, width, height);
}

/**
 * Find the first supported H.264 VideoEncoder configuration for 1080p @ 30fps.
 */
async function findSupportedH264Config(
  width: number,
  height: number,
  fps: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    return null;
  }

  const codecs = [
    "avc1.640028", // High Profile L4.0
    "avc1.4d002a", // Main Profile L4.2
    "avc1.420028", // Baseline Profile L4.0
    "avc1.42001f", // Baseline Profile L3.1
  ];

  for (const codec of codecs) {
    try {
      const config: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate: 6_000_000,
        framerate: fps,
      };
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) {
        return config;
      }
    } catch {
      // Try next codec
    }
  }
  return null;
}

/**
 * Record one or more sequential scenes into a single continuous MP4 (via WebCodecs + mp4-muxer)
 * or fallback to WebM (via MediaRecorder) if WebCodecs H.264 is unavailable.
 */
async function record(
  getSvgElement: () => SVGSVGElement | null,
  segments: VideoExportSegment[],
  onProgress?: (
    progressPercent: number,
    info?: { sceneIndex: number; totalScenes: number; localTimeSec: number; globalTimeSec: number }
  ) => void,
  onFrameStep?: (
    sceneIndex: number,
    localTimeSec: number,
    globalTimeSec: number
  ) => Promise<void> | void,
  format: VideoExportFormat = "landscape_16_9",
  /** Khung canvas nhỏ trên trang để người dùng thấy phim đang xuất tới đâu */
  getPreviewCanvas?: () => HTMLCanvasElement | null
): Promise<RecordedVideoResult> {
  if (segments.length === 0) {
    throw new Error("Không có cảnh nào để xuất video.");
  }

  const width = format === "shorts_9_16" ? 1080 : 1920;
  const height = format === "shorts_9_16" ? 1920 : 1080;
  const fps = 30;
  const normalizedSegments = segments.map((seg) => {
    const rawDur = Math.max(0.5, Number(seg.durationSec) || 6);
    const frameLockedDur = Math.max(1 / fps, Math.round(rawDur * fps) / fps);
    return {
      ...seg,
      durationSec: frameLockedDur,
    };
  });
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  if (!ctx) throw new Error("Canvas context not available");

  const serializer = new XMLSerializer();
  const totalDurationSec = normalizedSegments.reduce((sum, s) => sum + s.durationSec, 0);
  const totalFrames = Math.max(1, Math.round(totalDurationSec * fps));

  const waitForFrameCommit = async () => {
    await new Promise<void>((res) => {
      const fallback = window.setTimeout(res, 35);
      requestAnimationFrame(() => {
        window.clearTimeout(fallback);
        res();
      });
    });
  };

  // Preferred Path: Deterministic frame-by-frame MP4 via WebCodecs + mp4-muxer
  const h264Config = await findSupportedH264Config(width, height, fps);
  if (h264Config) {
    // Prepare optional AAC Audio Track via OfflineAudioContext + WebCodecs AudioEncoder
    let renderedAudio: AudioBuffer | null = null;
    let audioConfig: AudioEncoderConfig | null = null;
    let silentReason: string | undefined;
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") {
      silentReason = "Trình duyệt này không nén được âm thanh. Hãy dùng Chrome hoặc Edge bản mới.";
    } else {
      try {
        // Chrome trên một số máy không có bộ nén AAC. Khi đó dùng Opus, cũng nằm được trong MP4 và YouTube nhận
        let chosen: AudioEncoderConfig | null = null;
        for (const [codec, sampleRate] of [["mp4a.40.2", 44100], ["opus", 48000]] as const) {
          const candidate: AudioEncoderConfig = { codec, sampleRate, numberOfChannels: 2, bitrate: 160_000 };
          if ((await AudioEncoder.isConfigSupported(candidate).catch(() => null))?.supported) {
            chosen = candidate;
            break;
          }
        }
        if (!chosen) {
          silentReason = "Trình duyệt này không có bộ nén âm thanh AAC lẫn Opus. Hãy dùng Chrome hoặc Edge bản mới.";
        } else {
          renderedAudio = await renderFilmAudioBuffer(
            normalizedSegments.map((s) => ({
              scene: s.scene as DirectorSceneScript,
              durationSec: s.durationSec,
              fadeSfxAtEnd: Boolean(s.draw) && !s.scene.footage,
            })),
            chosen.sampleRate
          );
          if (renderedAudio) {
            audioConfig = chosen;
          }
        }
      } catch (err) {
        console.warn("Audio pre-render skipped, exporting video-only MP4:", err);
        silentReason = `Không trộn được âm thanh: ${err instanceof Error ? err.message : String(err)}`;
      }
    }

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: "avc",
        width,
        height,
      },
      ...(audioConfig
        ? {
            audio: {
              codec: audioConfig.codec === "opus" ? ("opus" as const) : ("aac" as const),
              numberOfChannels: 2,
              sampleRate: audioConfig.sampleRate,
            },
          }
        : {}),
      fastStart: "in-memory",
    });

    let audioEncoder: AudioEncoder | null = null;
    if (audioConfig && renderedAudio) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => {
          muxer.addAudioChunk(chunk, meta);
        },
        error: (err) => {
          console.warn("AudioEncoder warning:", err);
          silentReason = `Bộ nén âm thanh báo lỗi: ${err.message}`;
        },
      });
      audioEncoder.configure(audioConfig);
    }

    let encoderError: unknown = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err;
      },
    });
    encoder.configure(h264Config);

    const frameDurationUs = Math.round(1_000_000 / fps);
    let lastPreviewAt = 0;

    try {
      for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (encoderError) throw encoderError;

        const globalTimeSec = frameIdx / fps;
        const { sceneIndex, segment, localTimeSec } = resolveSegmentAtTime(
          normalizedSegments,
          globalTimeSec
        );

        if (onFrameStep && !segment.draw) {
          // Không chờ requestAnimationFrame hay setTimeout: trình duyệt bóp chậm cả hai khi tab bị che
          await onFrameStep(sceneIndex, localTimeSec, globalTimeSec);
        }

        if (onProgress) {
          onProgress(
            Math.min(100, Math.round(((frameIdx + 1) / totalFrames) * 100)),
            {
              sceneIndex,
              totalScenes: normalizedSegments.length,
              localTimeSec,
              globalTimeSec,
            }
          );
        }

        const svgElement = segment.draw ? null : getSvgElement();
        if (segment.draw) {
          await segment.draw(ctx, localTimeSec, width, height);
          if (!segment.clean) drawGrain(ctx, localTimeSec, width, height);
        } else if (svgElement) {
          try {
            await renderSvgFrameToCanvas(
              svgElement,
              ctx,
              serializer,
              width,
              height,
              segment.scene.dialogue,
              localTimeSec,
              segment.durationSec
            );
          } catch (err) {
            console.warn("Frame capture error:", err);
          }
        }

        const frame = new VideoFrame(canvas, {
          timestamp: frameIdx * frameDurationUs,
          duration: frameDurationUs,
        });
        try {
          encoder.encode(frame, { keyFrame: frameIdx % fps === 0 });
        } finally {
          frame.close();
        }

        const preview = getPreviewCanvas?.();
        if (preview && performance.now() - lastPreviewAt > 500) {
          lastPreviewAt = performance.now();
          preview.getContext("2d")?.drawImage(canvas, 0, 0, preview.width, preview.height);
        }

        while (encoder.encodeQueueSize > 8 && !encoderError) {
          await new Promise((res) => encoder.addEventListener("dequeue", res, { once: true }));
        }
      }

      await encoder.flush();
      encoder.close();

      if (audioEncoder && renderedAudio) {
        const ch0 = renderedAudio.getChannelData(0);
        const ch1 = renderedAudio.numberOfChannels > 1 ? renderedAudio.getChannelData(1) : ch0;
        const totalSamples = renderedAudio.length;
        const chunkSamples = 4096;
        for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
          const count = Math.min(chunkSamples, totalSamples - offset);
          const planar = new Float32Array(count * 2);
          planar.set(ch0.subarray(offset, offset + count), 0);
          planar.set(ch1.subarray(offset, offset + count), count);
          const audioData = new AudioData({
            format: "f32-planar",
            sampleRate: renderedAudio.sampleRate,
            numberOfFrames: count,
            numberOfChannels: 2,
            timestamp: Math.round((offset / renderedAudio.sampleRate) * 1_000_000),
            data: planar,
          });
          audioEncoder.encode(audioData);
          audioData.close();
        }
        await audioEncoder.flush();
        audioEncoder.close();
      }

      muxer.finalize();
    } finally {
      resumeSvgAnimations(getSvgElement());
    }

    if (encoderError) throw encoderError;
    return {
      blob: new Blob([target.buffer], { type: "video/mp4" }),
      extension: "mp4",
      ...(silentReason ? { silentReason } : {}),
    };
  }

  // Fallback Path: MediaRecorder WebM for browsers without WebCodecs H.264
  const stream = canvas.captureStream(fps);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5000000 });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const videoBlob = new Blob(chunks, { type: "video/webm" });
      resolve({ blob: videoBlob, extension: "webm", silentReason: "Trình duyệt này không nén được MP4 nên phim ra dạng WebM và không có tiếng. Hãy dùng Chrome hoặc Edge bản mới." });
    };

    recorder.onerror = (e) => reject(e);

    const runCapture = async () => {
      recorder.start(200);
      const frameDurationMs = 1000 / fps;

      for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        const frameStart = performance.now();
        const globalTimeSec = frameIdx / fps;
        const { sceneIndex, segment, localTimeSec } = resolveSegmentAtTime(
          normalizedSegments,
          globalTimeSec
        );

        if (onFrameStep && !segment.draw) {
          await onFrameStep(sceneIndex, localTimeSec, globalTimeSec);
          await waitForFrameCommit();
        }

        if (onProgress) {
          onProgress(
            Math.min(100, Math.round(((frameIdx + 1) / totalFrames) * 100)),
            {
              sceneIndex,
              totalScenes: normalizedSegments.length,
              localTimeSec,
              globalTimeSec,
            }
          );
        }

        const svgElement = segment.draw ? null : getSvgElement();
        if (segment.draw) {
          await segment.draw(ctx, localTimeSec, width, height);
          if (!segment.clean) drawGrain(ctx, localTimeSec, width, height);
        } else if (svgElement) {
          try {
            await renderSvgFrameToCanvas(
              svgElement,
              ctx,
              serializer,
              width,
              height,
              segment.scene.dialogue,
              localTimeSec,
              segment.durationSec
            );
          } catch (err) {
            console.warn("Frame capture error:", err);
          }
        }

        const elapsed = performance.now() - frameStart;
        const waitMs = Math.max(0, frameDurationMs - elapsed);
        if (waitMs > 0) {
          await new Promise((res) => setTimeout(res, waitMs));
        }
      }

      setTimeout(() => recorder.stop(), 200);
    };

    runCapture().catch(reject);
  });
}

/**
 * Xuất phim. Cảnh dùng video, ảnh của người dùng thì tự vẽ hình của mình, không qua sân khấu.
 */
export async function recordScenesToVideo(getSvgElement: Parameters<typeof record>[0], segments: VideoExportSegment[], ...rest: DropTwo<Parameters<typeof record>>): Promise<RecordedVideoResult> {
  const lost = missingFootage(segments.map((s) => s.scene));
  if (lost.length) throw new Error(`Không tìm thấy file ${lost.map((i) => `"${segments[i].scene.footage!.name}"`).join(", ")}. Hãy mở cảnh đó ở bước Sửa cảnh rồi chọn lại file.`);
  const painter = footagePainter();
  try {
    return await record(getSvgElement, segments.map((seg): VideoExportSegment => {
      const { footage } = seg.scene;
      if (!footage || seg.draw) return seg;
      const { dialogue } = heardScene(seg.scene);
      return {
        ...seg, clean: true,
        draw: async (ctx, time, width, height) => {
          await painter.paint(ctx, footage, time, width, height);
          drawCinemaSubtitle(ctx, dialogue, width, height > width ? height - 220 : height, time, seg.durationSec);
        },
      };
    }), ...rest);
  } finally {
    painter.close();
  }
}
type DropTwo<T extends unknown[]> = T extends [unknown, unknown, ...infer R] ? R : never;

/**
 * Record single animated SVG to video (MP4 via WebCodecs, or WebM fallback)
 */
export async function recordSvgToVideo(
  svgElement: SVGSVGElement,
  durationSec: number,
  onProgress?: (progressPercent: number) => void,
  onTimeStep?: (timeSec: number) => Promise<void> | void,
  dialogue?: string
): Promise<Blob> {
  const result = await recordScenesToVideo(
    () => svgElement,
    [{ scene: { dialogue }, durationSec }],
    (pct) => onProgress?.(pct),
    (_idx, localTimeSec) => onTimeStep?.(localTimeSec)
  );
  return result.blob;
}

