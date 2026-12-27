import type { ActorConfig, CharacterFaceId, MoodId } from "../types";
import { lerp, smoothstep } from "./geometry";

/**
 * BIỂU CẢM
 * Mặt vẫn là bóng đen. Cảm xúc nằm ở ba chỗ: khe mắt sáng, đường miệng nhìn nghiêng, và dáng vai, đầu, nhịp thở.
 * Khe mắt chỉ hiện khi máy đủ gần. Dáng người thì ở cỡ cảnh nào cũng thấy.
 */
export interface MoodSpec {
  name: string;
  /** Đuôi mày phía mũi: dương = nhíu xuống (giận), âm = nhướn lên (buồn, sợ) */
  brow: number;
  /** Mày cao thấp */
  lift: number;
  /** 0 nhắm, 1 bình thường, trên 1 là trợn */
  lid: number;
  /** Mí dưới đẩy lên: cười, đau, nghi ngờ */
  squint: number;
  pupil: number;
  /** -1 mếu, 1 cười */
  mouth: number;
  /** Há miệng, 0 tới 1 */
  jaw: number;
  tear: number;
  /** Dáng: độ nghiêng thân, cúi đầu, nhún vai (đơn vị khung xương) */
  lean: number;
  nod: number;
  shrug: number;
  /** Nhịp thở và độ sâu so với bình thường */
  rate: number;
  depth: number;
  tremble: number;
}

const base: MoodSpec = { name: "Bình thường", brow: 0, lift: 0, lid: 1, squint: 0, pupil: 1, mouth: 0, jaw: 0, tear: 0, lean: 0, nod: 0, shrug: 0, rate: 1, depth: 1, tremble: 0 };

export const MOODS: Record<MoodId, MoodSpec> = {
  neutral: base,
  sad: { ...base, name: "Buồn", brow: -0.8, lift: 0.1, lid: 0.62, mouth: -0.7, lean: 4, nod: 13, shrug: -5, rate: 0.75, depth: 1.5 },
  crying: { ...base, name: "Khóc", brow: -1, lid: 0.32, squint: 0.4, mouth: -1, jaw: 0.25, tear: 1, lean: 7, nod: 17, shrug: 6, rate: 2.1, depth: 1.9, tremble: 0.35 },
  afraid: { ...base, name: "Sợ", brow: -0.9, lift: 0.7, lid: 1.4, pupil: 0.62, mouth: -0.5, jaw: 0.18, lean: -5, nod: -4, shrug: 15, rate: 2.3, depth: 1.1, tremble: 0.5 },
  shocked: { ...base, name: "Sững sờ", brow: -0.3, lift: 1, lid: 1.6, pupil: 0.5, jaw: 0.75, lean: -5, nod: -7, shrug: 10, rate: 0.5, depth: 0.4 },
  screaming: { ...base, name: "Thét", brow: -0.95, lift: 0.9, lid: 1.5, squint: 0.15, pupil: 0.42, mouth: -0.4, jaw: 1.4, lean: -4, nod: -6, shrug: 14, rate: 2.6, depth: 1.2, tremble: 0.8 },
  angry: { ...base, name: "Giận", brow: 1, lift: -0.4, lid: 0.8, squint: 0.35, pupil: 0.85, mouth: -0.6, lean: 7, nod: -3, shrug: 11, rate: 1.7, depth: 2.1 },
  happy: { ...base, name: "Vui", brow: -0.1, lift: 0.4, lid: 0.8, squint: 0.75, mouth: 1, jaw: 0.12, lean: -2, nod: -5, rate: 1.2 },
  suspicious: { ...base, name: "Nghi ngờ", brow: 0.6, lid: 0.52, squint: 0.4, mouth: -0.2, lean: 5, nod: 5, rate: 0.8 },
  determined: { ...base, name: "Quyết tâm", brow: 0.7, lid: 0.86, squint: 0.15, mouth: -0.15, lean: 3, nod: -4, shrug: 3, depth: 1.4 },
  tired: { ...base, name: "Mệt mỏi", brow: -0.4, lid: 0.38, mouth: -0.3, lean: 6, nod: 15, shrug: -9, rate: 0.65, depth: 1.9 },
  pain: { ...base, name: "Đau", brow: 0.5, lid: 0.18, squint: 0.7, mouth: -0.9, jaw: 0.35, lean: 11, nod: 14, shrug: 13, rate: 1.9, depth: 1.7, tremble: 0.3 },
  cold: { ...base, name: "Lạnh lùng", brow: 0.2, lift: -0.2, lid: 0.66, lean: -2, nod: -2, rate: 0.6, depth: 0.5 },
};
export const MOOD_IDS = Object.keys(MOODS) as MoodId[];

