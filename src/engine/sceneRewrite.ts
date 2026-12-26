import type { DirectorSceneScript } from "./types";
import { actionName } from "./acting";
import { rawScenesOf, readGeminiReply } from "./geminiReply";
import { validateDirectorScript } from "./layoutRouter";
import { DETAIL_RULES, STRUCTURE_RULES } from "./placementRules";

/**
 * NHỜ GEMINI SỬA ĐÚNG MỘT CẢNH
 * Soạn lời nhắc kèm JSON của cảnh, rồi đọc cảnh Gemini trả về. Các cảnh khác không bị đụng tới.
 */

/** Bỏ dấu "auto" của công cụ: Gemini không cần biết, và cảnh trả về là do người dùng muốn */
const clean = (scene: DirectorSceneScript) => JSON.stringify(scene, (key, value) => (key === "auto" ? undefined : value), 1);

export function rewritePrompt(scenes: DirectorSceneScript[], index: number, wish: string): string {
  const scene = scenes[index];
  const around = [scenes[index - 1] && `Cảnh ngay trước: ${scenes[index - 1].dialogue || scenes[index - 1].title}`, scenes[index + 1] && `Cảnh ngay sau: ${scenes[index + 1].dialogue || scenes[index + 1].title}`].filter(Boolean);
  return [
    `Hãy sửa đúng một cảnh của phim, cảnh ${index + 1} "${scene.title || scene.scene_id}".`,
    ``,
    `Điều tôi muốn đổi:`,
    wish.trim(),
    ``,
    `Luật sửa:`,
    `- Trả về một khối \`\`\`json\`\`\` duy nhất, là một cảnh đầy đủ mọi trường, không rút gọn, không giải thích.`,
    `- Giữ nguyên scene_id "${scene.scene_id}". Giữ nguyên dialogue và duration_sec, trừ khi điều tôi muốn đổi nói tới lời kể hoặc độ dài.`,
    `- Những gì tôi không nhắc tới thì chép lại y như cũ, kể cả id, base, costume, màu và đồ trên người của nhân vật.`,
    `- Chỉ dùng mã có trong skill và từ điển.`,
    ...(around.length ? [``, `Để cảnh nối được với phim:`, ...around] : []),
    ``,
    `JSON hiện tại của cảnh:`,
    "```json",
    clean(scene),
    "```",
  ].join("\n");
}

export interface Rewrite { scene?: DirectorSceneScript; error?: string; warnings: string[] }

