import type { AmbientSoundId, DirectorSceneScript, MusicId, SoundEffectId, VoiceFxId } from "./types";
import {
  DEFAULT_TTS_VOICE,
  VOICE_LEAD_IN_SEC,
  getCachedVoiceEntry,
} from "./ttsService";
import { footageAudio, footageFile, heardScene } from "./footage";
import { makeIntroSound } from "./intro/sounds";
import { resolveSceneAmbience } from "./soundDirect";

export { resolveSceneAmbience };

/**
 * FILE-BASED HORROR AUDIO ENGINE (public/sfx/<id>.mp3 | .wav)
 * - Loads pre-downloaded audio files from /sfx/<id>.mp3 (or .wav).
 * - If a sound file does not exist locally, cleanly skips it (no harsh synthetic noise).
 * - Supports both realtime playback (PlayerView) and OfflineAudioContext mixing (MP4 Export).
 */

const MADE_HERE = new Set(["sfx_clock_chime", "sfx_metal_clank", "sfx_shock_sting"]);
const rawBytesCache = new Map<string, Promise<ArrayBuffer | null>>();

async function fetchSfxBytes(id: string): Promise<ArrayBuffer | null> {
  if (!id || id === "none") return null;
  if (rawBytesCache.has(id)) {
    return rawBytesCache.get(id)!;
  }

  const loader = (async () => {
    // Tiếng của intro do công cụ tự tạo, không có file để tìm
    if (id.startsWith("intro_") || MADE_HERE.has(id)) return null;
    for (const ext of ["mp3", "wav", "ogg"]) {
      try {
        const res = await fetch(`/sfx/${id}.${ext}`);
        if (!res.ok) continue;
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        // Skip Vite SPA HTML fallback when file is missing
        if (ct.includes("text/html") || ct.includes("application/xhtml")) continue;
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 128) {
          return buf;
        }
      } catch {
        // Ignore missing/network errors and try next extension
      }
    }
    return null;
  })();

  rawBytesCache.set(id, loader);
  return loader;
}

/**
 * Procedural Web Audio fallback for SFX IDs that don't yet have a file in public/sfx/.
 * Works on both realtime AudioContext and OfflineAudioContext (MP4 export).
 */
function synthesizeFallbackSfxBuffer(
  ctx: BaseAudioContext,
  id: string
): AudioBuffer | null {
  const sr = ctx.sampleRate || 44100;

  if (id === "sfx_ritual_bell") {
    const dur = 2.8;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(2, len, sr);
    const partials = [
      { freq: 392, amp: 0.45, decay: 1.6 },
      { freq: 784, amp: 0.25, decay: 2.1 },
      { freq: 1188, amp: 0.14, decay: 2.8 },
      { freq: 1568, amp: 0.08, decay: 3.5 },
      { freq: 196, amp: 0.35, decay: 1.2 },
    ];
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const attack = Math.min(1, t / 0.008);
        let sample = 0;
        for (const p of partials) {
          sample += Math.sin(2 * Math.PI * p.freq * t + ch * 0.15) * p.amp * Math.exp(-t * p.decay);
        }
        data[i] = sample * attack * 0.7;
      }
    }
    return buf;
  }

  if (id === "sfx_knife_slash") {
    const dur = 0.45;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = Math.sin(Math.min(1, t / 0.06) * (Math.PI / 2)) * Math.exp(-t * 10);
        const white = Math.random() * 2 - 1;
        const high = white - prev * 0.85;
        prev = white;
        const metallic = Math.sin(2 * Math.PI * (2400 - t * 2800) * t) * 0.3;
        data[i] = (high * 0.45 + metallic) * env;
      }
    }
    return buf;
  }

  if (id === "sfx_ghost_whisper") {
    const dur = 2.0;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = Math.sin((t / dur) * Math.PI) * (0.65 + 0.35 * Math.sin(2 * Math.PI * 3.5 * t));
        const noise = Math.random() * 2 - 1;
        lp = lp * 0.88 + noise * 0.12;
        data[i] = lp * env * 1.4;
      }
    }
    return buf;
  }

  if (id === "sfx_phone_buzz") {
    const dur = 1.6;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const active = (t >= 0.05 && t <= 0.55) || (t >= 0.85 && t <= 1.35);
        if (!active) continue;
        const buzz = Math.sin(2 * Math.PI * 145 * t) * 0.5 + Math.sin(2 * Math.PI * 290 * t) * 0.25;
        data[i] = buzz * 0.6;
      }
    }
    return buf;
  }

  return makeIntroSound(ctx, id);
}

