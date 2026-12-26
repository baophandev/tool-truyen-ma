import React, { useEffect, useRef, useState } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { drawCinemaSubtitle } from "../engine/exportUtils";
import { drawFootage, footageFile, footageTime, heardScene, openFootage, type OpenFootage } from "../engine/footage";

// Phụ đề tính cỡ chữ theo bề ngang, dưới 1200 là khung dọc
const WIDTH = 1280;
const HEIGHT = 720;

interface Props {
  /** Cảnh có `footage` */
  scene: DirectorSceneScript;
  time: number;
  playing?: boolean;
  muted?: boolean;
  speed?: number;
}

/** Xem cảnh dùng video, ảnh của người dùng. Vẽ bằng đúng hàm của bản xuất nên thấy sao thì ra phim vậy */
export const FootageView: React.FC<Props> = ({ scene, time, playing = false, muted = true, speed = 1 }) => {
  const clip = scene.footage!;
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [source, setSource] = useState<OpenFootage | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let open: OpenFootage | null = null;
    let gone = false;
    setSource(null);
    setProblem("");
    const blob = footageFile(clip.file);
    if (!blob) {
      setProblem(`Không tìm thấy file "${clip.name}". Hãy chọn lại file ở bước Sửa cảnh.`);
      return;
    }
    openFootage(blob, clip.kind).then(
      (got) => { if (gone) got.close(); else setSource((open = got)); },
      (err: Error) => { if (!gone) setProblem(err.message); }
    );
    return () => { gone = true; open?.close(); };
  }, [clip.file, clip.kind, clip.name]);

  const paint = useRef(() => {});
  paint.current = () => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !source) return;
    drawFootage(ctx, source.media, source.width, source.height, WIDTH, HEIGHT, clip.fit);
    drawCinemaSubtitle(ctx, heardScene(scene).dialogue, WIDTH, HEIGHT, time, scene.duration_sec || 6);
  };

  // Tua xong mới có hình mới, nên vẽ lại lúc đó
  useEffect(() => {
    const media = source?.media;
    if (!(media instanceof HTMLVideoElement)) return;
    const redraw = () => paint.current();
    media.addEventListener("seeked", redraw);
    return () => media.removeEventListener("seeked", redraw);
  }, [source]);

  // Video tự chạy theo nhịp của nó, đồng hồ của cảnh chỉ kéo lại khi lệch thấy được
  useEffect(() => {
    const media = source?.media;
    if (media instanceof HTMLVideoElement) {
      const wanted = footageTime(clip, time);
      const running = playing && footageTime(clip, time + 0.1) > wanted;
      const drift = Math.abs(media.currentTime - wanted);
      media.muted = muted || clip.sound !== "own";
      media.playbackRate = speed;
      if (running) {
        if (drift > 0.3) media.currentTime = wanted;
        if (media.paused) media.play().catch(() => {});
      } else {
        if (!media.paused) media.pause();
        if (drift > 0.02) media.currentTime = wanted;
      }
    }
    paint.current();
  }, [source, clip, time, playing, muted, speed, scene]);

  return (
    <div className="relative w-full aspect-video bg-black">
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="block w-full h-full" />
      {problem && <p role="alert" className="absolute inset-0 m-0 flex items-center justify-center p-8 text-center text-sm text-ink">{problem}</p>}
    </div>
  );
};
