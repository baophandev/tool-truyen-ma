import React, { useEffect, useMemo, useState } from "react";
import type { ActorConfig, DirectorSceneScript } from "../../engine/types";
import { resolveSceneMusic } from "../../engine/AudioSynthesizer";
import { HEAD_ITEM_CATALOG, SHOULDER_ITEM_CATALOG } from "../../engine/graphics/BodySocketItems";
import { HELD_ITEM_CATALOG } from "../../engine/graphics/HandheldItems";
import { getDefaultCostumeForBase } from "../../engine/layoutRouter";
import { KEY_LIGHT_NAMES, PLACES, TONES, VALID_KEY_LIGHTS, VALID_PLACES, VALID_TONES } from "../../engine/places";
import { ACCENT_COLOR_CATALOG } from "../../engine/silhouette/style";
import { COSTUME_OPTIONS, FACE_OPTIONS, SHAKE_OPTIONS, shortLabel, SKY_OPTIONS, WEATHER_OPTIONS, type Option } from "../assetOptions";
import { MUSIC_LABELS } from "../SceneSoundPanel";
import { nameOfActor, shotsOf, withShots } from "./edits";
import { button, Note, Pick, type Choice } from "./ui";

type Scene = DirectorSceneScript;
interface Job {
  id: string;
  name: string;
  options: Choice[];
  /** Giá trị đang có. undefined: cảnh này không có gì để đổi */
  read: (scene: Scene) => string | undefined;
  write: (scene: Scene, value: string) => Scene;
}
const short = <T extends string>(options: Option<T>[]): Choice[] => options.map(([id, label]) => [id, shortLabel(label)]);
const catalog = (list: { id: string; name: string }[]): Choice[] => list.map((x) => [x.id, x.name]);
const empty = (v: string) => (v || undefined) as never;

const ROOM: Job[] = [
  { id: "key_light", name: "Ánh sáng trong phòng", options: [["", "Tự chọn theo nơi chốn"], ...VALID_KEY_LIGHTS.map((id): Choice => [id, KEY_LIGHT_NAMES[id]])], read: (s) => s.lighting.key_light ?? "", write: (s, v) => ({ ...s, lighting: { ...s.lighting, key_light: empty(v) } }) },
  { id: "key_side", name: "Sáng từ bên", options: [["", "Tự chọn bên trống"], ["left", "Trái"], ["right", "Phải"]], read: (s) => s.lighting.key_side ?? "", write: (s, v) => ({ ...s, lighting: { ...s.lighting, key_side: empty(v) } }) },
  { id: "tone", name: "Tông màu", options: [["", "Theo bầu trời"], ...VALID_TONES.map((id): Choice => [id, TONES[id].name])], read: (s) => s.tone ?? "", write: (s, v) => ({ ...s, tone: empty(v) }) },
  { id: "sky", name: "Bầu trời", options: short(SKY_OPTIONS), read: (s) => s.lighting.sky_preset, write: (s, v) => ({ ...s, lighting: { ...s.lighting, sky_preset: v as never } }) },
  { id: "weather", name: "Thời tiết", options: short(WEATHER_OPTIONS), read: (s) => s.lighting.weather ?? s.weather ?? "none", write: (s, v) => ({ ...s, weather: v as never, lighting: { ...s.lighting, weather: v as never } }) },
  { id: "place", name: "Nơi chốn", options: [["", "Tự chọn"], ...VALID_PLACES.map((id): Choice => [id, PLACES[id].name])], read: (s) => s.place ?? "", write: (s, v) => ({ ...s, place: empty(v) }) },
  { id: "music", name: "Nhạc nền", options: Object.entries(MUSIC_LABELS).map(([id, label]): Choice => [id, shortLabel(label)]), read: (s) => resolveSceneMusic(s).music, write: (s, v) => ({ ...s, audio: { ...s.audio, music: v, music_volume: resolveSceneMusic(s).volume } as Scene["audio"] }) },
  {
    id: "shake", name: "Rung máy", options: short(SHAKE_OPTIONS),
    read: (s) => { const all = new Set(shotsOf(s).map((k) => k.shake ?? "none")); return all.size === 1 ? [...all][0] : "mixed"; },
    write: (s, v) => { const next = withShots(s, shotsOf(s).map((k) => ({ ...k, shake: v as never }))); return { ...next, camera: { ...next.camera, shake: v as never } }; },
  },
];
const wear = <K extends keyof ActorConfig>(id: string, field: K, name: string, options: Choice[], fallback: (a: ActorConfig) => string): Job => ({
  id: `${id}/${field}`, name, options,
  read: (s) => { const a = s.actors.find((x) => x.id === id); return a && String(a[field] ?? fallback(a)); },
  write: (s, v) => ({ ...s, actors: s.actors.map((a) => (a.id === id ? { ...a, [field]: v } : a)) }),
});
const jobsFor = (actor: ActorConfig): Job[] => [
  wear(actor.id, "costume", "Quần áo", short(COSTUME_OPTIONS), (a) => getDefaultCostumeForBase(a.base)),
  wear(actor.id, "accentColor", "Màu nhận dạng", catalog(ACCENT_COLOR_CATALOG), () => "none"),
  wear(actor.id, "face", "Khuôn mặt, tóc", short(FACE_OPTIONS), () => ""),
  wear(actor.id, "headItem", "Đồ trên đầu", catalog(HEAD_ITEM_CATALOG), () => "none"),
  wear(actor.id, "shoulderItem", "Đồ trên vai", catalog(SHOULDER_ITEM_CATALOG), () => "none"),
  wear(actor.id, "heldItem", "Đồ cầm lúc mở cảnh", catalog(HELD_ITEM_CATALOG), () => "none"),
];

