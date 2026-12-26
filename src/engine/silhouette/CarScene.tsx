import React from "react";
import { CAR_PLACES, carEventAt, FRONT_WHEEL, rideAt, type Car, type CarRide, type CarRider } from "../car";
import { evaluateActorAtTime } from "../motionUtils";
import type { CarSceneryId, CarViewId, DirectorLightingConfig, FilmToneId } from "../types";
import { SEAT_BACK, SEAT_CUSHION } from "./CabinSeats";
import { blob, ribbon, seededRandom, smoothstep } from "./geometry";
import { SeatedFigure } from "./SeatedFigure";
import { headProfile } from "./expression";
import { HAIR, SilhouetteCharacter } from "./SilhouetteCharacter";
import { getHairStyle } from "./wardrobe";
import { CLOTH_RED, flashAt, getPalette, INK, LAMP, LAMP_CORE, mix, type SilhouettePalette } from "./style";

/**
 * TRONG Ô TÔ, vẽ trọn khung hình cho từng góc nhìn. Ai ngồi đâu, xe chạy hay dừng đã tính sẵn ở car.ts.
 * Mỗi góc vẽ rộng hơn khung hình một chút để máy rung hay lia không lộ mép.
 */
const f = (v: number) => v.toFixed(1);
const RAIN = ["heavy_rain", "storm_thunder", "blood_rain"];

interface Look {
  car: Car;
  p: SilhouettePalette;
  t: number;
  ride: CarRide;
  rain: boolean;
  /** Sương ngoài đường, 0 tới 1 */
  mist: number;
  /** 0 sáng như thường, 1 tối hẳn */
  dark: number;
  dome: number;
  opacityOf: (r: CarRider) => number;
  wrap: (r: CarRider, node: React.ReactNode) => React.ReactNode;
}

/** ---------- Đường chạy ngoài kính ---------- */

const TREE: Record<CarSceneryId, string[]> = {
  country: [
    "M-7,0L-5,-120C-60,-118 -92,-160 -74,-206C-92,-254 -40,-300 -4,-290C40,-306 88,-262 74,-214C96,-164 56,-118 7,-120L9,0Z",
    "M-5,0L-3,-190C-30,-168 -62,-160 -84,-130C-78,-176 -46,-206 -12,-210C-44,-226 -74,-222 -98,-196C-84,-240 -42,-252 -4,-226C0,-262 34,-276 70,-252C44,-250 22,-236 10,-214C46,-222 78,-204 90,-164C64,-186 36,-192 8,-188L9,0Z",
    "M-60,0C-84,-46 -52,-92 -14,-84C10,-112 66,-92 66,-48C84,-30 76,-8 66,0Z",
  ],
  forest: [
    "M-9,0L-8,-70L-74,-60L-30,-140L-58,-134L-20,-214L-40,-210L0,-330L40,-210L20,-214L58,-134L30,-140L74,-60L8,-70L9,0Z",
    "M-10,0L-6,-330L-46,-392L0,-360L10,-430L16,-356L60,-400L14,-318L12,0Z",
    "M-12,0L-9,-150C-84,-140 -112,-220 -76,-262C-96,-330 -30,-384 4,-360C52,-388 106,-324 84,-262C112,-214 80,-142 10,-150L13,0Z",
  ],
  mountain: [
    "M-9,0L-8,-60L-60,-50L-24,-126L-46,-122L0,-250L46,-122L24,-126L60,-50L8,-60L9,0Z",
    "M-130,0L-104,-90L-60,-120L-34,-210L20,-240L62,-170L104,-140L138,0Z",
    "M-50,0C-70,-40 -40,-74 -8,-66C20,-86 60,-66 58,-30L62,0Z",
  ],
  city: [
    "M-90,0V-330H-40V-372H34V-330H90V0Z",
    "M-74,0V-440H74V0Z",
    "M-110,0V-210H-20V-262H110V0Z",
  ],
};
const PANES = [[-62, -290], [-20, -290], [24, -240], [-62, -190], [40, -170], [-8, -130], [-58, -90], [30, -84]];

/**
 * Con đường chạy thẳng về điểm tụ. `ahead`: nhìn về phía trước thì cảnh vật lao tới, nhìn qua kính sau thì cảnh vật lùi xa.
 * Người gọi tự cắt theo khung kính.
 */
