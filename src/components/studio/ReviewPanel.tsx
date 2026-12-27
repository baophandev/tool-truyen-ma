import React from "react";
import type { DirectorSceneScript } from "../../engine/types";
import { checkScene, fillFilm, fillScene, type SceneCheck, type SceneProblem } from "../../engine/autoDirect";
import { repairFilm, type RepairResult } from "../../engine/repairFilm";
import { varyMusic } from "../../engine/soundDirect";
import { isByHand } from "../../engine/handEdits";
import { storyScenes } from "../../engine/footage";
import { loadStoredNamedCharacters } from "../../engine/characterPresets";
import { CopyButton } from "../CopyButton";
import { button, Note, primary } from "./ui";

const checked = new WeakMap<DirectorSceneScript, SceneCheck>();
/** Chấm cả phần công cụ đã tự thêm, vì đó là thứ người xem sẽ thấy. Cảnh không đổi thì không chấm lại */
function check(scene: DirectorSceneScript): SceneCheck {
  let hit = checked.get(scene);
  if (!hit) checked.set(scene, (hit = checkScene(scene, true)));
  return hit;
}
const fills = new WeakMap<DirectorSceneScript, ReturnType<typeof fillScene> & { helps: boolean }>();
/** Thử để công cụ tự bù, và cho biết có khá hơn không */
function fill(scene: DirectorSceneScript) {
  let hit = fills.get(scene);
  if (!hit) {
    const got = fillScene(scene);
    fills.set(scene, (hit = { ...got, helps: got.added.length > 0 && check(got.scene).score > check(scene).score }));
  }
  return hit;
}
const repairs = new WeakMap<DirectorSceneScript[], RepairResult>();
/** Chỗ trái với lời kể hoặc trái với cảnh bên cạnh. Chỉ để gợi ý: phim giữ nguyên cho tới khi người dùng bấm sửa */
function repair(scenes: DirectorSceneScript[]): RepairResult {
  let hit = repairs.get(scenes);
  if (!hit) repairs.set(scenes, (hit = repairFilm(scenes, { cast: loadStoredNamedCharacters(), retime: false })));
  return hit;
}
/** Những cảnh nên xem lại, cảnh yếu nhất trước */
export const weakScenes = (scenes: DirectorSceneScript[], seen: ReadonlySet<DirectorSceneScript>) => {
  // So với cảnh bên cạnh thì bỏ qua đoạn chèn, vì nó không phải một phần của câu chuyện
  const story = storyScenes(scenes);
  const { fixes, doubts, scenes: mended } = repair(story);
  return story.map((scene, at) => {
    const { problems, score } = check(scene);
    const wrong: SceneProblem[] = [...fixes[at].map((f): SceneProblem => ({ text: `Nên sửa: ${f.text.charAt(0).toLowerCase()}${f.text.slice(1)}`, where: "actor" })), ...doubts[at]];
    return { scene, index: scenes.indexOf(scene), problems: [...wrong, ...problems], score: score - 5 * wrong.length, mended: mended[at], fixes: fixes[at] };
  }).filter((c) => c.problems.length && !c.scene.footage && !seen.has(c.scene)).sort((a, b) => a.score - b.score || a.index - b.index);
};

/** Bao nhiêu cảnh công cụ tự làm được, phần còn lại phải do người dùng quyết */
export const fixable = (weak: ReturnType<typeof weakScenes>) => weak.filter((w) => w.fixes.length || fill(w.scene).helps).length;
/** Bao nhiêu cảnh nên đổi nhạc vì một bản đang chạy quá lâu */
export function musicToVary(scenes: DirectorSceneScript[]): number {
  const story = storyScenes(scenes);
  return varyMusic(story, story.find((s) => s.genre)?.genre).filter((m, i) => m && m !== story[i].audio?.music).length;
}
/** Sửa và bù một lượt cho mọi cảnh còn trong danh sách. Cảnh đã bấm Đã ổn thì không đụng tới, trừ khi một bản nhạc đang chạy quá lâu */
export function mendAll(scenes: DirectorSceneScript[], weak: ReturnType<typeof weakScenes>): DirectorSceneScript[] {
  const listed = new Map(weak.map((w) => [w.index, w.mended]));
  const mended = scenes.map((s, i) => listed.get(i) ?? s);
  const story = storyScenes(mended);
  const filled = new Map(fillFilm(story).scenes.map((s, i) => [story[i], s]));
  return mended.map((s, i) => {
    const full = filled.get(s);
    if (!full) return s;
    if (listed.has(i)) return check(full).score >= check(s).score ? full : s;
    if (!full.audio || full.audio.music === s.audio?.music || isByHand(s, "music")) return s;
    const { auto_music: _old, ...audio } = s.audio ?? {};
    return { ...s, audio: { ...audio, music: full.audio.music, ...(full.audio.auto_music ? { auto_music: full.audio.auto_music } : {}) } } as DirectorSceneScript;
  });
}

