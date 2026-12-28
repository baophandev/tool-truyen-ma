import { boardCabin, cockpitSpot, frontOf, type Cabin } from "./cabin";
import { targetsOf } from "./contacts";
import { getSlotCoordinates } from "./layoutRouter";
import { keySideOf, placeOf } from "./places";
import { CANVAS_WIDTH, GROUND_Y } from "./constants";
import { BACKDROP_DOORS, WINDOWS } from "./silhouette/Scenery";
import { DEFAULT_ART_STYLE, isIndoor } from "./silhouette/style";
import type { DetailItemConfig, DirectorSceneScript, EnvironmentItemConfig, PlaceId, StructureId } from "./types";

/**
 * MÓN NÀO CŨNG PHẢI CÓ CHỖ TỰA
 * JSON và rắc-co ghép đồ vào cảnh mà không biết phông đã vẽ sẵn gì. File này xếp lại lúc vẽ, không ghi đè JSON:
 *  1. trùng với thứ phông đã có (cửa sổ, cửa ra vào, quạt trần, đèn ống) thì chỉ giữ một,
 *  2. cửa sổ ở ngoài trời nằm đúng ô cửa của căn nhà, không nằm trên mái,
 *  3. đồ treo tường nằm ở mảng tường trống, đồ nhỏ nằm trên mặt bàn hoặc dưới sàn, công trình chạm đất.
 * Món vốn bay hoặc treo, và món người dùng tự đặt (`by_hand`), thì giữ nguyên.
 */
type SceneLike = Pick<DirectorSceneScript, "theme" | "lighting" | "environment_items"> & Partial<Pick<DirectorSceneScript, "place" | "details" | "actors" | "events" | "artStyle" | "duration_sec">>;
type Placed = EnvironmentItemConfig | DetailItemConfig;

export interface HungScene {
  environment_items: EnvironmentItemConfig[];
  details: DetailItemConfig[];
  /** Món không vẽ vì phông đã có: `structure:<số thứ tự>` hoặc `detail:<id>`. Chỗ ghi của nó trỏ vào món của phông */
  gone: ReadonlySet<string>;
  /** Cửa sổ ngoài trời mà cảnh không có nhà: vẽ thêm một căn nhà phía sau nó */
  housed: ReadonlySet<string>;
  /** Thứ của phông nhường chỗ cho món trong cảnh: `door0`, `door1`…, `fan`, `lamp`. `window`: cửa sổ của phòng mở toang */
  yielded: ReadonlySet<string>;
  /** Khoang xe: dãy ghế, buồng lái và nhân vật đã ngồi vào ghế */
  cabin?: Cabin;
}

export const structureKey = (index: number) => `structure:${index}`;
export const detailKey = (id: string) => `detail:${id}`;

const WINDOW_ITEMS = ["structure_wooden_window", "structure_open_window", "detail_warm_lit_frosted_window", "detail_curtain_silhouette"];
export const isWindowItem = (id: string) => WINDOW_ITEMS.includes(id);
/** Ô kính của từng loại cửa sổ, gốc ở chân món: [giữa theo chiều cao, rộng, cao] */
const glassOf = (id: string) => (id === "structure_wooden_window" || id === "structure_open_window" ? { mid: -188, w: 124, h: 136 } : { mid: -54, w: 92, h: 100 });

