import React from "react";
import { BACKDROPS, TEXT_COLORS, type ThumbBackdropId, type ThumbTextColor } from "../../engine/thumbnail/spec";

/** Chọn màu bằng chấm màu */
const Swatches = <T extends string>({ label, value, colors, onPick }: { label: string; value: T; colors: (readonly [id: T, name: string, css: string])[]; onPick: (id: T) => void }) => (
  <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
    {label}
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {colors.map(([id, name, css]) => (
        <button key={id} type="button" title={name} aria-label={name} aria-pressed={id === value} onClick={() => onPick(id)} style={{ background: css }}
          className={`w-9 h-9 rounded-full border-2 focus-visible:outline-2 focus-visible:outline-white ${id === value ? "border-white ring-2 ring-pick" : "border-edge"}`} />
      ))}
    </div>
  </div>
);
const TEXT_SWATCHES = (Object.keys(TEXT_COLORS) as (keyof typeof TEXT_COLORS)[]).map((id) => [id, TEXT_COLORS[id].name, TEXT_COLORS[id].hex] as const);
const BACK_SWATCHES = (Object.keys(BACKDROPS) as (keyof typeof BACKDROPS)[]).map((id) => [id, BACKDROPS[id].name, `radial-gradient(circle, ${BACKDROPS[id].ramp[3]}, ${BACKDROPS[id].ramp[2]} 45%, ${BACKDROPS[id].ramp[1]})`] as const);

interface Props<T> { label: string; value: T; onPick: (id: T) => void }
export const TextSwatches: React.FC<Props<ThumbTextColor>> = (props) => <Swatches {...props} colors={TEXT_SWATCHES} />;
export const BackSwatches: React.FC<Props<ThumbBackdropId>> = (props) => <Swatches {...props} colors={BACK_SWATCHES} />;
