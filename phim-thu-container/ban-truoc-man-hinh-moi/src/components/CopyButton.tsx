import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Nút chép lời nhắc. Trình duyệt chặn chép thì hiện chữ ra để tự bôi đen */
export const CopyButton: React.FC<{ text: string; label: string; primary?: boolean }> = ({ text, label, primary }) => {
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("blocked");
    }
  };
  if (state === "blocked") return <textarea readOnly rows={5} value={text} onFocus={(e) => e.target.select()} className="w-full bg-black border border-neutral-700 rounded-lg p-2 font-mono text-[11px] text-neutral-200" />;
  return (
    <button type="button" onClick={() => void copy()} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${primary ? "bg-emerald-600 hover:bg-emerald-500 text-white" : "bg-amber-800/70 hover:bg-amber-700 text-amber-50"}`}>
      {state === "copied" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {state === "copied" ? "Đã chép" : label}
    </button>
  );
};