const Road: React.FC<Look & { x: number; y: number; size: number; ahead: boolean }> = ({ car, p, t, ride, mist, x, y, size, ahead }) => {
  const DEEP = 22;
  const COUNT = 26;
  const run = ride.distance * 5.4 * (ahead ? -1 : 1);
  const wrapZ = (v: number) => ((v % DEEP) + DEEP) % DEEP + 0.55;
  const day = p.orb === null && /^#[C-F]/.test(p.skyBottom);
  const things = Array.from({ length: COUNT }, (_, i) => {
    const r = seededRandom(`road-${car.scenery}-${i}`);
    const z = wrapZ((i / COUNT) * DEEP + r() * 0.5 + run);
    const s = size / z;
    const side = i % 2 ? 1 : -1;
    const wide = car.scenery === "city" ? 1.75 : 1.5;
    return { i, z, s, side, x: x + side * s * (wide + r() * 1.5), kind: Math.floor(r() * 3), tall: 0.8 + r() * 0.55, seed: r() };
  }).sort((a, b) => b.z - a.z);
  const lampGap = car.scenery === "city" ? 5.5 : 11;
  const lamps = Array.from({ length: Math.floor(DEEP / lampGap) }, (_, i) => {
    const z = wrapZ(i * lampGap + run);
    return { i, z, s: size / z, side: i % 2 ? 1 : -1 };
  }).sort((a, b) => b.z - a.z);
  const dashes = Array.from({ length: 11 }, (_, i) => wrapZ(i * 2 + run));
  const fade = (z: number) => Math.min(1, Math.max(0, (z - 1) / 15));
  const beam = ahead ? ride.power : 0;
  return (
    <g>
      <rect x={x - 1600} y={y - 1200} width="3200" height="1204" fill={p.skyBottom} />
      <rect x={x - 1600} y={y - 900} width="3200" height="904" fill="url(#sil-sky)" />
      {p.orb && <circle cx={x + size * 1.15} cy={y - size * 0.72} r={size * 0.42} fill="url(#sil-orb)" />}
      {p.orb && <circle cx={x + size * 1.15} cy={y - size * 0.72} r={size * 0.085} fill={p.orb} opacity="0.9" />}
      {/* Dải cây, dãy nhà, rặng núi ở chân trời */}
      <path
        d={car.scenery === "mountain"
          ? `M${x - 1600},${y + 6}L${x - 900},${y - size * 0.5}L${x - 520},${y - size * 0.22}L${x - 260},${y - size * 0.62}L${x},${y - size * 0.18}L${x + 300},${y - size * 0.5}L${x + 700},${y - size * 0.2}L${x + 1600},${y - size * 0.6}V${y + 6}Z`
          : car.scenery === "city"
            ? `M${x - 1600},${y + 6}${Array.from({ length: 40 }, (_, i) => { const h = 0.1 + ((i * 7919) % 13) / 34; return `V${f(y - size * h)}H${x - 1600 + (i + 1) * 80}`; }).join("")}V${y + 6}Z`
            : `M${x - 1600},${y + 6}${Array.from({ length: 33 }, (_, i) => `Q${x - 1650 + i * 100},${f(y - size * (0.09 + ((i * 31) % 7) / 60))} ${x - 1600 + i * 100},${f(y - size * 0.05)}`).join("")}V${y + 6}Z`}
        fill={mix(p.far, p.haze, 0.12)}
      />
      <rect x={x - 1600} y={y - size * 0.3} width="3200" height={size * 0.32} fill="url(#sil-haze)" opacity="0.7" />
      <rect x={x - 1600} y={y} width="3200" height="1500" fill={mix(p.groundTop, INK, 0.25)} />
      <path d={`M${x - size * 0.06},${y}L${x - size * 5.6},${y + size * 5}H${x + size * 5.6}L${x + size * 0.06},${y}Z`} fill={mix(p.groundTop, p.mid, 0.45)} />
      {([-1, 1] as const).map((s) => <path key={s} d={`M${x + s * size * 0.045},${y}L${x + s * size * 4.6},${y + size * 5}h${s * -size * 0.14}Z`} fill={p.haze} opacity="0.35" />)}
      {dashes.map((z, i) => {
        const at = (d: number) => ({ y: y + size / d, w: (size / d) * 0.045 });
        const [a, b] = [at(z + 0.9), at(z)];
        return <path key={i} d={`M${f(x - a.w)},${f(a.y)}H${f(x + a.w)}L${f(x + b.w)},${f(b.y)}H${f(x - b.w)}Z`} fill={p.haze} opacity={f(0.75 - 0.5 * fade(z))} />;
      })}
      {beam > 0 && !day && (
        <g opacity={beam}>
          <path d={`M${x - size * 0.16},${y + size * 0.05}L${x - size * 2.3},${y + size * 1.7}H${x + size * 2.3}L${x + size * 0.16},${y + size * 0.05}Z`} fill={LAMP_CORE} opacity="0.16" filter="url(#sil-blur-near)" />
          <ellipse cx={x} cy={y + size * 0.42} rx={size * 0.95} ry={size * 0.36} fill="url(#sil-glow)" opacity="0.85" />
        </g>
      )}
      {lamps.map(({ i, z, s, side }) => {
        const px = x + side * s * 1.28;
        const py = y + s;
        const top = py - s * 2.05;
        return (
          <g key={`l${i}`} opacity={f(1 - fade(z) * 0.4)}>
            <path d={ribbon([[px, py, s * 0.022], [px, top, s * 0.016], [px - side * s * 0.34, top - s * 0.05, s * 0.014]])} fill={mix(INK, p.far, fade(z))} />
            {!day && <circle cx={px - side * s * 0.36} cy={top - s * 0.02} r={s * 0.5} fill="url(#sil-glow)" />}
            {!day && <ellipse cx={px - side * s * 0.36} cy={top - s * 0.02} rx={s * 0.055} ry={s * 0.022} fill={LAMP_CORE} />}
          </g>
        );
      })}
      {things.map((o) => {
        const c = mix(mix(p.mid, INK, 0.62), p.far, fade(o.z));
        const k = (o.s * o.tall) / 165;
        return (
          <g key={o.i} transform={`translate(${f(o.x)},${f(y + o.s * 1.02)}) scale(${k.toFixed(3)})`}>
            <path d={TREE[car.scenery][o.kind]} fill={c} />
            {car.scenery === "city" && !day && PANES.map(([a, b], n) => (o.seed * 97 + n * 31) % 7 < 2.6 && <rect key={n} x={a} y={b} width="22" height="26" fill={LAMP} opacity="0.75" />)}
          </g>
        );
      })}
      {car.scenery === "mountain" && ([1] as const).map((s) => (
        <path key={s} d={`M${x + s * size * 0.06},${y - 1}L${x + s * size * 5.4},${y + size * 3.4}v${-size * 0.34}L${x + s * size * 0.06},${y - 4}Z`} fill={mix(p.haze, INK, 0.35)} opacity="0.8" />
      ))}
      {mist > 0.05 && [0, 1, 2, 3].map((i) => <ellipse key={`m${i}`} cx={x + Math.sin(t * 0.3 + i * 1.9) * size * 0.5 + (i - 1.5) * size * 0.9} cy={y + size * (0.02 + i * 0.09)} rx={size * 1.3} ry={size * 0.16} fill={p.haze} opacity={f(mist * 0.4)} filter="url(#sil-blur-near)" />)}
      {!ahead && ride.power > 0 && !day && <ellipse cx={x} cy={y + size * 1.15} rx={size * 1.5} ry={size * 0.6} fill="#E0382C" opacity={0.2 + (ride.jolt > 0.05 ? 0.3 : 0)} filter="url(#sil-blur-near)" />}
    </g>
  );
};

