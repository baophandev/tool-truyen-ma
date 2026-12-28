import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Ban } from "lucide-react";
import type { ActorAction, ActorActionId, ActorConfig, CharacterPoseId, DetailId, DirectorSceneScript, StructureId, TabletopPropId } from "../../engine/types";
import { GESTURES, MOVES, POSTURES } from "../../engine/acting";
import { createExportStage } from "../../engine/exportStage";
import { TabletopPropRenderer } from "../../engine/graphics/TabletopLayer";
import { evaluateActorAtTime } from "../../engine/motionUtils";
import { DETAIL_RULES, STRUCTURE_RULES } from "../../engine/placementRules";
import { poseActor } from "../../engine/silhouette/actorPose";
import { SilhouetteDetail, SilhouetteStructure } from "../../engine/silhouette/SilhouetteAssets";
import { SilhouetteCharacter } from "../../engine/silhouette/SilhouetteCharacter";
import { BODY_PROFILES, RIG_SCALE } from "../../engine/silhouette/skeleton";
import { isArt } from "./SelectionBox";
import { draw } from "./useThumbnails";

/** Hình xem trước cho các hộp chọn. Vẽ bằng đúng bộ vẽ của phim, không có file ảnh nào phải tải */
const frame = "block w-full h-full bg-ink3";

/** Khung hình vuông ôm vừa phần nhìn thấy, không tính quầng sáng. `least`: không phóng món bé quá mức này */
function useFit(least: number, first: string): [React.RefObject<SVGSVGElement | null>, string] {
  const svg = useRef<SVGSVGElement | null>(null);
  const [view, setView] = useState(first);
  useLayoutEffect(() => {
    const m = svg.current?.getScreenCTM()?.inverse();
    if (!m) return;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    svg.current!.querySelectorAll("path,rect,circle,ellipse,polygon,line,polyline,text").forEach((el) => {
      if (!isArt(el)) return;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      [x0, y0, x1, y1] = [Math.min(x0, r.left), Math.min(y0, r.top), Math.max(x1, r.right), Math.max(y1, r.bottom)];
    });
    if (x1 <= x0) return;
    const [w, h] = [(x1 - x0) * m.a, (y1 - y0) * m.d];
    const side = Math.max(w, h, least) * 1.12;
    setView([x0 * m.a + m.e + w / 2 - side / 2, y0 * m.d + m.f + h / 2 - side / 2, side, side].map((n) => n.toFixed(1)).join(" "));
  }, [least]);
  return [svg, view];
}

const Fit: React.FC<{ least?: number; children: React.ReactNode }> = ({ least = 0, children }) => {
  const [svg, view] = useFit(least, "-150 -280 300 300");
  return <svg ref={svg} viewBox={view} className={frame} aria-hidden="true">{children}</svg>;
};

export const StructurePicture: React.FC<{ id: StructureId }> = React.memo(({ id }) => <Fit><SilhouetteStructure id={id} scale={1} time={1.3} /></Fit>);
export const DetailPicture: React.FC<{ id: DetailId }> = React.memo(({ id }) => <Fit><SilhouetteDetail id={id} scale={1} time={1.3} /></Fit>);
export const TabletopPicture: React.FC<{ id: TabletopPropId; label?: string }> = React.memo(({ id, label }) => <Fit><TabletopPropRenderer assetId={id} scale={1} label={label} currentTime={1.3} /></Fit>);
export const NonePicture: React.FC = () => <span className={`${frame} flex! items-center justify-center text-onpick`}><Ban className="w-1/3 h-1/3" /></span>;

/** Nhìn vào phần nào của người */
export type Crop = "body" | "fit" | "face" | "head" | "shoulders" | "legs";

/** Giây giữa động tác, lúc nhìn rõ nhất */
const showsAt = (id: ActorActionId) => (MOVES[id] ? 1.3 : POSTURES[id] ? 2.5 : Math.min(1.1, (GESTURES[id]?.lasts ?? 3) * 0.5));

/** Chính người đang sửa, mặc thử hoặc làm thử thứ sắp chọn. `moving`: cho động tác chạy */
export const ActorPicture: React.FC<{ actor: ActorConfig; crop?: Crop; action?: ActorActionId; travel?: CharacterPoseId; moving?: boolean }> = React.memo(({ actor, crop = "body", action, travel, moving }) => {
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    if (!moving || !action) return;
    let raf = 0;
    const start = performance.now();
    const length = MOVES[action] || POSTURES[action] ? 2.8 : Math.min(3.2, (GESTURES[action]?.lasts ?? 2.8) + 0.4);
    const tick = (now: number) => {
      setClock((Math.max(0, now - start) / 1000) % length);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setClock(null);
    };
  }, [moving, action]);

  const who = useMemo<ActorConfig>(() => {
    const doing: ActorAction[] = action ? [{ do: action, atSec: 0, ...(MOVES[action] ? { toSlot: "far_right" as const, toOffsetX: 0, movingPose: travel } : {}) }] : [];
    // Tư thế chỉ có ý nghĩa khi xem tư thế, còn lại đứng thẳng cho dễ thấy đồ trên người
    const still = crop === "fit" ? {} : { pose: "pose_standing" as const };
    return { ...actor, ...still, scale: 1, opacity: 1, slot: "center", offsetX: 0, offsetY: 0, motion: undefined, hands: undefined, carried_by: undefined, interact_with: undefined, actions: doing };
  }, [actor, action, travel, crop]);
  const time = clock ?? (action ? showsAt(action) : 1.3);
  const state = evaluateActorAtTime(who, time, 8);
  const figure = <SilhouetteCharacter actor={who} state={state} time={time} duration={8} faceDetail={crop === "head" || crop === "face" ? 1 : 0.6} />;
  if (crop === "fit") return <Fit least={190}>{figure}</Fit>;

  const { sk, skull } = poseActor(who, state, time, 8);
  const size = RIG_SCALE * (BODY_PROFILES[who.base] ?? BODY_PROFILES.male_adult).stature;
  const side = state.facing === "left" ? -1 : 1;
  const [x, y, w] =
    crop === "face" ? [skull.at.x + 14, skull.at.y - 2, 175]
    : crop === "head" ? [skull.at.x, skull.at.y - 6, 270]
    : crop === "shoulders" ? [sk.shoulder.x, sk.shoulder.y + 30, 480]
    : crop === "legs" ? [0, -110, 300]
    : [0, -300, 690];
  // Cả người thì khung cao và hẹp cho người được to
  const across = crop === "body" ? w * 0.66 : w;
  return <svg viewBox={[x * size * side - (across * size) / 2, y * size - (w * size) / 2, across * size, w * size].map((n) => n.toFixed(1)).join(" ")} className={frame} aria-hidden="true">{figure}</svg>;
});