async function decodeOnContext(
  ctx: BaseAudioContext,
  id: string
): Promise<AudioBuffer | null> {
  const bytes = await fetchSfxBytes(id);
  if (!bytes) {
    return synthesizeFallbackSfxBuffer(ctx, id);
  }
  try {
    return await ctx.decodeAudioData(bytes.slice(0));
  } catch {
    return synthesizeFallbackSfxBuffer(ctx, id);
  }
}

/** Nhạc nền của cảnh. Không ghi thì cảnh không có nhạc. */
export function resolveSceneMusic(scene: DirectorSceneScript): { music: MusicId; volume: number } {
  return { music: scene.audio?.music ?? "none", volume: scene.audio?.music_volume ?? 0.4 };
}

/** Khi có giọng đọc, tiếng nền và nhạc nhỏ lại còn bấy nhiêu lần để nghe rõ lời */
const VOICE_DUCK = 0.36;
/** Người đọc nghỉ hơi lâu hơn chừng này thì nhạc và tiếng mưa được dâng lên lấp chỗ trống */
const BREATH = 0.5;
/** Những tiếng đánh dấu lúc cao trào: nhạc lên to hơn một lúc ngay sau đó */
const PEAKS = new Set<string>(["sfx_scream_terror", "sfx_shock_sting", "sfx_knife_slash", "sfx_glass_shatter", "sfx_thunder_crack"]);
const PEAK_LIFT = 1.7;
const PEAK_LASTS = 3.2;

/** Những quãng thật sự có tiếng người trong file giọng, tính bằng giây từ đầu file */
export function speakingSpans(data: Float32Array, sampleRate: number, lasts = data.length / sampleRate): Array<[number, number]> {
  const size = Math.max(1, Math.round(sampleRate * 0.05));
  const frames = Math.floor(Math.min(data.length, lasts * sampleRate) / size);
  const loud = Array.from({ length: frames }, (_, k) => {
    let sum = 0;
    for (let i = k * size; i < (k + 1) * size; i += 4) sum += data[i] * data[i];
    return Math.sqrt(sum / (size / 4));
  });
  // So với mức nói thường chứ không so với tiếng to nhất, để một tiếng hét không làm cả câu thành im lặng
  const usual = [...loud].sort((a, b) => b - a)[Math.floor(frames * 0.2)] ?? 0;
  const spans: Array<[number, number]> = [];
  if (usual < 0.001) return lasts > 0 ? [[0, lasts]] : [];
  loud.forEach((v, k) => {
    if (v < usual * 0.12) return;
    const [a, b] = [k * 0.05, (k + 1) * 0.05];
    const last = spans[spans.length - 1];
    if (last && a - last[1] < BREATH) last[1] = b;
    else spans.push([a, b]);
  });
  return spans;
}

interface BedPart {
  id: string;
  volume: number;
  startSec: number;
  endSec: number;
  /** Đoạn chèn hoặc cảnh tắt tiếng: tiếng của cảnh trước phải dứt ngay, không ngân sang */
  hush?: boolean;
}

/**
 * Trải một lớp âm thanh nền (tiếng nền hoặc nhạc) suốt phim.
 * Các cảnh liền nhau dùng cùng một món được phát liền một mạch, đổi món thì chuyển dần qua nhau.
 */