interface Props {
  scenes: Scene[];
  current: number;
  picture: (scene: Scene) => string | undefined;
  onSelectScene: (index: number) => void;
  /** Cho hình lớn xem trước cảnh đang mở sau khi đổi */
  onPreview: (scene: Scene | null) => void;
  onApply: (change: (scenes: Scene[]) => Scene[], label: string) => void;
}

/** Đổi một thứ ở nhiều cảnh cùng lúc, thấy trước cảnh nào sẽ đổi */
export const ManyPanel: React.FC<Props> = ({ scenes, current, picture, onSelectScene, onPreview, onApply }) => {
  const cast = useMemo(() => [...new Map(scenes.flatMap((s) => s.actors).map((a) => [a.id, a])).values()], [scenes]);
  const [who, setWho] = useState(() => scenes[current].actors[0]?.id ?? cast[0]?.id ?? "");
  const person = cast.find((a) => a.id === who);
  const jobs = person ? jobsFor(person) : ROOM;
  const [jobId, setJobId] = useState("");
  const job = jobs.find((j) => j.id === jobId) ?? jobs[0];
  const [value, setValue] = useState<string | null>(null);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [done, setDone] = useState("");

  const labelOf = (v: string) => (v === "mixed" ? "Mỗi góc một kiểu" : job.options.find(([id]) => id === v)?.[1] ?? v);
  const now = job.read(scenes[current]);
  const target = value ?? now ?? job.options[0][0];
  const rows = scenes.map((scene, index) => ({ scene, index, had: job.read(scene) })).filter((r): r is typeof r & { had: string } => r.had !== undefined);
  const open = rows.filter((r) => r.had !== target);
  const chosen = open.filter((r) => !off.has(r.scene.scene_id));

  const here = chosen.find((r) => r.index === current)?.scene;
  const preview = useMemo(() => (here ? job.write(here, target) : null), [here, target, who, job.id]);
  useEffect(() => { onPreview(preview); }, [preview, onPreview]);
  useEffect(() => () => onPreview(null), [onPreview]);

  const pickJob = (id: string) => { setJobId(id); setValue(null); setOff(new Set()); setDone(""); };
  const apply = () => {
    const ids = new Set(chosen.map((r) => r.scene.scene_id));
    const label = `Đã đổi ${job.name.toLowerCase()}${person ? ` của ${nameOfActor(person)}` : ""} ở ${ids.size} cảnh`;
    onApply((list) => list.map((s) => (ids.has(s.scene_id) ? job.write(s, target) : s)), label);
    setDone(`${label}. Bấm Hoàn tác một lần là trả lại hết.`);
  };

  return (
    <>
      <Pick name="Đổi của ai" value={person ? who : ""} options={[...cast.map((a): Choice => [a.id, nameOfActor(a)]), ["", "Cảnh, ánh sáng, nhạc"]]} onPick={(v) => { setWho(v); pickJob(""); }} />
      <Pick name="Đổi thứ gì" value={job.id} options={jobs.map((j): Choice => [j.id, j.name])} onPick={pickJob} />
      <Pick name="Thành" value={target} options={job.options} onPick={(v) => { setValue(v); setDone(""); }} />
      {done && <p role="status" className="m-0 text-[13px] text-emerald-300">{done}</p>}
      <button type="button" disabled={!chosen.length} onClick={apply} className="min-h-10 rounded-lg bg-[#3a9be8] hover:bg-[#5cb0f0] text-[#06121c] font-semibold disabled:opacity-40">
        {chosen.length ? `Đổi ${chosen.length} cảnh` : "Chưa có cảnh nào để đổi"}
      </button>
      {open.length > 1 && (
        <div className="flex gap-2">
          <button type="button" className={`${button} flex-1`} onClick={() => setOff(new Set())}>Chọn hết</button>
          <button type="button" className={`${button} flex-1`} onClick={() => setOff(new Set(open.map((r) => r.scene.scene_id)))}>Bỏ chọn hết</button>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        {rows.map(({ scene, index, had }) => {
          const already = had === target;
          const src = picture(scene);
          return (
            <div key={scene.scene_id} className={`flex items-center gap-2 p-1 rounded-lg border ${index === current ? "border-[#3a9be8]" : "border-transparent"} ${already ? "opacity-55" : ""}`}>
              <input
                type="checkbox" className="w-4 h-4 accent-[#3a9be8]" aria-label={`Đổi cảnh ${index + 1}`} disabled={already} checked={!already && !off.has(scene.scene_id)}
                onChange={(e) => { const next = new Set(off); if (e.target.checked) next.delete(scene.scene_id); else next.add(scene.scene_id); setOff(next); }}
              />
              <button type="button" onClick={() => onSelectScene(index)} title="Xem cảnh này" className="flex-1 min-w-0 flex items-center gap-2 text-left hover:bg-[#262c30] rounded-md">
                {src ? <img src={src} alt="" className="w-16 aspect-video rounded shrink-0" /> : <span className="w-16 aspect-video rounded bg-[#22282b] shrink-0" />}
                <span className="min-w-0 text-[13px] leading-tight"><b>Cảnh {index + 1}</b><span className="block truncate text-[#b3bdc2]" title={labelOf(had)}>{already ? "Đã đúng như vậy" : `Đang là: ${labelOf(had)}`}</span></span>
              </button>
            </div>
          );
        })}
      </div>
      {!rows.length && <Note>Không có cảnh nào có thứ này.</Note>}
    </>
  );
};
