import { settleScene, surfacesOf, targetsOf } from "./contacts";
import { getSlotCoordinates } from "./layoutRouter";
import { placeOf } from "./places";
import { isIndoor } from "./silhouette/style";
import type { ActorConfig, DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig } from "./types";
import { wordTimes } from "./speechTiming";
import { quotedWords } from "./whoIsWho";

/** Chỗ ngồi gục đầu lên bàn, tính từ mép bàn ra */
const SEAT = 49;
/** Đầu và tay người gục chiếm chừng này mặt bàn */
const HEAD = 76;
const xOf = (o: { slot: ActorConfig["slot"]; offsetX?: number }) => getSlotCoordinates(o.slot, o.offsetX).x;
const says = (s: DirectorSceneScript, re: RegExp) => re.test((s.dialogue ?? "").toLowerCase().normalize("NFC"));
const still = (a: ActorConfig) => a.idle === "still" && /lying|slumped/.test(a.pose);
const isTable = (id: string) => /desk|table|counter/.test(id);
const deskUnder = (s: DirectorSceneScript, a: ActorConfig) =>
  surfacesOf(s).filter((t) => isTable(t.id) && (t.id === a.interact_with || (xOf(a) > t.x0 - 90 && xOf(a) < t.x1 + 90))).sort((p, q) => Math.abs((p.x0 + p.x1) / 2 - xOf(a)) - Math.abs((q.x0 + q.x1) / 2 - xOf(a)))[0];

/** Lời kể nói người này gục trên bàn: ngồi ghế, đầu và tay đặt trên bàn, chứ không nằm dài trên mặt bàn */
export function slumpedAtDesk(scenes: DirectorSceneScript[]): Set<string> {
  const out = new Set<string>();
  for (const s of scenes) {
    const bodies = s.actors.filter(still);
    if (bodies.length !== 1 || !deskUnder(s, bodies[0])) continue;
    if (bodies[0].pose === "pose_slumped_desk" || says(s, /gục( \S+){0,4} (bàn|mặt bàn)|gục đầu/)) out.add(bodies[0].id);
  }
  return out;
}

/** Cho người đó ngồi vào đầu bàn còn trống, có ghế, quay mặt vào bàn. null nếu đã đúng */
export function seatAtDesk(s: DirectorSceneScript, id: string): DirectorSceneScript | null {
  const body = s.actors.find((a) => a.id === id && still(a));
  const desk = body && deskUnder(s, body);
  if (!body || !desk) return null;
  const seats = [{ x: desk.x0 - SEAT, facing: "right" as const }, { x: desk.x1 + SEAT, facing: "left" as const }].filter((p) => p.x > 90 && p.x < 1830);
  const here = seats.find((p) => Math.abs(p.x - xOf(body)) < 34 && p.facing === (body.facing ?? "right"));
  const chaired = s.environment_items.some((e) => e.asset_id === "structure_wooden_chair");
  if (body.pose === "pose_slumped_desk" && here && chaired) return null;
  // Người sống đi lại bên phía cửa, nên người gục ngồi ở đầu bàn phía bên kia
  const door = s.environment_items.find((e) => /door|gate/.test(e.asset_id));
  const middle = (desk.x0 + desk.x1) / 2;
  const seat = here ?? [...seats].sort((p, q) => (door ? Math.abs(q.x - xOf(door)) - Math.abs(p.x - xOf(door)) : Math.abs(p.x - middle) - Math.abs(q.x - middle)))[0];
  if (!seat) return null;
  const { offsetY: _y, ...rest } = body;
  const offset = (x: number) => Math.round(x - getSlotCoordinates(body.slot).x);
  return {
    ...s,
    environment_items: chaired ? s.environment_items : [...s.environment_items, { asset_id: "structure_wooden_chair", slot: body.slot, offsetX: offset(seat.x + (seat.facing === "right" ? -4 : 4)), facing: seat.facing } as EnvironmentItemConfig],
    actors: s.actors.map((a) => (a.id === id ? { ...rest, pose: "pose_slumped_desk", facing: seat.facing, offsetX: offset(seat.x) } : a)),
  };
}

interface Laid { x0: number; x1: number; scenes: Set<number> }
/**
 * Đồ trên bàn chồng lên nhau, hoặc nằm dưới đầu người gục: xếp lại cho rời nhau.
 * Gộp mọi cảnh có chung cái bàn rồi mới xếp một lần, nên một món không nhảy chỗ khi sang cảnh khác.
 */