/** Hai ngọn đèn pha với quầng sáng, nhìn từ xa thấy trước cả thân xe */
const Lamps: React.FC<{ x: number; y: number; gap: number; k: number }> = ({ x, y, gap, k }) => (
  <g opacity={f(Math.min(1, k * 1.4))}>
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${f(x + (s * gap) / 2)},${f(y)})`}>
        <circle r={gap * 1.5} fill="url(#sil-glow)" />
        <circle r={gap * 0.75} fill="url(#sil-glow-cold)" />
        <circle r={gap * 0.13} fill="#FFFBEA" />
      </g>
    ))}
  </g>
);

const tailGap = (car: Car, t: number, base: number) => base * (1 + 0.35 * Math.sin(t * 0.7) * carEventAt(car, "tailing", t)) * (0.55 + 0.45 * carEventAt(car, "tailing", t));

/** ---------- Những thứ nằm trên mặt kính ---------- */

const PALM = "M-22,34C-34,18 -32,-4 -20,-12C-6,-18 12,-18 22,-10C32,2 30,24 18,36C6,44 -12,44 -22,34Z";
const FINGERS = [[-24, -14, -38, -52], [-9, -20, -14, -70], [8, -20, 12, -72], [23, -12, 36, -54], [-30, 14, -58, -6]];
const HandPrint: React.FC<{ x: number; y: number; k: number; deg: number; color: string; mirror?: boolean; o: number }> = ({ x, y, k, deg, color, mirror, o }) => (
  <g transform={`translate(${x},${y}) rotate(${deg}) scale(${mirror ? -k : k},${k})`} fill={color} opacity={f(o)}>
    <path d={PALM} opacity="0.75" />
    {FINGERS.map(([a, b, c, d], i) => <path key={i} d={ribbon([[a, b, 5.5], [(a + c) / 2, (b + d) / 2, 5.8], [c, d, 7]])} />)}
    {/* Vệt nước chảy xuống từ gan bàn tay */}
    <path d={ribbon([[-8, 40, 2.6], [-10, 76, 1.8], [-9, 104, 2.4]]) + ribbon([[12, 38, 2.2], [13, 62, 2]])} opacity="0.6" />
  </g>
);

interface Pane { x: number; y: number; w: number; h: number }
/** Mưa, hơi nước, dấu tay trên một tấm kính */
const Glass: React.FC<Look & { pane: Pane; wipers?: { x: number; y: number; len: number; rest: number }[]; id: string }> = ({ car, p, t, ride, rain, pane, wipers, id }) => {
  const r = seededRandom(`glass-${id}`);
  const fog = carEventAt(car, "fogged", t);
  const hands = carEventAt(car, "handprints", t);
  const area = (pane.w * pane.h) / 700000;
  // Cần gạt đi rồi về trong 1,5 giây
  const wipe = (1 - Math.cos((t / 1.5) * Math.PI * 2)) / 2;
  const wiping = rain && wipers && ride.power > 0.5;
  return (
    <g pointerEvents="none">
      {rain && Array.from({ length: Math.round(70 * area) }, (_, i) => {
        const [a, b, c, d] = [r(), r(), r(), r()];
        const slide = i % 4 === 0 ? ((t * (0.12 + c * 0.2) + d) % 1) : 0;
        const y = pane.y + ((b + slide) % 1) * pane.h;
        const size = 2.2 + c * 4.4;
        return (
          <g key={i} transform={`translate(${f(pane.x + a * pane.w)},${f(y)})`}>
            {slide > 0 && <path d={`M-1.4,0V${f(-40 - 60 * d)}H1.4V0Z`} fill={p.haze} opacity="0.2" />}
            <ellipse rx={f(size * 0.8)} ry={f(size)} fill={p.haze} opacity="0.34" />
            <circle cx={f(-size * 0.25)} cy={f(-size * 0.35)} r={f(size * 0.3)} fill="#F4F8F6" opacity="0.7" />
          </g>
        );
      })}
      {fog > 0 && <rect x={pane.x} y={pane.y} width={pane.w} height={pane.h} fill={mix(p.haze, "#DCE6E6", 0.35)} opacity={f(fog * 0.4)} />}
      {hands > 0 && [[0.3, 0.42, 1.25, -12, 0], [0.62, 0.34, 1.2, 14, 1], [0.44, 0.7, 1, -4, 0], [0.76, 0.66, 1.1, 22, 1], [0.16, 0.7, 0.95, -20, 0]].map(([a, b, k, deg, m], i) => {
        // Từng dấu một hiện ra, như có ai đang áp tay vào kính
        const on = smoothstep((carHandsSince(car, t) - i * 0.45) / 0.18) * hands;
        return on > 0 && <HandPrint key={i} x={pane.x + a * pane.w} y={pane.y + b * pane.h} k={k * Math.min(1, pane.h / 480)} deg={deg} mirror={m === 1} color={fog > 0.2 ? mix(p.groundBottom, INK, 0.3) : "#DCE8E6"} o={on * (fog > 0.2 ? 0.7 : 0.5)} />;
      })}
      {wipers?.map((w, i) => {
        const deg = wiping ? w.rest + wipe * 82 : w.rest;
        return <path key={i} transform={`translate(${w.x},${w.y}) rotate(${f(deg)})`} d={ribbon([[0, 0, 7], [-w.len * 0.4, -5, 5], [-w.len, 0, 3.4]])} fill={INK} />;
      })}
    </g>
  );
};
const carHandsSince = (car: Car, t: number) => { const e = car.events.find((x) => x.do === "handprints"); return e ? (e.atSec <= 0.05 ? 9 : t - e.atSec) : -1; };

/** Ánh sáng trong xe đổi theo tình huống: đèn cảnh sát, xe ngược chiều, đèn đường vút qua, đèn trần */
const Wash: React.FC<Look & { clip: string; box: Pane }> = ({ car, p, t, ride, dome, clip, box }) => {
  const police = carEventAt(car, "police", t);
  // Hai màu thay nhau mỗi 0,55 giây, đủ chậm để không gây chói
  const beat = Math.sin((t / 1.1) * Math.PI * 2);
  const coming = carEventAt(car, "oncoming", t);
  const since = car.events.find((e) => e.do === "oncoming");
  const u = since ? (t - since.atSec) / (since.lastsSec ?? 2.6) : 0;
  const gap = car.scenery === "city" ? 0.62 : 0.3;
  const pass = ((ride.distance * gap + 0.35) % 1);
  const lamp = ride.speed > 0.05 ? Math.exp(-(((pass - 0.5) / 0.16) ** 2)) : 0;
  const night = !/^#[C-F]/.test(p.skyBottom);
  return (
    <g clipPath={`url(#${clip})`} pointerEvents="none" style={{ mixBlendMode: "screen" }}>
      {night && <ellipse cx={f(box.x + box.w * (1.3 - pass * 1.6))} cy={box.y + box.h * 0.3} rx={box.w * 0.42} ry={box.h * 1.1} fill="url(#sil-glow)" opacity={f(lamp * 0.42)} />}
      {coming > 0 && <ellipse cx={f(box.x + box.w * (0.25 + u * 0.8))} cy={box.y + box.h * 0.42} rx={box.w * 0.8} ry={box.h * 1.3} fill="url(#sil-glow)" opacity={f(coming)} />}
      {police > 0 && ["#E3372C", "#2F7BE6"].map((c, i) => (
        <g key={c} opacity={f(police * Math.max(0, i ? -beat : beat))}>
          <radialGradient id={`${clip}-police-${i}`}><stop offset="0" stopColor={c} stopOpacity="0.6" /><stop offset="0.5" stopColor={c} stopOpacity="0.24" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
          <ellipse cx={box.x + box.w * (i ? 0.92 : 0.08)} cy={box.y + box.h * 0.45} rx={box.w * 0.85} ry={box.h * 1.2} fill={`url(#${clip}-police-${i})`} />
        </g>
      ))}
      {dome > 0 && <ellipse cx={box.x + box.w / 2} cy={box.y} rx={box.w * 0.62} ry={box.h * 1.1} fill="url(#sil-glow)" opacity={f(dome * 0.75)} />}
    </g>
  );
};

/** Bùa treo gương: đung đưa theo xe, hất tới khi phanh */
const Charm: React.FC<Look & { x: number; y: number; k: number }> = ({ ride, t, x, y, k }) => {
  const deg = Math.sin(t * 2.1) * (2 + 5 * ride.speed) + Math.sin(t * 3.7) * 2 * ride.speed + ride.jolt * 26;
  return (
    <g transform={`translate(${x},${y}) rotate(${f(deg)}) scale(${k})`}>
      <path d="M-1.4,0H1.4V52H-1.4Z" fill={INK} />
      <path d="M-15,50H15V92L0,100L-15,92Z" fill={CLOTH_RED} />
      <path d="M-9,60H9M-9,70H9M-6,80H6" stroke={LAMP} strokeWidth="2" opacity="0.7" />
      <path d="M-5,98L-8,136M0,100V142M5,98L8,136" stroke={CLOTH_RED} strokeWidth="3" />
    </g>
  );
};

/** ---------- Người trong xe ---------- */

const isBack = (r: CarRider) => r.spot.startsWith("back");
const speakingAt = (r: CarRider, t: number) => r.actor.speaks?.some((s) => t >= s.atSec - 0.15 && t < s.atSec + s.lastsSec + 0.2);

/** Quay mặt về phía người đang nói, hoặc về phía người được chỉ định trong "look_at" */
function turnOf(car: Car, me: CarRider, view: CarViewId, t: number): number {
  const at = (r: CarRider) => CAR_PLACES[view][r.spot]?.x ?? 960;
  const toward = (r: CarRider | undefined): number => (!r || r === me ? 0 : Math.max(-1, Math.min(1, (at(r) - at(me)) / 260)));
  // Trượt qua nhiều thời điểm gần nhau để đầu quay từ từ
  let sum = 0;
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const u = t - i * 0.07;
    const look = me.actor.actions?.filter((a) => a.do === "look_at" && a.on && a.atSec <= u && u < a.atSec + (a.lastsSec ?? 2.5)).pop();
    const target = car.riders.find((r) => r.actor.id === look?.on) ?? car.riders.find((r) => r !== me && speakingAt(r, u));
    const k = look ? 1 : me.spot === "driver" ? 0.45 : 0.8;
    sum += toward(target) * k;
  }
  return sum / steps;
}

const Lying: React.FC<Look & { r: CarRider; x: number; y: number; k: number; ink: string }> = ({ car, r, t, x, y, k }) => (
  <g transform={`translate(${x},${y}) scale(${(k / 0.46).toFixed(3)})`}>
    <SilhouetteCharacter actor={{ ...r.actor, pose: "pose_lying_ground", facing: "right", offsetX: 0, opacity: 1 }} state={{ pose: "pose_lying_ground", facing: "right" }} time={t} duration={car.duration} faceDetail={0.9} rimFilter="sil-rim-left" />
  </g>
);

