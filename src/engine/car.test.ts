import assert from "node:assert/strict";
import fs from "node:fs";
import { fillFilm } from "./autoDirect";
import { rawScenesOf, readGeminiReply } from "./geminiReply";
import { repairFilm } from "./repairFilm";
import { setSceneDuration } from "./sceneEdits";
import { rescaleSceneToVoiceDuration } from "./ttsService";
import { carCamera, carEventAt, carNotes, carViewAt, rideAt, seatCar, type CarSpot } from "./car";
import { validateDirectorScript } from "./layoutRouter";
import { dressFilm, placeOf } from "./places";
import type { DirectorSceneScript } from "./types";

const person = (id: string, over: object = {}) => ({ id, name: id, base: "male_adult", face: "face_calm", pose: "pose_sitting", facing: "right", slot: "center", ...over });
const scene = (dialogue: string, actors: object[], over: object = {}): DirectorSceneScript => {
  const { normalized } = validateDirectorScript({ scene_id: "s1", duration_sec: 10, theme: "vehicle_interior", place: "car", lighting: { sky_preset: "foggy_night" }, environment_items: [], actors, dialogue, ...over } as never);
  return normalized!;
};
const seats = (s: DirectorSceneScript): Record<string, CarSpot> => Object.fromEntries(seatCar(s).riders.map((r) => [r.actor.id, r.spot]));
const minh = person("Minh", { pose: "pose_driving_car" });
const lan = person("Lan", { base: "female_adult" });
const ghost = person("ma", { name: "Hồn ma", base: "ghost_wraith" });

// Xếp chỗ
assert.deepEqual(seats(scene("Đường vắng.", [minh, lan])), { Minh: "driver", Lan: "front" });
assert.deepEqual(seats(scene("Đường vắng.", [lan, minh, ghost])), { Minh: "driver", Lan: "front", ma: "back_middle" }, "người lái theo dáng, hồn ma ra ghế sau");
assert.equal(seats(scene("Lan ngồi ở ghế sau, không nói gì.", [minh, lan])).Lan, "back_right");
assert.equal(seats(scene("Đường vắng.", [minh, person("a", { car_seat: "back_left" }), person("b", { car_seat: "back_left" })])).b, "front", "hai người ghi chung ghế thì người sau tìm chỗ khác");
assert.deepEqual(seats(scene("Đường vắng.", [lan], { car: { kind: "taxi" } })), { Lan: "back_right", car_driver: "driver" }, "khách taxi ngồi sau, tài xế tự có");
assert.deepEqual(seats(scene("Đường vắng.", [lan], { car: { kind: "taxi", driverless: true } })), { Lan: "back_right" });
assert.equal(seats(scene("Một cô gái đứng giữa đường.", [minh, person("co", { name: "Cô gái", base: "female_adult", pose: "pose_standing" })])).co, "road");
{
  const s = scene("Tôi ngồi ở ghế sau, nhìn ra cửa.", [person("toi", { name: "Nam" }), person("tx", { name: "Bác tài" })]);
  assert.deepEqual(seats({ ...s, narrator_id: "toi" }), { toi: "back_right", tx: "driver" });
}

// Lời kể nhắc người ở ghế sau mà JSON không có ai
{
  const s = scene("Anh nhìn lên gương chiếu hậu. Ở ghế sau, một người phụ nữ tóc dài đang ngồi im.", [minh]);
  const shadow = seatCar(s).riders.find((r) => r.actor.id === "car_shadow")!;
  assert.equal(shadow.spot, "back_middle");
  assert.equal(shadow.actor.base, "female_adult");
  assert.ok(shadow.from > 2 && shadow.from < 6, `bóng người hiện đúng lúc được nhắc, đang là ${shadow.from}`);
  assert.equal(carNotes(s).length, 1);
}
assert.ok(seatCar(scene("Ghế sau trống không, nhưng trong gương lại có một người đang ngồi.", [minh])).riders.some((r) => r.extra));
assert.ok(seatCar(scene("Một cái xác nằm trên băng ghế sau.", [minh])).riders.some((r) => r.extra && r.lying), "xác thì nằm");
for (const quiet of ["Anh quay lại, ghế sau trống không.", "Ghế sau không có ai.", "Anh ném cái túi ra ghế sau.", "Tôi nhìn ghế sau rồi lái tiếp.", "Không một ai ngồi ở ghế sau."])
  assert.ok(!seatCar(scene(quiet, [minh])).riders.some((r) => r.extra), quiet);
