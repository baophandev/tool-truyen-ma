import type { DirectorSceneScript, FilmGenreId, MusicId, SoundEffectId } from "../types";
import type { ThumbBackdropId, ThumbFontId, ThumbnailSpec, ThumbScene, ThumbTextColor } from "../thumbnail/spec";

/**
 * INTRO: vài giây mở màn đứng trước cảnh 1, để người xem tò mò rồi mới thấy tên phim.
 * Gồm vài khoảnh khắc cắt nhanh, cuối cùng luôn là tên phim. Lúc xuất, intro là một đoạn nối phía trước,
 * nên giọng đọc và phụ đề của phim tự lùi theo, không phải tính lại gì.
 */
export type IntroMove = "push_in" | "pull_out" | "pan_left" | "pan_right" | "shake" | "still";
export type IntroCut = "cut" | "whip" | "flash" | "black";
export type IntroTextAt = "center" | "bottom" | "top" | "left" | "right";
/** Tiếng riêng của intro, công cụ tự tạo nên không cần file */
export type IntroSoundId = "intro_boom" | "intro_whoosh" | "intro_riser" | "intro_chime" | "intro_pop" | "intro_tick";
export type IntroSound = "auto" | "none" | IntroSoundId | SoundEffectId;

interface ShotBase {
  id: string;
  seconds: number;
  text: string;
  highlight: string;
  textAt: IntroTextAt;
  move: IntroMove;
  /** Cách vào hình này từ hình trước */
  cut: IntroCut;
  sound: IntroSound;
}
/** Một khoảnh khắc thật của phim, đang chuyển động */
export interface SceneShot extends ShotBase { kind: "scene"; scene: ThumbScene }
/** Hình dựng riêng như ảnh bìa: nền rực, người là bóng đen thật to */
export interface ArtShot extends ShotBase { kind: "art"; art: ThumbnailSpec }
/** Chỉ có chữ trên nền tối */
export interface TextShot extends ShotBase { kind: "text" }
/** Tên phim, luôn đứng cuối */
export interface TitleShot extends ShotBase { kind: "title"; tagline: string; art: ThumbnailSpec }
export type IntroShot = SceneShot | ArtShot | TextShot | TitleShot;

export interface IntroSpec {
  id: string;
  /** Vì sao người xem sẽ ở lại, viết cho người làm phim đọc */
  idea: string;
  /** Đang được ghép vào đầu phim. Mỗi phim nhiều nhất một intro có dấu này */
  used: boolean;
  backdrop: ThumbBackdropId;
  textColor: ThumbTextColor;
  font: ThumbFontId;
  music: MusicId;
  musicVolume: number;
  shots: IntroShot[];
}

export const MOVES: Record<IntroMove, string> = { push_in: "Tiến lại gần", pull_out: "Lùi ra xa", pan_left: "Lướt sang trái", pan_right: "Lướt sang phải", shake: "Rung mạnh", still: "Gần như đứng yên" };
export const CUTS: Record<IntroCut, string> = { cut: "Cắt thẳng", whip: "Vụt tới", flash: "Loé sáng", black: "Tối đi rồi hiện" };
export const TEXT_AT: Record<IntroTextAt, string> = { center: "Giữa", bottom: "Dưới", top: "Trên", left: "Trái", right: "Phải" };
export const KINDS: Record<IntroShot["kind"], string> = { scene: "Lấy từ phim", art: "Hình dựng riêng", text: "Chỉ có chữ", title: "Tên phim" };
export const SOUNDS: Record<IntroSound, string> = {
  auto: "Tự chọn", none: "Không có",
  intro_boom: "Tiếng dội trầm", intro_whoosh: "Tiếng vụt qua", intro_riser: "Tiếng dâng dần", intro_chime: "Tiếng chuông trong", intro_pop: "Tiếng bật vui", intro_tick: "Tiếng đồng hồ",
  sfx_heartbeat_fast: "Tim đập", sfx_door_creak: "Cửa kẽo kẹt", sfx_wooden_knock: "Gõ gỗ", sfx_footstep_wood: "Bước chân", sfx_thunder_crack: "Sấm", sfx_glass_shatter: "Kính vỡ", sfx_scream_terror: "Tiếng thét",
  sfx_water_splash: "Nước bắn", sfx_ghost_whisper: "Thì thầm", sfx_ritual_bell: "Chuông ngân", sfx_knife_slash: "Tiếng dao", sfx_phone_buzz: "Điện thoại rung",
  sfx_clock_chime: "Đồng hồ điểm", sfx_metal_clank: "Kim loại va nhau", sfx_shock_sting: "Cú nhấn giật mình",
};
export const MUSICS: Record<MusicId, string> = { none: "Không có nhạc", mus_mystery: "Điều tra, nghi ngờ", mus_dark: "Ma quái, bất an", mus_chase: "Gấp gáp", mus_sad: "Buồn", mus_warm: "Ấm áp", mus_hope: "Hy vọng", mus_wonder: "Cổ tích, phép màu", mus_playful: "Vui nhộn" };
export const GENRE_MUSIC: Record<FilmGenreId, MusicId> = { horror: "mus_dark", detective: "mus_mystery", drama: "mus_warm", fairy_tale: "mus_wonder", comedy: "mus_playful", adventure: "mus_chase" };

