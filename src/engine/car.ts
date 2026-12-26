import { isDriver } from "./cabin";
import { MOVES } from "./acting";
import { CAMERA_SHOT_PRESETS } from "./cameraUtils";
import { wordTimes } from "./speechTiming";
import { smoothstep } from "./silhouette/geometry";
import type {
  ActorConfig, CameraKeyframe, CameraShotType, CarConfig, CarEvent, CarEventId, CarSceneryId, CarSeatId, CarViewId, CharacterPoseId, DirectorCameraConfig, DirectorSceneScript,
} from "./types";

/**
 * CẢNH TRONG Ô TÔ
 * JSON chỉ cần ghi "place": "car", nhân vật và lời kể. File này lo phần còn lại lúc vẽ, không ghi đè JSON:
 *  1. ai ngồi ghế nào. Lời kể nhắc có người ở ghế sau mà JSON không có ai ngồi đó thì tự thêm một bóng người,
 *  2. mỗi cú máy nhìn từ đâu: đầu xe nhìn vào, ghế sau nhìn ra đường, qua gương chiếu hậu, hay nhìn ngang khoang xe,
 *  3. xe chạy, phanh, chết máy, đèn xe bám theo, dấu tay trên kính vào lúc nào.
 * Hình vẽ nằm ở silhouette/CarScene.tsx.
 */
export const CAR_VIEWS: Record<CarViewId, string> = {
  front: "Từ đầu xe nhìn vào, thấy mặt mọi người",
  road: "Từ ghế sau nhìn ra đường phía trước",
  mirror: "Cận gương chiếu hậu, thấy ghế sau",
  side: "Nhìn ngang khoang xe",
};
export const CAR_SEATS: Record<CarSeatId, string> = {
  driver: "Ghế lái",
  front: "Ghế phụ, cạnh người lái",
  back: "Ghế sau, tự chọn chỗ",
  back_left: "Ghế sau, sau lưng người lái",
  back_middle: "Ghế sau, ở giữa",
  back_right: "Ghế sau, sau lưng ghế phụ",
  outside: "Đứng ngoài xe, sát cửa kính",
  road: "Đứng giữa đường, trước mũi xe",
};
export const CAR_EVENTS: Record<CarEventId, string> = {
  tailing: "Đèn xe bám theo phía sau",
  oncoming: "Đèn xe ngược chiều quét qua",
  police: "Đèn cảnh sát xanh đỏ",
  handprints: "Dấu bàn tay hiện trên kính",
  fogged: "Kính mờ hơi nước",
  cabin_light: "Bật đèn trần trong xe",
  brake: "Phanh gấp, người chúi tới",
  stall: "Xe chết máy, tắt đèn",
  start: "Nổ máy, chạy đi",
};
export const CAR_SCENERIES: Record<CarSceneryId, string> = { country: "Đường quê, đường vắng", forest: "Đường rừng", city: "Đường phố", mountain: "Đường đèo" };
const keys = <T extends string>(o: Record<T, string>) => Object.keys(o) as T[];
export const VALID_CAR_VIEWS = keys(CAR_VIEWS);
export const VALID_CAR_SEATS = keys(CAR_SEATS);
export const VALID_CAR_EVENTS = keys(CAR_EVENTS);
export const VALID_CAR_SCENERIES = keys(CAR_SCENERIES);

/** Chỗ ngồi thật, sau khi "back" đã được xếp vào một trong ba chỗ của băng sau */
export type CarSpot = Exclude<CarSeatId, "back">;
export interface CarRider {
  actor: ActorConfig;
  spot: CarSpot;
  lying: boolean;
  /** Công cụ tự thêm vì lời kể có nhắc: bóng người ở ghế sau, tài xế không mặt */
  extra: boolean;
  /** Giây bóng người bắt đầu hiện ra */
  from: number;
}
export interface Car extends Required<Omit<CarConfig, "view">> {
  view?: CarViewId;
  riders: CarRider[];
  duration: number;
  /** Lời kể nhắc gương chiếu hậu ở những giây này */
  mirrorAt: number[];
}

type CarScene = Pick<DirectorSceneScript, "actors" | "car" | "dialogue" | "title" | "duration_sec" | "narrator_id">;

