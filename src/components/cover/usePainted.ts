import { useEffect, useState } from "react";
import type { ThumbnailSpec } from "../../engine/thumbnail/spec";
import { paintThumbnail, type PaintedThumb, type ThumbFilm } from "../../engine/thumbnail/paint";

/** Mỗi ảnh nặng khoảng 8 MB trong bộ nhớ, nên chỉ giữ vài ảnh vẽ gần đây */
const KEEP = 8;
const cache = new Map<string, PaintedThumb>();
let cachedFilm: ThumbFilm | undefined;
let queue: Promise<unknown> = Promise.resolve();

/** Tiêu đề và ý tưởng không nằm trên ảnh, sửa chúng thì không phải vẽ lại */
const keyOf = (spec: ThumbnailSpec) => JSON.stringify({ ...spec, id: "", title: "", idea: "" });

/** Vẽ lần lượt từng ảnh, để màn hình không bị đứng. `stale`: không ai cần ảnh này nữa */
export function paint(spec: ThumbnailSpec, film: ThumbFilm, stale: () => boolean = () => false): Promise<PaintedThumb | null> {
  const key = keyOf(spec);
  const job = queue.then(async () => {
    if (stale()) return null;
    if (cachedFilm !== film) { cache.clear(); cachedFilm = film; }
    const done = cache.get(key) ?? (await paintThumbnail(spec, film));
    cache.delete(key);
    cache.set(key, done);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value!);
    return done;
  });
  queue = job.catch(() => undefined);
  return job;
}

/** Ảnh mới nhất đã vẽ xong. Đang vẽ lại thì vẫn trả ảnh trước, để hình không nháy */
export function usePainted(spec: ThumbnailSpec, film: ThumbFilm): { painted: PaintedThumb | null; error: string } {
  const [state, setState] = useState<{ id: string; painted: PaintedThumb | null; error: string }>({ id: spec.id, painted: null, error: "" });
  const key = keyOf(spec);
  useEffect(() => {
    let gone = false;
    paint(spec, film, () => gone).then(
      (painted) => { if (!gone && painted) setState({ id: spec.id, painted, error: "" }); },
      (err) => { if (!gone) setState({ id: spec.id, painted: null, error: err instanceof Error ? err.message : String(err) }); },
    );
    return () => { gone = true; };
  }, [key, film, spec.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.id === spec.id ? state : { painted: null, error: "" };
}
