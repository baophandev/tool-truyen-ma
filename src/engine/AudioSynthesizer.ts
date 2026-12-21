import type { AmbientSoundId, DirectorSceneScript, SoundEffectId, VoiceFxId } from "./types";
import {
  DEFAULT_TTS_VOICE,
  VOICE_LEAD_IN_SEC,
  getCachedVoiceEntry,
} from "./ttsService";

/**
 * FILE-BASED HORROR AUDIO ENGINE (public/sfx/<id>.mp3 | .wav)
 * - Loads pre-downloaded audio files from /sfx/<id>.mp3 (or .wav).
 * - If a sound file does not exist locally, cleanly skips it (no harsh synthetic noise).
 * - Supports both realtime playback (PlayerView) and OfflineAudioContext mixing (MP4 Export).
 */

const rawBytesCache = new Map<string, Promise<ArrayBuffer | null>>();

async function fetchSfxBytes(id: string): Promise<ArrayBuffer | null> {
  if (!id || id === "none") return null;
  if (rawBytesCache.has(id)) {
    return rawBytesCache.get(id)!;
  }

  const loader = (async () => {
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

  return null;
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
  if (scene.theme === "modern_indoor" || scene.lighting?.sky_preset === "flickering_fluorescent") {
    return { ambience: "amb_fluorescent_hum", volume: 0.42 };
  }
  if (scene.theme === "cursed_swamp") {
    return { ambience: "amb_swamp_night", volume: 0.48 };
  }
  return { ambience: "amb_eerie_drone", volume: 0.45 };
}

/**
 * Renders the full soundtrack (ambience + all scheduled SFX) for a sequence of scenes
 * into a stereo AudioBuffer using OfflineAudioContext for MP4 export.
 * Missing local files are cleanly skipped; returns null if no audio files exist at all.
 */
export async function renderFilmAudioBuffer(
  segments: Array<{ scene: DirectorSceneScript; durationSec: number }>,
  sampleRate = 44100
): Promise<AudioBuffer | null> {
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
    if (ambience !== "none") neededIds.add(ambience);
    for (const cue of seg.scene.audio?.sfx || []) {
      neededIds.add(cue.id);
    }
    if (getCachedVoiceEntry(seg.scene, DEFAULT_TTS_VOICE)) {
      hasAnyVoice = true;
    }
  }
  if (neededIds.size === 0 && !hasAnyVoice) return null;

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
  if (decodedMap.size === 0 && !hasAnyVoice) {
    return null;
  }

  const masterGain = offlineCtx.createGain();
  masterGain.gain.setValueAtTime(0.9, 0);
  masterGain.connect(offlineCtx.destination);

  let cursorSec = 0;
  for (const seg of segments) {
    const dur = Math.max(0.5, seg.durationSec);
    const { ambience, volume } = resolveSceneAmbience(seg.scene);
    const ambBuf = ambience !== "none" ? decodedMap.get(ambience) : undefined;
    const voiceEntry = getCachedVoiceEntry(seg.scene, DEFAULT_TTS_VOICE);

    if (ambBuf && volume > 0) {
      const src = offlineCtx.createBufferSource();
      src.buffer = ambBuf;
      src.loop = true;

      const bedGain = offlineCtx.createGain();
      const baseVol = Math.max(0.01, volume);
      const duckedVol = Math.max(0.005, baseVol * 0.28);
      const fade = Math.min(0.35, dur * 0.25);

      bedGain.gain.setValueAtTime(0.0001, cursorSec);
      bedGain.gain.linearRampToValueAtTime(baseVol, cursorSec + fade);

      if (voiceEntry) {
        const vStart = cursorSec + VOICE_LEAD_IN_SEC;
        const vEnd = Math.min(cursorSec + dur - 0.1, vStart + voiceEntry.durationSec);
        if (vEnd > vStart) {
          bedGain.gain.setValueAtTime(baseVol, Math.max(cursorSec + fade, vStart - 0.15));
          bedGain.gain.linearRampToValueAtTime(duckedVol, vStart + 0.1);
          bedGain.gain.setValueAtTime(duckedVol, Math.max(vStart + 0.1, vEnd - 0.1));
          bedGain.gain.linearRampToValueAtTime(baseVol, Math.min(cursorSec + dur - fade, vEnd + 0.25));
        }
      }

      bedGain.gain.setValueAtTime(baseVol, Math.max(cursorSec + fade, cursorSec + dur - fade));
      bedGain.gain.linearRampToValueAtTime(0.0001, cursorSec + dur);

      src.connect(bedGain);
      bedGain.connect(masterGain);
      src.start(cursorSec);
      src.stop(cursorSec + dur + 0.05);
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
        src.connect(g);
        g.connect(masterGain);
        src.start(cueTime);
        src.stop(Math.min(maxSceneEnd + 0.05, cueTime + sfxBuf.duration + 0.05));
      }
    }

    cursorSec += dur;
  }

  return offlineCtx.startRendering();
}

