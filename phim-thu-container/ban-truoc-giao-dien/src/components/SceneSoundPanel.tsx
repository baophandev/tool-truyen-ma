import React from "react";
import type { AmbientSoundId, DirectorSceneScript, MusicId, SceneAudioConfig } from "../engine/types";
import { resolveSceneAmbience, resolveSceneMusic } from "../engine/AudioSynthesizer";

export const MUSIC_LABELS: Record<MusicId, string> = {
  none: "Không có nhạc",
  mus_warm: "Ấm áp, gia đình (mus_warm)",
  mus_sad: "Buồn, chia ly (mus_sad)",
  mus_wonder: "Cổ tích, phép màu (mus_wonder)",
  mus_mystery: "Điều tra, nghi ngờ (mus_mystery)",
  mus_chase: "Rượt đuổi, gấp gáp (mus_chase)",
  mus_playful: "Vui nhộn, hài hước (mus_playful)",
  mus_dark: "Ma quái, bất an (mus_dark)",
  mus_hope: "Hy vọng, đoàn tụ (mus_hope)",
};

const AMBIENCE_LABELS: Record<AmbientSoundId, string> = {
  none: "Không có tiếng nền",
  amb_countryside_day: "Ban ngày ở quê, chim hót (amb_countryside_day)",
  amb_city_day: "Đường phố ban ngày (amb_city_day)",
  amb_stream: "Suối, bờ sông (amb_stream)",
  amb_night_crickets: "Đêm yên bình, dế kêu (amb_night_crickets)",
  amb_room_clock: "Trong nhà, đồng hồ tích tắc (amb_room_clock)",
  amb_rain_heavy: "Mưa lớn (amb_rain_heavy)",
  amb_night_wind: "Gió đêm (amb_night_wind)",
  amb_fluorescent_hum: "Đèn tuýp ù (amb_fluorescent_hum)",
  amb_swamp_night: "Đầm lầy ban đêm (amb_swamp_night)",
  amb_eerie_drone: "Ù rền rùng rợn (amb_eerie_drone)",
};

interface SceneSoundPanelProps {
  /** Cột hẹp: xếp dọc, không có khung */
  narrow?: boolean;
  scene: DirectorSceneScript;
  onChangeScene: (scene: DirectorSceneScript) => void;
  onUseMusicForWholeFilm?: (music: MusicId, volume: number) => void;
}

/** Chọn nhạc nền và tiếng nền của cảnh */
export const SceneSoundPanel: React.FC<SceneSoundPanelProps> = ({ scene, onChangeScene, onUseMusicForWholeFilm, narrow = false }) => {
  const { music, volume: musicVolume } = resolveSceneMusic(scene);
  const { ambience, volume: ambienceVolume } = resolveSceneAmbience(scene);
  const change = (patch: Partial<SceneAudioConfig>) =>
    onChangeScene({ ...scene, audio: { ambience, ambience_volume: ambienceVolume, ...scene.audio, ...patch } });

  const row = <T extends string>(
    label: string, labels: Record<T, string>, value: T, volume: number, onPick: (id: T) => void, onVolume: (v: number) => void
  ) => (
    <div className={`grid grid-cols-1 ${narrow ? "" : "sm:grid-cols-[110px_1fr_170px]"} items-center gap-2 text-xs text-neutral-300`}>
      <span className="font-semibold">{label}</span>
      <select
        value={value}
        onChange={(e) => onPick(e.target.value as T)}
        className="bg-black border border-neutral-800 rounded-lg p-2 text-neutral-200 focus:outline-none focus:border-red-600"
      >
        {(Object.keys(labels) as T[]).map((id) => (
          <option key={id} value={id}>{labels[id]}</option>
        ))}
      </select>
      <label className="flex items-center gap-2">
        <input
          type="range" min={0} max={1} step={0.05} value={volume} disabled={value === "none"}
          onChange={(e) => onVolume(Number(e.target.value))}
          className="flex-1 accent-red-600"
        />
        <span className="font-mono w-9 text-right">{Math.round(volume * 100)}%</span>
      </label>
    </div>
  );

  return (
    <div className={`flex flex-col gap-3 ${narrow ? "" : "bg-neutral-950/60 border border-neutral-800 rounded-xl p-4"}`}>
      {!narrow && <span className="text-xs font-bold text-neutral-100">Nhạc Và Tiếng Nền</span>}
      {row("Nhạc nền", MUSIC_LABELS, music, musicVolume, (id) => change({ music: id }), (v) => change({ music_volume: v }))}
      {row("Tiếng nền", AMBIENCE_LABELS, ambience, ambienceVolume, (id) => change({ ambience: id }), (v) => change({ ambience_volume: v }))}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
        <span>Nhạc tự nhỏ lại khi có giọng đọc. Các cảnh liền nhau dùng cùng một bản thì nhạc chạy liền mạch.</span>
        {onUseMusicForWholeFilm && (
          <button
            type="button"
            onClick={() => onUseMusicForWholeFilm(music, musicVolume)}
            className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 font-semibold"
          >
            Dùng bản nhạc này cho cả phim
          </button>
        )}
      </div>
    </div>
  );
};
