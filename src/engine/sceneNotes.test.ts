import assert from "node:assert/strict";
import { validateDirectorScript } from "./layoutRouter";
import { setSceneDuration } from "./sceneEdits";
import { splitScene } from "./splitScene";

/** Chữ trên hình: đọc đúng từ JSON, hiện đúng lúc đọc tới chữ, cắt cảnh thì không mất */
const raw = {
  scene_id: "chu_tren_hinh", duration_sec: 10, theme: "thatched_house_interior", dialogue: "Tôi cầm tờ giấy lên đọc, rồi mới nhớ ra bà tôi không biết chữ.",
  lighting: { sky_preset: "dim_indoor_night" }, environment_items: [], details: [], actors: [],
  notes: [
    { kind: "paper", text: "Việc đêm giao thừa", atSec: 0, lines: ["Quét vôi.", "Hạ nêu."], side: "right" },
    { kind: "shout", text: "KHÔNG BIẾT CHỮ", onWords: "không biết chữ" },
    { kind: "bay", text: "sai kiểu" },
    { kind: "time", text: "  " },
  ],
};
const { normalized, warnings } = validateDirectorScript(raw);
const scene = normalized!;
assert.equal(scene.notes?.length, 2, "chỉ giữ hai chữ ghi đúng");
assert.equal(warnings.filter((w: string) => w.includes("Chữ trên hình")).length, 2, "báo hai chữ ghi sai");
assert.ok(scene.notes![1].atSec > 3, "hiện lúc đọc tới chữ");
assert.equal(validateDirectorScript(scene).normalized!.notes![1].atSec, scene.notes![1].atSec, "đọc lại lần nữa vẫn y nguyên");

const [a, b] = splitScene(scene, 3, 6, "sau")!;
assert.equal(a.notes?.length, 1);
assert.deepEqual(b.notes!.map((n) => n.kind), ["paper", "shout"], "tờ giấy còn đó ở nửa sau");
assert.equal(b.notes![0].written, true, "không viết lại dòng đã viết");
assert.ok(Math.abs(b.notes![1].atSec - (scene.notes![1].atSec - 3)) < 0.02);
assert.ok(setSceneDuration(scene, 3).notes!.every((n) => n.atSec <= 2.7), "cảnh ngắn lại thì chữ vẫn nằm trong cảnh");
