import React from "react";
import type { ActorConfig, DetailId, DirectorLightingConfig, StructureId } from "../types";
import { GESTURES, POSTURES } from "../acting";
import { evaluateActorAtTime } from "../motionUtils";
import { DETAIL_RULES } from "../placementRules";
import { SvgDefs } from "../graphics/SvgDefs";
import { poseActor } from "../silhouette/actorPose";
import { SilhouetteDetail, SilhouetteStructure } from "../silhouette/SilhouetteAssets";
import { SilhouetteCharacter } from "../silhouette/SilhouetteCharacter";
import { hasLivingFace } from "../silhouette/expression";
import { SilhouetteDefs } from "../silhouette/SilhouetteDefs";
import { CabinSeats, EMPTY_SEATS } from "../silhouette/CabinSeats";
import { SilhouetteBackdrop, SilhouetteGround, SilhouetteSky } from "../silhouette/SilhouetteWorld";
import { BACKDROPS, lookFor, THUMB_H, THUMB_W, type CastMember, type ThumbFigure, type ThumbnailSpec } from "./spec";

export interface Box { x: number; y: number; w: number; h: number }

const LENGTH = 6;
/** Người đứng thẳng cao chừng này đơn vị khung xương, tính cả tóc */
const ADULT = 575;
const FULL_HEIGHT = 900;

const actorOf = (f: ThumbFigure, cast: CastMember[]): ActorConfig => ({
  ...lookFor(f, cast), id: f.who, pose: f.view === "front" ? "pose_standing" : f.pose, facing: f.facing, view: f.view === "side" ? "side" : f.view && "back", mood: f.mood, heldItem: f.heldItem, slot: "center",
  actions: f.action ? [{ do: f.action, atSec: 0 }] : [],
});

/** Giây nhìn rõ động tác nhất, tránh đúng lúc nhân vật chớp mắt */
function momentOf(actor: ActorConfig): number {
  const doing = actor.actions?.[0]?.do;
  const best = !doing ? 1.3 : POSTURES[doing] ? 2.5 : Math.min(1.1, (GESTURES[doing]?.lasts ?? 3) * 0.5);
  for (const shift of [0, 0.1, -0.1, 0.2, -0.2, 0.3]) {
    const t = best + shift;
    if (!poseActor(actor, evaluateActorAtTime(actor, t, LENGTH), t, LENGTH).acted?.blink) return t;
  }
  return best;
}

/** Đặt một người vào khung: đầu ở đúng `x`, cỡ hình tính từ đỉnh đầu xuống */
export function placeFigure(f: ThumbFigure, cast: CastMember[]) {
  const actor = actorOf(f, cast);
  const time = momentOf(actor);
  const state = evaluateActorAtTime(actor, time, LENGTH);
  const { sk, skull, size, body } = poseActor(actor, state, time, LENGTH);
  const side = state.facing === "left" ? -1 : 1;
  const back = f.view === "back" || f.view === "front";
  const hs = body.headScale;
  const head = back ? { x: 0, y: -528 + body.hunch * 72 } : skull.at;
  const crown = head.y - 60 * hs;
  const x = (f.x / 100) * THUMB_W;
  const shift = (f.y / 100) * THUMB_H;
  // Bao nhiêu đơn vị khung xương lọt vào khung, tính từ đỉnh đầu
  const shows = f.frame === "face" ? 150 * hs : f.frame === "bust" ? 265 * Math.sqrt(hs) : Math.max(300, sk.hip.y - crown + 40);
  let k: number;
  let ty: number;
  if (f.frame === "full") {
    k = (FULL_HEIGHT / ADULT) * body.stature * (actor.scale ?? 1) * f.size;
    ty = THUMB_H * 0.94 + shift;
  } else {
    const top = THUMB_H * (f.frame === "face" ? 0.05 : 0.09);
    k = ((THUMB_H - top) / shows) * f.size;
    // Thu nhỏ thì vẫn dính đáy khung, không lơ lửng giữa hình
    ty = THUMB_H - shows * k - crown * k + shift;
  }
  const anchor = f.frame === "full" ? 0 : head.x * side;
  const tx = x - anchor * k;
  const top = ty + crown * k;
  const width = (f.frame === "face" ? 110 * hs : f.frame === "bust" ? 190 : 210) * k;
  return {
    actor, state, time, tx, ty, scale: k / size, px: k,
    head: { x: tx + head.x * side * k, y: ty + head.y * k, r: 62 * hs * k },
    box: { x: x - width / 2, y: top, w: width, h: Math.min(THUMB_H, f.frame === "full" ? ty : THUMB_H) - top },
  };
}

