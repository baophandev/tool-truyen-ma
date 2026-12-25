import React from "react";
import { Play, Plus, Trash2 } from "lucide-react";
import type { ActorAction, ActorActionId, ActorConfig, DirectorSceneScript, FacingDirection, MoodId, SceneEvent, SceneEventId, ScreenState, SlotId } from "../engine/types";
import { ACTION_IDS, MOVES, actionName } from "../engine/acting";
import { countAuto, stripAuto } from "../engine/autoDirect";
import { settleScene } from "../engine/contacts";
import { EVENT_IDS, EVENT_NAMES, SCREEN_NAMES } from "../engine/sceneEvents";
import { MOOD_IDS, MOODS } from "../engine/silhouette/expression";
import { GROUND_SLOTS } from "../engine/constants";
import { DETAIL_RULES, STRUCTURE_RULES } from "../engine/placementRules";

interface Props {
  scene: DirectorSceneScript;
  actor: ActorConfig;
  duration: number;
  onChangeActor: (patch: Partial<ActorConfig>) => void;
  onChangeScene: (scene: DirectorSceneScript) => void;
  /** Xem thử từ giây này */
  onPreview: (atSec: number) => void;
}

const box = "bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-neutral-200 min-w-0";
const ROOM_EVENTS: SceneEventId[] = ["lights_off", "lights_on", "flicker", "flash"];

const Seconds: React.FC<{ label: string; value: number | undefined; max: number; placeholder?: string; onChange: (v: number | undefined) => void }> = ({ label, value, max, placeholder, onChange }) => (
  <label className="flex items-center gap-1 text-[10px] text-neutral-400">
    {label}
    <input
      type="number" min={0} max={max} step={0.1} value={value ?? ""} placeholder={placeholder} className={`${box} w-16 font-mono`}
      onChange={(e) => onChange(e.target.value === "" ? undefined : Math.max(0, Math.min(max, parseFloat(e.target.value))))}
    />
  </label>
);