/** Hai người đứng cạnh nhau đúng cỡ thật, để biết ai cao ai thấp */
export const SideBySide: React.FC<{ actor: ActorConfig; beside?: ActorConfig }> = React.memo(({ actor, beside }) => {
  const place = (a: ActorConfig, x: number) => {
    const who: ActorConfig = { ...a, slot: "center", offsetX: 0, offsetY: 0 };
    return <g transform={`translate(${x},0)`}><SilhouetteCharacter actor={who} state={evaluateActorAtTime(who, 1.3, 8)} time={1.3} duration={8} faceDetail={0.6} /></g>;
  };
  // Khung ôm vừa người cao nhất ở cỡ 100%, to hơn nữa thì khung lùi ra theo
  const tall = Math.max(1, actor.scale ?? 1, beside?.scale ?? 1) * RIG_SCALE * 640;
  const wide = tall * 0.8;
  return (
    <svg viewBox={[-wide / 2, -tall * 0.95, wide, tall].map((n) => n.toFixed(1)).join(" ")} className={frame} aria-hidden="true">
      {beside && <g opacity={0.45}>{place(beside, wide * 0.25)}</g>}
      {place(actor, beside ? -wide * 0.2 : 0)}
    </svg>
  );
});

/** Món cầm tay: hình món đó thật to, kèm hình người đang cầm ở góc */
export const HeldPicture: React.FC<{ actor: ActorConfig }> = ({ actor }) => {
  const item = actor.heldItem;
  if (!item || item === "none" || !(item in DETAIL_RULES)) return <ActorPicture actor={actor} crop="shoulders" />;
  return (
    <span className="relative block w-full h-full">
      <DetailPicture id={item as DetailId} />
      <span className="absolute right-0 bottom-0 w-[42%] h-[42%] border-l border-t border-line rounded-tl-md overflow-hidden"><ActorPicture actor={actor} /></span>
    </span>
  );
};

/** Hình của thứ mang mã `id` trong cảnh: người, đồ nhỏ, đồ lớn hay món trên bàn */
export const TargetPicture: React.FC<{ scene: DirectorSceneScript; id: string }> = ({ scene, id }) => {
  const plain = id.replace(/#.*/, "");
  const actor = scene.actors.find((a) => a.id === id);
  if (actor) return <ActorPicture actor={actor} />;
  const detail = scene.details?.find((d) => d.id === id);
  if (detail) return <DetailPicture id={detail.asset_id} />;
  if (plain in STRUCTURE_RULES) return <StructurePicture id={plain as StructureId} />;
  const prop = scene.tabletop_config?.props.find((p) => p.id === id);
  return prop ? <TabletopPicture id={prop.asset_id} label={prop.label} /> : <NonePicture />;
};

/* ---------- Hình cả cảnh: vẽ lần lượt từng tấm để màn hình không khựng ---------- */
interface Job { scene: DirectorSceneScript; at?: number; done: (url: string) => void }
const jobs: Job[] = [];
let busy = false;
async function work() {
  if (busy) return;
  busy = true;
  const stage = createExportStage(true);
  while (jobs.length) {
    const job = jobs.shift()!;
    try {
      job.done(await draw(stage, job.scene, job.at));
    } catch {
      job.done("");
    }
    await new Promise((r) => window.setTimeout(r, 0));
  }
  stage.destroy();
  busy = false;
}
/** Cảnh đang sửa sau khi đổi thử, vẽ thành ảnh nhỏ */
export const ScenePicture: React.FC<{ scene: DirectorSceneScript; at?: number }> = ({ scene, at }) => {
  const [url, setUrl] = useState<string>();
  // Hộp chọn chỉ mở một lúc rồi đóng, nên chỉ vẽ một lần cho mỗi ô
  const first = useRef({ scene, at });
  useEffect(() => {
    const job: Job = { ...first.current, done: setUrl };
    jobs.push(job);
    // Chờ React vẽ xong hộp đã, sân khấu ẩn không dựng được giữa lúc đó
    window.setTimeout(() => void work(), 0);
    return () => {
      const i = jobs.indexOf(job);
      if (i >= 0) jobs.splice(i, 1);
    };
  }, []);
  return url ? <img src={url} alt="" className="block w-full h-full object-cover" /> : <span className="block w-full h-full bg-raised animate-pulse" />;
};
