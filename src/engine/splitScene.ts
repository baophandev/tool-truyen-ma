import { compileActing } from "./acting";
import { gripTime, stepAt } from "./carry";
import { carEventAt, seatCar } from "./car";
import { propsNow, settleScene } from "./contacts";
import { hangScene } from "./hangings";
import { evaluateActorAtTime, legsOf } from "./motionUtils";
import { outsideSpan } from "./outside";
import { coordsToSlotAssignment, getAllowedSlotsForActor, isAirPose } from "./placementRules";
import { smoothstep } from "./silhouette/geometry";
import { wordTimes } from "./speechTiming";
import { mustRise } from "./acting";
import { NOTE_SECONDS } from "./types";
import type { ActorAction, ActorConfig, CameraKeyframe, CameraOperatorOptions, CarEvent, DetailItemConfig, DirectorSceneScript, EasingType, SceneEvent, SceneEventId } from "./types";

/**
 * CẮT MỘT CẢNH THÀNH HAI
 * Cảnh sau mở ra đúng như hình cảnh trước vừa dừng: người đứng chỗ đó, tay cầm món đó, đèn tắt thì vẫn tắt.
 */
const lengthOf = (scene: DirectorSceneScript) => scene.duration_sec || 6;
const cents = (n: number) => Math.round(n * 100) / 100;
/** Mỗi nửa phải còn ít nhất chừng này giây */
export const MIN_HALF_SEC = 1;

/** Chỗ cắt lời kể: `words` chữ đầu thuộc cảnh trước. `at`: giây chữ kế tiếp được đọc tới */
export interface CutSpot { words: number; at: number; ends: "sentence" | "clause" | "word" }

