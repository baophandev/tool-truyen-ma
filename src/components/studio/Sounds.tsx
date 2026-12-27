import React, { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import type { AudioSfxCue, DirectorSceneScript, SoundEffectId } from "../../engine/types";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { SFX_IDS, SFX_NAMES } from "../../engine/soundDirect";
import { IdTag } from "./IdTag";
import { Dialog } from "./Look";
import { lengthOf, patchSfx, sfxOf, tenth, type Change } from "./edits";
import { button, Note, Num, percent, primary, Slide } from "./ui";

/** Mỗi tiếng dài mấy giây. File nào chưa đọc xong thì chưa có trong bảng */
export function useSoundLengths(cues: AudioSfxCue[]): Partial<Record<SoundEffectId, number>> {
  const [lengths, setLengths] = useState<Partial<Record<SoundEffectId, number>>>({});
  const wanted = [...new Set(cues.map((c) => c.id))].sort().join(" ");
  useEffect(() => {
    let gone = false;
    for (const id of wanted.split(" ").filter(Boolean) as SoundEffectId[]) void soundEngine.lengthOf(id).then((sec) => { if (!gone) setLengths((old) => (old[id] === sec ? old : { ...old, [id]: sec })); });
    return () => { gone = true; };
  }, [wanted]);
  return lengths;
}

/** Hộp chọn tiếng động: nghe thử từng tiếng rồi mới dùng */
export const SoundPicker: React.FC<{ title: string; value?: SoundEffectId; onPick: (id: SoundEffectId) => void; onClose: () => void }> = ({ title, value, onPick, onClose }) => {
  useEffect(() => () => soundEngine.stopAudition(), []);
  return (
    <Dialog title={title} onClose={onClose}>
      <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
        {SFX_IDS.map((id) => (
          <li key={id} data-sound={id} className={`flex items-center gap-2.5 rounded-lg border-2 bg-raised px-2 py-1.5 ${id === value ? "border-pick" : "border-transparent"}`}>
            <button type="button" className={button} onClick={() => void soundEngine.audition(id)} aria-label={`Nghe thử ${SFX_NAMES[id].toLowerCase()}`}><Volume2 className="w-4 h-4" />Nghe thử</button>
            <span className="flex-1 min-w-0 flex flex-col items-start"><span className="px-2 text-sm">{SFX_NAMES[id]}</span><IdTag id={id} /></span>
            <button type="button" className={button} disabled={id === value} onClick={() => { onClose(); onPick(id); }}>{id === value ? "Đang dùng" : "Dùng"}</button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
};

/** Các ô chỉnh một tiếng động, nằm ở cột phải */
export const SoundFields: React.FC<{ scene: DirectorSceneScript; index: number; onChange: Change }> = ({ scene, index, onChange }) => {
  const cue = sfxOf(scene)[index];
  const natural = useSoundLengths([cue])[cue.id];
  const [picking, setPicking] = useState(false);
  const set = (patch: Partial<AudioSfxCue>, label: string) => onChange(patchSfx(scene, index, patch), label);
  const name = SFX_NAMES[cue.id] ?? cue.id;
  return (
    <>
      {cue.auto && <Note>Tiếng này do công cụ tự thêm theo lời kể.</Note>}
      <div className="flex flex-col gap-2">
        <button type="button" className={primary} onClick={() => void soundEngine.audition(cue.id, { volume: cue.volume, lasts: cue.durationSec })}><Volume2 className="w-4 h-4" />Nghe thử</button>
        <button type="button" className={button} onClick={() => setPicking(true)}>Đổi sang tiếng khác</button>
      </div>
      <Slide name="To nhỏ" value={cue.volume ?? 1} min={0.05} max={1.5} step={0.05} show={percent} onSet={(volume) => set({ volume }, `Đã đổi độ to: ${name.toLowerCase()}`)} />
      <div className="grid grid-cols-2 gap-2">
        <Num name="Vang lên ở giây" value={cue.atTimeSec} min={0} max={Math.max(0, lengthOf(scene) - 0.1)} onSet={(v) => set({ atTimeSec: v! }, `Đã đổi giờ: ${name.toLowerCase()}`)} />
        <Num name="Kéo dài (giây)" value={cue.durationSec} empty={natural ? tenth(natural).toLocaleString("vi-VN") : "Hết tiếng"} min={0.2} max={lengthOf(scene)} onSet={(v) => set({ durationSec: v }, `Đã đổi độ dài: ${name.toLowerCase()}`)} />
      </div>
      <Note>Để trống ô Kéo dài thì tiếng vang trọn một lần. Dài hơn thì tiếng lặp lại cho đủ.</Note>
      {picking && <SoundPicker title="Đổi sang tiếng nào?" value={cue.id} onPick={(id) => set({ id, durationSec: undefined }, `Đã đổi sang ${SFX_NAMES[id].toLowerCase()}`)} onClose={() => setPicking(false)} />}
    </>
  );
};
