import React, { useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { ActorAction, ActorActionId, ActorConfig, DirectorSceneScript, SceneEvent, SceneEventId, SoundEffectId } from "../../engine/types";
import { ACTION_IDS, actionName, MOVES } from "../../engine/acting";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { CAMERA_SHOT_PRESETS } from "../../engine/cameraUtils";
import { GROUND_Y } from "../../engine/constants";
import { evaluateActorAtTime } from "../../engine/motionUtils";
import { coordsToSlotAssignment, getAllowedSlotsForActor, isAirPose } from "../../engine/placementRules";
import { patchActor } from "../../engine/sceneEdits";
import { EVENT_IDS, EVENT_NAMES } from "../../engine/sceneEvents";
import { generateTimedSubtitleCues } from "../../engine/subtitleUtils";
import { shortLabel } from "../assetOptions";
import { SFX_NAMES } from "../../engine/soundDirect";
import { addShot, endOfAction, labelOfAction, lengthOf, patchAction, patchEvent, patchSfx, retimeShot, seconds, sfxOf, shortNameOf, shotsOf, targetsIn, tenth, withSfx, type Change, type Selection } from "./edits";
import { doing, groupOfAction, travelName } from "./Inspector";
import { AddLook } from "./Look";
import { ScenePicture } from "./pictures";
import { SoundPicker, useSoundLengths } from "./Sounds";
import type { Choice } from "./ui";
import { canWalk, isMove, travelOfAction, travelOfMotion, type WalkOrder } from "./walk";

interface Clip {
  sel: Selection;
  text: string;
  start: number;
  end: number;
  auto?: boolean;
  /** Đoạn đi: nằm hàng riêng trên cùng, không lẫn với động tác */
  walks?: boolean;
  /** Mép hoặc thân khúc được kéo tới giờ mới. Thiếu thì phần đó không kéo được */
  onLeft?: (at: number) => void;
  onRight?: (at: number) => void;
  onMove?: (start: number) => void;
  /** Chỉ bấm, không kéo */
  onTap?: () => void;
}
interface Row { key: string; name: string; color: string; clips: Clip[]; add?: React.ReactNode; hint?: string }

interface Props {
  scene: DirectorSceneScript;
  time: number;
  selection: Selection;
  onSelect: (sel: Selection, at?: number) => void;
  onSeek: (time: number) => void;
  onChange: Change;
  /** Chọn một kiểu đi trong nút cộng: để người dùng chỉ chỗ tới trên hình */
  onGo: (order: WalkOrder) => void;
}

const plus = "inline-flex w-7 h-7 items-center justify-center rounded-md bg-raised hover:bg-raised2 border border-edge";

/** Khúc nào nằm tầng nào, để các khúc trùng giờ không che nhau. Có đoạn đi thì tầng đầu dành riêng cho đoạn đi */
function lanesOf(clips: Clip[]): number[] {
  const first = clips.some((c) => c.walks) ? 1 : 0;
  const lanes: number[] = clips.map(() => 0);
  for (const walks of [true, false]) {
    const ends: number[] = [];
    clips.map((c, i) => ({ c, i })).filter(({ c }) => Boolean(c.walks) === walks).sort((p, q) => p.c.start - q.c.start).forEach(({ c, i }) => {
      let lane = ends.findIndex((end) => end <= c.start + 0.05);
      // Đoạn đi nối nhau thì công cụ xếp lần lượt, không bao giờ cần tầng thứ hai
      if (lane < 0) lane = walks && ends.length ? 0 : ends.length;
      ends[lane] = Math.max(c.end, c.start + 0.1);
      lanes[i] = walks ? 0 : first + lane;
    });
  }
  return lanes;
}
const LANE = 30;

const same = (a: Selection, b: Selection) => JSON.stringify(a) === JSON.stringify(b);

export const Timeline: React.FC<Props> = ({ scene, time, selection, onSelect, onSeek, onChange, onGo }) => {
  const duration = lengthOf(scene);
  const track = useRef<HTMLDivElement | null>(null);
  /** Khúc đang kéo: chỉ đổi hình ở đây, thả tay mới ghi vào cảnh */
  const [drag, setDrag] = useState<{ key: string; start: number; end: number } | null>(null);
  const timeAt = (clientX: number) => {
    const box = track.current!.getBoundingClientRect();
    return Math.max(0, Math.min(duration, ((clientX - box.left) / box.width) * duration));
  };

  const at = tenth(Math.min(time, Math.max(0, duration - 0.6)));
  const cues = sfxOf(scene);
  const soundLengths = useSoundLengths(cues);
  const [addingSound, setAddingSound] = useState(false);
  const rows = useMemo<Row[]>(() => {
    const shots = shotsOf(scene);
    const actorRow = (actor: ActorConfig): Row => ({
      key: actor.id, name: shortNameOf(actor), color: "#2f6a63",
      hint: actor.actions || actor.motion ? undefined : "Chưa có động tác, công cụ tự cho vài cử động nhỏ",
      clips: [
        ...(actor.motion ? [{
          sel: { kind: "motion" as const, actorId: actor.id }, text: `Đoạn ${isAirPose(actor.pose) ? "bay" : "đi"}: ${travelName(travelOfMotion(actor)).toLowerCase()}`, walks: true, start: actor.motion.startTimeSec ?? 0, end: actor.motion.endTimeSec ?? duration,
          ...(() => {
            const set = (patch: object) => onChange(patchActor(scene, actor.id, { motion: { ...actor.motion!, ...patch } }), "Đã đổi giờ đi");
            const length = (actor.motion.endTimeSec ?? duration) - (actor.motion.startTimeSec ?? 0);
            return { onLeft: (t: number) => set({ startTimeSec: t }), onRight: (t: number) => set({ endTimeSec: t }), onMove: (t: number) => set({ startTimeSec: t, endTimeSec: tenth(t + length) }) };
          })(),
        }] : []),
        ...(actor.actions ?? []).map((a, index): Clip => {
          const end = endOfAction(actor, index, duration);
          const set = (patch: object) => onChange(patchAction(scene, actor.id, index, patch), `Đã đổi giờ: ${actionName(a.do).toLowerCase()}`);
          const walks = isMove(scene, actor.id, index);
          return {
            sel: { kind: "action", actorId: actor.id, index }, text: walks ? `Đoạn đi: ${travelName(travelOfAction(a)).toLowerCase()}` : labelOfAction(scene, a), walks, start: a.atSec, end, auto: a.auto,
            onLeft: (t) => set({ atSec: t, ...(a.lastsSec ? { lastsSec: tenth(end - t) } : {}) }), onRight: (t) => set({ lastsSec: tenth(t - a.atSec) }), onMove: (t) => set({ atSec: t }),
          };
        }),
      ],
    });
    const events = scene.events ?? [];
    return [
      { key: "line", name: "Lời kể", color: "#4a5358", clips: generateTimedSubtitleCues(scene.dialogue, duration).map((c) => ({ sel: { kind: "line" }, text: c.text, start: c.startTimeSec, end: c.endTimeSec })), hint: "Cảnh này không có lời kể" },
      {
        key: "camera", name: "Máy quay", color: "#1f5c8c",
        clips: shots.map((s, index): Clip => {
          const target = targetsIn(scene).find(([id]) => id === (s.target_actor_id ?? s.target_prop))?.[1];
          const name = shortLabel(CAMERA_SHOT_PRESETS[s.shot]?.name ?? s.shot);
          return {
            sel: { kind: "shot", index }, text: target ? `${name}, ${target}` : name, start: s.startTimeSec, end: shots[index + 1]?.startTimeSec ?? duration, auto: s.auto,
            onLeft: index ? (t) => onChange(retimeShot(scene, index, t), "Đã đổi giờ góc máy") : undefined,
            onRight: shots[index + 1] ? (t) => onChange(retimeShot(scene, index + 1, t), "Đã đổi giờ góc máy") : undefined,
          };
        }),
      },
      ...scene.actors.map(actorRow),
      {
        key: "events", name: "Sự kiện", color: "#855317", hint: "Chưa có gì xảy ra với đèn, cửa, đồ vật",
        clips: events.map((e, index): Clip => {
          const end = Math.min(duration, e.atSec + (e.lastsSec ?? 0.8));
          const target = targetsIn(scene).find(([id]) => id === e.target)?.[1];
          const set = (patch: object) => onChange(patchEvent(scene, index, patch), `Đã đổi giờ: ${EVENT_NAMES[e.do].toLowerCase()}`);
          return {
            sel: { kind: "event", index }, text: target ? `${EVENT_NAMES[e.do]}, ${target}` : EVENT_NAMES[e.do], start: e.atSec, end, auto: e.auto,
            onLeft: (t) => set({ atSec: t, ...(e.lastsSec ? { lastsSec: tenth(end - t) } : {}) }), onRight: (t) => set({ lastsSec: tenth(t - e.atSec) }), onMove: (t) => set({ atSec: t }),
          };
        }),
      },
      {
        key: "sfx", name: "Tiếng động", color: "#6b3a5c", hint: "Chưa có tiếng động nào",
        clips: sfxOf(scene).map((c, index): Clip => {
          const set = (patch: object) => onChange(patchSfx(scene, index, patch), `Đã đổi giờ: ${(SFX_NAMES[c.id] ?? c.id).toLowerCase()}`);
          return {
            sel: { kind: "sfx", index }, text: SFX_NAMES[c.id] ?? c.id, start: c.atTimeSec, end: Math.min(duration, c.atTimeSec + (c.durationSec ?? soundLengths[c.id] ?? 1)), auto: c.auto,
            onRight: (t) => set({ durationSec: tenth(t - c.atTimeSec) }), onMove: (t) => set({ atTimeSec: t }), onTap: () => void soundEngine.audition(c.id, { volume: c.volume, lasts: c.durationSec }),
          };
        }),
      },
    ];
  }, [scene, duration, onChange, soundLengths]);

  const grab = (e: React.PointerEvent, key: string, clip: Clip, part: "left" | "right" | "body") => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const from = timeAt(e.clientX);
    const x0 = e.clientX;
    const act = part === "left" ? clip.onLeft : part === "right" ? clip.onRight : clip.onMove;
    let next: { start: number; end: number } | null = null;
    const move = (ev: PointerEvent) => {
      if (!act || (!next && Math.abs(ev.clientX - x0) < 4)) return;
      const by = timeAt(ev.clientX) - from;
      const length = clip.end - clip.start;
      if (part === "left") next = { start: tenth(Math.max(0, Math.min(clip.end - 0.3, clip.start + by))), end: clip.end };
      else if (part === "right") next = { start: clip.start, end: tenth(Math.max(clip.start + 0.3, Math.min(duration, clip.end + by))) };
      else {
        const start = tenth(Math.max(0, Math.min(duration - 0.3, clip.start + by)));
        next = { start, end: Math.min(duration, start + length) };
      }
      setDrag({ key, ...next });
    };
    const stop = (ev: PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
      setDrag(null);
      const inside = from >= clip.start && from < clip.end ? from : clip.start + 0.05;
      onSelect(clip.sel, next ? undefined : Math.min(duration, inside));
      if (next && act && ev.type === "pointerup") act(part === "right" ? next.end : next.start);
      if (!next && ev.type === "pointerup") clip.onTap?.();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };

  const scrub = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onSeek(timeAt(e.clientX));
  };
  const addAction = (actor: ActorConfig, id: string) => {
    const move = id as ActorActionId;
    if (MOVES[move] && move !== "pace" && canWalk(actor)) return onGo({ actorId: actor.id, move });
    const added: ActorAction = { do: move, atSec: at };
    if (MOVES[move]) {
      // Đi qua đi lại thì cần đầu bên kia: lấy một quãng trước mặt
      const now = evaluateActorAtTime(actor, at, duration);
      const ahead = (now.facing === "left") === (move !== "back_away") ? -300 : 300;
      const to = coordsToSlotAssignment(Math.max(120, Math.min(1800, now.groundCoords.x + ahead)), GROUND_Y, getAllowedSlotsForActor(actor).allowedSlots);
      Object.assign(added, { toSlot: to.slot, toOffsetX: to.offsetX });
    }
    const actions = [...(actor.actions ?? []), added];
    onChange(patchActor(scene, actor.id, { actions }), `Đã thêm động tác: ${actionName(move).toLowerCase()}`);
    onSelect({ kind: "action", actorId: actor.id, index: actions.length - 1 });
  };
  const newEvent = (id: string): SceneEvent => ({ do: id as SceneEventId, atSec: at, ...(["lights_off", "lights_on", "flicker", "flash"].includes(id) ? {} : { target: targetsIn(scene)[0]?.[0] }), ...(id === "screen" ? { state: "static" as const } : {}) });
  const addEvent = (id: string) => {
    const events = [...(scene.events ?? []), newEvent(id)];
    onChange({ ...scene, events }, `Đã thêm: ${EVENT_NAMES[id as SceneEventId].toLowerCase()}`);
    onSelect({ kind: "event", index: events.length - 1 });
  };
  const addSound = (id: SoundEffectId) => {
    onChange(withSfx(scene, [...cues, { id, atTimeSec: at, volume: 0.8 }]), `Đã thêm ${SFX_NAMES[id].toLowerCase()}`);
    onSelect({ kind: "sfx", index: cues.length });
    void soundEngine.audition(id, { volume: 0.8 });
  };
  const cut = () => {
    const added = addShot(scene, time);
    if (!added) return;
    onChange(added.scene, "Đã cắt thêm góc máy");
    onSelect({ kind: "shot", index: added.index });
  };
  const adder = (row: Row) => {
    if (row.key === "line") return null;
    if (row.key === "camera") return <button type="button" onClick={cut} disabled={!addShot(scene, time)} title="Cắt sang góc máy mới tại giây đang xem" aria-label="Cắt sang góc máy mới" className={`${plus} disabled:opacity-40`}><Plus className="w-4 h-4" /></button>;
    if (row.key === "sfx") return <button type="button" className={plus} onClick={() => setAddingSound(true)} aria-haspopup="dialog" title="Thêm tiếng động tại giây đang xem" aria-label="Thêm tiếng động tại giây đang xem"><Plus className="w-4 h-4" /></button>;
    if (row.key === "events") return (
      <AddLook
        className={plus} label="Thêm sự kiện tại giây đang xem" title={`Thêm sự kiện ở giây ${at.toLocaleString("vi-VN")}`} shape="wide" options={EVENT_IDS.map((id): Choice => [id, EVENT_NAMES[id]])} onPick={addEvent}
        picture={(id) => <ScenePicture scene={{ ...scene, camera: undefined as never, outside: undefined, events: [...(scene.events ?? []), newEvent(id)] }} at={at + 0.5} />}
      ><Plus className="w-4 h-4" /></AddLook>
    );
    const actor = scene.actors.find((a) => a.id === row.key)!;
    return (
      <AddLook
        className={plus} label={`Thêm động tác cho ${row.name} tại giây đang xem`} title={`${row.name} làm gì ở giây ${at.toLocaleString("vi-VN")}?`} options={ACTION_IDS.map((id): Choice => [id, actionName(id)])}
        groupOf={groupOfAction} picture={doing(actor)} onPick={(id) => addAction(actor, id)}
      ><Plus className="w-4 h-4" /></AddLook>
    );
  };
  const pct = (t: number) => `${(t / duration) * 100}%`;

  return (
    <section aria-label="Dòng thời gian" className="shrink-0 max-h-[264px] overflow-y-auto grid grid-cols-[72px_minmax(0,1fr)_28px] items-center gap-x-2 gap-y-1 text-[13px] bg-panel rounded-[10px] px-3 py-2">
      <span className="text-xs text-ink3">{seconds(time)}</span>
      <div
        ref={track} onPointerDown={scrub} onPointerMove={(e) => e.buttons === 1 && onSeek(timeAt(e.clientX))}
        className="relative h-5 cursor-ew-resize touch-none" title="Kéo để tua"
      >
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded bg-edge" />
        <span className="absolute top-1/2 w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: pct(time) }} />
      </div>
      <span className="text-xs text-ink3 whitespace-nowrap">{tenth(duration).toLocaleString("vi-VN")}</span>
      {rows.map((row) => {
        const lanes = lanesOf(row.clips);
        return <React.Fragment key={row.key}>
          {scene.actors.some((a) => a.id === row.key)
            ? <button type="button" title={`Chọn ${row.name} trên hình`} onClick={() => onSelect({ kind: "entity", entity: { type: "actor", id: row.key } })} className={`truncate text-left rounded px-1 -mx-1 py-1 underline decoration-dotted underline-offset-4 hover:text-ink hover:bg-raised ${same({ kind: "entity", entity: { type: "actor", id: row.key } }, selection) ? "text-ink font-semibold" : "text-ink2"}`}>{row.name}</button>
            : <span className="truncate text-ink2" title={row.name}>{row.name}</span>}
          <div className="relative bg-well rounded-md overflow-hidden" style={{ height: LANE * (Math.max(0, ...lanes) + 1) + 2 }} onPointerDown={(e) => onSeek(timeAt(e.clientX))}>
            {!row.clips.length && row.hint && <span className="absolute inset-y-0 left-2 flex items-center text-xs text-ink3">{row.hint}</span>}
            {row.clips.map((clip, i) => {
              const key = `${row.key}-${i}`;
              const box = drag?.key === key ? drag : clip;
              const edge = "absolute inset-y-0 w-2 cursor-ew-resize hover:bg-white/40";
              return (
                <button
                  key={key} type="button" title={`${clip.text}${clip.auto ? " (công cụ tự thêm)" : ""}. ${seconds(box.start)} đến ${seconds(box.end)}`}
                  onPointerDown={(e) => grab(e, key, clip, "body")} onKeyDown={(e) => { if (e.key === "Enter") { onSelect(clip.sel, clip.start + 0.05); clip.onTap?.(); } }}
                  className={`absolute min-w-2.5 px-2.5 text-left truncate rounded-[5px] border-2 touch-none ${same(clip.sel, selection) ? "border-white z-10" : "border-well"}`}
                  style={{ left: pct(box.start), width: pct(box.end - box.start), top: lanes[i] * LANE + 2, height: LANE - 2, background: clip.walks ? "#6a5a1f" : row.color }}
                >
                  {clip.auto && <i className="not-italic text-ink2 mr-1">•</i>}{clip.text}
                  {clip.onLeft && <span className={`${edge} left-0`} onPointerDown={(e) => grab(e, key, clip, "left")} />}
                  {clip.onRight && <span className={`${edge} right-0`} onPointerDown={(e) => grab(e, key, clip, "right")} />}
                </button>
              );
            })}
            <span aria-hidden="true" className="absolute inset-y-0 w-0.5 bg-white pointer-events-none z-20" style={{ left: pct(time) }} />
          </div>
          <span>{adder(row)}</span>
        </React.Fragment>;
      })}
      {addingSound && <SoundPicker title={`Tiếng nào vang lên ở giây ${at.toLocaleString("vi-VN")}?`} onPick={addSound} onClose={() => setAddingSound(false)} />}
    </section>
  );
};