export function cutSpots(scene: DirectorSceneScript): CutSpot[] {
  const words = wordTimes(scene.dialogue ?? "", lengthOf(scene));
  return words.slice(1).map((w, i) => ({
    words: i + 1, at: Math.max(0, cents(w.at - 0.12)),
    ends: /[.?!…]["”')]*$/.test(words[i].raw) ? "sentence" as const : /[,;:]["”')]*$/.test(words[i].raw) ? "clause" as const : "word" as const,
  }));
}
/** Chỗ cắt hợp nhất quanh giây `time`: cuối câu gần đó, rồi tới dấu phẩy, rồi mới tới giữa hai chữ. `whole`: được để cả lời kể về một bên */
export function nearestCut(scene: DirectorSceneScript, time: number, whole: boolean): CutSpot {
  const spots = cutSpots(scene);
  const all = wordTimes(scene.dialogue ?? "", lengthOf(scene));
  if (!spots.length || (whole && time < all[0].at + 0.2)) return { words: whole && all.length && time > all[0].at + 0.2 ? all.length : 0, at: cents(time), ends: "sentence" };
  if (whole && time > all[all.length - 1].at + 0.6) return { words: all.length, at: cents(time), ends: "sentence" };
  const cost = (s: CutSpot) => Math.abs(s.at - time) + (s.ends === "sentence" ? 0 : s.ends === "clause" ? 0.5 : 1.3);
  return spots.reduce((best, s) => (cost(s) < cost(best) ? s : best));
}
/** Chia lời kể sau `count` chữ, giữ nguyên dấu câu */
export function splitWords(dialogue: string, count: number): [string, string] {
  const tokens = [...dialogue.matchAll(/\S+/g)];
  let seen = 0;
  for (const t of tokens) {
    if (!/[\p{L}\p{N}]/u.test(t[0])) continue;
    if (seen === count) return [dialogue.slice(0, t.index).trim(), dialogue.slice(t.index).trim()];
    seen++;
  }
  return [dialogue.trim(), ""];
}

/* ---------- Đèn, cửa, đồ vật ---------- */
/** Mỗi cặp là một thứ bật hoặc tắt. `rest`: khi không có lệnh nào */
const PAIRS: { on: SceneEventId; off: SceneEventId; rest: boolean }[] = [
  { on: "show", off: "hide", rest: true }, { on: "open", off: "close", rest: false }, { on: "lights_on", off: "lights_off", rest: true },
];
/** Lệnh ở giây 0 kéo dài chừng này là "đã như vậy sẵn khi mở cảnh" */
const ALREADY = { atSec: 0, lastsSec: 0.05 };

function splitEvents(events: SceneEvent[] | undefined, at: number): [SceneEvent[] | undefined, SceneEvent[] | undefined] {
  if (!events?.length) return [undefined, undefined];
  const list = [...events].sort((a, b) => a.atSec - b.atSec);
  const first = list.filter((e) => e.atSec < at);
  const second = list.filter((e) => e.atSec >= at).map((e) => ({ ...e, atSec: cents(e.atSec - at) }));
  const openA: SceneEvent[] = [];
  const openB: SceneEvent[] = [];
  for (const target of new Set(list.map((e) => e.target))) {
    const own = list.filter((e) => e.target === target);
    const same = target === undefined ? {} : { target };
    for (const { on, off, rest } of PAIRS) {
      const mine = own.filter((e) => e.do === on || e.do === off);
      if (!mine.length) continue;
      /** Lệnh đầu tiên cho biết trước đó món này ngược lại, giống cách sceneEvents.ts hiểu */
      const startOf = (part: SceneEvent[]) => { const f = part.find((e) => e.do === on || e.do === off); return f ? f.do === off : rest; };
      const start = startOf(mine);
      const before = mine.filter((e) => e.atSec < at);
      const now = before.length ? before[before.length - 1].do === on : start;
      const ownOf = (part: SceneEvent[]) => part.filter((e) => e.target === target);
      if (startOf(ownOf(first)) !== start) openA.push({ do: start ? on : off, ...same, ...ALREADY });
      if (startOf(ownOf(second)) !== now) openB.push({ do: now ? on : off, ...same, ...ALREADY });
    }
    for (const e of own.filter((x) => x.atSec < at)) {
      const lasts = e.lastsSec ?? ({ flicker: 1.5, shake: 1, move: 1 } as Partial<Record<SceneEventId, number>>)[e.do];
      const left = lasts === undefined ? 0 : cents(e.atSec + lasts - at);
      if (e.do === "move") {
        const done = left > 0 ? smoothstep(1 - left / lasts!) : 1;
        const part = (k: number) => ({ toOffsetX: Math.round((e.toOffsetX ?? 0) * k), toOffsetY: Math.round((e.toOffsetY ?? 0) * k) });
        openB.push({ ...e, ...part(done), ...ALREADY });
        if (left > 0.05) openB.push({ ...e, ...part(1 - done), atSec: 0, lastsSec: left });
      } else if ((e.do === "flicker" || e.do === "shake") && left > 0.3) openB.push({ ...e, atSec: 0, lastsSec: left });
    }
    const screen = own.filter((e) => e.do === "screen" && e.atSec < at && (e.lastsSec === undefined || e.atSec + e.lastsSec > at + 0.1)).at(-1);
    if (screen) openB.push({ ...screen, atSec: 0, ...(screen.lastsSec !== undefined ? { lastsSec: cents(screen.atSec + screen.lastsSec - at) } : {}) });
  }
  const some = (l: SceneEvent[]) => (l.length ? l : undefined);
  return [some([...openA, ...first]), some([...openB, ...second])];
}

/* ---------- Người ---------- */
/** Nhịp đi bị cắt ngang: nửa đầu chỉ lấy đà, nửa sau chỉ hãm lại */
const halfEase = (easing: EasingType | undefined, second: boolean): EasingType =>
  easing === "linear" ? "linear" : easing === "ease_in" ? (second ? "linear" : "ease_in") : easing === "ease_out" ? (second ? "ease_out" : "linear") : second ? "ease_out" : "ease_in";

function splitActor(raw: ActorConfig, settled: ActorConfig, at: number, duration: number): [ActorConfig, ActorConfig, string | undefined] {
  const speaks = [raw.speaks?.filter((s) => s.atSec < at), raw.speaks?.filter((s) => s.atSec + s.lastsSec > at).map((s) => ({ atSec: cents(Math.max(0, s.atSec - at)), lastsSec: cents(Math.min(s.lastsSec, s.atSec + s.lastsSec - at)) }))];
  const now = evaluateActorAtTime(settled, at, duration);
  const leg = legsOf(settled, duration).find((l) => l.start < at && l.end > at + 0.05 && Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) > 1);
  const allowed = getAllowedSlotsForActor(raw).allowedSlots;
  const fixed = Boolean(raw.carried_by || raw.car_seat || raw.seat);
  const spot = (() => {
    if (fixed) return { slot: raw.slot, offsetX: raw.offsetX, offsetY: raw.offsetY };
    if (isAirPose(raw.pose)) return coordsToSlotAssignment(now.groundCoords.x, now.groundCoords.y, allowed);
    // Chưa đi đâu thì giữ đúng chỗ đang ghi, khỏi lệch vì làm tròn
    if (!legsOf(settled, duration).some((l) => l.start < at) && raw.slot === settled.slot && raw.offsetX === settled.offsetX) return { slot: raw.slot, offsetX: raw.offsetX, offsetY: raw.offsetY };
    return { ...coordsToSlotAssignment(now.groundCoords.x, now.groundCoords.y, allowed), offsetY: raw.offsetY };
  })();

  const first: ActorConfig = { ...raw, ...(raw.speaks ? { speaks: speaks[0] } : {}) };
  const second: ActorConfig = { ...raw, ...spot, facing: now.facing, ...(raw.speaks ? { speaks: speaks[1] } : {}) };
  delete second.motion;

  if (raw.motion) {
    const from = raw.motion.startTimeSec ?? 0;
    const to = raw.motion.endTimeSec ?? duration;
    if (from >= at) {
      delete first.motion;
      second.motion = { ...raw.motion, startTimeSec: cents(from - at), endTimeSec: cents(to - at) };
    } else if (to > at) {
      const half = coordsToSlotAssignment(now.groundCoords.x, now.groundCoords.y, allowed);
      first.motion = { ...raw.motion, targetSlot: half.slot, targetOffsetX: half.offsetX, targetOffsetY: isAirPose(raw.pose) ? half.offsetY : raw.motion.targetOffsetY, startTimeSec: from, endTimeSec: at, easing: halfEase(raw.motion.easing, false), endPose: undefined };
      second.motion = { ...raw.motion, startTimeSec: 0, endTimeSec: cents(to - at), easing: halfEase(raw.motion.easing, true) };
    }
  }

  // Đang đi thì dáng nền là dáng lúc tới nơi, trừ khi tới nơi mới ngồi, mới nằm
  const ends = leg && (leg.action?.toPose ?? (leg.action ? undefined : raw.motion?.endPose));
  second.pose = !leg ? now.pose : mustRise(leg.rest) && ends ? "pose_standing" : leg.rest;

  if (second.pose === "pose_held") second.pose = "pose_standing";

  const acting = compileActing(raw, duration);
  const mood = [...acting.moods].reverse().find((m) => m.at >= 0 && m.at <= at)?.mood;
  if (mood) second.mood = mood;
  if (raw.actions) {
    first.actions = raw.actions.filter((a) => a.atSec < at);
    const going = raw.actions.filter((a) => a.atSec < at).flatMap((a): ActorAction[] => {
      if (leg?.action && leg.action.do === a.do && leg.action.atSec === a.atSec) return [{ ...a, atSec: 0, lastsSec: cents(leg.end - at) }];
      // Đã nhấc lên, đặt xuống, trao đi rồi thì không làm lại lần nữa
      // Đang cầm người trên tay thì nửa sau mở ra vẫn đang cầm
      if (a.do === "lift_person") return raw.actions!.some((b) => b.do === "put_person" && b.atSec > a.atSec && b.atSec < at) ? [] : [{ do: a.do, on: a.on, atSec: 0 }];
      if (["pick_up", "put_down", "give", "grab", "reach"].includes(a.do) && gripTime(a) <= at) return [];
      const g = acting.gestures.find((x) => x.action === a);
      if (!g || g.end <= at + 0.4) return [];
      return [{ ...a, atSec: 0, hold: undefined, facing: undefined, ...(Number.isFinite(g.end) ? { lastsSec: cents(g.end - at) } : { lastsSec: undefined }) }];
    });
    second.actions = [...going, ...raw.actions.filter((a) => a.atSec >= at).map((a) => ({ ...a, atSec: cents(a.atSec - at) }))];
    if (!first.actions.length) delete first.actions;
    if (!second.actions.length) delete second.actions;
  }
  const hand = settled.hands?.reduce<NonNullable<ActorConfig["hands"]>[number] | undefined>((last, h) => (h.at <= at ? h : last), undefined);
  const item = settled.hands ? hand?.item : now.heldItem;
  if (item) second.heldItem = item;
  return [first, second, hand?.carry?.id];
}

