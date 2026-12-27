import React, { useCallback, useEffect, useDeferredValue, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, FastForward, Pause, Play, Plus, Trash2, Volume2, VolumeX, X } from "lucide-react";
import type { ActorConfig, CharacterPoseId, DirectorSceneScript, MusicId, SelectedEntity, SlotId } from "../../engine/types";
import type { SceneProblem } from "../../engine/autoDirect";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { getSlotCoordinates } from "../../engine/layoutRouter";
import { outsideAt } from "../../engine/outside";
import { isAirPose } from "../../engine/placementRules";
import { layersOf, patchActor, patchDetail, patchStructure, placeEntity, whereEntity, type SceneEntity } from "../../engine/sceneEdits";
import { SceneRenderer } from "../../engine/SceneRenderer";
import { FootageView } from "../FootageView";
import { useSceneSound } from "../useSceneSound";
import { lengthOf, nameOfActor, nameOfEntity, sfxOf, shortNameOf, seconds, shotsOf, stillThere, withSfx, type Change, type Selection } from "./edits";
import { groupOfTravel, Inspector, posesAt, TRAVELS, travelling, wearing } from "./Inspector";
import { CopyDialog } from "./CopyDialog";
import { Gallery } from "./Look";
import { FootagePanel, type TakeFootage } from "./FootagePanel";
import { GeminiPanel } from "./GeminiPanel";
import { ManyPanel } from "./ManyPanel";
import { fixable, mendAll, musicToVary, ReviewPanel, weakScenes } from "./ReviewPanel";
import { RouteLayer } from "./RouteLayer";
import { SceneStrip } from "./SceneStrip";
import { SplitPanel, type SplitScene } from "./SplitPanel";
import { ScarePanel } from "./ScarePanel";
import { SelectionBox } from "./SelectionBox";
import { Timeline } from "./Timeline";
import { button, Segments, sidebar } from "./ui";
import { placeOf } from "../../engine/places";
import { canWalk, flightAt, flightOf, isMove, moveFlight, moveStop, routeOf, sendTo, setStopPose, setTravel, stopAt, whereIs, type Stop, type StopKey, type WalkOrder } from "./walk";
import { useThumbnails } from "./useThumbnails";

export interface SceneStudioProps {
  scenes: DirectorSceneScript[];
  current: number;
  onSelectScene: (index: number) => void;
  onChangeScene: Change;
  onChangeAll: (change: (scenes: DirectorSceneScript[]) => DirectorSceneScript[], label: string) => void;
  onUseMusicForWholeFilm: (music: MusicId, volume: number) => void;
  onRestoreScene?: () => void;
  onAddScene: () => void;
  onTakeFootage: TakeFootage;
  onSplitScene: SplitScene;
  onDuplicateScene: () => void;
  onDeleteScene: () => void;
  /** Dời cảnh ở vị trí `from` tới vị trí `to` */
  onMoveScene: (from: number, to: number) => void;
  onOpenFullPanel: () => void;
  showVignette: boolean;
}

const ARROWS: Record<string, [dx: number, dy: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Giữ một hàm không đổi giữa các lần vẽ, để cột phải và dòng thời gian không phải vẽ lại 60 lần mỗi giây */
function useStable<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = useRef(fn);
  latest.current = fn;
  return useCallback((...args: A) => latest.current(...args), []);
}

const startOf = (scene: DirectorSceneScript) => Math.min(1, lengthOf(scene) / 4);
/** Mở cảnh nào cũng có sẵn một món được chọn, để cột phải không trống */
const firstChoice = (scene: DirectorSceneScript): Selection => (scene.actors[0] ? { kind: "entity", entity: { type: "actor", id: scene.actors[0].id } } : { kind: "scene" });

/** Việc đang làm ở cột phải: sửa món đang chọn, hoặc một trong các công cụ */
type Tool = "footage" | "split" | "scare" | "many" | "review" | "gemini";
const TOOL_NAMES: Record<Tool, string> = { footage: "Video, ảnh của tôi", split: "Cắt cảnh", scare: "Mẫu cảnh ma", many: "Sửa nhiều cảnh", review: "Cần xem lại", gemini: "Nhờ Gemini sửa" };

const keyOf = (e: SceneEntity) => `${e.type}:${e.type === "structure" ? e.index : e.id}`;
const entityOf = (key: string): SceneEntity => {
  const cut = key.indexOf(":");
  const [type, id] = [key.slice(0, cut), key.slice(cut + 1)];
  return type === "structure" ? { type, index: Number(id) } : { type: type as "actor" | "detail" | "tabletop_prop", id };
};

