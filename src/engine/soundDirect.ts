import { wordTimes } from "./speechTiming";
import type { AmbientSoundId, AudioSfxCue, DirectorSceneScript, FilmGenreId, MusicId, SceneAudioConfig, SoundEffectId } from "./types";
import { quotedWords } from "./whoIsWho";
import { isByHand } from "./handEdits";

/** Tiếng động mà lời kể gọi thẳng ra. `lead`: tiếng vang lên sớm hơn chữ bấy nhiêu giây */
interface Noise { id: SoundEffectId; name: string; says: string[]; volume: number; lasts?: number; lead?: number; /** Câu phải có một trong các chữ này */ with?: string[] }
const NOISES: Noise[] = [
  { id: "sfx_scream_terror", name: "Tiếng thét", says: ["tiếng thét", "tiếng hét", "thét lên", "hét lên", "thét thất thanh", "hét thất thanh", "rú lên"], volume: 0.9 },
  { id: "sfx_thunder_crack", name: "Tiếng sấm", says: ["tiếng sấm", "sấm nổ", "sấm rền", "sét đánh", "tiếng sét", "chớp giật"], volume: 0.8 },
  { id: "sfx_clock_chime", name: "Tiếng đồng hồ điểm", says: ["vừa điểm", "điểm đúng", "điểm chuông", "điểm giờ", "điểm một", "điểm hai", "điểm ba", "điểm bốn", "điểm năm", "điểm sáu", "điểm bảy", "điểm tám", "điểm chín", "điểm mười", "điểm nửa"], volume: 0.7, with: ["đồng", "chuông"] },
  { id: "sfx_glass_shatter", name: "Tiếng kính vỡ", says: ["vỡ tan", "vỡ toang", "vỡ vụn", "vỡ choang", "tiếng loảng xoảng"], volume: 0.8, with: ["kính", "gương", "ly", "cốc", "tách", "chén", "bát", "bình", "chai", "đèn", "xoảng"] },
  { id: "sfx_metal_clank", name: "Tiếng phá khoá", says: ["phá khóa", "phá khoá", "cạy khóa", "cạy khoá", "bẻ khóa", "bẻ khoá", "phá ổ", "tiếng kim loại", "tiếng xích"], volume: 0.7 },
  { id: "sfx_wooden_knock", name: "Tiếng gõ cửa", says: ["tiếng gõ cửa", "tiếng đập cửa"], volume: 0.9 },
  { id: "sfx_door_creak", name: "Tiếng cửa kẽo kẹt", says: ["kẽo kẹt", "cọt kẹt", "cửa bật mở", "cửa từ từ mở", "cửa hé mở", "đẩy cửa"], volume: 0.7 },
  { id: "sfx_footstep_wood", name: "Tiếng bước chân", says: ["tiếng bước chân", "tiếng chân", "chạy vội", "bước lên cầu", "chạy lên", "chạy xuống"], volume: 0.6, lasts: 2.2 },
  { id: "sfx_phone_buzz", name: "Tiếng điện thoại", says: ["điện thoại rung", "điện thoại reo", "điện thoại đổ", "chuông điện thoại", "máy rung lên"], volume: 0.8 },
  { id: "sfx_heartbeat_fast", name: "Tiếng tim đập", says: ["tim đập", "trống ngực", "tim tôi", "tim như", "nhịp tim"], volume: 0.8, lasts: 3 },
  { id: "sfx_water_splash", name: "Tiếng nước", says: ["nước bắn", "rơi tõm", "rơi xuống nước", "nhảy xuống sông", "tiếng nước"], volume: 0.7 },
  { id: "sfx_ghost_whisper", name: "Tiếng thì thầm", says: ["tiếng thì thầm", "tiếng thì thào"], volume: 0.7 },
  { id: "sfx_ritual_bell", name: "Tiếng chuông", says: ["tiếng chuông", "tiếng mõ", "tiếng khánh", "chuông chùa"], volume: 0.6 },
  { id: "sfx_shock_sting", name: "Cú nhấn giật mình", says: ["nằm gục", "cảnh tượng", "thi thể", "xác chết", "ngừng đập", "đã chết", "vết máu", "vũng máu"], volume: 0.6, lead: 0.1 },
];
/** Mọi tiếng động có trong kho và tên để đọc */
export const SFX_NAMES = { ...Object.fromEntries(NOISES.map((n) => [n.id, n.name])), sfx_knife_slash: "Tiếng dao chém" } as Record<SoundEffectId, string>;
export const SFX_IDS = Object.keys(SFX_NAMES) as SoundEffectId[];
const NOT_REAL = new Set(["không", "chưa", "chẳng", "đừng", "như", "tưởng"]);
const MOST = 3;