/** Người này đúng như đang thấy ở giây `at`: chỗ đứng, tư thế, hướng mặt, đồ trên tay */
export function frozenAt(scene: DirectorSceneScript, actorId: string, at: number): ActorConfig {
  const raw = scene.actors.find((a) => a.id === actorId)!;
  return splitActor(raw, settleScene(scene).actors.find((a) => a.id === actorId) ?? raw, at, lengthOf(scene))[1];
}

/* ---------- Máy quay ---------- */
function splitCamera(scene: DirectorSceneScript, at: number): [DirectorSceneScript["camera"], DirectorSceneScript["camera"]] {
  const camera = scene.camera;
  if (!camera) return [undefined, undefined];
  const duration = lengthOf(scene);
  const { keyframes, ...only } = camera;
  const shift = (o: CameraOperatorOptions): CameraOperatorOptions => ({
    ...(o.focus?.shiftAtSec !== undefined ? { focus: { ...o.focus, shiftAtSec: cents(o.focus.shiftAtSec - at) } } : {}),
    ...(o.shakeAtSec !== undefined ? { shakeAtSec: cents(o.shakeAtSec - at) } : {}),
  });
  /** Chuyển động máy vắt qua chỗ cắt: mỗi nửa giữ đúng phần của mình */
  const pieces = <T extends Pick<CameraKeyframe, "motion">>(shot: T, from: number, to: number): [T, T] => {
    const m = shot.motion;
    if (!m || m.type === "static") return [shot, shot];
    const [start, end] = [m.startTimeSec ?? from, m.endTimeSec ?? to];
    if (start >= at) return [{ ...shot, motion: undefined }, { ...shot, motion: { ...m, startTimeSec: cents(start - at), endTimeSec: cents(end - at) } }];
    return [
      { ...shot, motion: end > at ? { ...m, startTimeSec: start, endTimeSec: end, across: true } : m },
      { ...shot, motion: { ...m, startTimeSec: cents(start - at), endTimeSec: cents(end - at), across: true } },
    ];
  };
  if (!keyframes?.length) {
    const [a, b] = pieces(only, 0, duration);
    return [a, { ...b, ...shift(b) }];
  }
  const shots = [...keyframes].sort((a, b) => a.startTimeSec - b.startTimeSec);
  const live = Math.max(0, shots.filter((s) => s.startTimeSec < at).length - 1);
  const [a, b] = pieces(shots[live], shots[live].startTimeSec, shots[live + 1]?.startTimeSec ?? duration);
  const { transition: _t, transitionDurationSec: _d, easing: _e, ...opening } = b;
  // Góc máy còn quá ngắn sau chỗ cắt thì vào thẳng góc kế tiếp
  const next = shots.slice(live + 1).map((s) => ({ ...s, startTimeSec: cents(s.startTimeSec - at), ...shift(s), ...(s.motion ? { motion: { ...s.motion, ...(s.motion.startTimeSec !== undefined ? { startTimeSec: cents(s.motion.startTimeSec - at) } : {}), ...(s.motion.endTimeSec !== undefined ? { endTimeSec: cents(s.motion.endTimeSec - at) } : {}) } } : {}) }));
  const after: CameraKeyframe[] = next[0] && next[0].startTimeSec < 0.3 ? [{ ...next[0], startTimeSec: 0, transition: undefined }, ...next.slice(1)] : [{ ...opening, startTimeSec: 0, ...shift(b) }, ...next];
  return [{ ...only, keyframes: [...shots.slice(0, live), a] }, { ...only, ...shift(only), shot: after[0].shot, keyframes: after }];
}

