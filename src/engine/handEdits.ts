import type { DirectorSceneScript } from "./types";

/**
 * CHỖ NGƯỜI DÙNG ĐÃ TỰ TAY SỬA
 * Người dùng bỏ hoặc đổi một động tác, góc máy, tiếng động thì từ đó công cụ không tự thêm loại đó vào cảnh này nữa,
 * và giữ nguyên những gì còn lại. Các dấu:
 * - `act:<mã người>` động tác của một người, `camera` góc máy, `events` sự kiện, `sfx` tiếng động, `music` nhạc nền
 * - `actor:<mã người>` người đã bị bỏ khỏi cảnh, `clock` đồng hồ quả lắc đã bị bỏ
 */
export const isByHand = (scene: Pick<DirectorSceneScript, "by_hand">, mark: string) => Boolean(scene.by_hand?.includes(mark));

const CLOCK = "detail_pendulum_clock";
/** Bớt đi một món, hoặc một món công cụ thêm đã thành của người dùng */
const fewer = (before: { auto?: boolean }[] = [], after: { auto?: boolean }[] = []) =>
  after.length < before.length || after.filter((x) => x.auto).length < before.filter((x) => x.auto).length;

/** Cảnh sau khi người dùng sửa, kèm dấu của những chỗ họ vừa quyết */
export function markByHand(before: DirectorSceneScript, after: DirectorSceneScript): DirectorSceneScript {
  if (before === after || before.scene_id !== after.scene_id) return after;
  const marks: string[] = [];
  for (const a of before.actors) {
    const now = after.actors.find((x) => x.id === a.id);
    if (!now) marks.push(`actor:${a.id}`);
    else if (fewer(a.actions, now.actions)) marks.push(`act:${a.id}`);
  }
  if (fewer(before.camera?.keyframes, after.camera?.keyframes)) marks.push("camera");
  if (fewer(before.events, after.events)) marks.push("events");
  if (fewer(before.audio?.sfx, after.audio?.sfx)) marks.push("sfx");
  if ((before.audio?.music ?? "none") !== (after.audio?.music ?? "none")) marks.push("music");
  if (before.details?.some((d) => d.asset_id === CLOCK) && !after.details?.some((d) => d.asset_id === CLOCK)) marks.push("clock");
  // Đưa người đó vào lại thì dấu đã bỏ không còn đúng
  const back = (m: string) => after.actors.some((a) => m === `actor:${a.id}`);
  const all = [...new Set([...(before.by_hand ?? []), ...(after.by_hand ?? []), ...marks])].filter((m) => !back(m));
  if (all.length === (after.by_hand?.length ?? 0)) return after;
  const { by_hand: _b, ...rest } = after;
  return all.length ? { ...rest, by_hand: all } : rest;
}