function scheduleBed(
  ctx: OfflineAudioContext,
  destination: AudioNode,
  parts: BedPart[],
  buffers: Map<string, AudioBuffer>,
  voiceSpans: Array<[number, number]>,
  fadeSec: number,
  peaks: number[] = []
) {
  const filmEnd = parts.length ? parts[parts.length - 1].endSec : 0;
  const runs: BedPart[][] = [];
  for (const part of parts) {
    const last = runs[runs.length - 1];
    if (last && last[0].id === part.id) last.push(part);
    else runs.push([part]);
  }

  for (const [r, run] of runs.entries()) {
    const buffer = buffers.get(run[0].id);
    if (!buffer || run.every((p) => p.volume <= 0)) continue;
    const start = run[0].startSec;
    const runEnd = run[run.length - 1].endSec;
    // Ngân thêm sang cảnh sau để hai món chồng lên nhau lúc chuyển
    const tail = runs[r + 1]?.[0].hush ? 0.12 : fadeSec;
    const end = Math.min(filmEnd, runEnd + tail);

    const step = 0.05;
    const count = Math.max(2, Math.ceil((end - start) / step) + 1);
    const curve = new Float32Array(count);
    let part = 0;
    let level = -1;
    for (let i = 0; i < count; i++) {
      const t = start + (i / (count - 1)) * (end - start);
      while (part < run.length - 1 && t >= run[part].endSec) part++;
      const speaking = voiceSpans.some(([a, b]) => t >= a - 0.2 && t <= b);
      const lifted = peaks.some((p) => t >= p && t < p + PEAK_LASTS);
      const target = Math.min(1, run[part].volume * (speaking ? VOICE_DUCK : 1) * (lifted ? PEAK_LIFT : 1));
      // Hạ nhanh khi lời bắt đầu, dâng lên từ từ khi lời dứt
      level = level < 0 ? target : level + (target - level) * (target < level ? 0.3 : 0.08);
      const fadeIn = Math.min(1, (t - start) / fadeSec);
      const fadeOut = Math.min(1, Math.max(0, (end - t) / Math.min(tail, end - start)));
      curve[i] = level * fadeIn * fadeOut;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, 0);
    gain.gain.setValueCurveAtTime(curve, start, Math.max(0.01, end - start));
    src.connect(gain);
    gain.connect(destination);
    src.start(start);
    src.stop(end);
  }
}

/**
 * Renders the full soundtrack (ambience + music + voice + all scheduled SFX) for a sequence of scenes
 * into a stereo AudioBuffer using OfflineAudioContext for MP4 export.
 * Missing local files are cleanly skipped; returns null if no audio files exist at all.
 */
