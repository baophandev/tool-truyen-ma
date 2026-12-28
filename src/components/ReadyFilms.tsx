import React, { useCallback, useEffect, useState } from "react";
import { FolderOpen, Play, RefreshCw } from "lucide-react";
import { listFilms, type FilmSummary } from "../engine/filmStorage";
import { episodeTitle, fetchEpisode, filmTitle, listReadyFilms, nameToLoad, prepareEpisode, type LoadedEpisode, type ReadyEpisode, type ReadyFilm, type SceneWarnings } from "../engine/readyFilms";
import { button, Heading, input, link, Note, Notice, primary } from "./studio/ui";

interface Props {
  /** Phim đang mở được cất vào Kho phim, tập này thành phim mới. Trả về false nếu người dùng ở lại phim cũ */
  onLoad: (name: string, episode: LoadedEpisode) => Promise<boolean>;
  /** Mở lại tập đã nạp từ trước, còn nguyên giọng đọc và chỗ đã sửa */
  onOpen: (filmId: string) => Promise<void>;
  onWatch: () => void;
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));
/** Ít phim thì nhìn là thấy, nhiều hơn mới cần ô tìm */
const SEARCH_FROM = 6;
const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

/** Mọi phim trong thư mục json/ và kich-ban/, xếp theo phim rồi theo tập. Mỗi tập một nút */
export const ReadyFilms: React.FC<Props> = ({ onLoad, onOpen, onWatch }) => {
  const [films, setFilms] = useState<ReadyFilm[] | null>(null);
  const [stored, setStored] = useState<FilmSummary[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState<{ name: string; list: SceneWarnings[] } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [ready, kept] = await Promise.all([listReadyFilms(), listFilms()]);
      setFilms(ready);
      setStored(kept.films.filter((f) => !f.broken && f.sceneCount > 0));
      setError("");
    } catch (err) {
      setFilms([]);
      setError(message(err));
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    setError("");
    setReview(null);
    try { await work(); } catch (err) { setError(message(err)); } finally { setBusy(""); }
  };
  const load = (film: ReadyFilm, e: ReadyEpisode) => run(`${film.folder}/${e.number}`, async () => {
    const name = nameToLoad(film, e);
    const episode = prepareEpisode(await fetchEpisode(film.folder, e.number));
    if (!(await onLoad(name, episode))) return;
    // Có chỗ cần biết thì dừng ở đây cho người dùng đọc, không thì sang xem phim luôn
    if (episode.warnings.length) { setReview({ name, list: episode.warnings }); await refresh(); } else onWatch();
  });

  const wanted = flat(search.trim());
  const shown = (films ?? []).filter((f) => !wanted || flat([filmTitle(f), f.folder, ...f.episodes.map((e) => e.title ?? "")].join(" ")).includes(wanted));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Note>Phim trong thư mục json của công cụ. Bấm Nạp phim là có đủ nhân vật, cảnh và kịch bản.</Note>
        <button type="button" className={button} disabled={Boolean(busy)} onClick={() => void refresh()}><RefreshCw className="w-4 h-4" />Đọc lại thư mục</button>
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      {review && (
        <Notice tone="warn">
          <div className="flex flex-col items-start gap-2">
            <b className="text-ink">Đã nạp "{review.name}", có vài chỗ nên xem lại</b>
            <div className="max-h-52 w-full overflow-y-auto flex flex-col gap-2">
              {review.list.map((w) => (
                <div key={w.label}>
                  <div className="font-semibold">{w.label}</div>
                  <ul className="list-disc pl-5 m-0">{w.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              ))}
            </div>
            <button type="button" className={primary} onClick={onWatch}><Play className="w-4 h-4" />Xem phim</button>
          </div>
        </Notice>
      )}
      {films && films.length >= SEARCH_FROM && <input type="search" className={input} value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm phim" placeholder="Tìm theo tên phim hoặc tên tập" />}
      {!films && <Note>Đang đọc thư mục...</Note>}
      {films && !films.length && !error && <Note>Chưa có phim nào. Đặt file vào json/ten-phim/tap-1-raccord.json và json/ten-phim/tap-1-canh.json rồi bấm Đọc lại thư mục.</Note>}
      {films && films.length > 0 && !shown.length && <Note>Không có phim nào khớp "{search}".</Note>}

      {shown.map((film) => {
        const ready = film.episodes.filter((e) => e.sceneCount > 0).length;
        return (
          <section key={film.folder} aria-label={filmTitle(film)} className="rounded-lg border border-line bg-panel">
            <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3 border-b border-line">
              <Heading>{filmTitle(film)}</Heading>
              <span className="text-[13px] text-ink3">{film.episodes.length > 1 ? `${ready}/${film.episodes.length} tập nạp được` : "1 tập"}</span>
            </header>
            <ul className="m-0 p-0 list-none divide-y divide-line">
              {film.episodes.map((e) => {
                const key = `${film.folder}/${e.number}`;
                const kept = stored.find((s) => s.name === nameToLoad(film, e));
                const sub = episodeTitle(e);
                return (
                  <li key={e.number} className="px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="min-w-0 flex-1 basis-60">
                      <span className="block font-semibold">Tập {e.number}{sub && `: ${sub}`}</span>
                      <span className="block text-[13px] text-ink3">
                        {e.broken ? <span className="text-danger">File JSON bị lỗi, chưa đọc được</span>
                          : e.sceneCount ? `${e.sceneCount} cảnh, dài ${clock(e.seconds)}${e.hasRaccord ? "" : ", chưa có rắc-co"}${e.hasScript ? "" : ", chưa có kịch bản"}${kept ? ". Đã có trong Kho phim" : ""}`
                          : e.hasScript ? "Mới có kịch bản, chưa có JSON cảnh" : "Mới có rắc-co, chưa có JSON cảnh"}
                      </span>
                    </span>
                    {e.sceneCount > 0 && !e.broken && (
                      <span className="flex items-center gap-3">
                        {kept && <button type="button" className={link} disabled={Boolean(busy)} title="Tạo thêm một phim mới từ JSON. Phim đã nạp trước đó vẫn giữ nguyên" onClick={() => void load(film, e)}>{busy === key ? "Đang nạp..." : "Nạp bản mới từ JSON"}</button>}
                        {kept
                          ? <button type="button" className={primary} disabled={Boolean(busy)} onClick={() => void run(key, () => onOpen(kept.id))}><FolderOpen className="w-4 h-4" />Mở phim</button>
                          : <button type="button" className={primary} disabled={Boolean(busy)} onClick={() => void load(film, e)}><Play className="w-4 h-4" />{busy === key ? "Đang nạp..." : "Nạp phim"}</button>}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
};
