import React, { useState } from "react";
import { AlertTriangle, Bookmark, Check, FilePlus2, FolderOpen, Loader2, Redo2, Trash2, Undo2 } from "lucide-react";
import type { useFilm } from "./useFilm";
import { MarksDialog } from "./MarksDialog";
import { button, link } from "./studio/ui";

type Store = ReturnType<typeof useFilm>;
export type Screen = "load" | "cast" | "player" | "editor" | "cover" | "intro" | "exporter";
/** Theo đúng thứ tự làm một phim */
const SCREENS: readonly (readonly [id: Screen, name: string])[] = [["load", "Nạp phim"], ["cast", "Nhân vật"], ["player", "Xem phim"], ["editor", "Sửa cảnh"], ["cover", "Ảnh bìa"], ["intro", "Intro"], ["exporter", "Xuất phim"]];

interface Props {
  store: Store;
  screen: Screen;
  onScreen: (screen: Screen) => void;
  onOpenLibrary: () => void;
  onNewFilm: () => void;
  onReset: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

/** Thanh trên cùng, giống nhau ở mọi màn hình: phim nào, lưu chưa, hoàn tác, và các bước làm phim */
export const FilmBar: React.FC<Props> = ({ store, screen, onScreen, onOpenLibrary, onNewFilm, onReset, onUndo, onRedo }) => {
  const { film, saveState, saveError, notice } = store;
  const [marking, setMarking] = useState(false);
  return (
    <header className="shrink-0 bg-panel border-b border-line px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-ink3">
      <span className="flex gap-1.5">
        <button type="button" className={button} onClick={onOpenLibrary} title="Mở phim khác, nhân bản, xoá, hoặc xuất nhiều phim liền một lúc"><FolderOpen className="w-4 h-4" />Kho phim</button>
        <button type="button" className={button} onClick={onNewFilm} title="Cất phim đang mở vào Kho phim rồi mở một phim trống"><FilePlus2 className="w-4 h-4" />Phim mới</button>
        <button type="button" className={`${button} text-danger!`} onClick={onReset} title="Xoá hẳn phim đang mở và các file rắc-co trong máy, rồi mở một phim trống"><Trash2 className="w-4 h-4" />Reset dự án</button>
      </span>
      <input
        value={film.name} onChange={(e) => store.setName(e.target.value)} aria-label="Tên phim" title="Tên phim, bấm để đổi"
        className="min-w-40 flex-1 max-w-sm rounded-lg bg-transparent border border-transparent hover:border-edge focus:border-pick focus:bg-well outline-none px-2 py-1.5 text-[15px] font-semibold text-ink"
      />
      {(saveState === "idle" || saveState === "saving" || saveState === "dirty") && (
        <span role="status" className="flex items-center gap-1.5 whitespace-nowrap">
          {saveState !== "idle" ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang lưu</> : film.placeholder ? "Phim trống" : <><Check className="w-3.5 h-3.5 text-good" />Đã lưu</>}
        </span>
      )}
      <span className="flex items-center gap-1.5 min-w-0">
        <button type="button" className={button} onClick={onUndo} disabled={!store.canUndo} title="Hoàn tác (Ctrl+Z)" aria-label="Hoàn tác"><Undo2 className="w-4 h-4" /></button>
        <button type="button" className={button} onClick={onRedo} disabled={!store.canRedo} title="Làm lại (Ctrl+Y)" aria-label="Làm lại"><Redo2 className="w-4 h-4" /></button>
        <button type="button" className={button} onClick={() => setMarking(true)} aria-haspopup="dialog" title="Lưu lại phim như lúc này, sau không ưng thì quay về"><Bookmark className="w-4 h-4" />Mốc</button>
        <span role="status" className="hidden xl:block max-w-56 truncate">{store.lastAction}</span>
      </span>
      {marking && <MarksDialog store={store} onClose={() => setMarking(false)} />}
      <nav aria-label="Các bước làm phim" className="ml-auto flex gap-1 rounded-lg bg-well border border-edge p-0.5">
        {SCREENS.map(([id, name], i) => (
          <button key={id} type="button" aria-current={id === screen ? "page" : undefined} onClick={() => onScreen(id)}
            className={`min-h-8 px-3 rounded-md whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white ${id === screen ? "bg-ink text-ground font-semibold" : "text-ink2 hover:bg-raised hover:text-ink"}`}>
            {i + 1}. {name}
          </button>
        ))}
      </nav>
      {(saveState === "error" || saveState === "conflict" || notice) && (
        <div className="w-full flex flex-col gap-1.5">
          {saveState === "error" && (
            <span role="alert" className="flex flex-wrap items-center gap-2 text-danger">
              <AlertTriangle className="w-4 h-4" />Chưa lưu được: {saveError}
              <button type="button" className={link} onClick={() => void store.save()}>Lưu lại</button>
            </span>
          )}
          {saveState === "conflict" && (
            <span role="alert" className="flex flex-wrap items-center gap-2 text-danger">
              <AlertTriangle className="w-4 h-4" />Phim này vừa được sửa ở tab khác.
              <button type="button" className={link} onClick={() => void store.openFilm(film.id, true)}>Lấy bản ở tab kia</button>
              <button type="button" className={link} onClick={() => void store.saveAsNew()}>Giữ bản này thành phim riêng</button>
            </span>
          )}
          {notice && (
            <span className="flex items-center gap-2 text-warn">
              <AlertTriangle className="w-4 h-4 shrink-0" />{notice}
              <button type="button" className={link} onClick={store.clearNotice}>Đã hiểu</button>
            </span>
          )}
        </div>
      )}
    </header>
  );
};