export async function renderFilmAudioBuffer(
  rawSegments: Array<{ scene: DirectorSceneScript; durationSec: number; /** Tiếng còn ngân lúc hết đoạn thì nhỏ dần, không cụt */ fadeSfxAtEnd?: boolean }>,
  sampleRate = 44100
): Promise<AudioBuffer | null> {
  const segments = rawSegments.map((s) => ({ ...s, scene: heardScene(s.scene) }));
  const totalDurationSec = segments.reduce((sum, s) => sum + Math.max(0.5, s.durationSec), 0);
  if (totalDurationSec <= 0) return null;

  const OfflineCtx =
    window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!OfflineCtx) return null;

  // Collect unique sound IDs needed across all scenes
  const neededIds = new Set<string>();
  let hasAnyVoice = false;
  for (const seg of segments) {
    const { ambience } = resolveSceneAmbience(seg.scene);
    const { music } = resolveSceneMusic(seg.scene);
    if (ambience !== "none") neededIds.add(ambience);
    if (music !== "none") neededIds.add(music);
    for (const cue of seg.scene.audio?.sfx || []) {
      neededIds.add(cue.id);
    }
    if (getCachedVoiceEntry(seg.scene, DEFAULT_TTS_VOICE)) {
      hasAnyVoice = true;
    }
  }
  const hasOwnSound = segments.some(({ scene: { footage: f } }) => f?.sound === "own" && f.hasSound);
  if (neededIds.size === 0 && !hasAnyVoice && !hasOwnSound) return null;

  const totalSamples = Math.ceil(totalDurationSec * sampleRate);
  const offlineCtx = new OfflineCtx(2, totalSamples, sampleRate);

  const decodedMap = new Map<string, AudioBuffer>();
  await Promise.all(
    Array.from(neededIds).map(async (id) => {
      const buf = await decodeOnContext(offlineCtx, id);
      if (buf) decodedMap.set(id, buf);
    })
  );

  // If none of the referenced files exist on disk and there's no voice track, skip audio cleanly
  if (decodedMap.size === 0 && !hasAnyVoice && !hasOwnSound) {
    return null;
  }

  const masterGain = offlineCtx.createGain();
  masterGain.gain.setValueAtTime(0.9, 0);
  // Chặn đỉnh: nhạc, tiếng động và lời chồng lên nhau vẫn không vỡ tiếng.
  // Bộ nén của trình duyệt tự nâng âm lượng khoảng 1.7 dB nên phải hạ lại đúng chừng đó.
  const limiter = offlineCtx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.12;
  const makeUp = offlineCtx.createGain();
  makeUp.gain.value = 0.82;
  masterGain.connect(limiter);
  limiter.connect(makeUp);
  makeUp.connect(offlineCtx.destination);

  const ambienceParts: BedPart[] = [];
  const musicParts: BedPart[] = [];
  const voiceSpans: Array<[number, number]> = [];
  const peaks: number[] = [];

  let cursorSec = 0;
  for (const seg of segments) {
    const dur = Math.max(0.5, seg.durationSec);
    const span = { startSec: cursorSec, endSec: cursorSec + dur, hush: Boolean(seg.scene.footage && seg.scene.footage.sound !== "scene") };
    const { ambience, volume } = resolveSceneAmbience(seg.scene);
    ambienceParts.push({ id: ambience, volume, ...span });
    const { music, volume: musicVolume } = resolveSceneMusic(seg.scene);
    musicParts.push({ id: music, volume: musicVolume, ...span });
    const voiceEntry = getCachedVoiceEntry(seg.scene, DEFAULT_TTS_VOICE);

    const clip = seg.scene.footage;
    const clipFile = clip?.sound === "own" && clip.hasSound ? footageFile(clip.file) : undefined;
    const clipSound = clipFile && (await footageAudio(clipFile, offlineCtx));
    if (clip && clipSound) {
      const from = clip.startSec ?? 0;
      const lasts = Math.min(dur, clipSound.duration - from);
      if (lasts > 0.05) {
        const src = offlineCtx.createBufferSource();
        src.buffer = clipSound;
        // Vào và ra êm vài phần trăm giây cho khỏi nghe tiếng tách ở chỗ cắt
        const g = offlineCtx.createGain();
        g.gain.setValueAtTime(0, cursorSec);
        g.gain.linearRampToValueAtTime(1, cursorSec + 0.02);
        g.gain.setValueAtTime(1, cursorSec + lasts - 0.02);
        g.gain.linearRampToValueAtTime(0, cursorSec + lasts);
        src.connect(g);
        g.connect(masterGain);
        src.start(cursorSec, from, lasts);
      }
    }

    if (voiceEntry) {
      const voiceSrc = offlineCtx.createBufferSource();
      voiceSrc.buffer = voiceEntry.buffer;

      const vGain = offlineCtx.createGain();
      const vStart = cursorSec + VOICE_LEAD_IN_SEC;
      vGain.gain.setValueAtTime(1.0, vStart);

      // Resolve Voice FX (explicit or auto-detected from ghost actors)
      let voiceFx: VoiceFxId = seg.scene.audio?.voiceFx || "auto";
      if (voiceFx === "auto") {
        const hasGhostActor = (seg.scene as Partial<DirectorSceneScript>).actors?.some(
          (a) => a.base === "ghost_wraith" || a.base === "demon_shadow" || a.base === "jiangshi_corpse"
        );
        voiceFx = hasGhostActor ? "ghost_reverb" : "normal";
      }

      if (voiceFx === "ghost_reverb") {
        // Dry + eerie multi-tap delay reverb
        const dryGain = offlineCtx.createGain();
        dryGain.gain.setValueAtTime(0.85, vStart);
        voiceSrc.connect(dryGain);
        dryGain.connect(vGain);

        const d1 = offlineCtx.createDelay(0.5);
        d1.delayTime.setValueAtTime(0.11, vStart);
        const d2 = offlineCtx.createDelay(0.5);
        d2.delayTime.setValueAtTime(0.24, vStart);
        const wetFilter = offlineCtx.createBiquadFilter();
        wetFilter.type = "lowpass";
        wetFilter.frequency.setValueAtTime(1900, vStart);
        const wetGain = offlineCtx.createGain();
        wetGain.gain.setValueAtTime(0.38, vStart);

        voiceSrc.connect(d1);
        d1.connect(wetFilter);
        d1.connect(d2);
        d2.connect(wetFilter);
        wetFilter.connect(wetGain);
        wetGain.connect(vGain);
      } else if (voiceFx === "whisper_dark") {
        const hp = offlineCtx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(620, vStart);
        const lp = offlineCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(3400, vStart);
        voiceSrc.connect(hp);
        hp.connect(lp);
        lp.connect(vGain);
      } else if (voiceFx === "distant_muffled") {
        const lp = offlineCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(880, vStart);
        vGain.gain.setValueAtTime(0.75, vStart);
        voiceSrc.connect(lp);
        lp.connect(vGain);
      } else {
        voiceSrc.connect(vGain);
      }

      vGain.connect(masterGain);
      const maxPlayable = Math.max(0.1, dur - VOICE_LEAD_IN_SEC);
      for (const [a, b] of speakingSpans(voiceEntry.buffer.getChannelData(0), voiceEntry.buffer.sampleRate, Math.min(voiceEntry.durationSec, maxPlayable))) voiceSpans.push([vStart + a, vStart + b]);
      voiceSrc.start(vStart, 0, Math.min(voiceEntry.durationSec, maxPlayable));
    }

    // HORROR TENSION RISER & SUDDEN SILENCE BEFORE CLIMAX SFX
    const sfxList = seg.scene.audio?.sfx || [];
    const climaxCue = sfxList.find((c) =>
      c.id === "sfx_scream_terror" || c.id === "sfx_thunder_crack" || c.id === "sfx_knife_slash" || c.id === "sfx_glass_shatter"
    ) || sfxList[0];
    const shouldUseRiser = Boolean(seg.scene.audio?.tensionRiser) || Boolean(
      climaxCue && (climaxCue.id === "sfx_scream_terror" || climaxCue.id === "sfx_knife_slash") && climaxCue.atTimeSec >= 2.2
    );

    if (shouldUseRiser && dur >= 3.0) {
      const impactTime = cursorSec + (climaxCue ? Math.max(1.8, Math.min(dur - 0.2, climaxCue.atTimeSec)) : dur - 0.45);
      const silenceGap = seg.scene.audio?.suddenSilenceBeforeSfx !== false ? 0.32 : 0.04;
      const riserEnd = Math.max(cursorSec + 0.5, impactTime - silenceGap);
      const riserStart = Math.max(cursorSec + 0.1, riserEnd - 2.2);

      if (riserEnd > riserStart + 0.4) {
        const osc = offlineCtx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(46, riserStart);
        osc.frequency.exponentialRampToValueAtTime(92, riserEnd);

        const lp = offlineCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(160, riserStart);
        lp.frequency.exponentialRampToValueAtTime(460, riserEnd);

        const rGain = offlineCtx.createGain();
        rGain.gain.setValueAtTime(0.0001, riserStart);
        rGain.gain.linearRampToValueAtTime(0.22, riserEnd - 0.05);
        rGain.gain.linearRampToValueAtTime(0.0001, riserEnd);

        osc.connect(lp);
        lp.connect(rGain);
        rGain.connect(masterGain);
        osc.start(riserStart);
        osc.stop(riserEnd + 0.02);
      }
    }

    for (const cue of seg.scene.audio?.sfx || []) {
      const sfxBuf = decodedMap.get(cue.id);
      if (!sfxBuf) continue;
      const cueTime = cursorSec + Math.max(0, Math.min(dur - 0.05, cue.atTimeSec));
      const cueGain = Math.max(0.02, Math.min(1.5, cue.volume ?? 1.0));
      if (PEAKS.has(cue.id)) peaks.push(cueTime);
      const src = offlineCtx.createBufferSource();
      src.buffer = sfxBuf;

      const g = offlineCtx.createGain();
      g.gain.setValueAtTime(cueGain, cueTime);

      const maxSceneEnd = cursorSec + dur;
      const hasLockedDur = typeof cue.durationSec === "number" && cue.durationSec > 0;
      const lockedDur = hasLockedDur
        ? Math.max(0.05, Math.min(maxSceneEnd - cueTime, cue.durationSec!))
        : undefined;

      if (lockedDur !== undefined) {
        if (lockedDur > sfxBuf.duration) {
          src.loop = true;
        }
        const endTime = cueTime + lockedDur;
        const fadeOut = Math.min(0.08, lockedDur * 0.2);
        g.gain.setValueAtTime(cueGain, Math.max(cueTime, endTime - fadeOut));
        g.gain.linearRampToValueAtTime(0.0001, endTime);
        src.connect(g);
        g.connect(masterGain);
        src.start(cueTime);
        src.stop(endTime + 0.01);
      } else {
        if (seg.fadeSfxAtEnd && cueTime + sfxBuf.duration > maxSceneEnd) {
          g.gain.setValueAtTime(cueGain, Math.max(cueTime, maxSceneEnd - 0.3));
          g.gain.linearRampToValueAtTime(0.0001, maxSceneEnd);
        }
        src.connect(g);
        g.connect(masterGain);
        src.start(cueTime);
        src.stop(Math.min(maxSceneEnd + 0.05, cueTime + sfxBuf.duration + 0.05));
      }
    }

    cursorSec += dur;
  }

  // Nghỉ hơi rất ngắn thì giữ nhỏ luôn, khỏi phập phồng
  const speech = voiceSpans.reduce<Array<[number, number]>>((merged, [a, b]) => {
    const last = merged[merged.length - 1];
    if (last && a - last[1] < BREATH) last[1] = b;
    else merged.push([a, b]);
    return merged;
  }, []);
  scheduleBed(offlineCtx, masterGain, ambienceParts, decodedMap, speech, 0.5);
  scheduleBed(offlineCtx, masterGain, musicParts, decodedMap, speech, 1.6, peaks);

  return offlineCtx.startRendering();
}

