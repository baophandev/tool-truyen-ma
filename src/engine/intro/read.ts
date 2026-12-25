import type { DirectorSceneScript, MusicId } from "../types";
import { readGeminiReply } from "../geminiReply";
import { BACKDROPS, COLOR_ON, FONTS, GENRE_LOOK, TEXT_COLORS, type ThumbBackdropId, type ThumbFontId, type ThumbnailSpec, type ThumbTextSide } from "../thumbnail/spec";
import { choose, isRaw, key, loose, num, readThumbnail, text, type Raw, type ThumbSource } from "../thumbnail/read";
import { GENRE_PACKS } from "../youtubePackaging";
import { CUTS, GENRE_MUSIC, introSeconds, KINDS, LONG_INTRO, MAX_SHOTS, MOVES, MUSICS, readingSeconds, SHOT_MAX, SHOT_MIN, SOUNDS, TEXT_AT, type IntroCut, type IntroMove, type IntroShot, type IntroSpec, type IntroTextAt, type TitleShot } from "./spec";

export interface IntroSource extends ThumbSource { filmName: string }
export interface IntroReply { intros: IntroSpec[]; warnings: string[]; cut: boolean }
type Warn = (m: string) => void;
interface Look { backdrop: ThumbBackdropId; font: ThumbFontId }

const comma = (n: number) => n.toFixed(1).replace(".", ",");
const uid = () => Math.random().toString(36).slice(2, 8);
/** Đoạn cuối phim thường là lời giải, lấy lên intro là lộ hết */
const ENDING = 0.85;
const WANDER: IntroMove[] = ["push_in", "pan_right", "push_in", "pan_left"];

/** Hình dựng riêng xếp người theo phía của chữ. Chữ ở giữa thì xếp như chữ ở dưới */
export const sideOf = (at: IntroTextAt): ThumbTextSide => (at === "center" ? "bottom" : at);
const cutFor = (font: ThumbFontId, index: number, kind: IntroShot["kind"]): IntroCut => (!index ? "cut" : font === "story" ? "black" : kind === "title" ? "flash" : "whip");

function readArt(raw: Raw, index: number, textAt: IntroTextAt, look: Look, source: IntroSource, warn: Warn): ThumbnailSpec {
  const layout = key(raw.layout) === "scene" ? undefined : raw.layout;
  // Chữ, màu và kiểu chữ là của cả intro, nên không để bộ đọc ảnh bìa nhắc về chúng
  const art = readThumbnail({ ...raw, layout, scene: undefined, sceneid: undefined, text: "x", highlight: "", textcolor: undefined, textside: sideOf(textAt), font: look.font, backdrop: raw.backdrop ?? raw.background ?? look.backdrop, title: "", badge: "" }, index, source, warn);
  return { ...art, text: "" };
}

const hasArt = (raw: Raw) => Boolean(raw.figures ?? raw.characters ?? raw.actors ?? raw.character ?? raw.figure ?? raw.object ?? raw.prop);

