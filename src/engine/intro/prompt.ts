import type { DirectorSceneScript } from "../types";
import skill from "../../../skill/6. Intro.txt?raw";
import { actionName } from "../acting";
import { storyScenes } from "../footage";
import { filmBrief, type BriefFilm } from "../thumbnail/prompt";
import { SOUNDS, type IntroSound } from "./spec";

const sec = (n: number) => String(Math.round(n * 10) / 10);
/** Những giây có chuyện xảy ra trong cảnh, để Gemini chọn đúng khoảnh khắc thay vì đoán */
function momentsOf(scene: DirectorSceneScript): string[] {
  const names = new Map((scene.actors ?? []).map((a) => [a.id, a.name || a.id]));
  return [
    ...(scene.audio?.sfx ?? []).map((c) => ({ at: c.atTimeSec, what: `tiếng ${(SOUNDS[c.id as IntroSound] ?? c.id).toLowerCase().replace(/^tiếng /, "")}` })),
    ...(scene.actors ?? []).flatMap((a) => (a.actions ?? []).map((x) => ({ at: x.atSec ?? 0, what: `${names.get(a.id)} ${actionName(x.do).toLowerCase()}` }))),
  ].filter((m) => Number.isFinite(m.at)).sort((a, b) => a.at - b.at).slice(0, 8).map((m) => `${sec(m.at)} ${m.what}`);
}
export function momentBrief(scenes: DirectorSceneScript[]): string {
  return [
    `Độ dài từng cảnh và giây có chuyện xảy ra, để chọn \`at\`:`,
    ...storyScenes(scenes).map((s) => {
      const moments = momentsOf(s);
      const cast = (s.actors ?? []).map((a) => a.id).join(", ");
      return `- ${s.scene_id}: dài ${sec(s.duration_sec || 6)} giây, ${cast ? `có ${cast}` : "không có người"}${moments.length ? `. ${moments.join("; ")}` : ""}`;
    }),
  ].join("\n");
}

/** Dán một lần vào Gemini là đủ: cả hướng dẫn lẫn dữ liệu của phim đang mở */
export const introPrompt = (film: BriefFilm): string => `${skill.trim()}\n\n---\n\n${filmBrief(film)}\n\n${momentBrief(film.scenes)}\n\n---\n\nHãy xuất JSON ba intro cho phim này.`;
