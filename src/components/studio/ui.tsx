import React from "react";
import { AlertTriangle, Check } from "lucide-react";

/** Nút, ô nhập và khung dùng chung cho mọi màn hình. Màu lấy từ @theme trong index.css */
export const button = "inline-flex items-center justify-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg bg-raised hover:bg-raised2 border border-edge text-ink text-[13px] disabled:opacity-40 disabled:hover:bg-raised focus-visible:outline-2 focus-visible:outline-white";
/** Việc chính của màn hình, mỗi màn hình chỉ nên có một nút này */
export const primary = "inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-lg bg-pick hover:bg-pick2 text-onpick text-sm font-semibold disabled:opacity-40 disabled:hover:bg-pick focus-visible:outline-2 focus-visible:outline-white";
export const link = "text-[13px] text-link underline hover:text-ink disabled:opacity-40";
export const input = "w-full min-w-0 bg-well border border-edge rounded-lg px-2.5 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50";

export const Field: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <label className="flex flex-col gap-1 text-[13px] text-ink2 min-w-0">{name}{children}</label>
);

export type Choice = readonly [value: string, label: string];
export const Pick: React.FC<{ name: string; value: string; options: readonly Choice[]; onPick: (value: string) => void }> = ({ name, value, options, onPick }) => (
  <Field name={name}>
    <select className={input} value={value} onChange={(e) => onPick(e.target.value)}>
      {/* Mã lạ trong JSON thì vẫn hiện ra, không âm thầm đổi sang món đầu danh sách */}
      {!options.some(([id]) => id === value) && <option value={value}>{value || "Chưa chọn"}</option>}
      {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
  </Field>
);

/** Gõ xong mới đổi (rời ô hoặc Enter), để số đang gõ dở không làm hình nhảy */
export const Num: React.FC<{ name: string; value: number | undefined; min: number; max: number; step?: number; empty?: string; onSet: (value: number | undefined) => void }> = ({ name, value, min, max, step = 0.1, empty, onSet }) => {
  const [draft, setDraft] = React.useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const n = Number(draft.replace(",", "."));
    if (draft.trim() === "" && empty !== undefined) onSet(undefined);
    else if (draft.trim() !== "" && !Number.isNaN(n) && n !== value) onSet(Math.max(min, Math.min(max, n)));
  };
  return (
    <Field name={name}>
      <input
        type="number" className={input} min={min} max={max} step={step} placeholder={empty}
        value={draft ?? (value === undefined ? "" : Math.round(value * 100) / 100)}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()}
      />
    </Field>
  );
};

export const Slide: React.FC<{ name: string; value: number; min: number; max: number; step: number; show?: (n: number) => string; onSet: (value: number) => void }> = ({ name, value, min, max, step, show, onSet }) => (
  <label className="flex flex-col gap-1 text-[13px] text-ink2">
    <span className="flex justify-between gap-2"><span>{name}</span><span className="text-ink">{show ? show(value) : value}</span></span>
    <input type="range" className="w-full accent-pick" min={min} max={max} step={step} value={value} onChange={(e) => onSet(Number(e.target.value))} />
  </label>
);
export const percent = (n: number) => `${Math.round(n * 100)}%`;

export const Tick: React.FC<{ name: string; on: boolean; onSet: (on: boolean) => void }> = ({ name, on, onSet }) => (
  <label className="flex items-center gap-2 text-[13px] text-ink2">
    <input type="checkbox" className="accent-pick w-4 h-4" checked={on} onChange={(e) => onSet(e.target.checked)} />{name}
  </label>
);

export const Text: React.FC<{ name: string; value: string; rows?: number; onSet: (value: string) => void }> = ({ name, value, rows, onSet }) => (
  <Field name={name}>
    {rows ? <textarea className={`${input} resize-y text-[15px]`} rows={rows} value={value} onChange={(e) => onSet(e.target.value)} /> : <input className={input} value={value} onChange={(e) => onSet(e.target.value)} />}
  </Field>
);

/** Phần ít dùng, gập lại */
export const Fold: React.FC<{ name: string; open?: boolean; children: React.ReactNode }> = ({ name, open: first = false, children }) => {
  const [open, setOpen] = React.useState(first);
  return (
    <details open={open} className="border-b border-line" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer py-2.5 text-[13px] text-ink2 hover:text-white">{name}</summary>
      {open && <div className="flex flex-col gap-3 pb-4">{children}</div>}
    </details>
  );
};
export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="m-0 text-[13px] text-ink2">{children}</p>;

/** Chọn một trong vài cách */
export const Segments = <T extends string | number>({ label, value, options, onPick, disabled }: { label: string; value: T; options: readonly (readonly [value: T, label: string])[]; onPick: (value: T) => void; disabled?: boolean }) => (
  <div role="group" aria-label={label} className="flex rounded-lg bg-well border border-edge p-0.5">
    {options.map(([id, name]) => (
      <button key={id} type="button" disabled={disabled} aria-pressed={id === value} onClick={() => onPick(id)}
        className={`flex-1 whitespace-nowrap min-h-8 px-2.5 rounded-md text-[13px] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-white ${id === value ? "bg-picked text-ink font-semibold" : "text-ink3 hover:text-ink"}`}>
        {name}
      </button>
    ))}
  </div>
);

/** Lời báo: xong, cần để ý, hoặc lỗi */
export const Notice: React.FC<{ tone: "good" | "warn" | "danger"; children: React.ReactNode }> = ({ tone, children }) => (
  <div role={tone === "danger" ? "alert" : "status"} className="flex items-start gap-2 rounded-lg bg-well border border-line px-3 py-2.5 text-[13px] text-ink2 min-w-0">
    <span className={`shrink-0 mt-0.5 ${tone === "good" ? "text-good" : tone === "warn" ? "text-warn" : "text-danger"}`}>{tone === "good" ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}</span>
    <div className="min-w-0 flex-1 break-words">{children}</div>
  </div>
);

export const Progress: React.FC<{ value: number }> = ({ value }) => <div className="w-full h-2 rounded-full bg-well overflow-hidden"><div className="h-full bg-pick" style={{ width: `${value}%` }} /></div>;
export const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => <h2 className="m-0 text-base font-semibold text-ink">{children}</h2>;
/** Cột phải của mọi màn hình */
export const sidebar = "min-h-0 overflow-y-auto p-4 bg-panel border-l border-line flex flex-col gap-3.5";