const lower = (s: string | undefined) => (s ?? "").toLowerCase().normalize("NFC");
/** Khớp trọn chữ tiếng Việt: \b của JavaScript không hiểu chữ có dấu */
const words = (source: string, flags = "u") => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, flags);

const BACK = words("(?:băng |hàng )?ghế sau|băng sau|hàng sau");
const NOBODY = words("(?:không|chẳng|chả|chưa|làm gì)(?: hề| còn| thấy| có)* (?:ai|một ai|người nào|người|bóng người|gì)|trống (?:không|trơn|rỗng|hoác|vắng)|để trống|bỏ trống");
const SOMEBODY = words("ai đó|có ai|có người|người|bóng(?: người| đen| dáng)?|cô (?:gái|ấy|ta|bé)|cậu bé|đứa (?:bé|trẻ|nhỏ)|bà (?:cụ|lão|già|ta|ấy)|ông (?:cụ|lão|già|ta|ấy)|đàn ông|đàn bà|phụ nữ|thằng bé|con bé|thiếu nữ|cụ già|hắn|xác|thi thể|khuôn mặt|gương mặt|đôi mắt|vị khách|hồn ma|oan hồn|con ma");
const NOT_A_RIDER = words("người (?:lái|tài xế)|ghế người", "gu");

/** Giây mà lời kể đọc tới ký tự thứ `index` */
const timeAt = (dialogue: string, index: number, duration: number): number => {
  const times = wordTimes(dialogue, duration);
  const before = wordTimes(dialogue.slice(0, index), duration).length;
  return times[Math.min(before, times.length - 1)]?.at ?? 0;
};

interface Mention { piece: string; index: number }
/** Những mẩu câu nói rằng có người ở ghế sau. "Ghế sau trống không" thì không tính */
function backSeatMentions(text: string): Mention[] {
  const out: Mention[] = [];
  for (const s of text.matchAll(/[^.!?…;]+/gu)) {
    if (!BACK.test(s[0])) continue;
    for (const p of s[0].matchAll(/(?:(?!nhưng|vậy mà|thế mà)[^,])+(?:nhưng|vậy mà|thế mà)?/gu)) {
      const piece = p[0].replace(NOT_A_RIDER, " ");
      if (!SOMEBODY.test(piece) || NOBODY.test(piece)) continue;
      if (BACK.test(piece) || words("ngồi|nằm|gương|hiện ra|xuất hiện").test(piece)) out.push({ piece, index: s.index + p.index + p[0].length - p[0].trimStart().length });
    }
  }
  return out;
}

const EVENT_WORDS: [CarEventId, RegExp][] = [
  ["tailing", words("(?:đèn|xe)[^.,!?]{0,24}(?:phía sau|đằng sau|sau xe)|bám (?:đuôi|theo|sát)")],
  ["oncoming", words("(?:xe|đèn)[^.,!?]{0,24}(?:ngược chiều|đi ngược lại)")],
  ["police", words("(?:xe|còi|đèn) (?:cảnh sát|công an)")],
  ["handprints", words("(?:dấu|vết|vệt)(?: bàn)? tay")],
  ["fogged", words("kính[^.,!?]{0,20}(?:mờ|đọng|phủ hơi|hơi nước)")],
  ["cabin_light", words("(?:bật|sáng)[^.,!?]{0,12}đèn trần|đèn trần[^.,!?]{0,12}(?:sáng|bật)")],
  ["brake", words("(?:phanh|thắng)(?: xe)? (?:gấp|kít|cháy|dúi)|đạp(?: mạnh| vội)? (?:phanh|thắng)")],
  ["stall", words("chết máy|máy xe[^.,!?]{0,12}tắt|(?:xe|động cơ)[^.,!?]{0,12}(?:tắt ngấm|tắt lịm)")],
  ["start", words("(?:nổ|đề|khởi động) máy|rồ ga|nhấn ga|lăn bánh")],
];

export function readCarEvents(dialogue: string | undefined, duration: number): CarEvent[] {
  const text = lower(dialogue);
  return EVENT_WORDS.flatMap(([id, re]) => {
    const m = re.exec(text);
    if (!m || words("không|chẳng|đừng|chưa").test(text.slice(Math.max(0, m.index - 14), m.index))) return [];
    return [{ do: id, atSec: Math.max(0, timeAt(text, m.index, duration) - 0.15) }];
  }).sort((a, b) => a.atSec - b.atSec);
}

