import { aimAtProps, evaluateCameraAtTime } from "./cameraUtils";
import { settleScene, targetsOf, type SettledScene } from "./contacts";
import { aimable, detailKey, hangScene, structureKey, type HungScene } from "./hangings";
import { evaluateActorAtTime } from "./motionUtils";
import { outsideSpan } from "./outside";
import { placeOf } from "./places";
import { DETAIL_RULES, STRUCTURE_RULES } from "./placementRules";
import { poseActor } from "./silhouette/actorPose";
import { wordTimes } from "./speechTiming";
import { namesOf } from "./thingNames";
import type { ActorConfig, CameraKeyframe, CameraShotType, DetailId, DirectorSceneScript, StructureId } from "./types";
import { quotedWords } from "./whoIsWho";

/**
 * NGƯỜI XEM CÓ THẤY THỨ ĐANG ĐƯỢC KỂ KHÔNG
 * Món đồ có trong JSON chưa chắc đã thấy trên hình: máy có thể đang quay chỗ khác, hoặc một người đứng che mất.
 * Bóng đen chồng lên bóng đen thì trước hay sau cũng như nhau, đều không đọc ra hình.
 */
interface Box { x0: number; x1: number; y0: number; y1: number }

/** Khung bao của món hoặc người nằm im, và cách gọi trong lời kể */
export interface Told {
  /** id món đồ, hoặc id nhân vật nếu là người nằm im */
  id: string;
  body: boolean;
  /** Cụm chữ nguyên văn */
  words: string;
  at: number;
}

const BODY_WORDS = ["nằm gục", "gục trên", "gục xuống", "nằm bất động", "nằm im", "nằm sõng", "cái xác", "thi thể", "xác của", "nạn nhân", "nằm chết"];
const NOT_REAL = new Set(["không", "chưa", "chẳng", "như", "tưởng"]);
const isBody = (a: ActorConfig) => a.idle === "still" && /lying|slumped/.test(a.pose);

const clean = (raw: string) => raw.replace(/^["“'‘(]+|["”'’),.;:!?…]+$/g, "");

/** Những món và người nằm im mà lời kể nhắc tới, đang có mặt trong cảnh. Mỗi món tính lần nhắc đầu */
export function toldIn(scene: DirectorSceneScript): Told[] {
  const words = wordTimes(scene.dialogue ?? "", scene.duration_sec || 6);
  if (!words.length) return [];
  const quoted = quotedWords(words);
  const out: Told[] = [];
  const find = (names: string[]) => {
    let best: { i: number; n: number } | undefined;
    for (const name of names) {
      const parts = name.split(" ");
      const i = words.findIndex((_, k) => !quoted[k] && parts.every((p, j) => words[k + j]?.word === p) && !words.slice(Math.max(0, k - 3), k).some((w) => NOT_REAL.has(w.word)));
      if (i >= 0 && (!best || i < best.i || (i === best.i && parts.length > best.n))) best = { i, n: parts.length };
    }
    return best && { words: words.slice(best.i, best.i + best.n).map((w) => clean(w.raw)).join(" "), at: words[best.i].at };
  };
  for (const d of [...(scene.details ?? []).map((x) => ({ id: x.id, asset: x.asset_id as DetailId | StructureId })), ...scene.environment_items.map((x) => ({ id: x.asset_id as string, asset: x.asset_id as DetailId | StructureId }))]) {
    const hit = out.some((o) => o.id === d.id) ? undefined : find(namesOf(d.asset));
    if (hit && !out.some((o) => o.at === hit.at)) out.push({ id: d.id, body: false, ...hit });
  }
  for (const a of scene.actors.filter(isBody)) {
    const hit = find(BODY_WORDS);
    if (hit) out.push({ id: a.id, body: true, ...hit });
  }
  return out.sort((p, q) => p.at - q.at);
}

type Capsule = [ax: number, ay: number, bx: number, by: number, r: number];
/** Hình người gói gọn trong vài khúc tròn dài: đầu, thân, tay, chân */
function capsules(actor: ActorConfig, t: number, duration: number): Capsule[] {
  const state = evaluateActorAtTime(actor, t, duration);
  const { sk, skull, size, body } = poseActor(actor, state, t, duration);
  const side = (state.flip ?? (state.facing === "left" ? -1 : 1)) * size;
  const g = Math.sqrt(body.girth) * size;
  const at = (p: { x: number; y: number }): [number, number] => [state.groundCoords.x + p.x * side, state.groundCoords.y + p.y * size];
  const link = (p: { x: number; y: number }, q: { x: number; y: number }, r: number): Capsule => [...at(p), ...at(q), r * g];
  return [
    link(skull.at, skull.at, 46 * body.headScale), link(sk.neck, sk.chest, 34), link(sk.chest, sk.hip, 40),
    link(sk.shoulder, sk.elbowF, 18), link(sk.elbowF, sk.handF, 13), link(sk.shoulder, sk.elbowB, 18), link(sk.elbowB, sk.handB, 13),
    link(sk.hip, sk.kneeF, 28), link(sk.kneeF, sk.ankleF, 17), link(sk.hip, sk.kneeB, 28), link(sk.kneeB, sk.ankleB, 17),
  ];
}
const inside = ([ax, ay, bx, by, r]: Capsule, x: number, y: number) => {
  const [dx, dy] = [bx - ax, by - ay];
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k) < r;
};
/** Phần của khung `box` bị người này che, 0 đến 1 */
export function coveredBy(actor: ActorConfig, box: Box, t: number, duration: number): number {
  const parts = capsules(actor, t, duration);
  let hit = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const [x, y] = [box.x0 + ((box.x1 - box.x0) * (i + 0.5)) / 6, box.y0 + ((box.y1 - box.y0) * (j + 0.5)) / 4];
    if (parts.some((c) => inside(c, x, y))) hit++;
  }
  return hit / 24;
}

