import { actionName, GESTURES, MOVES } from "./acting";
import { canAct, checkScene, readNarration as read, type Cue, type Addition, type FilmPlace, type SceneProblem } from "./autoDirect";
import { settleScene as settle, surfacesOf, type SettledScene } from "./contacts";
import { pendulumClock, seatAtDesk, shiftDetails, slumpedAtDesk, spreadOnDesk } from "./deskScene";
import { isSameScene, joinScenes } from "./filmAssembly";
import { isByHand } from "./handEdits";
import { getSlotCoordinates } from "./layoutRouter";
import { facadeIndoors, missingOutside, outsideName } from "./outside";
import { evaluateActorAtTime, legsOf } from "./motionUtils";
import { PLACES } from "./places";
import { DETAIL_RULES } from "./placementRules";
import { wordTimes } from "./speechTiming";
import type { ActorAction, ActorConfig, CameraKeyframe, CameraMotionConfig, CameraOperatorOptions, DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig, NamedCharacterPreset, PlaceId } from "./types";
import { doerAt, endsSentence, linesOf, mentionsIn, quotedWords, STOCK_GHOSTS, type Line } from "./whoIsWho";

/**
 * SỬA CHỖ JSON GHI SAI
 * autoDirect.ts thêm chỗ thiếu, còn file này sửa chỗ đã ghi mà trái với lời kể hoặc trái với cảnh bên cạnh.
 * - Suy ra chắc chắn được thì sửa, mỗi chỗ một khoá để người dùng tắt được.
 * - Không chắc thì để nguyên và đưa vào `doubts`, màn hình Cần xem lại sẽ hiện ra.
 * Không đụng tới cảnh gốc, chạy lại lần nữa thì không còn gì để sửa.
 */
export interface RepairOptions {
  /** Nhân vật trong Rắc-co, để biết "cô giúp việc" là ai */
  cast?: Partial<NamedCharacterPreset>[];
  /** Khoá những chỗ người dùng muốn giữ như JSON */
  skip?: ReadonlySet<string>;
  /** Chỉ sửa các cảnh này, cảnh khác dùng để đối chiếu */
  only?: ReadonlySet<number>;
  /** Cảnh đã có giọng đọc thì độ dài theo giọng, không kéo dãn nữa */
  retime?: boolean;
}
export interface RepairResult {
  scenes: DirectorSceneScript[];
  fixes: Addition[][];
  doubts: SceneProblem[][];
}

