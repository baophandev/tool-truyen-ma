import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Copy, Download, FilePlus2, FolderOpen, Trash2, X } from "lucide-react";
import type { useFilm } from "./useFilm";
import { copyFilm, deleteFilm, fileNameOf, listFilms, newFilmId, saveVideo, type FilmSummary } from "../engine/filmStorage";
import { createExportStage } from "../engine/exportStage";
import { recordScenesToVideo } from "../engine/exportUtils";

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
    if (!window.confirm(`Xoá phim "${f.name}"?\n\nPhim được dời vào thư mục kho-phim\\_da-xoa trên máy, chưa mất hẳn.`)) return;
    if (f.id === openId && !(await store.newFilm())) return;
    await deleteFilm(f.id);
    setPicked((p) => { const next = new Set(p); next.delete(f.id); return next; });
    await refresh();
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
      try {
        const film = await store.openFilm(f.id);
        if (!film) throw new Error("Không mở được phim");
        const segments = film.scenes.map((scene) => ({ scene, durationSec: scene.duration_sec || 6 }));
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
          (sceneIndex, localTimeSec) => shown.show(segments[sceneIndex].scene, localTimeSec),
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
      }
    }
    setJob(null);
    setBusy(false);
    await refresh();
  };

  const exportable = (films ?? []).filter((f) => !f.broken && f.sceneCount > 0);
  const button = "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all disabled:opacity-40";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85" role="dialog" aria-label="Kho phim">
      <div className="bg-[#0d0f17] border border-neutral-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-xs text-neutral-300">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-800">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white m-0">Kho Phim</h2>
            <p className="m-0 text-[11px] text-neutral-500 break-all">{folder && `Lưu tại ${folder}`}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" disabled={busy} onClick={() => void run(onNewFilm)} className={`${button} bg-emerald-800 border-emerald-600 text-white hover:bg-emerald-700`}><FilePlus2 className="w-3.5 h-3.5" /> Phim mới</button>
            <button type="button" disabled={busy} onClick={onClose} title="Đóng" className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-40"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 flex flex-col gap-3">
          {error && <div className="p-3 bg-red-950/80 border border-red-700 rounded-xl text-red-200 flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />{error}</div>}

          {job && (
            <div className="p-4 rounded-xl border border-red-800/60 bg-neutral-950 flex flex-wrap items-center gap-4">
              <canvas ref={preview} width={480} height={270} className="w-60 aspect-video bg-black rounded-lg" />
              <div className="flex-1 min-w-52 flex flex-col gap-2">
                <span className="font-semibold text-neutral-100">Đang xuất phim {job.index}/{job.total}: {job.name}</span>
                <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden"><div className="h-full bg-red-600" style={{ width: `${job.pct}%` }} /></div>
                <span>{job.pct}%{job.minutesLeft !== undefined && `, phim này còn khoảng ${job.minutesLeft} phút`}</span>
                <span className="text-neutral-500">Để nguyên tab này và đừng cho máy ngủ. Xuất xong phim nào thì phim đó đã nằm trong kho.</span>
                <button type="button" disabled={stopping} onClick={() => { stopAfter.current = true; setStopping(true); }} className={`${button} self-start bg-neutral-800 border-neutral-700`}>{stopping ? "Sẽ dừng sau phim này" : "Dừng sau phim này"}</button>
              </div>
            </div>
          )}

          {results.map((r, k) => (
            <div key={k} className={`p-3 rounded-xl border break-all ${r.ok ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-200" : "border-red-700 bg-red-950/60 text-red-200"}`}>
              <b>{r.name}:</b> {r.text}
            </div>
          ))}

          {films === null && <span className="text-neutral-500">Đang đọc kho phim...</span>}
          {films?.length === 0 && !error && <span className="text-neutral-500">Chưa có phim nào. Nạp JSON xong là phim tự lưu vào đây.</span>}
          {films?.map((f) => (
            <div key={f.id} className={`p-3 rounded-xl border flex flex-wrap items-center gap-3 ${f.id === openId ? "border-amber-600/70 bg-amber-950/20" : "border-neutral-800 bg-black/40"}`}>
              <input type="checkbox" aria-label={`Chọn ${f.name} để xuất`} disabled={busy || f.broken || !f.sceneCount} checked={picked.has(f.id)}
                onChange={(e) => setPicked((p) => { const next = new Set(p); if (e.target.checked) next.add(f.id); else next.delete(f.id); return next; })} />
              <div className="flex-1 min-w-48">
                <div className="text-sm font-semibold text-neutral-100">{f.name}{f.id === openId && <span className="ml-2 text-[11px] font-normal text-amber-300">đang mở</span>}</div>
                {f.broken
                  ? <div className="text-red-300">File film.json bị hỏng, không đọc được</div>
                  : <div className="text-neutral-400">{f.sceneCount} cảnh, {minutes(f.durationSec)}, {f.voicedCount ? `giọng ${f.voicedCount} cảnh` : "chưa có giọng"}, sửa lúc {new Date(f.updatedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}{f.videos.length > 0 && <span className="text-emerald-400">, đã xuất {f.videos.length} video</span>}</div>}
              </div>
              <button type="button" disabled={busy || f.broken} onClick={() => void open(f.id)} className={`${button} bg-amber-700 border-amber-500 text-white hover:bg-amber-600`}><FolderOpen className="w-3.5 h-3.5" /> Mở</button>
              <button type="button" disabled={busy || f.broken} onClick={() => void duplicate(f)} className={`${button} bg-neutral-800 border-neutral-700 hover:bg-neutral-700`}><Copy className="w-3.5 h-3.5" /> Nhân bản</button>
              <button type="button" disabled={busy || f.broken} onClick={() => void remove(f)} title={`Xoá ${f.name}`} className={`${button} bg-red-950/60 border-red-800/50 text-red-300 hover:bg-red-900/80`}><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>

        {exportable.length > 0 && !job && (
          <div className="px-5 py-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="underline text-neutral-400 hover:text-white" onClick={() => setPicked(picked.size === exportable.length ? new Set() : new Set(exportable.map((f) => f.id)))}>
              {picked.size === exportable.length ? "Bỏ chọn hết" : "Chọn hết"}
            </button>
            <button type="button" disabled={busy || picked.size === 0} onClick={() => void exportAll()} className={`${button} bg-red-700 border-red-500 text-white hover:bg-red-600`}>
              <Download className="w-3.5 h-3.5" /> Xuất lần lượt {picked.size} phim (16:9)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
