import { linkHolds } from "./holdPeople";
import { getSlotCoordinates } from "./layoutRouter";
import { hangScene } from "./hangings";
import { evaluateActorAtTime } from "./motionUtils";
import { actionName, GESTURES, improvise, MOVES } from "./acting";
import { BODY_PROFILES } from "./silhouette/skeleton";
import { STRUCTURE_RULES, DETAIL_RULES } from "./placementRules";
import { carryOf, isItem, restBox, sameThing } from "./itemRest";
import { detailsAt, gripHeight, gripTime, stepAt, trackProps, type PropTrack } from "./carry";
import type { ActorAction, ActorActionId, ActorConfig, DetailId, DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig, FacingDirection, HandState, SceneEvent, StructureId } from "./types";

/**
 * TAY CHẠM ĐÚNG VẬT
 * JSON chỉ nói "đập bàn". File này lo phần còn lại, để không phụ thuộc vào con số trong JSON:
 *  1. tìm món cần chạm (theo `on`, hoặc món gần nhất hợp với động tác),
 *  2. dời chỗ đứng, chỗ dừng chân hoặc quay người, cho món đó nằm trong tầm tay,
 *  3. ghi mặt chạm (cao bao nhiêu, từ đâu tới đâu) để actorPose.ts đặt bàn tay lên đúng đó,
 *  4. cho món đồ phản ứng: cửa mở, bàn rung, món được cầm lên thì biến khỏi bàn.
 * Kết quả chỉ dùng lúc vẽ, không ghi đè JSON. `on: "none"` là tắt cho một động tác.
 */

/** Khung bao của từng món ở scale 1, gốc ở chân món: [trái, trên, phải, dưới]. Đo từ hình vẽ thật */
type Box = [number, number, number, number];
const STRUCTURE_BOX: Partial<Record<StructureId, Box>> = {
  creepy_elevator_doors: [-132, -352, 132, 0], creepy_banyan_tree: [-34, -330, 34, 0], haunted_gallows_tree: [-14, -300, 12, 0],
  structure_frosted_glass_door: [-95, -310, 95, 0], structure_wooden_latch_door: [-112, -340, 112, 0], structure_metal_filing_cabinet: [-57, -197, 57, 0],
  structure_locked_storage_locker: [-74, -211, 74, 0], structure_wooden_wardrobe: [-83, -220, 83, 0], structure_rolling_shutter_door: [-123, -249, 123, 0],
  structure_rusted_iron_gate: [-142, -262, 142, 0], structure_old_apartment_gate: [-100, -260, 100, 0], structure_shipping_container: [-224, -214, 224, 0],
  structure_thatched_tile_house: [-180, -130, 180, 0], dilapidated_hut: [-168, -150, 172, 0], structure_alley_shophouse_facade: [-150, -318, 146, 0],
  structure_two_story_abandoned_alley_house: [-156, -330, 155, 0], abandoned_shrine: [-124, -176, 124, 0], structure_hill_villa: [-440, -452, 420, 0], structure_villa: [-168, -302, 202, 0], structure_big_block: [-244, -404, 244, 0], structure_pagoda: [-216, -346, 216, 0], structure_border_station: [-292, -478, 374, 0], structure_border_line: [-34, -90, 34, 0], structure_open_window: [-76, -268, 76, -100], ancient_tomb: [-62, -268, 62, 0],
  structure_columbarium_wall: [-147, -252, 147, 0], structure_clean_columbarium_wall: [-161, -323, 161, 0], structure_grocery_shelves: [-121, -224, 121, 0],
  supermarket_shelf_aisle: [-136, -411, 136, 0], structure_wall_electric_meter: [-54, -280, 54, 0], structure_wooden_window: [-76, -268, 76, -100],
  structure_utility_pole_transformer: [-9, -438, 9, 0], structure_car_exterior: [-184, -125, 184, 0], structure_rural_passenger_bus: [-264, -260, 264, 0],
  scarecrow_of_the_damned: [-60, -250, 60, 0], bus_interior: [-150, -230, 165, 0], structure_motorbike: [-66, -120, 160, 0], structure_wooden_chair: [-42, -150, 36, 0],
};
const DETAIL_BOX: Partial<Record<DetailId, Box>> = {
  detail_steaming_teacup_tray: [-52, -34, 52, 0], detail_sleeping_pill_bottle: [-37, -20, 38, 0], detail_ceramic_tea_warmer: [-30, -24, 30, 0], detail_biscuit_tray: [-62, -40, 82, 0], detail_tape_recorder: [-54, -70, 54, 0],
  detail_cctv_monitor: [-38, -58, 38, 0], detail_vintage_radio: [-43, -66, 43, 0], detail_oil_lamp: [-15, -58, 15, 0], detail_landline_phone_base: [-26, -28, 26, 0],
  detail_beer_table_glasses: [-40, -68, 40, 0], detail_broken_mirror: [-43, -131, 43, 0], detail_ceramic_ash_urn: [-23, -62, 23, 0], detail_cookie_tin_box: [-33, -45, 33, 4],
  detail_coal_stove_alley: [-25, -41, 25, 0], detail_incense_bowl: [-28, -38, 28, 0], detail_iv_drip_stand: [-12, -170, 12, 0], detail_krama_bundle_altar: [-23, -38, 23, 0],
  detail_matchbox: [-16, -9, 21, 0], detail_motorbike_parked: [-87, -100, 87, 0], detail_offering_tray_toys: [-57, -30, 57, 4], detail_porridge_bowl: [-26, -30, 26, 0],
  detail_shopping_cart: [-43, -85, 36, 0], detail_small_stone_plaque: [-33, -54, 33, 0], detail_sweet_soup_pot: [-51, -69, 56, 0], detail_two_bw_altar_photos: [-52, -60, 52, 0],
  detail_vegetable_basket: [-28, -31, 33, 0], detail_vintage_framed_photo: [-21, -51, 22, 0], detail_wall_calendar_2017: [-23, -57, 23, 0], detail_wooden_abacus: [-35, -45, 35, 0],
  detail_warm_lit_frosted_window: [-48, -106, 48, -3], detail_curtain_silhouette: [-48, -106, 48, -3], detail_open_krama_cloth: [-50, -14, 50, 10], detail_child_sandals: [-45, -14, 45, 5],
  detail_neu_pole: [-16, -470, 16, 0], detail_neu_pole_down: [-220, -26, 220, 0], detail_bare_footprints: [-150, -4, 160, 34], detail_lime_arrow: [-150, -10, 150, 12], detail_straw_sandals: [-38, -23, 38, 14],
  detail_meal_tray: [-66, -36, 66, 0], detail_rice_jar: [-46, -96, 46, 0], detail_low_chair: [-27, -84, 25, 0], detail_bamboo_fence: [-160, -92, 160, 0], detail_door_steps: [-175, 0, 175, 72],
  detail_npc_silhouette_standing: [-28, -262, 28, 0], detail_npc_silhouette_walking: [-40, -262, 40, 0], detail_pendulum_clock: [-36, -236, 36, 0], detail_blood_lantern: [-20, -100, 18, 0],
};
/** Mặt phẳng đặt tay được: [trái, phải, cao] */
const TOPS: Partial<Record<StructureId | DetailId, [number, number, number]>> = {
  structure_office_desk_files: [-104, 104, 82], structure_small_wooden_table: [-72, 72, 75], structure_grocery_counter: [-132, 132, 75], dining_table_chairs: [-63, 63, 87],
  hotel_reception_desk: [-150, 150, 104], market_stall_tent: [-112, 112, 92], structure_ancestor_altar: [-120, 120, 108], structure_wooden_altar: [-75, 75, 98],
  hospital_operating_bed: [-100, 100, 68], structure_wooden_coffin: [-150, 150, 158], structure_wooden_bed: [-110, 110, 84], structure_hospital_ward_bed: [-100, 100, 64],
  creepy_well: [-104, 104, 96], creepy_bathtub: [-130, 130, 135], structure_white_sheet_furniture: [-58, 58, 74], structure_wooden_stool_hanging_bulb: [-30, 30, 66],
  detail_beer_table_glasses: [-32, 32, 42],
};
/** Bàn để làm việc: chỉ những món này mới được tự chọn khi JSON không ghi `on` */
const WORKTOPS: string[] = ["structure_office_desk_files", "structure_small_wooden_table", "structure_grocery_counter", "dining_table_chairs", "hotel_reception_desk", "market_stall_tent", "detail_beer_table_glasses"];
const DOORS: string[] = [
  "structure_frosted_glass_door", "structure_wooden_latch_door", "creepy_elevator_doors", "structure_rolling_shutter_door", "structure_rusted_iron_gate", "structure_old_apartment_gate",
  "structure_thatched_tile_house", "dilapidated_hut", "structure_two_story_abandoned_alley_house", "structure_alley_shophouse_facade",
  "structure_villa", "structure_big_block", "structure_pagoda", "structure_border_station",
];
const CABINETS: string[] = ["structure_wooden_wardrobe", "structure_metal_filing_cabinet", "structure_locked_storage_locker", "structure_shipping_container"];
/** Cửa vẽ được cảnh mở ra */
const OPENABLE = ["structure_frosted_glass_door", "structure_wooden_latch_door"];

