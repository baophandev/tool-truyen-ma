import { fillFilm } from "./autoDirect";
import { uniqueIds } from "./filmAssembly";
import { rawScenesOf, readGeminiReply, type GeminiReply } from "./geminiReply";
import { validateDirectorScript } from "./layoutRouter";
import { dressFilm } from "./places";
import { repairFilm } from "./repairFilm";
import { coverScript } from "./scriptCoverage";
import type { DirectorSceneScript, NamedCharacterPreset, NamedEnvironmentPreset } from "./types";

/** PHIM CÓ SẴN: đọc các tập trong thư mục json/ và kich-ban/, nạp cả rắc-co, cảnh và kịch bản trong một lần bấm */

export interface ReadyEpisode {
  number: number;
  /** Tên ghi trong rắc-co */
  title?: string;
  sceneCount: number;
  seconds: number;
  hasRaccord: boolean;
  hasScript: boolean;
  /** Có file JSON không đọc được */
  broken?: boolean;
}
export interface ReadyFilm { folder: string; heading?: string; episodes: ReadyEpisode[] }
export interface EpisodeFiles { raccord: string; scenes: string[]; script: string }
export interface SceneWarnings { label: string; items: string[] }
export interface LoadedEpisode {
  characters: NamedCharacterPreset[];
  environments: NamedEnvironmentPreset[];
  scenes: DirectorSceneScript[];
  script: string;
  /** Những chỗ nên xem lại. Phim vẫn nạp được */
  warnings: SceneWarnings[];
}