/** Danh sách động tác của nhân vật đang chọn và các sự kiện xảy ra giữa cảnh */
export const ActingPanel: React.FC<Props> = ({ scene, actor, duration, onChangeActor, onChangeScene, onPreview }) => {
  const actions = actor.actions ?? [];
  const events = scene.events ?? [];
  const badge = <span title="Công cụ tự thêm vì JSON thiếu. Bấm thùng rác để bỏ" className="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-[10px] text-cyan-300">tự bù</span>;
  const autoCount = countAuto(scene);
  const placement = settleScene(scene).notes.filter((n) => n.actorId === actor.id);
  const setActions = (next: ActorAction[] | undefined) => onChangeActor({ actions: next });
  const patchAction = (i: number, patch: Partial<ActorAction>) => setActions(actions.map((a, k) => (k === i ? { ...a, ...patch } : a)));
  const setEvents = (next: SceneEvent[]) => onChangeScene({ ...scene, events: next.length ? next : undefined });
  const patchEvent = (i: number, patch: Partial<SceneEvent>) => setEvents(events.map((e, k) => (k === i ? { ...e, ...patch } : e)));

  const targets: [string, string][] = [
    ...(scene.details ?? []).map((d): [string, string] => [d.id, DETAIL_RULES[d.asset_id]?.name ?? d.id]),
    ...scene.environment_items.map((e): [string, string] => [e.asset_id, STRUCTURE_RULES[e.asset_id]?.name ?? e.asset_id]),
    ...scene.actors.map((a): [string, string] => [a.id, a.name ?? a.id]),
    ...(scene.tabletop_config?.props ?? []).map((p): [string, string] => [p.id, p.id]),
  ];
  const row = "flex flex-wrap items-center gap-2 bg-neutral-950/70 border border-neutral-800 rounded-lg px-2 py-1.5";
  const tools = (atSec: number, remove: () => void) => (
    <span className="ml-auto flex gap-1">
      <button type="button" title="Xem thử từ đây" onClick={() => onPreview(Math.max(0, atSec - 0.5))} className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-cyan-200"><Play className="w-3 h-3" /></button>
      <button type="button" title="Xóa" onClick={remove} className="p-1 rounded bg-red-950/60 hover:bg-red-900/70 text-red-200"><Trash2 className="w-3 h-3" /></button>
    </span>
  );
  const add = "flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-[11px] font-semibold";
  const lastAt = (list: { atSec: number }[]) => Math.min(Math.max(0, duration - 1), Math.round((list.length ? Math.max(...list.map((x) => x.atSec)) + 2 : 0.5) * 10) / 10);

  return (
    <div className="bg-amber-950/15 border border-amber-800/40 rounded-2xl p-4 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-200">Diễn xuất của {actor.name ?? actor.id}</span>
          <span className="flex gap-2">
            <label className="flex items-center gap-1 text-[11px] text-neutral-300">
              <input type="checkbox" checked={actor.idle === "still"} onChange={(e) => onChangeActor({ idle: e.target.checked ? "still" : undefined })} />
              Đứng im như tượng
            </label>
            <select className={box} title="Cảm xúc lúc mở cảnh" value={actor.mood ?? ""} onChange={(e) => onChangeActor({ mood: (e.target.value || undefined) as MoodId | undefined })}>
              <option value="">Cảm xúc theo khuôn mặt</option>
              {MOOD_IDS.map((id) => <option key={id} value={id}>{MOODS[id].name}</option>)}
            </select>
            <button type="button" className={add} onClick={() => setActions([...actions, { do: "look_around", atSec: lastAt(actions) }])}><Plus className="w-3 h-3" />Thêm động tác</button>
          </span>
        </div>
        {!actor.actions && <p className="text-[11px] text-neutral-400">Chưa có động tác nào, nên công cụ tự cho nhân vật vài cử động nhỏ. Thêm động tác để tự chỉ đạo.</p>}
        {autoCount > 0 && (
          <p className="text-[11px] text-cyan-200 flex flex-wrap items-center gap-2 m-0">
            Cảnh này có {autoCount} chỗ công cụ tự bù vì JSON thiếu.
            <button type="button" className="underline" onClick={() => onChangeScene(stripAuto(scene))}>Bỏ hết, về đúng JSON</button>
          </p>
        )}
        {placement.map((n, i) => <p key={i} className={`text-[11px] m-0 ${n.miss ? "text-red-300" : "text-neutral-400"}`}>Lúc {n.atSec.toFixed(1)} giây, {n.text}.</p>)}
        {actions.map((a, i) => (
          <div key={i} className={row}>
            {a.auto && badge}
            <select className={box} value={a.do} onChange={(e) => {
              const id = e.target.value as ActorActionId;
              const { toSlot, toOffsetX, ...rest } = a;
              const next: ActorAction = MOVES[id] ? { ...rest, do: id, toSlot: toSlot ?? "center", toOffsetX: toOffsetX ?? 0 } : { ...rest, do: id };
              setActions(actions.map((x, k) => (k === i ? next : x)));
            }}>
              {ACTION_IDS.map((id) => <option key={id} value={id}>{actionName(id)}</option>)}
            </select>
            <Seconds label="lúc" value={a.atSec} max={duration} onChange={(v) => patchAction(i, { atSec: v ?? 0 })} />
            <Seconds label="kéo dài" value={a.lastsSec} max={duration} placeholder="tự động" onChange={(v) => patchAction(i, { lastsSec: v || undefined })} />
            {MOVES[a.do] && (
              <>
                <select className={box} value={a.toSlot ?? "center"} onChange={(e) => patchAction(i, { toSlot: e.target.value as SlotId })}>
                  {Object.values(GROUND_SLOTS).map((s) => <option key={s.id} value={s.id}>tới {s.id}</option>)}
                </select>
                <input type="number" step={10} title="Lệch ngang" value={a.toOffsetX ?? 0} className={`${box} w-16 font-mono`} onChange={(e) => patchAction(i, { toOffsetX: parseFloat(e.target.value) || 0 })} />
              </>
            )}
            <select className={box} value={a.facing ?? ""} onChange={(e) => patchAction(i, { facing: (e.target.value || undefined) as FacingDirection | undefined })}>
              <option value="">Hướng giữ nguyên</option>
              <option value="left">Quay sang trái</option>
              <option value="right">Quay sang phải</option>
            </select>
            <select className={box} title="Cảm xúc từ lúc này" value={a.mood ?? ""} onChange={(e) => patchAction(i, { mood: (e.target.value || undefined) as MoodId | undefined })}>
              <option value="">Nét mặt giữ nguyên</option>
              {MOOD_IDS.map((id) => <option key={id} value={id}>{MOODS[id].name}</option>)}
            </select>
            {!MOVES[a.do] && (
              <select className={box} title="Nhìn vào, chạm vào" value={a.on ?? ""} onChange={(e) => patchAction(i, { on: e.target.value || undefined })}>
                <option value="">Tự tìm món cần chạm</option>
                <option value="none">Không chạm vào đâu</option>
                {a.do === "put_down" && <option value="ground">Xuống sàn, xuống đất</option>}
                {targets.filter(([id]) => id !== actor.id).map(([id, name], k) => <option key={`${id}-${k}`} value={id}>vào {name}</option>)}
              </select>
            )}
            {tools(a.atSec, () => setActions(actions.length > 1 ? actions.filter((_, k) => k !== i) : undefined))}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 pt-3 border-t border-amber-900/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-200">Sự kiện giữa cảnh (đèn, màn hình, cửa, đồ vật)</span>
          <button type="button" className={add} onClick={() => setEvents([...events, { do: "flicker", atSec: lastAt(events) }])}><Plus className="w-3 h-3" />Thêm sự kiện</button>
        </div>
        {events.map((ev, i) => (
          <div key={i} className={row}>
            {ev.auto && badge}
            <select className={box} value={ev.do} onChange={(e) => {
              const id = e.target.value as SceneEventId;
              patchEvent(i, { do: id, target: ROOM_EVENTS.includes(id) ? ev.target : ev.target ?? targets[0]?.[0], state: id === "screen" ? ev.state ?? "static" : undefined });
            }}>
              {EVENT_IDS.map((id) => <option key={id} value={id}>{EVENT_NAMES[id]}</option>)}
            </select>
            <select className={box} value={ev.target ?? ""} onChange={(e) => patchEvent(i, { target: e.target.value || undefined })}>
              {ROOM_EVENTS.includes(ev.do) && <option value="">Cả căn phòng</option>}
              {targets.map(([id, name], k) => <option key={`${id}-${k}`} value={id}>{name}</option>)}
            </select>
            {ev.do === "screen" && (
              <select className={box} value={ev.state ?? "static"} onChange={(e) => patchEvent(i, { state: e.target.value as ScreenState })}>
                {Object.entries(SCREEN_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            )}
            <Seconds label="lúc" value={ev.atSec} max={duration} onChange={(v) => patchEvent(i, { atSec: v ?? 0 })} />
            <Seconds label="kéo dài" value={ev.lastsSec} max={duration} placeholder="tự động" onChange={(v) => patchEvent(i, { lastsSec: v || undefined })} />
            {ev.do === "move" && (
              <>
                <input type="number" step={10} title="Dịch ngang" value={ev.toOffsetX ?? 0} className={`${box} w-16 font-mono`} onChange={(e) => patchEvent(i, { toOffsetX: parseFloat(e.target.value) || 0 })} />
                <input type="number" step={10} title="Dịch dọc" value={ev.toOffsetY ?? 0} className={`${box} w-16 font-mono`} onChange={(e) => patchEvent(i, { toOffsetY: parseFloat(e.target.value) || 0 })} />
              </>
            )}
            {tools(ev.atSec, () => setEvents(events.filter((_, k) => k !== i)))}
          </div>
        ))}
      </div>
    </div>
  );
};