const ON_TABLE: ActorActionId[] = ["type", "write", "drag", "search", "slam", "pour", "eat"];
const AT_DOOR: ActorActionId[] = ["knock", "open_door", "unlock"];
const WITH_PERSON: ActorActionId[] = ["comfort", "give", "lift_person"];
/** Chỉ nhìn hoặc hướng về phía đó, không phải chạm */
const FAR: ActorActionId[] = ["look_at", "point", "listen", "wave", "beckon", "halt", "talk", "talk_low", "throw", "feel", "freeze", "startle", "recoil", "take_photo", "raise", "nod", "shake_head", "peek", "look_up", "look_down", "look_back", "bow", "laugh"];

interface Target {
  id: string;
  name: string;
  /** Mặt trước để chạm vào */
  box: { x0: number; x1: number; y0: number; y1: number };
  top?: { x0: number; x1: number; y: number };
  actor?: ActorConfig;
  /** Là đạo cụ của cảnh, đáy đang ở (x, y) */
  detail?: DetailItemConfig & { x: number; y: number };
}

export interface ContactNote {
  actorId: string;
  atSec: number;
  text: string;
  /** Phải dời bao nhiêu px: càng lớn thì JSON đặt càng sai */
  moved: number;
  /** Không có món nào để chạm: tay sẽ diễn trong không khí */
  miss?: boolean;
}

export interface SettledScene {
  actors: ActorConfig[];
  events: SceneEvent[] | undefined;
  notes: ContactNote[];
  /** Hành trình của những món được nhấc lên, đặt xuống, trao tay */
  tracks: PropTrack[];
}

const boxOf = (id: DetailId): Box => (isItem(id) ? restBox(id) : DETAIL_BOX[id] ?? [-24, -44, 24, 0]);
const heightOf = (id: DetailId, scale: number) => -boxOf(id)[1] * scale;
/** Mặt sàn, để `put_down` có `"on": "ground"` */
const FLOOR = 800;

