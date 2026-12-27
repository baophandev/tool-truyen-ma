import type { DirectorSceneScript } from "./types";
import { storyScenes } from "./footage";
import { coverScript, plain, sameWords, wordsOf } from "./scriptCoverage";

/** Cùng mã và cùng lời kể mới là một cảnh. Gemini hay đánh số lại từ 01 ở lượt sau, nên chỉ nhìn mã là đè nhầm */
export const isSameScene = (a: DirectorSceneScript, b: DirectorSceneScript) =>
  a.scene_id === b.scene_id && (a.dialogue?.trim() || b.dialogue?.trim() ? sameWords(a.dialogue, b.dialogue) : a.title === b.title);

/** Cảnh vừa nạp có vẻ là bản sửa của một cảnh trong phim, nhưng chưa chắc nên phải hỏi */
export interface Lookalike {
  scene: DirectorSceneScript;
  /** Cảnh thứ mấy trong phim, tính từ 0 */
  at: number;
  /** Trùng mã mà lời khác, hay trùng lời mà mã khác */
  by: "id" | "words";
}
/** Câu ngắn hơn chừng này hay lặp lại trong truyện, nên trùng lời chưa nói lên gì */
const TELLING_WORDS = 6;
/** Những cảnh vừa nạp giống một cảnh đã có mà `isSameScene` không dám nhận */
export function lookalikes(film: DirectorSceneScript[], incoming: DirectorSceneScript[]): Lookalike[] {
  const taken = new Set(incoming.map((s) => film.findIndex((f) => isSameScene(f, s))).filter((at) => at >= 0));
  return incoming.flatMap((scene): Lookalike[] => {
    if (film.some((f) => isSameScene(f, scene))) return [];
    const byId = film.findIndex((f, k) => !taken.has(k) && f.scene_id === scene.scene_id);
    const words = plain(scene.dialogue);
    const at = byId >= 0 ? byId : words.split(" ").length >= TELLING_WORDS ? film.findIndex((f, k) => !taken.has(k) && plain(f.dialogue) === words) : -1;
    if (at < 0) return [];
    taken.add(at);
    return [{ scene, at, by: byId >= 0 ? "id" : "words" }];
  });
}
/** Lời của các cảnh này có phải đoạn kịch bản phim chưa kể không. Đúng thì đây là lượt mới đánh số lại từ đầu, không phải bản sửa */
export function tellsNewPart(film: DirectorSceneScript[], found: Lookalike[], script: string): boolean {
  if (!script.trim() || !found.length) return false;
  const lines = found.map((l) => l.scene.dialogue ?? "");
  const cover = coverScript(script, [...film.map((s) => s.dialogue ?? ""), ...lines]);
  const old = new Set([...cover.extra, ...cover.repeated].map((x) => x.scene - film.length));
  const size = (l: string) => wordsOf(l).length;
  const all = lines.reduce((n, l) => n + size(l), 0);
  return all > 0 && lines.reduce((n, l, k) => n + (old.has(k) ? 0 : size(l)), 0) >= all * 0.8;
}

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

/** Kịch bản sót nhiều đoạn quá thì chỉ thử ngần này đoạn đầu */
const MOST_GAPS = 24;
/**
 * Lượt mới nằm ở đâu trong phim: cuối phim, hay đúng một đoạn bị sót ở giữa.
 * Thử cả lượt ở từng chỗ rồi dò với kịch bản, chỗ nào khớp nhất thì lấy. Không nhìn riêng câu đầu của lượt,
 * vì câu đó có thể lặp lại nhiều lần trong truyện ("Cốc. Cốc. Cốc."). Ngang nhau thì nối vào cuối.
 */
function bestSpot(film: DirectorSceneScript[], added: DirectorSceneScript[], script: string): number {
  const lines = film.map((s) => s.dialogue ?? ""), more = added.map((s) => s.dialogue ?? "");
  /** Số chữ không khớp: sót, kể lại, lạ, và kể sai thứ tự */
  const misfit = (at: number) => {
    const c = coverScript(script, [...lines.slice(0, at), ...more, ...lines.slice(at)]);
    const long = (list: { dialogue: string }[]) => list.reduce((n, x) => n + wordsOf(x.dialogue).length, 0);
    let reached = 0, backwards = 0;
    for (const { range } of c.matches) if (range) { if (range[0] < reached) backwards += range[1] - range[0]; reached = Math.max(reached, range[1]); }
    return c.missing.reduce((n, g) => n + g.words, 0) + long(c.extra) + long(c.repeated) + backwards;
  };
  let best = film.length, least = misfit(film.length);
  if (!least) return best;
  const gaps = [...new Set(coverScript(script, lines).missing.map((g) => g.afterScene + 1))].slice(0, MOST_GAPS);
  for (const at of gaps) {
    const n = misfit(at);
    if (n < least) { best = at; least = n; }
  }
  return best;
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
 * `replacing`: mã cảnh vừa nạp ứng với mã cảnh trong phim mà người dùng đã bảo thay.
 * Cảnh đã có thì thay đúng chỗ. Cảnh mới thì nối vào cuối, hoặc chèn vào giữa nếu kịch bản cho biết nó là đoạn bị sót.
 */
export function joinScenes(film: DirectorSceneScript[], incoming: DirectorSceneScript[], script = "", replacing?: ReadonlyMap<string, string>): JoinResult {
  const scenes = [...film];
  const fresh: DirectorSceneScript[] = [];
  let firstIndex = Infinity, replaced = 0;
  for (const s of incoming) {
    const told = replacing?.get(s.scene_id);
    const at = scenes.findIndex((f) => (told ? f.scene_id === told : isSameScene(f, s)));
    if (at < 0) fresh.push(s);
    else { scenes[at] = told && told !== s.scene_id ? { ...s, scene_id: told } : s; replaced++; firstIndex = Math.min(firstIndex, at); }
  }
  const named = uniqueIds(fresh, scenes.map((s) => s.scene_id));
  const renamed = named.filter((s, k) => s !== fresh[k]).length;

  const insertAt = script.trim() && named.length && scenes.length ? bestSpot(scenes, named, script) : scenes.length;
  scenes.splice(insertAt, 0, ...named);
  if (named.length) firstIndex = Math.min(firstIndex, insertAt);
  return {
    scenes, replaced, renamed, added: named.length,
    firstIndex: Number.isFinite(firstIndex) ? firstIndex : 0,
    insertedAfter: named.length && insertAt < scenes.length - named.length ? insertAt : null,
  };
}

/** Số cảnh mỗi lượt Gemini, và những mức để chọn */
export const ROUND_SIZES = [8, 12, 20, 30] as const;
export const DEFAULT_ROUND = 20;

/** Lời nhắc cho lượt kế tiếp. Có đủ tình trạng cuối phim nên dùng được cả khi mở cuộc trò chuyện mới */
export function nextRoundPrompt(script: string, film: DirectorSceneScript[], size: number = DEFAULT_ROUND): string | null {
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
    `Tiếp tục, xuất lượt kế tiếp (${size} cảnh, hết kịch bản thì ít hơn) theo đúng skill, trong một khối \`\`\`json\`\`\` duy nhất.`,
    `Cảnh cuối lượt phải kỹ như cảnh đầu lượt: đủ động tác, tâm trạng, góc máy. Không đủ chỗ viết thì dừng sau một cảnh đã viết trọn, đóng mảng JSON lại, rồi báo đã xong mấy cảnh.`,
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
