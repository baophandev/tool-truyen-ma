import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { lookFor, THUMB_H, THUMB_W, type ThumbnailSpec } from "../../engine/thumbnail/spec";
import type { PaintedThumb, ThumbFilm } from "../../engine/thumbnail/paint";
import type { Box } from "../../engine/thumbnail/ThumbArt";
import { usePainted } from "./usePainted";

export type Part = "text" | "object" | "scene" | number;

/** Đặt ảnh đã vẽ vào trang, thu về đúng cỡ đang cần để không giữ ảnh lớn cho ô nhỏ */
const Painted: React.FC<{ image: PaintedThumb; width: number; label: string }> = ({ image, width, label }) => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image.canvas, 0, 0, width, (width * THUMB_H) / THUMB_W);
  }, [image, width]);
  return <canvas ref={canvas} role="img" aria-label={label} width={width} height={(width * THUMB_H) / THUMB_W} className="block w-full h-full" />;
};

const Waiting: React.FC<{ error: string }> = ({ error }) => (
  <span className="absolute inset-0 flex items-center justify-center p-3 text-center text-[13px] text-ink3">{error ? `Không vẽ được ảnh này: ${error}` : <Loader2 className="w-5 h-5 animate-spin" aria-label="Đang vẽ" />}</span>
);

/** Ảnh cỡ nhỏ như trên điện thoại */
export const CoverSmall: React.FC<{ spec: ThumbnailSpec; film: ThumbFilm; label: string }> = ({ spec, film, label }) => {
  const { painted, error } = usePainted(spec, film);
  return painted ? <Painted image={painted} width={400} label={label} /> : <Waiting error={error} />;
};

const clamp = (n: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, n)) * 10) / 10;
/** Dời một món đi dx, dy phần trăm khung hình */
export function movePart(spec: ThumbnailSpec, part: Part, dx: number, dy: number): ThumbnailSpec {
  if (part === "object" && spec.object) return { ...spec, object: { ...spec.object, x: clamp(spec.object.x + dx, 0, 100), y: clamp(spec.object.y + dy, 10, 130) } };
  // Kéo hình sang phải là nhìn sang trái
  if (part === "scene" && spec.scene) return { ...spec, scene: { ...spec.scene, x: clamp(spec.scene.x - dx / spec.scene.size, 0, 100), y: clamp(spec.scene.y - dy / spec.scene.size, 0, 100) } };
  if (typeof part === "number") return { ...spec, figures: spec.figures.map((f, i) => (i === part ? { ...f, x: clamp(f.x + dx, 0, 100), y: clamp(f.y + dy, -60, 60) } : f)) };
  return spec;
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

interface Props {
  spec: ThumbnailSpec;
  film: ThumbFilm;
  selected: Part | null;
  onSelect: (part: Part | null) => void;
  onMove: (part: Part, dx: number, dy: number) => void;
}
/** Ảnh lớn: bấm vào người, món đồ hay chữ để chỉnh, kéo để dời chỗ */
export const CoverStage: React.FC<Props> = ({ spec, film, selected, onSelect, onMove }) => {
  const { painted, error } = usePainted(spec, film);
  const frame = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<{ part: Part; x: number; y: number; dx: number; dy: number } | null>(null);
  // Vẽ xong ở chỗ mới rồi mới bỏ khung kéo, để khung không giật về chỗ cũ
  const [moved, setMoved] = useState<{ part: Part; dx: number; dy: number } | null>(null);
  useEffect(() => setMoved(null), [painted]);

  const boxes = painted?.boxes;
  const parts: { part: Part; box: Box; name: string }[] = !boxes ? [] : [
    ...(spec.layout === "scene" ? [{ part: "scene" as const, box: { x: 0, y: 0, w: THUMB_W, h: THUMB_H }, name: "Hình của cảnh" }] : []),
    ...(spec.layout === "scene" ? [] : spec.figures.flatMap((f, i) => (boxes.figures[i] ? [{ part: i, box: boxes.figures[i], name: film.cast.find((c) => c.id === f.who)?.name ?? lookFor(f, film.cast).base, behind: f.behind }] : [])).sort((a, b) => Number(Boolean(b.behind)) - Number(Boolean(a.behind)))),
    ...(boxes.object ? [{ part: "object" as const, box: boxes.object, name: "Món đồ" }] : []),
    ...(boxes.text ? [{ part: "text" as const, box: boxes.text, name: "Chữ" }] : []),
  ];
  const release = () => {
    if (!drag) return;
    setDrag(null);
    if (Math.abs(drag.dx) < 0.4 && Math.abs(drag.dy) < 0.4) return;
    setMoved(drag);
    onMove(drag.part, drag.dx, drag.dy);
  };
  return (
    <div ref={frame} onDragStart={(e) => e.preventDefault()} onPointerDown={(e) => e.target === e.currentTarget && onSelect(null)} className="relative w-full aspect-video overflow-hidden rounded-lg bg-well border border-line">
      {painted ? <Painted image={painted} width={THUMB_W} label="Ảnh bìa đang chỉnh" /> : <Waiting error={error} />}
      {parts.map(({ part, box, name }) => {
        const shift = drag?.part === part ? drag : moved?.part === part ? moved : { dx: 0, dy: 0 };
        const fixed = part === "text";
        return (
          <div
            key={String(part)} role="button" tabIndex={0} aria-label={fixed ? `${name}, bấm để sửa` : `${name}, kéo hoặc dùng phím mũi tên để dời`} aria-pressed={selected === part} data-part={part}
            onPointerDown={(e) => {
              onSelect(part);
              if (fixed || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag({ part, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
            }}
            onPointerMove={(e) => {
              if (drag?.part !== part || !frame.current) return;
              const r = frame.current.getBoundingClientRect();
              setDrag({ ...drag, dx: ((e.clientX - drag.x) / r.width) * 100, dy: ((e.clientY - drag.y) / r.height) * 100 });
            }}
            onPointerUp={release} onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => {
              const step = ARROWS[e.key];
              if (step && !fixed) { e.preventDefault(); onMove(part, ...step); }
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(part); }
            }}
            className={`absolute touch-none rounded-md border-2 outline-none focus-visible:border-white ${fixed ? "cursor-pointer" : "cursor-move"} ${selected === part ? "border-pick" : "border-transparent hover:border-white/60"}`}
            style={{ left: `${(box.x / THUMB_W) * 100 + shift.dx}%`, top: `${(box.y / THUMB_H) * 100 + shift.dy}%`, width: `${(box.w / THUMB_W) * 100}%`, height: `${(box.h / THUMB_H) * 100}%` }}
          />
        );
      })}
    </div>
  );
};
