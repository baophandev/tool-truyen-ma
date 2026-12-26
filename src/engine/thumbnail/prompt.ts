import type { DirectorSceneScript, FilmGenreId } from "../types";
import skill from "../../../skill/5. Ảnh bìa.txt?raw";
import { DETAIL_RULES, STRUCTURE_RULES } from "../placementRules";
import { storyScenes } from "../footage";
import { PLACES, placeOf } from "../places";
import { ACCENT_COLOR_CATALOG } from "../silhouette/style";
import { GENRE_PACKS } from "../youtubePackaging";
import type { CastMember } from "./spec";

export interface BriefFilm { name: string; genre: FilmGenreId; scenes: DirectorSceneScript[]; script: string; cast: CastMember[] }

const count = <T extends string>(ids: T[]): T[] => {
  const n = new Map<T, number>();
  ids.forEach((id) => n.set(id, (n.get(id) ?? 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id);
};

/** Những gì Gemini cần biết về phim để nghĩ ảnh bìa, gọn hơn nhiều so với cả JSON phim */
export function filmBrief({ name, genre, scenes: all, script, cast }: BriefFilm): string {
  const scenes = storyScenes(all);
  const props = count(scenes.flatMap((s) => [
    ...(s.environment_items ?? []).map((i) => i.asset_id), ...(s.details ?? []).map((d) => d.asset_id), ...(s.actors ?? []).flatMap((a) => (a.heldItem && a.heldItem !== "none" ? [a.heldItem] : [])),
  ])).slice(0, 24);
  const told = scenes.map((s, i) => `${i + 1}. [${s.scene_id}] ${s.title || ""}${s.dialogue?.trim() ? `: ${s.dialogue.trim().replace(/\s+/g, " ")}` : " (không lời)"}`);
  return [
    `## DỮ LIỆU PHIM`,
    ``,
    `Tên phim: ${name}`,
    `Thể loại: ${GENRE_PACKS[genre].label} (${genre})`,
    ``,
    `Nhân vật, người có nhiều cảnh nhất đứng đầu:`,
    ...cast.map((c) => {
      const color = c.look.accentColor && c.look.accentColor !== "none" ? `, màu nhận dạng: ${ACCENT_COLOR_CATALOG.find((a) => a.id === c.look.accentColor)?.name.toLowerCase()}` : "";
      return `- ${c.id}: ${c.name}${color}, ${c.scenes} cảnh${c.description ? `. ${c.description.replace(/\s+/g, " ")}` : ""}`;
    }),
    ``,
    `Nơi chốn (place): ${count(scenes.map(placeOf)).map((p) => `${p} (${PLACES[p].name})`).join(", ") || "chưa có"}`,
    ``,
    `Món đồ trong phim (asset_id): ${props.map((id) => `${id} (${(STRUCTURE_RULES as Record<string, { name: string }>)[id]?.name ?? (DETAIL_RULES as Record<string, { name: string }>)[id]?.name ?? id})`).join(", ") || "chưa có"}`,
    ``,
    ...(told.length ? [`Lời kể từng cảnh:`, ...told] : [`Kịch bản:`, script.trim() || "(chưa có)"]),
  ].join("\n");
}

/** Dán một lần vào Gemini là đủ: cả hướng dẫn lẫn dữ liệu của phim đang mở */
export const thumbnailPrompt = (film: BriefFilm): string => `${skill.trim()}\n\n---\n\n${filmBrief(film)}\n\n---\n\nHãy xuất JSON bốn ảnh bìa cho phim này.`;
