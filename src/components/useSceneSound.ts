import { useCallback, useEffect, useMemo, useRef } from "react";
import type { DirectorSceneScript } from "../engine/types";
import { resolveSceneAmbience, resolveSceneMusic, soundEngine } from "../engine/AudioSynthesizer";
import { heardScene } from "../engine/footage";
import { DEFAULT_TTS_VOICE, getCachedVoiceEntry, VOICE_LEAD_IN_SEC } from "../engine/ttsService";

/**
 * Tiếng của cảnh chạy theo đồng hồ `time`: nhạc, tiếng nền, giọng đọc và tiếng động đúng giờ.
 * Tua lùi thì phát lại từ chỗ mới. Trả về hàm để phát lại giọng khi vừa nạp giọng khác.
 */
export function useSceneSound(shown: DirectorSceneScript | undefined, time: number, playing: boolean, muted: boolean): () => void {
  const fired = useRef<Set<number>>(new Set());
  const voiceStarted = useRef(false);
  const before = useRef(0);
  const sceneId = shown?.scene_id;
  /** Đoạn chèn và cảnh tắt tiếng thì không có gì để phát ở đây. Tiếng của video do FootageView phát */
  const scene = useMemo(() => shown && heardScene(shown), [shown]);
  const restartVoice = useCallback(() => {
    voiceStarted.current = false;
    soundEngine.stopSceneVoice();
  }, []);

  useEffect(() => {
    fired.current.clear();
    before.current = 0;
    restartVoice();
  }, [sceneId, restartVoice]);

  useEffect(() => {
    if (scene) void soundEngine.preloadScene(scene);
  }, [scene]);

  useEffect(() => {
    if (!scene || muted || !playing) {
      soundEngine.stopSceneAmbience();
      soundEngine.stopSceneMusic();
      restartVoice();
      return;
    }
    const { ambience, volume } = resolveSceneAmbience(scene);
    void soundEngine.setSceneAmbience(ambience, volume);
    const { music, volume: musicVolume } = resolveSceneMusic(scene);
    void soundEngine.setSceneMusic(music, musicVolume);
  }, [scene, muted, playing, restartVoice]);

  useEffect(() => {
    if (time < before.current - 0.15) {
      fired.current.clear();
      restartVoice();
    }
    before.current = time;
    if (!scene || muted || !playing) return;

    if (!voiceStarted.current && time >= VOICE_LEAD_IN_SEC) {
      const voice = getCachedVoiceEntry(scene, DEFAULT_TTS_VOICE);
      if (voice) {
        voiceStarted.current = true;
        soundEngine.playSceneVoice(voice.buffer, Math.max(0, time - VOICE_LEAD_IN_SEC));
      }
    }
    scene.audio?.sfx?.forEach((cue, i) => {
      if (fired.current.has(i)) return;
      const long = typeof cue.durationSec === "number" && cue.durationSec > 0 ? cue.durationSec : undefined;
      if (time < cue.atTimeSec || time >= (long ? cue.atTimeSec + long - 0.05 : cue.atTimeSec + 0.45)) return;
      fired.current.add(i);
      const elapsed = Math.max(0, time - cue.atTimeSec);
      void soundEngine.playSfx(cue.id, cue.volume ?? 1, long ? Math.max(0.05, long - elapsed) : undefined, elapsed);
    });
  }, [time, scene, muted, playing, restartVoice]);

  useEffect(() => () => {
    soundEngine.stopSceneAmbience();
    soundEngine.stopSceneMusic();
    soundEngine.stopSceneVoice();
  }, []);

  return restartVoice;
}
