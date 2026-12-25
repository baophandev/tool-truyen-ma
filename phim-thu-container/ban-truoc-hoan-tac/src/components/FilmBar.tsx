import React from "react";
import { AlertTriangle, Check, Loader2, Save } from "lucide-react";
import type { useFilm } from "./useFilm";

type Store = ReturnType<typeof useFilm>;

/** Tên phim đang mở và tình trạng lưu */
export const FilmBar: React.FC<{ store: Store }> = ({ store }) => {
  const { film, saveState, saveError, notice } = store;
  const link = "underline font-semibold hover:text-white";
  return (
    <div className="border-b border-neutral-800/70 bg-[#0a0c13] px-4 md:px-8 py-2">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-400">
        <label className="flex items-center gap-2 min-w-0 flex-1">
          <span className="shrink-0">Phim đang mở:</span>
          <input
            value={film.name}
            onChange={(e) => store.setName(e.target.value)}
            aria-label="Tên phim"
            className="min-w-0 flex-1 max-w-md bg-transparent border-b border-neutral-700 focus:border-amber-500 outline-none px-1 py-0.5 text-sm font-semibold text-neutral-100"
          />
        </label>
        <span role="status" className="flex items-center gap-1.5">
          {saveState === "error" && (
            <span className="flex flex-wrap items-center gap-1.5 text-red-300">
              <AlertTriangle className="w-3.5 h-3.5" /> Chưa lưu được: {saveError}
              <button type="button" className={link} onClick={() => void store.save()}>Lưu lại</button>
            </span>
          )}
          {saveState === "conflict" && (
            <span className="flex flex-wrap items-center gap-1.5 text-red-300">
              <AlertTriangle className="w-3.5 h-3.5" /> Phim này vừa được sửa ở tab khác.
              <button type="button" className={link} onClick={() => void store.openFilm(film.id, true)}>Lấy bản ở tab kia</button>
              <button type="button" className={link} onClick={() => void store.saveAsNew()}>Giữ bản này thành phim riêng</button>
            </span>
          )}
          {(saveState === "saving" || saveState === "dirty") && <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang lưu...</>}
          {saveState === "idle" && (film.placeholder ? <><Save className="w-3.5 h-3.5" /> Phim trống, có cảnh là tự lưu</> : <span className="flex items-center gap-1.5 text-emerald-400"><Check className="w-3.5 h-3.5" /> Đã lưu trong Kho Phim</span>)}
        </span>
        {notice && (
          <span className="w-full flex items-center gap-2 text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {notice}
            <button type="button" className={link} onClick={store.clearNotice}>Đã hiểu</button>
          </span>
        )}
      </div>
    </div>
  );
};
