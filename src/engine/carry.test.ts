import { propsNow, settleScene } from "./contacts";
import { getSlotCoordinates, validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime } from "./motionUtils";
import { poseActor } from "./silhouette/actorPose";
import { ITEM_REST } from "./itemRest";
import { DETAIL_RULES } from "./placementRules";
import type { DirectorSceneScript, DetailId } from "./types";

/**
 * Món được nhấc lên phải: nằm yên tới lúc tay nắm vào, đi liền theo tay, không nhảy hình, và khi đặt xuống thì nằm đúng trên mặt bàn.
 */
let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; if (failed < 15) console.error("HỎNG:", name); } };

const TABLES: [string, number][] = [["structure_office_desk_files", 82], ["structure_small_wooden_table", 75], ["hotel_reception_desk", 104], ["dining_table_chairs", 87]];
const PROPS = ["detail_oil_lamp", "detail_vintage_radio", "detail_cookie_tin_box", "detail_ceramic_ash_urn", "detail_porridge_bowl", "detail_matchbox", "item_beer_glass", "item_book", "item_smartphone", "item_storm_lantern"] as DetailId[];
const make = (extra: object): DirectorSceneScript =>
  validateDirectorScript({ scene_id: "t", duration_sec: 7, dialogue: "", theme: "modern_indoor", lighting: { sky_preset: "dim_indoor_night" }, camera: { shot: "wide" }, environment_items: [], details: [], actors: [], ...extra }).normalized!;
const actor = (base: string, x: number, facing: string, actions: object[], extra: object = {}) => ({ id: "a", base, slot: "center", offsetX: x, facing, pose: "pose_standing", costume: "outfit_tattered_tunic", face: "face_calm", actions, ...extra });

let cases = 0;
let worstReach = 0;
let worstJump = 0;
let where = "";
let jumpAt = "";
for (const [table, height] of TABLES) for (const asset of PROPS) for (const base of ["male_adult", "female_adult", "elder_hunched"]) for (const x of [-420, -150, 20, 130, 380]) for (const facing of ["left", "right"]) {
  cases++;
  const scene = make({ environment_items: [{ asset_id: table, slot: "center" }], details: [{ id: "mon", asset_id: asset, slot: "center", offsetX: 20, offsetY: -height }], actors: [actor(base, x, facing, [{ do: "pick_up", atSec: 2.6, on: "mon" }, { do: "put_down", atSec: 5 }])] });
  const s = settleScene(scene);
  const name = `${table} ${asset} ${base} ${x} ${facing}`;
  const track = s.tracks[0];
  ok(s.tracks.length === 1 && track.steps.length === 3, `${name}: phải nhấc lên rồi đặt xuống`);
  if (track?.steps.length !== 3) continue;
  const at = (t: number) => { const now = propsNow(s, scene.details!, t, 7); const d = now.details.find((o) => o.id === "mon")!; return { ...getSlotCoordinates(d.slot, d.offsetX, d.offsetY), hidden: now.hidden.has("mon") }; };
  const grab = track.steps[1].at;
  const drop = track.steps[2].at;
  ok(Math.abs(at(grab - 0.05).x - 980) < 0.1 && Math.abs(at(grab - 0.05).y - (800 - height)) < 0.1, `${name}: chưa nắm mà đã xê dịch`);
  ok(Math.abs(at(6.9).y - (800 - height)) < 0.1, `${name}: đặt xuống phải nằm đúng mặt bàn`);
  // Bàn tay ở đâu lúc nắm và lúc buông
  for (const t of [grab, drop]) {
    const me = s.actors[0];
    const st = evaluateActorAtTime(me, t, 7);
    const p = poseActor(me, st, t, 7);
    const side = st.facing === "left" ? -1 : 1;
    const hand = { x: st.groundCoords.x + p.sk.handF.x * side * p.size, y: st.groundCoords.y + p.sk.handF.y * p.size };
    const touch = me.actions!.filter((o) => o.touch)[t === grab ? 0 : 1].touch!;
    const miss = Math.hypot(hand.x + side * 26 * p.size - (touch.x0 + touch.x1) / 2, hand.y - touch.y0!);
    if (miss > worstReach) { worstReach = miss; where = name; }
  }
  for (let t = grab - 0.1; t < drop + 0.2; t += 1 / 24) {
    const [p, q] = [at(t), at(t + 1 / 24)];
    if (!p.hidden && !q.hidden) { const j = Math.hypot(p.x - q.x, p.y - q.y); if (j > worstJump) { worstJump = j; jumpAt = `${name} giây ${t.toFixed(2)}, nắm ${grab}, buông ${drop}`; } }
  }
}
console.log(`carry: ${cases} trường hợp nhấc lên rồi đặt xuống, tay lệch nhiều nhất ${worstReach.toFixed(1)}px (${where}), món đồ dời nhiều nhất ${worstJump.toFixed(1)}px mỗi hình (${jumpAt})`);
ok(worstReach < 16, "tay phải tới đúng món đồ");
ok(worstJump < 26, "món đồ không được nhảy hình");

// JSON chỉ ghi món cầm lên: món đó phải nằm sẵn trên bàn trước khi được nhấc
const lone = make({ environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center" }], actors: [actor("male_adult", 150, "left", [{ do: "pick_up", atSec: 2, hold: "item_beer_glass" }])] });
const seen = propsNow(settleScene(lone), [], 1, 7);
ok(seen.details.some((d) => d.asset_id === "item_beer_glass") && !seen.hidden.size, "món chưa nhấc phải thấy được trên bàn");
ok(propsNow(settleScene(lone), [], 4, 7).hidden.size === 1, "đã nhấc thì không còn bản nằm lại trên bàn");

// Trao tay: người kia cầm, người này không còn
const given = settleScene(make({ details: [{ id: "h", asset_id: "detail_cookie_tin_box", slot: "center", offsetX: -80 }], actors: [actor("male_adult", 0, "left", [{ do: "pick_up", atSec: 1, on: "h" }, { do: "give", atSec: 4, on: "b" }]), { ...actor("male_adult", 180, "left", []), id: "b" }] }));
ok(given.tracks[0]?.steps.at(-1)?.actorId === "b" && given.actors[1].hands?.at(-1)?.carry?.id === "h" && !given.actors[0].hands?.at(-1)?.carry, "đưa rồi thì người kia phải cầm");

// Đặt xuống đất, và tay không thì báo
const floor = settleScene(make({ environment_items: [{ asset_id: "structure_small_wooden_table", slot: "center" }], actors: [actor("male_adult", 150, "left", [{ do: "put_down", atSec: 2, on: "ground" }], { heldItem: "item_storm_lantern" })] }));
ok(floor.tracks[0]?.steps.at(-1)?.y === 800, "đặt xuống đất phải nằm trên sàn");
ok(settleScene(make({ actors: [actor("male_adult", 150, "left", [{ do: "pick_up", atSec: 2 }])] })).notes.some((n) => n.miss), "không có gì để nhấc thì phải báo");
for (const id of Object.keys(ITEM_REST)) ok(DETAIL_RULES[id as DetailId]?.name, `thiếu tên ${id}`);

if (failed) { console.error(`${failed} chỗ hỏng`); process.exit(1); }
console.log("carry: đạt");