export function soundsTold(scene: DirectorSceneScript): { cue: AudioSfxCue; name: string; words: string }[] {
  if (scene.footage && scene.footage.sound !== "scene") return [];
  const duration = scene.duration_sec || 6;
  const words = wordTimes(scene.dialogue ?? "", duration);
  const quoted = quotedWords(words);
  const found: { cue: AudioSfxCue; name: string; words: string }[] = [];
  for (const n of NOISES) {
    for (let i = 0; i < words.length; i++) {
      const say = quoted[i] ? undefined : n.says.find((s) => s.split(" ").every((p, k) => words[i + k]?.word === p));
      if (!say || words.slice(Math.max(0, i - 3), i).some((w) => NOT_REAL.has(w.word))) continue;
      if (n.with && !words.slice(Math.max(0, i - 9), i + 6).some((w) => n.with!.includes(w.word))) continue;
      const atTimeSec = Math.round(Math.max(0, words[i].at - (n.lead ?? 0)) * 100) / 100;
      if (atTimeSec > duration - 0.4) continue;
      const count = say.split(" ").length;
      found.push({ name: n.name, words: words.slice(i, i + count).map((w) => w.raw.replace(/^["“'‘(]+|["”'’),.;:!?…]+$/g, "")).join(" "), cue: { id: n.id, atTimeSec, volume: n.volume, ...(n.lasts ? { durationSec: Math.min(n.lasts, duration - atTimeSec) } : {}) } });
      break;
    }
  }
  // Cú nhấn chỉ dùng khi lúc đó chưa có tiếng nào khác, nếu không thì thành ồn
  const quiet = found.filter((f) => f.cue.id !== "sfx_shock_sting" || ![...found.filter((o) => o !== f).map((o) => o.cue), ...(scene.audio?.sfx ?? [])].some((c) => Math.abs(c.atTimeSec - f.cue.atTimeSec) < 2.5));
  return quiet.sort((a, b) => a.cue.atTimeSec - b.cue.atTimeSec).slice(0, MOST);
}

export const MUSIC_NAMES: Record<MusicId, string> = { none: "không có nhạc", mus_warm: "ấm áp", mus_sad: "buồn", mus_wonder: "cổ tích", mus_mystery: "điều tra", mus_chase: "gấp gáp", mus_playful: "vui nhộn", mus_dark: "ma quái, bất an", mus_hope: "hy vọng" };
/** Thể loại nào thì lúc căng, lúc gấp, lúc buồn dùng bản nào */
const TENSE: Record<FilmGenreId, MusicId> = { horror: "mus_dark", detective: "mus_dark", drama: "mus_sad", fairy_tale: "mus_mystery", comedy: "mus_mystery", adventure: "mus_chase" };
const SCARY = /thét|hét|máu|thi thể|xác chết|nằm gục|ngừng đập|đã chết|hồn ma|bóng ma|kinh hoàng|rợn|biến mất/;
const HURRY = /rượt|đuổi theo|bỏ chạy|chạy trốn|chạy thục mạng|lao theo|tháo chạy/;
const GRIEF = /khóc|nức nở|nước mắt|tang|thương xót|ân hận|xin lỗi|vĩnh biệt/;

/** Bản đi cùng, để một bản chạy quá lâu thì có chỗ đổi mà không lạc giọng phim */
const PARTNER: Partial<Record<MusicId, MusicId>> = { mus_mystery: "mus_dark", mus_dark: "mus_mystery", mus_sad: "mus_warm", mus_warm: "mus_sad", mus_wonder: "mus_mystery", mus_hope: "mus_warm", mus_chase: "mus_dark" };
/** Một bản nhạc chạy liền từng này cảnh là quá lâu, chừng ba phút */
const LONG_RUN = 14;
/** Một đoạn nhạc ngắn nhất và dài nhất mấy cảnh, khi phải tự chia */
const SECTION = [6, 10];

/** Bản nhạc của riêng cảnh, chưa tính phần công cụ đổi */
const ownMusic = (s: DirectorSceneScript): MusicId => {
  const { music = "none", auto_music } = s.audio ?? {};
  return auto_music && auto_music.to === music && !isByHand(s, "music") ? auto_music.from : music;
};

/**
 * Nhạc không được đều từ đầu tới cuối. Trả về bản mới của từng cảnh cần đổi.
 * - Phim từ năm cảnh trở lên mà chỉ có một bản: cảnh cao trào đổi sang bản hợp hơn.
 * - Phim dài mà một bản chạy liền quá lâu: chia thành từng đoạn theo nơi chốn, đoạn chẵn đổi sang bản đi cùng.
 * Cảnh người dùng tự chọn nhạc thì không đụng tới. Phần đầu phim tính ra sao không phụ thuộc phần sau, nên nạp từng lượt vẫn ra như nạp một lần.
 */
export function varyMusic(scenes: DirectorSceneScript[], genre?: FilmGenreId): (MusicId | undefined)[] {
  const out: (MusicId | undefined)[] = scenes.map(() => undefined);
  const own = scenes.map(ownMusic);
  const free = (i: number) => own[i] !== "none" && !isByHand(scenes[i], "music");
  const single = scenes.length >= 5 && new Set(own.filter((m) => m !== "none")).size === 1;
  // Cảnh im tiếng xen giữa không làm đứt đoạn: hết im thì vẫn là bản đó
  for (let from = 0; from < scenes.length; ) {
    const only = own[from];
    if (only === "none") { from++; continue; }
    let to = from;
    while (to < scenes.length && (own[to] === only || own[to] === "none")) to++;
    if (single || to - from >= LONG_RUN) varyRun(scenes, from, to, only, genre, free, out);
    from = to;
  }
  return out;
}

function varyRun(scenes: DirectorSceneScript[], from: number, to: number, only: MusicId, genre: FilmGenreId | undefined, free: (i: number) => boolean, out: (MusicId | undefined)[]) {
  const wanted = (i: number): MusicId | undefined => {
    const text = (scenes[i].dialogue ?? "").toLowerCase().normalize("NFC").replace(/["“][^"”]*["”]/g, " ");
    // Ngoài lời thoại thì mới tính, và phải có thật chứ không phải "không một giọt nước mắt"
    const has = (re: RegExp) => { const m = re.exec(text); return Boolean(m && !/(không|chưa|chẳng)[^.,;]{0,24}$/.test(text.slice(0, m.index))); };
    const want = has(HURRY) ? "mus_chase" : has(SCARY) ? TENSE[genre ?? "horror"] : has(GRIEF) ? "mus_sad" : undefined;
    return want === only ? undefined : want;
  };
  const partner = to - from >= LONG_RUN ? PARTNER[only] : undefined;
  // Chia đoạn: đủ dài mà sang nơi khác hoặc sang hồi mới thì ngắt, quá dài thì cũng ngắt
  let start = from, odd = false;
  for (let i = from; i < to; i++) {
    const long = i - start;
    if (long >= SECTION[1] || (long >= SECTION[0] && (scenes[i].chapterTitle || scenes[i].place !== scenes[i - 1].place))) { start = i; odd = !odd; }
    if (!free(i)) continue;
    const want = wanted(i);
    if (want) out[i] = want;
    else if (partner && odd) out[i] = partner;
  }
  // Kẹp giữa hai cảnh cùng đổi thì đổi theo, để nhạc đi thành từng đoạn chứ không nhảy qua nhảy lại
  for (let i = from + 1; i < to - 1; i++) if (!out[i] && out[i - 1] && out[i - 1] === out[i + 1] && free(i)) out[i] = out[i - 1];
  // Đoạn ngắn mà đổi quá nửa thì bản cũ thành ngoại lệ. Giữ những cảnh đầu tiên cần đổi thôi
  if (partner) return;
  const spots: number[] = [];
  for (let i = from; i < to; i++) if (out[i]) spots.push(i);
  spots.slice(Math.ceil((to - from) / 2)).forEach((i) => { out[i] = undefined; });
}

/** Bản nhạc chạy liền lâu nhất phim: bao nhiêu giây, từ cảnh thứ mấy tới cảnh thứ mấy (tính từ 0) */
export function longestMusic(scenes: DirectorSceneScript[]): { music: MusicId; seconds: number; from: number; to: number } | null {
  type Run = { music: MusicId; seconds: number; from: number; to: number };
  let best = null as Run | null, run = null as Run | null;
  for (const [i, s] of scenes.entries()) {
    const music = s.audio?.music ?? "none";
    const lasts = s.duration_sec || 6;
    // Cảnh im nhạc là một lần tai được nghỉ
    if (music === "none") { run = null; continue; }
    const last = run as Run | null;
    run = last?.music === music ? { ...last, seconds: last.seconds + lasts, to: i } : { music, seconds: lasts, from: i, to: i };
    if (!best || run.seconds > best.seconds) best = run;
  }
  return best;
}

/**
 * Resolves effective ambience for a scene (explicit audio.ambience or smart fallback from weather/theme).
 */
export function resolveSceneAmbience(scene: DirectorSceneScript): {
  ambience: AmbientSoundId;
  volume: number;
} {
  if (scene.audio?.ambience) {
    return {
      ambience: scene.audio.ambience,
      volume: scene.audio.ambience_volume ?? 0.55,
    };
  }
  const weather = scene.weather || scene.lighting?.weather;
  if (weather === "heavy_rain" || weather === "storm_thunder" || weather === "blood_rain") {
    return { ambience: "amb_rain_heavy", volume: 0.48 };
  }
  const sky = scene.lighting?.sky_preset;
  if (sky === "clear_day" || sky === "golden_sunset" || sky === "morning_dawn") {
    return { ambience: "amb_countryside_day", volume: 0.4 };
  }
  if (scene.theme === "modern_indoor" || scene.lighting?.sky_preset === "flickering_fluorescent") {
    return { ambience: "amb_fluorescent_hum", volume: 0.42 };
  }
  if (scene.theme === "cursed_swamp") {
    return { ambience: "amb_swamp_night", volume: 0.48 };
  }
  const spooky =
    sky === "blood_moon" || sky === "eclipse_abyss" || sky === "stormy_dark" ||
    scene.actors?.some((a) => /^(ghost|demon|jiangshi)/.test(a.base));
  if (spooky) return { ambience: "amb_eerie_drone", volume: 0.45 };
  if (scene.theme === "thatched_house_interior") return { ambience: "amb_room_clock", volume: 0.5 };
  return { ambience: "amb_night_crickets", volume: 0.35 };
}

/** Cảnh chưa ghi gì về tiếng thì giữ tiếng nền tự chọn, thêm tiếng động không được làm mất nó */
export function quietAudio(scene: DirectorSceneScript): SceneAudioConfig {
  const { ambience, volume } = resolveSceneAmbience(scene);
  return { ambience, ambience_volume: volume };
}