const PARKED = words("(?:đang |đã )?(?:đỗ|đậu)(?: xe| lại| bên| ở| trong| ngoài)|(?:xe|taxi|ô tô)[^.,!?]{0,14}(?:đỗ|đậu|dừng lại|đứng yên|nằm im)|bãi (?:đỗ|đậu|gửi) xe|hầm (?:xe|gửi xe)|trong gara");
const GHOSTLY = /^(ghost_|jiangshi|demon|creepy_child|skeletal)/;
const isLying = (pose: CharacterPoseId) => /lying|floating_corpse/.test(pose);

const stranger = (id: string, over: Partial<ActorConfig>): ActorConfig => ({ id, base: "male_adult", face: "face_glowing_hollow", costume: "outfit_modern_casual", pose: "pose_sitting", facing: "right", slot: "center", heldItem: "none", ...over } as ActorConfig);

/** Bóng người tự thêm, dáng theo chữ trong lời kể */
function phantomFrom(piece: string): ActorConfig {
  const has = (s: string) => words(s).test(piece);
  const pose = has("nằm|xác|thi thể") ? "pose_lying_ground" : "pose_sitting";
  if (has("cậu bé|đứa (?:bé|trẻ|nhỏ)|thằng bé|con bé|cô bé|trẻ con")) return stranger("car_shadow", { base: "creepy_child", face: "face_glowing_hollow", pose });
  if (has("bà (?:cụ|lão|già)|cụ già|ông (?:cụ|lão|già)")) return stranger("car_shadow", { base: "elder_hunched", pose, ...(has("bà") ? { costume: "outfit_faded_purple_ba_ba" } : {}) });
  if (has("cô|bà|chị|phụ nữ|đàn bà|thiếu nữ|tóc")) return stranger("car_shadow", { base: "female_adult", face: "face_hair_draped_faceless", pose });
  return stranger("car_shadow", { pose });
}

/** Trong xe không đi lại được: bỏ động tác bước đi, xoay người thì đổi thành ngoái đầu */
function strapIn(actor: ActorConfig, spot: CarSpot, lying: boolean): ActorConfig {
  if (spot === "road" || spot === "outside") return { ...actor, motion: undefined, pose: actor.pose.startsWith("pose_sitting") || actor.pose === "pose_driving_car" ? "pose_standing" : actor.pose };
  const pose: CharacterPoseId = lying ? actor.pose : spot === "driver" ? "pose_driving_car" : "pose_sitting";
  return {
    ...actor,
    pose, motion: undefined, view: undefined, facing: "left", offsetY: 0, carried_by: undefined,
    actions: actor.actions
      ?.filter((a) => !MOVES[a.do] && !["stand_up", "sit_down", "crouch", "kneel"].includes(a.do))
      .map((a) => ({ ...a, facing: undefined, ...(a.do === "turn" ? { do: "look_back" as const } : a.do === "fall" ? { do: "look_down" as const } : {}) })),
  };
}

const memo = new WeakMap<object, Car>();
/** Xếp người vào xe. Cùng một cảnh luôn ra cùng một kết quả */
export function seatCar(scene: CarScene): Car {
  const kept = memo.get(scene);
  if (kept) return kept;
  const car = compile(scene);
  memo.set(scene, car);
  return car;
}