class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true;
  private masterGain: GainNode | null = null;
  private decodedCache = new Map<string, AudioBuffer | null>();
  private activeAmbienceSource: AudioBufferSourceNode | null = null;
  private activeAmbienceGain: GainNode | null = null;
  private activeAmbienceBaseVolume = 0.5;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeSfxSources = new Set<AudioBufferSourceNode>();
  private currentAmbienceKey: string = "";
  private ambienceRequestSeq = 0;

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

    const key = `${ambience}:${volume.toFixed(2)}`;
    if (this.currentAmbienceKey === key && this.activeAmbienceSource) return;

    const reqId = ++this.ambienceRequestSeq;
    const buf = await this.getRealtimeBuffer(ambience);
    if (reqId !== this.ambienceRequestSeq || this.isMuted) return;

    this.stopSceneAmbience();
    if (!buf || !this.ctx || !this.masterGain) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(Math.max(0.01, volume), this.ctx.currentTime + 0.3);

    src.connect(g);
    g.connect(this.masterGain);
    src.start(this.ctx.currentTime);

    this.activeAmbienceSource = src;
    this.activeAmbienceGain = g;
    this.activeAmbienceBaseVolume = Math.max(0.01, volume);
    this.currentAmbienceKey = key;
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

    // Auto-duck ambience while voice is playing
    if (this.activeAmbienceGain) {
      this.activeAmbienceGain.gain.setTargetAtTime(
        Math.max(0.005, this.activeAmbienceBaseVolume * 0.28),
        this.ctx.currentTime,
        0.12
      );
    }

    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
        if (this.activeAmbienceGain && this.ctx && !this.isMuted) {
          this.activeAmbienceGain.gain.setTargetAtTime(
            this.activeAmbienceBaseVolume,
            this.ctx.currentTime,
            0.25
          );
        }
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
    if (this.activeAmbienceGain && this.ctx && !this.isMuted) {
      this.activeAmbienceGain.gain.setTargetAtTime(
        this.activeAmbienceBaseVolume,
        this.ctx.currentTime,
        0.2
      );
    }
  }

  public stopSceneAmbience() {
    this.ambienceRequestSeq++;
    if (this.activeAmbienceSource) {
      try {
        this.activeAmbienceSource.stop();
        this.activeAmbienceSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.activeAmbienceSource = null;
    }
    if (this.activeAmbienceGain) {
      try {
        this.activeAmbienceGain.disconnect();
      } catch {
        // Ignore
      }
      this.activeAmbienceGain = null;
    }
    this.currentAmbienceKey = "";
  }

  public async preloadScene(scene: DirectorSceneScript | undefined) {
    if (!scene) return;
    this.initContext();
    const { ambience } = resolveSceneAmbience(scene);
    const ids = new Set<string>();
    if (ambience !== "none") ids.add(ambience);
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

  public triggerSnapClick() {
    // No-op without external file (prevents synthetic audio clutter)
  }

  public triggerThunder() {
    if (this.isMuted) return;
    void this.playSfx("sfx_thunder_crack", 1.0);
  }
}

export const soundEngine = new HorrorAudioEngine();
