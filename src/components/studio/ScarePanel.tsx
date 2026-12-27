import React, { useEffect, useMemo, useState } from "react";
import { Play } from "lucide-react";
import type { DirectorSceneScript } from "../../engine/types";
import { Look } from "./Look";
import { ActorPicture, ScenePicture, TargetPicture } from "./pictures";
import { addScare, GHOSTS, SCARE_IDS, SCARES, scareSpan, thingsFor, whyNotScare, type ScareId } from "./scares";
import { assetIn, lengthOf, nameOfActor, targetsIn, tenth, type Change } from "./edits";
import { button, Note, Notice, Num, Pick, primary, type Choice } from "./ui";

interface Props {
  scenes: DirectorSceneScript[];
  current: number;
  /** Giây đang xem lúc mở bảng */
  time: number;
  /** Cho hình lớn hiện bản xem trước */
  onPreview: (scene: DirectorSceneScript | null) => void;
  /** Chạy thử từ giây này tới giây kia, hoặc đứng ở một giây */
  onWatch: (from: number, until: number) => void;
  onSeek: (time: number) => void;
  onApply: Change;
  onDone: () => void;
}

/** Màn dọa xếp sẵn: chọn mẫu, chọn ma, chọn người, xem thử rồi dùng */
export const ScarePanel: React.FC<Props> = ({ scenes, current, time, onPreview, onWatch, onSeek, onApply, onDone }) => {
  const scene = scenes[current];
  const [id, setId] = useState<ScareId>(() => SCARE_IDS.find((s) => !whyNotScare(scene, s)) ?? SCARE_IDS[0]);
  const [ghostId, setGhostId] = useState(GHOSTS[0].id);
  const [victimId, setVictimId] = useState(scene.actors[0]?.id ?? "");
  const [thingId, setThingId] = useState("");
  const [at, setAt] = useState(() => tenth(Math.max(0, time <= 1 ? 0 : time)));
  const scare = SCARES[id];
  /** Ma có sẵn, rồi tới người trong phim chưa có mặt ở cảnh này */
  const cast = useMemo(() => {
    const known = new Set([...GHOSTS, ...scene.actors].map((a) => a.id));
    return [...GHOSTS, ...[...new Map(scenes.flatMap((s) => s.actors).map((a) => [a.id, a])).values()].filter((a) => !known.has(a.id))];
  }, [scenes, scene]);
  const people = scene.actors.filter((a) => a.id !== ghostId);
  const things = thingsFor(scene, id);
  const thing = things.includes(thingId) ? thingId : things[0];
  const no = whyNotScare(scene, id);
  const make = (scareId: ScareId) => addScare(scene, { id: scareId, ghost: cast.find((a) => a.id === ghostId) ?? GHOSTS[0], victimId: people.some((a) => a.id === victimId) ? victimId : people[0]?.id, thingId: thing, at });
  const made = useMemo(() => make(id), [scene, id, ghostId, victimId, thing, at, cast]); // eslint-disable-line react-hooks/exhaustive-deps
  const span = scareSpan(scene, { id, at });

  useEffect(() => {
    onPreview(made);
    if (made) onSeek(span.peak);
  }, [made]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onPreview(null), [onPreview]);

  const sample = (scareId: string) => {
    const s = scareId as ScareId;
    const next = make(s);
    return next ? <ScenePicture scene={next} at={scareSpan(scene, { id: s, at }).peak} /> : <span className="block w-full h-full bg-well p-2 text-xs text-ink2">{whyNotScare(scene, s)}</span>;
  };
  return (
    <>
      <Look name="Mẫu" title="Chọn một mẫu cảnh ma" shape="wide" bare idOf={() => ""} value={id} options={SCARE_IDS.map((s): Choice => [s, SCARES[s].name])} picture={sample} onPick={(v) => setId(v as ScareId)} />
      <Note>{scare.tells}</Note>
      {no ? <Notice tone="warn">{no}</Notice> : (
        <>
          {scare.ghost && <Look name="Ai là ma" shape="tall" idOf={() => ""} value={ghostId} options={cast.map((a): Choice => [a.id, nameOfActor(a)])} picture={(g) => <ActorPicture actor={cast.find((a) => a.id === g) ?? GHOSTS[0]} />} onPick={setGhostId} />}
          {people.length > 0 && <Pick name="Ai bị dọa" value={people.some((a) => a.id === victimId) ? victimId : people[0].id} options={people.map((a): Choice => [a.id, nameOfActor(a)])} onPick={setVictimId} />}
          {scare.thing && <Look name={scare.thing === "door" ? "Cánh cửa nào" : "Món đồ nào"} idOf={(t) => assetIn(scene, t)} value={thing} options={targetsIn(scene).filter(([t]) => things.includes(t))} picture={(t) => <TargetPicture scene={scene} id={t} />} onPick={setThingId} />}
          <Num name="Bắt đầu ở giây" value={span.from} min={0} max={lengthOf(scene)} onSet={(v) => setAt(v!)} />
          <Note>Màn này chạy từ giây {tenth(span.from).toLocaleString("vi-VN")} đến giây {tenth(span.until).toLocaleString("vi-VN")}. Trong lúc đó góc máy{people.length > 0 ? " và động tác của người bị dọa" : ""} đổi theo mẫu, lời kể giữ nguyên.</Note>
          <button type="button" className={button} onClick={() => onWatch(Math.max(0, span.from - 0.3), Math.min(lengthOf(scene) - 0.02, span.until))}><Play className="w-4 h-4" />Xem thử</button>
          <button type="button" className={primary} disabled={!made} onClick={() => { onApply(made!, `Đã dùng mẫu: ${scare.name.toLowerCase()}`); onDone(); }}>Dùng mẫu này</button>
          <Note>Dùng xong thì từng phần nằm trên dòng thời gian, kéo và sửa như thường. Bấm Hoàn tác một lần là bỏ cả màn.</Note>
        </>
      )}
    </>
  );
};