const People: React.FC<Look & { view: CarViewId; from: "face" | "back"; rows: (r: CarRider) => boolean; ink: string; lit: number }> = (props) => {
  const { car, t, ride, view, from, rows, ink, lit, dark, dome, p, wrap, opacityOf } = props;
  const list = car.riders.filter((r) => rows(r) && CAR_PLACES[view][r.spot]);
  return (
    <>
      {list.map((r) => {
        const at = CAR_PLACES[view][r.spot]!;
        const bump = ride.speed * (Math.sin(t * 7.3 + at.x) * 0.8 + Math.sin(t * 2.9 + at.x) * 1.6);
        if (r.lying) return wrap(r, <g key={r.actor.id} opacity={opacityOf(r)}><Lying {...props} r={r} x={view === "mirror" ? 960 : 1010} y={view === "mirror" ? 760 : 655} k={at.k * (view === "mirror" ? 0.98 : 0.86)} ink={ink} /></g>);
        const own = r.extra && r.actor.id === "car_driver" ? 0.35 : 1;
        const light = Math.max(0, Math.min(1, lit * (0.25 + 0.75 * ride.power) * (1 - dark * 0.7) + dome * 0.5));
        const wheel = r.spot === "driver" && from === "face" ? steer(t, ride, at.x, at.y) : r.spot === "driver" ? { left: { x: -168, y: 10 }, right: { x: 168, y: 10 } } : undefined;
        return wrap(r, (
          <g key={r.actor.id} transform={`translate(${at.x},${f(at.y + bump)}) scale(${at.k})`} opacity={opacityOf(r)}>
            <SeatedFigure
              actor={{ ...r.actor, opacity: 1 }} time={t} duration={car.duration} from={from}
              turn={turnOf(car, r, view, t)} backTurn={(at.x > 960 ? -1 : 1) as 1 | -1}
              jolt={ride.jolt * (isBack(r) ? 0.7 : 1)} wheel={wheel && { left: { x: wheel.left.x / at.k, y: wheel.left.y / at.k }, right: { x: wheel.right.x / at.k, y: wheel.right.y / at.k } }}
              ink={ink} skin={mix(ink, mix(p.mid, "#C79A6A", 0.4), 0.3 * light * own)} lit={light * own}
            />
          </g>
        ));
      })}
    </>
  );
};

/** Hai chỗ nắm trên vành vô lăng nhìn từ đầu xe, xoay qua xoay lại theo tay lái */
const steer = (t: number, ride: CarRide, x: number, y: number) => {
  const deg = wheelTurn(t, ride);
  const at = (a: number) => { const r = ((a + deg) * Math.PI) / 180; return { x: FRONT_WHEEL.x + Math.cos(r) * FRONT_WHEEL.rx - x, y: FRONT_WHEEL.y + Math.sin(r) * FRONT_WHEEL.ry - y }; };
  return { left: at(-146), right: at(-34) };
};
const wheelTurn = (t: number, ride: CarRide) => (Math.sin(t * 0.9) * 7 + Math.sin(t * 2.3) * 3) * Math.min(1, ride.speed * 1.4);

/** ---------- Góc 1: từ đầu xe nhìn vào ---------- */

const SHIELD = "M418,212Q960,164 1502,212L1684,792Q960,836 236,792Z";
const REAR_GLASS = "M716,338Q960,316 1204,338L1252,500Q960,516 668,500Z";

