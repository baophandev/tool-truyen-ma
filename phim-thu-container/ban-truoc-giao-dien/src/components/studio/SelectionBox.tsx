import React, { useEffect, useRef } from "react";
import type { SceneEntity } from "../../engine/sceneEdits";

/** Vầng sáng, chùm đèn, bóng đổ và ô bấm trong suốt không tính vào khung viền */
const isArt = (el: Element) => !/glow|beam|transparent|grad/.test(el.getAttribute("fill") ?? "") && !el.closest('[pointer-events="none"], mask, defs, clipPath');

/** Viền xanh và tên quanh món đang chọn. Đọc thẳng chỗ của món trên màn hình nên khớp cả khi máy quay phóng to hay đang kéo */
export const SelectionBox: React.FC<{ stage: React.RefObject<HTMLDivElement | null>; entity: SceneEntity; name: string }> = ({ stage, entity, name }) => {
  const box = useRef<HTMLDivElement | null>(null);
  const key = `${entity.type}:${entity.type === "structure" ? entity.index : entity.id}`;
  useEffect(() => {
    let raf = 0;
    let last = "";
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const frame = stage.current?.getBoundingClientRect();
      const el = box.current;
      if (!frame || !el) return;
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      stage.current!.querySelectorAll(`[data-entity="${CSS.escape(key)}"] :is(path,rect,circle,ellipse,polygon,line,polyline)`).forEach((shape) => {
        if (!isArt(shape)) return;
        const r = shape.getBoundingClientRect();
        if (!r.width && !r.height) return;
        [x0, y0, x1, y1] = [Math.min(x0, r.left), Math.min(y0, r.top), Math.max(x1, r.right), Math.max(y1, r.bottom)];
      });
      const [l, t, r, b] = [Math.max(2, x0 - frame.left - 4), Math.max(2, y0 - frame.top - 4), Math.min(frame.width - 2, x1 - frame.left + 4), Math.min(frame.height - 2, y1 - frame.top + 4)].map(Math.round);
      const css = r - l > 4 && b - t > 4 ? `left:${l}px;top:${t}px;width:${r - l}px;height:${b - t}px` : "display:none";
      if (css === last) return;
      last = css;
      el.style.cssText = css;
      el.dataset.top = t < 30 ? "in" : "out";
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [key, stage]);
  return (
    <div ref={box} className="group absolute z-30 border-2 border-[#3a9be8] rounded-md pointer-events-none">
      <span className="absolute -left-0.5 -top-7 group-data-[top=in]:top-1 group-data-[top=in]:left-1 whitespace-nowrap bg-[#3a9be8] text-[#06121c] font-semibold text-[13px] px-2 py-0.5 rounded-[5px]">{name}</span>
    </div>
  );
};
