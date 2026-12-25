import type { DetailId, DirectorSceneScript, FilmGenreId, StructureId } from "../types";
import { GESTURES, POSTURES } from "../acting";
import { readGeminiReply } from "../geminiReply";
import { validateDirectorScript } from "../layoutRouter";
import { DETAIL_RULES, STRUCTURE_RULES } from "../placementRules";
import { PLACES, placeOf } from "../places";
import { arrange, rearrange, BACKDROPS, COLOR_ON, FONTS, FRAMES, GENRE_LOOK, LAYOUTS, lookFor, MARKS, TEXT_COLORS, TEXT_SIDES, type CastMember, type ThumbFigure, type ThumbnailSpec } from "./spec";

export interface ThumbReply {
  thumbs: ThumbnailSpec[];
  /** Những chỗ JSON ghi thiếu hoặc sai mã, và công cụ đã thay bằng gì */
  warnings: string[];
  /** Câu trả lời bị ngắt giữa chừng nên bỏ ảnh cuối */
  cut: boolean;
}
export interface ThumbSource { scenes: DirectorSceneScript[]; cast: CastMember[]; genre: FilmGenreId }

export type Raw = Record<string, any>;
export const isRaw = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
export const key = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
/** Gemini hay đổi kiểu viết tên trường: text_side, textSide, text-side đều là một */
export const loose = (raw: Raw): Raw => Object.fromEntries(Object.entries(raw).map(([k, v]) => [key(k), v]));
export const text = (v: unknown): string => (Array.isArray(v) ? v.map(String).join("\n") : typeof v === "string" || typeof v === "number" ? String(v) : "").trim();
export const num = (v: unknown, min: number, max: number, otherwise: number) => {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : otherwise;
};

/** Cách gọi khác mà AI hay viết */
const ALIASES: Record<string, string> = {
  closeup: "bust", chest: "bust", medium: "waist", halfbody: "waist", fullbody: "full", extremecloseup: "face", eyes: "face",
  cam: "orange", do: "red", vang: "yellow", trang: "white", xanh: "blue", tim: "violet", purple: "violet", hong: "pink", cyan: "teal", turquoise: "teal", gold: "yellow", black: "violet", crimson: "red",
  center: "bottom", middle: "bottom", trai: "left", phai: "right", tren: "top", duoi: "bottom",
  single: "hero", portrait: "hero", faceoff: "versus", vs: "versus", confrontation: "versus", giant: "looming", shadow: "looming", mystery: "discovery", reveal: "discovery", prop: "object", item: "object", screenshot: "scene",
  bold: "block", serif: "story", rounded: "round",
};
export function choose<T extends string>(raw: unknown, known: Record<T, string | { name: string }>, otherwise: T, what: string, warn: (m: string) => void): T {
  if (raw === undefined || raw === null || raw === "") return otherwise;
  const k = key(raw);
  const ids = Object.keys(known) as T[];
  const hit = ids.find((id) => key(id) === k) ?? ids.find((id) => id === ALIASES[k]);
  if (hit) return hit;
  const used = known[otherwise] as string | { name: string };
  warn(`${what} "${String(raw)}" không có trong công cụ, đã dùng "${typeof used === "string" ? used : used.name}"`);
  return otherwise;
}

/** Tâm trạng AI hay viết bằng từ khác */
const MOOD_ALIASES: Record<string, string> = { scared: "afraid", fear: "afraid", fearful: "afraid", terrified: "afraid", surprised: "shocked", surprise: "shocked", calm: "neutral", smile: "happy", smiling: "happy", worried: "suspicious", anxious: "afraid", furious: "angry", serious: "determined" };

/** Tìm người theo mã, rồi tới tên, để JSON ghi "Anh Minh" hay "char_minh" đều ra đúng người */
function findCast(who: unknown, cast: CastMember[]): CastMember | undefined {
  const k = key(who);
  if (!k) return undefined;
  return cast.find((c) => key(c.id) === k || key(c.name) === k) ?? (k.length > 2 ? cast.find((c) => key(c.name).includes(k) || key(c.id).includes(k) || (key(c.name).length > 2 && k.includes(key(c.name)))) : undefined);
}

