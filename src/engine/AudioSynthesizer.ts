import type { AmbientSoundId, DirectorSceneScript, SoundEffectId } from "./types";

/**
 * PROCEDURAL WEB AUDIO SYNTHESIZER FOR HORROR AMBIENCE & SFX
 * 100% Pure Code - Zero external MP3/WAV files!
 * Supports both realtime playback (PlayerView) and deterministic OfflineAudioContext rendering (MP4 Export).
 */

function createNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Slight pink-ish smoothing for warmer natural textures
    data[i] = (lastOut + 0.08 * white) / 1.08;
    lastOut = data[i];
  }
  return buffer;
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
 * Schedules an ambience bed on any BaseAudioContext from startTime to startTime + durationSec.
 * Returns a cleanup callback to stop oscillators/sources early if needed in realtime mode.
 */
function scheduleAmbienceOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  ambience: AmbientSoundId,
  startTime: number,
  durationSec: number,
  volume: number
): () => void {
  if (ambience === "none" || durationSec <= 0.05) return () => {};

  const bedGain = ctx.createGain();
  const fade = Math.min(0.35, durationSec * 0.25);
  bedGain.gain.setValueAtTime(0.0001, startTime);
  bedGain.gain.linearRampToValueAtTime(Math.max(0.01, volume), startTime + fade);
  bedGain.gain.setValueAtTime(Math.max(0.01, volume), startTime + durationSec - fade);
  bedGain.gain.linearRampToValueAtTime(0.0001, startTime + durationSec);
  bedGain.connect(destination);

  const stoppers: Array<() => void> = [];
  const endTime = startTime + durationSec + 0.05;

  if (ambience === "amb_eerie_drone" || ambience === "amb_swamp_night") {
    const osc1 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(ambience === "amb_swamp_night" ? 48 : 55, startTime);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(135, startTime);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.18, startTime);
    osc1.connect(lp);
    lp.connect(g1);
    g1.connect(bedGain);
    osc1.start(startTime);
    osc1.stop(endTime);
    stoppers.push(() => { try { osc1.stop(); } catch {} });

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(ambience === "amb_swamp_night" ? 49.4 : 56.8, startTime);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.24, startTime);
    osc2.connect(g2);
    g2.connect(bedGain);
    osc2.start(startTime);
    osc2.stop(endTime);
    stoppers.push(() => { try { osc2.stop(); } catch {} });
  }

  if (ambience === "amb_night_wind" || ambience === "amb_rain_heavy" || ambience === "amb_swamp_night") {
    const noiseBuf = createNoiseBuffer(ctx, Math.min(4, Math.max(1.5, durationSec)));
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (ambience === "amb_rain_heavy") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, startTime);
      filter.Q.setValueAtTime(0.7, startTime);
    } else {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(320, startTime);
      filter.Q.setValueAtTime(3.0, startTime);

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.18, startTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(160, startTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(startTime);
      lfo.stop(endTime);
      stoppers.push(() => { try { lfo.stop(); } catch {} });
    }

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(ambience === "amb_rain_heavy" ? 0.34 : 0.18, startTime);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(bedGain);
    src.start(startTime);
    src.stop(endTime);
    stoppers.push(() => { try { src.stop(); } catch {} });
  }

  if (ambience === "amb_fluorescent_hum") {
    const hum1 = ctx.createOscillator();
    hum1.type = "sawtooth";
    hum1.frequency.setValueAtTime(100, startTime);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(180, startTime);
    bp.Q.setValueAtTime(2.5, startTime);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.14, startTime);
    hum1.connect(bp);
    bp.connect(hg);
    hg.connect(bedGain);
    hum1.start(startTime);
    hum1.stop(endTime);
    stoppers.push(() => { try { hum1.stop(); } catch {} });
  }

  return () => {
    stoppers.forEach((fn) => fn());
    try { bedGain.disconnect(); } catch {}
  };
}

/**
 * Schedules a one-shot SFX cue on any BaseAudioContext at `startTime` (in ctx.currentTime seconds).
 */
