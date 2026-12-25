import type { IntroSoundId } from "./spec";

const TAU = Math.PI * 2;
/** Nhiễu cố định, để lần nghe thử và lần xuất phim ra đúng một tiếng */
function noise(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; };
}

type Voice = (t: number, rnd: () => number, memory: { low: number; phase: number }, sr: number) => number;
const VOICES: Record<IntroSoundId, { seconds: number; peak: number; voice: Voice }> = {
  // Cú dội của trailer: tiếng đập ngắn, đuôi trầm tụt dần
  intro_boom: { seconds: 2.6, peak: 0.95, voice: (t, rnd, m, sr) => {
    m.phase += (TAU * (38 + 70 * Math.exp(-t * 9))) / sr;
    m.low += (rnd() - m.low) * 0.06;
    return Math.tanh(Math.sin(m.phase) * 1.8) * Math.exp(-t * 1.7) + m.low * 2.4 * Math.exp(-t * 14) + m.low * 0.5 * Math.exp(-t * 2.2);
  } },
  intro_whoosh: { seconds: 0.55, peak: 0.6, voice: (t, rnd, m) => {
    const p = t / 0.55;
    m.low += (rnd() - m.low) * (0.05 + 0.4 * Math.sin(p * Math.PI));
    return m.low * Math.sin(p * Math.PI) ** 2;
  } },
  // Dâng dần rồi ngắt, để tên phim đập vào khoảng lặng
  intro_riser: { seconds: 1.5, peak: 0.6, voice: (t, rnd, m, sr) => {
    const p = t / 1.5;
    m.phase += (TAU * (90 + 330 * p * p)) / sr;
    m.low += (rnd() - m.low) * (0.03 + 0.25 * p);
    return (Math.sin(m.phase) * 0.35 + Math.sin(m.phase * 1.505) * 0.2 + m.low * 0.9) * p ** 2.2 * Math.min(1, (1.5 - t) / 0.03);
  } },
  intro_chime: { seconds: 3, peak: 0.6, voice: (t) => [523.25, 783.99, 1046.5, 1567.98].reduce((sum, f, i) => {
    const s = t - i * 0.07;
    return s < 0 ? sum : sum + Math.sin(TAU * f * s) * Math.min(1, s / 0.006) * Math.exp(-s * (1.3 + i * 0.5)) * (0.5 - i * 0.08);
  }, 0) },
  intro_pop: { seconds: 0.5, peak: 0.7, voice: (t, _rnd, m, sr) => {
    m.phase += (TAU * (320 + 520 * Math.min(1, t / 0.09))) / sr;
    return Math.sin(m.phase) * Math.min(1, t / 0.004) * Math.exp(-t * 13);
  } },
  intro_tick: { seconds: 1.2, peak: 0.7, voice: (t, rnd) => [0, 0.5, 1].reduce((sum, at, i) => {
    const s = t - at;
    return s < 0 ? sum : sum + (Math.sin(TAU * (i % 2 ? 1900 : 2500) * s) * 0.6 + rnd() * 0.4) * Math.exp(-s * 95);
  }, 0) },
};

export function makeIntroSound(ctx: BaseAudioContext, id: string): AudioBuffer | null {
  const sound = VOICES[id as IntroSoundId];
  if (!sound) return null;
  const sr = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.ceil(sound.seconds * sr), sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const rnd = noise(7 + ch * 31);
    const memory = { low: 0, phase: 0 };
    let top = 0;
    for (let i = 0; i < data.length; i++) {
      data[i] = sound.voice(i / sr, rnd, memory, sr) * Math.min(1, (data.length - i) / (sr * 0.02));
      top = Math.max(top, Math.abs(data[i]));
    }
    for (let i = 0; i < data.length; i++) data[i] *= sound.peak / (top || 1);
  }
  return buffer;
}