function readFigures(raw: Raw, spots: ReturnType<typeof arrange>["figures"], cast: CastMember[], warn: (m: string) => void): ThumbFigure[] {
  const list = [raw.figures, raw.characters, raw.actors, raw.people].find(Array.isArray) as unknown[] | undefined;
  const single = raw.figure ?? raw.character;
  const given = (list ?? (single === undefined ? [] : [single])).map((v) => (isRaw(v) ? loose(v) : { character: v } as Raw)).filter((f) => Object.keys(f).length);
  if (given.length > 3) warn(`Ảnh có ${given.length} người, đã giữ 3 người đầu. Nhiều hơn thì thu nhỏ không nhìn ra ai`);
  return given.slice(0, 3).map((f, i): ThumbFigure => {
    const spot = spots[i];
    const who = f.character ?? f.id ?? f.who ?? f.name ?? f.characterid ?? f.actorid;
    let member = findCast(who, cast);
    if (!member && !f.base) {
      member = cast.find((c) => !given.some((g) => findCast(g.character ?? g.id ?? g.who ?? g.name, cast) === c)) ?? cast[0];
      if (member) warn(`Nhân vật "${text(who) || "(bỏ trống)"}" không có trong phim, đã thay bằng ${member.name}`);
    }
    // Mượn bộ kiểm của cảnh phim để sửa mã sai, nên ảnh bìa và phim hiểu JSON giống nhau
    const action = text(f.action ?? f.do ?? f.gesture);
    const checked = validateDirectorScript({
      scene_id: "thumb", theme: "rural_graveyard", dialogue: "", duration_sec: 6,
      actors: [{
        ...(member?.look ?? { base: f.base, costume: f.costume, face: f.face, headItem: f.headitem, shoulderItem: f.shoulderitem, accentColor: f.accentcolor, accentPart: f.accentpart, scale: f.scale }),
        id: "thumb_actor", slot: "center", facing: f.facing ?? spot.facing, pose: f.pose ?? "pose_standing", mood: MOOD_ALIASES[key(f.mood ?? f.emotion)] ?? f.mood ?? f.emotion,
        heldItem: f.helditem ?? f.holding, actions: action ? [{ do: action, atSec: 0 }] : [],
      }],
    });
    checked.warnings.filter((m) => /không có trong công cụ/.test(m)).forEach((m) => warn(m.replace('"thumb_actor"', member?.name ?? (text(who) || "thêm vào"))));
    const mood = f.mood ?? f.emotion;
    if (mood && !checked.normalized!.actors[0].mood) warn(`Tâm trạng "${text(mood)}" không có trong công cụ, đã bỏ`);
    const a = checked.normalized!.actors[0];
    const done = a.actions?.[0]?.do;
    const view = key(f.view);
    const looks = key(f.facing);
    const id = member?.id ?? (text(who) || `extra_${i + 1}`);
    return {
      who: id,
      look: member ? undefined : lookFor({ who: "" } as ThumbFigure, [{ id: "", name: "", description: "", scenes: 0, look: a }]),
      ...spot,
      frame: choose(f.frame ?? f.shot, FRAMES, spot.frame, "Cỡ hình", warn),
      x: num(f.x, 0, 100, spot.x), y: num(f.y, -60, 60, spot.y), size: num(f.size, 0.3, 2, spot.size),
      facing: looks === "left" || looks === "right" ? looks : spot.facing,
      behind: typeof f.behind === "boolean" ? f.behind : spot.behind,
      view: view === "back" || view === "front" ? view : undefined,
      mood: a.mood, pose: a.pose,
      action: done && (GESTURES[done] || POSTURES[done]) ? done : undefined,
      heldItem: a.heldItem && a.heldItem !== "none" ? a.heldItem : undefined,
    };
  });
}

