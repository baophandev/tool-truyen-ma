import { placeSkull } from "./actorPose";

/**
 * Đầu quay, cúi, ngửa kiểu gì thì khớp cổ cũng phải nằm đúng một chỗ trong hộp sọ, không thì đầu lìa khỏi cổ.
 */
let failed = 0;
const ok = (cond: unknown, name: string) => { if (!cond) { failed++; if (failed < 15) console.error("HỎNG:", name); } };
const near = (a: number, b: number) => Math.abs(a - b) < 0.001;

let cases = 0;
for (const scale of [1, 1.42]) for (let lean = -90; lean <= 90; lean += 10) for (let nod = -40; nod <= 40; nod += 10) for (let turn = -10; turn <= 10; turn++) {
  cases++;
  const s = placeSkull({ head: { x: 50, y: -300 }, headDeg: lean + nod }, scale, nod, turn / 10);
  // Đưa khớp cổ về toạ độ riêng của đầu, đúng như khi vẽ
  const r = (-s.deg * Math.PI) / 180;
  const dx = s.joint.x - s.at.x;
  const dy = s.joint.y - s.at.y;
  ok(near((dx * Math.cos(r) - dy * Math.sin(r)) / (scale * s.flip), -15) && near((dx * Math.sin(r) + dy * Math.cos(r)) / scale, 18), `khớp cổ lệch: ngả ${lean} cúi ${nod} quay ${turn / 10}`);
}

const still = placeSkull({ head: { x: 50, y: -300 }, headDeg: 12 }, 1, 0, 1);
ok(near(still.at.x, 50) && near(still.at.y, -300), "nhìn thẳng, không cúi thì đầu ở đúng chỗ cũ");
ok(placeSkull({ head: { x: 0, y: 0 }, headDeg: -90 }, 1, 0, -1).flip > 0, "nằm ngửa ngoái lại không được úp mặt xuống sàn");

if (failed) { console.error(`${failed} chỗ hỏng`); process.exit(1); }
console.log(`skull: đạt (${cases} tư thế)`);
