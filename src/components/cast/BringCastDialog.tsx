import React, { useEffect, useState } from "react";
import { actorOf, bringCast, castList, type CastEntry, type CastState } from "../../engine/castEdit";
import { listFilms, loadFilm, type FilmSummary } from "../../engine/filmStorage";
import { Dialog } from "../studio/Look";
import { ActorPicture } from "../studio/pictures";
import { button, Note, Notice, Pick, primary } from "../studio/ui";

interface Props {
  filmId: string;
  /** Những người phim đang mở đã có */
  here: CastEntry[];
  onChange: (change: (now: CastState) => CastState, label: string) => void;
  onClose: () => void;
}

/** Lấy nhân vật của một phim khác trong kho, để các tập của một bộ phim trông giống nhau */
export const BringCastDialog: React.FC<Props> = ({ filmId, here, onChange, onClose }) => {
  const [films, setFilms] = useState<FilmSummary[] | null>(null);
  const [from, setFrom] = useState("");
  const [people, setPeople] = useState<CastEntry[] | null>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");
  const fail = (err: unknown) => setError(err instanceof Error ? err.message : String(err));

  useEffect(() => {
    listFilms().then(({ films: all }) => {
      const others = all.filter((f) => f.id !== filmId && !f.broken);
      setFilms(others);
      setFrom((now) => now || others[0]?.id || "");
    }).catch(fail);
  }, [filmId]);
  useEffect(() => {
    if (!from) return;
    let gone = false;
    setPeople(null);
    setError("");
    loadFilm(from).then((f) => {
      if (gone) return;
      const cast = castList(f.scenes, f.characters ?? []);
      setPeople(cast);
      setChosen(new Set(cast.map((c) => c.id)));
    }).catch((err) => { if (!gone) fail(err); });
    return () => { gone = true; };
  }, [from]);

  const flip = (id: string) => { const next = new Set(chosen); if (!next.delete(id)) next.add(id); setChosen(next); };
  const take = () => {
    const picked = people!.filter((p) => chosen.has(p.id));
    onChange((now) => bringCast(now, picked), `Đã lấy ${picked.length} nhân vật từ phim khác`);
    onClose();
  };
  return (
    <Dialog title="Lấy nhân vật từ phim khác" wide onClose={onClose}>
      {error && <Notice tone="danger">{error}</Notice>}
      {films && !films.length && <Note>Trong Kho phim chưa có phim nào khác.</Note>}
      {!!films?.length && (
        <>
          <Note>Người trùng mã thì đổi tên, ngoại hình và cỡ ở mọi cảnh của phim đang mở. Người chưa có thì được thêm vào rắc-co. Phim kia giữ nguyên.</Note>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-60"><Pick name="Phim" value={from} options={films.map((f) => [f.id, f.name] as const)} onPick={setFrom} /></div>
            <button type="button" className={button} disabled={!people?.length} onClick={() => setChosen(new Set(people!.map((p) => p.id)))}>Chọn hết</button>
            <button type="button" className={button} disabled={!chosen.size} onClick={() => setChosen(new Set())}>Bỏ chọn hết</button>
            <button type="button" className={primary} disabled={!people || !chosen.size} onClick={take}>{chosen.size ? `Lấy ${chosen.size} người` : "Chưa chọn ai"}</button>
          </div>
          {!people && !error && <Note>Đang đọc phim...</Note>}
          {people && !people.length && <Note>Phim này chưa có nhân vật nào.</Note>}
          <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
            {people?.map((p) => {
              const same = here.find((h) => h.id === p.id);
              return (
                <label key={p.id} data-bring={p.id} className={`flex flex-col rounded-lg overflow-hidden border-2 bg-raised cursor-pointer ${chosen.has(p.id) ? "border-pick" : "border-transparent hover:border-edge"}`}>
                  <span className="block w-full aspect-[2/3]"><ActorPicture actor={actorOf(p)} /></span>
                  <span className="flex items-start gap-2 px-2 py-1.5 text-[13px] leading-tight">
                    <input type="checkbox" className="w-4 h-4 accent-pick shrink-0" checked={chosen.has(p.id)} onChange={() => flip(p.id)} />
                    <span className="min-w-0"><b className="line-clamp-2">{p.name}</b><span className="block mt-0.5 text-ink2">{!same ? "Thêm mới" : same.scenes.length ? `Đổi ở ${same.scenes.length} cảnh` : "Đổi trong rắc-co"}</span></span>
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </Dialog>
  );
};