function compile(scene: CarScene): Car {
  const cfg = scene.car ?? {};
  const duration = scene.duration_sec || 6;
  const text = lower(scene.dialogue);
  const about = `${lower(scene.title)} . ${text}`;
  const events = cfg.events ?? readCarEvents(scene.dialogue, duration);
  const kind = cfg.kind ?? (words("taxi|tắc xi|xe công nghệ").test(about) ? "taxi" : "private");
  const scenery: CarSceneryId = cfg.scenery ?? (words("đèo|núi|vực|khúc cua").test(about) ? "mountain" : words("rừng|cánh rừng|rừng thông").test(about) ? "forest" : words("thành phố|đường phố|phố|ngã tư|đại lộ|trung tâm").test(about) ? "city" : "country");
  const driverless = cfg.driverless ?? words("(?:không|chẳng)(?: hề| còn| thấy| có)* (?:ai|người|tài xế)(?: ngồi)?(?: ở| sau)?(?: lái| cầm lái| ghế lái| vô lăng)|ghế lái[^.,!?]{0,12}(?:trống|không có ai|không một ai)").test(text);
  const moving = cfg.moving ?? !(PARKED.test(text) && !events.some((e) => ["brake", "stall", "start"].includes(e.do)));

  const taken = new Map<CarSpot, ActorConfig>();
  const spotOf = new Map<ActorConfig, CarSpot>();
  const sit = (a: ActorConfig, wanted: CarSeatId): boolean => {
    const options: CarSpot[] = wanted === "back" ? (GHOSTLY.test(a.base) ? ["back_middle", "back_right", "back_left"] : ["back_right", "back_left", "back_middle"]) : [wanted];
    // Đứng ngoài xe thì mấy người cũng được
    const free = options.find((s) => s === "outside" || s === "road" || !taken.has(s));
    if (!free) return false;
    if (!taken.has(free)) taken.set(free, a);
    spotOf.set(a, free);
    return true;
  };
  const actors = scene.actors ?? [];
  // 1. JSON ghi rõ thì theo JSON. Hai người ghi chung một ghế thì người sau tự tìm chỗ khác
  for (const a of actors) if (a.car_seat) sit(a, a.car_seat);
  const left = () => actors.filter((a) => !spotOf.has(a));

  // 2. Lời kể nói ai ngồi sau, ai đứng ngoài
  const mentions = backSeatMentions(text);
  const named = (a: ActorConfig, piece: string) => {
    const call = lower(a.name).replace(/\(.*?\)/g, "").trim().split(/\s+/).pop() ?? "";
    return call.length >= 2 && words(call.replace(/[^\p{L}\p{N}]/gu, "") || "#").test(piece);
  };
  const narrator = actors.find((a) => a.id === scene.narrator_id);
  if (narrator && !spotOf.has(narrator) && words("(?:tôi|tớ|mình|em)(?: đang| vẫn| bèn| leo| lên| chui)* (?:ngồi|nằm|vào)[^.,!?]{0,14}(?:ghế sau|băng sau|hàng sau)").test(text)) sit(narrator, "back");
  if (narrator && !spotOf.has(narrator) && words("(?:tôi|tớ|mình)(?: đang| vẫn| một mình| tự)* (?:lái|cầm lái|cầm vô lăng|đánh lái|đạp phanh|nhấn ga)").test(text)) sit(narrator, "driver");
  for (const a of left()) {
    const own = text.split(/[.!?…;,]/u).filter((p) => named(a, p));
    if (own.some((p) => BACK.test(p))) sit(a, "back");
    else if (own.some((p) => words("ghế phụ|bên ghế phụ|cạnh (?:ghế lái|tài xế|người lái)").test(p))) sit(a, "front");
    else if (own.some((p) => words("lái xe|cầm lái|ghế lái|vô lăng").test(p))) sit(a, "driver");
  }
  const standing = (a: ActorConfig) => !a.pose.startsWith("pose_sitting") && !isLying(a.pose) && a.pose !== "pose_driving_car";
  for (const a of left()) {
    if (!standing(a) || a === narrator) continue;
    if (words("giữa đường|trước (?:đầu|mũi) xe|chặn (?:đường|đầu xe)|bên (?:vệ|lề) đường|ven đường").test(text)) sit(a, "road");
    else if (words("ngoài (?:cửa(?: kính| xe| sổ)?|xe|kính)|áp (?:mặt|tay) vào kính|gõ(?: vào)?(?: cửa)? kính").test(text)) sit(a, "outside");
  }

  // 3. Người lái: theo tên, theo dáng, rồi tới người sống đầu tiên. Taxi thì khách không tự lái
  const driver = left().find(isDriver);
  if (driver && !taken.has("driver")) sit(driver, "driver");
  const backOpen = () => ![...taken.keys()].some((s) => s.startsWith("back"));
  const said = mentions.length > 0;
  if (said && backOpen()) {
    const rest = left().filter((a) => a !== narrator);
    const guest = rest.find((a) => GHOSTLY.test(a.base)) ?? rest.find((a) => isLying(a.pose)) ?? (rest.length > 1 || (rest.length === 1 && (taken.has("driver") || narrator && !spotOf.has(narrator))) ? rest[rest.length - 1] : undefined);
    if (guest) sit(guest, "back");
  }
  if (!taken.has("driver") && !driverless && kind === "private") {
    const alive = left().filter((a) => !GHOSTLY.test(a.base) && !isLying(a.pose));
    const who = alive.find((a) => a === narrator) ?? alive[0];
    if (who) sit(who, "driver");
  }
  for (const a of left()) sit(a, kind === "taxi" || GHOSTLY.test(a.base) || isLying(a.pose) ? "back" : "front") || sit(a, "back") || sit(a, "front") || sit(a, "outside");

  const riders: CarRider[] = [...spotOf].map(([actor, spot]) => {
    const lying = spot.startsWith("back") && isLying(actor.pose);
    return { actor: strapIn(actor, spot, lying), spot, lying, extra: false, from: -1 };
  });
  // 4. Lời kể có nhắc mà JSON quên: vẫn phải thấy người đó trên hình
  if (said && backOpen()) {
    const actor = phantomFrom(mentions[0].piece);
    const lying = isLying(actor.pose);
    riders.push({ actor: strapIn(actor, "back_middle", lying), spot: "back_middle", lying, extra: true, from: Math.max(0, timeAt(text, mentions[0].index, duration) - 0.2) });
  }
  if (!taken.has("driver") && !driverless && moving) riders.push({ actor: strapIn(stranger("car_driver", { face: "face_calm", costume: "outfit_modern_casual" }), "driver", false), spot: "driver", lying: false, extra: true, from: -1 });

  const mirrorAt = [...text.matchAll(words("gương(?: chiếu hậu)?", "gu"))].filter((m) => !/^\s*mặt/.test(text.slice(m.index + m[0].length))).map((m) => timeAt(text, m.index, duration));
  return { view: cfg.view, kind, moving, scenery, driverless, events, riders, duration, mirrorAt };
}

