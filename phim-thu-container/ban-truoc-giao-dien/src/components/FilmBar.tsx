import React from "react";
import { AlertTriangle, Check, Loader2, Redo2, Save, Undo2 } from "lucide-react";
import type { useFilm } from "./useFilm";

type Store = ReturnType<typeof useFilm>;

/** Tên phim đang mở, hoàn tác và tình trạng lưu. `children` là các nút chuyển màn hình, khi có thì thanh này chiếm cả bề ngang */
export const FilmBar: React.FC<{ store: Store; onUndo: () => void; onRedo: () => void; children?: React.ReactNode }> = ({ store, onUndo, onRedo, children }) => {
  const { film, saveState, saveError, notice } = store;
  const step = "flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-neutral-700 disabled:opacity-40 disabled:hover:bg-neutral-800";
  const link = "underline font-semibold hover:text-white";
  return (
    <div className={`shrink-0 border-b py-2 ${children ? "bg-[#1d2225] border-[#2e3539] px-4" : "bg-[#0a0c13] border-neutral-800/70 px-4 md:px-8"}`}>
      <div className={`${children ? "" : "max-w-7xl mx-auto"} flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-400`}>
        <label className="flex items-center gap-2 min-w-0 flex-1">
          <span className="shrink-0">Phim đang mở:</span>
          <input
            value={film.name}
            onChange={(e) => store.setName(e.target.value)}
            aria-label="Tên phim"
            className="min-w-0 flex-1 max-w-md bg-transparent border-b border-neutral-700 focus:border-amber-500 outline-none px-1 py-0.5 text-sm font-semibold text-neutral-100"
          />
        </label>
        <span className="flex items-center gap-2">
          <button type="button" className={step} onClick={onUndo} disabled={!store.canUndo} title="Ctrl+Z"><Undo2 className="w-3.5 h-3.5" /> Hoàn tác</button>
          <button type="button" className={step} onClick={onRedo} disabled={!store.canRedo} title="Ctrl+Y"><Redo2 className="w-3.5 h-3.5" /> Làm lại</button>
          <span role="status" className="min-w-0 max-w-64 truncate text-neutral-300">{store.lastAction}</span>
        </span>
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
        {children}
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
