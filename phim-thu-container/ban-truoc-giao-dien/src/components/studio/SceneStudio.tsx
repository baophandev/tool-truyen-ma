import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Pause, Play, Plus, Trash2, Volume2, VolumeX, X } from "lucide-react";
import type { ActorConfig, DirectorSceneScript, MusicId, SelectedEntity, SlotId } from "../../engine/types";
import type { SceneProblem } from "../../engine/autoDirect";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { layersOf, patchDetail, patchStructure, type SceneEntity } from "../../engine/sceneEdits";
import { SceneRenderer } from "../../engine/SceneRenderer";
import { useSceneSound } from "../useSceneSound";
import { anchorOf, lengthOf, moveActor, nameOfActor, nameOfEntity, shotsOf, stillThere, type Change, type Selection } from "./edits";
import { Inspector } from "./Inspector";
import { GeminiPanel } from "./GeminiPanel";
import { ManyPanel } from "./ManyPanel";
import { ReviewPanel, weakScenes } from "./ReviewPanel";
import { SceneStrip } from "./SceneStrip";
import { SelectionBox } from "./SelectionBox";
import { Timeline } from "./Timeline";
import { button } from "./ui";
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
  onDuplicateScene: () => void;
  onDeleteScene: () => void;
  onMoveScene: (step: -1 | 1) => void;
  onOpenFullPanel: () => void;
  showVignette: boolean;
}

/** Giữ một hàm không đổi giữa các lần vẽ, để cột phải và dòng thời gian không phải vẽ lại 60 lần mỗi giây */
function useStable<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = useRef(fn);
  latest.current = fn;
  return useCallback((...args: A) => latest.current(...args), []);
}

const startOf = (scene: DirectorSceneScript) => Math.min(1, lengthOf(scene) / 4);
/** Mở cảnh nào cũng có sẵn một món được chọn, để cột phải không trống */
const firstChoice = (scene: DirectorSceneScript): Selection => (scene.actors[0] ? { kind: "entity", entity: { type: "actor", id: scene.actors[0].id } } : { kind: "scene" });

/** Việc đang làm ở cột phải: sửa món đang chọn, hoặc một trong ba công cụ */
type Tool = "many" | "review" | "gemini";
const TOOL_NAMES: Record<Tool, string> = { many: "Sửa nhiều cảnh", review: "Cần xem lại", gemini: "Nhờ Gemini sửa" };