/** Những ô cửa đã vẽ sẵn trên từng căn nhà ở scale 1: [trái, trên, phải, dưới]. `lit`: ô đã sáng đèn sẵn */
const HOUSE_PANES: Partial<Record<StructureId, { box: [number, number, number, number]; lit?: boolean }[]>> = {
  structure_two_story_abandoned_alley_house: [{ box: [-54, -344, 54, -240] }, { box: [-122, -140, -66, -76] }, { box: [66, -140, 122, -76] }],
  structure_alley_shophouse_facade: [{ box: [30, -292, 112, -200] }, { box: [-114, -286, -36, -206], lit: true }],
  structure_thatched_tile_house: [{ box: [-150, -90, -90, -40] }, { box: [90, -90, 150, -40] }],
  structure_hill_villa: [{ box: [-116, -326, -52, -264], lit: true }, { box: [62, -302, 100, -256] }],
  structure_villa: [{ box: [-116, -176, -52, -114], lit: true }, { box: [62, -152, 100, -106] }],
  structure_big_block: [{ box: [-216, -278, -186, -242] }, { box: [-102, -278, -72, -242], lit: true }],
  structure_pagoda: [{ box: [-30, -112, 30, -20], lit: true }],
  structure_border_station: [{ box: [-176, -232, -138, -170], lit: true }, { box: [74, -180, 112, -128] }],
  dilapidated_hut: [{ box: [77, -95, 129, -41] }],
};

/** Vốn bay, treo trên cao, hoặc hiện ra ở bất cứ đâu */
const FREE = /crow|wisp|talisman|surveillance_camera|ceiling|blood_lantern|paper_lantern|eyes|ghost|shadow|hand_reach|mist|wire|cobweb|street_lamp|bulb|droplets|condensation|rooster|coconut|fish|npc/;
const ON_WALL = ["detail_wall_calendar_2017", "detail_broken_mirror", "detail_vintage_framed_photo", "detail_two_bw_altar_photos"];
/** Đọng trên kính, nên đi theo ô cửa sổ gần nó */
const ON_GLASS = /droplets|condensation/;
const DOOR = /latch_door|glass_door/;
const TABLE = /desk|table|counter|altar/;

/** Khoảng tường đã có đồ của phông ở độ cao treo tranh, đo từ hình vẽ, khi ánh sáng vào từ bên phải */
const WALL_BUSY: Partial<Record<PlaceId, [number, number][]>> = {
  office: [[-52, 80], [1170, 1648], [1700, 1940]], guard_hut: [[664, 815], [985, 1007], [1128, 1447], [1530, 1680], [1860, 1882]],
  living_room: [[250, 330], [560, 720], [1132, 1508], [1666, 1924]], bedroom: [[860, 1030], [1158, 1522], [1640, 1880]],
  kitchen: [[703, 922], [1148, 1492], [1780, 1970]], classroom: [[160, 890], [1118, 1442], [1580, 1730]],
  hospital: [[46, 256], [500, 670], [808, 926], [1140, 1522]], warehouse: [[80, 114], [197, 734], [1640, 1674]],
  container: [[1490, 1584], [1640, 1782]], shop: [[77, 953], [1180, 1943]],
  corridor: [[80, 230], [300, 380], [480, 630], [880, 1030], [1280, 1430], [1560, 1680]],
  thatched_house: [[230, 264], [1181, 1429], [1470, 1571], [1690, 1724]], temple: [[80, 264], [458, 542], [590, 794], [1150, 1210], [1370, 1540], [1660, 1720]],
  vehicle: [[126, 474], [506, 854], [886, 1234], [1266, 1614], [1646, 1994]],
};
/** Tranh, đồng hồ của phông ở phần tường phía trên */
const PICTURES: Partial<Record<PlaceId, [number, number][]>> = {
  office: [[150, 450], [576, 644]], living_room: [[230, 464], [842, 918]], bedroom: [[420, 590], [620, 694]], classroom: [[1580, 1890]], guard_hut: [[478, 596]], corridor: [[300, 380]],
};
/** Đáy của món treo tường: ngang trên đầu người đứng */
const WALL_Y = 500;
/** Lệch dưới mức này thì mắt không thấy là lơ lửng */
const SLACK = 22;

/** Phim cũ chưa có dấu `by_hand`: số lẻ là do kéo chuột, vì JSON và rắc-co luôn ghi số tròn chục hoặc tròn năm */
const byHand = (it: Placed) => Boolean(it.by_hand) || Math.round(it.offsetX ?? 0) % 5 !== 0;
const at = (it: Placed) => getSlotCoordinates(it.slot, it.offsetX, it.offsetY);
const moveTo = <T extends Placed>(it: T, x: number, y: number): T => {
  const base = getSlotCoordinates(it.slot);
  return { ...it, offsetX: Math.round(x - base.x), offsetY: Math.round(y - base.y) };
};

