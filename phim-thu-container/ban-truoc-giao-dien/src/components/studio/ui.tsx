import React from "react";

/** Các ô dùng chung của màn hình Sửa cảnh */
export const button = "inline-flex items-center justify-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg bg-[#262c30] hover:bg-[#323a3f] border border-[#3b4449] text-[#eef1f2] text-[13px] disabled:opacity-40 disabled:hover:bg-[#262c30] focus-visible:outline-2 focus-visible:outline-white";
const input = "w-full min-w-0 bg-[#101315] border border-[#3b4449] rounded-lg px-2.5 py-2 text-sm text-[#eef1f2] focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50";

export const Field: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <label className="flex flex-col gap-1 text-[13px] text-[#c4ccd0] min-w-0">{name}{children}</label>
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
  <label className="flex flex-col gap-1 text-[13px] text-[#c4ccd0]">
    <span className="flex justify-between gap-2"><span>{name}</span><span className="text-[#eef1f2]">{show ? show(value) : value}</span></span>
    <input type="range" className="w-full accent-[#3a9be8]" min={min} max={max} step={step} value={value} onChange={(e) => onSet(Number(e.target.value))} />
  </label>
);
export const percent = (n: number) => `${Math.round(n * 100)}%`;

export const Tick: React.FC<{ name: string; on: boolean; onSet: (on: boolean) => void }> = ({ name, on, onSet }) => (
  <label className="flex items-center gap-2 text-[13px] text-[#c4ccd0]">
    <input type="checkbox" className="accent-[#3a9be8] w-4 h-4" checked={on} onChange={(e) => onSet(e.target.checked)} />{name}
  </label>
);

export const Text: React.FC<{ name: string; value: string; rows?: number; onSet: (value: string) => void }> = ({ name, value, rows, onSet }) => (
  <Field name={name}>
    {rows ? <textarea className={`${input} resize-y text-[15px]`} rows={rows} value={value} onChange={(e) => onSet(e.target.value)} /> : <input className={input} value={value} onChange={(e) => onSet(e.target.value)} />}
  </Field>
);

/** Phần ít dùng, gập lại */
export const Fold: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <details className="border-b border-[#333b3f]" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer py-2.5 text-[13px] text-[#c4ccd0] hover:text-white">{name}</summary>
      {open && <div className="flex flex-col gap-3 pb-4">{children}</div>}
    </details>
  );
};
export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="m-0 text-[13px] text-[#b3bdc2]">{children}</p>;