/** Đạo cụ của cảnh lúc `t`, kể cả món đang trên tay hoặc vừa được đặt sang chỗ khác */
export const propsNow = (scene: SettledScene, details: DetailItemConfig[], t: number, duration: number) => detailsAt(details, scene.tracks, scene.actors, t, duration, heightOf);

/** Động tác này nhấc món gì, hoặc đặt món đang cầm xuống đâu */
function planHands(a: ActorAction, x: number, dir: number, reach: number, inHand: DetailId | undefined, all: Target[], tracks: PropTrack[], key: string, taken: Set<string>): "lift" | "place" | undefined {
  const t = gripTime(a);
  const props = all.filter((o) => o.detail && carryOf(o.detail.asset_id));
  const resting = props.filter((o) => { const k = tracks.find((q) => q.id === o.id); return !k || stepAt(k, t).where === "rest"; });
  const free = (spot: number, half: number, y: number) => !all.some((o) => o.detail && !taken.has(o.id) && Math.abs(o.box.y1 - y) < 26 && o.box.x0 < spot + half && o.box.x1 > spot - half);
  /** Chỗ trống gần tay nhất trên mặt bàn, hoặc trên sàn trước mặt */
  const spotOn = (table: Target | undefined, asset: DetailId) => {
    const half = Math.max(8, (boxOf(asset)[2] - boxOf(asset)[0]) / 2);
    const y = table?.top ? table.top.y : FLOOR;
    const lo = table?.top ? Math.min(table.top.x0 + half + 4, (table.top.x0 + table.top.x1) / 2) : 60;
    const hi = table?.top ? Math.max(table.top.x1 - half - 4, (table.top.x0 + table.top.x1) / 2) : 1860;
    const wish = Math.max(lo, Math.min(hi, x + dir * reach));
    const tries = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map((n) => wish + n * 14 * dir).filter((s) => s >= lo && s <= hi);
    // Ưu tiên chỗ với tới ngay, khỏi phải lùi lại
    const handy = tries.filter((s) => (s - x) * dir >= reach * 0.5);
    return { x: [...handy, ...tries].find((s) => free(s, half, y)) ?? wish, y };
  };
  const nearestTable = (far: number) => all.filter((o) => WORKTOPS.includes(o.id.replace(/#.*/, "")) && o.top).map((o) => ({ o, d: gapTo(x, o.top!) })).filter((o) => o.d < far).sort((p, q) => p.d - q.d)[0]?.o;
  const near = (list: Target[], far: number) => list.map((o) => ({ o, d: gapTo(x, o.box) })).filter((o) => o.d < far).sort((p, q) => p.d - q.d)[0]?.o;
  const on = a.on === "ground" ? undefined : all.find((o) => o.id === a.on);

  if (a.do === "put_down") {
    if (!inHand) return undefined;
    const table = a.on === "ground" ? undefined : on ? (on.top ? on : tableUnder(on, all)) : nearestTable(300);
    a.place = spotOn(table, inHand);
    return "place";
  }
  if (a.do !== "pick_up" && !(a.do === "grab" && (a.hold || on?.detail)) && !(a.do === "reach" && a.hold && a.hold !== "none")) return undefined;
  const wants = a.hold && a.hold !== "none" ? a.hold : undefined;
  let prop = on?.detail && carryOf(on.detail.asset_id) && (!wants || sameThing(on.detail.asset_id, wants)) ? on : undefined;
  if (!prop && wants && (!on || on.top)) prop = near(resting.filter((o) => sameThing(o.detail!.asset_id, wants)), 700);
  if (!prop && !wants && !on && a.do === "pick_up") prop = near(resting, 420);
  if (prop) {
    a.lift = { id: prop.id, asset: prop.detail!.asset_id, scale: prop.detail!.scale ?? 1, x: (prop.detail!.x), y: prop.detail!.y };
    return "lift";
  }
  // Lấy món nhỏ từ trong hộp, trong tủ, từ tay người khác: món lớn đứng yên, món nhỏ hiện trên tay
  if (!wants || (on && !on.top) || (a.on && a.on !== "ground" && !on)) return undefined;
  // JSON chỉ ghi món cầm lên mà không bày sẵn: bày sẵn giúp, để nó nằm đó cho tới lúc được nhấc
  const table = a.on === "ground" ? undefined : on ?? nearestTable(a.do === "pick_up" ? 300 : 460);
  if (!table && a.do !== "pick_up") return undefined;
  const spot = spotOn(table, wants as DetailId);
  a.lift = { id: `~${key}~${wants}`, asset: wants as DetailId, scale: 1, ...spot };
  return "lift";
}

const flipX = (b: [number, number], flipped: boolean): [number, number] => (flipped ? [-b[1], -b[0]] : b);

export function targetsOf(details: DetailItemConfig[], structures: EnvironmentItemConfig[]): Target[] {
  const tables = structures.map((s): Target => {
    const c = getSlotCoordinates(s.slot, s.offsetX, s.offsetY);
    const k = s.scale ?? 1;
    const top = TOPS[s.asset_id];
    const b = STRUCTURE_BOX[s.asset_id] ?? (top ? ([top[0], -top[2], top[1], 0] as Box) : ([-90, -220, 90, 0] as Box));
    const [bx0, bx1] = flipX([b[0], b[2]], s.facing === "left");
    const [tx0, tx1] = top ? flipX([top[0], top[1]], s.facing === "left") : [0, 0];
    return {
      id: s.asset_id, name: STRUCTURE_RULES[s.asset_id]?.name ?? s.asset_id,
      box: { x0: c.x + bx0 * k, x1: c.x + bx1 * k, y0: c.y + b[1] * k, y1: c.y + b[3] * k },
      ...(top ? { top: { x0: c.x + tx0 * k, x1: c.x + tx1 * k, y: c.y - top[2] * k } } : {}),
    };
  });
  const props = details.map((d): Target => {
    const c = getSlotCoordinates(d.slot, d.offsetX, d.offsetY);
    const k = d.scale ?? 1;
    const b = boxOf(d.asset_id);
    const top = TOPS[d.asset_id];
    return {
      id: d.id, name: DETAIL_RULES[d.asset_id]?.name ?? d.id, detail: { ...d, ...c },
      box: { x0: c.x + b[0] * k, x1: c.x + b[2] * k, y0: c.y + b[1] * k, y1: c.y + b[3] * k },
      ...(top ? { top: { x0: c.x + top[0] * k, x1: c.x + top[1] * k, y: c.y - top[2] * k } } : {}),
    };
  });
  return [...tables, ...props];
}

/** Mặt bàn ngay dưới một món đồ đặt trên bàn */
const tableUnder = (t: Target, all: Target[]) => {
  const mid = (t.box.x0 + t.box.x1) / 2;
  return all.find((s) => s !== t && s.top && mid > s.top.x0 - 10 && mid < s.top.x1 + 10 && Math.abs(s.top.y - t.box.y1) < 26);
};
const gapTo = (x: number, a: { x0: number; x1: number }) => (x < a.x0 ? a.x0 - x : x > a.x1 ? x - a.x1 : 0);

const sizeOf = (a: ActorConfig) => (BODY_PROFILES[a.base] ?? BODY_PROFILES.male_adult).stature * (a.scale ?? 1);
const SEATED = ["pose_sitting", "pose_sitting_bed", "pose_kneeling", "pose_squatting"];
const HANDS_BUSY = /piggyback|lying|slumped|hanging|floating|swim|climb|driving|riding|crawl|hugging/;

/** Từ chân tới chỗ chạm nên cách bao nhiêu px: [gần nhất, vừa đẹp, xa nhất] */
function comfort(kind: "surface" | "point" | "person", seated: boolean, k: number): [number, number, number] {
  const [a, b, c] = kind === "person" ? [74, 92, 106] : seated ? [34, 62, 96] : kind === "surface" ? [48, 78, 104] : [48, 74, 98];
  return [a * k, b * k, c * k];
}

function settleActor(actor: ActorConfig, duration: number, targetsAt: (t: number) => Target[], before: { tracks: PropTrack[]; hands: Map<string, HandState[]> }, people: () => ActorConfig[], notes: ContactNote[]): ActorConfig {
  const soft = !actor.actions;
  const list = actor.actions ?? improvise(actor, duration);
  if (!list.length || actor.carried_by || HANDS_BUSY.test(actor.pose) || actor.slot.startsWith("air")) return actor;
  const k = sizeOf(actor);
  let me: ActorConfig = { ...actor, actions: list.map((a) => ({ ...a, ...(soft ? { auto: true } : {}) })) };
  const done: ActorAction[] = [];
  const taken = new Set<string>();
  let inHand: DetailId | undefined = actor.heldItem && actor.heldItem !== "none" ? actor.heldItem : undefined;

  for (const a of [...me.actions!].sort((p, q) => p.atSec - q.atSec)) {
    const wants = a.on === "none" || a.on === "ground" ? undefined : a.on;
    // "Nhấc lên", "đặt xuống" mà chỉ vào một người thì là nhấc người
    if ((a.do === "pick_up" || a.do === "put_down") && people().some((p) => p.id === wants && p.id !== actor.id)) a.do = a.do === "pick_up" ? "lift_person" : "put_person";
    if (a.do === "shake_person" || a.do === "put_person") {
      if (!done.some((d) => d.do === "lift_person" && d.onActor)) notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, miss: true, text: `${actionName(a.do)}: trước đó chưa nhấc ai lên` });
      done.push(a);
      continue;
    }
    // Nhấc người từ giây 0 nghĩa là mở cảnh đã đang cầm trên tay
    if (a.do === "lift_person" && a.atSec <= 0.05) {
      const held = people().find((p) => p.id === wants && p.id !== actor.id);
      if (held) { a.onActor = held; done.push(a); continue; }
    }
    const all = targetsAt(a.atSec);
    if (a.on === "none" || !GESTURES[a.do]) { done.push(a); continue; }
    const state = evaluateActorAtTime(me, a.atSec + 0.3, duration);
    const x = state.groundCoords.x;
    const dir = state.facing === "left" ? -1 : 1;
    const seated = SEATED.includes(state.pose);
    // Đang ngồi ghế xe: với được thì với, không trượt người ra khỏi ghế
    const fixed = Boolean(me.seat) && seated;

    // 0. Nhấc lên, đặt xuống: món đồ thật rời khỏi bàn hoặc nằm lại trên bàn
    const known = before.hands.get(actor.id)?.reduce<HandState | undefined>((last, h) => (h.at < gripTime(a) - 0.05 ? h : last), undefined);
    const has: DetailId | undefined = known ? (known.carry ? before.tracks.find((q) => q.id === known.carry!.id)?.asset : known.item === "none" ? undefined : known.item) : inHand;
    const plan = planHands(a, x, dir, (seated ? 60 : 78) * k, has, all, before.tracks, `${actor.id}~${a.atSec.toFixed(2)}`, taken);
    if (plan) {
      const asset: DetailId = a.lift?.asset ?? has!;
      const scale = a.lift?.scale ?? 1;
      const at = a.lift ?? a.place!;
      const grip = carryOf(asset) ?? "one";
      const y = at.y - gripHeight(heightOf(asset, scale), grip);
      if (a.lift) taken.add(a.lift.id);
      inHand = a.lift ? asset : undefined;
      a.onPoint = { x: at.x, y };
      a.touch = { kind: "point", x0: at.x - 3, x1: at.x + 3, y: 0, y0: y, y1: y, grip, ...(y > FLOOR - 42 * k ? { low: true } : {}) };
      const onTable = at.y < FLOOR - 30 ? all.find((o) => o.top && Math.abs(o.top.y - at.y) < 26 && at.x > o.top.x0 - 10 && at.x < o.top.x1 + 10) : undefined;
      const [near, ideal, far] = [38 * k, 72 * k, (seated ? 104 : 118) * k];
      const ahead = (at.x - x) * dir;
      if (fixed) {
        if (ahead < near || ahead > far) delete a.touch;
      } else if (ahead < near || ahead > far) {
        const side = Math.abs(x - at.x) < 6 ? -dir : x > at.x ? 1 : -1;
        const turned = (at.x - x) * -side;
        let goal = turned >= near && turned <= far ? x : at.x + side * ideal;
        // Còn với tới được thì đứng ngoài mép bàn, không đứng lấn vào bàn
        if (goal !== x && onTable && !seated) {
          const out = side > 0 ? onTable.top!.x1 + 26 * k : onTable.top!.x0 - 26 * k;
          if (Math.abs(out - at.x) <= far && Math.abs(out - at.x) >= near) goal = out;
        }
        const shift = Math.round(goal - x);
        const what = DETAIL_RULES[asset]?.name ?? asset;
        if (Math.abs(shift) >= 3) {
          me = bring(me, done, a, shift, duration, seated);
          notes.push({ actorId: actor.id, atSec: a.atSec, moved: Math.abs(shift), text: `${actionName(a.do)}: đưa nhân vật lại gần ${what} ${Math.abs(shift)}px cho tay chạm tới` });
        }
        const now = evaluateActorAtTime({ ...me, actions: merge(done, me.actions!, a) }, a.atSec + 0.3, duration);
        if ((now.facing === "left" ? 1 : -1) !== side) me = face(me, done, a, side > 0 ? "left" : "right");
      }
      done.push(a);
      me = { ...me, actions: merge(done, me.actions!, a) };
      continue;
    }
    if (a.hold) inHand = a.hold === "none" ? undefined : a.hold;
    if (a.do === "pick_up" && !a.hold && !a.auto) notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, miss: true, text: `${actionName(a.do)}: tay chưa nhấc được gì, cảnh không có món nào ở gần. Ghi "on" là id món đồ, hoặc "hold" là món cầm lên` });
    if (a.do === "put_down" && !has && !a.auto) notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, miss: true, text: `${actionName(a.do)}: tay đang không cầm gì để đặt xuống` });

    // 1. Chạm vào món nào
    let target = wants ? all.find((t) => t.id === wants) : undefined;
    const person = wants ? people().find((p) => p.id === wants && p.id !== actor.id) : undefined;
    const nearest = (ids: string[], reach: number) =>
      all.filter((t) => ids.includes(t.id) || ids.includes(t.id.replace(/#.*/, ""))).map((t) => ({ t, d: gapTo(x, t.top ?? t.box) })).filter((o) => o.d < reach).sort((p, q) => p.d - q.d)[0]?.t;
    if (person) {
      a.onActor = person;
    } else if (ON_TABLE.includes(a.do) || (a.do === "lean_in" && seated)) {
      if (target && !target.top) target = tableUnder(target, all) ?? (a.do === "slam" || a.do === "search" ? target : nearest(WORKTOPS, 420));
      target ??= nearest(WORKTOPS, soft ? 110 : a.do === "eat" || a.do === "pour" ? 160 : 460);
    } else if (AT_DOOR.includes(a.do)) {
      target ??= nearest(DOORS, 800) ?? nearest(CABINETS, 420);
    } else if (WITH_PERSON.includes(a.do) && !target) {
      const near = people().filter((p) => p.id !== actor.id && !p.carried_by).map((p) => ({ p, d: Math.abs(evaluateActorAtTime(p, a.atSec + 0.3, duration).groundCoords.x - x) })).filter((o) => o.d < 420).sort((p, q) => p.d - q.d)[0];
      if (near) a.onActor = near.p;
    }
    const look = target ? { x: (target.box.x0 + target.box.x1) / 2, y: target.top && !wants ? target.top.y : (target.box.y0 + target.box.y1) / 2 } : undefined;
    if (wants && target) {
      // Mắt vẫn nhìn món được ghi trong JSON, dù tay đặt lên mặt bàn bên dưới nó
      const seen = all.find((t) => t.id === wants)!;
      a.onPoint = { x: (seen.box.x0 + seen.box.x1) / 2, y: (seen.box.y0 + seen.box.y1) / 2 };
    } else if (look) a.onPoint = look;
    if (!target && !a.onActor) {
      const need = needsTable(a.do) ? "mặt bàn" : needsDoor(a.do) ? "cánh cửa" : a.do === "comfort" || a.do === "give" || a.do === "lift_person" ? "người ở gần" : undefined;
      if (need && !a.auto) notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, miss: true, text: `${actionName(a.do)}: tay chưa chạm vào đâu, cảnh không có ${need}` });
      done.push(a);
      continue;
    }

    if (FAR.includes(a.do)) {
      // Chỉ tay, giơ tay chặn, đưa máy ảnh: ít nhất phải quay đúng phía
      const at = a.onActor ? evaluateActorAtTime(a.onActor, a.atSec, duration).groundCoords.x : a.onPoint!.x;
      if (["point", "wave", "beckon", "halt", "throw", "take_photo"].includes(a.do) && (at - x) * dir < -20) me = face(me, done, a, at > x ? "right" : "left");
      done.push(a);
      me = { ...me, actions: merge(done, me.actions!, a) };
      continue;
    }

    // 2. Chỗ chạm nằm ở đâu, và người phải đứng đâu
    let kind: "surface" | "point" | "person" = "point";
    let zone = { x0: 0, x1: 0 };
    if (a.onActor) {
      kind = "person";
      const ox = evaluateActorAtTime(a.onActor, a.atSec + 0.3, duration).groundCoords.x;
      zone = { x0: ox, x1: ox };
      a.touch = { kind, x0: ox, x1: ox, y: 0 };
    } else if (target!.top && a.do !== "knock") {
      kind = "surface";
      const seen = wants ? all.find((t) => t.id === wants) : undefined;
      zone = { x0: target!.top.x0 + 8, x1: target!.top.x1 - 8 };
      // Bàn phím nằm trước màn hình, không xuyên vào trong màn hình
      if (seen && seen !== target && ["type", "drag", "write"].includes(a.do)) {
        const fromRight = x > (seen.box.x0 + seen.box.x1) / 2;
        const edge = fromRight ? { x0: seen.box.x1 - 4, x1: zone.x1 } : { x0: zone.x0, x1: seen.box.x0 + 4 };
        if (edge.x1 - edge.x0 > 14) zone = edge;
      }
      a.touch = { kind, ...zone, y: target!.top.y };
    } else {
      const b = target!.box;
      const inset = Math.min(6, (b.x1 - b.x0) / 4);
      zone = { x0: b.x0 + inset, x1: b.x1 - inset };
      a.touch = { kind, ...zone, y: 0, y0: b.y0 + Math.min(8, (b.y1 - b.y0) / 4), y1: b.y1 - 4 };
    }

    // 3. Dời chỗ hoặc quay người
    const [near, ideal, far] = a.do === "lift_person" ? [110 * k, 155 * k, 200 * k] : comfort(kind, seated, a.onActor ? ((k + sizeOf(a.onActor)) / 2) * (a.do === "give" ? 1.14 : 1) : k);
    const aheadMin = Math.min((zone.x0 - x) * dir, (zone.x1 - x) * dir);
    const aheadMax = Math.max((zone.x0 - x) * dir, (zone.x1 - x) * dir);
    // Đứng thì chân phải ở ngoài bàn, không lọt vào giữa gầm bàn
    const inside = kind === "surface" && !seated && x > zone.x0 - 10 && x < zone.x1 + 10;
    const fits = aheadMax >= near && aheadMin <= far && !inside;
    if (!fits && (soft || fixed)) { delete a.touch; delete a.onPoint; done.push(a); continue; }
    if (!fits) {
      const mid = (zone.x0 + zone.x1) / 2;
      // Đứng về phía mình đang ở. Đứng ngay giữa món thì giữ hướng đang nhìn
      const side = Math.abs(x - mid) < 6 ? -dir : x > mid ? 1 : -1;
      const wantDir = -side;
      // Tay chạm vào mép gần mình nhất, lùi vào trong một chút
      const edge = side > 0 ? zone.x1 : zone.x0;
      const deep = Math.min((zone.x1 - zone.x0) / 2, kind === "surface" ? 30 : 16);
      let goal = edge - side * deep + side * ideal;
      // Nếu chỉ cần quay người là đủ thì đừng dời
      const turned = [(zone.x0 - x) * wantDir, (zone.x1 - x) * wantDir];
      if (!inside && Math.max(...turned) >= near && Math.min(...turned) <= far) goal = x;
      const shift = Math.round(goal - x);
      const what = a.onActor ? a.onActor.name ?? a.onActor.id : target!.name;
      if (Math.abs(shift) > 900) {
        notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, miss: true, text: `${actionName(a.do)}: tay chưa chạm được ${what} vì đứng xa quá ${Math.abs(shift)}px` });
        delete a.touch;
        done.push(a);
        continue;
      }
      if (Math.abs(shift) >= 3) {
        me = bring(me, done, a, shift, duration, seated);
        notes.push({ actorId: actor.id, atSec: a.atSec, moved: Math.abs(shift), text: `${actionName(a.do)}: đưa nhân vật lại gần ${what} ${Math.abs(shift)}px cho tay chạm tới` });
      }
      const now = evaluateActorAtTime({ ...me, actions: merge(done, me.actions!, a) }, a.atSec + 0.3, duration);
      if ((now.facing === "left" ? -1 : 1) !== wantDir) {
        me = face(me, done, a, wantDir > 0 ? "right" : "left");
        if (Math.abs(shift) < 3) notes.push({ actorId: actor.id, atSec: a.atSec, moved: 0, text: `${actionName(a.do)}: quay nhân vật về phía ${what}` });
      }
    }
    done.push(a);
    me = { ...me, actions: merge(done, me.actions!, a) };
  }
  return { ...me, actions: done.sort((p, q) => p.atSec - q.atSec) };
}

