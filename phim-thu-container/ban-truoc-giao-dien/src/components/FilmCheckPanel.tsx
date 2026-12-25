import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { DirectorSceneScript } from "../engine/types";
import { checkScene, filmScore, repairPrompt, type Addition } from "../engine/autoDirect";

interface Props {
  /** Cảnh đúng như JSON */
  scenes: DirectorSceneScript[];
  /** Cảnh sau khi công cụ bù */
  filled: DirectorSceneScript[];
  added: Addition[][];
  fill: boolean;
  onToggleFill: (on: boolean) => void;
  /** Khoá của những chỗ người dùng đã tắt */
  skip: ReadonlySet<string>;
  onChangeSkip: (next: Set<string>) => void;
}

const tone = (score: number) => (score >= 85 ? "text-emerald-300 border-emerald-700/60 bg-emerald-950/60" : score >= 60 ? "text-amber-300 border-amber-700/60 bg-amber-950/60" : "text-red-300 border-red-700/60 bg-red-950/60");
const Score: React.FC<{ value: number }> = ({ value }) => <span className={`px-2 py-0.5 rounded-full border font-mono font-bold text-[11px] ${tone(value)}`}>{value}</span>;

/** Chấm chất phim của JSON vừa nạp, cho xem và tắt từng chỗ công cụ tự bù, và chép lời nhắc để AI viết lại cảnh yếu */
export const FilmCheckPanel: React.FC<Props> = ({ scenes, filled, added, fill, onToggleFill, skip, onChangeSkip }) => {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string>();
  const checks = useMemo(() => scenes.map((s) => checkScene(s)), [scenes]);
  const after = useMemo(() => filled.map((s) => checkScene(s, true).score), [filled]);
  const prompt = useMemo(() => repairPrompt(scenes), [scenes]);
  const total = added.reduce((n, list) => n + list.length, 0);
  const active = added.reduce((n, list) => n + list.filter((a) => !skip.has(a.key)).length, 0);

  const toggle = (keys: string[], on: boolean) => {
    const next = new Set(skip);
    keys.forEach((k) => (on ? next.delete(k) : next.add(k)));
    onChangeSkip(next);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn chép thì hiện chữ ra để người dùng tự bôi đen
      setManual(prompt.text);
    }
  };

  return (
    <div className="bg-neutral-900/90 border border-amber-800/50 rounded-2xl p-4 flex flex-col gap-3 text-xs text-neutral-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-bold text-amber-200">
          Chất phim: JSON gốc <Score value={filmScore(scenes)} />
          {fill && <>sau khi công cụ bù <Score value={filmScore(filled, true)} /></>}
        </span>
        {prompt.count > 0 && (
          <button type="button" onClick={copy} className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white font-semibold flex items-center gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Đã chép" : `Chép lời nhắc để Gemini sửa ${prompt.count} cảnh yếu nhất`}
          </button>
        )}
      </div>
      {manual && <textarea readOnly rows={6} value={manual} onFocus={(e) => e.target.select()} className="w-full bg-black border border-neutral-700 rounded-lg p-2 font-mono text-[11px]" />}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={fill} onChange={(e) => onToggleFill(e.target.checked)} />
        Tự bù động tác, tâm trạng, sự kiện, góc máy cho cảnh còn thiếu ({active}/{total} chỗ). Không sửa thứ JSON đã ghi.
      </label>
      <div className="max-h-80 overflow-y-auto flex flex-col gap-2 pr-1">
        {scenes.map((s, i) => {
          const list = added[i] ?? [];
          const on = list.filter((a) => !skip.has(a.key)).length;
          if (!list.length && !checks[i].issues.length) return null;
          return (
            <details key={`${s.scene_id}-${i}`} className="bg-black/50 border border-neutral-800 rounded-xl px-3 py-2">
              <summary className="cursor-pointer flex flex-wrap items-center gap-2">
                <span className="font-semibold">{i + 1}. {s.title || s.scene_id}</span>
                <Score value={checks[i].score} />
                {checks[i].misses.length > 0 && <span className="px-2 py-0.5 rounded-full border border-red-700/60 bg-red-950/60 text-red-300">tay chưa có gì để chạm</span>}
                {fill && list.length > 0 && <><span className="text-neutral-500">bù {on} chỗ, còn</span><Score value={after[i]} /></>}
              </summary>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-[11px]">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-neutral-400">JSON còn thiếu</span>
                  {checks[i].issues.length ? checks[i].issues.map((t, k) => <span key={k} className="text-neutral-300 break-words">• {t}</span>) : <span className="text-neutral-500">Đủ</span>}
                </div>
                {fill && list.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center justify-between font-semibold text-neutral-400">
                      Công cụ tự thêm
                      <button type="button" className="underline text-amber-300" onClick={() => toggle(list.map((a) => a.key), on === 0)}>{on ? "Tắt cả cảnh này" : "Bật lại"}</button>
                    </span>
                    {list.map((a) => (
                      <label key={a.key} className="flex items-start gap-1.5">
                        <input type="checkbox" className="mt-0.5" checked={!skip.has(a.key)} onChange={(e) => toggle([a.key], e.target.checked)} />
                        <span className={skip.has(a.key) ? "text-neutral-600 line-through" : "text-amber-100"}>{a.text}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
};