export const SHOT_MIN = 0.6;
export const SHOT_MAX = 5;
export const MAX_SHOTS = 6;
/** Dài hơn mức này thì người xem bắt đầu bỏ đi trước khi phim mở */
export const LONG_INTRO = 10;

export const introSeconds = (spec: IntroSpec) => Math.round(spec.shots.reduce((sum, s) => sum + s.seconds, 0) * 30) / 30;
export const usedIntro = (intros: IntroSpec[] | undefined) => intros?.find((i) => i.used);
/** Chọn intro ghép vào phim, hoặc bỏ chọn hết */
export const markUsed = (intros: IntroSpec[], id: string | null): IntroSpec[] => intros.map((i) => (i.used === (i.id === id) ? i : { ...i, used: i.id === id }));

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;
/** Chữ phải ở lại đủ lâu để đọc xong */
export const readingSeconds = (text: string) => (wordsIn(text) ? 0.6 + wordsIn(text) * 0.2 : 0);

/** Hình nào đang chiếu ở giây `t` */
export function shotAt(spec: IntroSpec, t: number): { index: number; shot: IntroShot; local: number; start: number } {
  let start = 0;
  for (let index = 0; index < spec.shots.length; index++) {
    const shot = spec.shots[index];
    if (t < start + shot.seconds || index === spec.shots.length - 1) return { index, shot, start, local: Math.max(0, Math.min(shot.seconds, t - start)) };
    start += shot.seconds;
  }
  throw new Error("Intro chưa có hình nào");
}
export const shotStart = (spec: IntroSpec, index: number) => spec.shots.slice(0, index).reduce((sum, s) => sum + s.seconds, 0);

/** Tiếng của intro, viết thành một cảnh câm để đi chung đường với tiếng của phim, lúc nghe thử lẫn lúc xuất */
export function introSound(spec: IntroSpec, scenes: DirectorSceneScript[]): DirectorSceneScript {
  const sfx: { id: IntroSoundId | SoundEffectId; atTimeSec: number; volume: number; durationSec?: number }[] = [];
  const hard = spec.font === "block";
  let start = 0;
  spec.shots.forEach((shot, i) => {
    const add = (id: IntroSoundId | SoundEffectId, volume: number, lead = 0) => sfx.push({ id, atTimeSec: Math.max(0, start - lead), volume });
    if (shot.sound !== "auto") {
      if (shot.sound !== "none") add(shot.sound, shot.kind === "title" ? 1 : 0.8);
    } else if (shot.kind === "title") {
      if (hard && start > 1.7) add("intro_riser", 0.55, 1.6);
      add(hard ? "intro_boom" : spec.font === "round" ? "intro_pop" : "intro_chime", 1);
    } else if (shot.cut === "whip" && i) add("intro_whoosh", 0.7, 0.14);
    else if (hard && !i) add("intro_boom", 0.6);
    // Tiếng vốn có của khoảnh khắc đó trong phim: tiếng thét, tiếng cửa
    if (shot.kind === "scene") {
      const from = shot.scene.at;
      for (const cue of scenes.find((s) => s.scene_id === shot.scene.id)?.audio?.sfx ?? []) {
        const after = cue.atTimeSec - from;
        if (after < -0.05 || after >= shot.seconds - 0.1) continue;
        sfx.push({ id: cue.id, atTimeSec: start + Math.max(0, after), volume: cue.volume ?? 1, durationSec: cue.durationSec && Math.min(cue.durationSec, shot.seconds - Math.max(0, after)) });
      }
    }
    start += shot.seconds;
  });
  return {
    scene_id: `intro_${spec.id}`, theme: "modern_indoor", duration_sec: introSeconds(spec), dialogue: "", actors: [], environment_items: [], details: [],
    lighting: { sky_preset: "foggy_night", fog_density: 0 },
    // Bộ trộn tiếng nhận mọi mã; mã "intro_" do sounds.ts tạo ra
    audio: { ambience: "none", music: spec.music, music_volume: spec.musicVolume, voiceFx: "normal", sfx: sfx as { id: SoundEffectId; atTimeSec: number; volume: number }[] },
  } as DirectorSceneScript;
}