/** Màn hình Sửa cảnh: bấm món nào trên hình hoặc trên dòng thời gian thì sửa món đó ở cột phải */
export const SceneStudio: React.FC<SceneStudioProps> = (props) => {
  const { scenes, current, showVignette } = props;
  const scene = scenes[current];
  const duration = lengthOf(scene);
  const [clock, setTime] = useState(() => startOf(scene));
  const time = Math.min(clock, duration - 0.01);
  const [playing, setPlaying] = useState(false);
  /** Hết cảnh thì chạy tiếp sang cảnh sau, tới hết phim */
  const [onward, setOnward] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.getIsMuted());
  const [wide, setWide] = useState(false);
  const [chosen, setChosen] = useState<Selection>(() => firstChoice(scene));
  const selection: Selection = stillThere(scene, chosen) ? chosen : { kind: "scene" };
  const [tool, setTool] = useState<Tool | null>(null);
  /** Bản xem trước của cảnh đang mở, chưa ghi vào phim */
  const [draft, setDraft] = useState<DirectorSceneScript | null>(null);
  const preview = draft?.scene_id === scene.scene_id ? draft : null;
  /** Cảnh người dùng đã bấm Đã ổn. Sửa cảnh thì máy chấm lại */
  const [okay, setOkay] = useState<ReadonlySet<DirectorSceneScript>>(new Set());
  // So cả phim hơi lâu nên chờ hình vẽ xong đã, kéo thả không bị khựng
  const settledScenes = useDeferredValue(scenes);
  const weak = useMemo(() => weakScenes(settledScenes, okay), [settledScenes, okay]);
  const musicStuck = useMemo(() => musicToVary(settledScenes), [settledScenes]);
  /** Điều muốn nhờ Gemini, chỉ dùng cho đúng cảnh đã viết nó */
  const [wish, setWish] = useState({ sceneId: "", text: "" });
  /** Tới cảnh khác rồi mới chọn món, vì sang cảnh là chọn lại từ đầu */
  const goal = useRef<{ index: number; selection: Selection; at?: number } | null>(null);
  /** Những món chồng lên nhau ở chỗ vừa bấm, món trên cùng đứng đầu */
  const [pile, setPile] = useState<string[]>([]);
  const lastSpot = useRef<{ x: number; y: number } | null>(null);
  /** Đang chờ chỉ chỗ tới cho ai */
  const [order, setOrder] = useState<WalkOrder | null>(null);
  /** Điểm trên đường đi đang mở hộp chọn tư thế */
  const [posing, setPosing] = useState<{ actorId: string; key: StopKey; travel?: boolean } | null>(null);
  /** Món đang chọn cảnh để chép sang */
  const [copying, setCopying] = useState<SceneEntity | null>(null);
  /** Chạy thử một đoạn thì tới giây này là dừng */
  const until = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);

  // Sang cảnh khác thì chọn lại từ đầu. Hoàn tác trong cùng một cảnh thì giữ nguyên món đang chọn
  const [seen, setSeen] = useState(scene.scene_id);
  if (seen !== scene.scene_id) {
    setSeen(scene.scene_id);
    setTime(onward ? 0 : startOf(scene));
    setPlaying(onward);
    setChosen(firstChoice(scene));
    setOrder(null);
    setPile([]);
  }
  useEffect(() => {
    const to = goal.current;
    if (to?.index !== current) return;
    goal.current = null;
    setChosen(to.selection);
    if (to.at !== undefined) setTime(to.at);
  });

  useSceneSound(preview ?? scene, time, playing, muted);
  const picture = useThumbnails(scenes, playing);

  useEffect(() => {
    if (!playing) {
      until.current = null;
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      // Đọc ở đây, không đọc trong setTime: hàm đó có thể chạy sau khi đã dừng
      const end = until.current;
      setTime((t) => {
        if (end !== null && t + step >= end) return end;
        return t + step < duration ? t + step : onward ? duration : 0;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration, onward]);

  useEffect(() => {
    if (playing && until.current !== null && clock >= until.current) setPlaying(false);
  }, [playing, clock]);

  // Chạy liền: hết cảnh này thì mở cảnh sau, hết phim thì dừng
  useEffect(() => {
    if (!onward) return;
    if (!playing) return setOnward(false);
    void soundEngine.preloadScene(scenes[current + 1]);
  }, [onward, playing, scenes, current]);
  const atEnd = playing && onward && clock >= duration;
  useEffect(() => {
    if (!atEnd) return;
    if (current < scenes.length - 1) props.onSelectScene(current + 1);
    else setPlaying(false);
  }, [atEnd]); // eslint-disable-line react-hooks/exhaustive-deps
  const playOn = () => { setOrder(null); setOnward(true); setPlaying(true); };
  /** Người dùng tự mở cảnh khác thì thôi chạy liền */
  const pickScene = useStable((index: number) => { setOnward(false); setPlaying(false); props.onSelectScene(index); });

  const change = useStable(props.onChangeScene);
  const seek = useStable((t: number) => { setPlaying(false); setTime(t); });
  const select = useStable((sel: Selection, at?: number) => {
    setPlaying(false);
    setChosen(sel);
    setTool(null);
    setOrder(null);
    // Đường đi thường ra ngoài khung máy quay, nên sửa đường đi thì xem cả sân khấu
    if (sel.kind === "motion" || (sel.kind === "action" && isMove(scene, sel.actorId, sel.index))) setWide(true);
    if (at !== undefined) setTime(at);
  });
  const openTool = (next: Tool) => {
    setPlaying(false);
    setOrder(null);
    setTool(tool === next ? null : next);
  };
  const goTo = (index: number, problem?: SceneProblem) => {
    const target = scenes[index];
    const selection: Selection =
      problem?.where === "camera" ? { kind: "shot", index: 0 }
      : problem?.where === "actor" && problem.actorId ? { kind: "entity", entity: { type: "actor", id: problem.actorId } }
      : problem ? { kind: "scene" } : firstChoice(target);
    goal.current = { index, selection, at: problem?.at !== undefined ? Math.min(lengthOf(target) - 0.05, problem.at + 0.6) : undefined };
    props.onSelectScene(index);
    // Đang đứng đúng cảnh đó thì không có gì đổi để vẽ lại, nên tự nhắc
    setChosen(selection);
  };
  const pickEntity = useStable((entity: SelectedEntity) => select(entity ? { kind: "entity", entity } : { kind: "scene" }));

  const remove = useStable(() => {
    if (scene.footage) return;
    if (selection.kind === "sfx") {
      change(withSfx(scene, sfxOf(scene).filter((_, i) => i !== selection.index)), "Đã bỏ tiếng động");
      return select({ kind: "scene" });
    }
    if (selection.kind !== "entity") return;
    const { entity } = selection;
    const name = nameOfEntity(scene, entity);
    const next: DirectorSceneScript =
      entity.type === "actor" ? { ...scene, actors: scene.actors.filter((a) => a.id !== entity.id) }
      : entity.type === "structure" ? { ...scene, environment_items: scene.environment_items.filter((_, i) => i !== entity.index) }
      : entity.type === "detail" ? { ...scene, details: scene.details?.filter((d) => d.id !== entity.id) }
      : { ...scene, tabletop_config: scene.tabletop_config && { ...scene.tabletop_config, props: scene.tabletop_config.props.filter((p) => p.id !== entity.id) } };
    change(next, `Đã bỏ ${name}`);
    select({ kind: "scene" });
  });
  // Phím cách: chạy, dừng. Shift và phím cách: chạy liền các cảnh. Delete: bỏ món đang chọn. Mũi tên: nhích món đang chọn
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest("input:not([type=range]), textarea, select, summary, [role=dialog]")) return;
      if (e.key === "Escape") setOrder(null);
      else if (e.key === " ") {
        e.preventDefault();
        setOrder(null);
        if (e.shiftKey && !playing) playOn();
        else setPlaying((p) => !p);
      } else if (e.key === "Delete") remove();
      else if (e.key in ARROWS && !el.closest("input") && nudge(...ARROWS[e.key], e.shiftKey ? 24 : 4)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // Đọc món đang chọn và giây đang xem, nên gắn lại sau mỗi lần vẽ

  const dressEverywhere = useStable((actor: ActorConfig, patch: Partial<ActorConfig>) => {
    const keys = Object.keys(patch) as (keyof ActorConfig)[];
    const name = nameOfActor(actor);
    props.onChangeAll(
      (list) => list.map((s) => (s.actors.some((a) => a.id === actor.id && keys.every((k) => a[k] === actor[k])) ? { ...s, actors: s.actors.map((a) => (a.id === actor.id && keys.every((k) => a[k] === actor[k]) ? { ...a, ...patch } : a)) } : s)),
      `Đã đổi đồ của ${name} cả phim`
    );
  });
  const copyTo = useStable((entity: SceneEntity) => { setPlaying(false); setCopying(entity); });
  const openFull = useStable(props.onOpenFullPanel);
  const music = useStable(props.onUseMusicForWholeFilm);

  // Trong ô tô thì đổi ghế ở bảng bên phải, không kéo người và không có đường đi
  const inCar = placeOf(scene) === "car";
  const studio = useMemo(
    () => ({
      baseOf: (id: string) => {
        const actor = scene.actors.find((a) => a.id === id);
        if (!actor || actor.carried_by) return null;
        const key = canWalk(actor) ? stopAt(scene, id, time)?.key : flightAt(scene, id, time);
        if (key === "motion") return { slot: actor.motion!.targetSlot, offsetX: actor.motion!.targetOffsetX, offsetY: actor.motion!.targetOffsetY };
        if (typeof key === "number") return { slot: actor.actions![key].toSlot!, offsetX: actor.actions![key].toOffsetX, offsetY: actor.offsetY };
        return actor;
      },
    }),
    [scene, time]
  );
  /** Dời một điểm trên đường đi, rồi tua tới lúc người đứng đúng ở điểm đó để thấy ngay kết quả */
  const dragStop = (actorId: string, key: StopKey, x: number) => {
    const next = moveStop(scene, actorId, key, x);
    change(next.scene, next.label);
    const stop = routeOf(next.scene, actorId).find((s) => s.key === key);
    if (stop) setTime(key === "start" ? 0 : Math.min(duration - 0.05, stop.to + 0.1));
    setChosen(typeof key === "number" ? { kind: "action", actorId, index: key } : key === "motion" ? { kind: "motion", actorId } : { kind: "entity", entity: { type: "actor", id: actorId } });
    return stop;
  };
  const pickPose = (actorId: string, key: StopKey, pose: CharacterPoseId) => {
    const next = setStopPose(scene, actorId, key, pose);
    change(next.scene, next.label);
    const stop = routeOf(next.scene, actorId).find((s) => s.key === key);
    if (!stop || key === "start") return setTime(0);
    // Chiếu mấy bước cuối để thấy ngay lúc chuyển sang tư thế mới
    setTime(Math.max(0, stop.to - 0.9));
    until.current = Math.min(duration - 0.02, stop.to + 1.4);
    setPlaying(true);
  };
  const pickTravel = (actorId: string, key: StopKey, id: string) => {
    const next = setTravel(scene, actorId, key, id);
    change(next.scene, next.label);
    watch(routeOf(next.scene, actorId).find((s) => s.key === key));
  };
  const drop = (id: string, slot: SlotId, x: number, y: number) => {
    const actor = scene.actors.find((a) => a.id === id)!;
    const name = nameOfActor(actor);
    if (!canWalk(actor)) {
      const from = studio.baseOf(id)!;
      const [now, then] = [getSlotCoordinates(slot, x, y), getSlotCoordinates(from.slot, from.offsetX, from.offsetY)];
      // Nằm trên giường, ngồi trên lưng: không phải bay thì đặt thẳng vào chỗ mới
      if (!isAirPose(actor.pose)) return change(patchActor(scene, id, { slot, offsetX: x, offsetY: y }), `Đã dời ${name}`);
      setWide(true);
      const next = moveFlight(scene, id, flightAt(scene, id, time), now.x - then.x, now.y - then.y);
      return change(next.scene, next.label);
    }
    const stop = stopAt(scene, id, time)!;
    const from = studio.baseOf(id)!;
    const by = getSlotCoordinates(slot, x).x - getSlotCoordinates(from.slot, from.offsetX).x;
    // Máy quay bám theo người, nên trong khung máy quay dời xong trông như chưa dời
    setWide(true);
    dragStop(id, stop.key, stop.x + by);
  };
  const dragFlight = (id: string, key: StopKey, x: number, y: number) => {
    const stop = flight.find((s) => s.key === key)!;
    const next = moveFlight(scene, id, key === "start" ? "start" : "motion", x - stop.x, y - stop.y);
    change(next.scene, next.label);
    setTime(key === "start" ? 0 : Math.min(duration - 0.05, stop.to + 0.1));
  };
  /** Nhích món đang chọn. Trả về false khi lúc này không có gì để nhích */
  const nudge = (dx: number, dy: number, step: number): boolean => {
    if (!editing || order || !box) return false;
    [dx, dy] = [dx * step, dy * step];
    if (box.type !== "actor") {
      const at = whereEntity(scene, box);
      // Đồ lớn luôn đứng trên mặt đất
      if (!at || (box.type === "structure" && !dx)) return Boolean(at);
      change(placeEntity(scene, box, at.x + dx, at.y + dy), `Đã nhích ${nameOfEntity(scene, box)}`);
      return true;
    }
    const actor = scene.actors.find((a) => a.id === box.id);
    if (!actor || inCar || actor.carried_by) return false;
    if (canWalk(actor)) {
      const stop = stopAt(scene, actor.id, time);
      if (dx && stop) dragStop(actor.id, stop.key, stop.x + dx);
    } else if (isAirPose(actor.pose)) {
      const next = moveFlight(scene, actor.id, flightAt(scene, actor.id, time), dx, dy);
      change(next.scene, next.label);
    } else {
      const at = getSlotCoordinates(actor.slot, actor.offsetX, actor.offsetY);
      change(placeEntity(scene, box, at.x + dx, at.y + dy), `Đã nhích ${nameOfActor(actor)}`);
    }
    return true;
  };
  const go = useStable((next: WalkOrder) => {
    setPlaying(false);
    setTool(null);
    setWide(true);
    setOrder(next);
  });
  const watch = (stop: Stop | undefined) => {
    if (!stop) return;
    setTime(Math.max(0, stop.from - 0.4));
    until.current = Math.min(duration - 0.02, stop.to + 0.5);
    setPlaying(true);
  };
  /** Giây bắt đầu đi: động tác sẵn có thì giữ giờ của nó, còn lại lấy giây đang xem */
  const leaveAt = order ? (order.index === undefined ? time : scene.actors.find((a) => a.id === order.actorId)?.actions?.[order.index]?.atSec ?? time) : 0;
  const orderRoute = order ? routeOf(scene, order.actorId) : [];
  /** Chặng đang đi dở ở giây đó */
  const underway = order?.index === undefined ? orderRoute.find((s) => s.key !== "start" && s.from <= leaveAt && leaveAt < s.to) : undefined;
  const underwayAt = underway ? orderRoute.indexOf(underway) : -1;
  const place = (x: number) => {
    setOrder(null);
    if (!order) return;
    if (underway?.key === "motion") return watch(dragStop(order.actorId, "motion", x));
    // Đang đi dở mà bấm Cho đi tới thì đổi đích của chính chặng đó, giữ kiểu đi đang có
    const index = typeof underway?.key === "number" ? underway.key : order.index;
    const kind = index === undefined || order.move !== "walk" || order.index !== undefined ? order.move : scene.actors.find((a) => a.id === order.actorId)!.actions![index].do;
    const done = sendTo(scene, { ...order, index, move: kind }, x, leaveAt);
    if (!done) return;
    change(done.scene, done.label);
    setChosen({ kind: "action", actorId: order.actorId, index: done.index });
    const stop = routeOf(done.scene, order.actorId).find((s) => s.key === done.index);
    watch(stop);
  };
  /** Dừng lại để sửa thì bỏ lớp chuyển cảnh, nếu không giây đầu chỉ thấy màn đen. Xem cả sân khấu thì bỏ máy quay */
  const shown = useMemo<DirectorSceneScript>(() => ({ ...(preview ?? scene), ...(playing ? {} : { transitionIn: undefined }), ...(wide ? { camera: undefined, outside: undefined } : {}) }), [scene, preview, playing, wide]);
  /** Đang hiện video, ảnh của người dùng thay cho cảnh vẽ */
  const footage = Boolean(scene.footage) && !preview;
  const box: SceneEntity | null = selection.kind === "entity" ? selection.entity : selection.kind === "action" || selection.kind === "motion" ? { type: "actor", id: selection.actorId } : null;

  /**
   * Nhiều món chồng nhau: kéo thì kéo đúng món đang chọn dù nó bị che, bấm thêm lần nữa vào cùng chỗ thì chuyển sang món kế dưới.
   * Chạy trước SceneRenderer, và chuyển cú bấm cho đúng món.
   */
  const pressStage = (e: React.PointerEvent) => {
    const target = e.target as Element;
    if (!e.nativeEvent.isTrusted || e.button !== 0 || playing || preview || footage || order || target.closest("button") || !target.closest("svg")) return;
    const found = new Map<string, Element>();
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const owner = stage.current!.contains(el) ? el.closest("[data-entity]") : null;
      if (owner) found.set(owner.getAttribute("data-entity")!, owner);
    }
    const keys = [...found.keys()];
    setPile(keys);
    const spot = { x: e.clientX, y: e.clientY };
    const again = lastSpot.current && Math.hypot(lastSpot.current.x - spot.x, lastSpot.current.y - spot.y) < 8;
    lastSpot.current = spot;
    if (keys.length < 2) return;
    const now = box ? keys.indexOf(keyOf(box)) : -1;
    if (now > 0) {
      e.stopPropagation();
      const { clientX, clientY, pointerId, pointerType } = e;
      found.get(keys[now])!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX, clientY, pointerId, pointerType, isPrimary: true, button: 0, buttons: 1 }));
    }
    window.addEventListener("pointerup", (up) => {
      if (Math.hypot(up.clientX - spot.x, up.clientY - spot.y) > 4) lastSpot.current = null;
      else select({ kind: "entity", entity: entityOf(keys[again && now >= 0 ? (now + 1) % keys.length : 0]) });
    }, { once: true });
  };
  const walker = scene.actors.find((a) => a.id === (order?.actorId ?? (box?.type === "actor" ? box.id : undefined)));
  const route = useMemo(() => (walker ? routeOf(scene, walker.id) : []), [scene, walker]);
  const flight = useMemo(() => (walker ? flightOf(scene, walker.id) : []), [scene, walker]);
  const posedRoute = posing ? routeOf(scene, posing.actorId) : [];
  const posed = posedRoute.find((s) => s.key === posing?.key);
  /** Hình đang ở bên ngoài thì người và đồ của cảnh không có trong khung */
  const outside = Boolean(outsideAt(shown, time));
  const editing = !playing && !preview && !footage && !outside && (!tool || tool === "review");

  const tools = (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={button} onClick={props.onDuplicateScene}><Copy className="w-4 h-4" />Nhân bản cảnh</button>
      <button type="button" className={button} disabled={scenes.length < 2} onClick={props.onDeleteScene}><Trash2 className="w-4 h-4" />Xoá cảnh</button>
      <button type="button" className={button} disabled={current === 0} onClick={() => props.onMoveScene(current, current - 1)}><ArrowUp className="w-4 h-4" />Dời lên trước</button>
      <button type="button" className={button} disabled={current === scenes.length - 1} onClick={() => props.onMoveScene(current, current + 1)}><ArrowDown className="w-4 h-4" />Dời ra sau</button>
    </div>
  );
  const shot = shotsOf(scene).filter((s) => s.startTimeSec <= time).length;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[132px_minmax(0,1fr)_312px] text-sm leading-normal">
      <SceneStrip scenes={scenes} current={current} onPick={pickScene} onMove={props.onMoveScene} picture={picture} footer={<button type="button" className={`${button} shrink-0`} onClick={props.onAddScene}><Plus className="w-4 h-4" />Thêm cảnh</button>} />

      {/* Chữ đang bôi chọn mà bị kéo thì trình duyệt giành lấy cú kéo và hiện biểu tượng cấm, nên chặn cả hai việc đó ở đây */}
      <main className="min-w-0 min-h-0 flex flex-col gap-2 px-3.5 py-2.5 select-none" onDragStart={(e) => e.preventDefault()}>
        <div className="shrink-0 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => select({ kind: "scene" })} title="Sửa những thứ chung của cảnh" className={`flex-1 min-w-36 text-left truncate rounded-lg px-2 py-1 font-semibold text-base border-2 ${selection.kind === "scene" ? "border-pick" : "border-transparent hover:bg-raised"}`}>
            {current + 1}. {scene.title || "Cảnh chưa đặt tên"}
          </button>
          <span className="flex gap-1.5" role="group" aria-label="Công cụ">
            {(Object.keys(TOOL_NAMES) as Tool[]).map((id) => (
              <button key={id} type="button" disabled={(id === "gemini" || id === "scare") && Boolean(scene.footage)} className={`${button} ${tool === id ? "border-pick!" : ""}`} aria-pressed={tool === id} onClick={() => openTool(id)}>
                {TOOL_NAMES[id]}{id === "review" && weak.length > 0 && <span className="rounded-full bg-warn text-onpick text-xs font-semibold px-1.5">{weak.length}</span>}
              </button>
            ))}
          </span>
          <span className="ml-auto flex gap-1.5">
            <button type="button" className={button} onClick={() => setPlaying(!playing)} title="Phím cách">{playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}{playing ? "Dừng" : "Chạy thử"}</button>
            {scenes.length > 1 && <button type="button" className={`${button} ${onward ? "border-pick!" : ""}`} aria-pressed={onward} onClick={playOn} title="Hết cảnh này thì chạy tiếp sang cảnh sau (Shift và phím cách)"><FastForward className="w-4 h-4" />Chạy liền</button>}
            <button type="button" className={button} aria-pressed={!muted} title={muted ? "Đang tắt tiếng" : "Đang bật tiếng"} aria-label="Tiếng" onClick={() => { soundEngine.setMuted(!muted); setMuted(!muted); }}>{muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}</button>
            {!footage && <Segments label="Khung nhìn" value={wide ? "wide" : "camera"} options={[["camera", "Máy quay"], ["wide", "Cả sân khấu"]]} onPick={(v) => setWide(v === "wide")} />}
          </span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center" style={{ containerType: "size" }}>
          <div
            ref={stage} className="relative" style={{ width: "min(100cqw, calc(100cqh * 16 / 9))" }}
            onPointerDownCapture={pressStage}
            onPointerDown={() => (playing ? setPlaying(false) : !preview && select({ kind: "scene" }))}
          >
            {footage ? <FootageView key={scene.footage!.file} scene={scene} time={time} playing={playing} muted={muted} /> : <SceneRenderer
              script={shown} showGizmo={false} showCameraHud={false} showVignette={showVignette} showSubtitles={!wide} currentTime={time}
              interactiveDrag={!playing && !preview} studio={studio} onSelectEntity={pickEntity}
              onUpdateActorPosition={drop}
              onUpdateStructurePosition={(i, slot, offsetX, offsetY) => change(patchStructure(scene, i, { slot, offsetX, offsetY }), `Đã dời ${nameOfEntity(scene, { type: "structure", index: i })}`)}
              onUpdateDetailPosition={(id, slot, offsetX, offsetY) => change(patchDetail(scene, id, { slot, offsetX, offsetY }), `Đã dời ${nameOfEntity(scene, { type: "detail", id })}`)}
              onUpdateTabletopPropPosition={(id, x, y) => scene.tabletop_config && change({ ...scene, tabletop_config: { ...scene.tabletop_config, props: scene.tabletop_config.props.map((p) => (p.id === id ? { ...p, x, y } : p)) } }, "Đã dời món trên bàn")}
            />}
            {preview && <span className="absolute z-30 top-2 left-2 rounded-md bg-warn text-onpick font-semibold text-[13px] px-2 py-0.5 pointer-events-none">Xem trước, chưa đổi phim</span>}
            {outside && !playing && !preview && !footage && <span className="absolute z-30 top-2 left-2 rounded-md bg-panel border border-edge text-ink font-semibold text-[13px] px-2 py-0.5 pointer-events-none">Đang nhìn từ bên ngoài. Bấm Cả sân khấu để sửa bên trong</span>}
            {editing && !order && box && <SelectionBox stage={stage} entity={box} name={nameOfEntity(scene, box)} onGo={walker && !inCar && canWalk(walker) ? () => go({ actorId: walker.id, move: "walk" }) : undefined} />}
            {editing && walker && !inCar && canWalk(walker) && (
              <RouteLayer
                stage={stage} name={shortNameOf(walker)} route={route} duration={duration} active={selection.kind === "action" ? selection.index : selection.kind === "motion" ? "motion" : undefined}
                placing={order ? { fromX: underway ? route[underwayAt - 1].x : whereIs(scene, order.actorId, leaveAt), step: underway ? underwayAt : route.filter((s) => s.from <= leaveAt).length } : undefined}
                onPlace={place} onCancel={() => setOrder(null)} onMove={(key, x) => dragStop(walker.id, key, x)} onWatch={watch}
                onPose={(key) => setPosing({ actorId: walker.id, key })} posePicture={(pose) => wearing(walker, "pose", "fit")(pose)}
                onTravel={(key) => setPosing({ actorId: walker.id, key, travel: true })} travelPicture={travelling(walker)}
              />
            )}
            {editing && walker && !inCar && flight.length > 1 && (
              <RouteLayer
                stage={stage} name={shortNameOf(walker)} route={flight} duration={duration} flying active={selection.kind === "motion" ? "motion" : undefined}
                onPlace={place} onCancel={() => setOrder(null)} onMove={(key, x, y) => dragFlight(walker.id, key, x, y)} onWatch={watch}
              />
            )}
            {editing && !order && pile.length > 1 && (
              <div className="absolute z-50 left-2 top-14 flex flex-col items-start gap-1 rounded-lg bg-panel border border-edge p-1.5 text-[13px] text-ink2 shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
                <span className="px-1">Chồng nhau ở đây:</span>
                {pile.map(entityOf).map((entity) => {
                  const name = nameOfEntity(scene, entity);
                  const on = box && keyOf(box) === keyOf(entity);
                  return name && <button key={keyOf(entity)} type="button" aria-pressed={Boolean(on)} onClick={() => select({ kind: "entity", entity })} className={`max-w-44 truncate rounded-md px-2 py-1 text-left ${on ? "bg-pick text-onpick font-semibold" : "bg-raised text-ink hover:bg-raised2"}`}>{name}</button>;
                })}
              </div>
            )}
            {!playing && !preview && !footage && !wide && scene.dialogue && (
              <button
                type="button" aria-label="Sửa lời kể" title="Bấm để sửa lời kể" onPointerDown={(e) => e.stopPropagation()} onClick={() => select({ kind: "line" })}
                className={`absolute z-30 left-[12%] right-[12%] bottom-[3.5%] h-[11%] rounded-md border-2 ${selection.kind === "line" ? "border-pick" : "border-transparent hover:border-white/40"}`}
              />
            )}
          </div>
        </div>
        {footage ? (
          <div className="shrink-0 rounded-lg bg-panel px-3 py-2.5 flex items-center gap-3 text-[13px] text-ink3">
            <span className="w-16 text-right">{seconds(time)}</span>
            <input type="range" aria-label="Tua trong đoạn" className="flex-1 accent-pick" min={0} max={duration} step={0.05} value={time} onChange={(e) => seek(Number(e.target.value))} />
            <span className="w-16">{seconds(duration)}</span>
          </div>
        ) : <><Timeline scene={scene} time={time} selection={selection} onSelect={select} onSeek={seek} onChange={change} onGo={go} />
        <p className="shrink-0 m-0 text-xs text-ink3">Góc máy {shot}/{shotsOf(scene).length}, {layersOf(scene).length} món. Bấm một khúc để sửa, kéo mép để đổi dài ngắn. Phím cách để chạy thử, phím mũi tên để nhích món đang chọn.</p></>}
      </main>

      {posing?.travel && posed && (
        <Gallery
          title={`${shortNameOf(scene.actors.find((a) => a.id === posing.actorId)!)} đi từ ${String.fromCharCode(64 + posedRoute.indexOf(posed))} tới ${String.fromCharCode(65 + posedRoute.indexOf(posed))}: dáng nào?`} value={posed.travel} options={TRAVELS}
          groupOf={groupOfTravel} picture={travelling(scene.actors.find((a) => a.id === posing.actorId)!)} onPick={(v) => pickTravel(posing.actorId, posing.key, v)} onClose={() => setPosing(null)}
        />
      )}
      {posing && !posing.travel && posed && (
        <Gallery
          title={`${shortNameOf(scene.actors.find((a) => a.id === posing.actorId)!)} ở điểm ${String.fromCharCode(65 + posedRoute.indexOf(posed))}: tư thế nào?`} value={posed.pose} options={posesAt(posing.key)}
          picture={(pose) => wearing(scene.actors.find((a) => a.id === posing.actorId)!, "pose", "fit")(pose)} onPick={(v) => pickPose(posing.actorId, posing.key, v as CharacterPoseId)} onClose={() => setPosing(null)}
        />
      )}
      {copying && <CopyDialog scenes={scenes} current={current} entity={copying} at={time} picture={picture} onApply={props.onChangeAll} onClose={() => setCopying(null)} />}
      <aside aria-label="Sửa món đang chọn" className={sidebar}>
        {tool && (
          <div className="flex items-start justify-between gap-2">
            <h1 className="m-0 text-xl leading-tight font-semibold">{TOOL_NAMES[tool]}{tool === "gemini" || tool === "split" ? ` ${tool === "split" ? "" : "cảnh "}${current + 1}` : ""}</h1>
            <button type="button" className={button} onClick={() => setTool(null)} aria-label="Đóng" title="Đóng"><X className="w-4 h-4" /></button>
          </div>
        )}
        {(tool === "footage" || (!tool && scene.footage)) && <FootagePanel key={scene.scene_id} scene={scene} number={current + 1} onTake={props.onTakeFootage} onChange={change} onSplit={() => openTool("split")} sceneTools={tools} />}
        {tool === "split" && <SplitPanel key={scene.scene_id} scene={scene} number={current + 1} time={time} onSeek={seek} onSplit={props.onSplitScene} onDone={() => setTool(null)} />}
        {tool === "scare" && !scene.footage && (
          <ScarePanel
            key={scene.scene_id} scenes={scenes} current={current} time={time} onPreview={setDraft} onSeek={seek} onApply={change} onDone={() => { setWide(false); setTool(null); }}
            onWatch={(from, to) => { setWide(false); setTime(from); until.current = to; setPlaying(true); }}
          />
        )}
        {tool === "many" && <ManyPanel scenes={scenes} current={current} picture={picture} onSelectScene={pickScene} onPreview={setDraft} onApply={props.onChangeAll} />}
        {tool === "review" && (
          <ReviewPanel
            weak={weak} total={scenes.length} current={current} picture={picture} onOpen={goTo} onSeen={(s) => setOkay(new Set([...okay, s]))}
            onFixAll={() => props.onChangeAll((list) => mendAll(list, weakScenes(list, okay)), fixable(weak) ? `Công cụ đã sửa ${fixable(weak)} cảnh` : "Công cụ đã đổi nhạc cho đỡ đều")}
            musicStuck={musicStuck}
            onFix={(index, fixed, label) => { props.onChangeAll((list) => list.map((s, i) => (i === index ? fixed : s)), label); goTo(index); }}
            onAskGemini={(index, text) => { goTo(index); setWish({ sceneId: scenes[index].scene_id, text }); setTool("gemini"); }}
          />
        )}
        {tool === "gemini" && !scene.footage && <GeminiPanel key={scene.scene_id} scenes={scenes} current={current} wish={wish.sceneId === scene.scene_id ? wish.text : ""} onWish={(text) => setWish({ sceneId: scene.scene_id, text })} onPreview={setDraft} onAccept={(next, label) => props.onChangeAll((list) => list.map((s, i) => (i === current ? next : s)), label ?? `Gemini đã sửa cảnh ${current + 1}`)} />}
        {!tool && !scene.footage && <Inspector
          scene={scene} number={current + 1} selection={selection} onSelect={select} onChange={change} onGo={go} onDressEverywhere={dressEverywhere} onUseMusicForWholeFilm={music}
          onCopy={scenes.length > 1 ? copyTo : undefined} onRestoreScene={props.onRestoreScene} onOpenFullPanel={openFull} sceneTools={tools}
        />}
      </aside>
    </div>
  );
};