/** Một lớp âm thanh nền phát lặp khi xem trực tiếp */
class LiveBed {
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private id = "";
  private volume = 0;
  private ducked = false;
  /** Lịch nói của giọng đang phát, theo giờ của ctx */
  private talk: Array<[number, number]> = [];
  private requestSeq = 0;

  private get level() {
    return Math.max(0.0001, this.volume * (this.ducked ? VOICE_DUCK : 1));
  }

  /** Cùng một món thì chỉ chỉnh to nhỏ và phát tiếp, không phát lại từ đầu */
  public async play(
    ctx: AudioContext,
    destination: AudioNode,
    id: string,
    volume: number,
    load: (id: string) => Promise<AudioBuffer | null>,
    fadeSec: number
  ) {
    if (this.id === id) {
      this.volume = volume;
      this.gain?.gain.setTargetAtTime(this.level, ctx.currentTime, 0.2);
      this.follow(ctx);
      return;
    }
    this.stop(ctx, fadeSec);
    this.id = id;
    this.volume = volume;
    const request = this.requestSeq;
    const buffer = await load(id);
    if (!buffer || request !== this.requestSeq) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(this.level, ctx.currentTime, fadeSec / 3);
    source.connect(gain);
    gain.connect(destination);
    source.start();
    this.source = source;
    this.gain = gain;
    this.follow(ctx);
  }

