import React, { useMemo, useRef, useState } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { coverScript, wordsOf } from "../engine/scriptCoverage";
import { missingPrompt, nextRoundPrompt } from "../engine/filmAssembly";
import { CopyButton } from "./CopyButton";

interface Props {
  script: string;
  onChangeScript: (script: string) => void;
  scenes: DirectorSceneScript[];
}

/** Giữ kịch bản gốc và dò xem các lượt Gemini đã kể tới đâu, sót hay sai chữ nào */
export const ScriptProgressPanel: React.FC<Props> = ({ script, onChangeScript, scenes }) => {
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const cover = useMemo(() => (script.trim() ? coverScript(script, scenes.map((s) => s.dialogue ?? "")) : null), [script, scenes]);
  const next = useMemo(() => (cover && scenes.length ? nextRoundPrompt(script, scenes) : null), [cover, script, scenes]);
  const fix = useMemo(() => (cover ? missingPrompt(script, scenes) : null), [cover, script, scenes]);
  const editing = open || !script.trim();
  const problems = cover ? cover.missing.length + cover.changed.length + cover.extra.length + cover.repeated.length : 0;
  const pct = cover && cover.totalWords ? Math.round((cover.reachedWords / cover.totalWords) * 100) : 0;

  return (
    <div className="bg-neutral-900/80 border border-neutral-700 rounded-2xl p-4 flex flex-col gap-3 text-xs text-neutral-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-neutral-100">Kịch bản gốc{cover && ` (${wordsOf(script).length} từ)`}</span>
        <div className="flex gap-3">
          <button type="button" className="underline hover:text-white" onClick={() => fileInput.current?.click()}>Chọn file .txt</button>
          {script.trim() && <button type="button" className="underline hover:text-white" onClick={() => setOpen(!open)}>{open ? "Thu gọn" : "Xem và sửa"}</button>}
        </div>
        <input ref={fileInput} type="file" accept=".txt,.md,text/plain" className="hidden" onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onChangeScript(await file.text());
        }} />
      </div>
      {editing && (
        <textarea rows={open ? 8 : 3} value={script} onChange={(e) => { setOpen(true); onChangeScript(e.target.value); }} aria-label="Kịch bản gốc"
          placeholder="Dán kịch bản gốc vào đây. Công cụ sẽ dò từng chữ, báo đoạn Gemini bỏ sót hoặc sửa lời, và soạn sẵn lời nhắc cho lượt tiếp theo."
          className="w-full bg-black/80 border border-neutral-800 rounded-xl p-3 text-neutral-200 focus:outline-none focus:border-amber-500 resize-y leading-relaxed" />
      )}
      {cover && scenes.length > 0 && (
        <>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} /></div>
            <span className="font-semibold text-neutral-100">Đã kể {cover.reachedWords}/{cover.totalWords} từ, {scenes.length} cảnh</span>
          </div>
          {problems === 0
            ? <span className="text-emerald-400">Phần đã kể khớp từng chữ với kịch bản.</span>
            : (
              <ul className="m-0 pl-4 list-disc max-h-52 overflow-y-auto flex flex-col gap-1 text-amber-100">
                {cover.missing.map((g, k) => <li key={`m${k}`}><b>Sót {g.words} từ</b> {g.afterScene < 0 ? "ở đầu phim" : `sau cảnh ${g.afterScene + 1}`}: "{g.text}"</li>)}
                {cover.changed.map((c, k) => <li key={`c${k}`}><b>Cảnh {c.scene + 1} sai chữ:</b> "{c.dialogue}". Kịch bản là "{c.script}"</li>)}
                {cover.repeated.map((c, k) => <li key={`r${k}`}><b>Cảnh {c.scene + 1} kể lại đoạn đã kể:</b> "{c.dialogue}"</li>)}
                {cover.extra.map((c, k) => <li key={`e${k}`}><b>Cảnh {c.scene + 1} có lời không thuộc kịch bản:</b> "{c.dialogue}"</li>)}
              </ul>
            )}
          {cover.headings.length > 0 && <span className="text-neutral-500">Coi là tiêu đề, không đọc thành tiếng: {cover.headings.join("; ")}</span>}
          <div className="flex flex-wrap gap-2">
            {fix && <CopyButton text={fix} label="Chép lời nhắc để Gemini bù chỗ sót, sai chữ" />}
            {next && <CopyButton primary text={next} label="Chép lời nhắc làm lượt tiếp theo" />}
            {!next && <span className="font-semibold text-emerald-400">Đã kể hết kịch bản.</span>}
          </div>
        </>
      )}
    </div>
  );
};