const FrontView: React.FC<Look> = (look) => {
  const { car, p, t, ride, rain, dark, dome } = look;
  const cabin = mix(p.mid, INK, 0.5);
  const seat = mix(p.mid, INK, 0.72);
  const deep = mix(INK, p.mid, 0.17);
  const tail = carEventAt(car, "tailing", t);
  const gap = tailGap(car, t, 120);
  const driverless = !car.riders.some((r) => r.spot === "driver");
  const wheelDeg = wheelTurn(t, ride) * (driverless ? 3.4 : 1);
  const line = mix(p.rim, INK, 0.45);
  return (
    <>
      <defs>
        <clipPath id="car-shield"><path d={SHIELD} /></clipPath>
        <clipPath id="car-rear"><path d={REAR_GLASS} /></clipPath>
        <linearGradient id="car-cabin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(cabin, INK, 0.35)} /><stop offset="0.45" stopColor={cabin} /><stop offset="1" stopColor={mix(cabin, INK, 0.6)} /></linearGradient>
        <linearGradient id="car-hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(p.mid, INK, 0.45)} /><stop offset="0.5" stopColor={mix(p.mid, INK, 0.78)} /><stop offset="1" stopColor={INK} /></linearGradient>
        <linearGradient id="car-sheen" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.1" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></linearGradient>
      </defs>
      <Road {...look} x={960} y={430} size={420} ahead={false} />
      {tail > 0 && [0, 1].map((i) => <circle key={i} cx={i ? 1700 : 220} cy="560" r="420" fill="url(#sil-glow)" opacity={f(tail * 0.35)} />)}
      <People {...look} view="front" from="face" rows={(r) => r.spot === "outside"} ink={INK} lit={0.25} />

      {/* Khoang xe nhìn qua kính chắn gió */}
      <g clipPath="url(#car-shield)">
        <rect x="200" y="140" width="1520" height="740" fill="url(#car-cabin)" />
        {/* Kính cửa hai bên, thu nhỏ dần về phía sau */}
        {[1, -1].map((s) => (
          <g key={s} transform={`translate(960,0) scale(${s},1)`}>
            <path d="M330,322L560,268L650,560L372,522Z" fill={mix(p.skyBottom, cabin, 0.42)} />
            <path d="M318,318L330,322L372,522L356,520Z" fill={INK} opacity="0.7" />
            <path d="M440,240L470,250L520,600L486,600Z" fill={mix(cabin, INK, 0.5)} />
          </g>
        ))}
        <g clipPath="url(#car-rear)">
          <Road {...look} x={960} y={432} size={92} ahead={false} />
          {tail > 0 && <Lamps x={960 + Math.sin(t * 0.6) * 14} y={452} gap={gap} k={tail} />}
        </g>
        <path d={REAR_GLASS} fill="none" stroke={INK} strokeWidth="9" />
        <path d="M640,560Q960,516 1280,560L1330,900H590Z" fill={seat} />
        {[800, 960, 1120].map((x) => <rect key={x} x={x - 46} y="506" width="92" height="66" rx="20" fill={mix(seat, INK, 0.25)} />)}
        <path d="M640,560Q960,516 1280,560" fill="none" stroke={p.haze} strokeWidth="3" opacity="0.22" />
        <People {...look} view="front" from="face" rows={(r) => isBack(r)} ink={deep} lit={0.42 + tail * 0.12} />
        {tail > 0 && <ellipse cx="960" cy="470" rx="420" ry="190" fill="url(#sil-glow)" opacity={f(tail * 0.5)} />}
        {[650, 1270].map((x) => (
          <g key={x} fill={mix(seat, INK, 0.45)}>
            <rect x={x - 74} y="540" width="148" height="96" rx="30" />
            <path d={blob([[x - 150, 900], [x - 152, 720], [x - 118, 646], [x, 630], [x + 118, 646], [x + 152, 720], [x + 150, 900]])} />
            <path d={`M${x - 146},720C${x - 138},668 ${x - 92},642 ${x},636`} fill="none" stroke={p.haze} strokeWidth="3" opacity="0.2" />
          </g>
        ))}
        <ellipse cx="1270" cy="850" rx="330" ry="230" fill="url(#sil-glow)" opacity={f(0.34 * ride.power)} />
        <ellipse cx="930" cy="850" rx="240" ry="170" fill="url(#sil-glow-cold)" opacity={f(0.4 * ride.power)} />
        <People {...look} view="front" from="face" rows={(r) => r.spot === "driver" || r.spot === "front"} ink={INK} lit={0.9} />
        {/* Vô lăng nằm giữa người lái và kính */}
        <g transform={`translate(${FRONT_WHEEL.x},${FRONT_WHEEL.y}) scale(1,${FRONT_WHEEL.ry / FRONT_WHEEL.rx}) rotate(${f(wheelDeg)})`}>
          <circle r={FRONT_WHEEL.rx} fill="none" stroke="#04060A" strokeWidth="21" />
          <circle r={FRONT_WHEEL.rx + 5} fill="none" stroke={p.rim} strokeWidth="2" opacity="0.3" />
          <path d={`M-${FRONT_WHEEL.rx},-6H${FRONT_WHEEL.rx}V22H-${FRONT_WHEEL.rx}Z M-40,-40H40V60H-40Z`} fill="#04060A" />
        </g>
        <path d="M150,770C400,752 700,776 960,778C1220,776 1520,752 1770,770V960H150Z" fill="#06090D" />
        <path d="M1130,772C1190,744 1350,744 1410,772Z" fill="#06090D" />
        <path d="M236,771C480,758 700,778 960,780C1220,778 1440,758 1684,771" fill="none" stroke={p.rim} strokeWidth="2.5" opacity="0.28" />
        {/* Gương chiếu hậu và bùa treo */}
        <path d="M948,150H972V226H948Z" fill={INK} />
        <rect x="858" y="214" width="204" height="58" rx="18" fill="#06090D" stroke={line} strokeWidth="2" />
        <Charm {...look} x={960} y={272} k={0.92} />
        {dome > 0 && <ellipse cx="960" cy="196" rx="70" ry="13" fill={LAMP_CORE} opacity={f(dome)} />}
        <rect x="200" y="140" width="1520" height="740" fill="#030609" opacity={f(Math.min(0.88, dark * 0.86 + (1 - ride.power) * 0.42) * (1 - dome * 0.7))} />
        <Wash {...look} clip="car-shield" box={{ x: 236, y: 180, w: 1448, h: 640 }} />
        {/* Bóng cây trượt trên mặt kính */}
        <path d="M470,150L760,150L560,860L250,860Z M820,150L880,150L690,860L620,860Z" fill="url(#car-sheen)" />
        {ride.speed > 0.02 && [0, 1, 2, 3].map((i) => {
          const k = (ride.distance * 0.42 + i / 4) % 1;
          return <path key={i} transform={`translate(${i % 2 ? 1330 : 520},${f(130 + k * k * 640)}) scale(${f(0.5 + k * 1.5)},${f(0.16 + k * 0.34)})`} d={TREE.country[i % 3]} fill={p.haze} opacity={f(0.1 * Math.sin(k * Math.PI))} />;
        })}
        <Glass {...look} id="front" pane={{ x: 250, y: 180, w: 1420, h: 600 }} wipers={rain ? [{ x: 700, y: 806, len: 430, rest: 4 }, { x: 1330, y: 806, len: 430, rest: 4 }] : undefined} />
      </g>

      {/* Vỏ xe: nóc, cột kính, nắp máy */}
      <path fillRule="evenodd" d={`M372,196C420,110 640,84 960,84C1280,84 1500,110 1548,196L1758,790C1850,806 1896,840 1922,900L1980,1300H-60L-2,900C24,840 70,806 162,790Z${SHIELD}`} fill={INK} />
      <path d="M392,190C440,120 660,98 960,98C1260,98 1480,120 1528,190" fill="none" stroke={line} strokeWidth="3.5" opacity="0.75" />
      <path d={SHIELD} fill="none" stroke={line} strokeWidth="3" opacity="0.5" />
      <path d="M162,800C420,846 700,858 960,858C1220,858 1500,846 1758,800C1850,816 1890,846 1914,900L1980,1300H-60L6,900C30,846 70,816 162,800Z" fill="url(#car-hood)" />
      <path d="M480,866C440,960 420,1080 410,1300M1440,866C1480,960 1500,1080 1510,1300" fill="none" stroke={INK} strokeWidth="6" opacity="0.7" />
      <path d="M560,900C760,884 1160,884 1360,900C1200,930 720,930 560,900Z" fill={p.haze} opacity="0.13" />
      {!rain && [700, 1330].map((x) => <path key={x} transform={`translate(${x},808) rotate(3)`} d={ribbon([[0, 0, 7], [-170, -5, 5], [-430, 2, 3.4]])} fill="#04060A" />)}
      {/* Gương hai bên */}
      {[1, -1].map((s) => (
        <g key={s} transform={`translate(960,0) scale(${s},1)`}>
          <path d="M770,790L812,742L838,764L790,806Z" fill={INK} />
          <path d="M806,706C860,686 936,690 950,722C956,756 930,782 880,784C830,784 800,770 806,706Z" fill={mix(INK, p.mid, 0.12)} stroke={line} strokeWidth="2.5" />
        </g>
      ))}
      {car.kind === "taxi" && (
        <g>
          <circle cx="960" cy="58" r="230" fill="url(#sil-glow)" opacity={f(0.7 * ride.power)} />
          <path d="M862,88L876,34H1044L1058,88Z" fill={mix(LAMP, "#7A4A18", 1 - ride.power)} stroke={INK} strokeWidth="5" />
          <text x="960" y="76" textAnchor="middle" fontSize="38" fontWeight="800" letterSpacing="5" fontFamily="Arial, sans-serif" fill={INK}>TAXI</text>
        </g>
      )}
      {carEventAt(car, "oncoming", t) > 0 && <ellipse cx="960" cy="1100" rx="1300" ry="420" fill="url(#sil-glow)" opacity={f(carEventAt(car, "oncoming", t) * 0.8)} />}
    </>
  );
};

/** ---------- Góc 2: từ ghế sau nhìn ra đường ---------- */

const AHEAD = "M262,164Q960,116 1658,164L1790,604Q960,646 130,604Z";
const Walker: React.FC<Look & { r: CarRider; x: number; y: number; k: number }> = ({ car, r, t, ride, x, y, k, wrap, opacityOf }) => (
  // Gốc của người là chân cổ, chân chạm đất ở 470 đơn vị phía dưới. Đèn pha rọi thẳng vào mặt
  wrap(r, (
    <g key={r.actor.id} filter={r.actor.base.startsWith("ghost_") ? undefined : "url(#sil-rim-warm-left)"} opacity={opacityOf(r)}>
      <ellipse cx={x} cy={y} rx={f(80 * k)} ry={f(12 * k)} fill="#020203" opacity="0.4" />
      <g transform={`translate(${x},${f(y - 470 * k)}) scale(${k})`}>
        <SeatedFigure actor={{ ...r.actor, opacity: 1 }} time={t} duration={car.duration} from={r.actor.view === "back" ? "back" : "face"} ink={INK} lit={0.2 + 0.7 * ride.power} standing />
      </g>
    </g>
  )) as React.ReactElement
);