export function scheduleSfxOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  id: SoundEffectId,
  startTime: number,
  volume = 1.0
): void {
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0.05, Math.min(1.5, volume)), startTime);
  master.connect(destination);

  switch (id) {
    case "sfx_thunder_crack": {
      const buf = createNoiseBuffer(ctx, 2.6);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(950, startTime);
      lp.frequency.exponentialRampToValueAtTime(65, startTime + 2.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 2.5);
      src.connect(lp);
      lp.connect(g);
      g.connect(master);
      src.start(startTime);
      src.stop(startTime + 2.6);
      break;
    }

    case "sfx_heartbeat_fast": {
      const beats = [0, 0.16, 0.55, 0.71];
      beats.forEach((offset, idx) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 78 : 64, t);
        osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(idx % 2 === 0 ? 0.55 : 0.4, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.17);
      });
      break;
    }

    case "sfx_jumpscare_sting": {
      // Dissonant screech + sub-bass slam
      const freqs = [220, 233, 622, 880];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, startTime);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, startTime + 0.9);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, startTime);
        g.gain.exponentialRampToValueAtTime(0.001, startTime + 1.0);
        osc.connect(g);
        g.connect(master);
        osc.start(startTime);
        osc.stop(startTime + 1.05);
      });
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(95, startTime);
      sub.frequency.exponentialRampToValueAtTime(28, startTime + 0.65);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.85, startTime);
      sg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.75);
      sub.connect(sg);
      sg.connect(master);
      sub.start(startTime);
      sub.stop(startTime + 0.8);
      break;
    }

    case "sfx_door_creak": {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, startTime);
      osc.frequency.linearRampToValueAtTime(245, startTime + 0.45);
      osc.frequency.linearRampToValueAtTime(140, startTime + 1.1);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(620, startTime);
      bp.Q.setValueAtTime(8.0, startTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(0.32, startTime + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 1.15);
      osc.connect(bp);
      bp.connect(g);
      g.connect(master);
      osc.start(startTime);
      osc.stop(startTime + 1.2);
      break;
    }

    case "sfx_footstep_wood": {
      [0, 0.42].forEach((offset) => {
        const t = startTime + offset;
        const buf = createNoiseBuffer(ctx, 0.15);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(185, t);
        bp.Q.setValueAtTime(2.0, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.65, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        src.connect(bp);
        bp.connect(g);
        g.connect(master);
        src.start(t);
        src.stop(t + 0.15);
      });
      break;
    }

    case "sfx_ritual_bell": {
      const partials = [
        { freq: 523, amp: 0.45, dur: 2.2 },
        { freq: 1058, amp: 0.25, dur: 1.7 },
        { freq: 1580, amp: 0.14, dur: 1.2 },
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, startTime);
        const g = ctx.createGain();
        g.gain.setValueAtTime(p.amp, startTime);
        g.gain.exponentialRampToValueAtTime(0.001, startTime + p.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(startTime);
        osc.stop(startTime + p.dur + 0.05);
      });
      break;
    }

    case "sfx_knife_slash": {
      const buf = createNoiseBuffer(ctx, 0.25);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(2600, startTime);
      hp.frequency.exponentialRampToValueAtTime(900, startTime + 0.22);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.55, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);
      src.connect(hp);
      hp.connect(g);
      g.connect(master);
      src.start(startTime);
      src.stop(startTime + 0.25);
      break;
    }

    case "sfx_glass_shatter": {
      [0, 0.06, 0.13, 0.22].forEach((offset, i) => {
        const t = startTime + offset;
        const buf = createNoiseBuffer(ctx, 0.2);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(3200 + i * 650, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45 - i * 0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        src.connect(hp);
        hp.connect(g);
        g.connect(master);
        src.start(t);
        src.stop(t + 0.2);
      });
      break;
    }

    case "sfx_water_splash": {
      const buf = createNoiseBuffer(ctx, 0.75);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1600, startTime);
      bp.frequency.exponentialRampToValueAtTime(320, startTime + 0.7);
      bp.Q.setValueAtTime(1.4, startTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.55, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.72);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(startTime);
      src.stop(startTime + 0.75);
      break;
    }

    case "sfx_ghost_whisper": {
      const buf = createNoiseBuffer(ctx, 1.4);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1200, startTime);
      bp.frequency.linearRampToValueAtTime(2100, startTime + 0.6);
      bp.frequency.linearRampToValueAtTime(900, startTime + 1.35);
      bp.Q.setValueAtTime(9.0, startTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(0.42, startTime + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 1.35);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(startTime);
      src.stop(startTime + 1.4);
      break;
    }

    case "sfx_wooden_knock": {
      [0, 0.26, 0.52].forEach((offset) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(210, t);
        osc.frequency.exponentialRampToValueAtTime(85, t + 0.08);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.65, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.11);
      });
      break;
    }

    case "sfx_phone_buzz": {
      [0, 0.42].forEach((offset) => {
        const t = startTime + offset;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(155, t);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(480, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.28, t);
        g.gain.setValueAtTime(0.28, t + 0.22);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(lp);
        lp.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.3);
      });
      break;
    }
  }
}

