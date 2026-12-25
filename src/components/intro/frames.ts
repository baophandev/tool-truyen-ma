import { useEffect, useMemo, useState } from "react";
import { openIntro } from "../../engine/intro/render";
import { shotAt, type IntroShot, type IntroSpec } from "../../engine/intro/spec";
import type { ThumbFilm } from "../../engine/thumbnail/paint";
import type { DirectorSceneScript } from "../../engine/types";

/**
 * Hình để xem thử. Dựng một khung cảnh phim mất gần 0,1 giây, không kịp chạy thật,
 * nên dựng sẵn ở cỡ nhỏ, 12 khung mỗi giây. Nhớ theo từng cảnh và từng giây, nên kéo lại chỗ cũ là có ngay.
 */
const FPS = 12;
const WIDTH = 640;
const HEIGHT = 360;
/** Mỗi khung khoảng 1 MB */
const KEEP = 220;
const frames = new WeakMap<DirectorSceneScript, Map<number, HTMLCanvasElement>>();
const order: { scene: WeakRef<DirectorSceneScript>; k: number }[] = [];
let queue: Promise<unknown> = Promise.resolve();
/** Mỗi lúc chỉ dựng một hình, để màn hình không đứng */
export function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job);
  queue = next.catch(() => undefined);
  return next;
}

const frameOf = (shot: IntroShot, local: number) => (shot.kind === "scene" ? Math.round((shot.scene.at + local) * FPS) : 0);
const sceneOf = (film: ThumbFilm, shot: IntroShot) => (shot.kind === "scene" ? film.scenes.find((s) => s.scene_id === shot.scene.id) : undefined);
function keep(scene: DirectorSceneScript, k: number, image: HTMLCanvasElement) {
  if (!frames.has(scene)) frames.set(scene, new Map());
  frames.get(scene)!.set(k, image);
  order.push({ scene: new WeakRef(scene), k });
  if (order.length > KEEP) { const old = order.shift()!; const s = old.scene.deref(); if (s) frames.get(s)?.delete(old.k); }
}

export interface IntroFrames {
  /** 0 đến 1 */
  progress: number;
  error: string;
  /** Đổi mỗi khi có thêm hình */
  version: number;
  pictureAt: (time: number) => CanvasImageSource | null;
}
export function useIntroFrames(spec: IntroSpec, film: ThumbFilm): IntroFrames {
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [arts, setArts] = useState<Map<string, CanvasImageSource>>(new Map());
  // Sửa chữ hay đổi nhạc thì không phải dựng lại hình
  const key = JSON.stringify(spec.shots.map((s) => (s.kind === "scene" ? [s.id, s.scene.id, s.scene.at, s.seconds] : s.kind === "text" ? 0 : [s.id, { ...s.art, id: "" }])));
  const wanted = useMemo(() => spec.shots.flatMap((shot) => {
    const scene = sceneOf(film, shot);
    if (!scene) return [];
    const [a, b] = [frameOf(shot, 0), frameOf(shot, shot.seconds)];
    return Array.from({ length: b - a + 1 }, (_, i) => ({ shot, scene, k: a + i }));
  }), [key, film]); // eslint-disable-line react-hooks/exhaustive-deps
  const have = wanted.filter((w) => frames.get(w.scene)?.has(w.k)).length;

  useEffect(() => {
    let gone = false;
    setError("");
    const source = openIntro(film);
    // Chờ kéo thanh trượt xong một nhịp rồi mới dựng
    const timer = window.setTimeout(async () => {
      try {
        for (const shot of spec.shots) {
          if (gone || shot.kind === "scene" || shot.kind === "text") continue;
          const image = await inTurn(() => source.picture(shot, 0));
          if (gone || !image) continue;
          setArts((m) => new Map(m).set(shot.id, image));
          setVersion((n) => n + 1);
        }
        let last = performance.now();
        // Mỗi hình có khung đầu trước đã, rồi mới lấp đầy, để bấm vào đâu cũng thấy hình sớm
        const jobs = [...wanted].sort((a, b) => Number(a.k % FPS !== 0) - Number(b.k % FPS !== 0));
        for (const { shot, scene, k } of jobs) {
          if (gone) break;
          if (frames.get(scene)?.has(k)) continue;
          await inTurn(async () => {
            if (gone || shot.kind !== "scene") return;
            const image = await source.picture(shot, k / FPS - shot.scene.at);
            const small = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
            if (image) small.getContext("2d")!.drawImage(image, 0, 0, WIDTH, HEIGHT);
            keep(scene, k, small);
          });
          if (performance.now() - last > 250) { last = performance.now(); setVersion((n) => n + 1); }
          await new Promise((r) => window.setTimeout(r, 0));
        }
      } catch (err) {
        if (!gone) setError(err instanceof Error ? err.message : String(err));
      } finally {
        source.close();
        if (!gone) setVersion((n) => n + 1);
      }
    }, 250);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [key, film]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    error, version, progress: wanted.length ? have / wanted.length : 1,
    pictureAt: (time) => {
      const { shot, local } = shotAt(spec, time);
      if (shot.kind === "text") return null;
      if (shot.kind !== "scene") return arts.get(shot.id) ?? null;
      const scene = sceneOf(film, shot);
      const all = scene && frames.get(scene);
      if (!all) return null;
      const k = frameOf(shot, local);
      // Khung đó chưa dựng thì mượn khung gần nhất trong cùng hình
      const [a, b] = [frameOf(shot, 0), frameOf(shot, shot.seconds)];
      for (let d = 0; d <= b - a; d++) {
        const hit = (k - d >= a ? all.get(k - d) : undefined) ?? (k + d <= b ? all.get(k + d) : undefined);
        if (hit) return hit;
      }
      return null;
    },
  };
}