/** Nhìn thẳng ra người xem: chỉ thấy hai khe mắt sáng trên khối đen */
const Stare: React.FC<{ head: { x: number; y: number; r: number }; living: boolean; color: string }> = ({ head: { x, y, r }, living, color }) => (
  <g transform={`translate(${x.toFixed(1)},${(y + r * 0.02).toFixed(1)}) scale(${(r / 62).toFixed(3)})`}>
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side},1)`}>
        {!living && <circle cx="17" cy="-1" r="34" fill="url(#thumb-stare)" />}
        <path d={living ? "M8,1C12,-7 22,-8 27,-2C22,5 13,6 8,1Z" : "M7,4C12,-5 22,-10 30,-11C28,0 18,7 7,4Z"} fill={living ? "#F4EEDD" : color} />
        {living ? <circle cx="17.5" cy="-1" r="3.6" fill="#120E0C" /> : <circle cx="18" cy="-2" r="2" fill="#120404" />}
      </g>
    ))}
  </g>
);

/** Đặt món đồ: đáy ở đúng `y`, cao theo `size`, không rộng quá nửa khung */
export function placeObject(o: NonNullable<ThumbnailSpec["object"]>, bounds: Box) {
  const k = Math.min((THUMB_H * 0.5) / bounds.h, (THUMB_W * 0.36) / bounds.w) * o.size;
  const cx = (o.x / 100) * THUMB_W;
  const by = (o.y / 100) * THUMB_H;
  return { k, tx: cx - (bounds.x + bounds.w / 2) * k, ty: by - (bounds.y + bounds.h) * k, box: { x: cx - (bounds.w * k) / 2, y: by - bounds.h * k, w: bounds.w * k, h: bounds.h * k } };
}

export const ObjectArt: React.FC<{ id: StructureId | DetailId; rim?: string }> = ({ id, rim }) =>
  id in DETAIL_RULES ? <SilhouetteDetail id={id as DetailId} scale={1} time={1.3} /> : <SilhouetteStructure id={id as StructureId} scale={1} time={1.3} rimFilter={rim} />;

/** Viền sáng dày cả hai bên. `px` là số điểm ảnh của một đơn vị bên trong, để viền dày như nhau ở mọi cỡ hình */
const Rim: React.FC<{ id: string; color: string; px: number; lightFrom: 1 | -1; weight?: number }> = ({ id, color, px, lightFrom, weight = 1 }) => {
  const edge = (name: string, dx: number, dy: number, blur: number) => (
    <>
      <feOffset in="solid" dx={(-dx * lightFrom) / px} dy={dy / px} result={`${name}-moved`} />
      <feGaussianBlur in={`${name}-moved`} stdDeviation={blur / px} result={`${name}-soft`} />
      <feComposite in="solid" in2={`${name}-soft`} operator="out" result={name} />
    </>
  );
  return (
    <filter id={id} x="-30%" y="-20%" width="160%" height="140%" colorInterpolationFilters="sRGB">
      <feComponentTransfer in="SourceAlpha" result="solid"><feFuncA type="linear" slope="3" intercept="-2" /></feComponentTransfer>
      {edge("main", 11 * weight, 5 * weight, 2.4)}
      {edge("other", -4 * weight, 2 * weight, 1.6)}
      <feFlood floodColor={color} result="ink" />
      <feComposite in="ink" in2="main" operator="in" result="main-lit" />
      <feFlood floodColor={color} floodOpacity="0.55" result="ink2" />
      <feComposite in="ink2" in2="other" operator="in" result="other-lit" />
      <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="other-lit" /><feMergeNode in="main-lit" /></feMerge>
    </filter>
  );
};

const table = (ramp: readonly string[], channel: 0 | 1 | 2) => ramp.map((c) => (parseInt(c.slice(1 + channel * 2, 3 + channel * 2), 16) / 255).toFixed(3)).join(" ");
/** Ánh sáng của nền luôn giống nhau, màu do dải màu của ảnh bìa quyết định */
const LIGHT: DirectorLightingConfig = { sky_preset: "foggy_night", fog_density: 0.45 };

/** Toàn bộ phần hình của ảnh bìa, chưa có chữ. `bounds` là khung của món đồ, đo sẵn từ ngoài */
export const ThumbArt: React.FC<{ spec: ThumbnailSpec; cast: CastMember[]; bounds?: Box; svgRef?: React.Ref<SVGSVGElement> }> = ({ spec, cast, bounds, svgRef }) => {
  const { ramp, rim } = BACKDROPS[spec.backdrop];
  // Trong ô tô không có phông rời để người đứng trước, nên ảnh bìa lấy con đường đêm
  const behind = spec.place === "car" ? "highway" : spec.place;
  const people = spec.figures.map((f, i) => ({ f, i, at: placeFigure(f, cast) }));
  const object = spec.object && bounds ? placeObject(spec.object, bounds) : undefined;
  const main = people[0]?.at.head;
  const thing = object && { x: object.box.x + object.box.w / 2, y: object.box.y + object.box.h / 2, r: Math.max(object.box.w, object.box.h) / 2 };
  // Ánh sáng nằm sau điều quan trọng nhất của hình
  const glow = (spec.layout === "object" || spec.layout === "discovery") && thing ? thing
    : spec.layout === "versus" && people[1] ? { x: (main!.x + people[1].at.head.x) / 2, y: THUMB_H * 0.42, r: 200 }
    : spec.layout === "looming" ? (people.find((p) => p.f.behind)?.at.head ?? thing ?? main) : main ?? thing;
  const gx = glow?.x ?? THUMB_W / 2;
  const gy = Math.min(THUMB_H * 0.62, glow?.y ?? THUMB_H * 0.45);
  const person = ({ f, i, at }: (typeof people)[number]) => (
    <g filter={f.behind ? "url(#thumb-behind)" : undefined}>
      <g transform={`translate(${at.tx.toFixed(1)},${at.ty.toFixed(1)}) scale(${at.scale.toFixed(4)})`}>
        <SilhouetteCharacter actor={at.actor} state={at.state} time={at.time} duration={LENGTH} faceDetail={at.px > 1.9 && !f.behind ? 1 : 0} rimFilter={`thumb-rim-${i}`} />
      </g>
    </g>
  );
  const stareColor = spec.backdrop === "red" ? "#FFE7A8" : "#FF4A2E";
  const stare = ({ f, at }: (typeof people)[number]) => f.view === "front" && <Stare head={at.head} living={hasLivingFace(at.actor)} color={stareColor} />;
  const thingNode = object && spec.object && (
    <g transform={`translate(${object.tx.toFixed(1)},${object.ty.toFixed(1)}) scale(${object.k.toFixed(4)})`} filter="url(#thumb-rim-object)"><ObjectArt id={spec.object.id} /></g>
  );
  // Món đồ khổng lồ đứng sau người, món đồ thường thì ở trước
  const objectBehind = spec.layout === "looming" || spec.layout === "discovery" || spec.layout === "hero";

  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${THUMB_W} ${THUMB_H}`} width={THUMB_W} height={THUMB_H}>
      <SvgDefs />
      <SilhouetteDefs sky={LIGHT.sky_preset} tone="ash" />
      <defs>
        <filter id="thumb-grade" filterUnits="userSpaceOnUse" x="0" y="0" width={THUMB_W} height={THUMB_H} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.52 1.02 0.18 0 -0.1  0.52 1.02 0.18 0 -0.1  0.52 1.02 0.18 0 -0.1  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={table(ramp, 0)} />
            <feFuncG type="table" tableValues={table(ramp, 1)} />
            <feFuncB type="table" tableValues={table(ramp, 2)} />
          </feComponentTransfer>
        </filter>
        <radialGradient id="thumb-glow">
          <stop offset="0" stopColor={ramp[4]} stopOpacity="1" />
          <stop offset="0.28" stopColor={ramp[4]} stopOpacity="0.82" />
          <stop offset="0.6" stopColor={ramp[3]} stopOpacity="0.42" />
          <stop offset="1" stopColor={ramp[2]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="thumb-edge" gradientUnits="userSpaceOnUse" cx={gx} cy={gy} r={THUMB_W * 0.86}>
          <stop offset="0.4" stopColor={ramp[0]} stopOpacity="0" />
          <stop offset="1" stopColor={ramp[0]} stopOpacity="0.78" />
        </radialGradient>
        <radialGradient id="thumb-stare"><stop offset="0" stopColor={stareColor} stopOpacity="0.55" /><stop offset="1" stopColor={stareColor} stopOpacity="0" /></radialGradient>
        <linearGradient id="thumb-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ramp[0]} stopOpacity="0" />
          <stop offset="1" stopColor={ramp[0]} stopOpacity="0.9" />
        </linearGradient>
        {/* Người đứng sau: mực đen ngả sang màu tối của nền, như có sương ở giữa */}
        <filter id="thumb-behind" filterUnits="userSpaceOnUse" x="0" y="0" width={THUMB_W} height={THUMB_H} colorInterpolationFilters="sRGB">
          <feFlood floodColor={ramp[1]} floodOpacity="0.62" result="tint" />
          <feComposite in="tint" in2="SourceAlpha" operator="in" result="veil" />
          <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="veil" /></feMerge>
        </filter>
        {people.map(({ f, i, at }) => <Rim key={i} id={`thumb-rim-${i}`} color={rim} px={at.scale} lightFrom={at.head.x <= gx ? 1 : -1} weight={f.behind ? 0.6 : f.frame === "full" ? 0.55 : 1} />)}
        {object && <Rim id="thumb-rim-object" color={rim} px={object.k} lightFrom={1} weight={0.6} />}
      </defs>
      <g filter="url(#thumb-grade)">
        <SilhouetteSky place={behind} tone="ash" lighting={LIGHT} time={1.3} />
        <g transform="translate(-96,-150) scale(1.1)">
          <SilhouetteBackdrop place={behind} tone="ash" lighting={LIGHT} time={1.3} />
          <SilhouetteGround place={behind} tone="ash" lighting={LIGHT} time={1.3} />
          {spec.place === "vehicle" && <CabinSeats seats={EMPTY_SEATS} lighting={LIGHT} tone="ash" />}
        </g>
      </g>
      <circle cx={gx} cy={gy} r={760} fill="url(#thumb-glow)" />
      <rect width={THUMB_W} height={THUMB_H} fill="url(#thumb-edge)" />
      <rect y={THUMB_H * 0.72} width={THUMB_W} height={THUMB_H * 0.28} fill="url(#thumb-floor)" />
      {objectBehind && thingNode}
      {people.filter((p) => p.f.behind).reverse().map((p) => <React.Fragment key={p.i}>{person(p)}{stare(p)}</React.Fragment>)}
      {!objectBehind && thingNode}
      {people.filter((p) => !p.f.behind).reverse().map((p) => <React.Fragment key={p.i}>{person(p)}{stare(p)}</React.Fragment>)}
    </svg>
  );
};