function readObject(raw: Raw, spot: ReturnType<typeof arrange>["object"], warn: (m: string) => void): ThumbnailSpec["object"] {
  const v = raw.object ?? raw.prop ?? raw.item;
  if (!v || v === "none") return undefined;
  const o = isRaw(v) ? loose(v) : ({ assetid: v } as Raw);
  const wanted = text(o.assetid ?? o.asset ?? o.id ?? o.item);
  if (!wanted || wanted === "none") return undefined;
  const all = [...Object.keys(STRUCTURE_RULES), ...Object.keys(DETAIL_RULES)];
  const k = key(wanted);
  const id = all.find((a) => key(a) === k) ?? all.find((a) => key(a.replace(/^(item|detail|structure)_/, "")) === k.replace(/^(item|detail|structure)/, ""));
  if (!id) {
    warn(`Món đồ "${wanted}" không có trong công cụ, đã bỏ`);
    return undefined;
  }
  return { id: id as StructureId | DetailId, x: num(o.x, 0, 100, spot.x), y: num(o.y, 10, 130, spot.y), size: num(o.size, 0.2, 3, spot.size), mark: choose(o.mark ?? raw.mark, MARKS, "none", "Dấu chỉ", warn) };
}

export function readThumbnail(input: Raw, index: number, source: ThumbSource, warn: (m: string) => void): ThumbnailSpec {
  const raw = loose(input);
  const look = GENRE_LOOK[source.genre];
  const people = [raw.figures, raw.characters, raw.actors, raw.people].find(Array.isArray)?.length ?? (raw.character || raw.figure ? 1 : 0);
  const guess = raw.sceneid || raw.scene ? "scene" : raw.object && !people ? "object" : people > 1 ? "versus" : "hero";
  let layout = choose(raw.layout, LAYOUTS, guess, "Bố cục", warn);
  const backdrop = choose(raw.backdrop ?? raw.background ?? raw.color, BACKDROPS, look.backdrops[index % look.backdrops.length], "Màu nền", warn);
  const textSide = choose(raw.textside ?? raw.textposition, TEXT_SIDES, layout === "versus" ? "bottom" : "left", "Phía của chữ", warn);
  const spots = arrange(layout, textSide, people);
  const figures = layout === "scene" ? [] : readFigures(raw, spots.figures, source.cast, warn);
  const object = layout === "scene" ? undefined : readObject(raw, spots.object, warn);

  let scene: ThumbnailSpec["scene"];
  if (layout === "scene") {
    const s = isRaw(raw.scene) ? loose(raw.scene) : {};
    const id = text(raw.sceneid ?? s.sceneid ?? s.id ?? raw.scene);
    const found = source.scenes.find((c) => key(c.scene_id) === key(id));
    if (!found) warn(`Không thấy cảnh "${id || "(bỏ trống)"}" trong phim${source.scenes.length ? ", đã lấy cảnh đầu" : ""}`);
    const use = found ?? source.scenes[0];
    if (use) scene = { id: use.scene_id, at: num(raw.at ?? raw.atsec ?? s.at, 0, use.duration_sec || 6, (use.duration_sec || 6) * 0.4), x: num(raw.x ?? s.x, 0, 100, 50), y: num(raw.y ?? s.y, 0, 100, 50), size: num(raw.size ?? s.size ?? raw.zoom, 1, 3, 1.15) };
  }
  if (layout !== "scene" && !figures.length && !object && source.cast.length) {
    figures.push(...readFigures({ figures: [{ character: source.cast[0].id }] }, arrange(layout = "hero", textSide, 1).figures, source.cast, warn));
    warn("Ảnh không có người hay món đồ nào, đã đưa nhân vật chính vào");
  }

  const words = text(raw.text ?? raw.hook ?? raw.maintext ?? raw.lines);
  const count = words.split(/\s+/).filter(Boolean).length;
  if (!count) warn("Chưa có chữ trên ảnh, bạn gõ thêm ở cột phải");
  if (count > 7) warn(`Chữ trên ảnh dài ${count} tiếng, trên điện thoại sẽ khó đọc. Nên còn 2 đến 5 tiếng`);
  const wantedPlace = source.scenes.length ? placeOf(source.scenes[0]) : "alley";
  const place = choose(raw.place, PLACES, scene ? placeOf(source.scenes.find((c) => c.scene_id === scene!.id)!) : wantedPlace, "Nơi chốn", warn);
  return {
    id: `bia-${Date.now().toString(36)}-${index + 1}-${Math.random().toString(36).slice(2, 6)}`,
    idea: text(raw.idea ?? raw.reason ?? raw.concept), title: text(raw.title ?? raw.youtubetitle),
    layout, place, backdrop, textSide,
    text: words, highlight: text(raw.highlight ?? raw.highlighttext).replace(/\n/g, " "),
    textColor: choose(raw.textcolor ?? raw.highlightcolor, TEXT_COLORS, COLOR_ON[backdrop], "Màu chữ", warn),
    font: choose(raw.font, FONTS, look.font, "Kiểu chữ", warn),
    badge: text(raw.badge), figures, object, scene,
  };
}