const RoadView: React.FC<Look> = (look) => {
  const { car, p, t, ride, dark, dome, rain } = look;
  const shell = mix(INK, p.mid, 0.12);
  const seat = mix(p.mid, INK, 0.74);
  const coming = carEventAt(car, "oncoming", t);
  const e = car.events.find((x) => x.do === "oncoming");
  const near = e ? Math.max(0, Math.min(1, (t - e.atSec) / (e.lastsSec ?? 2.6))) ** 3 : 0;
  const police = carEventAt(car, "police", t);
  const hop = ride.speed * (Math.sin(t * 6.1) * 1.4 + Math.sin(t * 2.3) * 2);
  // Người đứng giữa đường lớn dần khi xe tới gần, và đứng yên khi xe đã dừng
  const closer = 1 + 0.5 * smoothstep(ride.distance / Math.max(3, car.duration));
  const seats = [CAR_PLACES.road.driver!, CAR_PLACES.road.front!];
  const wheelDeg = wheelTurn(t, ride) * (car.riders.some((r) => r.spot === "driver") ? 1 : 3.4);
  return (
    <>
      <defs>
        <clipPath id="car-ahead"><path d={AHEAD} /></clipPath>
        <clipPath id="car-mirror-small"><rect x="786" y="126" width="348" height="112" rx="30" /></clipPath>
      </defs>
      <Road {...look} x={960} y={404 + ride.jolt * 14} size={300} ahead />
      {car.riders.filter((r) => r.spot === "road").map((r) => <Walker key={r.actor.id} {...look} r={r} x={CAR_PLACES.road.road!.x} y={404 + 158 * closer} k={0.44 * closer} />)}
      {coming > 0 && <Lamps x={900 - near * 620} y={424 + near * 130} gap={24 + near * 330} k={coming} />}
      {police > 0 && [0, 1].map((i) => <circle key={i} cx={930 + i * 60} cy="420" r="260" fill={i ? "#2F7BE6" : "#E3372C"} opacity={f(police * 0.42 * Math.max(0, (i ? -1 : 1) * Math.sin((t / 1.1) * Math.PI * 2)))} filter="url(#sil-blur-near)" />)}
      <rect x="-320" y="-220" width="2560" height="1520" fill="#030609" opacity={f((1 - ride.power) * 0.35)} />
      <g clipPath="url(#car-ahead)">
        <Glass {...look} id="road" pane={{ x: 150, y: 130, w: 1620, h: 500 }} wipers={rain ? [{ x: 760, y: 640, len: 400, rest: 3 }, { x: 1500, y: 640, len: 400, rest: 3 }] : undefined} />
      </g>
      <g transform={`translate(0,${f(hop)})`}>
        <path fillRule="evenodd" d={`M-340,-260H2260V1400H-340Z${AHEAD}M-340,150L92,176L-20,590L-340,640ZM2260,150L1828,176L1940,590L2260,640Z`} fill={shell} />
        <path d={AHEAD} fill="none" stroke={p.rim} strokeWidth="3" opacity="0.28" />
        <path d="M-340,640L-20,590L130,604Q960,646 1790,604L1940,590L2260,640V1400H-340Z" fill={INK} />
        <path d="M130,606Q960,648 1790,606" fill="none" stroke={p.rim} strokeWidth="4" opacity="0.26" />
        {/* Đồng hồ, màn hình giữa */}
        <ellipse cx="500" cy="700" rx="420" ry="220" fill="url(#sil-glow)" opacity={f(0.5 * ride.power)} />
        <g transform={`translate(500,770) rotate(${f(wheelDeg)})`}>
          <circle r="186" fill="none" stroke="#04060A" strokeWidth="26" />
          <circle r="198" fill="none" stroke={LAMP} strokeWidth="2.5" opacity={f(0.4 * ride.power)} />
        </g>
        <ellipse cx="960" cy="735" rx="330" ry="190" fill="url(#sil-glow-cold)" opacity={f(0.75 * ride.power)} />
        <rect x="838" y="668" width="244" height="136" rx="12" fill={mix("#22313A", INK, 1 - ride.power)} stroke="#04060A" strokeWidth="8" />
        <g opacity={f(ride.power)}>
          {car.kind === "taxi" ? (
            <text x="960" y="756" textAnchor="middle" fontSize="62" fontWeight="700" fontFamily="'Courier New', monospace" fill="#FF7A3A">{Math.floor(24 + ride.distance * 0.7)}.{Math.floor((ride.distance * 7) % 10)}</text>
          ) : (
            <>
              <path d="M868,790L900,742L968,738L1000,700L1064,686" fill="none" stroke="#8FA3AB" strokeWidth="9" strokeLinejoin="round" opacity="0.55" />
              <path d="M900,742L968,738L1000,700" fill="none" stroke="#7FD0E6" strokeWidth="8" strokeLinejoin="round" />
              <path d="M892,752L900,728L910,750L901,745Z" fill={LAMP_CORE} />
            </>
          )}
        </g>
        <path d="M800,860H1120L1160,1400H760Z" fill={mix(INK, p.mid, 0.07)} />
        {/* Gương chiếu hậu: người ngồi sau hiện ở đây */}
        <path d="M948,60H972V136H948Z" fill={INK} />
        <rect x="776" y="116" width="368" height="132" rx="36" fill="#04060A" />
        <g clipPath="url(#car-mirror-small)">
          <MirrorInside {...look} x={960} y={182} k={0.295} />
        </g>
        <rect x="786" y="126" width="348" height="112" rx="30" fill="none" stroke={p.rim} strokeWidth="2.5" opacity="0.45" />
        <Charm {...look} x={960} y={248} k={0.95} />
        {dome > 0 && <ellipse cx="960" cy="20" rx="700" ry="620" fill="url(#sil-glow)" opacity={f(dome * 0.6)} />}
        <rect x="-340" y="600" width="2600" height="800" fill="#030609" opacity={f(dark * 0.5)} />
        {/* Hai ghế trước và lưng người ngồi */}
        <People {...look} view="road" from="back" rows={(r) => r.spot === "driver" || r.spot === "front"} ink={INK} lit={0.7} />
        {seats.map(({ x }) => (
          <g key={x}>
            <path d={`M${x - 46},700V800H${x - 30}V700ZM${x + 30},700V800H${x + 46}V700Z`} fill="#04060A" />
            <rect x={x - 104} y="634" width="208" height="112" rx="38" fill={seat} />
            <path d={`M${x - 92},660C${x - 84},642 ${x + 84},642 ${x + 92},660`} fill="none" stroke={p.haze} strokeWidth="3.5" opacity="0.3" />
            <path d={blob([[x - 232, 1400], [x - 238, 960], [x - 196, 806], [x - 90, 778], [x + 90, 778], [x + 196, 806], [x + 238, 960], [x + 232, 1400]])} fill={seat} />
            <path d={`M${x - 226},940C${x - 206},826 ${x - 140},790 ${x},786C${x + 140},790 ${x + 206},826 ${x + 226},940`} fill="none" stroke={p.haze} strokeWidth="3.5" opacity="0.24" />
            <path d={`M${x - 150},1010H${x + 150}V1240H${x - 150}Z`} fill={INK} opacity="0.35" />
          </g>
        ))}
        <People {...look} view="road" from="back" rows={(r) => r.spot === "outside"} ink={INK} lit={0.2} />
      </g>
      <rect x="-340" y="-260" width="2600" height="1660" fill="#030609" opacity={f(dark * 0.45)} pointerEvents="none" />
    </>
  );
};

/** ---------- Góc 3: gương chiếu hậu ---------- */

