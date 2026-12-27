import type { SceneEvent, SceneEventId, ScreenState } from "./types";
import { smoothstep } from "./silhouette/geometry";

/**
 * SỰ KIỆN GIỮA CẢNH: đèn tắt, màn hình nhiễu, cửa mở, đồ vật hiện ra.
 * `target` là id đạo cụ, id đồ trên bàn, id nhân vật hoặc asset_id. Không có target = cả căn phòng.
 */
export const EVENT_NAMES: Record<SceneEventId, string> = {
  lights_off: "Tắt đèn", lights_on: "Bật đèn", flicker: "Đèn chập chờn", flash: "Loé sáng",
  screen: "Màn hình đổi", show: "Hiện ra", hide: "Biến mất", shake: "Rung lắc", open: "Mở cửa", close: "Đóng cửa", move: "Dịch chuyển",
};
export const EVENT_IDS = Object.keys(EVENT_NAMES) as SceneEventId[];
export const SCREEN_NAMES: Record<ScreenState, string> = { on: "Bình thường", static: "Nhiễu sóng", white: "Trắng xoá", gray: "Xám đặc", alert: "Bật khung báo", off: "Tắt" };
export const SCREEN_STATES = Object.keys(SCREEN_NAMES) as ScreenState[];

export interface PropState {
  opacity: number;
  dx: number;
  dy: number;
  /** 0 đến 1: đang rung mạnh cỡ nào */
  shake: number;
  /** 0 đóng, 1 mở hẳn */
  open: number;
  /** Đèn của món này: 0 tắt, 1 sáng */
  lit: number;
  screen: ScreenState;
  /** Giây kể từ lúc hiện ra, để đồ trên bàn trượt vào khung */
  arrived: number;
}

const RESTING: PropState = { opacity: 1, dx: 0, dy: 0, shake: 0, open: 0, lit: 1, screen: "on", arrived: Infinity };

/** Một nhịp tối rồi sáng lại. Không ngắn hơn 0,4 giây: chớp quá 3 lần mỗi giây thì mỏi mắt và có thể hại người nhạy với ánh sáng */
const FLICKER_BEAT = 0.42;
/**
 * Chập chờn không đều nhưng lặp lại giống hệt ở mỗi lần xem. `u` là số giây kể từ lúc đèn bắt đầu chập chờn.
 * Mỗi nhịp hụt sáng một lần, lúc sâu lúc nông, sáng lên từ từ hơn là tắt đi như bóng đèn thật.
 */
const flickerAt = (u: number) => {
  const beat = Math.floor(u / FLICKER_BEAT);
  const k = u - beat * FLICKER_BEAT;
  const odd = Math.abs(Math.sin((beat + 1) * 12.9898) * 43758.5453) % 1;
  const depth = 0.45 + 0.4 * odd;
  const dip = 0.12 + 0.1 * ((odd * 7) % 1);
  return 1 - depth * smoothstep(k / 0.04) * (1 - smoothstep((k - dip) / 0.12));
};

/** Lệnh ở giây 0, ngắn không kịp thấy: đã như vậy từ trước khi mở cảnh */
const settled = (e: SceneEvent) => e.atSec <= 0 && (e.lastsSec ?? 1) <= 0.05;

export function propStateAt(events: SceneEvent[] | undefined, ids: (string | undefined)[], time: number): PropState {
  const own = events?.filter((e) => e.target !== undefined && ids.includes(e.target));
  if (!own?.length) return RESTING;
  const s: PropState = { ...RESTING };
  // Món có lệnh "hiện ra" trước mọi lệnh ẩn thì lúc đầu chưa có mặt
  if (own.find((e) => e.do === "show" || e.do === "hide")?.do === "show") s.opacity = 0;
  if (own.find((e) => e.do === "open" || e.do === "close")?.do === "close") s.open = 1;
  if (own.find((e) => e.do === "lights_off" || e.do === "lights_on")?.do === "lights_on") s.lit = 0;
  for (const e of own) {
    const u = time - e.atSec;
    if (u < 0) continue;
    // Có sẵn từ cảnh trước thì khung hình đầu tiên đã phải thấy như vậy
    const k = (fallback: number) => settled(e) ? 1 : smoothstep(u / Math.max(0.05, e.lastsSec ?? fallback));
    switch (e.do) {
      case "show": s.opacity = k(0.5); s.arrived = u; break;
      case "hide": s.opacity = 1 - k(0.5); break;
      case "move": s.dx += (e.toOffsetX ?? 0) * k(1); s.dy += (e.toOffsetY ?? 0) * k(1); break;
      case "open": s.open = k(0.9); break;
      case "close": s.open = 1 - k(0.7); break;
      case "shake": if (u < (e.lastsSec ?? 1)) s.shake = 1 - 0.5 * (u / (e.lastsSec ?? 1)); break;
      case "lights_off": s.lit = 0; break;
      case "lights_on": s.lit = 1; break;
      case "flicker": if (u < (e.lastsSec ?? 1.5)) s.lit = flickerAt(u); break;
      case "screen": if (e.lastsSec === undefined || u < e.lastsSec) s.screen = e.state ?? "static"; break;
    }
  }
  return s;
}

/** Độ tối của cả căn phòng (0 sáng như thường, 1 tắt hết đèn) và cú loé sáng */
export function roomLightAt(events: SceneEvent[] | undefined, time: number, unstable: boolean): { dark: number; flash: number } {
  let dark = 0;
  let flash = 0;
  const own = events?.filter((e) => !e.target) ?? [];
  if (own.find((e) => e.do === "lights_off" || e.do === "lights_on")?.do === "lights_on") dark = 1;
  let steady = dark === 0;
  for (const e of own) {
    const u = time - e.atSec;
    if (u < 0) continue;
    if (e.do === "lights_off") { dark = settled(e) ? 1 : smoothstep(u / (e.lastsSec ?? 0.08)); steady = false; }
    // Đèn huỳnh quang nháy hai cái rồi mới sáng hẳn
    if (e.do === "lights_on") { dark = u < 0.5 && !settled(e) ? (Math.sin(u * 22) > 0.3 ? 0.35 : 0.95) : 0; steady = u > 0.5 || settled(e); }
    if (e.do === "flicker" && u < (e.lastsSec ?? 1.5)) dark = Math.max(dark, 1 - flickerAt(u));
    if (e.do === "flash") flash = Math.max(flash, Math.exp(-u * 7) * 0.85);
  }
  // Bóng đèn ống cũ: thỉnh thoảng hụt sáng rất nhẹ
  if (unstable && steady) {
    const c = time % 5.3;
    if ((c > 3.1 && c < 3.17) || (c > 3.27 && c < 3.31)) dark = Math.max(dark, 0.2);
  }
  return { dark, flash };
}