const LIST_KEYS = ["thumbnails", "thumbnail", "thumbs", "covers", "options", "variants"];
const looksLikeThumb = (v: unknown): v is Raw => {
  if (!isRaw(v)) return false;
  const k = loose(v);
  // Cảnh phim cũng có actors, nên phải có ít nhất một dấu hiệu chỉ ảnh bìa mới có
  return !k.dialogue && !k.environmentitems && ["layout", "backdrop", "textside", "highlight", "figures", "hook"].some((n) => n in k);
};

/** Đọc câu trả lời của Gemini thành các ảnh bìa. Ném lỗi có lời giải thích khi không dùng được gì */
export function readThumbnails(input: string, source: ThumbSource): ThumbReply {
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
    const list = LIST_KEYS.map((k) => v[k]).find((x) => x !== undefined);
    return Array.isArray(list) ? list : isRaw(list) ? [list] : [v];
  });
  const whole = found.filter((v) => !(isRaw(v) && reply.cut.has(v)));
  const raws = whole.filter(looksLikeThumb);
  if (!raws.length) {
    if (reply.wasCut && found.some(looksLikeThumb)) throw new Error("Câu trả lời của Gemini bị ngắt giữa chừng nên chưa có ảnh nào đủ. Hãy nhờ Gemini xuất lại.");
    if (found.some((v) => isRaw(v) && (v.scene_id || v.dialogue || v.actors))) throw new Error("Đây là JSON cảnh phim. JSON ảnh bìa do lời nhắc ở bước 1 tạo ra, còn cảnh phim thì nạp ở màn hình Nạp phim.");
    throw new Error("Không thấy ảnh bìa nào trong đoạn vừa dán. Hãy chép cả câu trả lời của Gemini.");
  }
  const warnings: string[] = [];
  const thumbs = raws.map((r, i) => readThumbnail(r, i, source, (m) => { const line = raws.length > 1 ? `Ảnh ${i + 1}: ${m}` : m; if (!warnings.includes(line)) warnings.push(line); }));
  return { thumbs, warnings, cut: reply.wasCut };
}

/** Đổi bố cục, và thêm vào những gì bố cục mới bắt buộc phải có */
export function switchLayout(spec: ThumbnailSpec, layout: ThumbnailSpec["layout"], source: ThumbSource): ThumbnailSpec {
  if (layout === "scene") {
    const first = source.scenes[0];
    return { ...spec, layout, scene: spec.scene ?? (first && { id: first.scene_id, at: (first.duration_sec || 6) * 0.4, x: 50, y: 50, size: 1.15 }) };
  }
  const missing = (layout === "versus" ? 2 : 1) - spec.figures.length;
  const need = layout === "versus" || (!spec.figures.length && !spec.object) ? Math.max(0, missing) : 0;
  let next = spec;
  for (let i = 0; i < need; i++) next = addFigure(next, source);
  return rearrange(next, { layout });
}

/** Thêm một người chưa có mặt trong ảnh, đứng vào chỗ trống tiếp theo của bố cục */
export function addFigure(spec: ThumbnailSpec, source: ThumbSource): ThumbnailSpec {
  const next = source.cast.find((c) => !spec.figures.some((f) => f.who === c.id)) ?? source.cast[0];
  if (!next || spec.figures.length >= 3) return spec;
  const count = spec.figures.length + 1;
  const spot = arrange(spec.layout, spec.textSide, count).figures[count - 1];
  return { ...spec, figures: [...spec.figures, { who: next.id, pose: "pose_standing", ...spot }] };
}
