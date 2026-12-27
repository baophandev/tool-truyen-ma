import { createExportStage } from "../exportStage";
import { footagePainter } from "../footage";
import { svgToImage, type VideoExportSegment } from "../exportUtils";
import { loadFonts, paintThumbnail, type ThumbFilm } from "../thumbnail/paint";
import type { ThumbnailSpec } from "../thumbnail/spec";
import { composeIntro } from "./compose";
import { introSeconds, introSound, shotAt, type IntroShot, type IntroSpec } from "./spec";

/** Ảnh dựng riêng chỉ vẽ một lần, chuyển động là do phóng và dời ảnh đó */
const artCache = new Map<string, { film: ThumbFilm; image: Promise<HTMLCanvasElement> }>();
function artImage(art: ThumbnailSpec, film: ThumbFilm): Promise<HTMLCanvasElement> {
  const key = JSON.stringify({ ...art, id: "" });
  const known = artCache.get(key);
  if (known?.film === film) return known.image;
  const image = paintThumbnail(art, film).then((p) => p.canvas);
  image.catch(() => artCache.delete(key));
  artCache.delete(key);
  artCache.set(key, { film, image });
  // Mỗi ảnh khoảng 8 MB
  if (artCache.size > 8) artCache.delete(artCache.keys().next().value!);
  return image;
}

/** Lấy hình của từng giây trong intro. Nhớ gọi `close` khi dùng xong */
export function openIntro(film: ThumbFilm) {
  let stage: ReturnType<typeof createExportStage> | undefined;
  const clips = footagePainter();
  return {
    async picture(shot: IntroShot, local: number): Promise<CanvasImageSource | null> {
      await loadFonts();
      if (shot.kind === "text") return null;
      if (shot.kind !== "scene") return artImage(shot.art, film);
      const scene = film.scenes.find((s) => s.scene_id === shot.scene.id);
      // Cảnh đã bị xoá khỏi phim thì chỉ còn chữ trên nền tối
      if (!scene) return null;
      const at = Math.min(shot.scene.at + local, (scene.duration_sec || 6) - 0.02);
      if (scene.footage) {
        const canvas = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
        await clips.paint(canvas.getContext("2d")!, scene.footage, at, 1920, 1080);
        return canvas;
      }
      stage ??= createExportStage(false);
      // Phụ đề không nằm trong hình SVG nên vẫn giữ lời kể, vì khẩu hình và cảnh nhìn từ ngoài tính theo nó
      stage.show({ ...scene, transitionIn: undefined, chapterTitle: undefined }, at);
      const svg = stage.getSvg();
      return svg && svgToImage(svg, at);
    },
    close() { stage?.destroy(); stage = undefined; clips.close(); },
  };
}

/** Intro dưới dạng một đoạn phim, đặt trước cảnh 1 lúc xuất */
export function introSegment(spec: IntroSpec, film: ThumbFilm): { segment: VideoExportSegment; close: () => void } {
  const source = openIntro(film);
  return {
    close: source.close,
    segment: {
      scene: introSound(spec, film.scenes),
      durationSec: introSeconds(spec),
      sameAs: JSON.stringify([spec, film.cast, film.scenes.map(({ audio: _a, by_hand: _b, ...s }) => s)]),
      draw: async (ctx, time, width, height) => {
        const { shot, local } = shotAt(spec, time);
        composeIntro(ctx, width, height, spec, time, await source.picture(shot, local));
      },
    },
  };
}