export const riderOf = (car: Car, id: string | undefined) => (id ? car.riders.find((r) => r.actor.id === id) : undefined);
const inBack = (r: CarRider | undefined) => Boolean(r?.spot.startsWith("back"));

/** Một tình huống đang rõ tới đâu, 0 tới 1. Không ghi lastsSec thì giữ tới hết cảnh, trừ xe ngược chiều chỉ lướt qua */
export function carEventAt(car: Car, id: CarEventId, t: number): number {
  let k = 0;
  for (const e of car.events) {
    if (e.do !== id) continue;
    const u = t - e.atSec;
    const lasts = e.lastsSec ?? (id === "oncoming" ? 2.6 : Infinity);
    const rise = id === "fogged" ? 2.4 : id === "cabin_light" ? 0.12 : id === "handprints" ? 0.25 : 0.7;
    // Đặt ở giây 0 nghĩa là đã có sẵn khi mở cảnh
    const up = e.atSec <= 0.05 && id !== "oncoming" ? 1 : smoothstep(u / rise);
    k = Math.max(k, u < 0 ? 0 : up * (1 - smoothstep((u - lasts) / 0.6)));
  }
  return k;
}

const RIDE_STEP = 0.05;
const rides = new WeakMap<Car, number[]>();
const speedAt = (car: Car, t: number): number => {
  let v = car.moving ? 1 : 0;
  for (const e of [...car.events].sort((a, b) => a.atSec - b.atSec)) {
    const u = t - e.atSec;
    if (u <= 0) continue;
    if (e.do === "brake") {
      v *= 1 - smoothstep(u / 0.6);
      if (e.lastsSec !== undefined) v = Math.max(v, smoothstep((u - e.lastsSec) / 2.2));
    }
    if (e.do === "stall") v *= 1 - smoothstep(u / 2.8);
    if (e.do === "start") v = Math.max(v, smoothstep((u - 0.5) / 2.6));
  }
  return v;
};
export interface CarRide {
  /** 1 = tốc độ đi đường bình thường */
  speed: number;
  /** Số giây đã chạy ở tốc độ bình thường: mọi thứ ngoài đường trôi theo số này */
  distance: number;
  /** Người chúi tới trước (dương) hoặc ngả ra sau (âm) */
  jolt: number;
  /** Đèn trong xe, đèn pha: 1 sáng, 0 tắt */
  power: number;
}
export function rideAt(car: Car, t: number): CarRide {
  let sums = rides.get(car);
  if (!sums) {
    sums = [0];
    for (let i = 1; i <= Math.ceil((car.duration + 2) / RIDE_STEP); i++) sums.push(sums[i - 1] + speedAt(car, (i - 0.5) * RIDE_STEP) * RIDE_STEP);
    rides.set(car, sums);
  }
  const at = Math.max(0, Math.min(sums.length - 1, t / RIDE_STEP));
  const i = Math.floor(at);
  const distance = sums[i] + ((sums[i + 1] ?? sums[i]) - sums[i]) * (at - i);
  let jolt = 0;
  let power = 1;
  for (const e of [...car.events].sort((a, b) => a.atSec - b.atSec)) {
    const u = t - e.atSec;
    if (u < 0) continue;
    if (e.do === "brake") jolt += smoothstep(u / 0.16) * (1 - smoothstep((u - 0.55) / 0.35)) - 0.35 * Math.exp(-(((u - 1.05) / 0.2) ** 2));
    if (e.do === "start") { jolt -= 0.3 * smoothstep((u - 0.5) / 0.4) * (1 - smoothstep((u - 1.4) / 1)); power = u > 0.3 ? 1 : u > 0.12 ? 0.35 : power; }
    // Đèn hụt hai nhịp rồi mới tắt hẳn
    if (e.do === "stall") power = u < 0.18 ? 0.45 : u < 0.4 ? 0.9 : u < 0.62 ? 0.3 : u < 0.95 ? 0.7 : 0;
  }
  return { speed: speedAt(car, t), distance, jolt, power };
}

