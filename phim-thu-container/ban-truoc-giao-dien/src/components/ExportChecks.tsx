import React from "react";
import { AlertTriangle, Check } from "lucide-react";
import type { DirectorSceneScript } from "../engine/types";
import { getCachedVoiceEntry, VOICE_LEAD_IN_SEC } from "../engine/ttsService";
import { coverScript } from "../engine/scriptCoverage";

/** Những chỗ nên xem lại trước khi bỏ thời gian xuất cả phim */
export function exportProblems(scenes: DirectorSceneScript[], script: string): string[] {
  const at = (list: number[]) => `cảnh ${list.slice(0, 12).map((k) => k + 1).join(", ")}${list.length > 12 ? "..." : ""}`;
  const out: string[] = [];
  const spoken = scenes.flatMap((s, k) => (s.dialogue?.trim() ? [k] : []));
  const mute = spoken.filter((k) => !getCachedVoiceEntry(scenes[k]));
  if (spoken.length && mute.length === spoken.length) out.push("Phim chưa có giọng đọc.");
  else if (mute.length) out.push(`${mute.length} cảnh có lời nhưng chưa có giọng: ${at(mute)}.`);
  const clipped = scenes.flatMap((s, k) => {
    const v = getCachedVoiceEntry(s);
    return v && v.durationSec + VOICE_LEAD_IN_SEC > (s.duration_sec || 6) + 0.05 ? [k] : [];
  });
  if (clipped.length) out.push(`Giọng dài hơn cảnh nên sẽ bị cắt cụt: ${at(clipped)}.`);
  if (script.trim()) {
    const c = coverScript(script, scenes.map((s) => s.dialogue ?? ""));
    const sotTu = c.missing.reduce((n, g) => n + g.words, 0);
    if (sotTu) out.push(`Kịch bản bị sót ${sotTu} từ ở ${c.missing.length} chỗ.`);
    if (c.reachedWords < c.totalWords) out.push(`Mới kể tới từ ${c.reachedWords} trên ${c.totalWords} của kịch bản.`);
    if (c.changed.length) out.push(`Lời khác kịch bản: ${at(c.changed.map((x) => x.scene))}.`);
    if (c.repeated.length) out.push(`Kể lại đoạn đã kể: ${at(c.repeated.map((x) => x.scene))}.`);
  }
  return out;
}

export const ExportChecks: React.FC<{ scenes: DirectorSceneScript[]; script: string }> = ({ scenes, script }) => {
  const problems = exportProblems(scenes, script);
  if (!problems.length) return <div className="p-3 rounded-xl border border-emerald-700/50 bg-emerald-950/30 text-xs text-emerald-300 flex items-center gap-2"><Check className="w-4 h-4" /> Phim đủ giọng{script.trim() && ", khớp kịch bản"}, sẵn sàng xuất.</div>;
  return (
    <div className="p-3 rounded-xl border border-amber-600/60 bg-amber-950/40 text-xs text-amber-100 flex gap-2">
      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
      <div>
        <b>Nên xem lại trước khi xuất cả phim:</b>
        <ul className="m-0 mt-1 pl-4 list-disc">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
    </div>
  );
};
