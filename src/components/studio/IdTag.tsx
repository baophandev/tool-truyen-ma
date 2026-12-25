import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CopyButton } from "../CopyButton";
import { input, Pick, type Choice } from "./ui";

/** Id của món đúng như trong GEMINI_DIRECTOR_ASSETS và trong mã, bấm vào là chép. Lựa chọn không có id thì không hiện gì */
export const IdTag: React.FC<{ id?: string; className?: string }> = ({ id, className = "" }) => {
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  if (!id) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setState("copied");
      setTimeout(() => setState("idle"), 1500);
    } catch {
      setState("blocked");
    }
  };
  // Trình duyệt chặn chép thì hiện ô chữ đã bôi đen sẵn để bấm Ctrl+C
  if (state === "blocked") return <input readOnly autoFocus value={id} aria-label="Id, bấm Ctrl+C để chép" onFocus={(e) => e.target.select()} onBlur={() => setState("idle")} className={`${input} font-mono text-xs`} />;
  const Icon = state === "copied" ? Check : Copy;
  return (
    <button type="button" data-id={id} onClick={() => void copy()} title={`Chép id ${id}`} aria-label={`Chép id ${id}`} className={`max-w-full min-w-0 flex items-start gap-1.5 px-2 py-1 rounded text-left font-mono text-xs leading-tight text-ink2 hover:text-ink hover:bg-raised2 focus-visible:outline-2 focus-visible:outline-white ${className}`}>
      <span className="min-w-0 break-words">{state === "copied" ? "Đã chép" : id.split("_").map((part, i) => <React.Fragment key={i}>{i > 0 && <>_<wbr /></>}{part}</React.Fragment>)}</span>
      <Icon className="w-3 h-3 mt-px shrink-0" />
    </button>
  );
};

/** Ô chọn chữ có kèm id sau tên, và nút chép id đang dùng */
export const IdPick: React.FC<React.ComponentProps<typeof Pick>> = ({ options, value, ...rest }) => (
  <div className="flex items-end gap-1">
    <div className="flex-1 min-w-0"><Pick {...rest} value={value} options={options.map(([id, label]): Choice => [id, id ? `${label} · ${id}` : label])} /></div>
    {value && <div className="shrink-0 pb-1"><CopyButton key={value} bare text={value} label={`Chép id ${value}`} /></div>}
  </div>
);
