import React, { useState } from "react";
import type { DirectorSceneScript } from "../../engine/types";
import { alreadyIn, copyEntity, whyNot } from "../../engine/copyEntity";
import type { SceneEntity } from "../../engine/sceneEdits";
import { Dialog } from "./Look";
import { nameOfEntity } from "./edits";
import { button, Note, primary } from "./ui";

interface Props {
  scenes: DirectorSceneScript[];
  current: number;
  entity: SceneEntity;
  /** Giây đang xem ở cảnh gốc */
  at: number;
  picture: (scene: DirectorSceneScript) => string | undefined;
  onApply: (change: (scenes: DirectorSceneScript[]) => DirectorSceneScript[], label: string) => void;
  onClose: () => void;
}

/** Chọn những cảnh sẽ nhận thêm người hoặc món đồ đang chọn */
export const CopyDialog: React.FC<Props> = ({ scenes, current, entity, at, picture, onApply, onClose }) => {
  const from = scenes[current];
  const name = nameOfEntity(from, entity);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const rows = scenes.map((scene, index) => ({ scene, index, no: whyNot(from, entity, scene), has: alreadyIn(entity, scene) })).filter((r) => r.index !== current);
  const open = rows.filter((r) => !r.no);
  const flip = (id: string) => { const next = new Set(chosen); if (!next.delete(id)) next.add(id); setChosen(next); };
  const apply = () => {
    onApply((list) => list.map((s) => (chosen.has(s.scene_id) ? copyEntity(from, entity, at, s) : s)), `Đã chép ${name} sang ${chosen.size} cảnh`);
    onClose();
  };
  return (
    <Dialog title={`Chép ${name} sang cảnh nào?`} onClose={onClose}>
      <Note>{entity.type === "actor" ? "Giữ nguyên chỗ đứng, tư thế, cỡ và quần áo đang thấy. Không chép động tác và đường đi." : "Giữ nguyên chỗ đặt và cỡ."}</Note>
      <div className="flex gap-2">
        <button type="button" className={button} onClick={() => setChosen(new Set(open.map((r) => r.scene.scene_id)))}>Chọn hết</button>
        <button type="button" className={button} disabled={!chosen.size} onClick={() => setChosen(new Set())}>Bỏ chọn hết</button>
        <button type="button" className={`${primary} ml-auto`} disabled={!chosen.size} onClick={apply}>{chosen.size ? `Chép sang ${chosen.size} cảnh` : "Chưa chọn cảnh nào"}</button>
      </div>
      <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
        {rows.map(({ scene, index, no, has }) => {
          const src = picture(scene);
          const on = chosen.has(scene.scene_id);
          return (
            <label key={scene.scene_id} data-copy-to={index} className={`flex flex-col rounded-lg overflow-hidden border-2 bg-raised ${on ? "border-pick" : "border-transparent"} ${no ? "opacity-50" : "cursor-pointer hover:border-edge"}`}>
              {src ? <img src={src} alt="" className="block w-full aspect-video" /> : <span className="block w-full aspect-video bg-well" />}
              <span className="flex items-start gap-2 px-2 py-1.5 text-[13px] leading-tight">
                <input type="checkbox" className="w-4 h-4 accent-pick shrink-0" disabled={Boolean(no)} checked={on} onChange={() => flip(scene.scene_id)} />
                <span className="min-w-0"><b>Cảnh {index + 1}</b><span className="block text-ink2">{no || (has ? "Đã có người này, sẽ đổi chỗ đứng và quần áo cho giống" : scene.title)}</span></span>
              </span>
            </label>
          );
        })}
      </div>
    </Dialog>
  );
};