function readShot(input: Raw, index: number, look: Look, source: IntroSource, warn: Warn): IntroShot | undefined {
  const raw = loose(input);
  const sceneId = text(raw.sceneid ?? (isRaw(raw.scene) ? loose(raw.scene).sceneid ?? loose(raw.scene).id : raw.scene));
  let kind = choose<IntroShot["kind"]>(raw.type ?? raw.kind, KINDS, sceneId ? "scene" : hasArt(raw) || raw.layout ? "art" : "text", "Loại hình", warn);
  let scene: DirectorSceneScript | undefined;
  if (kind === "scene") {
    scene = source.scenes.find((s) => key(s.scene_id) === key(sceneId)) ?? source.scenes[Number(/^\s*(?:canh|scene)?[\s_]*(\d+)\s*$/i.exec(sceneId)?.[1] ?? 0) - 1];
    if (!scene) {
      warn(`Không thấy cảnh "${sceneId || "(bỏ trống)"}" trong phim, đã bỏ hình này`);
      if (!text(raw.text)) return undefined;
      kind = "text";
    }
  }
  const words = text(raw.text ?? raw.hook ?? (kind === "title" ? raw.title : undefined)) || (kind === "title" ? source.filmName : "");
  const wantedAt = choose(raw.textat ?? raw.textside ?? raw.textposition, TEXT_AT, kind === "title" ? (hasArt(raw) ? "left" : "center") : kind === "art" ? (key(raw.layout) === "versus" ? "bottom" : "left") : kind === "scene" ? "bottom" : "center", "Chỗ của chữ", warn);
  const count = words.split(/\s+/).filter(Boolean).length;
  if (kind !== "title" && count > 9) warn(`Chữ dài ${count} tiếng, người xem không kịp đọc. Nên từ 2 đến 6 tiếng`);

  const wished = num(raw.seconds ?? raw.duration ?? raw.durationsec, SHOT_MIN, SHOT_MAX, kind === "title" ? 2.4 : 1.4);
  const least = Math.min(SHOT_MAX, Math.max(kind === "title" ? 1.8 : SHOT_MIN, readingSeconds(words)));
  if (wished < least - 0.35) warn(`Hình ngắn quá so với chữ, đã kéo từ ${comma(wished)} lên ${comma(least)} giây cho kịp đọc`);
  let seconds = Math.round(Math.max(wished, least) * 10) / 10;
  const length = scene?.duration_sec || 6;
  if (scene) seconds = Math.min(seconds, Math.max(SHOT_MIN, length));

  const base = {
    id: uid(), seconds, text: words, highlight: text(raw.highlight ?? raw.highlighttext).replace(/\n/g, " "), textAt: wantedAt,
    move: choose(raw.move ?? raw.motion ?? raw.camera, MOVES, kind === "title" || kind === "text" ? "push_in" : WANDER[index % WANDER.length], "Chuyển động", warn),
    cut: choose(raw.cut ?? raw.transition, CUTS, cutFor(look.font, index, kind), "Cách chuyển hình", warn),
    sound: choose(raw.sound ?? raw.sfx, SOUNDS, "auto", "Tiếng động", warn),
  };
  if (kind === "scene" && scene) {
    const position = source.scenes.indexOf(scene) / source.scenes.length;
    if (source.scenes.length >= 6 && position >= ENDING) warn(`Cảnh "${scene.title || scene.scene_id}" nằm gần cuối phim, xem lại kẻo lộ kết`);
    return {
      ...base, kind,
      scene: { id: scene.scene_id, at: Math.min(num(raw.at ?? raw.atsec, 0, length, length * 0.4), Math.max(0, length - seconds)), x: num(raw.x, 0, 100, 50), y: num(raw.y, 0, 100, 50), size: num(raw.zoom ?? raw.size, 1, 3, 1.1) },
    };
  }
  if (kind === "art") return { ...base, kind, art: readArt(raw, index, wantedAt, look, source, warn) };
  if (kind === "title") return { ...base, kind, tagline: text(raw.tagline ?? raw.subtitle), art: titleArt(raw, wantedAt, look, source, warn) };
  return { ...base, kind: "text" };
}

/** Nền của tên phim: có người hay món đồ thì như ảnh bìa, không thì chỉ là nơi chốn mờ */
function titleArt(raw: Raw, textAt: IntroTextAt, look: Look, source: IntroSource, warn: Warn): ThumbnailSpec {
  const art = readArt(raw, 0, textAt, look, source, hasArt(raw) ? warn : () => {});
  return hasArt(raw) ? art : { ...art, figures: [], object: undefined };
}

/** Hình cuối luôn là tên phim, và chỉ có một */
function finish(shots: IntroShot[], look: Look, source: IntroSource, warn: Warn): IntroShot[] {
  const titles = shots.filter((s): s is TitleShot => s.kind === "title");
  let others = shots.filter((s) => s.kind !== "title");
  if (others.length > MAX_SHOTS - 1) {
    warn(`Có ${others.length} hình trước tên phim, đã giữ ${MAX_SHOTS - 1} hình đầu cho gọn`);
    others = others.slice(0, MAX_SHOTS - 1);
  }
  const title = titles.at(-1) ?? (readShot({ type: "title" }, others.length, look, source, () => {}) as TitleShot);
  return [...others, title];
}

export function readIntro(input: Raw, source: IntroSource, warn: Warn): IntroSpec {
  const raw = loose(input);
  const guess = GENRE_LOOK[source.genre];
  const look: Look = { backdrop: choose(raw.backdrop ?? raw.background ?? raw.color, BACKDROPS, guess.backdrops[0], "Màu chủ đạo", warn), font: choose(raw.font, FONTS, guess.font, "Kiểu chữ", warn) };
  const list = ([raw.shots, raw.beats, raw.clips, raw.moments].find(Array.isArray) ?? []) as unknown[];
  const shots = list.filter(isRaw).flatMap((s, i) => readShot(s, i, look, source, warn) ?? []);
  // Vài câu trả lời để tên phim riêng ra ngoài danh sách
  const apart = raw.titlecard ?? (isRaw(raw.title) ? raw.title : undefined);
  if (isRaw(apart) && !shots.some((s) => s.kind === "title")) shots.push(readShot({ ...apart, type: "title" }, shots.length, look, source, warn)!);
  const usual = source.scenes.find((s) => s.audio?.music && s.audio.music !== "none")?.audio?.music;
  const spec: IntroSpec = {
    id: `intro-${Date.now().toString(36)}-${uid()}`, idea: text(raw.idea ?? raw.reason ?? raw.concept), used: false,
    ...look, textColor: choose(raw.textcolor ?? raw.highlightcolor, TEXT_COLORS, COLOR_ON[look.backdrop], "Màu chữ", warn),
    // Cùng bản nhạc với cảnh đầu thì nhạc chạy liền từ intro sang phim
    music: choose(raw.music, MUSICS, (usual ?? GENRE_MUSIC[source.genre]) as MusicId, "Nhạc", warn),
    musicVolume: num(raw.musicvolume, 0, 1, 0.6),
    shots: finish(shots, look, source, warn),
  };
  if (spec.shots.length === 1) warn("Intro chỉ có tên phim, chưa có hình nào gây tò mò");
  const seconds = introSeconds(spec);
  if (seconds > LONG_INTRO) warn(`Intro dài ${comma(seconds)} giây. Nên dưới ${LONG_INTRO} giây, dài hơn người xem dễ bỏ đi`);
  return spec;
}