/** Các động tác đã xử lý, cộng những động tác còn lại sau `a` */
const merge = (done: ActorAction[], all: ActorAction[], a: ActorAction) => [...done.filter((d) => d !== a), a, ...all.filter((o) => o !== a && !done.includes(o) && o.atSec >= a.atSec)];

function face(me: ActorConfig, done: ActorAction[], a: ActorAction, facing: FacingDirection): ActorConfig {
  const moved = done.some((d) => MOVES[d.do]) || me.motion;
  if (a.atSec < 0.5 && !moved) {
    delete a.facing;
    return { ...me, facing };
  }
  a.facing = undefined;
  const turn: ActorAction = { do: "turn", atSec: Math.max(0, a.atSec - 0.22), facing };
  done.push(turn);
  return { ...me, actions: merge(done, me.actions!, a) };
}

/** Đưa nhân vật dịch `shift` px trước khi động tác bắt đầu, bằng cách ít lộ nhất */
function bring(me: ActorConfig, done: ActorAction[], a: ActorAction, shift: number, duration: number, seated: boolean): ActorConfig {
  const walk = [...done].reverse().find((d) => MOVES[d.do] && d.do !== "pace");
  const touched = done.some((d) => d.touch && (!walk || d.atSec > walk.atSec));
  const settledSince = !touched;
  // a. Vừa đi tới: sửa luôn chỗ dừng chân
  if (walk && settledSince && Math.abs(shift) < 320) {
    walk.toOffsetX = (walk.toOffsetX ?? 0) + shift;
    return { ...me, actions: merge(done, me.actions!, a) };
  }
  if (!walk && me.motion && settledSince && a.atSec > (me.motion.startTimeSec ?? 0) && Math.abs(shift) < 320) {
    return { ...me, motion: { ...me.motion, targetOffsetX: (me.motion.targetOffsetX ?? 0) + shift } };
  }
  // b. Chưa đi đâu, chưa chạm gì: đặt lại chỗ đứng từ đầu cảnh
  const early = !walk && !me.motion && settledSince;
  if (early && (seated || Math.abs(shift) <= 150 || a.atSec < 1)) return { ...me, offsetX: (me.offsetX ?? 0) + shift };
  // c. Bước tới. Thiếu giờ thì động tác chờ chân dừng hẳn
  const here = getSlotCoordinates(me.slot).x;
  const x = evaluateActorAtTime(me, a.atSec, duration).groundCoords.x;
  const previous = done[done.length - 1]?.atSec ?? -1;
  let takes = Math.max(0.45, Math.abs(shift) / 135);
  const start = Math.max(previous + 0.5, a.atSec - takes, 0);
  const room = a.atSec - start;
  if (early && takes > room + 0.4) {
    // Đi bộ không kịp: cho đứng gần hơn từ đầu cảnh, vừa đủ để bước tới đúng lúc
    const skip = Math.round(Math.sign(shift) * (Math.abs(shift) - Math.max(0, room) * 135));
    if (Math.abs(shift - skip) < 40) return { ...me, offsetX: (me.offsetX ?? 0) + shift };
    me = { ...me, offsetX: (me.offsetX ?? 0) + skip };
    takes = room;
  }
  const step: ActorAction = { do: "walk", atSec: start, lastsSec: takes, toSlot: me.slot, toOffsetX: Math.round(x + shift - here) };
  done.push(step);
  a.atSec = Math.max(a.atSec, Math.min(duration - 0.6, start + takes));
  return { ...me, actions: merge(done, me.actions!, a) };
}

