import { getDefaultCostumeForBase } from "./layoutRouter";
import type { ActorConfig, DirectorSceneScript, NamedCharacterPreset } from "./types";

/**
 * NHÂN VẬT CỦA CẢ PHIM
 * Bề ngoài của một người được ghi lại ở từng cảnh, và ghi thêm một lần trong rắc-co. File này gom các chỗ đó về một,
 * để đổi một lần là mọi cảnh và rắc-co cùng đổi.
 */
export type CastLook = Required<Pick<ActorConfig, "base" | "costume" | "face" | "headItem" | "shoulderItem" | "legItem" | "accentColor" | "accentPart" | "scale">>;
export type LookField = keyof CastLook;
export const LOOK_NAMES: Record<LookField, string> = {
  base: "dáng người", costume: "quần áo", face: "khuôn mặt, tóc", headItem: "đồ trên đầu", shoulderItem: "đồ trên vai", legItem: "đồ ở chân", accentColor: "màu nhận dạng", accentPart: "món mang màu", scale: "kích thước",
};
const FIELDS = Object.keys(LOOK_NAMES) as LookField[];

export interface CastEntry {
  id: string;
  name: string;
  description: string;
  /** Bề ngoài ở phần lớn các cảnh. Chưa có cảnh nào thì lấy trong rắc-co */
  look: CastLook;
  /** Món cầm ở quá nửa số cảnh, coi như một phần dáng của người đó */
  held: ActorConfig["heldItem"];
  /** Số thứ tự các cảnh có người này, tính từ 0 */
  scenes: number[];
  /** Những cảnh ăn mặc khác phần còn lại */
  odd: { index: number; fields: LookField[] }[];
  /** Rắc-co đang ghi khác với phim ở những chỗ này. Rỗng khi khớp, hoặc khi rắc-co chưa có người này */
  stale: LookField[];
  inRaccord: boolean;
}

/** Bề ngoài của một người trong một cảnh, chỗ bỏ trống thì điền đúng thứ công cụ sẽ vẽ */
export const lookOfActor = (a: ActorConfig): CastLook => ({
  base: a.base, costume: a.costume ?? getDefaultCostumeForBase(a.base), face: a.face ?? "face_calm", headItem: a.headItem ?? "none", shoulderItem: a.shoulderItem ?? "none", legItem: a.legItem ?? "none",
  accentColor: a.accentColor ?? "none", accentPart: a.accentPart ?? "auto", scale: a.scale ?? 1,
});
const lookOfPreset = (c: NamedCharacterPreset): CastLook =>
  lookOfActor({ base: c.base, costume: c.costume, face: c.face, headItem: c.defaultHeadItem, shoulderItem: c.defaultShoulderItem, legItem: c.defaultLegItem, accentColor: c.defaultAccentColor, accentPart: c.defaultAccentPart, scale: c.scale } as ActorConfig);

/** Không mang màu thì "món mang màu" không ai thấy, khác nhau cũng không sao */
const differs = (a: CastLook, b: CastLook) =>
  FIELDS.filter((f) => a[f] !== b[f] && !(f === "accentPart" && a.accentColor === "none" && b.accentColor === "none"));

const mostCommon = <T,>(list: T[]): T => {
  const count = new Map<T, number>();
  for (const v of list) count.set(v, (count.get(v) ?? 0) + 1);
  return [...count].reduce((best, now) => (now[1] > best[1] ? now : best))[0];
};
const plainName = (id: string) => id.replace(/^(char|nv|actor)_/, "").replace(/_/g, " ").replace(/(^| )\p{L}/gu, (c) => c.toUpperCase());