  /** Nhỏ lại đúng những lúc có tiếng người, dâng lên khi người đọc nghỉ, giống hệt bản xuất */
  private follow(ctx: AudioContext) {
    if (!this.gain || !this.talk.length) return;
    const gain = this.gain.gain;
    const now = ctx.currentTime;
    gain.cancelScheduledValues(now);
    const speaking = this.talk.some(([a, b]) => now >= a - 0.2 && now <= b);
    gain.setTargetAtTime(Math.max(0.0001, this.volume * (speaking ? VOICE_DUCK : 1)), now, 0.15);
    for (const [a, b] of this.talk) {
      if (a - 0.2 > now) gain.setTargetAtTime(Math.max(0.0001, this.volume * VOICE_DUCK), a - 0.2, 0.12);
      if (b > now) gain.setTargetAtTime(Math.max(0.0001, this.volume), b, 0.55);
    }
  }

  public duck(ctx: AudioContext, on: boolean, talk: Array<[number, number]> = []) {
    this.ducked = on;
    this.talk = talk;
    this.gain?.gain.cancelScheduledValues(ctx.currentTime);
    if (talk.length) return this.follow(ctx);
    this.gain?.gain.setTargetAtTime(this.level, ctx.currentTime, on ? 0.12 : 0.35);
  }

