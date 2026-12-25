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

const tone = (score: number) => (score >= 85 ? "text-ink2 border-line bg-well" : score >= 60 ? "text-ink2 border-line bg-well" : "text-danger border-line bg-well");
const Score: React.FC<{ value: number }> = ({ value }) => <span className={`px-2 py-0.5 rounded-full border font-semibold text-xs ${tone(value)}`}>{value}</span>;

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
    <div className="bg-panel border border-line rounded-lg p-4 flex flex-col gap-3 text-xs text-ink">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-semibold text-ink2">
          Chất phim: JSON gốc <Score value={filmScore(scenes)} />
          {fill && <>sau khi công cụ bù <Score value={filmScore(filled, true)} /></>}
        </span>
        {prompt.count > 0 && (
          <button type="button" onClick={copy} className="px-3 py-1.5 rounded-lg bg-picked hover:bg-picked2 text-ink font-semibold flex items-center gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Đã chép" : `Chép lời nhắc để Gemini sửa ${prompt.count} cảnh yếu nhất`}
          </button>
        )}
      </div>
      {manual && <textarea readOnly rows={6} value={manual} onFocus={(e) => e.target.select()} className="w-full bg-well border border-edge rounded-lg p-2 text-xs" />}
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
            <details key={`${s.scene_id}-${i}`} className="bg-well border border-line rounded-lg px-3 py-2">
              <summary className="cursor-pointer flex flex-wrap items-center gap-2">
                <span className="font-semibold">{i + 1}. {s.title || s.scene_id}</span>
                <Score value={checks[i].score} />
                {checks[i].misses.length > 0 && <span className="px-2 py-0.5 rounded-full border border-line bg-well text-danger">tay chưa có gì để chạm</span>}
                {fill && list.length > 0 && <><span className="text-ink3">bù {on} chỗ, còn</span><Score value={after[i]} /></>}
              </summary>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-ink3">JSON còn thiếu</span>
                  {checks[i].issues.length ? checks[i].issues.map((t, k) => <span key={k} className="text-ink2 break-words">• {t}</span>) : <span className="text-ink3">Đủ</span>}
                </div>
                {fill && list.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center justify-between font-semibold text-ink3">
                      Công cụ tự thêm
                      <button type="button" className="underline text-ink2" onClick={() => toggle(list.map((a) => a.key), on === 0)}>{on ? "Tắt cả cảnh này" : "Bật lại"}</button>
                    </span>
                    {list.map((a) => (
                      <label key={a.key} className="flex items-start gap-1.5">
                        <input type="checkbox" className="mt-0.5" checked={!skip.has(a.key)} onChange={(e) => toggle([a.key], e.target.checked)} />
                        <span className={skip.has(a.key) ? "text-ink3 line-through" : "text-ink2"}>{a.text}</span>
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
