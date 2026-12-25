import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { button, input, primary as primaryButton } from "./studio/ui";

/** Nút chép chữ. Trình duyệt chặn chép thì hiện chữ ra để tự bôi đen. `bare`: chỉ có hình, `label` hiện khi rê chuột */
export const CopyButton: React.FC<{ text: string; label: string; primary?: boolean; bare?: boolean }> = ({ text, label, primary, bare }) => {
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
  if (state === "blocked") return <textarea readOnly rows={5} value={text} onFocus={(e) => e.target.select()} className={`${input} font-mono text-xs`} />;
  if (bare) {
    return (
      <button type="button" onClick={() => void copy()} title={state === "copied" ? "Đã chép" : label} aria-label={state === "copied" ? "Đã chép" : label} className="shrink-0 self-start p-1.5 rounded text-ink3 hover:text-white hover:bg-raised focus-visible:outline-2 focus-visible:outline-white">
        {state === "copied" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </button>
    );
  }
  return (
    <button type="button" onClick={() => void copy()} className={primary ? primaryButton : button}>
      {state === "copied" ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
      {state === "copied" ? "Đã chép" : label}
    </button>
  );
};