const seen = new WeakMap<object, HungScene>();

export function hangScene(scene: SceneLike): HungScene {
  const known = seen.get(scene);
  if (known) return known;
  const made = arrange(scene);
  seen.set(scene, made);
  return made;
}

function arrange(scene: SceneLike): HungScene {
  const items = [...(scene.environment_items ?? [])];
  const details = [...(scene.details ?? [])];
  const gone = new Set<string>();
  const housed = new Set<string>();
  const yielded = new Set<string>();
  const result: HungScene = { environment_items: items, details, gone, housed, yielded };
  // Phong cách cũ có phông khác, các chỗ đo ở đây không khớp
  if ((scene.artStyle ?? DEFAULT_ART_STYLE) !== "silhouette") return result;
  const place = placeOf(scene);
  const indoor = isIndoor(place);
  const flip = keySideOf(scene) === "left";
  const mirror = (x: number) => (flip ? CANVAS_WIDTH - x : x);

  // 0. Khoang xe: buồng lái nằm ở đầu xe, ghế rời nhường chỗ cho ghế của xe
  if (place === "vehicle") {
    const at0 = items.findIndex((it) => it.asset_id === "bus_interior");
    const held = at0 >= 0 && byHand(items[at0]);
    if (at0 >= 0) {
      const it = items[at0];
      const front = frontOf(at(it).x);
      items[at0] = { ...(held ? it : moveTo(it, cockpitSpot(front), GROUND_Y)), facing: front };
    }
    items.forEach((it, i) => { if ((it.asset_id === "bus_interior" && i !== at0) || (it.asset_id === "structure_wooden_chair" && !byHand(it))) gone.add(structureKey(i)); });
    result.cabin = boardCabin(scene.actors ?? [], items[at0], held, scene.duration_sec || 6);
  }

  // 1. Công trình chạm đất, trừ khi nó được chồng lên một công trình khác
  const grounds = targetsOf([], items);
  items.forEach((it, i) => {
    if (byHand(it) || (it.offsetY ?? 0) > -SLACK) return;
    const me = grounds[i].box;
    const stacked = grounds.some((o, k) => k !== i && Math.abs(o.box.y0 - me.y1) < 30 && o.box.x0 < me.x1 && o.box.x1 > me.x0);
    if (!stacked) items[i] = { ...it, offsetY: 0 };
  });

  // 2. Cửa sổ
  const windows = [
    ...items.map((it, i) => ({ it: it as Placed, key: structureKey(i), put: (n: Placed) => { items[i] = n as EnvironmentItemConfig; } })),
    ...details.map((it, i) => ({ it: it as Placed, key: detailKey(it.id), put: (n: Placed) => { details[i] = n as DetailItemConfig; } })),
  ].filter((w) => isWindowItem(w.it.asset_id));
  const middle = (it: Placed) => { const c = at(it); return { x: c.x, y: c.y + glassOf(it.asset_id).mid * (it.scale ?? 1) }; };
  const drops = details.map((d, i) => ({ d, i })).filter(({ d }) => ON_GLASS.test(d.asset_id) && !byHand(d));
  const panes = items.flatMap((h, index) => (HOUSE_PANES[h.asset_id] ?? []).map((pane) => {
    const c = at(h);
    const k = h.scale ?? 1;
    const [x0, y0, x1, y1] = pane.box;
    const side = h.facing === "left" ? -1 : 1;
    return { x: c.x + (side * (x0 + x1) * k) / 2, y: c.y + ((y0 + y1) * k) / 2, w: (x1 - x0) * k, h: (y1 - y0) * k, z: h.zIndex ?? 10 + index * 0.05, taken: Boolean(pane.lit) };
  }));
  for (const w of windows) {
    if (byHand(w.it)) continue;
    const from = middle(w.it);
    const glass = glassOf(w.it.asset_id);
    const near = [...panes].sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y));
    let to = from;
    if (near.length) {
      const free = near.find((p) => !p.taken);
      to = free ?? near[0];
      const scale = free ? Math.min(free.w / glass.w, free.h / glass.h) : w.it.scale ?? 1;
      // Nằm sát trên mặt tường: trước căn nhà, sau mọi thứ đứng trước nhà
      w.put({ ...moveTo(w.it, to.x, to.y - glass.mid * scale), scale, zIndex: (free ?? near[0]).z + 0.01 });
      if (free) free.taken = true;
      else gone.add(w.key);
    } else if (indoor) {
      // Căn phòng nào cũng đã có một chỗ lấy sáng nhìn ra ngoài trời
      to = roomWindow(place, mirror, from.x);
      w.put(moveTo(w.it, to.x, to.y - glass.mid * (w.it.scale ?? 1)));
      gone.add(w.key);
      if (w.it.asset_id === "structure_open_window") yielded.add("window");
    } else {
      const scale = w.it.scale ?? 1;
      to = { x: Math.max(240, Math.min(CANVAS_WIDTH - 240, from.x)), y: GROUND_Y - 188 };
      w.put({ ...moveTo(w.it, to.x, to.y - glass.mid * scale), zIndex: Math.min(w.it.zIndex ?? 10, 10) });
      housed.add(w.key);
    }
    for (const { d, i } of drops) {
      const c = at(d);
      if (Math.abs(c.x - from.x) < 150 && Math.abs(c.y - from.y) < 220) details[i] = moveTo(d, to.x + (c.x - from.x) * 0.5, to.y + (c.y - from.y) * 0.5);
    }
  }

  // 3. Phông nhường chỗ cho món của cảnh, vì món đó còn mở ra, tắt đi, rung lên được
  if (indoor) {
    const doors = items.filter((it) => DOOR.test(it.asset_id));
    BACKDROP_DOORS[place]?.forEach((d, i) => {
      const x = mirror(d.x + d.w / 2);
      if (doors.some((it) => Math.abs(at(it).x - x) < d.w / 2 + 112 * (it.scale ?? 1) + 40)) yielded.add(`door${i}`);
    });
    if (details.some((d) => d.asset_id === "detail_ceiling_fan")) yielded.add("fan");
    const lamp = LAMP_X[place];
    if (lamp !== undefined && details.some((d) => d.asset_id === "detail_flickering_ceiling_lamp" && Math.abs(at(d).x - mirror(lamp)) < 300)) yielded.add("lamp");
  }

  // 4. Đồ nhỏ và đồ treo tường
  const solid = targetsOf(details, items).filter((o) => !isWindowItem(o.id.replace(/#.*/, "")) && !(o.detail && isWindowItem(o.detail.asset_id)));
  const bodies = (scene.actors ?? []).map((a) => getSlotCoordinates(a.slot, a.offsetX).x);
  const hungAt: [number, number][] = [];
  details.forEach((d, i) => {
    if (byHand(d) || gone.has(detailKey(d.id)) || isWindowItem(d.asset_id) || FREE.test(d.asset_id)) return;
    if (scene.events?.some((e) => (e.target === d.id || e.target === d.asset_id) && MOVES_IT.has(e.do))) return;
    const { x, y } = at(d);
    const wall = ON_WALL.includes(d.asset_id);
    const calendar = d.asset_id === "detail_wall_calendar_2017";
    const others = solid.filter((o) => o.id !== d.id);
    const over = others.filter((o) => o.top && x > o.top.x0 - 10 && x < o.top.x1 + 10).sort((p, q) => Math.abs(p.top!.y - y) - Math.abs(q.top!.y - y))[0];
    // Đã nằm trên mặt bàn, hoặc lệch chút ít so với mặt bàn ngay bên dưới
    if (over && y < GROUND_Y - 40 && Math.abs(over.top!.y - y) <= (TABLE.test(over.id) ? 60 : 26)) {
      if (Math.abs(over.top!.y - y) > 14) details[i] = moveTo(d, x, over.top!.y);
      return;
    }
    if (y > GROUND_Y - SLACK && !(calendar && indoor)) return;

    if (wall && indoor) {
      const own = targetsOf([d], [])[0].box;
      const half = (own.x1 - own.x0) / 2 + 14;
      const kept = y > 260 && y < 600;
      const bottom = kept ? y : WALL_Y;
      const busy: [number, number][] = [
        ...[...(WALL_BUSY[place] ?? []), ...(kept ? PICTURES[place] ?? [] : [])].map(([a, b]): [number, number] => (flip ? [mirror(b), mirror(a)] : [a, b])),
        ...others.filter((o) => !o.detail && o.box.y0 < bottom && o.box.y1 > bottom - (own.y1 - own.y0)).map((o): [number, number] => [o.box.x0, o.box.x1]),
        ...hungAt,
      ];
      const clear = (q: number) => q > 100 && q < CANVAS_WIDTH - 100 && !busy.some(([a, b]) => q + half > a && q - half < b);
      let spot = x;
      for (let step = 0; step <= 1700; step += 10) {
        const found = [x - step, x + step].find(clear);
        if (found !== undefined) { spot = found; break; }
      }
      hungAt.push([spot - half, spot + half]);
      if (spot !== x || bottom !== y) details[i] = moveTo(d, spot, bottom);
      return;
    }

    // Tựa vào tủ, kệ, xe, hoặc đang kề tay một người
    const held = others.some((o) => !o.detail && x > o.box.x0 - 10 && x < o.box.x1 + 10 && y > o.box.y0 - 20) || bodies.some((b) => Math.abs(b - x) < 90 && y > GROUND_Y - 260);
    if (held) return;
    const table = others.filter((o) => o.top && TABLE.test(o.id) && Math.abs(o.top.y - y) < 120).map((o) => ({ top: o.top!, gap: Math.max(o.top!.x0 - x, x - o.top!.x1, 0) })).filter((o) => o.gap < 260).sort((p, q) => p.gap - q.gap)[0];
    if (!table) { details[i] = moveTo(d, x, GROUND_Y); return; }
    const own = targetsOf([d], [])[0].box;
    const half = Math.min((own.x1 - own.x0) / 2 + 4, (table.top.x1 - table.top.x0) / 2);
    details[i] = moveTo(d, Math.max(table.top.x0 + half, Math.min(table.top.x1 - half, x)), table.top.y);
  });
  return result;
}

const LAMP_X: Partial<Record<PlaceId, number>> = { office: 760, guard_hut: 800, classroom: 420, hospital: 760 };
/** Sự kiện đưa món đi chỗ khác: chỗ bắt đầu trên không là chủ ý */
const MOVES_IT = new Set<string>(["move"]);

/** Tâm và bề rộng cửa sổ của phông gần `x` nhất */
function roomWindow(place: PlaceId, mirror: (x: number) => number, x: number): { x: number; y: number; w: number } {
  if (place === "vehicle") {
    const c = [300, 680, 1060, 1440].map(mirror).sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0];
    return { x: c, y: 375, w: 320 };
  }
  const w = WINDOWS[place];
  return w ? { x: mirror(w.x + w.w / 2), y: w.y + w.h / 2, w: w.w } : { x: mirror(1370), y: 370, w: 260 };
}

/**
 * Chỗ máy quay ngắm. Phông trôi chậm hơn sân khấu, nên ngắm cửa sổ của phông thì phải lia xa hơn một chút nó mới vào giữa hình.
 */
export function aimable<T extends Placed>(list: T[], hung: HungScene): T[] {
  if (!hung.gone.size) return list;
  return list.map((it, i) => {
    if (!hung.gone.has("id" in it ? detailKey(it.id) : structureKey(i))) return it;
    const c = at(it);
    return moveTo(it, CANVAS_WIDTH / 2 + (c.x - CANVAS_WIDTH / 2) * 1.4, c.y);
  });
}
