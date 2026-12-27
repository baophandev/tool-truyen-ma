import React, { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Scissors, Volume2 } from "lucide-react";
import type { DirectorSceneScript } from "../../engine/types";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { MIN_HALF_SEC, nearestCut, splitScene, splitWords } from "../../engine/splitScene";
import { getCachedVoiceEntry, voiceCutFor, voicePauses, VOICE_LEAD_IN_SEC } from "../../engine/ttsService";
import { wordTimes } from "../../engine/speechTiming";
import { lengthOf, seconds } from "./edits";
import { button, Note, Notice, primary } from "./ui";

/** Cắt ở đâu: giây của cảnh, mấy chữ ở lại cảnh trước, và giây trong giọng đọc nếu cảnh có giọng */
export interface Cut { at: number; words: number; voiceAt?: number }
/** Cắt cảnh, có `files` thì chèn vào giữa hai nửa. Lỗi thì ném ra để bảng báo lại */
export type SplitScene = (sceneId: string, cut: Cut, files: File[]) => Promise<void>;

interface Props {
  scene: DirectorSceneScript;
  /** Số thứ tự để đọc, bắt đầu từ 1 */
  number: number;
  time: number;
  onSeek: (time: number) => void;
  onSplit: SplitScene;
  onDone: () => void;
}
/** Nghe thử mỗi bên chỗ cắt bấy nhiêu giây */
const LISTEN = 2;

export const SplitPanel: React.FC<Props> = ({ scene, number, time, onSeek, onSplit, onDone }) => {
  const picker = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /** Chỗ cắt người dùng tự chọn. Tua sang giây khác thì tính lại theo giây đó */
  const [chosen, setChosen] = useState<Cut | null>(null);
  const voice = getCachedVoiceEntry(scene);
  const words = useMemo(() => wordTimes(scene.dialogue ?? "", lengthOf(scene)), [scene]);
  const pauses = useMemo(() => voicePauses(scene), [scene]);
  useEffect(() => () => soundEngine.stopAudition(), []);

  /** Cảnh mới bắt đầu từ chữ thứ `count`. Có giọng thì cắt đúng quãng nghỉ trước chữ đó */
  const cutBefore = (count: number, at: number): Cut => {
    const [before, after] = splitWords(scene.dialogue ?? "", count);
    if (!voice) return { words: count, at };
    const wanted = at - VOICE_LEAD_IN_SEC;
    const pause = pauses.reduce<number | undefined>((best, p) => (best === undefined || Math.abs(p.at - wanted) < Math.abs(best - wanted) ? p.at : best), undefined);
    const voiceAt = voiceCutFor(scene, before, after) ?? pause ?? voice.durationSec / 2;
    return { words: count, voiceAt, at: voiceAt + VOICE_LEAD_IN_SEC };
  };
  const nearest = nearestCut(scene, time, !voice);
  const auto = useMemo(() => cutBefore(nearest.words, time), [scene, nearest.words, voice ? 0 : time]); // eslint-disable-line react-hooks/exhaustive-deps
  const cut = chosen && Math.abs(chosen.at - time) < 0.03 ? chosen : auto;
  const choose = (next: Cut) => { setChosen(next); onSeek(next.at); };
  const fits = useMemo(() => splitScene(scene, cut.at, cut.words, "thu") !== null, [scene, cut.at, cut.words]);
  // Mở bảng lên mà đang đứng sát đầu cảnh thì gợi ý cắt ở giữa
  useEffect(() => { if (!fits) onSeek(lengthOf(scene) / 2); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const nudge = (step: -1 | 1) => {
    const next = step < 0 ? pauses.filter((p) => p.at < cut.voiceAt! - 0.03).at(-1) : pauses.find((p) => p.at > cut.voiceAt! + 0.03);
    return next && (() => choose({ ...cut, voiceAt: next.at, at: next.at + VOICE_LEAD_IN_SEC }));
  };

  const run = async (files: File[]) => {
    setBusy(true);
    setProblem("");
    soundEngine.stopAudition();
    try {
      await onSplit(scene.scene_id, cut, files);
      onDone();
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };
  let seen = -1;
  return (
    <>
      <Note>Kéo thanh thời gian tới chỗ muốn cắt. Cảnh sau mở ra đúng như hình cảnh trước vừa dừng.</Note>
      <p className="m-0 text-base font-semibold" role="status">Cắt ở giây {cut.at.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}: {seconds(cut.at)} và {seconds(lengthOf(scene) - cut.at)}</p>
      {words.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <Note>Phần tô màu sang cảnh mới. Bấm vào chữ nào thì cảnh mới bắt đầu từ chữ đó.</Note>
          <p className="m-0 rounded-lg bg-well border border-edge p-2.5 text-[15px] leading-7">
            {(scene.dialogue ?? "").split(/(\s+)/).map((piece, i) => {
              if (!/[\p{L}\p{N}]/u.test(piece)) return <React.Fragment key={i}>{piece}</React.Fragment>;
              const index = ++seen;
              const later = index >= cut.words;
              return <button key={i} type="button" disabled={!index} data-word={index} onClick={() => choose(cutBefore(index, words[index].at))} className={`rounded px-0.5 ${later ? "bg-picked text-ink" : "text-ink2"} ${index ? "hover:underline" : ""} ${index === cut.words ? "border-l-2 border-warn" : ""}`}>{piece}</button>;
            })}
          </p>
        </section>
      )}
      {voice && cut.voiceAt !== undefined && (
        <section className="flex flex-col gap-2">
          <Note>Giọng đọc cũng được cắt ở đây. Nghe thử hai bên, nếu lẹm chữ thì dời sớm hoặc muộn hơn.</Note>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={button} onClick={() => { const from = Math.max(0, cut.voiceAt! - LISTEN); void soundEngine.audition(voice.buffer, { from, lasts: cut.voiceAt! - from }); }}><Volume2 className="w-4 h-4" />Cuối cảnh trước</button>
            <button type="button" className={button} onClick={() => void soundEngine.audition(voice.buffer, { from: cut.voiceAt!, lasts: Math.min(LISTEN, voice.durationSec - cut.voiceAt!) })}><Volume2 className="w-4 h-4" />Đầu cảnh sau</button>
            <button type="button" className={button} disabled={!nudge(-1)} onClick={() => nudge(-1)?.()}>Cắt sớm hơn</button>
            <button type="button" className={button} disabled={!nudge(1)} onClick={() => nudge(1)?.()}>Cắt muộn hơn</button>
          </div>
        </section>
      )}
      {!fits && <Notice tone="warn">Chỗ này sát đầu hoặc cuối cảnh quá. Mỗi nửa phải dài ít nhất {MIN_HALF_SEC} giây.</Notice>}
      {problem && <Notice tone="danger">{problem}</Notice>}
      {busy && <Notice tone="good">Đang đọc file. Video dài có thể mất vài giây.</Notice>}
      <button type="button" className={primary} disabled={!fits || busy} onClick={() => void run([])}><Scissors className="w-4 h-4" />Cắt thành cảnh {number} và {number + 1}</button>
      <input ref={picker} type="file" multiple accept="video/*,image/*,.mkv" aria-label="Chọn video, ảnh chèn vào giữa" className="hidden" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void run(files); }} />
      <button type="button" className={button} disabled={!fits || busy} onClick={() => picker.current!.click()}><ImagePlus className="w-4 h-4" />Cắt rồi chèn video, ảnh vào giữa</button>
      <Note>Bấm Hoàn tác một lần là hai nửa nhập lại như cũ, giọng đọc cũng vậy.</Note>
    </>
  );
};