/** Chỗ vẽ mỗi người ở mỗi góc nhìn: chân cổ ở đâu, một đơn vị khung xương là mấy px */
export interface CarPlace { x: number; y: number; k: number }
export const CAR_PLACES: Record<CarViewId, Partial<Record<CarSpot, CarPlace>>> = {
  front: {
    driver: { x: 1270, y: 676, k: 1.72 }, front: { x: 650, y: 676, k: 1.72 },
    back_left: { x: 1100, y: 612, k: 1.12 }, back_middle: { x: 960, y: 602, k: 1.12 }, back_right: { x: 820, y: 612, k: 1.12 },
    outside: { x: 1806, y: 600, k: 1.55 },
  },
  road: {
    driver: { x: 500, y: 700, k: 2.05 }, front: { x: 1420, y: 700, k: 2.05 },
    back_left: { x: 880, y: 196, k: 0.62 }, back_middle: { x: 960, y: 192, k: 0.62 }, back_right: { x: 1040, y: 196, k: 0.62 },
    road: { x: 1046, y: 420, k: 0.62 }, outside: { x: 60, y: 560, k: 1.5 },
  },
  mirror: {
    back_left: { x: 560, y: 640, k: 2.1 }, back_middle: { x: 960, y: 625, k: 2.1 }, back_right: { x: 1360, y: 640, k: 2.1 },
  },
  side: {
    driver: { x: 700, y: 545, k: 1.5 }, front: { x: 872, y: 540, k: 1.42 },
    back_left: { x: 1440, y: 545, k: 1.5 }, back_middle: { x: 1370, y: 541, k: 1.44 }, back_right: { x: 1300, y: 537, k: 1.38 },
    outside: { x: 1010, y: 520, k: 1.5 }, road: { x: 90, y: 500, k: 0.9 },
  },
};
/** Vành vô lăng nhìn từ đầu xe */
export const FRONT_WHEEL = { x: 1270, y: 862, rx: 165, ry: 150 };

const VIEW_ZOOM: Record<CameraShotType, number> = {
  extreme_wide: 1, wide: 1, medium_wide: 1.12, medium: 1.36, close_up: 1.8, extreme_close_up: 2.7, dutch_tilt: 1.24,
  bust: 1.75, face: 2.5, eyes: 4.4, hands: 2.1, feet: 2,
};
const OVERSCAN = 170;