const newDetailId = (taken: Set<string>) => {
  let n = 1;
  while (taken.has(`do_${n}`)) n++;
  taken.add(`do_${n}`);
  return `do_${n}`;
};

/** Cắt cảnh ở giây `at`, `words` chữ đầu của lời kể thuộc cảnh trước. null khi một nửa sẽ quá ngắn */
export function splitScene(scene: DirectorSceneScript, at: number, words: number, newId: string): [DirectorSceneScript, DirectorSceneScript] | null {
  const duration = lengthOf(scene);
  at = cents(at);
  if (at < MIN_HALF_SEC || duration - at < MIN_HALF_SEC) return null;
  const [before, after] = splitWords(scene.dialogue ?? "", words);
  const [eventsA, eventsB] = splitEvents(scene.events, at);
  const [cameraA, cameraB] = splitCamera(scene, at);
  const title = scene.title?.replace(/ \(phần (\d+)\)$/, "") || "Cảnh";
  const part = Number(/ \(phần (\d+)\)$/.exec(scene.title ?? "")?.[1] ?? 1) + 1;

  const settled = settleScene(scene);
  const people = scene.actors.map((a) => splitActor(a, settled.actors.find((s) => s.id === a.id) ?? a, at, duration));
  const inHands = new Map(people.flatMap(([, , carried], i): [string, number][] => (carried ? [[carried, i]] : [])));

  // Món đã được nhấc đi, đặt chỗ khác thì cảnh sau thấy đúng chỗ mới
  let details = scene.details;
  const renamed = new Map<string, string>();
  if (settled.tracks.length) {
    const placed = propsNow(settled, hangScene(scene).details, at, duration);
    const taken = new Set((scene.details ?? []).map((d) => d.id));
    details = (scene.details ?? []).flatMap((d): DetailItemConfig[] => {
      const track = settled.tracks.find((t) => t.id === d.id);
      const step = track && stepAt(track, at);
      if (!step || (step.where === "rest" && step.at < 0)) return [d];
      const live = placed.details.find((p) => p.id === d.id);
      return step.where === "gone" || placed.hidden.has(d.id) || !live ? [] : [{ ...d, offsetX: Math.round(live.offsetX ?? 0), offsetY: Math.round(live.offsetY ?? 0), by_hand: true }];
    });
    for (const t of settled.tracks.filter((k) => !taken.has(k.id) && stepAt(k, at).where === "rest" && stepAt(k, at).at >= 0)) {
      const live = placed.details.find((p) => p.id === t.id);
      if (!live) continue;
      const id = newDetailId(taken);
      renamed.set(t.id, id);
      details.push({ id, asset_id: t.asset, slot: live.slot, offsetX: Math.round(live.offsetX ?? 0), offsetY: Math.round(live.offsetY ?? 0), scale: t.scale, by_hand: true });
    }
  }
  const actorsB = people.map(([, b], i) => {
    const held = [...inHands].find(([, who]) => who === i)?.[0];
    // Đang bưng một món to: nhấc lại ngay lúc mở cảnh, để tay và món đồ vẫn dính nhau
    return held && details?.some((d) => d.id === held) ? { ...b, actions: [{ do: "pick_up" as const, on: held, atSec: 0, lastsSec: 0.1 }, ...(b.actions ?? [])] } : b;
  });

  // Máy quay đang ngắm món vừa được cầm lên thì cảnh sau ngắm người cầm nó
  const holderOf = (id: string | undefined) => (id && !details?.some((d) => d.id === id) ? settled.tracks.map((t) => (t.id === id ? stepAt(t, at).actorId : undefined)).find(Boolean) : undefined);
  const aimed = <T extends { target_prop?: string; target_actor_id?: string }>(shot: T): T => { const who = holderOf(shot.target_prop); return who ? { ...shot, target_prop: undefined, target_actor_id: who } : shot; };

  const sfx = scene.audio?.sfx;
  const sound = (list: NonNullable<typeof sfx>) => (scene.audio ? { audio: { ...scene.audio, sfx: list.length ? list : undefined } } : {});
  const span = outsideSpan(scene);
  const outside = scene.outside;

  let carA = scene.car;
  let carB = scene.car;
  if (scene.car?.events?.length) {
    const car = seatCar(scene);
    const events = scene.car.events;
    const lasting = (e: CarEvent) => e.atSec < at && (e.lastsSec === undefined ? e.do !== "oncoming" && (e.do === "stall" || e.do === "brake" || e.do === "start" || carEventAt(car, e.do, at) > 0.1) : e.atSec + e.lastsSec > at + 0.2);
    const moving = events.filter((e) => e.atSec < at && ["brake", "stall", "start"].includes(e.do)).at(-1);
    carA = { ...scene.car, events: events.filter((e) => e.atSec < at) };
    carB = {
      ...scene.car,
      ...(moving && moving.lastsSec === undefined ? { moving: moving.do === "start" } : {}),
      events: [
        ...events.filter((e) => lasting(e) && !["brake", "stall", "start"].includes(e.do)).map((e) => ({ ...e, atSec: 0, ...(e.lastsSec !== undefined ? { lastsSec: cents(e.atSec + e.lastsSec - at) } : {}) })),
        ...events.filter((e) => e.atSec >= at).map((e) => ({ ...e, atSec: cents(e.atSec - at) })),
      ],
    };
  }
  const footage = scene.footage;
  const common = { events: undefined, camera: undefined, outside: undefined } satisfies Partial<DirectorSceneScript>;
  // Chữ đang hiện lúc cắt thì sang cảnh sau vẫn còn
  const notesB = (scene.notes ?? []).flatMap((n) => {
    if (n.atSec >= at) return [{ ...n, atSec: cents(n.atSec - at) }];
    const left = n.atSec + (n.lastsSec ?? NOTE_SECONDS[n.kind]) - at;
    return left > 0.4 ? [{ ...n, atSec: 0, ...(Number.isFinite(left) ? { lastsSec: cents(left) } : {}), ...(n.kind === "paper" ? { written: true } : {}) }] : [];
  });
  const notesA = (scene.notes ?? []).filter((n) => n.atSec < at);
  const first: DirectorSceneScript = {
    ...scene, ...common, notes: notesA.length ? notesA : undefined, title: scene.title || undefined, dialogue: before, duration_sec: at, actors: people.map(([a]) => a), events: eventsA, camera: cameraA, car: carA, ...sound(sfx?.filter((c) => c.atTimeSec < at) ?? []),
    outside: outside && span && span[0] < at - 0.3 ? outside : undefined,
  };
  const second: DirectorSceneScript = {
    ...scene, ...common, notes: notesB.length ? notesB : undefined, scene_id: newId, title: `${title} (phần ${part})`, chapterTitle: undefined, transitionIn: undefined, dialogue: after, duration_sec: cents(duration - at), actors: actorsB, details, events: eventsB, camera: cameraB && { ...aimed(cameraB), keyframes: cameraB.keyframes?.map(aimed) }, car: carB,
    ...sound((sfx ?? []).flatMap((c) => (c.atTimeSec >= at ? [{ ...c, atTimeSec: cents(c.atTimeSec - at) }] : c.durationSec && c.atTimeSec + c.durationSec > at + 0.5 ? [{ ...c, atTimeSec: 0, durationSec: cents(c.atTimeSec + c.durationSec - at) }] : []))),
    outside: outside && span && span[1] > at + 0.3 ? { ...outside, ...(span[0] < at ? { fromWords: undefined } : {}) } : undefined,
    ...(footage ? { footage: { ...footage, ...(footage.kind === "video" ? { startSec: cents((footage.startSec ?? 0) + at) } : {}) } } : {}),
  };
  return [first, second].map((s) => JSON.parse(JSON.stringify(s))) as [DirectorSceneScript, DirectorSceneScript];
}
