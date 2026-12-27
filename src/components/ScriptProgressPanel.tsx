import React, { useMemo, useRef, useState } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { coverScript, wordsOf } from "../engine/scriptCoverage";
import { DEFAULT_ROUND, missingPrompt, nextRoundPrompt, ROUND_SIZES } from "../engine/filmAssembly";
import { CopyButton } from "./CopyButton";
import { Heading, input, link, Progress, Segments } from "./studio/ui";

interface Props {
  script: string;
  onChangeScript: (script: string) => void;
  scenes: DirectorSceneScript[];
}

const ROUND_KEY = "so_canh_moi_luot";
const savedRound = () => { const n = Number(localStorage.getItem(ROUND_KEY)); return (ROUND_SIZES as readonly number[]).includes(n) ? n : DEFAULT_ROUND; };

/** Giữ kịch bản gốc và dò xem các lượt Gemini đã kể tới đâu, sót hay sai chữ nào */
export const ScriptProgressPanel: React.FC<Props> = ({ script, onChangeScript, scenes }) => {
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState<number>(savedRound);
  const cover = useMemo(() => (script.trim() ? coverScript(script, scenes.map((s) => s.dialogue ?? "")) : null), [script, scenes]);
  const next = useMemo(() => (cover && scenes.length ? nextRoundPrompt(script, scenes, round) : null), [cover, script, scenes, round]);
  const fix = useMemo(() => (cover ? missingPrompt(script, scenes) : null), [cover, script, scenes]);
  const editing = open || !script.trim();
  const problems = cover ? cover.missing.length + cover.changed.length + cover.extra.length + cover.repeated.length : 0;
  const pct = cover && cover.totalWords ? Math.round((cover.reachedWords / cover.totalWords) * 100) : 0;

  return (
    <section className="flex flex-col gap-3 text-[13px] text-ink2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading>Kịch bản gốc{cover && ` (${wordsOf(script).length} từ)`}</Heading>
        <div className="flex gap-3">
          <button type="button" className={link} onClick={() => fileInput.current?.click()}>Chọn file .txt</button>
          {script.trim() && <button type="button" className={link} onClick={() => setOpen(!open)}>{open ? "Thu gọn" : "Xem và sửa"}</button>}
        </div>
        <input ref={fileInput} type="file" accept=".txt,.md,text/plain" className="hidden" onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onChangeScript(await file.text());
        }} />
      </div>
      {editing && (
        <textarea rows={open ? 12 : 7} value={script} onChange={(e) => { setOpen(true); onChangeScript(e.target.value); }} aria-label="Kịch bản gốc"
          placeholder="Dán kịch bản gốc vào đây. Công cụ sẽ dò từng chữ, báo đoạn Gemini bỏ sót hoặc sửa lời, và soạn sẵn lời nhắc cho lượt tiếp theo."
          className={`${input} resize-y leading-relaxed`} />
      )}
      {cover && scenes.length > 0 && (
        <>
          <Progress value={pct} />
          <span className="text-ink">Đã kể {cover.reachedWords}/{cover.totalWords} từ, {scenes.length} cảnh</span>
          {problems === 0
            ? <span className="text-good">Phần đã kể khớp từng chữ với kịch bản.</span>
            : (
              <ul className="m-0 pl-4 list-disc max-h-52 overflow-y-auto flex flex-col gap-1 text-ink2">
                {cover.missing.map((g, k) => <li key={`m${k}`}><b>Sót {g.words} từ</b> {g.afterScene < 0 ? "ở đầu phim" : `sau cảnh ${g.afterScene + 1}`}: "{g.text}"</li>)}
                {cover.changed.map((c, k) => <li key={`c${k}`}><b>Cảnh {c.scene + 1} sai chữ:</b> "{c.dialogue}". Kịch bản là "{c.script}"</li>)}
                {cover.repeated.map((c, k) => <li key={`r${k}`}><b>Cảnh {c.scene + 1} kể lại đoạn đã kể:</b> "{c.dialogue}"</li>)}
                {cover.extra.map((c, k) => <li key={`e${k}`}><b>Cảnh {c.scene + 1} có lời không thuộc kịch bản:</b> "{c.dialogue}"</li>)}
              </ul>
            )}
          {cover.headings.length > 0 && <span className="text-ink3">Coi là tiêu đề, không đọc thành tiếng: {cover.headings.join("; ")}</span>}
          <div className="flex flex-col items-stretch gap-2">
            {fix && <CopyButton text={fix} label="Chép lời nhắc bù chỗ sót, sai chữ" />}
            {next && (
              <div className="flex flex-wrap items-center gap-2">
                <span>Số cảnh mỗi lượt</span>
                <Segments label="Số cảnh mỗi lượt" value={round} options={ROUND_SIZES.map((n) => [n, String(n)] as const)} onPick={(n) => { localStorage.setItem(ROUND_KEY, String(n)); setRound(n); }} />
                <span className="text-ink3">Cảnh cuối lượt sơ sài hoặc JSON bị ngắt thì chọn số nhỏ hơn.</span>
              </div>
            )}
            {next && <CopyButton primary text={next} label="Chép lời nhắc làm lượt tiếp theo" />}
            {!next && <span className="font-semibold text-good">Đã kể hết kịch bản.</span>}
          </div>
        </>
      )}
    </section>
  );
};