assert.ok(!seatCar(scene("Có người ngồi ở ghế sau.", [minh, ghost])).riders.some((r) => r.extra), "đã có người thật ngồi đó thì không thêm");
assert.equal(seats(scene("Một người đàn ông ngồi ở ghế sau.", [minh, person("la", { name: "Người lạ" })])).la, "back_right");

// Tình huống đọc từ lời kể
const kinds = (t: string) => seatCar(scene(t, [minh])).events.map((e) => e.do);
assert.deepEqual(kinds("Đèn pha của chiếc xe phía sau cứ bám theo."), ["tailing"]);
assert.deepEqual(kinds("Anh đạp phanh gấp. Rồi xe chết máy."), ["brake", "stall"]);
assert.deepEqual(kinds("Trên kính hiện ra những dấu bàn tay."), ["handprints"]);
assert.deepEqual(kinds("Xe vẫn không nổ máy được."), []);
assert.deepEqual(seatCar(scene("Xe chết máy.", [minh], { car: { events: [] } })).events, [], "ghi events rỗng là cố ý không có gì");
assert.equal(seatCar(scene("Chiếc xe đỗ bên lề đường.", [minh])).moving, false);
assert.equal(seatCar(scene("Ghế lái trống trơn, vô lăng tự xoay.", [lan])).driverless, true);
assert.equal(seats(scene("Ghế lái trống trơn, vô lăng tự xoay.", [lan])).Lan, "front");

// Xe chạy, phanh thì đứng lại
{
  const car = seatCar(scene("Đường vắng.", [minh], { car: { events: [{ do: "brake", atSec: 4 }, { do: "oncoming", atSec: 1 }] } }));
  assert.ok(Math.abs(rideAt(car, 3).distance - 3) < 0.05);
  assert.equal(rideAt(car, 6).speed, 0);
  assert.ok(Math.abs(rideAt(car, 9).distance - rideAt(car, 6).distance) < 1e-6);
  assert.ok(rideAt(car, 4.4).jolt > 0.8, "người chúi tới");
  assert.ok(carEventAt(car, "oncoming", 2) > 0.9 && carEventAt(car, "oncoming", 6) === 0, "xe ngược chiều chỉ lướt qua");
}

// Góc nhìn
{
  const s = scene("Đường vắng.", [minh, ghost], { camera: { keyframes: [
    { startTimeSec: 0, shot: "wide" }, { startTimeSec: 3, shot: "close_up", target_actor_id: "ma", transition: "smooth", car_view: "mirror" }, { startTimeSec: 6, shot: "hands", target_actor_id: "Minh" },
  ] } });
  const { shots, camera } = carCamera(seatCar(s), s.camera);
  assert.deepEqual(shots.map((x) => x.view), ["front", "mirror", "side"]);
  assert.equal(camera.keyframes![1].transition, "cut", "đổi góc nhìn thì cắt, không lướt");
  assert.equal(carViewAt(shots, 4), "mirror");
  assert.ok(camera.keyframes!.every((k) => k.zoom! >= 1 && k.target_point));
}
assert.equal(carCamera(seatCar(scene("Đường vắng.", [minh], { car: { view: "road" } })), undefined).shots[0].view, "road");
{
  const s = scene("Anh lái xe về nhà. Anh liếc lên gương chiếu hậu.", [minh, ghost], { camera: { keyframes: [{ startTimeSec: 0, shot: "wide" }, { startTimeSec: 2.5, shot: "close_up", target_actor_id: "Minh" }] } });
  assert.equal(carCamera(seatCar(s), s.camera).shots[1].view, "mirror", "nhắc gương thì quay gương");
}