/** Cú máy không ghi "car_view": xen kẽ các góc để cảnh dài không đứng mãi một chỗ */
function pickView(car: Car, shot: CameraShotType, target: CarRider | undefined, n: number, from: number, to: number): CarViewId {
  if (car.mirrorAt.some((t) => t >= from - 0.3 && t < to - 0.3)) return "mirror";
  if (shot === "hands" || shot === "feet") return "side";
  if (target?.spot === "road") return "road";
  if (car.view) return car.view;
  const close = ["close_up", "extreme_close_up", "bust", "face", "eyes"].includes(shot);
  const back = car.riders.some(inBack);
  if (target?.lying) return n % 3 === 2 ? "side" : "front";
  const cycle: CarViewId[] = inBack(target) ? ["front", "mirror", "front", "side"] : close ? ["front", "side"] : back ? ["front", "road", "side", "mirror"] : ["front", "road", "side"];
  return cycle[n % cycle.length];
}

export interface CarShot { from: number; view: CarViewId }
const plans = new WeakMap<Car, Map<unknown, { camera: DirectorCameraConfig; shots: CarShot[] }>>();

/** Góc nhìn của từng cú máy, và máy quay đã đổi sang toạ độ trong xe */
export function carCamera(car: Car, camera: DirectorCameraConfig | undefined): { camera: DirectorCameraConfig; shots: CarShot[] } {
  let kept = plans.get(car);
  if (!kept) plans.set(car, (kept = new Map()));
  const hit = kept.get(camera);
  if (hit) return hit;
  const base = camera ?? {};
  const list: (CameraKeyframe | DirectorCameraConfig)[] = base.keyframes?.length ? [...base.keyframes].sort((a, b) => a.startTimeSec - b.startTimeSec) : [base];
  const shots: CarShot[] = [];
  const frames = list.map((kf, i): CameraKeyframe => {
    const from = "startTimeSec" in kf ? kf.startTimeSec : 0;
    const next = list[i + 1];
    const to = next && "startTimeSec" in next ? next.startTimeSec : car.duration;
    const shot = kf.shot ?? base.shot ?? "wide";
    const own = "car_view" in kf ? kf.car_view : undefined;
    const gliding = "transition" in kf && (kf.transition === "smooth" || kf.transition === "whip");
    const target = riderOf(car, kf.target_actor_id ?? base.target_actor_id);
    const view = own ?? (gliding && shots.length ? shots[shots.length - 1].view : pickView(car, shot, target, i, from, to));
    const jump = i > 0 && shots[i - 1].view !== view;
    shots.push({ from, view });
    const out = aim(kf, base, shot, view, target);
    // Đổi sang góc nhìn khác thì không lướt được, phải cắt
    return { ...out, startTimeSec: from, transition: jump && gliding ? "cut" : "transition" in kf ? kf.transition : undefined };
  });
  const plan = {
    shots,
    camera: base.keyframes?.length ? { shake: base.shake, shakeAtSec: base.shakeAtSec, shakeDurationSec: base.shakeDurationSec, keyframes: frames } : frames[0],
  };
  kept.set(camera, plan);
  return plan;
}

export const carViewAt = (shots: CarShot[], t: number): CarViewId => [...shots].reverse().find((s) => s.from <= t + 1e-6)?.view ?? shots[0]?.view ?? "front";