/**
 * Renders the full soundtrack (ambience + all scheduled SFX) for a sequence of scenes
 * into a deterministic stereo AudioBuffer using OfflineAudioContext for MP4 export.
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

  const totalSamples = Math.ceil(totalDurationSec * sampleRate);
  const offlineCtx = new OfflineCtx(2, totalSamples, sampleRate);

  const masterGain = offlineCtx.createGain();
  masterGain.gain.setValueAtTime(0.85, 0);
  masterGain.connect(offlineCtx.destination);

  let cursorSec = 0;
  for (const seg of segments) {
    const dur = Math.max(0.5, seg.durationSec);
    const { ambience, volume } = resolveSceneAmbience(seg.scene);
    if (ambience !== "none") {
      scheduleAmbienceOnContext(offlineCtx, masterGain, ambience, cursorSec, dur, volume);
    }
    const sfxList = seg.scene.audio?.sfx || [];
    for (const cue of sfxList) {
      const cueTime = cursorSec + Math.max(0, Math.min(dur - 0.05, cue.atTimeSec));
      scheduleSfxOnContext(offlineCtx, masterGain, cue.id, cueTime, cue.volume ?? 1.0);
    }
    cursorSec += dur;
  }

  return offlineCtx.startRendering();
}

class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true;
  private masterGain: GainNode | null = null;
  private activeAmbienceStop: (() => void) | null = null;
  private currentAmbienceKey: string = "";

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

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.initContext();

    if (!this.masterGain || !this.ctx) return;

    if (this.isMuted) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
      this.stopSceneAmbience();
    } else {
      this.masterGain.gain.setTargetAtTime(0.7, this.ctx.currentTime, 0.25);
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setSceneAmbience(ambience: AmbientSoundId, volume = 0.5, durationSec = 60) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const key = `${ambience}:${volume.toFixed(2)}`;
    if (this.currentAmbienceKey === key && this.activeAmbienceStop) return;

    this.stopSceneAmbience();
    if (ambience === "none") return;

    this.currentAmbienceKey = key;
    this.activeAmbienceStop = scheduleAmbienceOnContext(
      this.ctx,
      this.masterGain,
      ambience,
      this.ctx.currentTime,
      durationSec,
      volume
    );
  }

  public stopSceneAmbience() {
    if (this.activeAmbienceStop) {
      this.activeAmbienceStop();
      this.activeAmbienceStop = null;
    }
    this.currentAmbienceKey = "";
  }

  public playSfx(id: SoundEffectId, volume = 1.0) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    try {
      scheduleSfxOnContext(this.ctx, this.masterGain, id, this.ctx.currentTime, volume);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  public triggerSnapClick() {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    try {
      const startTime = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(820, startTime);
      osc.frequency.exponentialRampToValueAtTime(440, startTime + 0.05);

      gain.gain.setValueAtTime(0.15, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.05);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + 0.06);
    } catch {
      // Ignore if audio context not permitted yet
    }
  }

  public triggerThunder() {
    if (this.isMuted) return;
    this.playSfx("sfx_thunder_crack", 1.0);
  }
}

export const soundEngine = new HorrorAudioEngine();