const CLEAR_SHOTS: CameraShotType[] = ["close_up", "extreme_close_up"];
/**
 * Cận một món đồ mà có người đứng chắn thì phim thật cho người đó tránh ra, quay riêng món đồ rồi ghép vào.
 * Ở đây cũng vậy: trong suốt góc cận đó, ai che món đang quay thì không vẽ. Người đang cầm, đang chạm vào món đó thì vẫn ở lại.
 */
export function steppingAside(scene: { camera?: DirectorSceneScript["camera"]; duration_sec?: number }, actors: ActorConfig[], boxes: { id: string; box: Box }[], time: number): Set<string> {
  const out = new Set<string>();
  const frames = [...(scene.camera?.keyframes?.length ? scene.camera.keyframes : scene.camera ? [{ ...scene.camera, startTimeSec: 0 }] : [])].sort((p, q) => p.startTimeSec - q.startTimeSec);
  const k = frames.findLastIndex((f) => f.startTimeSec <= time);
  const frame = frames[Math.max(0, k)];
  if (!frame?.target_prop || frame.target_actor_id || !CLEAR_SHOTS.includes(frame.shot ?? "wide")) return out;
  const box = boxes.find((b) => b.id === frame.target_prop)?.box;
  if (!box) return out;
  const duration = scene.duration_sec || 6;
  const [from, to] = [frame.startTimeSec, Math.min(duration, frames[Math.max(0, k) + 1]?.startTimeSec ?? duration)];
  for (const a of actors) {
    const busy = a.actions?.some((x) => x.touch && !x.onActor && x.atSec < to && x.atSec + (x.lastsSec ?? 1.8) > from && (x.on === frame.target_prop || x.lift?.id === frame.target_prop));
    if (busy) continue;
    // Xét cả quãng của góc máy, để người đó không chợt hiện ra hay biến mất giữa chừng
    if ([0.05, 0.5, 0.95].some((q) => coveredBy(a, box, from + (to - from) * q, duration) > 0.12)) out.add(a.id);
  }
  return out;
}

interface Stage { settled: SettledScene; hung: HungScene; boxes: Map<string, Box>; span: [number, number] | null }
const stages = new WeakMap<DirectorSceneScript, Stage>();
function stageOf(scene: DirectorSceneScript): Stage {
  let hit = stages.get(scene);
  if (!hit) {
    const hung = hangScene(scene);
    const settled = settleScene(scene);
    const boxes = new Map<string, Box>();
    // targetsOf trả về công trình trước, đạo cụ sau, đúng thứ tự trong cảnh
    targetsOf(hung.details, hung.environment_items).forEach((t, i) => {
      const n = hung.environment_items.length;
      if (!hung.gone.has(i < n ? structureKey(i) : detailKey(hung.details[i - n].id)) && !boxes.has(t.id)) boxes.set(t.id, t.box);
    });
    stages.set(scene, (hit = { settled, hung, boxes, span: outsideSpan(scene) }));
  }
  return hit;
}