/** Nhân vật và đồ vật sau khi đã khớp với nhau, sẵn sàng để vẽ. */
export function settleScene(script: Pick<DirectorSceneScript, "actors" | "details" | "environment_items" | "events" | "duration_sec"> & Partial<Pick<DirectorSceneScript, "theme" | "lighting">>, given?: ActorConfig[]): SettledScene {
  const duration = script.duration_sec || 6;
  // Chạm vào chỗ món đồ thật sự được vẽ. Bên gọi đã xếp đồ sẵn thì không đưa `theme`
  const { theme, lighting } = script;
  const shown = theme && lighting ? hangScene(script as DirectorSceneScript) : script;
  const cast = given ?? ("cabin" in shown ? shown.cabin?.actors : undefined) ?? script.actors ?? [];
  const details = shown.details ?? [];
  const items = shown.environment_items ?? [];
  const all = targetsOf(details, items);
  /** Người gục xuống mặt bàn ngay trước mặt: ngực và tay phải nằm đúng độ cao của bàn đó */
  const onDesk = (a: ActorConfig): ActorConfig => {
    if (a.pose !== "pose_slumped_desk") return a;
    const { x, y } = getSlotCoordinates(a.slot, a.offsetX);
    const ahead = x + (a.facing === "left" ? -70 : 70);
    const desk = all.filter((o) => o.top && y - o.top.y > 40).map((o) => ({ top: o.top!, d: gapTo(ahead, o.top!) })).filter((o) => o.d < 60).sort((p, q) => p.d - q.d)[0];
    return desk ? { ...a, deskTop: y - desk.top.y } : a;
  };
  const base = cast.some((a) => a.pose === "pose_slumped_desk") ? cast.map(onDesk) : cast;
  let notes: ContactNote[] = [];
  let actors = [...base];
  // Người không cần chạm vào ai xử lý trước, để người chạm vào họ biết họ đứng đâu
  const needsPeople = (a: ActorConfig) => (a.actions?.some((x) => WITH_PERSON.includes(x.do) || base.some((o) => o.id === x.on)) ? 1 : 0);
  const run = (before: { tracks: PropTrack[]; hands: Map<string, HandState[]> }, moved: ActorConfig[]) => {
    notes = [];
    actors = [...base];
    // Món đã được đặt sang chỗ khác thì người sau phải tới đúng chỗ mới
    const targetsAt = (t: number) => (before.tracks.length ? targetsOf(detailsAt(details, before.tracks, moved, t, duration, heightOf).details, items) : all);
    base.map((a, i) => ({ a, i })).sort((p, q) => needsPeople(p.a) - needsPeople(q.a)).forEach(({ a, i }) => {
      actors[i] = settleActor(a, duration, targetsAt, before, () => actors, notes);
    });
  };
  run({ tracks: [], hands: new Map() }, base);
  const first = trackProps(actors, details);
  if (first.tracks.length > 0 || [...first.hands.keys()].length > 0) if (base.length > 1 || first.tracks.length > 1 || base.some((a) => (a.actions?.filter((x) => x.do === "pick_up" || x.do === "put_down").length ?? 0) > 1)) run(first, actors);
  // Đưa đồ: người kia cũng phải chìa tay ra nhận
  actors.forEach((a) => a.actions?.forEach((x) => {
    if (x.do !== "give" || !x.onActor) return;
    const i = actors.findIndex((o) => o.id === x.onActor!.id);
    const other = actors[i];
    if (!other || other.idle === "still" || other.actions?.some((y) => y.do === "give" && Math.abs(y.atSec - x.atSec) < 1.5)) return;
    if (other.actions?.some((y) => GESTURES[y.do] && !y.auto && Math.abs(y.atSec - x.atSec) < 0.8)) return;
    const back: ActorAction = { do: "give", atSec: x.atSec + 0.35, lastsSec: x.lastsSec ?? 1.6, onActor: a, touch: { kind: "person", x0: 0, x1: 0, y: 0 } };
    actors[i] = { ...other, actions: [...(other.actions ?? []).filter((y) => !y.auto || Math.abs(y.atSec - x.atSec) > 1.8), back].sort((p, q) => p.atSec - q.atSec) };
  }));
  const { tracks, hands } = trackProps(actors, details);
  // Trỏ lại tới bản đã dời chỗ của người kia
  const linked = actors.map((a) => ({ ...a, ...(hands.has(a.id) ? { hands: hands.get(a.id) } : {}), ...(a.actions?.some((x) => x.onActor) ? { actions: a.actions.map((x) => ({ ...x })) } : {}) }));
  linked.forEach((a) => a.actions?.forEach((x) => { if (x.onActor) x.onActor = linked.find((o) => o.id === x.onActor!.id) ?? x.onActor; }));
  linkHolds(linked, duration);

  // Đồ vật phản ứng lại
  // JSON tự ghi "ẩn món đó đi" lúc nhấc lên thì bỏ, vì món đồ giờ đi theo tay
  const events = (script.events ?? []).filter((e) => !((e.do === "hide" || e.do === "show") && tracks.find((k) => k.id === e.target)?.steps.some((s) => s.at > 0 && Math.abs(s.at - e.atSec) < 1.5)));
  const has = (target: string, kinds: string[]) => events.some((e) => e.target === target && kinds.includes(e.do));
  linked.forEach((a) => a.actions?.forEach((x) => {
    if (!x.touch || x.onActor) return;
    const t = all.find((o) => o.id === x.on) ?? all.find((o) => o.top && o.top.y === x.touch!.y && x.touch!.x0 >= o.top.x0 && x.touch!.x1 <= o.top.x1) ?? all.find((o) => o.box.x0 <= x.touch!.x0 && o.box.x1 >= x.touch!.x1 && !o.top);
    if (!t) return;
    if (x.do === "slam" && x.touch.kind === "surface") {
      const table = t.top ? t : tableUnder(t, all);
      all.filter((o) => o === table || (table && tableUnder(o, all) === table)).forEach((o) => events.push({ do: "shake", target: o.id, atSec: x.atSec + 0.25, lastsSec: 0.28 }));
    }
    if (x.do === "knock" && !has(t.id, ["shake"])) events.push({ do: "shake", target: t.id, atSec: x.atSec + 0.35, lastsSec: Math.min(2, x.lastsSec ?? 2) });
    if (x.do === "open_door" && OPENABLE.includes(t.id) && !has(t.id, ["open", "close"])) events.push({ do: "open", target: t.id, atSec: x.atSec + 0.65 });
  }));
  return { actors: linked, events: events.length ? events.sort((p, q) => p.atSec - q.atSec) : undefined, notes, tracks };
}

/** Động tác nào cần bàn, cần cửa mà cảnh không có: để báo cho người làm phim */
export const needsTable = (id: ActorActionId) => ["type", "write", "drag", "slam"].includes(id);
export const needsDoor = (id: ActorActionId) => AT_DOOR.includes(id);
export const hasTable = (s: DirectorSceneScript) => [...s.environment_items, ...(s.details ?? [])].some((e) => TOPS[e.asset_id as StructureId]);
/** Những cánh cửa mở ra được trong cảnh */
export const doorsOf = (s: Pick<DirectorSceneScript, "environment_items">): string[] => [...new Set(s.environment_items.map((e) => e.asset_id))].filter((id) => OPENABLE.includes(id));
export const hasDoor = (s: DirectorSceneScript) => s.environment_items.some((e) => DOORS.includes(e.asset_id) || CABINETS.includes(e.asset_id));

/** Những mặt phẳng đặt đồ lên được trong cảnh: mặt bàn, mặt giường, mặt quầy */
export const surfacesOf = (s: Pick<DirectorSceneScript, "details" | "environment_items">) =>
  targetsOf(s.details ?? [], s.environment_items).flatMap((o) => (o.top ? [{ id: o.id, name: o.name, ...o.top }] : []));