/** Mọi người của phim, ai có nhiều cảnh nhất đứng đầu */
export function castList(scenes: DirectorSceneScript[], raccord: NamedCharacterPreset[]): CastEntry[] {
  const seen = new Map<string, { index: number; actor: ActorConfig }[]>();
  scenes.forEach((s, index) => s.actors?.forEach((actor) => seen.set(actor.id, [...(seen.get(actor.id) ?? []), { index, actor }])));
  const ids = [...new Set([...raccord.map((c) => c.id), ...seen.keys()])];
  return ids.map((id): CastEntry => {
    const preset = raccord.find((c) => c.id === id);
    const at = (seen.get(id) ?? []).map((x) => ({ ...x, look: lookOfActor(x.actor) }));
    const look = at.length ? (Object.fromEntries(FIELDS.map((f) => [f, mostCommon(at.map((x) => x.look[f]))])) as unknown as CastLook) : lookOfPreset(preset!);
    const held = at.length ? mostCommon(at.map((x) => x.actor.heldItem ?? "none")) : preset?.defaultHeldItem ?? "none";
    const holding = at.filter((x) => (x.actor.heldItem ?? "none") === held).length;
    return {
      id, look,
      name: preset?.name || at.find((x) => x.actor.name)?.actor.name || plainName(id),
      description: preset?.description ?? "",
      held: !at.length || holding * 2 > at.length ? held : "none",
      scenes: [...new Set(at.map((x) => x.index))],
      odd: at.map((x) => ({ index: x.index, fields: differs(x.look, look) })).filter((x) => x.fields.length),
      stale: preset && at.length ? differs(lookOfPreset(preset), look) : [],
      inRaccord: Boolean(preset),
    };
  }).sort((a, b) => b.scenes.length - a.scenes.length);
}

/** Người này đứng một mình, để vẽ hình xem trước */
export const actorOf = (e: Pick<CastEntry, "id" | "name" | "look" | "held">): ActorConfig => ({ id: e.id, name: e.name, ...e.look, heldItem: e.held, pose: "pose_standing", facing: "right", slot: "center" });

const presetWith = (old: NamedCharacterPreset | undefined, e: CastEntry, look: CastLook, name: string, description: string): NamedCharacterPreset => ({
  defaultHeldItem: e.held ?? "none", defaultHeldHand: "right", ...old,
  id: e.id, name, description, base: look.base, costume: look.costume, face: look.face,
  defaultHeadItem: look.headItem, defaultShoulderItem: look.shoulderItem, defaultLegItem: look.legItem, defaultAccentColor: look.accentColor, defaultAccentPart: look.accentPart, scale: look.scale,
});

export interface CastChange { look?: Partial<CastLook>; name?: string; description?: string }
export interface CastState { scenes: DirectorSceneScript[]; characters: NamedCharacterPreset[] }

/**
 * Đổi một người ở cả phim. Cảnh nào đang mặc khác thì giữ nguyên chỗ khác đó, trừ khi `everywhere`.
 * Kích thước đổi theo tỉ lệ: cảnh cho người đó nhỏ lại vì đứng xa thì vẫn nhỏ hơn đúng chừng ấy.
 */
export function changeCast(state: CastState, id: string, change: CastChange, everywhere = false): CastState {
  const entry = castList(state.scenes, state.characters).find((e) => e.id === id);
  if (!entry) return state;
  const look = { ...entry.look, ...change.look };
  const touched = (Object.keys(change.look ?? {}) as LookField[]).filter((f) => f !== "scale");
  const ratio = look.scale / entry.look.scale;
  const dress = (a: ActorConfig): ActorConfig => {
    const now = lookOfActor(a);
    const patch: Partial<ActorConfig> = Object.fromEntries(touched.filter((f) => now[f] !== look[f] && (everywhere || now[f] === entry.look[f])).map((f) => [f, look[f]]));
    if (everywhere && change.look?.scale !== undefined ? now.scale !== look.scale : ratio !== 1) patch.scale = everywhere ? look.scale : Math.round(now.scale * ratio * 1000) / 1000;
    if (change.name !== undefined && a.name !== change.name) patch.name = change.name;
    return Object.keys(patch).length ? { ...a, ...patch } : a;
  };
  const scenes = state.scenes.map((s) => {
    if (!s.actors?.some((a) => a.id === id)) return s;
    const actors = s.actors.map((a) => (a.id === id ? dress(a) : a));
    return actors.some((a, i) => a !== s.actors[i]) ? { ...s, actors } : s;
  });
  const old = state.characters.find((c) => c.id === id);
  const preset = presetWith(old, entry, look, change.name ?? entry.name, change.description ?? entry.description);
  return { scenes, characters: old ? state.characters.map((c) => (c === old ? preset : c)) : [...state.characters, preset] };
}

/** Lấy bề ngoài và tên của những người này đem sang phim khác. Người phim kia chưa có thì thêm vào rắc-co */
export function bringCast(to: CastState, people: CastEntry[]): CastState {
  return people.reduce((state, p) => {
    if (castList(state.scenes, state.characters).some((e) => e.id === p.id)) return changeCast(state, p.id, { look: p.look, name: p.name, ...(p.description ? { description: p.description } : {}) });
    return { ...state, characters: [...state.characters, presetWith(undefined, p, p.look, p.name, p.description)] };
  }, to);
}