async function call<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/phim-san${path}`, { headers: { "x-kho-phim": "1" } });
  } catch {
    throw new Error("Không gọi được công cụ. Cửa sổ chạy npm run dev có còn mở không?");
  }
  // Công cụ chưa khởi động lại từ lúc có tính năng này thì trả về trang HTML
  if (!res.headers.get("content-type")?.includes("json")) throw new Error("Công cụ đang chạy bản cũ. Hãy tắt cửa sổ npm run dev rồi mở lại.");
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error || `Lỗi ${res.status}`);
  return body;
}
export const listReadyFilms = async () => (await call<{ films: ReadyFilm[] }>("")).films;
export const fetchEpisode = (folder: string, number: number) => call<EpisodeFiles>(`/${encodeURIComponent(folder)}/${number}`);

/** "Chữ ký của người đã chết, tập 1: Cuộc gọi lúc chín giờ" là tên phim, rồi tên tập */
const splitTitle = (title: string) => {
  const m = /^(.*?)[\s,.:–—-]*tập\s+\d+\s*[:.–—-]?\s*(.*)$/iu.exec(title.normalize("NFC"));
  return m && m[1].trim() ? { film: m[1].trim(), episode: m[2].trim() } : { film: title, episode: "" };
};
export const filmTitle = (f: ReadyFilm) => {
  const titled = f.episodes.find((e) => e.title)?.title;
  return f.heading || (titled ? splitTitle(titled).film : f.folder);
};
export const episodeTitle = (e: ReadyEpisode) => (e.title ? splitTitle(e.title).episode : "");
/** Tên đặt cho phim khi nạp, cũng dùng để nhận ra tập nào đã nằm trong Kho phim */
export const nameToLoad = (f: ReadyFilm, e: ReadyEpisode) => e.title || (f.episodes.length > 1 ? `${filmTitle(f)}, tập ${e.number}` : filmTitle(f));

/** Lấy các cảnh dùng được trong một câu trả lời JSON, kèm những chỗ công cụ phải bỏ hoặc thay */
export function scenesFromReply(reply: GeminiReply): { scenes: DirectorSceneScript[]; errors: string[]; warnings: SceneWarnings[]; cutId: string | null } {
  const all = rawScenesOf(reply.values);
  const rawScenes = all.filter((s) => !reply.cut.has(s));
  const broken = all.find((s) => reply.cut.has(s));
  const lastWhole = rawScenes[rawScenes.length - 1]?.scene_id;
  // Ngắt ngay giữa hai cảnh thì không có cảnh nào dở, nhưng lượt vẫn thiếu
  const cutId = reply.wasCut ? broken?.scene_id ?? (lastWhole ? `ngay sau ${lastWhole}` : "đầu tiên") : null;

  const validScenes: DirectorSceneScript[] = [];
  const errors: string[] = [];
  const warnings: SceneWarnings[] = [];
  rawScenes.forEach((s, idx) => {
    const cloned = { ...s };
    if (!cloned.scene_id) cloned.scene_id = `scene_${String(idx + 1).padStart(2, "0")}_${Date.now().toString().slice(-4)}`;
    if (!cloned.duration_sec) cloned.duration_sec = 6;
    const val = validateDirectorScript(cloned);
    if (val.normalized) {
      validScenes.push(val.normalized);
      if (val.warnings.length > 0) warnings.push({ label: `Cảnh ${idx + 1}. ${val.normalized.title || val.normalized.scene_id}`, items: val.warnings });
    } else {
      errors.push(`Cảnh ${idx + 1}: ${val.errors.join("; ")}`);
    }
  });
  return { scenes: uniqueIds(validScenes), errors, warnings, cutId };
}

/** Làm đúng những việc hai bước nạp tay vẫn làm: đọc rắc-co, đọc cảnh, điền nơi chốn, sửa chỗ sai, bù chỗ thiếu */
export function prepareEpisode(files: EpisodeFiles): LoadedEpisode {
  let raccord: { characters?: unknown; environments?: unknown } = {};
  if (files.raccord.trim()) {
    try {
      raccord = JSON.parse(files.raccord);
    } catch (err) {
      throw new Error(`File rắc-co bị lỗi cú pháp. ${err instanceof Error ? err.message : err}`);
    }
  }
  const characters = Array.isArray(raccord.characters) ? (raccord.characters as NamedCharacterPreset[]) : [];
  const environments = Array.isArray(raccord.environments) ? (raccord.environments as NamedEnvironmentPreset[]) : [];

  const parts = files.scenes.map((raw, k) => {
    const where = files.scenes.length > 1 ? `File cảnh thứ ${k + 1}` : "File cảnh";
    let read: ReturnType<typeof scenesFromReply>;
    try {
      read = scenesFromReply(readGeminiReply(raw));
    } catch (err) {
      throw new Error(`${where} bị lỗi cú pháp. ${err instanceof Error ? err.message : err}`);
    }
    if (read.cutId) throw new Error(`${where} bị cụt ở cảnh ${read.cutId}, phim sẽ thiếu đoạn sau. Hãy xuất lại file này.`);
    return read;
  });
  const read = uniqueIds(parts.flatMap((p) => p.scenes));
  if (!read.length) throw new Error("Tập này chưa có cảnh nào dùng được.");

  const mended = repairFilm(dressFilm(read, environments), { cast: characters }).scenes;
  const warnings = parts.flatMap((p) => p.warnings);
  const errors = parts.flatMap((p) => p.errors);
  if (errors.length) warnings.unshift({ label: `Đã bỏ ${errors.length} cảnh không đọc được`, items: errors });
  if (!characters.length && !environments.length) warnings.unshift({ label: "Tập này chưa có rắc-co", items: ["Các cảnh vẫn xem được, nhưng màn hình Nhân vật sẽ trống."] });
  if (files.script.trim()) {
    const cover = coverScript(files.script, read.map((s) => s.dialogue ?? ""));
    const items = [
      ...cover.missing.map((g) => `Sót ${g.words} từ ${g.afterScene < 0 ? "ở đầu phim" : `sau cảnh ${g.afterScene + 1}`}: "${g.text}"`),
      ...cover.changed.map((c) => `Cảnh ${c.scene + 1} sai chữ: "${c.dialogue}"`),
      ...cover.extra.map((c) => `Cảnh ${c.scene + 1} có lời không thuộc kịch bản: "${c.dialogue}"`),
      ...(cover.reachedWords < cover.totalWords ? [`Phim mới kể tới từ thứ ${cover.reachedWords} trên ${cover.totalWords} của kịch bản`] : []),
    ];
    if (items.length) warnings.push({ label: "Lời kể chưa khớp kịch bản", items });
  }
  return { characters, environments, scenes: fillFilm(mended).scenes, script: files.script, warnings };
}
