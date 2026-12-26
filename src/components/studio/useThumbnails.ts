import { useEffect, useRef, useState } from "react";
import { createExportStage } from "../../engine/exportStage";
import { footageStill } from "../../engine/footage";
import { outsideAt } from "../../engine/outside";
import type { DirectorSceneScript } from "../../engine/types";

const WIDTH = 240;
const HEIGHT = 135;
/** Cảnh không đổi thì đối tượng cảnh cũng không đổi, nên hình chỉ phải vẽ một lần */
const done = new WeakMap<DirectorSceneScript, string>();

export async function draw(stage: ReturnType<typeof createExportStage>, scene: DirectorSceneScript, at = (scene.duration_sec || 6) * 0.4): Promise<string> {
  if (scene.footage) return (await footageStill(scene.footage, at, WIDTH, HEIGHT)).toDataURL("image/jpeg", 0.8);
  // Giờ ra vào bên ngoài tính theo lời kể, nên phải hỏi trước khi bỏ lời kể đi
  stage.show({ ...(outsideAt(scene, at) ?? scene), outside: undefined, transitionIn: undefined, dialogue: "" }, at);
  const copy = stage.getSvg()!.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(WIDTH));
  copy.setAttribute("height", String(HEIGHT));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
    canvas.getContext("2d")!.drawImage(img, 0, 0, WIDTH, HEIGHT);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hình nhỏ của từng cảnh. Vẽ lần lượt lúc rảnh, tạm dừng khi đang chạy phim cho khỏi giật */
export function useThumbnails(scenes: DirectorSceneScript[], paused: boolean): (scene: DirectorSceneScript) => string | undefined {
  const [, refresh] = useState(0);
  /** Hình gần nhất của từng cảnh, để cảnh vừa sửa không bị trống trong lúc vẽ lại */
  const latest = useRef(new Map<string, string>());
  useEffect(() => {
    const queue = scenes.filter((s) => !done.has(s));
    if (paused || !queue.length) return;
    let stopped = false;
    // Chờ người dùng ngừng tay một nhịp rồi mới vẽ lại hình của cảnh vừa sửa
    const timer = window.setTimeout(async () => {
      const stage = createExportStage(true);
      for (const scene of queue) {
        if (stopped) break;
        try {
          const image = await draw(stage, scene);
          done.set(scene, image);
          latest.current.set(scene.scene_id, image);
        } catch {
          done.set(scene, "");
        }
        refresh((n) => n + 1);
        await new Promise((r) => window.setTimeout(r, 30));
      }
      stage.destroy();
    }, 700);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [scenes, paused]);
  return (scene) => done.get(scene) ?? latest.current.get(scene.scene_id);
}
