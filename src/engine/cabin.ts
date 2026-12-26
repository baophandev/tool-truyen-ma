import { CANVAS_WIDTH } from "./constants";
import { getSlotCoordinates } from "./layoutRouter";
import { evaluateActorAtTime, legsOf } from "./motionUtils";
import type { ActorConfig, CharacterPoseId, EnvironmentItemConfig, FacingDirection } from "./types";

/**
 * GHẾ TRÊN XE
 * Ghế nằm sẵn trong khoang xe, không phải món đồ trong JSON. JSON chỉ cần ghi nhân vật "pose_sitting", file này lo phần còn lại lúc vẽ:
 *  1. xếp dãy ghế quay về đầu xe, và đặt buồng lái ở đúng đầu xe,
 *  2. đưa từng người ngồi vào ghế trống gần nhất, ghế quay theo hướng người ngồi, hai người không bao giờ chung một ghế,
 *  3. đưa bác tài vào ghế lái, tay đặt lên vô lăng.
 * Không ghi đè JSON.
 */
export interface CabinSeat {
  x: number;
  facing: FacingDirection;
  taken?: boolean;
}

export interface Cabin {
  /** Đầu xe nằm ở phía nào của khung hình */
  front: FacingDirection;
  seats: CabinSeat[];
  /** Gốc của buồng lái */
  cockpit?: { x: number; scale: number };
  /** Cảnh có người lái mà JSON không đặt buồng lái: khoang xe tự vẽ thêm */
  addCockpit: boolean;
  /** Buồng lái đang ở sát đầu xe, nên phía trước nó là vỏ xe */
  walled: boolean;
  /** Người trong cảnh đang làm tài xế, nên không vẽ bác tài có sẵn */
  manned: boolean;
  /** Nhân vật sau khi đã ngồi đúng chỗ */
  actors: ActorConfig[];
}

/** Khoảng cách ghế: mỗi slot mặt đất đều rơi đúng vào một ghế */
const PITCH = 177.5;
/** Khớp hông của người ngồi cao hơn sàn bao nhiêu px */
export const SEAT_HIP = 72;
/** Ghế lái tính từ gốc buồng lái, khi đầu xe ở bên phải. Khớp với hình `bus_interior` trong SilhouetteAssets.tsx */
export const DRIVER_SEAT = { x: -40, hip: 94, floor: 14, wheel: { x: 50, y: -128 } };
const COCKPIT_X = { right: 1620, left: CANVAS_WIDTH - 1620 };
/** Bề ngang buồng lái tính từ gốc về phía đuôi xe */
const COCKPIT_BACK = 150;

const SEATED: CharacterPoseId[] = ["pose_sitting", "pose_sitting_twisted_legs", "pose_driving_car"];
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z]+/g, " ").trim();
const DRIVER_NAME = /^(?:actor |nhan vat )?(?:(?:ong|bac|anh|chu|nguoi|ga|ma|hon ma) )*(?:tai xe|lai xe|bus driver|driver)\b|^(?:actor )?(?:ong|bac|chu) tai$/;
export const isDriver = (a: ActorConfig) => a.pose === "pose_driving_car" || DRIVER_NAME.test(plain(a.id)) || DRIVER_NAME.test(plain(a.name ?? ""));

/** Buồng lái ở nửa trái khung hình thì đầu xe quay sang trái */
export const frontOf = (cockpitX: number | undefined): FacingDirection => (cockpitX !== undefined && cockpitX < CANVAS_WIDTH / 2 ? "left" : "right");
export const cockpitSpot = (front: FacingDirection) => COCKPIT_X[front];

