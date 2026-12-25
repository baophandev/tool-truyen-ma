import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { SceneRenderer } from "./SceneRenderer";
import type { DirectorSceneScript } from "./types";

/**
 * Sân khấu ẩn dành riêng cho việc xuất phim.
 * Tách khỏi trang để mỗi khung hình chỉ dựng lại đúng cảnh phim, không dựng lại cả trang,
 * và trình duyệt không phải vẽ khung hình đó thêm một lần nữa lên màn hình.
 */
export function createExportStage(showVignette: boolean) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:1920px;height:1080px;overflow:hidden;contain:strict;opacity:0;pointer-events:none";
  document.body.appendChild(host);
  const root = createRoot(host);
  const svgRef: { current: SVGSVGElement | null } = { current: null };

  return {
    getSvg: () => svgRef.current,
    show(script: DirectorSceneScript, timeSec: number) {
      flushSync(() => {
        root.render(
          <SceneRenderer
            script={script}
            showGizmo={false}
            showSubtitles={true}
            showVignette={showVignette}
            showCameraHud={false}
            currentTime={timeSec}
            interactiveDrag={false}
            svgRef={svgRef}
          />
        );
      });
    },
    destroy() {
      root.unmount();
      host.remove();
    },
  };
}
