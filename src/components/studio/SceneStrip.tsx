import React, { useEffect, useRef, useState } from "react";
import type { DirectorSceneScript } from "../../engine/types";
import { lengthOf } from "./edits";

interface Props {
  scenes: DirectorSceneScript[];
  current: number;
  onPick: (index: number) => void;
  picture: (scene: DirectorSceneScript) => string | undefined;
  footer?: React.ReactNode;
  /** Kéo cảnh `from` tới vị trí `to`. Thiếu thì không kéo được */
  onMove?: (from: number, to: number) => void;
}

/** Cột trái: hình nhỏ của từng cảnh */
export const SceneStrip: React.FC<Props> = ({ scenes, current, onPick, picture, footer, onMove }) => {
  const active = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    void active.current?.scrollIntoView({ block: "nearest" });
  }, [current]);
  const list = useRef<HTMLElement | null>(null);
  /** Đang kéo cảnh `from`, thả tay thì nó nằm trước cảnh `before` */
  const [drag, setDrag] = useState<{ from: number; before: number } | null>(null);
  /** Vừa kéo xong thì cú bấm đi kèm không tính là chọn cảnh */
  const dragged = useRef(false);

  const grab = (e: React.PointerEvent, from: number) => {
    dragged.current = false;
    // Trên màn hình cảm ứng thì vuốt là để cuộn danh sách
    if (!onMove || e.button !== 0 || e.pointerType === "touch") return;
    const y0 = e.clientY;
    let y = y0;
    let before = -1;
    let timer = 0;
    const aim = () => {
      const tiles = [...list.current!.querySelectorAll("[data-scene]")];
      const under = tiles.findIndex((el) => { const box = el.getBoundingClientRect(); return y < box.top + box.height / 2; });
      before = under < 0 ? tiles.length : under;
      setDrag({ from, before });
    };
    /** Kéo tới sát mép trên, mép dưới thì danh sách tự cuộn */
    const scroll = () => {
      const box = list.current!.getBoundingClientRect();
      const by = y < box.top + 56 ? -12 : y > box.bottom - 56 ? 12 : 0;
      if (!by) return;
      list.current!.scrollTop += by;
      aim();
    };
    const move = (ev: PointerEvent) => {
      y = ev.clientY;
      if (before < 0 && Math.abs(y - y0) < 6) return;
      if (before < 0) timer = window.setInterval(scroll, 16);
      dragged.current = true;
      aim();
    };
    const end = (drop: boolean) => {
      window.clearInterval(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      setDrag(null);
      const to = before > from ? before - 1 : before;
      if (drop && before >= 0 && to !== from) onMove(from, to);
    };
    const up = () => end(true);
    const cancel = () => end(false);
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") cancel(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
  };

  return (
    <aside ref={list} aria-label="Các cảnh" onDragStart={(e) => e.preventDefault()} className="select-none min-h-0 overflow-y-auto p-2.5 flex flex-col gap-2 bg-rail">
      {scenes.map((scene, i) => {
        const src = picture(scene);
        return (
          <button
            key={scene.scene_id} ref={i === current ? active : undefined} data-scene={i} type="button" onPointerDown={(e) => grab(e, i)} onClick={() => !dragged.current && onPick(i)} aria-current={i === current}
            title={`${scene.title || `Cảnh ${i + 1}`} (${scene.scene_id})${onMove ? ". Giữ chuột rồi kéo để đổi thứ tự" : ""}`}
            className={`shrink-0 rounded-lg overflow-hidden border-2 bg-well text-left text-ink ${i === current ? "border-pick" : "border-line hover:border-ink3"} ${drag ? "cursor-grabbing" : ""} ${drag?.from === i ? "opacity-40" : ""}`}
            style={drag && (drag.before === i || (drag.before === scenes.length && i === scenes.length - 1)) ? { boxShadow: `0 ${drag.before === i ? -7 : 7}px 0 -1px var(--color-pick)` } : undefined}
          >
            {src ? <img src={src} alt="" className="block w-full aspect-video" /> : <span className="block w-full aspect-video bg-raised" />}
            <span className="flex justify-between px-1.5 py-0.5 text-xs"><b>{i + 1}</b><span className="text-ink2">{lengthOf(scene).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây</span></span>
          </button>
        );
      })}
      {footer}
    </aside>
  );
};
