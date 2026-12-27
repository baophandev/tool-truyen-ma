import React, { useRef, useState } from "react";
import { ImagePlus, Replace, Scissors, Undo2 } from "lucide-react";
import type { DirectorSceneScript, FootageConfig } from "../../engine/types";
import { longestClip, MIN_CLIP_SEC, trimClip } from "../../engine/footage";
import { setSceneDuration } from "../../engine/sceneEdits";
import { getCachedVoiceEntry } from "../../engine/ttsService";
import { lengthOf, seconds, type Change } from "./edits";
import { button, Field, Heading, Note, Notice, Num, primary, Segments, Text } from "./ui";

/** Nhận file người dùng chọn. Lỗi thì ném ra để bảng báo lại */
export type TakeFootage = (sceneId: string, files: File[], how: "insert" | "replace") => Promise<void>;

interface Props {
  scene: DirectorSceneScript;
  /** Số thứ tự để đọc, bắt đầu từ 1 */
  number: number;
  onTake: TakeFootage;
  onChange: Change;
  /** Mở bảng cắt cảnh, để chèn vào giữa cảnh này */
  onSplit: () => void;
  sceneTools: React.ReactNode;
}

/** Chèn video, ảnh của người dùng thành đoạn mới, hoặc thay hình của cảnh đang mở */
export const FootagePanel: React.FC<Props> = ({ scene, number, onTake, onChange, onSplit, sceneTools }) => {
  const picker = useRef<HTMLInputElement | null>(null);
  const how = useRef<"insert" | "replace">("insert");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const clip = scene.footage;
  const length = lengthOf(scene);

  const choose = (next: "insert" | "replace") => {
    how.current = next;
    picker.current!.multiple = next === "insert";
    picker.current!.click();
  };
  const take = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setProblem("");
    try {
      await onTake(scene.scene_id, files, how.current);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  const patch = (change: Partial<FootageConfig>, label: string) => onChange({ ...scene, footage: { ...clip!, ...change } }, label);

  const status = (
    <>
      <input ref={picker} type="file" accept="video/*,image/*,.mkv" className="hidden" onChange={take} />
      {busy && <Notice tone="good">Đang đọc file. Video dài có thể mất vài giây.</Notice>}
      {problem && <Notice tone="danger">{problem}</Notice>}
    </>
  );
  const insert = (
    <section className="flex flex-col gap-2">
      <Heading>Chèn thêm sau cảnh {number}</Heading>
      <Note>Thành một đoạn mới, dùng tiếng có sẵn trong video. Ảnh thì hiện 5 giây và không có tiếng, đổi độ dài được.</Note>
      <button type="button" className={clip ? button : primary} disabled={busy} onClick={() => choose("insert")}><ImagePlus className="w-4 h-4" />Chèn video, ảnh</button>
      <button type="button" className={button} disabled={busy} onClick={onSplit}><Scissors className="w-4 h-4" />Chèn vào giữa cảnh {number}</button>
    </section>
  );

  if (!clip) {
    return (
      <>
        {status}
        {insert}
        <section className="border-t border-line pt-3.5 flex flex-col gap-2">
          <Heading>Thay hình cảnh {number}</Heading>
          <Note>Cảnh vẫn dài {seconds(length)}. Chọn file xong thì chọn giữ tiếng đang có của cảnh hoặc tắt tiếng.</Note>
          <button type="button" className={button} disabled={busy} onClick={() => choose("replace")}><Replace className="w-4 h-4" />Thay bằng video, ảnh</button>
        </section>
      </>
    );
  }

  const start = clip.startSec ?? 0;
  const left = (clip.lengthSec ?? 0) - start;
  const isVideo = clip.kind === "video";
  const freeLength = clip.sound === "mute" || !getCachedVoiceEntry(scene);
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-xl leading-tight font-semibold">{clip.inserted ? "Đoạn chèn" : `Hình thay cho cảnh ${number}`}</h1>
        <Note><span className="break-words">{clip.name}{isVideo && `, dài ${seconds(clip.lengthSec ?? 0)}`}</span></Note>
      </div>
      {status}
      {!clip.inserted && (
        <Field name="Tiếng của đoạn này">
          <Segments label="Tiếng của đoạn này" value={clip.sound} options={[["scene", "Giữ tiếng của cảnh"], ["mute", "Tắt tiếng"]]} onPick={(sound) => patch({ sound }, sound === "mute" ? `Đã tắt tiếng cảnh ${number}` : `Giữ tiếng của cảnh ${number}`)} />
        </Field>
      )}
      {!clip.inserted && <Note>{clip.sound === "mute" ? "Đoạn này im lặng, không có lời kể, nhạc và phụ đề." : "Giọng đọc, nhạc, tiếng động và phụ đề của cảnh giữ nguyên."}{isVideo && " Tiếng trong video của bạn không được dùng."}</Note>}
      {clip.inserted && isVideo && !clip.hasSound && <Notice tone="warn">Không đọc được tiếng trong video này nên đoạn chèn sẽ im lặng.</Notice>}
      <Field name="Khi hình không vừa khung">
        <Segments label="Khi hình không vừa khung" value={clip.fit} options={[["contain", "Giữ đủ hình"], ["cover", "Phủ kín, cắt mép"]]} onPick={(fit) => patch({ fit }, "Đã đổi cách đặt hình")} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {isVideo && <Num name="Bắt đầu từ giây" value={start} min={0} max={Math.max(0, (clip.lengthSec ?? 0) - MIN_CLIP_SEC)} step={0.5} onSet={(n) => (clip.inserted ? onChange(trimClip(scene, n!, length), "Đã cắt đoạn chèn") : patch({ startSec: n! }, "Đã đổi chỗ bắt đầu của video"))} />}
        {clip.inserted
          ? <Num name="Dài bao nhiêu giây" value={length} min={MIN_CLIP_SEC} max={longestClip(clip)} step={0.5} onSet={(n) => onChange(trimClip(scene, start, n!), "Đã đổi độ dài đoạn chèn")} />
          : freeLength && <Num name="Dài bao nhiêu giây" value={length} min={1} max={60} step={0.5} onSet={(n) => onChange(setSceneDuration(scene, n!), "Đã đổi độ dài cảnh")} />}
      </div>
      {!clip.inserted && isVideo && left < length - 0.05 && <Notice tone="warn">Video ngắn hơn cảnh {seconds(length - left)}. Hết video thì hình cuối đứng yên tới hết cảnh.</Notice>}
      {!clip.inserted && isVideo && left > length + 0.05 && <Note>Cảnh chỉ dài {seconds(length)} nên phần sau của video không hiện.</Note>}
      {!clip.inserted && scene.chapterTitle?.trim() && <Note>Tên hồi "{scene.chapterTitle.trim()}" không hiện trên hình của bạn.</Note>}
      {clip.inserted && <Text name="Tên đoạn" value={scene.title ?? ""} onSet={(title) => onChange({ ...scene, title }, "Đã đổi tên đoạn chèn")} />}
      <button type="button" className={button} disabled={busy} onClick={() => choose("replace")}><Replace className="w-4 h-4" />Đổi file khác</button>
      {!clip.inserted && <button type="button" className={button} onClick={() => onChange({ ...scene, footage: undefined }, `Đã lấy lại hình vẽ cảnh ${number}`)}><Undo2 className="w-4 h-4" />Bỏ, dùng lại hình vẽ</button>}
      <div className="border-t border-line pt-3.5">{insert}</div>
      <div className="border-t border-line pt-3.5">{sceneTools}</div>
    </>
  );
};