const looksLikeIntro = (v: unknown): v is Raw => {
  if (!isRaw(v)) return false;
  const k = loose(v);
  return [k.shots, k.beats, k.clips, k.moments].some(Array.isArray);
};

/** Đọc câu trả lời của Gemini thành các intro. Ném lỗi có lời giải thích khi không dùng được gì */
export function readIntros(input: string, source: IntroSource): IntroReply {
  if (!input.trim()) throw new Error("Ô này đang trống. Hãy dán JSON hoặc chọn file.");
  let reply;
  try {
    reply = readGeminiReply(input);
  } catch (err) {
    throw new Error(`Không đọc được JSON. ${err instanceof Error ? err.message : err}. Hãy nhờ Gemini xuất lại khối JSON này.`);
  }
  const found = reply.values.flatMap((v): unknown[] => {
    if (Array.isArray(v)) return v;
    if (!isRaw(v)) return [];
    const list = v.intros ?? v.intro ?? v.options ?? v.variants;
    return Array.isArray(list) ? list : isRaw(list) ? [list] : [v];
  });
  const raws = found.filter((v) => !(isRaw(v) && reply.cut.has(v))).filter(looksLikeIntro);
  if (!raws.length) {
    if (reply.wasCut && found.some(looksLikeIntro)) throw new Error("Câu trả lời của Gemini bị ngắt giữa chừng nên chưa có intro nào đủ. Hãy nhờ Gemini xuất lại.");
    if (found.some((v) => isRaw(v) && (v.backdrop || v.layout))) throw new Error("Đây là JSON ảnh bìa, nạp ở màn hình Ảnh bìa. JSON intro do lời nhắc ở bước 1 của màn hình này tạo ra.");
    if (found.some((v) => isRaw(v) && (v.scene_id || v.dialogue || v.actors))) throw new Error("Đây là JSON cảnh phim, nạp ở màn hình Nạp phim. JSON intro do lời nhắc ở bước 1 của màn hình này tạo ra.");
    throw new Error("Không thấy intro nào trong đoạn vừa dán. Hãy chép cả câu trả lời của Gemini.");
  }
  const warnings: string[] = [];
  const intros = raws.map((r, i) => readIntro(r, source, (m) => { const line = raws.length > 1 ? `Intro ${i + 1}: ${m}` : m; if (!warnings.includes(line)) warnings.push(line); }));
  return { intros, warnings, cut: reply.wasCut };
}

/** Intro dựng sẵn để tự chỉnh, không cần Gemini: ba khoảnh khắc có chuyện nhất ở nửa đầu phim */
export function makeIntro(source: IntroSource): IntroSpec {
  const early = source.scenes.slice(0, Math.max(3, Math.ceil(source.scenes.length * 0.7)));
  const weight = (s: DirectorSceneScript) => (s.audio?.sfx?.length ?? 0) * 3 + (s.actors?.some((a) => a.actions?.length) ? 2 : 0) + (s.actors?.length ? 1 : 0);
  const picks = [...early].sort((a, b) => weight(b) - weight(a)).slice(0, 3).sort((a, b) => early.indexOf(a) - early.indexOf(b));
  const shots = picks.map((s, i) => {
    const loud = s.audio?.sfx?.[0]?.atTimeSec;
    return { type: "scene", scene_id: s.scene_id, seconds: 1.4, at: loud === undefined ? undefined : Math.max(0, loud - 0.3), text: i === picks.length - 1 ? GENRE_PACKS[source.genre].thumbnail : "" };
  });
  return readIntro({ shots: [...shots, { type: "title" }] }, source, () => {});
}

/** Thêm một hình vào trước tên phim */
export function addShot(spec: IntroSpec, raw: Raw, source: IntroSource): IntroSpec {
  const at = spec.shots.length - 1;
  const shot = readShot(raw, at, spec, source, () => {});
  return shot ? { ...spec, shots: [...spec.shots.slice(0, at), shot, spec.shots[at]] } : spec;
}