/** Lúc `t` món này có đọc ra hình không: nằm trong khung, đủ to, không bị ai che */
function clearAt(scene: DirectorSceneScript, told: Told, t: number, stage: Stage): "ok" | "out" | "covered" | "small" {
  const { settled, hung, boxes, span } = stage;
  const duration = scene.duration_sec || 6;
  if (span && t >= span[0] && t < span[1]) return "out";
  const actor = told.body ? settled.actors.find((a) => a.id === told.id) : undefined;
  let box = boxes.get(told.id);
  if (actor) {
    const all = capsules(actor, t, duration).slice(0, 3);
    box = { x0: Math.min(...all.flatMap((c) => [c[0] - c[4], c[2] - c[4]])), x1: Math.max(...all.flatMap((c) => [c[0] + c[4], c[2] + c[4]])), y0: Math.min(...all.flatMap((c) => [c[1] - c[4], c[3] - c[4]])), y1: Math.max(...all.flatMap((c) => [c[1] + c[4], c[3] + c[4]])) };
  }
  if (!box) return "ok";
  // Đang được nhấc lên thì theo tay, không còn ở chỗ cũ
  if (settled.tracks.some((k) => k.id === told.id && k.steps.some((s) => s.at > 0 && s.at <= t + 0.6))) return "ok";
  const cam = evaluateCameraAtTime(aimAtProps(scene.camera, aimable(hung.details, hung), aimable(hung.environment_items, hung)), settled.actors, t, duration);
  const v = cam.viewportBounds;
  // Dải phụ đề ở đáy khung coi như không thấy
  const [vx0, vx1, vy0, vy1] = [v.minX, v.minX + v.width, v.minY, v.minY + v.height * 0.86];
  const wide = Math.max(0, Math.min(box.x1, vx1) - Math.max(box.x0, vx0));
  const tall = Math.max(0, Math.min(box.y1, vy1) - Math.max(box.y0, vy0));
  const area = (box.x1 - box.x0) * (box.y1 - box.y0);
  // Món to hơn cả khung hình thì thấy một mảng của nó là đủ
  const shown = Math.max((wide * tall) / area, (wide * tall) / (v.width * v.height * 0.5));
  if (shown < 0.55) return "out";
  if (Math.max((box.x1 - box.x0) / v.width, (box.y1 - box.y0) / v.height) < 0.05) return "small";
  const aside = steppingAside(scene, settled.actors, [{ id: told.id, box }], t);
  const hidden = settled.actors.filter((a) => a.id !== told.id && !aside.has(a.id)).reduce((n, a) => n + coveredBy(a, box, t, duration), 0);
  return hidden > 0.4 ? "covered" : "ok";
}

/** Được nhắc tới rồi thì trong chừng này giây người xem phải thấy */
const WAIT = 2.2;
/** Thấy ngay trước lúc nhắc tới cũng được */
const LEAD = 1.6;
export type Unseen = Told & { why: "out" | "covered" | "small" };

/**
 * Món được kể mà hình không cho thấy quanh lúc đó.
 * Thử nhiều góc máy cho cùng một cảnh thì đưa cảnh gốc vào `same`, khỏi xếp lại chỗ đứng mỗi lần
 */
export function unseenIn(scene: DirectorSceneScript, same = scene): Unseen[] {
  if ((scene.perspective ?? "side_stage") !== "side_stage" || scene.footage || placeOf(scene) === "car") return [];
  const duration = scene.duration_sec || 6;
  const list = toldIn(scene);
  if (!list.length) return [];
  const stage = stageOf(same);
  return list.flatMap((told): Unseen[] => {
    const found: ("out" | "covered" | "small")[] = [];
    let clear = 0;
    for (let t = Math.max(0, told.at - LEAD); t <= Math.min(duration - 0.05, told.at + WAIT); t += 0.3) {
      const state = clearAt(scene, told, t, stage);
      if (state === "ok") { if (++clear >= 3) return []; } else found.push(state);
    }
    if (!found.length) return [];
    return [{ ...told, why: found.includes("covered") ? "covered" : found.includes("small") ? "small" : "out" }];
  });
}

/** Góc máy cho thấy rõ món đó */
export function shotFor(scene: DirectorSceneScript, told: Told): Pick<CameraKeyframe, "shot"> & Partial<CameraKeyframe> {
  if (told.body) return { shot: "medium_wide", target_actor_id: told.id, zoom: 2.1, motion: { type: "push_in", endZoom: 2.5 } };
  const big = scene.environment_items.some((e) => e.asset_id === told.id);
  return big ? { shot: "medium_wide", target_prop: told.id, zoom: 1.5, motion: { type: "push_in", endZoom: 1.8 } } : { shot: "close_up", target_prop: told.id, motion: { type: "drift" } };
}

/** Tên món bằng lời thường */
export function spanName(scene: DirectorSceneScript, id: string): string {
  const who = scene.actors.find((a) => a.id === id);
  if (who) return who.name ?? id;
  const d = scene.details?.find((x) => x.id === id);
  return ((d ? DETAIL_RULES[d.asset_id]?.name : STRUCTURE_RULES[id as StructureId]?.name) ?? id).split(/[(,&/]/)[0].trim().toLowerCase();
}