export function spreadOnDesk(scenes: DirectorSceneScript[], use: (i: number) => boolean): Map<number, Map<string, number>> {
  const desks = new Map<string, { x0: number; x1: number; head?: "left" | "right"; items: Map<string, Laid> }>();
  scenes.forEach((s, i) => {
    if (!use(i)) return;
    const body = s.actors.find((a) => a.pose === "pose_slumped_desk");
    const under = body && deskUnder(s, body);
    for (const desk of surfacesOf(s).filter((t) => isTable(t.id))) {
      const key = `${s.place}|${desk.id}|${Math.round(desk.x0)}`;
      const all = desks.get(key) ?? { x0: desk.x0, x1: desk.x1, items: new Map<string, Laid>() };
      desks.set(key, all);
      if (body && under?.id === desk.id) all.head = xOf(body) < (desk.x0 + desk.x1) / 2 ? "left" : "right";
      for (const d of s.details ?? []) {
        const c = getSlotCoordinates(d.slot, d.offsetX, d.offsetY);
        if (d.slot.startsWith("air") || (d.offsetY ?? 0) > -40 || Math.abs(c.y - desk.y) > 45 || c.x < desk.x0 - 20 || c.x > desk.x1 + 20) continue;
        const { x0, x1 } = targetsOf([d], [])[0].box;
        const known = all.items.get(d.id);
        if (!known) all.items.set(d.id, { x0, x1, scenes: new Set([i]) });
        else if (Math.abs(known.x0 - x0) < 4) known.scenes.add(i);
      }
    }
  });
  const moves = new Map<number, Map<string, number>>();
  for (const desk of desks.values()) {
    const items = [...desk.items].map(([id, o]) => ({ id, ...o })).sort((p, q) => p.x0 + p.x1 - q.x0 - q.x1);
    const from = desk.x0 + (desk.head === "left" ? HEAD : 4), to = desk.x1 - (desk.head === "right" ? HEAD : 2);
    const covers = items.some((p, i) => items.slice(i + 1).some((q) => [...p.scenes].some((n) => q.scenes.has(n)) && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > 0.25 * Math.min(p.x1 - p.x0, q.x1 - q.x0)));
    const underHead = desk.head && items.some((p) => (desk.head === "left" ? p.x0 < from - 12 : p.x1 > to + 12));
    if (!covers && !underHead) continue;
    const gap = (to - from - items.reduce((n, p) => n + p.x1 - p.x0, 0)) / (items.length + 1);
    // Bàn không đủ chỗ thì thôi, để người làm phim quyết
    if (gap < -10) continue;
    let x = from + gap;
    for (const p of items) {
      const dx = Math.round(x - p.x0);
      if (Math.abs(dx) > 3) p.scenes.forEach((n) => moves.set(n, (moves.get(n) ?? new Map<string, number>()).set(p.id, dx)));
      x += p.x1 - p.x0 + gap;
    }
  }
  return moves;
}
export const shiftDetails = (s: DirectorSceneScript, by: Map<string, number>): DirectorSceneScript => ({ ...s, details: s.details?.map((d) => (by.has(d.id) ? { ...d, offsetX: (d.offsetX ?? 0) + by.get(d.id)! } : d)) });

/** Lời kể có đồng hồ quả lắc mà phòng không có: treo thêm vào khoảng tường trống */
export function pendulumClock(s: DirectorSceneScript): DetailItemConfig | null {
  if (!isIndoor(placeOf(s)) || !says(s, /đồng hồ quả lắc/) || s.details?.some((d) => d.asset_id === "detail_pendulum_clock")) return null;
  const words = wordTimes(s.dialogue ?? "", s.duration_sec || 6);
  const quoted = quotedWords(words);
  const at = words.findIndex((w, i) => !quoted[i] && w.word === "đồng" && words[i + 1]?.word === "hồ" && words[i + 2]?.word === "quả");
  if (at < 0 || words.slice(Math.max(0, at - 3), at).some((w) => ["không", "chưa", "chẳng", "như"].includes(w.word))) return null;
  const busy = [
    ...targetsOf(s.details ?? [], s.environment_items).map((t) => [t.box.x0, t.box.x1]),
    ...settleScene(s).actors.map((a) => [xOf(a) - 60, xOf(a) + 60]),
  ];
  const room = (x: number) => Math.min(...busy.map(([a, b]) => Math.max(a - x, x - b)), 400);
  const spots = Array.from({ length: 27 }, (_, i) => 310 + i * 50).map((x) => ({ x, free: Math.min(room(x), 170) - Math.abs(x - 960) / 40 })).sort((p, q) => q.free - p.free);
  if (room(spots[0].x) < 62) return null;
  return { id: "dong_ho_qua_lac", asset_id: "detail_pendulum_clock", slot: "center", offsetX: Math.round(spots[0].x - getSlotCoordinates("center").x), offsetY: 0, scale: 1 } as DetailItemConfig;
}
