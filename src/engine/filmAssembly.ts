import type { DirectorSceneScript } from "./types";
import { storyScenes } from "./footage";
import { coverScript, sameWords } from "./scriptCoverage";

/** Cùng mã và cùng lời kể mới là một cảnh. Gemini hay đánh số lại từ 01 ở lượt sau, nên chỉ nhìn mã là đè nhầm */
export const isSameScene = (a: DirectorSceneScript, b: DirectorSceneScript) =>
  a.scene_id === b.scene_id && (a.dialogue?.trim() || b.dialogue?.trim() ? sameWords(a.dialogue, b.dialogue) : a.title === b.title);

/** Mỗi cảnh trong phim một mã riêng, vì giọng đọc được gắn theo mã */
export function uniqueIds(scenes: DirectorSceneScript[], taken: Iterable<string> = []): DirectorSceneScript[] {
  const used = new Set(taken);
  return scenes.map((s) => {
    let id = s.scene_id;
    for (let n = 2; used.has(id); n++) id = `${s.scene_id}_${n}`;
    used.add(id);
    return id === s.scene_id ? s : { ...s, scene_id: id };
  });
}

export interface JoinResult {
  scenes: DirectorSceneScript[];
  /** Cảnh đầu tiên vừa đổi, để mở ra xem */
  firstIndex: number;
  replaced: number;
  added: number;
  renamed: number;
  /** Cảnh mới được chèn vào giữa phim, sau cảnh thứ mấy. null khi nối vào cuối */
  insertedAfter: number | null;
}

/**
 * Ghép một lượt của Gemini vào phim đang có.
 * Cảnh đã có thì thay đúng chỗ. Cảnh mới thì nối vào cuối, hoặc chèn vào giữa nếu kịch bản cho biết nó là đoạn bị sót.
 */
export function joinScenes(film: DirectorSceneScript[], incoming: DirectorSceneScript[], script = ""): JoinResult {
  const scenes = [...film];
  const fresh: DirectorSceneScript[] = [];
  let firstIndex = Infinity, replaced = 0;
  for (const s of incoming) {
    const at = scenes.findIndex((f) => isSameScene(f, s));
    if (at < 0) fresh.push(s);
    else { scenes[at] = s; replaced++; firstIndex = Math.min(firstIndex, at); }
  }
  const named = uniqueIds(fresh, scenes.map((s) => s.scene_id));
  const renamed = named.filter((s, k) => s !== fresh[k]).length;

  let insertAt = scenes.length;
  if (script.trim() && named.length && scenes.length) {
    const old = coverScript(script, scenes.map((s) => s.dialogue ?? "")).matches;
    const start = coverScript(script, named.map((s) => s.dialogue ?? "")).matches.find((m) => m.range)?.range?.[0];
    if (start !== undefined) {
      const after = old.findIndex((m) => m.range && m.range[0] > start);
      if (after >= 0) insertAt = after;
    }
  }
  scenes.splice(insertAt, 0, ...named);
  if (named.length) firstIndex = Math.min(firstIndex, insertAt);
  return {
    scenes, replaced, renamed, added: named.length,
    firstIndex: Number.isFinite(firstIndex) ? firstIndex : 0,
    insertedAfter: named.length && insertAt < scenes.length - named.length ? insertAt : null,
  };
}

/** Lời nhắc cho lượt kế tiếp. Có đủ tình trạng cuối phim nên dùng được cả khi mở cuộc trò chuyện mới */
export function nextRoundPrompt(script: string, film: DirectorSceneScript[]): string | null {
  const scenes = storyScenes(film);
  if (!scenes.length) return null;
  const cover = coverScript(script, scenes.map((s) => s.dialogue ?? ""));
  if (cover.reachedWords >= cover.totalWords) return null;
  const last = scenes[scenes.length - 1];
  const people = last.actors.map((a) => {
    const mood = [...(a.actions ?? [])].reverse().find((x) => "mood" in x && x.mood) as { mood?: string } | undefined;
    return {
      id: a.id, base: a.base, costume: a.costume, face: a.face, pose: [...(a.actions ?? [])].reverse().find((x) => x.toPose)?.toPose ?? a.motion?.endPose ?? a.pose, facing: a.facing,
      slot: a.motion?.targetSlot ?? a.slot, offsetX: a.motion?.targetOffsetX ?? a.offsetX ?? 0,
      mood: mood?.mood ?? a.mood, heldItem: a.heldItem, shoulderItem: a.shoulderItem, headItem: a.headItem, accentColor: a.accentColor, accentPart: a.accentPart,
    };
  });
  const state = {
    theme: last.theme, place: last.place, tone: last.tone, lighting: last.lighting, ambience: last.audio?.ambience, music: last.audio?.music,
    genre: scenes.find((s) => s.genre)?.genre, characters: people,
  };
  return [
    `Tiếp tục, xuất lượt kế tiếp (6 đến 8 cảnh) theo đúng skill, trong một khối \`\`\`json\`\`\` duy nhất.`,
    ``,
    `- Phim đã có ${scenes.length} cảnh, kể hết ${cover.reachedWords} trên ${cover.totalWords} từ.`,
    `- Lời kể đã dùng tới: "…${cover.lastWords}"`,
    `- Lượt này bắt đầu đúng từ: "${cover.nextWords}…"`,
    `- Giữ nguyên văn kịch bản, không bỏ và không kể lại câu nào.`,
    `- scene_id không được trùng cảnh cũ. Đánh số tiếp từ ${scenes.length + 1}.`,
    ``,
    `Tình trạng ở cuối cảnh vừa rồi (${last.title ?? last.scene_id}):`,
    JSON.stringify(state),
  ].join("\n");
}

/** Lời nhắc viết thêm các đoạn bị sót và sửa các cảnh sai chữ */
export function missingPrompt(script: string, film: DirectorSceneScript[]): string | null {
  const scenes = storyScenes(film);
  const cover = coverScript(script, scenes.map((s) => s.dialogue ?? ""));
  if (!cover.missing.length && !cover.changed.length) return null;
  const id = (k: number) => scenes[k]?.scene_id ?? "đầu phim";
  return [
    `Công cụ dò với kịch bản gốc và thấy các chỗ dưới đây chưa đúng. Trả về một khối \`\`\`json\`\`\` duy nhất, chỉ gồm các cảnh cần viết thêm hoặc sửa, mỗi cảnh đủ mọi trường.`,
    ...(cover.missing.length ? [``, `VIẾT THÊM CẢNH cho đoạn bị sót, scene_id mới, giữ nguyên văn:`, ...cover.missing.map((g) => `- Sau cảnh ${id(g.afterScene)}: "${g.text}"`)] : []),
    ...(cover.changed.length ? [``, `SỬA dialogue cho đúng nguyên văn, giữ nguyên scene_id:`, ...cover.changed.map((c) => `- ${id(c.scene)}: đang là "${c.dialogue}", kịch bản là "${c.script}"`)] : []),
  ].join("\n");
}
