import type { AmbientSoundId, DirectorSceneScript, SoundEffectId } from "./types";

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

async function decodeOnContext(
  ctx: BaseAudioContext,
  id: string
): Promise<AudioBuffer | null> {
  const bytes = await fetchSfxBytes(id);
  if (!bytes) return null;
  try {
    return await ctx.decodeAudioData(bytes.slice(0));
  } catch {
    return null;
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
  for (const seg of segments) {
    const { ambience } = resolveSceneAmbience(seg.scene);
    if (ambience !== "none") neededIds.add(ambience);
    for (const cue of seg.scene.audio?.sfx || []) {
      neededIds.add(cue.id);
    }
  }
  if (neededIds.size === 0) return null;

  const totalSamples = Math.ceil(totalDurationSec * sampleRate);
  const offlineCtx = new OfflineCtx(2, totalSamples, sampleRate);

  const decodedMap = new Map<string, AudioBuffer>();
  await Promise.all(
    Array.from(neededIds).map(async (id) => {
      const buf = await decodeOnContext(offlineCtx, id);
      if (buf) decodedMap.set(id, buf);
    })
  );

  // If none of the referenced files exist on disk, skip audio track cleanly
  if (decodedMap.size === 0) {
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

    if (ambBuf && volume > 0) {
      const src = offlineCtx.createBufferSource();
      src.buffer = ambBuf;
      src.loop = true;

      const bedGain = offlineCtx.createGain();
      const fade = Math.min(0.35, dur * 0.25);
      bedGain.gain.setValueAtTime(0.0001, cursorSec);
      bedGain.gain.linearRampToValueAtTime(Math.max(0.01, volume), cursorSec + fade);
      bedGain.gain.setValueAtTime(Math.max(0.01, volume), cursorSec + dur - fade);
      bedGain.gain.linearRampToValueAtTime(0.0001, cursorSec + dur);

      src.connect(bedGain);
      bedGain.connect(masterGain);
      src.start(cursorSec);
      src.stop(cursorSec + dur + 0.05);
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
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      this.stopSceneAmbience();
      this.stopAllSfx();
    } else {
      this.masterGain.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.2);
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
    this.currentAmbienceKey = key;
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
