import React, { useEffect, useMemo, useState } from "react";
import type { DirectorSceneScript } from "../../engine/types";
import { differences, readRewrite, rewritePrompt } from "../../engine/sceneRewrite";
import { getCachedVoiceEntry, rescaleSceneToVoiceDuration } from "../../engine/ttsService";
import { nameOfActor } from "./edits";
import { button, Note, Text } from "./ui";

interface Props {
  scenes: DirectorSceneScript[];
  current: number;
  /** Điều muốn sửa, soạn sẵn từ danh sách cần xem lại */
  wish: string;
  onWish: (wish: string) => void;
  onPreview: (scene: DirectorSceneScript | null) => void;
  onAccept: (scene: DirectorSceneScript, label: string) => void;
}

/** Nhờ Gemini sửa đúng cảnh đang mở: chép lời nhắc đi, dán câu trả lời về, so trước với sau rồi mới nhận */
export const GeminiPanel: React.FC<Props> = ({ scenes, current, wish, onWish, onPreview, onAccept }) => {
  const scene = scenes[current];
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  const [reply, setReply] = useState("");
  const [after, setAfter] = useState(true);
  const voice = getCachedVoiceEntry(scene);

  const result = useMemo(() => {
    if (!reply.trim()) return null;
    const read = readRewrite(reply, scene);
    // Có giọng rồi thì giờ trong cảnh phải khớp với giọng, bất kể Gemini ghi bao nhiêu giây
    if (read.scene && voice) read.scene = rescaleSceneToVoiceDuration(read.scene, voice.durationSec);
    return read;
  }, [reply, scene, voice]);
  const list = useMemo(() => (result?.scene ? differences(scene, result.scene, nameOfActor) : []), [result, scene]);
  const next = result?.scene && list.length ? result.scene : null;
  useEffect(() => { onPreview(after ? next : null); }, [after, next, onPreview]);
  useEffect(() => () => onPreview(null), [onPreview]);

  const copy = async () => {
    const text = rewritePrompt(scenes, current, wish);
    try {
      await navigator.clipboard.writeText(text);
      setManual("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Trình duyệt chặn chép thì hiện chữ ra để tự bôi đen
      setManual(text);
    }
  };

  return (
    <>
      <Note>Chỉ cảnh {current + 1} được thay. Các cảnh khác không bị đụng tới.</Note>
      <Text name="Bạn chưa ưng điều gì, muốn đổi thành thế nào" rows={4} value={wish} onSet={onWish} />
      <button type="button" disabled={!wish.trim()} onClick={() => void copy()} className={button}>{copied ? "Đã chép, dán vào Gemini" : "Chép lời nhắc cho Gemini"}</button>
      {manual && <Text name="Trình duyệt không cho chép tự động. Bôi đen rồi chép tay:" rows={5} value={manual} onSet={() => {}} />}
      <Text name="Dán câu trả lời của Gemini vào đây" rows={4} value={reply} onSet={(v) => { setReply(v); setAfter(true); }} />
      {result?.error && <p role="alert" className="m-0 text-[13px] text-[#ffb4b4]">{result.error}</p>}
      {result?.scene && !list.length && <Note>Cảnh Gemini trả về giống hệt cảnh đang có.</Note>}
      {next && (
        <>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="So trước với sau">
            <button type="button" aria-pressed={!after} onClick={() => setAfter(false)} className={`${button} ${after ? "" : "border-[#3a9be8]!"}`}>Xem bản cũ</button>
            <button type="button" aria-pressed={after} onClick={() => setAfter(true)} className={`${button} ${after ? "border-[#3a9be8]!" : ""}`}>Xem bản mới</button>
          </div>
          <div className="text-[13px] text-[#c4ccd0]">Những chỗ khác bản cũ:<ul className="m-0 mt-1 pl-4 list-disc">{list.map((d, i) => <li key={i}>{d}</li>)}</ul></div>
          {voice && next.dialogue !== scene.dialogue && <p className="m-0 text-[13px] text-[#e2c48f]">Lời kể đã khác, nhưng giọng đọc vẫn là lời cũ. Nhận bản này thì cần nạp giọng mới cho cảnh.</p>}
          {result!.warnings.map((w, i) => <p key={i} className="m-0 text-[13px] text-[#e2c48f]">{w}</p>)}
          <button type="button" onClick={() => { onAccept(next, `Đã nhận cảnh ${current + 1} Gemini sửa`); setReply(""); onWish(""); }} className="min-h-10 rounded-lg bg-[#3a9be8] hover:bg-[#5cb0f0] text-[#06121c] font-semibold">Nhận bản mới</button>
          <button type="button" onClick={() => setReply("")} className={button}>Bỏ, giữ bản cũ</button>
        </>
      )}
    </>
  );
};
