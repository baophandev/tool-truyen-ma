import React, { useCallback, useEffect, useState } from "react";
import { Bookmark, RotateCcw, Trash2 } from "lucide-react";
import type { useFilm } from "./useFilm";
import type { FilmMark } from "../engine/filmStorage";
import { Dialog } from "./studio/Look";
import { button, input, Note, Notice, primary } from "./studio/ui";

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const nextName = (marks: FilmMark[]) => {
  let n = 1;
  while (marks.some((m) => m.name === `Bản ưng ý ${n}`)) n++;
  return `Bản ưng ý ${n}`;
};

/** Các mốc đã lưu của phim đang mở: lưu thêm, quay về, xoá */
export const MarksDialog: React.FC<{ store: ReturnType<typeof useFilm>; onClose: () => void }> = ({ store, onClose }) => {
  const [marks, setMarks] = useState<FilmMark[] | null>(null);
  /** null: người dùng chưa gõ gì, dùng tên gợi ý */
  const [name, setName] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ id: string; what: "restore" | "remove" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const { listMarks, addMark, restoreMark, removeMark, film } = store;

  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setDone("");
    try { await work(); setMarks(await listMarks()); } catch (err) { setError(err instanceof Error ? err.message : String(err)); setMarks((m) => m ?? []); }
    setAsking(null);
    setBusy(false);
  }, [listMarks]);
  useEffect(() => { void run(async () => undefined); }, [run]);

  const wanted = (name ?? nextName(marks ?? [])).trim();
  const add = () => run(async () => { await addMark(wanted); setName(null); setDone(`Đã lưu mốc "${wanted}".`); });
  return (
    <Dialog title="Mốc để quay về" onClose={onClose}>
      <Note>Trước khi sửa nhiều, lưu lại phim như lúc này. Sửa xong không ưng thì lấy lại cả phim như lúc lưu: cảnh, giọng đọc, ảnh bìa, intro.</Note>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (wanted && !busy) void add(); }}>
        <input className={input} aria-label="Tên mốc" maxLength={80} value={name ?? nextName(marks ?? [])} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className={`${primary} shrink-0`} disabled={busy || !wanted || film.placeholder}><Bookmark className="w-4 h-4" />Lưu mốc</button>
      </form>
      {film.placeholder && <Note>Phim chưa có cảnh nào nên chưa lưu mốc được.</Note>}
      {error && <Notice tone="danger">{error}</Notice>}
      {done && <Notice tone="good">{done}</Notice>}
      {marks?.length === 0 && <Note>Phim này chưa có mốc nào.</Note>}
      <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
        {marks?.map((m) => (
          <li key={m.id} data-mark={m.name} className="rounded-lg bg-raised px-3 py-2 flex flex-wrap items-center gap-2">
            <span className="flex-1 min-w-40"><span className="block text-sm break-words">{m.name}</span><span className="block text-[13px] text-ink2">{when(m.at)}, {m.sceneCount} cảnh{m.auto ? ", công cụ tự lưu" : ""}</span></span>
            {asking?.id === m.id ? (
              <span className="flex flex-wrap items-center gap-2 text-[13px]">
                {asking.what === "restore" ? "Đổi cả phim về mốc này?" : "Xoá mốc này?"}
                <button type="button" className={`${button} ${asking.what === "remove" ? "text-danger!" : ""}`} disabled={busy} onClick={() => void run(async () => {
                  if (asking.what === "remove") return removeMark(m.id);
                  await restoreMark(m.id);
                  setDone(`Phim đã về mốc "${m.name}". Bản vừa rồi nằm ở mốc "Trước khi quay về".`);
                })}>{asking.what === "restore" ? "Đổi về mốc này" : "Xoá"}</button>
                <button type="button" className={button} disabled={busy} onClick={() => setAsking(null)}>Thôi</button>
              </span>
            ) : (
              <>
                <button type="button" className={button} disabled={busy} onClick={() => setAsking({ id: m.id, what: "restore" })}><RotateCcw className="w-4 h-4" />Lấy lại</button>
                <button type="button" className={button} disabled={busy} aria-label={`Xoá mốc ${m.name}`} onClick={() => setAsking({ id: m.id, what: "remove" })}><Trash2 className="w-4 h-4" /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
};
