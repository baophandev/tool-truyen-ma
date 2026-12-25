import React, { useEffect, useRef } from "react";
import type { DirectorSceneScript } from "../../engine/types";
import { lengthOf } from "./edits";

interface Props {
  scenes: DirectorSceneScript[];
  current: number;
  onPick: (index: number) => void;
  picture: (scene: DirectorSceneScript) => string | undefined;
  footer?: React.ReactNode;
}

/** Cột trái: hình nhỏ của từng cảnh */
export const SceneStrip: React.FC<Props> = ({ scenes, current, onPick, picture, footer }) => {
  const active = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    void active.current?.scrollIntoView({ block: "nearest" });
  }, [current]);
  return (
    <aside aria-label="Các cảnh" className="min-h-0 overflow-y-auto p-2.5 flex flex-col gap-2 bg-rail">
      {scenes.map((scene, i) => {
        const src = picture(scene);
        return (
          <button
            key={scene.scene_id} ref={i === current ? active : undefined} type="button" onClick={() => onPick(i)} title={`${scene.title || `Cảnh ${i + 1}`} (${scene.scene_id})`} aria-current={i === current}
            className={`shrink-0 rounded-lg overflow-hidden border-2 bg-well text-left text-ink ${i === current ? "border-pick" : "border-line hover:border-ink3"}`}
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