/** Đọc câu trả lời của Gemini cho cảnh `current`. Cảnh nhận được luôn mang đúng scene_id cũ để giữ giọng đọc và bản đầu */
export function readRewrite(text: string, current: DirectorSceneScript): Rewrite {
  const fail = (error: string): Rewrite => ({ error, warnings: [] });
  let reply;
  try {
    reply = readGeminiReply(text);
  } catch (err) {
    return fail(`Không đọc được JSON. ${err instanceof Error ? err.message : ""}`);
  }
  const raws = rawScenesOf(reply.values);
  if (!raws.length) return fail("Không thấy cảnh nào trong phần vừa dán. Hãy chép cả khối JSON mà Gemini trả về.");
  const raw = raws.find((s) => s.scene_id === current.scene_id) ?? (raws.length === 1 ? raws[0] : undefined);
  if (!raw) return fail(`Có ${raws.length} cảnh trong phần vừa dán, mà không cảnh nào là cảnh đang sửa.`);
  if (raw.scene_id && raw.scene_id !== current.scene_id) return fail(`Phần vừa dán là một cảnh khác ("${raw.title ?? raw.scene_id}"), không phải cảnh đang sửa.`);
  if (reply.cut.has(raw)) return fail("Gemini bị ngắt giữa chừng nên cảnh chưa đủ. Hãy nhờ Gemini xuất lại cảnh này.");
  const missing = ["actors", "environment_items"].filter((key) => !Array.isArray(raw[key]));
  if (missing.length) return fail("Gemini chỉ trả về một phần của cảnh. Hãy nhờ Gemini xuất đủ mọi trường.");
  const { normalized, errors, warnings } = validateDirectorScript({ ...raw, scene_id: current.scene_id, duration_sec: raw.duration_sec ?? current.duration_sec });
  if (!normalized) return fail(`Cảnh chưa dùng được: ${errors.join("; ")}`);
  // Những phần Gemini hay bỏ quên thì lấy lại từ cảnh cũ
  const kept = Object.fromEntries((["title", "chapterTitle", "genre", "place", "outside", "tone", "artStyle", "transitionIn"] as const).filter((k) => raw[k] === undefined && current[k] !== undefined).map((k) => [k, current[k]]));
  return { scene: { ...normalized, ...kept }, warnings };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const names = (list: string[]) => list.join(", ");

/** Liệt kê chỗ khác nhau giữa hai bản của một cảnh, bằng lời thường */
export function differences(before: DirectorSceneScript, after: DirectorSceneScript, nameOf: (actor: DirectorSceneScript["actors"][number]) => string): string[] {
  const out: string[] = [];
  // Chỉ so những gì người dùng thấy, bỏ dấu "auto" của công cụ
  const [a, b] = [before, after].map((s) => JSON.parse(clean(s)) as DirectorSceneScript);
  if (!same(a.dialogue, b.dialogue)) out.push(`Lời kể: "${b.dialogue ?? ""}"`);
  if (!same(a.duration_sec, b.duration_sec)) out.push(`Độ dài: ${a.duration_sec} giây thành ${b.duration_sec} giây`);
  const place = (s: DirectorSceneScript) => [s.place, s.outside, s.theme, s.tone, s.lighting, s.weather, s.perspective];
  if (!same(place(a), place(b))) out.push("Nơi chốn, ánh sáng, thời tiết");
  for (const actor of b.actors) {
    const old = a.actors.find((x) => x.id === actor.id);
    if (!old) { out.push(`Thêm ${nameOf(actor)}`); continue; }
    const { actions: did = [], ...was } = old;
    const { actions: does = [], ...is } = actor;
    if (!same(did, does)) out.push(`Động tác của ${nameOf(actor)}: ${does.length ? names(does.map((x) => actionName(x.do).toLowerCase())) : "không còn động tác nào"}`);
    if (!same([was.costume, was.base, was.face, was.accentColor, was.shoulderItem, was.headItem], [is.costume, is.base, is.face, is.accentColor, is.shoulderItem, is.headItem])) out.push(`Trang phục, dáng người của ${nameOf(actor)}`);
    if (!same([was.pose, was.slot, was.offsetX ?? 0, was.offsetY ?? 0, was.facing, was.motion, was.scale ?? 1], [is.pose, is.slot, is.offsetX ?? 0, is.offsetY ?? 0, is.facing, is.motion, is.scale ?? 1])) out.push(`Tư thế, chỗ đứng của ${nameOf(actor)}`);
    if (!same(was.mood, is.mood)) out.push(`Tâm trạng của ${nameOf(actor)}`);
    if (!same(was.heldItem ?? "none", is.heldItem ?? "none")) out.push(`Đồ trên tay ${nameOf(actor)}`);
  }
  a.actors.filter((x) => !b.actors.some((y) => y.id === x.id)).forEach((x) => out.push(`Bỏ ${nameOf(x)}`));
  const things = (s: DirectorSceneScript) => [...s.environment_items.map((e) => STRUCTURE_RULES[e.asset_id]?.name ?? e.asset_id), ...(s.details ?? []).map((d) => DETAIL_RULES[d.asset_id]?.name ?? d.asset_id)];
  const [had, has] = [things(a), things(b)];
  const added = has.filter((n) => !had.includes(n));
  const gone = had.filter((n) => !has.includes(n));
  if (added.length) out.push(`Thêm đồ: ${names(added)}`);
  if (gone.length) out.push(`Bỏ đồ: ${names(gone)}`);
  if (!added.length && !gone.length && !same([a.environment_items, a.details ?? []], [b.environment_items, b.details ?? []])) out.push("Chỗ đặt hoặc kích thước đồ vật");
  const shots = (s: DirectorSceneScript) => s.camera?.keyframes?.length || 1;
  if (!same(a.camera, b.camera)) out.push(shots(a) === shots(b) ? "Góc máy" : `Góc máy: ${shots(a)} góc thành ${shots(b)} góc`);
  if (!same(a.events ?? [], b.events ?? [])) out.push("Sự kiện giữa cảnh");
  const ride = (s: DirectorSceneScript) => [s.car ?? {}, s.actors.map((x) => [x.id, x.car_seat])];
  if (!same(ride(a), ride(b))) out.push("Chỗ ngồi hoặc tình huống trong ô tô");
  if (!same(a.audio, b.audio)) out.push("Nhạc và tiếng động");
  return out;
}