/** Ghế sau soi trong gương. Gốc là tâm gương, vẽ ở cỡ lớn rồi thu nhỏ cho góc nhìn ra đường */
const MirrorInside: React.FC<Look & { x: number; y: number; k: number }> = ({ x, y, k, ...look }) => {
  const { car, p, t, ride, dark, dome } = look;
  const tail = carEventAt(car, "tailing", t);
  const cabin = mix(p.mid, INK, 0.52);
  const seat = mix(p.mid, INK, 0.7);
  const small = k < 0.6;
  const id = small ? "car-mirror-rear-s" : "car-mirror-rear";
  const glass = "M380,336Q960,300 1540,336L1590,560Q960,590 330,560Z";
  return (
    <g transform={`translate(${x},${y}) scale(${k}) translate(-960,-555)`}>
      <clipPath id={id}><path d={glass} /></clipPath>
      <rect x="100" y="100" width="1720" height="1000" fill={cabin} />
      <g clipPath={`url(#${id})`}>
        <Road {...look} x={960} y={458} size={170} ahead={false} />
        {tail > 0 && <Lamps x={960 + Math.sin(t * 0.6) * 24} y={486} gap={tailGap(car, t, 210)} k={tail} />}
      </g>
      <path d={glass} fill="none" stroke={INK} strokeWidth="14" />
      <path d="M200,700Q960,600 1720,700V1200H200Z" fill={seat} />
      {[560, 960, 1360].map((sx) => <rect key={sx} x={sx - 84} y="540" width="168" height="112" rx="36" fill={mix(seat, INK, 0.25)} />)}
      <path d="M200,700Q960,600 1720,700" fill="none" stroke={p.haze} strokeWidth="4" opacity="0.25" />
      <People {...look} view="mirror" from="face" rows={isBack} ink={mix(INK, p.mid, 0.07)} lit={0.72} />
      {tail > 0 && <ellipse cx="960" cy="480" rx="760" ry="330" fill="url(#sil-glow)" opacity={f(tail * 0.42)} />}
      {dome > 0 && <ellipse cx="960" cy="240" rx="900" ry="600" fill="url(#sil-glow)" opacity={f(dome * 0.6)} />}
      <rect x="100" y="100" width="1720" height="1000" fill="#030609" opacity={f(Math.min(0.85, dark * 0.84 + (1 - ride.power) * 0.35))} />
    </g>
  );
};

const FRAME = "M250,292C420,262 1500,262 1670,292C1734,304 1752,350 1750,420V690C1750,770 1730,806 1660,818C1480,842 440,842 260,818C190,806 170,770 170,690V420C168,350 186,304 250,292Z";
const MirrorView: React.FC<Look> = (look) => {
  const { p, t, ride } = look;
  const hop = ride.speed * (Math.sin(t * 11) * 0.9 + Math.sin(t * 6.1) * 1.3);
  return (
    <>
      <defs><clipPath id="car-mirror-big"><path d={FRAME} /></clipPath></defs>
      <g filter="url(#sil-blur-near)"><Road {...look} x={960} y={1010} size={620} ahead /></g>
      <rect x="-320" y="-220" width="2560" height="1520" fill="#030609" opacity="0.42" />
      <path d="M-340,-260H2260V96Q960,20 -340,96Z" fill={INK} />
      <g transform={`translate(0,${f(hop)}) rotate(${f(-1.2 + ride.jolt * 1.4)},960,120)`}>
        <path d="M925,-60H995L1010,280H910Z" fill="#04060A" />
        <Charm {...look} x={960} y={846} k={1.9} />
        <path d={FRAME} fill="#04060A" stroke="#04060A" strokeWidth="46" strokeLinejoin="round" />
        <path d={FRAME} transform="translate(960,555) scale(1.026,1.07) translate(-960,-555)" fill="none" stroke={p.rim} strokeWidth="3" opacity="0.35" />
        <g clipPath="url(#car-mirror-big)">
          <MirrorInside {...look} x={960} y={555} k={1.02} />
          <Wash {...look} clip="car-mirror-big" box={{ x: 170, y: 270, w: 1580, h: 570 }} />
          <path d="M420,240H640L360,860H140ZM720,240H770L490,860H440Z" fill="#FFFFFF" opacity="0.055" />
        </g>
        <path d={FRAME} fill="none" stroke={p.rim} strokeWidth="3" opacity="0.5" />
      </g>
    </>
  );
};

/** ---------- Góc 4: nhìn ngang khoang xe, đầu xe ở bên trái ---------- */