const FROM_FACE: Partial<Record<CharacterFaceId, MoodId>> = {
  face_scared: "afraid", face_screaming_gasp: "shocked", face_nervous_junior_worker: "afraid", face_confused_young_courier: "suspicious",
  face_haggard_gaunt: "tired", face_haggard_elder_mother: "sad", face_stern_scarred: "determined", face_stubborn_young_man: "determined",
  face_sly_middle_aged: "suspicious", face_weathered_technician: "suspicious", face_rage_furious: "angry", face_kind_mechanic_man: "sad",
};
export const startingMood = (a: ActorConfig): MoodId => a.mood ?? FROM_FACE[a.face] ?? "neutral";

export function mixMood(a: MoodSpec, b: MoodSpec, k: number): MoodSpec {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out = { ...b };
  for (const key of Object.keys(b) as (keyof MoodSpec)[]) if (key !== "name") out[key] = lerp(a[key], b[key], k);
  return out;
}

/** 0 = mắt mở, 1 = nhắm. Nhịp chớp không đều nhưng lặp lại đúng mỗi lần xem */
export function blinkAt(time: number, seed: number, mood: MoodSpec): number {
  const period = mood.lid > 1.2 ? 5.4 : 3.3;
  const slot = Math.floor((time + seed) / period);
  const at = 0.4 + ((Math.sin(slot * 12.9898 + seed) * 43758.5453) % 1 + 1) % 1 * (period - 1.2);
  const u = (time + seed) - slot * period - at;
  const one = (x: number) => (x < 0 || x > 0.2 ? 0 : x < 0.07 ? smoothstep(x / 0.07) : 1 - smoothstep((x - 0.09) / 0.11));
  // Thỉnh thoảng chớp hai cái liền
  return Math.max(one(u), slot % 3 === 1 ? one(u - 0.28) : 0);
}

const n = (v: number) => v.toFixed(1);

/** Mặt nhìn nghiêng, hàm dưới xoay quanh khớp hàm khi há miệng. `jaw` 0 trùng với nét gốc */
export function headProfile(jaw: number, mouth: number): string {
  const x = (v: number, k: number) => n(v - jaw * k);
  const y = (v: number, k: number) => n(v + jaw * k);
  const lip = mouth * 1.6;
  const gap = jaw > 0.04 ? `L${n(20 - jaw * 4)},${n(24 + jaw * 3)}L${x(33, 7)},${y(25, 11)}` : "";
  return `M-8,-42C18,-44 32,-28 32,-12L31,-6C32,-2 40,6 41,10C40,14 34,14 33,16C37,${n(19 - lip * 0.4)} 37,${n(22 - lip)} 34,${n(23 - lip)}${gap}C${x(37, 7)},${y(26, 12)} ${x(36, 7)},${y(29, 13)} ${x(33, 7)},${y(30, 13)}C${x(36, 8)},${y(36, 13)} ${x(30, 9)},${y(43, 13)} ${x(20, 9)},${y(42, 12)}C${x(8, 5)},${y(40, 8)} 0,34 -4,28C-10,35 -22,34 -28,27C-35,19 -40,8 -40,-6C-40,-30 -26,-41 -8,-42Z`;
}

/** Các mặt không có mắt, hoặc đã có mắt riêng của cõi khác */
export const hasLivingFace = (a: ActorConfig): boolean =>
  !/^(ghost_|jiangshi|demon)/.test(a.base) && !/faceless|headless|hollow|talisman|bleeding|sewn|creepy|weeping_ghost|pale_corpse/.test(a.face);