// Nhận ra ô tô, và không đụng tới xe buýt
const place = (dialogue: string, over: object = {}) => dressFilm([scene(dialogue, [minh], { place: undefined, ...over })])[0].place;
assert.equal(place("Chiếc xe hơi lao đi trong đêm."), "car");
assert.equal(place("Chuyến xe buýt cuối, một người ngồi ghế sau."), "vehicle");
assert.equal(place("Đêm đã khuya."), "vehicle");
assert.equal(place("Anh bước ra khỏi xe hơi.", { theme: "modern_indoor" }), "living_room");
assert.equal(placeOf(scene("", [], { place: "car" })), "car");
{
  const { warnings, normalized } = validateDirectorScript({ scene_id: "s", duration_sec: 6, theme: "vehicle_interior", place: "car", lighting: {}, environment_items: [], actors: [minh], dialogue: "Anh thấy dấu tay trên kính.", car: { view: "tren_troi", events: [{ do: "handprints", onWords: "dấu tay" }, { do: "bay", atSec: 1 }] } } as never);
  assert.ok(warnings.some((w) => w.includes("tren_troi")) && warnings.some((w) => w.includes("bay")));
  assert.ok(normalized!.car!.events![0].atSec > 0.5, "onWords canh theo lời kể");
}
{
  // Ví dụ trong skill 4 đi đúng đường nhập ở bước 1, không mất trường nào
  const skill = fs.readFileSync(new URL("../../skill/4. Đạo diễn chia cảnh.txt", import.meta.url), "utf8");
  const [raw] = rawScenesOf(readGeminiReply(skill.slice(skill.indexOf("#### Trong ô tô")).match(/```json[\s\S]*?```/)![0]).values) as Record<string, unknown>[];
  const read = validateDirectorScript({ ...raw, scene_id: "s", duration_sec: 6 } as never);
  assert.deepEqual(read.warnings, []);
  const [s] = fillFilm(repairFilm(dressFilm([read.normalized!])).scenes).scenes;
  assert.deepEqual([s.place, s.car!.scenery, s.actors.map((a) => a.car_seat), s.camera!.keyframes!.map((k) => k.car_view)], ["car", "forest", ["driver", "back_middle"], ["front", "mirror", "front"]]);
  // Cảnh bị kéo dài cho đủ lời đọc thì cú phanh cũng dời theo, dù kéo ở bước nào
  const brake = (x: DirectorSceneScript) => x.car!.events![0].atSec / x.duration_sec!;
  assert.ok(s.duration_sec! > 6 && brake(s) > 0.7, "phanh dời theo khi tự sửa giờ");
  assert.ok(Math.abs(brake(rescaleSceneToVoiceDuration(s, 25)) - brake(s)) < 0.02, "phanh dời theo giọng đọc");
  assert.ok(setSceneDuration(s, 4).car!.events![0].atSec < 4, "rút ngắn cảnh thì tình huống vẫn nằm trong cảnh");
}
{
  const loose = (over: object) => validateDirectorScript({ scene_id: "s", duration_sec: 6, theme: "vehicle_interior", lighting: {}, environment_items: [], actors: [{ ...minh, car_seat: "driver" }], dialogue: "Đêm khuya.", ...over } as never);
  assert.equal(loose({}).normalized!.place, "car", "có car_seat mà quên place");
  assert.equal(loose({ place: "taxi", theme: "car" }).normalized!.theme, "vehicle_interior");
  assert.equal(loose({ place: "vehicle", environment_items: [{ asset_id: "bus_interior", slot: "mid_right" }] }).normalized!.place, "vehicle", "có buồng lái xe buýt thì vẫn là xe buýt");
  assert.equal(loose({ actors: [{ ...lan, car_seat: "rear_right" }] }).normalized!.actors[0].car_seat, "back_right");
  assert.ok(loose({ place: "car", actors: [{ ...lan, car_seat: "noc_xe" }] }).warnings.some((w) => w.includes("noc_xe")));
  assert.equal(loose({ camera: { shot: "wide", car_view: "mirror" } }).normalized!.car!.view, "mirror");
}
console.log("car: ok");