/** Màn hình Sửa cảnh: bấm món nào trên hình hoặc trên dòng thời gian thì sửa món đó ở cột phải */
export const SceneStudio: React.FC<SceneStudioProps> = (props) => {
  const { scenes, current, showVignette } = props;
  const scene = scenes[current];
  const duration = lengthOf(scene);
  const [clock, setTime] = useState(() => startOf(scene));
  const time = Math.min(clock, duration - 0.01);
  const [playing, setPlaying] = useState(false);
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
  const weak = useMemo(() => weakScenes(scenes, okay), [scenes, okay]);
  /** Điều muốn nhờ Gemini, chỉ dùng cho đúng cảnh đã viết nó */
  const [wish, setWish] = useState({ sceneId: "", text: "" });
  /** Tới cảnh khác rồi mới chọn món, vì sang cảnh là chọn lại từ đầu */
  const goal = useRef<{ index: number; selection: Selection; at?: number } | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);

  // Sang cảnh khác thì chọn lại từ đầu. Hoàn tác trong cùng một cảnh thì giữ nguyên món đang chọn
  const [seen, setSeen] = useState(scene.scene_id);
  if (seen !== scene.scene_id) {
    setSeen(scene.scene_id);
    setTime(startOf(scene));
    setPlaying(false);
    setChosen(firstChoice(scene));
  }
  useEffect(() => {
    const to = goal.current;
    if (to?.index !== current) return;
    goal.current = null;
    setChosen(to.selection);
    if (to.at !== undefined) setTime(to.at);
  });

  useSceneSound(scene, time, playing, muted);
  const picture = useThumbnails(scenes, playing);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      setTime((t) => (t + step >= duration ? 0 : t + step));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  const change = useStable(props.onChangeScene);
  const seek = useStable((t: number) => { setPlaying(false); setTime(t); });
  const select = useStable((sel: Selection, at?: number) => {
    setPlaying(false);
    setChosen(sel);
    setTool(null);
    if (at !== undefined) setTime(at);
  });
  const openTool = (next: Tool) => {
    setPlaying(false);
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
  // Phím cách: chạy, dừng. Delete: bỏ món đang chọn
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest("input:not([type=range]), textarea, select, summary, [role=dialog]")) return;
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "Delete") remove();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [remove]);

  const dressEverywhere = useStable((actor: ActorConfig, patch: Partial<ActorConfig>) => {
    const keys = Object.keys(patch) as (keyof ActorConfig)[];
    const name = nameOfActor(actor);
    props.onChangeAll(
      (list) => list.map((s) => (s.actors.some((a) => a.id === actor.id && keys.every((k) => a[k] === actor[k])) ? { ...s, actors: s.actors.map((a) => (a.id === actor.id && keys.every((k) => a[k] === actor[k]) ? { ...a, ...patch } : a)) } : s)),
      `Đã đổi đồ của ${name} cả phim`
    );
  });
  const openFull = useStable(props.onOpenFullPanel);
  const music = useStable(props.onUseMusicForWholeFilm);

  const studio = useMemo(() => ({ baseOf: (id: string) => anchorOf(scene, id, time) }), [scene, time]);
  const drop = (id: string, slot: SlotId, x: number, y: number) => {
    const anchor = anchorOf(scene, id, time);
    if (anchor) change(moveActor(scene, id, anchor, slot, x, y), `Đã dời ${anchor.at === "start" ? "" : "chỗ tới của "}${nameOfActor(scene.actors.find((a) => a.id === id)!)}`);
  };
  /** Dừng lại để sửa thì bỏ lớp chuyển cảnh, nếu không giây đầu chỉ thấy màn đen. Xem cả sân khấu thì bỏ máy quay */
  const shown = useMemo<DirectorSceneScript>(() => ({ ...(preview ?? scene), ...(playing ? {} : { transitionIn: undefined }), ...(wide ? { camera: undefined } : {}) }), [scene, preview, playing, wide]);
  const box: SceneEntity | null = selection.kind === "entity" ? selection.entity : selection.kind === "action" || selection.kind === "motion" ? { type: "actor", id: selection.actorId } : null;

  const tools = (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={button} onClick={props.onDuplicateScene}><Copy className="w-4 h-4" />Nhân bản cảnh</button>
      <button type="button" className={button} disabled={scenes.length < 2} onClick={props.onDeleteScene}><Trash2 className="w-4 h-4" />Xoá cảnh</button>
      <button type="button" className={button} disabled={current === 0} onClick={() => props.onMoveScene(-1)}><ArrowUp className="w-4 h-4" />Dời lên trước</button>
      <button type="button" className={button} disabled={current === scenes.length - 1} onClick={() => props.onMoveScene(1)}><ArrowDown className="w-4 h-4" />Dời ra sau</button>
    </div>
  );
  const shot = shotsOf(scene).filter((s) => s.startTimeSec <= time).length;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[132px_minmax(0,1fr)_312px] text-sm leading-normal">
      <SceneStrip scenes={scenes} current={current} onPick={props.onSelectScene} picture={picture} footer={<button type="button" className={`${button} shrink-0`} onClick={props.onAddScene}><Plus className="w-4 h-4" />Thêm cảnh</button>} />

      <main className="min-w-0 min-h-0 flex flex-col gap-2 px-3.5 py-2.5">
        <div className="shrink-0 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => select({ kind: "scene" })} title="Sửa những thứ chung của cảnh" className={`min-w-0 truncate rounded-lg px-2 py-1 font-semibold text-base border-2 ${selection.kind === "scene" ? "border-[#3a9be8]" : "border-transparent hover:bg-[#262c30]"}`}>
            {current + 1}. {scene.title || "Cảnh chưa đặt tên"}
          </button>
          <span className="flex gap-1.5" role="group" aria-label="Công cụ">
            {(Object.keys(TOOL_NAMES) as Tool[]).map((id) => (
              <button key={id} type="button" className={`${button} ${tool === id ? "border-[#3a9be8]!" : ""}`} aria-pressed={tool === id} onClick={() => openTool(id)}>
                {TOOL_NAMES[id]}{id === "review" && weak.length > 0 && <span className="rounded-full bg-[#e2c48f] text-[#1d1608] text-xs font-semibold px-1.5">{weak.length}</span>}
              </button>
            ))}
          </span>
          <span className="ml-auto flex gap-1.5">
            <button type="button" className={button} onClick={() => setPlaying(!playing)} title="Phím cách">{playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}{playing ? "Dừng" : "Chạy thử"}</button>
            <button type="button" className={button} aria-pressed={!muted} title={muted ? "Đang tắt tiếng" : "Đang bật tiếng"} aria-label="Tiếng" onClick={() => { soundEngine.setMuted(!muted); setMuted(!muted); }}>{muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}</button>
            <button type="button" className={`${button} ${wide ? "" : "border-[#3a9be8]!"}`} aria-pressed={!wide} onClick={() => setWide(false)}>Theo máy quay</button>
            <button type="button" className={`${button} ${wide ? "border-[#3a9be8]!" : ""}`} aria-pressed={wide} onClick={() => setWide(true)}>Thấy cả sân khấu</button>
          </span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center" style={{ containerType: "size" }}>
          <div
            ref={stage} className="relative" style={{ width: "min(100cqw, calc(100cqh * 16 / 9))" }}
            onPointerDown={() => (playing ? setPlaying(false) : !preview && select({ kind: "scene" }))}
          >
            <SceneRenderer
              script={shown} showGizmo={false} showCameraHud={false} showVignette={showVignette} showSubtitles={!wide} currentTime={time}
              interactiveDrag={!playing && !preview} studio={studio} onSelectEntity={pickEntity}
              onUpdateActorPosition={drop}
              onUpdateStructurePosition={(i, slot, offsetX, offsetY) => change(patchStructure(scene, i, { slot, offsetX, offsetY }), `Đã dời ${nameOfEntity(scene, { type: "structure", index: i })}`)}
              onUpdateDetailPosition={(id, slot, offsetX, offsetY) => change(patchDetail(scene, id, { slot, offsetX, offsetY }), `Đã dời ${nameOfEntity(scene, { type: "detail", id })}`)}
              onUpdateTabletopPropPosition={(id, x, y) => scene.tabletop_config && change({ ...scene, tabletop_config: { ...scene.tabletop_config, props: scene.tabletop_config.props.map((p) => (p.id === id ? { ...p, x, y } : p)) } }, "Đã dời món trên bàn")}
            />
            {preview && <span className="absolute z-30 top-2 left-2 rounded-md bg-[#e2c48f] text-[#1d1608] font-semibold text-[13px] px-2 py-0.5 pointer-events-none">Xem trước, chưa đổi phim</span>}
            {!playing && (!tool || tool === "review") && box && <SelectionBox stage={stage} entity={box} name={nameOfEntity(scene, box)} />}
            {!playing && !preview && !wide && scene.dialogue && (
              <button
                type="button" aria-label="Sửa lời kể" title="Bấm để sửa lời kể" onPointerDown={(e) => e.stopPropagation()} onClick={() => select({ kind: "line" })}
                className={`absolute z-30 left-[12%] right-[12%] bottom-[3.5%] h-[11%] rounded-md border-2 ${selection.kind === "line" ? "border-[#3a9be8]" : "border-transparent hover:border-white/40"}`}
              />
            )}
          </div>
        </div>
        <Timeline scene={scene} time={time} selection={selection} onSelect={select} onSeek={seek} onChange={change} />
        <p className="shrink-0 m-0 text-xs text-[#9fabb1]">Góc máy {shot}/{shotsOf(scene).length}, {layersOf(scene).length} món. Bấm một khúc để sửa, kéo mép để đổi dài ngắn. Phím cách để chạy thử.</p>
      </main>

      <aside aria-label="Sửa món đang chọn" className="min-h-0 overflow-y-auto p-4 bg-[#1d2225] border-l border-[#2e3539] flex flex-col gap-3.5">
        {tool && (
          <div className="flex items-start justify-between gap-2">
            <h1 className="m-0 text-xl leading-tight font-semibold">{TOOL_NAMES[tool]}{tool === "gemini" ? ` cảnh ${current + 1}` : ""}</h1>
            <button type="button" className={button} onClick={() => setTool(null)} aria-label="Đóng" title="Đóng"><X className="w-4 h-4" /></button>
          </div>
        )}
        {tool === "many" && <ManyPanel scenes={scenes} current={current} picture={picture} onSelectScene={props.onSelectScene} onPreview={setDraft} onApply={props.onChangeAll} />}
        {tool === "review" && (
          <ReviewPanel
            weak={weak} total={scenes.length} current={current} picture={picture} onOpen={goTo} onSeen={(s) => setOkay(new Set([...okay, s]))}
            onFix={(index, fixed, label) => { props.onChangeAll((list) => list.map((s, i) => (i === index ? fixed : s)), label); goTo(index); }}
            onAskGemini={(index, text) => { goTo(index); setWish({ sceneId: scenes[index].scene_id, text }); setTool("gemini"); }}
          />
        )}
        {tool === "gemini" && <GeminiPanel key={scene.scene_id} scenes={scenes} current={current} wish={wish.sceneId === scene.scene_id ? wish.text : ""} onWish={(text) => setWish({ sceneId: scene.scene_id, text })} onPreview={setDraft} onAccept={change} />}
        {!tool && <Inspector
          scene={scene} number={current + 1} selection={selection} onSelect={select} onChange={change} onDressEverywhere={dressEverywhere} onUseMusicForWholeFilm={music}
          onRestoreScene={props.onRestoreScene} onOpenFullPanel={openFull} sceneTools={tools}
        />}
      </aside>
    </div>
  );
};