const secondOf = (p: SceneProblem) => (p.at === undefined ? "" : `, giây ${(Math.round(p.at * 10) / 10).toLocaleString("vi-VN")}`);
/** Ghi chú kèm tên cảnh và lời kể, để dán ra ngoài vẫn biết đang nói về cảnh nào */
export const noteText = (scene: DirectorSceneScript, index: number, problems: SceneProblem[]): string =>
  [`Cảnh ${index + 1}${scene.title ? `. ${scene.title}` : ""}`, ...(scene.dialogue?.trim() ? [`Lời kể: ${scene.dialogue.trim()}`] : []), ...problems.map((p) => `- ${p.text}${secondOf(p)}`)].join("\n");

interface Props {
  weak: ReturnType<typeof weakScenes>;
  total: number;
  current: number;
  picture: (scene: DirectorSceneScript) => string | undefined;
  onOpen: (index: number, problem?: SceneProblem) => void;
  onSeen: (scene: DirectorSceneScript) => void;
  onFix: (index: number, scene: DirectorSceneScript, label: string) => void;
  onFixAll: () => void;
  /** Bao nhiêu cảnh nên đổi nhạc vì một bản chạy quá lâu */
  musicStuck: number;
  onAskGemini: (index: number, wish: string) => void;
}

export const ReviewPanel: React.FC<Props> = ({ weak, total, current, picture, onOpen, onSeen, onFix, onFixAll, musicStuck, onAskGemini }) => (
  <>
    <Note>{weak.length ? `${weak.length} trên ${total} cảnh có chỗ nên xem lại. Bấm vào một dòng để tới đúng chỗ đó.` : "Không còn cảnh nào cần xem lại."}</Note>
    {musicStuck > 0 && (
      <div className="flex flex-col items-start gap-1.5">
        <Note>Một bản nhạc đang chạy quá lâu nên nghe dễ chán. Công cụ đổi được nhạc ở {musicStuck} cảnh, theo từng đoạn truyện.</Note>
        {fixable(weak) === 0 && <button type="button" className={primary} title="Bấm Hoàn tác nếu không ưng" onClick={onFixAll}>Đổi nhạc cho đỡ đều</button>}
      </div>
    )}
    <Note>Đây là máy chấm theo số động tác, góc máy và lời kể, và so với cảnh bên cạnh, nên cảnh bạn thấy ổn thì cứ bấm Đã ổn.</Note>
    {weak.length > 0 && <div className="flex flex-wrap gap-1.5">{fixable(weak) > 0 && <button type="button" className={primary} title="Bấm Hoàn tác nếu không ưng" onClick={onFixAll}>Để công cụ sửa hết {fixable(weak)} cảnh</button>}<CopyButton text={[...weak].sort((a, b) => a.index - b.index).map((w) => noteText(w.scene, w.index, w.problems)).join("\n\n")} label="Chép tất cả ghi chú" /></div>}
    {weak.map(({ scene, index, problems, mended, fixes }) => {
      const src = picture(scene);
      const { scene: filled, added, helps } = fill(scene);
      const outside = problems.find((p) => p.outside)?.outside;
      return (
        <section key={scene.scene_id} aria-label={`Cảnh ${index + 1}`} className={`flex flex-col gap-1.5 p-2 rounded-lg border ${index === current ? "border-pick" : "border-line"}`}>
          <button type="button" onClick={() => onOpen(index)} className="flex items-center gap-2 text-left">
            {src ? <img src={src} alt="" className="w-20 aspect-video rounded shrink-0" /> : <span className="w-20 aspect-video rounded bg-raised shrink-0" />}
            <span className="text-[13px] font-semibold leading-tight">{index + 1}. {scene.title}</span>
          </button>
          <ul className="m-0 p-0 list-none flex flex-col">
            {problems.map((p, i) => (
              <li key={i} className="flex"><button type="button" onClick={() => onOpen(index, p)} className="flex-1 min-w-0 text-left text-[13px] text-warn hover:text-white hover:bg-raised rounded px-1.5 py-1">{p.text}{p.at !== undefined && <span className="text-ink3">{secondOf(p)}</span>}</button><CopyButton bare text={noteText(scene, index, [p])} label="Chép ghi chú này" /></li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={button} onClick={() => onSeen(scene)}>Đã ổn</button>
            {outside && <button type="button" className={button} onClick={() => onFix(index, { ...scene, outside }, `Đã thêm hình nhìn từ ngoài cho cảnh ${index + 1}`)}>Thêm hình nhìn từ ngoài</button>}
            {fixes.length > 0 && <button type="button" className={button} title={fixes.map((f) => f.text).join("\n")} onClick={() => onFix(index, mended, `Công cụ đã sửa ${fixes.length} chỗ ở cảnh ${index + 1}`)}>Để công cụ tự sửa {fixes.length} chỗ</button>}
            {helps && <button type="button" className={button} title={added.map((a) => a.text).join("\n")} onClick={() => onFix(index, filled, `Công cụ đã bù thêm cho cảnh ${index + 1}`)}>Để công cụ tự thêm</button>}
            <button type="button" className={button} onClick={() => onAskGemini(index, problems.map((p) => `- ${p.text}.`).join("\n"))}>Nhờ Gemini</button>
            <CopyButton text={noteText(scene, index, problems)} label="Chép ghi chú" />
          </div>
        </section>
      );
    })}
  </>
);