  public stop(ctx: AudioContext | null, fadeSec = 0.1) {
    this.requestSeq++;
    this.id = "";
    if (this.source && this.gain && ctx) {
      this.gain.gain.cancelScheduledValues(ctx.currentTime);
      this.gain.gain.setTargetAtTime(0, ctx.currentTime, fadeSec / 3);
      this.source.stop(ctx.currentTime + fadeSec + 0.05);
    }
    this.source = null;
    this.gain = null;
  }
}

class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true;
  private masterGain: GainNode | null = null;
  private decodedCache = new Map<string, AudioBuffer | null>();
  private ambienceBed = new LiveBed();
  private musicBed = new LiveBed();
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeSfxSources = new Set<AudioBufferSourceNode>();
  private sample: AudioBufferSourceNode | null = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  private async getRealtimeBuffer(id: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    if (this.decodedCache.has(id)) {
      return this.decodedCache.get(id) ?? null;
    }
    const buf = await decodeOnContext(this.ctx, id);
    this.decodedCache.set(id, buf);
    return buf;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.initContext();

    if (!this.masterGain || !this.ctx) return;

    if (this.isMuted) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      this.stopSceneAmbience();
      this.stopSceneMusic();
      this.stopSceneVoice();
    } else {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.95, now + 0.04);
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public async setSceneAmbience(ambience: AmbientSoundId, volume = 0.5) {
    if (this.isMuted || ambience === "none" || volume <= 0) {
      this.stopSceneAmbience();
      return;
    }
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    await this.ambienceBed.play(this.ctx, this.masterGain, ambience, volume, (id) => this.getRealtimeBuffer(id), 0.5);
  }

  public async setSceneMusic(music: MusicId, volume = 0.4) {
    if (this.isMuted || music === "none" || volume <= 0) {
      this.stopSceneMusic(1.6);
      return;
    }
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    await this.musicBed.play(this.ctx, this.masterGain, music, volume, (id) => this.getRealtimeBuffer(id), 1.6);
  }

  private duckBeds(on: boolean, talk: Array<[number, number]> = []) {
    if (!this.ctx) return;
    this.ambienceBed.duck(this.ctx, on, talk);
    this.musicBed.duck(this.ctx, on, talk);
  }

  public playSceneVoice(buffer: AudioBuffer, offsetSec = 0) {
    this.stopSceneVoice();
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    if (offsetSec >= buffer.duration) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(1.0, this.ctx.currentTime);

    src.connect(g);
    g.connect(this.masterGain);

    const from = this.ctx.currentTime - offsetSec;
    this.duckBeds(true, speakingSpans(buffer.getChannelData(0), buffer.sampleRate).map(([a, b]) => [from + a, from + b]));

    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
        this.duckBeds(false);
      }
    };

    this.activeVoiceSource = src;
    src.start(this.ctx.currentTime, Math.max(0, offsetSec));
  }

  public stopSceneVoice() {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.activeVoiceSource = null;
    }
    this.duckBeds(false);
  }

  public stopSceneAmbience() {
    this.ambienceBed.stop(this.ctx);
  }

  public stopSceneMusic(fadeSec = 0.1) {
    this.musicBed.stop(this.ctx, fadeSec);
  }

  public async preloadScene(scene: DirectorSceneScript | undefined) {
    if (!scene) return;
    this.initContext();
    const { ambience } = resolveSceneAmbience(scene);
    const ids = new Set<string>();
    if (ambience !== "none") ids.add(ambience);
    const { music } = resolveSceneMusic(scene);
    if (music !== "none") ids.add(music);
    for (const cue of scene.audio?.sfx || []) {
      ids.add(cue.id);
    }
    await Promise.all(Array.from(ids).map((id) => this.getRealtimeBuffer(id)));
  }

  public stopAllSfx() {
    for (const src of this.activeSfxSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped
      }
    }
    this.activeSfxSources.clear();
  }

  public async playSfx(
    id: SoundEffectId,
    volume = 1.0,
    durationSec?: number,
    offsetSec = 0
  ) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore autoplay restriction
      }
    }

    const buf = await this.getRealtimeBuffer(id);
    if (!buf || this.isMuted || !this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const cueGain = Math.max(0.02, Math.min(1.5, volume));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(cueGain, now);

    src.connect(g);
    g.connect(this.masterGain);

    this.activeSfxSources.add(src);
    src.onended = () => {
      this.activeSfxSources.delete(src);
      try {
        src.disconnect();
        g.disconnect();
      } catch {
        // Ignore
      }
    };

    const safeOffset =
      buf.duration > 0 ? Math.max(0, offsetSec) % buf.duration : 0;

    if (typeof durationSec === "number" && durationSec > 0) {
      if (safeOffset + durationSec > buf.duration) {
        src.loop = true;
      }
      const endTime = now + durationSec;
      const fadeOut = Math.min(0.08, durationSec * 0.2);
      g.gain.setValueAtTime(cueGain, Math.max(now, endTime - fadeOut));
      g.gain.linearRampToValueAtTime(0.0001, endTime);
      src.start(now, safeOffset);
      src.stop(endTime + 0.01);
    } else {
      src.start(now, safeOffset);
    }
  }

  /** Một tiếng tự nhiên dài mấy giây */
  public async lengthOf(id: SoundEffectId): Promise<number> {
    this.initContext();
    return (await this.getRealtimeBuffer(id))?.duration ?? 1;
  }

  /** Người dùng bấm Nghe thử: luôn nghe được, kể cả khi màn hình đang tắt tiếng. Mỗi lúc chỉ một tiếng */
  public async audition(sound: SoundEffectId | AudioBuffer, { volume = 1, from = 0, lasts }: { volume?: number; from?: number; lasts?: number } = {}): Promise<void> {
    this.stopAudition();
    this.initContext();
    const ctx = this.ctx;
    const buf = typeof sound === "string" ? await this.getRealtimeBuffer(sound) : sound;
    if (!ctx || !buf) return;
    this.stopAudition();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = Math.max(0.02, Math.min(1.5, volume)) * 0.95;
    src.connect(g);
    g.connect(ctx.destination);
    // Kéo dài hơn file thì lặp lại, giống lúc chạy phim
    src.loop = lasts !== undefined && from + lasts > buf.duration;
    src.start(0, from);
    if (lasts !== undefined) src.stop(ctx.currentTime + lasts);
    src.onended = () => { if (this.sample === src) this.sample = null; };
    this.sample = src;
  }

  public stopAudition() {
    this.sample?.stop();
    this.sample = null;
  }

  public triggerSnapClick() {
    // No-op without external file (prevents synthetic audio clutter)
  }

  public triggerThunder() {
    if (this.isMuted) return;
    void this.playSfx("sfx_thunder_crack", 1.0);
  }
}

export const soundEngine = new HorrorAudioEngine();