function aim(kf: CameraKeyframe | DirectorCameraConfig, base: DirectorCameraConfig, shot: CameraShotType, view: CarViewId, target: CarRider | undefined): CameraKeyframe {
  const spot = target && CAR_PLACES[view][target.spot];
  const preset = CAMERA_SHOT_PRESETS[shot] ?? CAMERA_SHOT_PRESETS.wide;
  const asked = kf.zoom ?? base.zoom;
  let zoom = VIEW_ZOOM[shot] ?? 1;
  // Người ở xa hoặc nhỏ trong khung thì máy phải vào gần hơn mới ra cùng một cỡ cảnh
  const tight = Math.max(0, Math.min(1, (zoom - 1) / 0.8));
  if (spot && !(view === "road" && inBack(target))) zoom *= 1 + (Math.max(0.8, Math.min(1.5, 1.72 / spot.k)) - 1) * tight;
  if (asked !== undefined) zoom *= Math.max(0.7, Math.min(1.6, asked / preset.defaultZoom));
  if (view === "mirror") zoom = 1 + (zoom - 1) * 0.55;
  // Khoang xe nhìn ngang dài và thấp, để cỡ 1 thì trống nhiều ở trên
  if (view === "side") zoom *= 1.17;
  if (view === "front" && shot !== "extreme_wide") zoom *= 1.05;
  zoom = Math.max(1, Math.min(5, zoom));

  let point = { x: 960, y: 540 };
  if (view === "road" && inBack(target)) point = { x: 960, y: 210 };
  else if (shot === "hands" || shot === "feet") point = view === "side" ? { x: (spot?.x ?? 700) - (target?.spot === "driver" || !target ? 175 : 120), y: shot === "feet" ? 960 : 740 } : { x: spot?.x ?? FRONT_WHEEL.x, y: 830 };
  else if (spot) {
    const head = 62 * spot.k;
    point = { x: spot.x, y: spot.y - head * (0.2 + 0.7 * tight) };
    if (target!.lying) point.y = spot.y + 10;
    if (target!.spot === "road") point = { x: spot.x, y: 450 };
  } else if (tight > 0.2) point = { x: 960, y: view === "road" ? 430 : 560 };
  // Cỡ rộng thì vẫn nhìn cả xe, chỉ nhích nhẹ về phía người đang được quay
  const pull = Math.max(0.15, tight);
  const wide = { x: view === "side" ? 930 : 960, y: view === "side" ? 610 : view === "front" ? 515 : 540 };
  const at = { x: wide.x + (point.x - wide.x) * pull, y: wide.y + (point.y - wide.y) * pull };
  const half = { x: 960 / zoom, y: 540 / zoom };
  const hold = (v: number, h: number, size: number) => Math.max(Math.min(h - OVERSCAN * 0.3, size / 2), Math.min(Math.max(size - h + OVERSCAN * 0.3, size / 2), v));
  const target_point = { x: hold(at.x, half.x, 1920), y: hold(at.y, half.y, 1080) };

  const ratio = zoom / (asked ?? preset.defaultZoom);
  const m = kf.motion;
  const small = (v: number | undefined, fallback: number, max: number) => Math.max(-max, Math.min(max, v ?? fallback));
  const pan = m?.type === "pan_left" ? -1 : 1;
  const motion = m && {
    ...m,
    endShot: undefined,
    endZoom: m.type === "pull_out" || m.type === "push_in" || m.type === "crash_zoom" || m.endZoom !== undefined || m.endShot
      ? m.type === "pull_out" ? Math.max(1, zoom * 0.74) : Math.max(1, Math.min(5.5, Math.min(zoom * (m.type === "crash_zoom" ? 1.7 : 1.35), (m.endZoom ?? (m.endShot ? CAMERA_SHOT_PRESETS[m.endShot].defaultZoom : Infinity)) * ratio)))
      : undefined,
    endPanX: small(m.endPanX, 90 * pan, 110) / Math.max(1, zoom * 0.7),
    endPanY: small(m.endPanY, m.type === "tilt_up" ? -50 : 50, 60) / Math.max(1, zoom * 0.7),
  };
  return {
    startTimeSec: 0,
    shot: "medium",
    zoom,
    target_point,
    dutch_angle: kf.dutch_angle ?? base.dutch_angle ?? (shot === "dutch_tilt" ? -5 : 0),
    shake: kf.shake,
    shakeAtSec: kf.shakeAtSec,
    shakeDurationSec: kf.shakeDurationSec,
    follow: "locked",
    ...("transitionDurationSec" in kf ? { transitionDurationSec: kf.transitionDurationSec, easing: kf.easing } : {}),
    ...(motion ? { motion } : {}),
  } as CameraKeyframe;
}

/** Những điều nên báo cho người dùng khi nạp JSON */
export function carNotes(scene: CarScene): string[] {
  const car = seatCar(scene);
  const notes: string[] = [];
  const shadow = car.riders.find((r) => r.actor.id === "car_shadow");
  if (shadow) notes.push(`Lời kể nhắc có người ở ghế sau nhưng JSON không có nhân vật nào ngồi đó, công cụ đã tự vẽ một bóng người từ giây ${shadow.from.toFixed(1)}`);
  for (const a of scene.actors) if (a.car_seat && a.car_seat !== "back" && riderOf(car, a.id)?.spot !== a.car_seat) notes.push(`"${a.name ?? a.id}" ghi ngồi ${CAR_SEATS[a.car_seat].toLowerCase()} nhưng ghế đó đã có người, đã xếp sang chỗ khác`);
  return notes;
}