const DOORS = ["structure_wooden_latch_door", "structure_frosted_glass_door"];
const round2 = (n: number) => Math.round(n * 100) / 100;
const xOf = (o: { slot: ActorConfig["slot"]; offsetX?: number }) => getSlotCoordinates(o.slot, o.offsetX).x;
const lengthOf = (s: DirectorSceneScript) => s.duration_sec || 6;
const nameOf = (a: ActorConfig) => a.name?.split(/[(,/]/)[0].trim() || a.id.replace(/^(char|nv|actor)_/, "").split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
const thingName = (d: DetailItemConfig) => (DETAIL_RULES[d.asset_id]?.name ?? d.id).split(/[(,&/]/)[0].trim().toLowerCase();
const isBody = (a: ActorConfig) => a.idle === "still" && /lying|slumped/.test(a.pose);
const onStage = (s: DirectorSceneScript) => (s.perspective ?? "side_stage") === "side_stage";
const doorOf = (s: DirectorSceneScript) => s.environment_items.find((e) => DOORS.includes(e.asset_id));
const same = (a: string, b: string) => a.normalize("NFC") === b.normalize("NFC");
const says = (s: DirectorSceneScript, re: RegExp) => re.test((s.dialogue ?? "").toLowerCase().normalize("NFC"));
/** Truyện nhảy sang lúc khác thì đồ đạc và người không cần nối tiếp */
const JUMPS = /(sáng|trưa|chiều|tối|đêm|hôm) (hôm )?(sau|kia|nọ|trước|ấy|đó)|sáng hôm|đêm hôm|(tháng|năm|ngày|đêm|chiều) nào|mỗi (tháng|năm|ngày|đêm|tuần)|tuần sau|tháng sau|năm sau|nhiều năm|ngày trước|năm trước|lúc trước|hồi đó|ngày xưa|nhớ lại|vài giờ sau|mấy giờ sau/;

// Đang sửa phim thì mỗi lần chỉ một cảnh đổi, các cảnh khác không phải tính lại
const settledScenes = new WeakMap<DirectorSceneScript, SettledScene>();
const settleScene = (s: DirectorSceneScript): SettledScene => {
  let hit = settledScenes.get(s);
  if (!hit) settledScenes.set(s, (hit = settle(s)));
  return hit;
};
const readings = new WeakMap<DirectorSceneScript, Cue[]>();
const readNarration = (s: DirectorSceneScript): Cue[] => {
  let hit = readings.get(s);
  if (!hit) readings.set(s, (hit = read(s)));
  return hit;
};
/** Hai cảnh liền nhau quay cùng một căn phòng, cùng một lúc */
function carriesOn(a: DirectorSceneScript, b: DirectorSceneScript): boolean {
  if (!onStage(a) || !onStage(b) || a.theme !== b.theme || a.place !== b.place) return false;
  if (["fade_black", "vignette_close"].includes(b.transitionIn ?? "") || says(b, JUMPS)) return false;
  const shared = b.environment_items.filter((e) => a.environment_items.some((o) => o.asset_id === e.asset_id && Math.abs(xOf(o) - xOf(e)) < 60)).length;
  return shared > 0 && shared * 2 >= Math.min(a.environment_items.length, b.environment_items.length);
}

// ------------------------------------------------------------------------------------------ độ dài cảnh

/** Đọc hết lời kể với giọng bình thường thì cần mấy giây */
export function secondsToRead(dialogue: string): number {
  const words = wordTimes(dialogue, 9999);
  if (!words.length) return 0;
  const last = words[words.length - 1];
  return last.at + 1 / 2.4 + (endsSentence(last.raw) ? 0.55 : 0) + 0.5;
}

/** Đổi độ dài cảnh. Mọi mốc giờ bám theo đúng chữ của lời kể mà nó đang trùng */
export function stretchScene(scene: DirectorSceneScript, length: number): DirectorSceneScript {
  const old = lengthOf(scene);
  const [before, after] = [wordTimes(scene.dialogue ?? "", old), wordTimes(scene.dialogue ?? "", length)];
  const marks: [number, number][] = [[0, 0], ...before.map((w, i): [number, number] => [w.at, after[i].at]), [old, length]];
  const at = (t: number) => {
    if (t >= old) return length;
    let k = marks.length - 2;
    while (k > 0 && marks[k][0] > t) k--;
    const [[x0, y0], [x1, y1]] = [marks[k], marks[k + 1]];
    return round2(x1 > x0 ? y0 + ((t - x0) / (x1 - x0)) * (y1 - y0) : y0);
  };
  /** Cú giật mình dài bao lâu là do cơ thể, chỉ việc kéo dài trên 2 giây mới giãn theo lời */
  const beat = <T extends { atSec: number; lastsSec?: number }>(b: T): T => ({ ...b, atSec: at(b.atSec), ...(b.lastsSec !== undefined && b.lastsSec > 2 ? { lastsSec: round2(at(b.atSec + b.lastsSec) - at(b.atSec)) } : {}) });
  const move = (m: CameraMotionConfig): CameraMotionConfig => ({ ...m, ...(m.startTimeSec !== undefined ? { startTimeSec: at(m.startTimeSec) } : {}), ...(m.endTimeSec !== undefined ? { endTimeSec: at(m.endTimeSec) } : {}) });
  const shot = <T extends CameraOperatorOptions & { motion?: CameraMotionConfig }>(k: T): T => ({
    ...k,
    ...(k.motion ? { motion: move(k.motion) } : {}),
    ...(k.focus?.shiftAtSec !== undefined ? { focus: { ...k.focus, shiftAtSec: at(k.focus.shiftAtSec) } } : {}),
    ...(k.shakeAtSec !== undefined ? { shakeAtSec: at(k.shakeAtSec) } : {}),
  });
  return {
    ...scene,
    duration_sec: length,
    actors: scene.actors.map((a) => ({
      ...a,
      ...(a.actions ? { actions: a.actions.map(beat) } : {}),
      ...(a.speaks ? { speaks: a.speaks.map((l) => ({ atSec: at(l.atSec), lastsSec: round2(at(l.atSec + l.lastsSec) - at(l.atSec)) })) } : {}),
      ...(a.motion ? { motion: { ...a.motion, ...(a.motion.startTimeSec !== undefined ? { startTimeSec: at(a.motion.startTimeSec) } : {}), ...(a.motion.endTimeSec !== undefined ? { endTimeSec: at(a.motion.endTimeSec) } : {}) } } : {}),
    })),
    ...(scene.events ? { events: scene.events.map(beat) } : {}),
    ...(scene.notes ? { notes: scene.notes.map(beat) } : {}),
    ...(scene.car?.events ? { car: { ...scene.car, events: scene.car.events.map(beat) } } : {}),
    ...(scene.camera ? { camera: { ...shot(scene.camera), ...(scene.camera.keyframes ? { keyframes: scene.camera.keyframes.map((k) => ({ ...shot(k), startTimeSec: at(k.startTimeSec) })) } : {}) } } : {}),
    ...(scene.audio?.sfx ? { audio: { ...scene.audio, sfx: scene.audio.sfx.map((c) => ({ ...c, atTimeSec: at(c.atTimeSec) })) } } : {}),
  };
}

// ------------------------------------------------------------------------------------------ sửa từng cảnh

interface Desk {
  scenes: DirectorSceneScript[];
  /** Ghi một chỗ sửa. Người dùng đã tắt thì chỉ ghi vào danh sách, không sửa */
  fix: (i: number, key: string, text: string, next: () => DirectorSceneScript) => void;
  doubt: (i: number, problem: SceneProblem) => void;
}

const patch = (s: DirectorSceneScript, id: string, change: Partial<ActorConfig>): DirectorSceneScript => ({ ...s, actors: s.actors.map((a) => (a.id === id ? { ...a, ...change } : a)) });
const sorted = (list: ActorAction[]) => [...list].sort((p, q) => p.atSec - q.atSec);

/** Lời kể nói phòng bị khoá trái từ bên trong thì người đứng gõ cửa phải ở ngoài phòng */
function lockedRoom({ scenes, fix, doubt }: Desk) {
  for (let i = 0; i < scenes.length; i++) {
    if (!says(scenes[i], /bị (khóa|khoá)[^.]*từ (bên )?trong/) || !doorOf(scenes[i])) continue;
    // Phải có người phá cửa vào thì mới chắc họ ở ngoài. Cửa tự mở thì người trong cảnh có thể chính là người bị nhốt
    const opens = (s: DirectorSceneScript) => says(s, /(phá|cạy|đạp|tông|húc|xô|đập vỡ|bẻ)( \S+){0,2} (khóa|khoá|cửa|ổ)|xông vào/);
    // Cảnh mở cánh cửa ấy ra, trong ba cảnh kế tiếp. Cảnh ngoài cửa có thể đã được chuyển ra hành lang rồi
    const near = scenes.slice(i + 1, i + 4);
    const found = near.findIndex((s) => onStage(s) && opens(s) && doorOf(s)?.asset_id === doorOf(scenes[i])!.asset_id);
    if (found < 0 || near.slice(0, found + 1).some((s) => says(s, JUMPS))) continue;
    const k = i + 1 + found;
    const room = scenes[k];
    if (room.actors.some(canAct)) {
      const inside = room.actors.filter((a) => canAct(a) && evaluateActorAtTime(a, 0, lengthOf(room)).groundCoords.x < xOf(doorOf(room) ?? { slot: "center" }) + 60);
      if (inside.length && says(room, /phá (khóa|khoá|cửa)/)) doubt(k, { text: "Đoạn phá khoá ở ngoài và đoạn vào phòng đang nằm chung một cảnh, nên người phá khoá đã đứng sẵn trong phòng. Muốn đúng thì tách làm hai cảnh", at: 0, where: "actor", actorId: inside[0].id });
    }
    // Ngược về trước: ai có mặt trong căn phòng đang khoá đều phải ở ngoài
    for (let j = k - 1; j >= 0 && carriesOn(scenes[j], room); j--) {
      const s = scenes[j];
      if (!s.actors.some(canAct) || s.actors.some(isBody)) continue;
      // Nạn nhân lúc còn sống ngồi trong phòng thì để yên. Người lạ với hai cảnh khoá và phá cửa cũng vậy
      const outside = (a: ActorConfig) => !room.actors.some((o) => o.id === a.id && isBody(o)) && (j < i || [scenes[i], room].some((o) => o.actors.some((x) => x.id === a.id)));
      if (!s.actors.every(outside) || says(s, /(^|[\s,.])trong (căn )?phòng[\s,.]/)) continue;
      const door = doorOf(s);
      if (!door) continue;
      const text = (s.dialogue ?? "").toLowerCase().normalize("NFC");
      const named = ([["living_room", /phòng khách/], ["bedroom", /phòng ngủ|buồng ngủ/], ["kitchen", /nhà bếp|gian bếp|phòng bếp/], ["corridor", /hành lang|cầu thang/]] as [PlaceId, RegExp][]).find(([p, re]) => p !== s.place && re.test(text))?.[0];
      // Trước lúc biết cửa khoá thì chỉ chuyển khi lời kể nói rõ đang ở chỗ khác
      if (j < i && !named) continue;
      const place: PlaceId = named ?? "corridor";
      const keep = (e: EnvironmentItemConfig) => e === door || (place !== "corridor" && /window/.test(e.asset_id));
      const goneIds = new Set<string>([...s.environment_items.filter((e) => !keep(e)).map((e) => e.asset_id as string), ...(s.details ?? []).map((d) => d.id)]);
      const lead = s.actors.find(canAct)!;
      const look = <T extends Partial<CameraKeyframe>>(f: T): T => {
        if (!f.target_prop || !goneIds.has(f.target_prop)) return f;
        const { target_prop: _gone, ...rest } = f;
        return { ...rest, shot: "medium", target_actor_id: lead.id } as unknown as T;
      };
      fix(j, "place", `Chuyển người ra ${place === "corridor" ? "hành lang ngoài cửa" : PLACES[place].words[0]}, vì lúc này phòng còn khoá trái từ bên trong`, () => {
        const { key_light: _light, ...lighting } = s.lighting;
        return {
          ...s, place, lighting: { ...lighting, key_light: PLACES[place].light },
          environment_items: s.environment_items.filter(keep), details: [],
          actors: s.actors.map((a) => ({ ...a, ...(a.interact_with && goneIds.has(a.interact_with) ? { interact_with: undefined } : {}), ...(a.actions ? { actions: a.actions.map((x) => { if (!x.on || !goneIds.has(x.on)) return x; const { on: _on, ...rest } = x; return rest; }) } : {}) })),
          ...(s.events ? { events: s.events.filter((e) => !e.target || !goneIds.has(e.target)) } : {}),
          ...(s.camera ? { camera: { ...look(s.camera), ...(s.camera.keyframes ? { keyframes: s.camera.keyframes.map(look) } : {}) } } : {}),
        };
      });
    }
    // Cảnh trống của căn phòng ấy trước khi phát hiện xác
    const body = room.actors.find(isBody);
    if (body) for (let j = 0; j < k; j++) {
      const s = scenes[j];
      if (!onStage(s) || s.actors.length || s.place !== room.place || !body.interact_with || !s.environment_items.some((e) => e.asset_id === body.interact_with)) continue;
      doubt(j, { text: `Cảnh này quay đúng căn phòng nơi sau đó thấy ${nameOf(body)} nằm, mà chưa có ai ở đó. Nếu lúc này chuyện đã xảy ra thì nên quay chỗ khác hoặc thêm người vào`, where: "camera" });
    }
  }
}

/** Người nằm im, cánh cửa, món đang cầm: cảnh sau phải nối tiếp cảnh trước */
function continuity({ scenes, fix, doubt }: Desk, i: number) {
  const [a, b] = [scenes[i - 1], scenes[i]];
  if (!a || !carriesOn(a, b)) return;
  const end = lengthOf(a);
  for (const body of a.actors.filter(isBody)) {
    if (b.actors.some((x) => x.id === body.id) || isByHand(b, `actor:${body.id}`) || a.events?.some((e) => e.do === "hide" && e.target === body.id) || says(b, /khiêng|đưa (xác|thi thể|đi)|xe cứu thương|mang (xác|đi)|đem đi|chở đi|chôn|an táng|biến mất|tan biến|không còn ở|tỉnh dậy|ngồi dậy|đứng dậy/)) continue;
    const { actions: _a, speaks: _s, ...rest } = body;
    fix(i, `body${body.id}`, `Thêm lại ${nameOf(body)} đang nằm, vì cảnh trước còn nằm đó`, () => ({ ...scenes[i], actors: [...scenes[i].actors, { ...rest, zIndex: rest.zIndex ?? 19 }] }));
  }

  // Cửa đã mở thì cứ mở, cho tới khi có người đóng
  const before = settleScene(a);
  const door = doorOf(a);
  if (door && doorOf(b)?.asset_id === door.asset_id) {
    const last = (before.events ?? []).filter((e) => e.target === door.asset_id && ["open", "close"].includes(e.do)).at(-1);
    const touched = b.events?.some((e) => e.target === door.asset_id && ["open", "close", "shake"].includes(e.do)) || b.actors.some((x) => x.actions?.some((y) => ["open_door", "knock", "unlock"].includes(y.do) || y.on === door.asset_id));
    if (last?.do === "open" && !touched && !says(b, /(đóng|khép|sập|khóa|khoá|cài)( \S+){0,2} cửa|cửa( \S+){0,2} (đóng|khép|sập|khóa|khoá)/)) {
      fix(i, "door", "Cửa vẫn mở như cuối cảnh trước", () => ({ ...scenes[i], events: [{ do: "open", target: door.asset_id, atSec: 0, lastsSec: 0.01 }, ...(scenes[i].events ?? [])] }));
    }
  }

  // Món đang cầm mà sang cảnh sau đã nằm lại trên bàn: phải có lúc đặt xuống
  before.actors.forEach((who) => {
    const hand = who.hands?.at(-1);
    if (!hand?.carry) return;
    const prop = a.details?.find((d) => d.id === hand.carry!.id);
    const back = prop && b.details?.find((d) => d.id === prop.id && Math.abs(xOf(d) - xOf(prop)) < 90);
    const next = b.actors.find((x) => x.id === who.id);
    if (!prop || !back || (next?.heldItem && next.heldItem !== "none")) return;
    const at = round2(Math.max(hand.at + 1.5, end - 1.8));
    if (at > end - 1) return;
    fix(i - 1, `down${who.id}${prop.id}`, `${nameOf(who)}: đặt ${thingName(prop)} xuống, vì cảnh sau món đó đã ở trên bàn`, () =>
      patch(scenes[i - 1], who.id, { actions: sorted([...(scenes[i - 1].actors.find((x) => x.id === who.id)?.actions ?? []), { do: "put_down", atSec: at, lastsSec: 1.6 }]) }));
  });
  for (const who of a.actors) {
    const next = b.actors.find((x) => x.id === who.id);
    if (!next || who.pose !== next.pose && isBody(who)) continue;
    const settled = before.actors.find((x) => x.id === who.id);
    const held = settled?.hands ? settled.hands.at(-1)?.item : evaluateActorAtTime(who, end, end).heldItem ?? who.heldItem;
    if (held && held !== "none" && next.heldItem && next.heldItem !== "none" && next.heldItem !== held) doubt(i, { text: `Món trên tay ${nameOf(who)} khác với cuối cảnh trước`, at: 0, where: "actor", actorId: who.id });
  }
}

/** Việc và cảm xúc JSON gán cho người này, mà lời kể nói là của người kia */
function rightPerson({ scenes, fix }: Desk, i: number) {
  const words = wordTimes(scenes[i].dialogue ?? "", lengthOf(scenes[i]));
  const mentions = mentionsIn(words, scenes[i]);
  for (const cue of readNarration(scenes[i])) {
    const s = scenes[i];
    if (cue.kind !== "action" || !cue.actorId || MOVES[cue.action!.do]) continue;
    const at = words.findIndex((w) => w.at === cue.at);
    const doer = doerAt(words, mentions, at);
    if (!doer?.sure || doer.actor.id !== cue.actorId) continue;
    // "hai người cùng", "cả hai": việc của chung
    if (words.slice(Math.max(0, at - 8), at).some((w, k, all) => ["cùng", "họ"].includes(w.word) || (w.word === "cả" && ["hai", "ba", "bọn", "nhóm"].includes(all[k + 1]?.word)))) continue;
    const near = (x: ActorAction) => x.do === cue.action!.do && !x.auto && Math.abs(x.atSec - cue.at) < 0.9;
    const wrong = s.actors.find((a) => a.id !== cue.actorId && canAct(a) && a.actions?.some(near));
    const right = s.actors.find((a) => a.id === cue.actorId)!;
    if (!wrong || right.actions?.some(near)) continue;
    const moved = wrong.actions!.find(near)!;
    fix(i, `who${cue.action!.do}${cue.at}`, `Chuyển động tác ${actionName(moved.do).toLowerCase()} từ ${nameOf(wrong)} sang ${nameOf(right)}, đúng người ở chữ "${cue.words}"`, () => {
      const off = patch(s, wrong.id, { actions: wrong.actions!.filter((x) => x !== moved) });
      // Người đúng đang làm sẵn việc này từ trước thì để kéo dài, không làm lại từ đầu
      const going = right.actions?.find((x) => x.do === moved.do && x.atSec < moved.atSec && !right.actions!.some((y) => y !== x && y.atSec > x.atSec && y.atSec <= moved.atSec));
      const lasts = moved.lastsSec ?? GESTURES[moved.do]?.lasts ?? 2;
      const list = going
        ? right.actions!.flatMap((x) => (x === going ? [{ ...x, lastsSec: round2(moved.atSec + lasts - x.atSec) }] : [x]))
        : [...(right.actions ?? []), moved];
      return patch(off, right.id, { actions: sorted(list) });
    });
  }
}

/** "tiếng thét thất thanh của bà Lan": người đó phải há miệng thét, giật mình suông thì không ai hiểu tiếng thét từ đâu ra */
function whoScreams({ scenes, fix }: Desk, i: number) {
  const s = scenes[i];
  const words = wordTimes(s.dialogue ?? "", lengthOf(s));
  const quoted = quotedWords(words);
  const at = words.findIndex((w, k) => !quoted[k] && w.word === "tiếng" && ["thét", "hét", "la", "rú"].includes(words[k + 1]?.word) && !["không", "như", "chưa"].includes(words[k - 1]?.word));
  if (at < 0) return;
  const owner = mentionsIn(words, s).find((m) => m.from > at && m.from <= at + 6 && words.slice(at, m.from).some((w) => w.word === "của"))?.actor;
  if (!owner || !canAct(owner) || owner.actions?.some((x) => x.do === "scream")) return;
  const when = words[at].at;
  const near = owner.actions?.find((x) => !x.auto && ["startle", "freeze", "recoil", "cover_mouth"].includes(x.do) && Math.abs(x.atSec - when) < 1);
  fix(i, `scream${owner.id}`, `${nameOf(owner)} há miệng thét ở chữ "${words[at].word} ${words[at + 1].word}"`, () =>
    patch(s, owner.id, { actions: sorted(near ? owner.actions!.map((x) => (x === near ? { ...x, do: "scream", mood: "screaming" } : x)) : [...(owner.actions ?? []), { do: "scream", atSec: when, mood: "screaming" }]) }));
}

/** Môi chỉ cử động ở đúng câu của mình */
function rightVoice({ scenes, fix, doubt }: Desk, i: number) {
  const s = scenes[i];
  const lines = linesOf(s);
  const talks = (a: ActorConfig) => a.facialAction === "talking_jaw" || a.actions?.some((x) => !x.auto && ["talk", "talk_low"].includes(x.do));
  const talkers = s.actors.filter((a) => talks(a) || a.speaks);
  if (s.actors.some((a) => a.speaks) || (!lines.length && !talkers.length)) return;
  if (!lines.length) {
    const jaw = talkers.find((a) => a.facialAction === "talking_jaw");
    // Lời thoại gạch đầu dòng, hoặc có tiếng gọi, tiếng thưa thì đúng là đang nói
    if (jaw && !says(s, /(^|[\s"“])(tôi|mình|tao|ơi|ạ|nhé|nghen|hả)([\s,.!?]|$)|(^|[.!?…:]\s*)[–—-]\s/)) doubt(i, { text: `${nameOf(jaw)} mấp máy môi suốt cảnh mà lời kể không có câu nói nào`, where: "actor", actorId: jaw.id });
    return;
  }
  // Lời kể không nói thẳng thì chỉ tin khi JSON cũng cho đúng người đó nói, hoặc cảnh chỉ có một người
  const agreed = (l: Line) => l.sure || (l.speaker && (talkers.length ? talkers.every((a) => a.id === l.speaker!.id || lines.some((o) => o.sure && o.speaker!.id === a.id)) && talkers.some((a) => a.id === l.speaker!.id) : s.actors.filter(canAct).length === 1));
  if (!lines.every(agreed)) {
    if (new Set(talkers.map((a) => a.id)).size !== 1 || lines.length > 1) lines.filter((l) => !agreed(l)).slice(0, 1).forEach((l) => doubt(i, { text: `Chưa rõ ai nói câu ${l.text.length > 40 ? `${l.text.slice(0, 40)}…"` : l.text}`, at: l.from, where: "actor", actorId: talkers[0]?.id }));
    return;
  }
  const speakers = s.actors.filter((a) => lines.some((l) => l.speaker!.id === a.id));
  const strangers = talkers.filter((a) => !speakers.includes(a));
  const silent = speakers.filter((a) => !talks(a));
  const spoken = lines.reduce((n, l) => n + l.to - l.from, 0);
  const tooMuch = talkers.some((a) => a.facialAction === "talking_jaw") && spoken < lengthOf(s) * 0.65;
  if (!strangers.length && !silent.length && !tooMuch) return;
  const text = `Môi chỉ cử động đúng câu của mình: ${speakers.map((a) => `${nameOf(a)} ${lines.filter((l) => l.speaker!.id === a.id).map((l) => `giây ${l.from.toFixed(1)} đến ${l.to.toFixed(1)}`).join(", ")}`).join("; ")}${strangers.length ? `. ${strangers.map(nameOf).join(", ")} không nói` : ""}`;
  fix(i, "voice", text, () => ({
    ...s,
    actors: s.actors.map((a) => {
      const own = lines.filter((l) => l.speaker!.id === a.id);
      if (!own.length) {
        if (!strangers.includes(a)) return a;
        const { facialAction, ...rest } = a;
        return { ...rest, ...(facialAction && facialAction !== "talking_jaw" ? { facialAction } : {}), ...(a.actions ? { actions: a.actions.filter((x) => !["talk", "talk_low"].includes(x.do)) } : {}) };
      }
      const speaks = own.map((l) => ({ atSec: l.from, lastsSec: round2(l.to - l.from) }));
      // Tay diễn tả lúc nói cũng dừng khi hết câu
      const actions = a.actions?.map((x) => {
        if (!["talk", "talk_low"].includes(x.do) || x.lastsSec !== undefined) return x;
        const line = own.find((l) => x.atSec < l.to);
        return line ? { ...x, atSec: Math.max(x.atSec, line.from), lastsSec: round2(Math.max(0.6, line.to - Math.max(x.atSec, line.from))) } : x;
      });
      return { ...a, speaks, ...(actions ? { actions: sorted(actions) } : {}) };
    }),
  }));
}

/** Những chữ cho biết người đó đang ở yên tại chỗ */
const STANDS = ["đứng", "ngồi", "run", "nép", "dựa", "tựa", "co", "nấp", "núp", "chờ", "đợi", "khựng", "sững", "chết", "lấp", "chực", "gục", "quỳ"];

/** Chỗ đứng, quãng đi, hướng nhìn, và đồ trên bàn */
function rightSpot({ scenes, fix, doubt }: Desk, i: number) {
  let s = scenes[i];
  const length = lengthOf(s);
  const words = wordTimes(s.dialogue ?? "", length);
  const quoted = quotedWords(words);
  const mentions = mentionsIn(words, s);
  const people = s.actors.filter(canAct);

  // Đồ trên bàn phải nằm đúng mặt bàn
  const tops = surfacesOf(s);
  for (const d of s.details ?? []) {
    // Món treo tường, treo trần, bóng ma: cao thấp thế nào là chủ ý
    if (d.slot.startsWith("air") || /wall|ceiling|window|curtain|hanging|bulb|cobweb|fan|ghost|aura|shadow|eyes|wire|crow|lamp_street|street_lamp|camera|wisp|mist|glass_wiping/.test(d.asset_id)) continue;
    const { x, y } = getSlotCoordinates(d.slot, d.offsetX, d.offsetY);
    const table = tops.filter((t) => t.id !== d.id && t.id !== d.asset_id && x > t.x0 - 4 && x < t.x1 + 4).sort((p, q) => Math.abs(p.y - y) - Math.abs(q.y - y))[0];
    if (!table || !/desk|table|counter|altar/.test(table.id) || Math.abs(table.y - y) <= 14 || Math.abs(table.y - y) > 45 || (d.offsetY ?? 0) > -40) continue;
    fix(i, `top${d.id}`, `Đặt ${thingName(d)} lên đúng mặt bàn, đang lệch ${Math.round(Math.abs(table.y - y))}px`, () => ({
      ...scenes[i], details: scenes[i].details!.map((o) => (o.id === d.id ? { ...o, offsetY: Math.round((o.offsetY ?? 0) + table.y - y) } : o)),
    }));
  }

  // "đang run rẩy nơi cửa": phải đứng cạnh cửa
  const door = s.environment_items.find((e) => /door|gate/.test(e.asset_id));
  if (door) for (let k = 0; k + 1 < words.length; k++) {
    if (quoted[k] || !["nơi", "ở", "bên", "trước", "ngưỡng", "cạnh", "ngay", "tựa"].includes(words[k].word) || words[k + 1].word !== "cửa" || ["sổ", "kính", "hàng", "tiệm", "tủ", "miệng"].includes(words[k + 2]?.word)) continue;
    let start = k;
    while (start > 0 && !/[,;:.?!…]["”')]*$/.test(words[start - 1].raw)) start--;
    const named = mentions.filter((m) => m.from >= start && m.to <= k).at(-1);
    const who = named?.actor;
    // "thấy cái bóng nơi cửa": người thấy không đứng ở cửa
    const between = words.slice(named?.to ?? k, k).map((w) => w.word);
    if (!between.some((w) => STANDS.includes(w)) || between.some((w) => ["nhìn", "thấy", "nghe", "bóng", "tiếng", "ngó", "về", "đặt", "để"].includes(w))) continue;
    if (!who || !canAct(who) || /sitting|kneel|squat/.test(who.pose) || who.motion || who.actions?.some((x) => MOVES[x.do])) continue;
    const [here, there] = [xOf(who), xOf(door)];
    if (Math.abs(here - there) <= 240) continue;
    const others = people.filter((p) => p.id !== who.id).map((p) => evaluateActorAtTime(p, words[k].at, length).groundCoords.x);
    const inner = there > 960 ? -1 : 1;
    const spot = [there + inner * 130, there - inner * 150].find((x) => x > 120 && x < 1800 && others.every((o) => Math.abs(o - x) >= 140));
    if (spot === undefined) continue;
    fix(i, `door${who.id}`, `Cho ${nameOf(who)} đứng cạnh cửa, đúng chữ "${words[k].word} cửa"`, () => patch(scenes[i], who.id, { offsetX: Math.round(spot - getSlotCoordinates(who.slot).x) }));
  }

  // "bước lại gần" mà chỉ nhích vài chục px
  for (const cue of readNarration(s)) {
    if (cue.kind !== "action" || !["walk", "run"].includes(cue.action!.do) || !/tới|lại|đến|vào|ra|tiến/.test(cue.words)) continue;
    const who = s.actors.find((a) => a.id === cue.actorId);
    const first = who?.actions?.find((x) => MOVES[x.do]);
    if (!who || !first || who.motion || Math.abs(first.atSec - cue.at) > 1.5 || who.actions![0] !== first && first.atSec > 1.5) continue;
    const done = settleScene(s).actors.find((a) => a.id === who.id)!;
    const leg = legsOf(done, length)[0];
    if (leg && Math.abs(leg.to.x - leg.from.x) >= 90) continue;
    // Cuối cảnh trước đang đứng đúng chỗ này thì dời ra xa lại thành nhảy chỗ
    const past = i > 0 && carriesOn(scenes[i - 1], s) ? scenes[i - 1].actors.find((a) => a.id === who.id) : undefined;
    if (past && Math.abs(evaluateActorAtTime(past, lengthOf(scenes[i - 1]), lengthOf(scenes[i - 1])).groundCoords.x - xOf(who)) < 100) continue;
    const goal = leg?.to.x ?? evaluateActorAtTime(done, first.atSec + 1, length).groundCoords.x;
    const looks = evaluateActorAtTime(done, first.atSec + 1.2, length).facing === "left" ? 1 : -1;
    const from = goal + looks * 200;
    if (from < 120 || from > 1800 || people.some((p) => p.id !== who.id && Math.abs(xOf(p) - from) < 110)) continue;
    fix(i, `far${who.id}`, `Cho ${nameOf(who)} đứng xa ra 200px từ đầu cảnh, để thấy rõ lúc "${cue.words}"`, () => patch(scenes[i], who.id, { offsetX: Math.round(from - getSlotCoordinates(who.slot).x), facing: looks > 0 ? "left" : "right" }));
  }

  // Sững sờ trước cảnh tượng thì phải nhìn về phía đó
  const body = s.actors.find(isBody);
  s = scenes[i];
  if (body) for (const who of people) {
    const now = settleScene(scenes[i]).actors.find((a) => a.id === who.id)!;
    for (const x of who.actions ?? []) {
      if (x.auto || x.facing || x.on || !["freeze", "startle", "recoil", "cover_mouth"].includes(x.do) || (x.mood ?? GESTURES[x.do]?.mood) !== "shocked") continue;
      const state = evaluateActorAtTime(now, x.atSec + 0.4, length);
      const toward = xOf(body) < state.groundCoords.x ? "left" : "right";
      if (state.facing === toward) continue;
      // Câu đó phải đang nói tới người nằm kia, không phải tiếng chuông hay tiếng gõ cửa
      const heard = words.findLastIndex((w) => w.at <= x.atSec + 0.3);
      let [open, close] = [Math.max(0, heard), Math.max(0, heard)];
      while (open > 0 && !endsSentence(words[open - 1].raw)) open--;
      while (close + 1 < words.length && !endsSentence(words[close].raw)) close++;
      const line = words.slice(open, close + 1).map((w) => w.word).join(" ");
      if (!/(^| )(xác|thi thể|cảnh tượng|nằm|gục)( |$)/.test(line) || /(^| )(nghe|tiếng|chuông)( |$)/.test(line)) continue;
      fix(i, `face${who.id}${x.atSec}`, `${nameOf(who)} quay về phía ${nameOf(body)} lúc sững sờ, trước đó đang nhìn hướng khác`, () => patch(scenes[i], who.id, { actions: scenes[i].actors.find((a) => a.id === who.id)!.actions!.map((y) => (y.do === x.do && y.atSec === x.atSec ? { ...y, facing: toward } : y)) }));
    }
  }

  // Người nằm đè lên đồ trên bàn: phải người làm phim quyết
  const under = body && tops.find((t) => t.id === body.interact_with);
  const crowd = body && body.pose !== "pose_slumped_desk" && under && !(scenes[i - 1]?.actors.some((a) => a.id === body.id)) ? (s.details ?? []).filter((d) => { const c = getSlotCoordinates(d.slot, d.offsetX, d.offsetY); return Math.abs(c.y - under.y) < 45 && Math.abs(c.x - xOf(body)) < 135 && c.x > under.x0 && c.x < under.x1; }) : [];
  if (body && crowd.length) doubt(i, { text: `${nameOf(body)} nằm dài trên bàn, chồng lên ${crowd.map((d) => thingName(d)).join(" và ")}. Bàn không đủ chỗ cho cả hai`, at: 0, where: "actor", actorId: body.id });
}

/** Lời kể gọi tên một người của phim đang làm gì đó, mà cảnh không có người này */
function whoIsMissing({ scenes, doubt }: Desk, i: number, cast: ActorConfig[]) {
  const s = scenes[i];
  if (!onStage(s) || !s.actors.length) return;
  const words = wordTimes(s.dialogue ?? "", lengthOf(s));
  const quoted = quotedWords(words);
  const absent = cast.filter((c) => !STOCK_GHOSTS.includes(c.id) && !s.actors.some((a) => a.id === c.id));
  const starts = (k: number) => k === 0 || endsSentence(words[k - 1].raw);
  const hit = mentionsIn(words, { ...s, actors: [...s.actors, ...absent] }).find((m) => !m.pronoun && !quoted[m.from] && starts(m.from) && absent.some((a) => a.id === m.actor.id));
  if (hit) doubt(i, { text: `Lời kể nói tới ${nameOf(hit.actor)} mà cảnh không có người này`, at: words[hit.from].at, where: "actor" });
}

/** Lời kể xưng "tôi", không tính chữ tôi trong câu thoại */
const tellsAsI = (s: DirectorSceneScript) => says({ ...s, dialogue: (s.dialogue ?? "").replace(/["“][^"”]*["”]/g, " ") }, /(^|[\s,])tôi([\s,.]|$)/);

/** Sửa cả phim, cảnh trước xong mới tới cảnh sau để hai cảnh nối đúng nhau */
export function repairFilm(input: DirectorSceneScript[], options: RepairOptions = {}): RepairResult {
  const { skip = new Set<string>(), only, retime = true, cast = [] } = options;
  const names = new Map(cast.filter((c) => c.id && c.name).map((c) => [c.id!, c.name!]));
  const scenes = input.map((s, i) => (only && !only.has(i)) || !s.actors.some((a) => !a.name && names.has(a.id)) ? s : { ...s, actors: s.actors.map((a) => (a.name || !names.has(a.id) ? a : { ...a, name: names.get(a.id) })) });
  // Cảnh giữ nguyên vẫn cần biết tên để đối chiếu, nhưng không được ghi đè
  const fixes: Addition[][] = input.map(() => []);
  const doubts: SceneProblem[][] = input.map(() => []);
  const may = (i: number) => !only || only.has(i);
  const desk: Desk = {
    scenes,
    fix: (i, key, text, next) => {
      if (!may(i)) return;
      const full = `${input[i].scene_id}|sửa|${key}`;
      if (fixes[i].some((f) => f.key === full)) return;
      fixes[i].push({ key: full, text });
      if (!skip.has(full)) scenes[i] = next();
    },
    doubt: (i, problem) => { if (may(i) && !doubts[i].some((d) => same(d.text, problem.text))) doubts[i].push(problem); },
  };

  scenes.forEach((s, i) => {
    if (!retime || !may(i) || !onStage(s) || !s.dialogue) return;
    const need = secondsToRead(s.dialogue);
    const [now, read] = [lengthOf(s), need - 1];
    if (read <= 0 || (now - 1) / read >= 0.78) return;
    const length = Math.min(40, Math.ceil(need));
    if (length <= now) return;
    desk.fix(i, "length", `Kéo dài từ ${now} lên ${length} giây, vì lời kể đọc bình thường hết ${Math.round(need)} giây`, () => stretchScene(scenes[i], length));
  });
  scenes.forEach((s, i) => {
    const wrong = onStage(s) ? facadeIndoors(s) : null;
    if (wrong) desk.fix(i, "facade", `Đưa ${outsideName({ place: "village", building: wrong.building })} ra khỏi phòng, cho xem từ bên ngoài`, () => wrong.scene);
  });
  // Giây đầu tiên là lúc người xem quyết định ở lại, không được để màn đen
  const opening = scenes[0]?.transitionIn;
  if (opening && ["fade_black", "vignette_close"].includes(opening)) desk.fix(0, "blackstart", "Vào phim có hình ngay từ giây đầu, bỏ đoạn màn đen", () => { const { transitionIn: _t, ...rest } = scenes[0]; return rest; });
  // Lời kể tả nơi chốn nhìn từ ngoài mà hình chỉ ở trong: chỉ nhắc. Có thêm hay không, thêm hình nào là người dùng quyết
  for (const { index, shot, said, undrawn } of missingOutside(scenes)) {
    const lead = `Lời kể tả "${said}" mà phim chưa cho xem nơi đó từ bên ngoài`;
    desk.doubt(index, shot
      ? { text: `${lead}. Công cụ có sẵn hình ${outsideName(shot)}${shot.building && shot.building !== "structure_hill_villa" ? `, cảnh quanh là ${PLACES[shot.place].name.toLowerCase()}` : ""}`, where: "events", outside: shot }
      : { text: `${lead}. Công cụ chưa có hình ${undrawn} nên không thêm được`, where: "events" });
  }
  // Truyện xưng "tôi": người đứng một mình trong các cảnh có chữ tôi là người kể
  const alone = scenes.filter((s) => s.actors.filter(canAct).length === 1 && tellsAsI(s)).map((s) => s.actors.find(canAct)!.id);
  if (alone.length > 1 && new Set(alone).size === 1) scenes.forEach((s, i) => { if (may(i) && !s.narrator_id && s.actors.length && tellsAsI(s)) scenes[i] = { ...s, narrator_id: alone[0] }; });
  const people = [...new Map(scenes.flatMap((s) => s.actors).map((a) => [a.id, a])).values()];
  lockedRoom(desk);
  const slumped = slumpedAtDesk(scenes);
  const seat = (i: number) => slumped.forEach((id) => {
    const next = seatAtDesk(scenes[i], id);
    if (next) desk.fix(i, `slump${id}`, `Cho ${nameOf(scenes[i].actors.find((a) => a.id === id)!)} ngồi ghế, gục đầu trên bàn như lời kể, không nằm dài trên mặt bàn`, () => next);
  });
  scenes.forEach((s, i) => { if (onStage(s) && may(i)) seat(i); });
  const spread = (key: string) => spreadOnDesk(scenes, (i) => onStage(scenes[i])).forEach((by, i) => {
    if (fixes[i].some((f) => f.key.endsWith("|spread"))) return;
    const names = scenes[i].details!.filter((d) => by.has(d.id)).map(thingName).join(", ");
    desk.fix(i, key, `Xếp lại ${names} trên bàn cho rời nhau, trước đó chồng lên nhau hoặc bị che`, () => shiftDetails(scenes[i], by));
  });
  spread("spread");
  scenes.forEach((s, i) => {
    if (onStage(s)) {
      if (may(i)) {
        const clock = isByHand(scenes[i], "clock") ? null : pendulumClock(scenes[i]);
        if (clock) desk.fix(i, "clock", "Thêm đồng hồ quả lắc vào phòng, vì lời kể nhắc tới nó", () => ({ ...scenes[i], details: [...(scenes[i].details ?? []), clock] }));
        rightPerson(desk, i); whoScreams(desk, i); rightSpot(desk, i); rightVoice(desk, i); }
      continuity(desk, i);
      if (may(i)) seat(i);
    }
    whoIsMissing(desk, i, people);
  });
  // Người vừa được thêm lại vào cảnh sau có thể gục lên món đồ ở đó
  spread("spread2");
  return { scenes, fixes, doubts };
}

/** Mỗi chỗ trái lời kể hay trái cảnh bên cạnh bị trừ chừng này điểm */
const WRONG = 5;
/** Điểm một cảnh, trừ cả những chỗ JSON ghi sai chứ không riêng chỗ còn thiếu */
export const honestScore = (scene: DirectorSceneScript, wrong: number, withAuto = false) => Math.max(0, checkScene(scene, withAuto).score - WRONG * wrong);
/** Điểm cả phim, cảnh dài nặng hơn cảnh ngắn. `wrong` là số chỗ sai còn lại của từng cảnh */
export const honestFilmScore = (scenes: DirectorSceneScript[], wrong: number[], withAuto = false) =>
  scenes.length ? Math.round(scenes.reduce((n, s, i) => n + honestScore(s, wrong[i] ?? 0, withAuto) * lengthOf(s), 0) / scenes.reduce((n, s) => n + lengthOf(s), 0)) : 0;

/** Sửa một lượt sắp ghép vào phim: đối chiếu với các cảnh đang có, nhưng không đụng tới chúng */
export function repairIncoming(film: DirectorSceneScript[], incoming: DirectorSceneScript[], script: string, options: RepairOptions = {}, replacing?: ReadonlyMap<string, string>): RepairResult & { place: FilmPlace } {
  if (!film.length) return { ...repairFilm(incoming, options), place: { film: incoming, spots: incoming.map((_, k) => k) } };
  const joined = joinScenes(film, incoming, script, replacing).scenes;
  const old = new Set(film);
  const spots = incoming.map((s) => {
    const exact = joined.indexOf(s);
    // Mã trùng thì joinScenes đặt mã mới, còn lại mọi thứ y nguyên
    return exact >= 0 ? exact : joined.findIndex((j) => !old.has(j) && !incoming.includes(j) && isSameScene({ ...j, scene_id: s.scene_id }, s));
  });
  const context = [...joined];
  spots.forEach((at, k) => { if (at >= 0) context[at] = incoming[k]; });
  const out = repairFilm(context, { ...options, only: new Set(spots.filter((n) => n >= 0)) });
  return {
    scenes: spots.map((at, k) => (at >= 0 ? out.scenes[at] : incoming[k])),
    fixes: spots.map((at) => out.fixes[at] ?? []),
    doubts: spots.map((at) => out.doubts[at] ?? []),
    place: { film: context, spots },
  };
}
