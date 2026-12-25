import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { button, input, primary as primaryButton } from "./studio/ui";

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
  if (state === "blocked") return <textarea readOnly rows={5} value={text} onFocus={(e) => e.target.select()} className={`${input} font-mono text-xs`} />;
  return (
    <button type="button" onClick={() => void copy()} className={primary ? primaryButton : button}>
      {state === "copied" ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
      {state === "copied" ? "Đã chép" : label}
    </button>
  );
};