/** `cockpit`: buồng lái của cảnh, sau khi hangings.ts đã xếp chỗ */
export function boardCabin(actors: ActorConfig[], cockpit: EnvironmentItemConfig | undefined, byHand: boolean, duration: number): Cabin {
  const driver = actors.find((a) => isDriver(a) && !a.carried_by && !a.slot.startsWith("air"));
  const atWheel = driver && SEATED.includes(driver.pose) ? driver : undefined;
  const spot = cockpit ? getSlotCoordinates(cockpit.slot, cockpit.offsetX).x : undefined;
  const front = spot !== undefined ? frontOf(spot) : atWheel ? frontOf(getSlotCoordinates(atWheel.slot, atWheel.offsetX).x) : "right";
  const side = front === "right" ? 1 : -1;
  const cab = spot !== undefined ? { x: spot, scale: cockpit!.scale ?? 1 } : atWheel ? { x: COCKPIT_X[front], scale: 1 } : undefined;

  const seats: CabinSeat[] = [];
  for (let n = -7; n <= 7; n++) {
    const x = CANVAS_WIDTH / 2 + n * PITCH;
    // Từ buồng lái trở lên đầu xe thì không còn ghế khách
    if (cab && (x - cab.x) * side > -(COCKPIT_BACK * cab.scale + 66)) continue;
    seats.push({ x, facing: front });
  }
  // Người ngồi phải nằm trong khung hình
  const inView = seats.filter((s) => s.x > 60 && s.x < CANVAS_WIDTH - 60);

  const settle = (actor: ActorConfig): ActorConfig => {
    if (actor.carried_by || actor.slot.startsWith("air") || actor.legItem === "leg_wheelchair") return actor;
    const driving = actor === driver && cab !== undefined;
    // Không có ghế lái cho người này thì họ ngồi như hành khách
    const me: ActorConfig = driving ? (actor.pose === "pose_sitting" ? { ...actor, pose: "pose_driving_car" } : actor) : actor.pose === "pose_driving_car" ? { ...actor, pose: "pose_sitting" } : actor;
    const legs = legsOf(me, duration);
    const stops = [{ from: 0, to: legs[0]?.start ?? duration }, ...legs.map((l, i) => ({ from: l.end, to: legs[i + 1]?.start ?? duration }))];
    const sitsAt = stops.map((s) => {
      for (let t = s.from; t <= Math.min(s.to, duration); t += 0.1) {
        const now = evaluateActorAtTime(me, t, duration);
        if (!now.isMoving && SEATED.includes(now.pose)) return { x: now.groundCoords.x, facing: now.facing, from: t, to: s.to };
      }
      return undefined;
    });
    if (!sitsAt.some(Boolean)) return me;

    let out: ActorConfig = { ...me, offsetY: 0, actions: me.actions?.map((a) => ({ ...a })) };
    sitsAt.forEach((sit, i) => {
      if (!sit) return;
      let x: number;
      if (driving) {
        x = cab.x + side * DRIVER_SEAT.x * cab.scale;
        if (i === 0) out.facing = front;
      } else {
        const free = inView.filter((s) => !s.taken);
        const seat = (free.length ? free : inView).reduce((a, b) => (Math.abs(b.x - sit.x) < Math.abs(a.x - sit.x) ? b : a));
        seat.taken = true;
        seat.facing = sit.facing;
        x = seat.x;
      }
      const shift = Math.round(x - sit.x);
      const leg = legs[i - 1];
      if (i === 0) out = { ...out, offsetX: (out.offsetX ?? 0) + shift };
      else if (!leg.action) out = { ...out, motion: { ...out.motion!, targetOffsetX: (out.motion!.targetOffsetX ?? 0) + shift } };
      else {
        const k = me.actions?.indexOf(leg.action) ?? -1;
        if (k >= 0) out.actions![k].toOffsetX = (out.actions![k].toOffsetX ?? 0) + shift;
      }
      // Lưng đang tựa ghế thì chỉ ngoái đầu, không xoay cả người xuyên qua lưng ghế
      out.actions?.forEach((a) => {
        if (a.atSec < sit.from || a.atSec >= sit.to) return;
        if (a.facing && a.facing !== sit.facing && a.do !== "turn") delete a.facing;
        if (a.do === "turn") { a.do = "look_back"; delete a.facing; }
      });
    });
    const k = driving ? cab.scale : 1;
    out.seat = driving ? { hip: DRIVER_SEAT.hip * k, floor: DRIVER_SEAT.floor * k, wheel: { x: DRIVER_SEAT.wheel.x * k, y: DRIVER_SEAT.wheel.y * k } } : { hip: SEAT_HIP, floor: 0 };
    return out;
  };
  // Người đã ngồi từ đầu cảnh chọn ghế trước, người đi tới sau
  const order = actors.map((a, i) => ({ a, i })).sort((p, q) => Number(!SEATED.includes(p.a.pose)) - Number(!SEATED.includes(q.a.pose)));
  const done = [...actors];
  for (const { a, i } of order) done[i] = settle(a);
  return { front, seats, cockpit: cab, addCockpit: Boolean(cab && !cockpit), walled: Boolean(cab && !byHand), manned: Boolean(driver), actors: done };
}