const SIDE_FLOOR = 962;
const SEAT_AT = 52;
const FRONT_PANE = "M412,322Q640,300 924,298V594L214,602Z";
const REAR_PANE = "M984,298Q1290,298 1500,330Q1600,440 1646,590L984,594Z";
const SideView: React.FC<Look> = (look) => {
  const { car, p, t, ride, dark, dome, wrap, opacityOf } = look;
  const wall = mix(p.mid, INK, 0.66);
  const seat = mix(p.mid, INK, 0.76);
  const run = ride.distance * 620;
  const bump = ride.speed * (Math.sin(t * 6.4) * 1.5 + Math.sin(t * 2.6) * 2.2);
  const tail = carEventAt(car, "tailing", t);
  const band = (id: string, count: number, span: number, rate: number, k: number, base: number, color: string) => Array.from({ length: count }, (_, i) => {
    const r = seededRandom(`side-${car.scenery}-${id}-${i}`);
    const x = (((i / count) * span + r() * 120 + run * rate) % span) - 300;
    return <path key={`${id}${i}`} transform={`translate(${f(x)},${base}) scale(${f(k * (0.8 + r() * 0.5))})`} d={TREE[car.scenery][Math.floor(r() * 3)]} fill={color} />;
  });
  const S = CAR_PLACES.side.driver!.k / 0.46;
  const rider = (r: CarRider) => {
    const at = CAR_PLACES.side[r.spot]!;
    const k = at.k / 0.46;
    const x = at.x + ride.jolt * -34;
    if (r.lying) return wrap(r, (
      // Nằm vắt ngang băng ghế: từ bên hông chỉ thấy đầu và vai gục trên nệm, một tay thõng xuống
      <g key={r.actor.id} opacity={opacityOf(r)} transform={`translate(${at.x - 30},790) scale(1.55)`}>
        <path d={blob([[-110, 44], [-96, -2], [-40, -30], [30, -34], [86, -12], [104, 44], [0, 58]])} fill={INK} />
        <path d={ribbon([[-60, 6, 17], [-92, 52, 13], [-98, 104, 9]])} fill={INK} />
        <g transform="translate(-104,-26) rotate(-78) scale(-1,1)">
          <path d={headProfile(0.15, -0.3)} fill={INK} />
          <path d={HAIR[getHairStyle(r.actor.base, r.actor.face, r.actor.costume)].side} fill={INK} />
        </g>
      </g>
    ));
    const actor = { ...r.actor, opacity: 1, facing: "left" as const, offsetX: 0, seat: { hip: SEAT_AT, floor: 0, ...(r.spot === "driver" ? { wheel: { x: 57, y: -96 } } : {}) } };
    const state = evaluateActorAtTime(actor, t, car.duration);
    const shade = r.spot === "front" || r.spot === "back_right" || r.spot === "back_middle";
    return wrap(r, (
      <g key={r.actor.id} filter={`url(#${r.spot.startsWith("back") && tail > 0.4 ? "sil-rim-warm-right" : "sil-rim-left"})`} opacity={opacityOf(r) * (shade ? 0.96 : 1)}><g transform={`translate(${f(x)},${f(SIDE_FLOOR + bump)}) rotate(${f(-ride.jolt * 9)},0,-170) scale(${k.toFixed(3)})`}>
        <SilhouetteCharacter actor={actor} state={{ ...state, facing: "left", flip: -1, groundCoords: undefined }} time={t} duration={car.duration} faceDetail={0.95 * (1 - dark * 0.6)} />
      </g></g>
    ));
  };
  const chair = (x: number, key: string) => (
    <g key={key} transform={`translate(${x},${f(SIDE_FLOOR + bump + (72 - SEAT_AT) * S)}) scale(${-S},${S})`}>
      <path d={SEAT_BACK} fill={seat} />
      <path d={SEAT_CUSHION} fill={mix(seat, INK, 0.2)} />
      <path d="M-52,-58H22C32,-58 39,-55 41,-49C36,-53 30,-54 22,-54H-50Z" fill={p.haze} opacity="0.22" />
    </g>
  );
  const by = (spots: string[]) => car.riders.filter((r) => spots.includes(r.spot)).map(rider);
  return (
    <>
      <defs>
        <clipPath id="car-side-panes"><path d={FRONT_PANE} /><path d={REAR_PANE} /></clipPath>
        <clipPath id="car-side-room"><path d="M120,250H1760V1100H120Z" /></clipPath>
      </defs>
      <rect x="-340" y="-260" width="2600" height="1660" fill={INK} />
      <g clipPath="url(#car-side-panes)">
        <rect x="100" y="200" width="1700" height="420" fill={p.skyBottom} />
        <rect x="100" y="-120" width="1700" height="740" fill="url(#sil-sky)" opacity="0.75" />
        {band("far", 16, 2400, 0.22, 0.42, 600, mix(p.far, p.haze, 0.1))}
        <rect x="100" y="430" width="1700" height="190" fill="url(#sil-haze)" />
        {band("near", 9, 2900, 0.9, 1.05, 640, mix(p.mid, INK, 0.3))}
        {!/^#[C-F]/.test(p.skyBottom) && [0, 1].map((i) => {
          const x = ((i * 1500 + run * 1.5) % 3000) - 400;
          return <g key={i}><circle cx={f(x)} cy="330" r="300" fill="url(#sil-glow)" /><path d={`M${f(x + 20)},700V336H${f(x)}V326H${f(x + 34)}V700Z`} fill={INK} /></g>;
        })}
        {carEventAt(car, "oncoming", t) > 0 && <ellipse cx="300" cy="500" rx="700" ry="300" fill="url(#sil-glow)" opacity={f(carEventAt(car, "oncoming", t))} />}
        {car.riders.filter((r) => r.spot === "outside").map((r) => wrap(r, (
          <g key={r.actor.id} opacity={opacityOf(r)} transform={`translate(${CAR_PLACES.side.outside!.x + 170},556) scale(1.62)`}><SeatedFigure actor={{ ...r.actor, opacity: 1 }} time={t} duration={car.duration} from="face" ink={INK} lit={0.5} /></g>
        )))}
        <Glass {...look} id="side" pane={{ x: 220, y: 300, w: 1420, h: 300 }} />
      </g>
      {/* Vách trong của xe, cửa và tay nắm */}
      <path fillRule="evenodd" d={`M372,262Q660,232 1000,232Q1420,236 1560,296Q1700,420 1748,590L1764,1010H96L104,668L150,606Z${FRONT_PANE}${REAR_PANE}`} fill={wall} />
      <path d="M150,606L372,262L412,322L214,602Z" fill={mix(p.skyBottom, INK, 0.35)} opacity="0.8" />
      {[FRONT_PANE, REAR_PANE].map((d) => <path key={d} d={d} fill="none" stroke={INK} strokeWidth="9" />)}
      <path d="M954,300V1000" stroke={INK} strokeWidth="5" opacity="0.7" />
      <path d="M560,690H860V716H560ZM1130,690H1430V716H1130Z" fill={mix(wall, INK, 0.5)} />
      <path d="M560,690H860M1130,690H1430" stroke={p.haze} strokeWidth="3" opacity="0.25" />
      <path d="M372,262Q660,232 1000,232Q1420,236 1560,296" fill="none" stroke={p.haze} strokeWidth="3" opacity="0.2" />
      {/* Bảng đồng hồ, hắt sáng lên người lái */}
      <ellipse cx="470" cy="660" rx="380" ry="300" fill="url(#sil-glow)" opacity={f(0.42 * ride.power)} />
      <path d="M96,1010L100,664C190,606 330,606 398,640C432,664 420,716 372,734L330,1010Z" fill="#06090D" />
      <path d="M130,644C210,612 330,612 392,642" fill="none" stroke={p.rim} strokeWidth="3" opacity="0.35" />
      <ellipse cx="399" cy="672" rx="8" ry="20" fill={LAMP_CORE} opacity={f(0.85 * ride.power)} />
      {dome > 0 && <ellipse cx="1000" cy="240" rx="860" ry="620" fill="url(#sil-glow)" opacity={f(dome * 0.8)} />}
      {tail > 0 && <ellipse cx="1660" cy="470" rx="900" ry="420" fill="url(#sil-glow)" opacity={f(tail * 0.55)} />}
      <g clipPath="url(#car-side-room)">
        {by(["back_right"])}
        {by(["back_middle"])}
        {by(["front"])}
        {chair(CAR_PLACES.side.back_left!.x, "rear")}
        {chair(CAR_PLACES.side.driver!.x, "driver")}
        <g transform={`translate(${f(CAR_PLACES.side.driver!.x - 60 * S)},${f(SIDE_FLOOR - 96 * S)}) rotate(24)`}>
          <ellipse rx="20" ry="96" fill="none" stroke="#04060A" strokeWidth="17" />
          <path d="M-6,-6L-118,34L-112,56L4,12Z" fill="#04060A" />
        </g>
        {by(["back_left"])}
        {by(["driver"])}
      </g>
      {/* Bậu cửa phía gần máy che chân */}
      <path d="M-340,930C200,914 1700,914 2260,930V1400H-340Z" fill={INK} />
      <path d="M90,924C500,914 1400,914 1770,924" fill="none" stroke={p.rim} strokeWidth="3" opacity="0.3" />
      <rect x="-340" y="-260" width="2600" height="1660" fill="#030609" opacity={f(Math.min(0.8, dark * 0.78 + (1 - ride.power) * 0.32))} pointerEvents="none" />
      <Wash {...look} clip="car-side-room" box={{ x: 120, y: 240, w: 1640, h: 760 }} />
    </>
  );
};

export interface CarSceneProps {
  car: Car;
  view: CarViewId;
  lighting: DirectorLightingConfig;
  tone?: FilmToneId;
  time: number;
  /** 0 sáng, 1 tắt hết đèn: sự kiện "lights_off", "flicker" của cảnh */
  dark: number;
  /** Người hiện ra, biến mất theo sự kiện show, hide */
  opacityOf: (actorId: string) => number;
  onPress?: (e: React.PointerEvent, actorId: string) => void;
  /** Đang sửa cảnh, không có đồng hồ: hiện đủ mọi người */
  still?: boolean;
}

export const CarScene: React.FC<CarSceneProps> = ({ car, view, lighting, tone, time: t, dark, opacityOf, onPress, still }) => {
  const p = getPalette(lighting.sky_preset, tone);
  const weather = lighting.weather ?? "none";
  const look: Look = {
    car, p, t, dark,
    ride: rideAt(car, t),
    rain: RAIN.includes(weather) || (weather === "none" && lighting.sky_preset === "stormy_dark"),
    mist: Math.min(1, (lighting.fog_density ?? 0) + (weather === "haunted_mist" ? 0.6 : 0)),
    dome: carEventAt(car, "cabin_light", t),
    opacityOf: (r) => (r.extra ? (still ? 1 : smoothstep((t - r.from) / 0.35)) : opacityOf(r.actor.id)) * (r.actor.opacity ?? 1),
    wrap: (r, node) => (r.extra ? node : (
      <g key={r.actor.id} data-entity={`actor:${r.actor.id}`} className="cursor-pointer" onPointerDown={onPress && ((e) => onPress(e, r.actor.id))}>{node}</g>
    )),
  };
  const flash = lighting.thunder_flash ? flashAt(t) : 0;
  const View = { front: FrontView, road: RoadView, mirror: MirrorView, side: SideView }[view];
  return (
    <g id="car-scene">
      <View {...look} />
      {flash > 0 && <rect x="-340" y="-260" width="2600" height="1660" fill="#DCE9F2" opacity={f(flash * 0.35)} pointerEvents="none" />}
    </g>
  );
};
