import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { soundEngine } from "../../engine/AudioSynthesizer";
import { composeIntro } from "../../engine/intro/compose";
import { openIntro } from "../../engine/intro/render";
import { introSeconds, introSound, KINDS, shotAt, shotStart, type IntroSpec } from "../../engine/intro/spec";
import type { ThumbFilm } from "../../engine/thumbnail/paint";
import { button, Notice, primary } from "../studio/ui";
import { useSceneSound } from "../useSceneSound";
import { inTurn, useIntroFrames } from "./frames";

const W = 1280;
const H = 720;
/** Giây nhìn rõ nhất của một hình: chữ đã hiện đủ, chưa bắt đầu tối đi */
export const bestMoment = (spec: IntroSpec, index: number) => {
  const { seconds } = spec.shots[index];
  return shotStart(spec, index) + Math.max(0, index === spec.shots.length - 1 ? Math.min(seconds * 0.75, seconds - 0.45) : seconds * 0.8);
};

/** Hình nhỏ của intro trong danh sách bên trái */
export const IntroSmall: React.FC<{ spec: IntroSpec; film: ThumbFilm; label: string }> = ({ spec, film, label }) => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let gone = false;
    const timer = window.setTimeout(() => void inTurn(async () => {
      if (gone) return;
      const source = openIntro(film);
      try {
        const time = bestMoment(spec, spec.shots.length - 1);
        const { shot, local } = shotAt(spec, time);
        const image = await source.picture(shot, local);
        const ctx = canvas.current?.getContext("2d");
        if (!gone && ctx) composeIntro(ctx, 400, 225, spec, time, image);
      } finally {
        source.close();
      }
    }).catch(() => undefined), 500);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [spec, film]);
  return <canvas ref={canvas} role="img" aria-label={label} width={400} height={225} className="block w-full h-full" />;
};

interface Props {
  spec: IntroSpec;
  film: ThumbFilm;
  selected: number;
  onSelect: (index: number) => void;
}
/** Xem thử intro có tiếng, và dải các hình để bấm vào chỉnh */
export const IntroStage: React.FC<Props> = ({ spec, film, selected, onSelect }) => {
  const total = introSeconds(spec);
  const [clock, setTime] = useState(() => bestMoment(spec, Math.min(selected, spec.shots.length - 1)));
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.getIsMuted());
  const wantsQuiet = useRef(false);
  const time = Math.min(clock, total);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { progress, error, version, pictureAt } = useIntroFrames(spec, film);
  const sound = useMemo(() => introSound(spec, film.scenes), [spec, film.scenes]);
  useSceneSound(sound, time, playing, muted);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) composeIntro(ctx, W, H, spec, time, pictureAt(time));
    // `version` đổi mỗi khi `pictureAt` có hình mới
  }, [spec, time, version]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dừng lại thì vẽ khung đó thật nét, đúng như lúc xuất
  useEffect(() => {
    if (playing) return;
    let gone = false;
    const timer = window.setTimeout(() => void inTurn(async () => {
      if (gone) return;
      const source = openIntro(film);
      try {
        const { shot, local } = shotAt(spec, time);
        const image = await source.picture(shot, local);
        const ctx = canvas.current?.getContext("2d");
        if (!gone && ctx) composeIntro(ctx, W, H, spec, time, image);
      } finally {
        source.close();
      }
    }).catch(() => undefined), 180);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [playing, time, spec, film, version]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  useEffect(() => {
    if (!playing || clock < total) return;
    setPlaying(false);
    // Hết thì đứng ở tên phim, không đứng ở màn đen
    setTime(bestMoment(spec, spec.shots.length - 1));
    onSelect(spec.shots.length - 1);
  }, [playing, clock, total, spec, onSelect]);

  const toggle = useCallback(() => {
    if (!playing) {
      if (soundEngine.getIsMuted() && !wantsQuiet.current) { soundEngine.setMuted(false); setMuted(false); }
      setTime((t) => (t >= bestMoment(spec, spec.shots.length - 1) - 0.01 ? 0 : t));
    }
    setPlaying(!playing);
  }, [playing, spec]);
  // Phím cách: chạy, dừng, giống các màn hình khác
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || el.closest("input:not([type=range]), textarea, select, summary, [role=dialog]")) return;
      e.preventDefault();
      toggleRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const now = shotAt(spec, time).index;
  // Chọn hình khác từ bên ngoài (thêm, xoá, đổi chỗ) thì nhảy tới hình đó
  const shown = useRef(selected);
  useEffect(() => {
    if (shown.current === selected) return;
    shown.current = selected;
    if (!playing) setTime(bestMoment(spec, Math.min(selected, spec.shots.length - 1)));
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (index: number) => {
    setPlaying(false);
    setTime(bestMoment(spec, index));
    shown.current = index;
    onSelect(index);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <canvas ref={canvas} role="img" aria-label="Xem thử intro" width={W} height={H} onClick={toggle} className="block w-full aspect-video rounded-lg border border-line bg-black cursor-pointer" />
      {error && <Notice tone="danger">Không dựng được hình: {error}</Notice>}
      <div className="flex items-center gap-3">
        <button type="button" className={`${primary} min-w-32`} onClick={toggle} title="Phím cách">{playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}{playing ? "Dừng" : "Xem thử"}</button>
        <button type="button" className={button} aria-pressed={!muted} aria-label={muted ? "Bật tiếng" : "Tắt tiếng"} title={muted ? "Bật tiếng" : "Tắt tiếng"} onClick={() => { const next = !muted; wantsQuiet.current = next; soundEngine.setMuted(next); setMuted(next); }}>{muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}</button>
        <input type="range" aria-label="Tua trong intro" className="flex-1 accent-pick" min={0} max={total} step={0.05} value={time} onChange={(e) => setTime(Number(e.target.value))} />
        <span className="shrink-0 text-[13px] text-ink3 tabular-nums">{time.toFixed(1).replace(".", ",")} / {total.toFixed(1).replace(".", ",")} giây</span>
      </div>
      <div className="flex gap-1" role="group" aria-label="Các hình trong intro">
        {spec.shots.map((s, i) => (
          <button key={s.id} type="button" aria-pressed={i === selected} onClick={() => pick(i)} style={{ flexGrow: s.seconds, flexBasis: 0 }}
            className={`min-w-0 rounded-lg border-2 px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-white ${i === selected ? "border-pick bg-picked" : i === now ? "border-edge bg-raised2" : "border-transparent bg-raised hover:bg-raised2"}`}>
            <span className="block truncate text-[13px] text-ink">{s.text || KINDS[s.kind]}</span>
            <span className="block truncate text-xs text-ink3">{s.text ? `${KINDS[s.kind]}, ` : ""}{s.seconds.toFixed(1).replace(".", ",")} giây</span>
          </button>
        ))}
      </div>
      {progress < 1 && !error && <span role="status" className="text-[13px] text-ink3">Đang chuẩn bị hình xem thử: {Math.round(progress * 100)}%. Bấm xem ngay cũng được, nhưng có thể giật.</span>}
    </div>
  );
};
