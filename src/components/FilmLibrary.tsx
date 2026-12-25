import React, { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Download, FilePlus2, FolderOpen, Trash2, X } from "lucide-react";
import type { useFilm } from "./useFilm";
import { copyFilm, deleteFilm, emptyTrash, fileNameOf, listFilms, newFilmId, saveVideo, type FilmSummary, type TrashedFilm } from "../engine/filmStorage";
import { createExportStage } from "../engine/exportStage";
import { recordScenesToVideo } from "../engine/exportUtils";
import { introSegment } from "../engine/intro/render";
import { usedIntro } from "../engine/intro/spec";
import { castOf } from "../engine/thumbnail/spec";
import { button, link, Notice, primary, Progress } from "./studio/ui";

interface Props {
  store: ReturnType<typeof useFilm>;
  showVignette: boolean;
  onNewFilm: () => Promise<void>;
  onClose: () => void;
}
interface Job { name: string; index: number; total: number; pct: number; minutesLeft?: number }
interface Result { name: string; ok: boolean; text: string }

const minutes = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Mọi phim đã làm: mở lại, nhân bản, xoá, và xuất nhiều phim nối đuôi nhau */
export const FilmLibrary: React.FC<Props> = ({ store, showVignette, onNewFilm, onClose }) => {
  const [films, setFilms] = useState<FilmSummary[] | null>(null);
  const [trash, setTrash] = useState<TrashedFilm[]>([]);
  const [folder, setFolder] = useState("");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [job, setJob] = useState<Job | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const stopAfter = useRef(false);
  const [stopping, setStopping] = useState(false);
  const preview = useRef<HTMLCanvasElement | null>(null);
  const openId = store.film.id;

  const refresh = useCallback(async () => {
    try {
      const data = await listFilms();
      setFilms(data.films);
      setTrash(data.trash);
      setFolder(data.folder);
      setError("");
    } catch (err) {
      setFilms([]);
      setError(message(err));
    }
  }, []);
  const { save } = store;
  useEffect(() => { void save().then(refresh); }, [save, refresh]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try { await work(); } catch (err) { setError(message(err)); } finally { setBusy(false); }
  };
  const open = (id: string) => run(async () => { if (await store.openFilm(id)) onClose(); });
  const duplicate = (f: FilmSummary) => run(async () => {
    const name = `${f.name} (bản sao)`;
    if (f.id === openId && !(await store.save())) throw new Error("Phim đang mở chưa lưu được nên chưa nhân bản được");
    await copyFilm(f.id, newFilmId(name), name);
    await refresh();
  });
  const remove = (f: FilmSummary) => run(async () => {
    if (!window.confirm(`Xoá phim "${f.name}"?\n\nPhim được dời vào thư mục kho-phim\\_da-xoa trên máy, chưa mất hẳn. Muốn xoá hẳn thì bấm "Dọn hẳn phim đã xoá" ở cuối Kho phim.`)) return;
    if (f.id === openId && !(await store.newFilm())) return;
    await deleteFilm(f.id);
    setPicked((p) => { const next = new Set(p); next.delete(f.id); return next; });
    await refresh();
  });

  const clearTrash = () => run(async () => {
    if (!window.confirm(`Xoá hẳn ${trash.length} phim này khỏi máy, gồm cả giọng đọc và video đã xuất?\n\n${trash.map((t) => `- ${t.name}`).join("\n")}\n\nXoá rồi không lấy lại được.`)) return;
    try {
      await emptyTrash(trash.map((t) => t.folder));
    } finally {
      await refresh();
    }
  });

  const exportAll = async () => {
    const queue = (films ?? []).filter((f) => picked.has(f.id));
    const mute = queue.filter((f) => f.voicedCount === 0);
    if (mute.length && !window.confirm(`Các phim này chưa có giọng đọc, xuất ra sẽ không có lời:\n\n${mute.map((f) => `- ${f.name}`).join("\n")}\n\nVẫn xuất?`)) return;
    stopAfter.current = false;
    setStopping(false);
    setResults([]);
    setBusy(true);
    for (let k = 0; k < queue.length && !stopAfter.current; k++) {
      const f = queue[k];
      setJob({ name: f.name, index: k + 1, total: queue.length, pct: 0 });
      let stage: ReturnType<typeof createExportStage> | null = null;
      let opening: ReturnType<typeof introSegment> | null = null;
      try {
        const film = await store.openFilm(f.id);
        if (!film) throw new Error("Không mở được phim");
        const scenes = film.scenes.map((scene) => ({ scene, durationSec: scene.duration_sec || 6 }));
        const intro = usedIntro(film.intros);
        opening = intro ? introSegment(intro, { scenes: film.scenes, cast: castOf(film.scenes, film.characters) }) : null;
        const lead = opening ? 1 : 0;
        const segments = opening ? [opening.segment, ...scenes] : scenes;
        const shown = createExportStage(showVignette);
        stage = shown;
        const startedAt = performance.now();
        let lastUiAt = 0;
        const { blob, extension, silentReason } = await recordScenesToVideo(
          shown.getSvg,
          segments,
          (pct, info) => {
            const now = performance.now();
            if (now - lastUiAt < 1000) return;
            lastUiAt = now;
            const total = segments.reduce((s, x) => s + x.durationSec, 0);
            const done = info ? info.globalTimeSec / total : 0;
            const spent = (now - startedAt) / 60000;
            setJob({ name: f.name, index: k + 1, total: queue.length, pct, minutesLeft: spent > 0.1 && done > 0 ? Math.ceil((spent * (1 - done)) / done) : undefined });
          },
          (sceneIndex, localTimeSec) => shown.show(scenes[sceneIndex - lead].scene, localTimeSec),
          "landscape_16_9",
          () => preview.current
        );
        const path = await saveVideo(f.id, `${fileNameOf(film.name)}.${extension}`, blob);
        setResults((r) => [...r, { name: f.name, ok: !silentReason, text: silentReason ? `Đã xuất nhưng KHÔNG CÓ TIẾNG. ${silentReason} ${path}` : path }]);
      } catch (err) {
        // Một phim hỏng không được làm dừng các phim còn lại
        setResults((r) => [...r, { name: f.name, ok: false, text: message(err) }]);
      } finally {
        stage?.destroy();
        opening?.close();
      }
    }
    setJob(null);
    setBusy(false);
    await refresh();
  };

  const exportable = (films ?? []).filter((f) => !f.broken && f.sceneCount > 0);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70" role="dialog" aria-label="Kho phim">
      <div className="bg-panel border border-edge rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-[13px] text-ink2">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
          <div className="min-w-0">
            <h2 className="m-0 text-xl font-semibold text-ink">Kho phim</h2>
            <p className="m-0 text-xs text-ink3 break-all">{folder && `Lưu tại ${folder}`}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" disabled={busy} onClick={() => void run(onNewFilm)} className={button}><FilePlus2 className="w-3.5 h-3.5" /> Phim mới</button>
            <button type="button" disabled={busy} onClick={onClose} title="Đóng" aria-label="Đóng" className={button}><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 flex flex-col gap-3">
          {error && <Notice tone="danger">{error}</Notice>}

          {job && (
            <div className="p-4 rounded-lg border border-pick bg-well flex flex-wrap items-center gap-4">
              <canvas ref={preview} width={480} height={270} className="w-60 aspect-video bg-black rounded-lg" />
              <div className="flex-1 min-w-52 flex flex-col gap-2">
                <span className="font-semibold text-ink">Đang xuất phim {job.index}/{job.total}: {job.name}</span>
                <Progress value={job.pct} />
                <span>{job.pct}%{job.minutesLeft !== undefined && `, phim này còn khoảng ${job.minutesLeft} phút`}</span>
                <span className="text-ink3">Để nguyên tab này và đừng cho máy ngủ. Xuất xong phim nào thì phim đó đã nằm trong kho.</span>
                <button type="button" disabled={stopping} onClick={() => { stopAfter.current = true; setStopping(true); }} className={`${button} self-start`}>{stopping ? "Sẽ dừng sau phim này" : "Dừng sau phim này"}</button>
              </div>
            </div>
          )}

          {results.map((r, k) => (
            <Notice key={k} tone={r.ok ? "good" : "danger"}><b className="text-ink">{r.name}:</b> <span className="break-all">{r.text}</span></Notice>
          ))}

          {films === null && <span className="text-ink3">Đang đọc kho phim...</span>}
          {films?.length === 0 && !error && <span className="text-ink3">Chưa có phim nào. Nạp JSON xong là phim tự lưu vào đây.</span>}
          {films?.map((f) => (
            <div key={f.id} className={`p-3 rounded-lg border flex flex-wrap items-center gap-3 ${f.id === openId ? "border-pick bg-rail" : "border-line bg-rail"}`}>
              <input type="checkbox" className="accent-pick w-4 h-4" aria-label={`Chọn ${f.name} để xuất`} disabled={busy || f.broken || !f.sceneCount} checked={picked.has(f.id)}
                onChange={(e) => setPicked((p) => { const next = new Set(p); if (e.target.checked) next.add(f.id); else next.delete(f.id); return next; })} />
              <div className="flex-1 min-w-48">
                <div className="text-sm font-semibold text-ink">{f.name}{f.id === openId && <span className="ml-2 text-xs font-normal text-link">đang mở</span>}</div>
                {f.broken
                  ? <div className="text-danger">File film.json bị hỏng, không đọc được</div>
                  : <div className="text-ink3">{f.sceneCount} cảnh, {minutes(f.durationSec)}, {f.voicedCount ? `giọng ${f.voicedCount} cảnh` : "chưa có giọng"}, sửa lúc {new Date(f.updatedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}{f.videos.length > 0 && <span className="text-good">, đã xuất {f.videos.length} video</span>}</div>}
              </div>
              <button type="button" disabled={busy || f.broken} onClick={() => void open(f.id)} className={button}><FolderOpen className="w-3.5 h-3.5" /> Mở</button>
              <button type="button" disabled={busy || f.broken} onClick={() => void duplicate(f)} className={button}><Copy className="w-3.5 h-3.5" /> Nhân bản</button>
              <button type="button" disabled={busy || f.broken} onClick={() => void remove(f)} title={`Xoá ${f.name}`} aria-label={`Xoá ${f.name}`} className={`${button} text-danger!`}><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          {trash.length > 0 && !job && (
            <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <span className="text-ink3">{trash.length} phim đã xoá vẫn còn nằm trong máy, ở kho-phim\_da-xoa.</span>
              <button type="button" disabled={busy} onClick={() => void clearTrash()} className={`${button} text-danger!`}><Trash2 className="w-3.5 h-3.5" /> Dọn hẳn phim đã xoá</button>
            </div>
          )}
        </div>

        {exportable.length > 0 && !job && (
          <div className="px-5 py-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <button type="button" className={link} onClick={() => setPicked(picked.size === exportable.length ? new Set() : new Set(exportable.map((f) => f.id)))}>
              {picked.size === exportable.length ? "Bỏ chọn hết" : "Chọn hết"}
            </button>
            <button type="button" disabled={busy || picked.size === 0} onClick={() => void exportAll()} className={primary}>
              <Download className="w-3.5 h-3.5" /> Xuất lần lượt {picked.size} phim (16:9)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
