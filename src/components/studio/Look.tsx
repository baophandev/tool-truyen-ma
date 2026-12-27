import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Images, X } from "lucide-react";
import { IdTag } from "./IdTag";
import { button, input, type Choice } from "./ui";

/** Bỏ dấu để gõ "den pin" cũng ra "Đèn pin" */
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

interface GalleryProps {
  title: string;
  options: readonly Choice[];
  value?: string;
  /** Vẽ hình cho một lựa chọn. `hot`: chuột đang ở trên ô đó */
  picture: (id: string, hot: boolean) => React.ReactNode;
  /** wide: ngang như khung phim. tall: đứng, cho hình cả người */
  shape?: "square" | "wide" | "tall";
  /** Xếp thành từng nhóm có tên */
  groupOf?: (id: string) => string;
  /** Id để tìm trong mã, khi khác với giá trị của lựa chọn */
  idOf?: (id: string) => string;
  onPick: (id: string) => void;
  onClose: () => void;
}

const SHAPES = {
  square: ["aspect-square", "grid-cols-[repeat(auto-fill,minmax(138px,1fr))]"],
  wide: ["aspect-video", "grid-cols-[repeat(auto-fill,minmax(210px,1fr))]"],
  tall: ["aspect-[2/3]", "grid-cols-[repeat(auto-fill,minmax(128px,1fr))]"],
} as const;

/** Một ô: chỉ vẽ hình khi cuộn tới, nên hộp có vài trăm món vẫn mở ngay */
const Tile: React.FC<{ id: string; code: string; name: string; on: boolean; shape: keyof typeof SHAPES; picture: GalleryProps["picture"]; onPick: (id: string) => void; root: React.RefObject<HTMLDivElement | null> }> = ({ id, code, name, on, shape, picture, onPick, root }) => {
  const box = useRef<HTMLButtonElement | null>(null);
  const [near, setNear] = useState(false);
  const [hot, setHot] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      setNear(true);
      watch.disconnect();
    }, { root: root.current, rootMargin: "80px" });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [root]);
  useEffect(() => { if (on) box.current?.scrollIntoView({ block: "center" }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`flex flex-col rounded-lg overflow-hidden border-2 bg-raised ${on ? "border-pick" : "border-transparent hover:border-edge"}`}>
      <button
        ref={box} type="button" data-option={id} aria-pressed={on} onClick={() => onPick(id)} onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}
        className="flex-1 flex flex-col text-left hover:bg-raised2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
      >
        <span className={`block w-full overflow-hidden ${SHAPES[shape][0]}`}>{near && picture(id, hot)}</span>
        <span className="px-2 py-1.5 text-[13px] leading-tight text-ink" title={name}><span className="line-clamp-2">{name}</span>{on && <span className="text-link">Đang dùng</span>}</span>
      </button>
      <IdTag id={code} />
    </div>
  );
};

/** Khung hộp nổi giữa màn hình. `head`: thứ nằm cạnh tên hộp */
export const Dialog: React.FC<{ title: string; head?: React.ReactNode; wide?: boolean; list?: React.RefObject<HTMLDivElement | null>; onClose: () => void; children: React.ReactNode }> = ({ title, head, wide, list, onClose, children }) => {
  const box = useRef<HTMLDialogElement | null>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return createPortal(
    <dialog
      ref={box} role="dialog" aria-label={title} onClose={onClose} onClick={(e) => e.target === box.current && onClose()}
      className={`mx-auto mt-[6vh] mb-auto ${wide ? "w-[min(1080px,94vw)]" : "w-[min(620px,94vw)]"} max-h-[88vh] p-0 overflow-hidden rounded-xl bg-panel text-ink border border-edge backdrop:bg-black/70 font-sans`}
    >
      <div className="w-full max-h-[88vh] flex flex-col">
        <div className="shrink-0 flex items-center gap-3 px-4 py-3 border-b border-line">
          <h2 className={`m-0 text-lg font-semibold ${head ? "whitespace-nowrap" : ""}`}>{title}</h2>
          {head}
          <button type="button" className={`${button} ${head ? "" : "ml-auto"}`} onClick={onClose} aria-label="Đóng"><X className="w-4 h-4" /></button>
        </div>
        <div ref={list} className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-4">{children}</div>
      </div>
    </dialog>,
    document.body
  );
};

/** Hộp chọn bằng hình: bấm hình nào là dùng hình đó */
export const Gallery: React.FC<GalleryProps> = ({ title, options, value, picture, shape = "square", groupOf, idOf = (id) => id, onPick, onClose }) => {
  const list = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = options.filter(([id, name]) => words.every((w) => plain(`${name} ${idOf(id)}`).includes(w)));
  const groups = useMemo(() => [...new Set(options.map(([id]) => groupOf?.(id) ?? ""))], [options, groupOf]);
  const grid = (items: readonly Choice[]) => (
    <div className={`grid gap-2.5 ${SHAPES[shape][1]}`}>
      {items.map(([id, name]) => <Tile key={id} id={id} code={idOf(id)} name={name} on={id === value} shape={shape} picture={picture} root={list} onPick={(v) => { onClose(); if (v !== value) onPick(v); }} />)}
    </div>
  );
  return (
    <Dialog
      title={title} wide list={list} onClose={onClose}
      head={options.length > 12 && <input type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc id" aria-label="Tìm" className={`${input} max-w-80 ml-auto`} />}
    >
      {groups.map((g) => {
        const items = groups.length > 1 ? found.filter(([id]) => groupOf!(id) === g) : found;
        return items.length > 0 && <section key={g} className="flex flex-col gap-2">{groups.length > 1 && <h3 className="m-0 text-sm font-semibold text-ink2">{g}</h3>}{grid(items)}</section>;
      })}
      {!found.length && <p className="m-0 text-sm text-ink2">Không có món nào tên hoặc id như vậy.</p>}
    </Dialog>
  );
};

type LookProps = Omit<GalleryProps, "onClose" | "title"> & {
  name: string;
  /** Tên hộp chọn khi khác tên ô */
  title?: string;
  /** Hình cả cảnh vẽ lâu hơn, nên ngoài ô chỉ để biểu tượng */
  bare?: boolean;
};

/** Ô chọn: hình và tên của thứ đang dùng, bấm vào thì mở hộp chọn */
export const Look: React.FC<LookProps> = ({ name, title, bare, ...rest }) => {
  const [open, setOpen] = useState(false);
  const { value, options, picture, idOf } = rest;
  const label = options.find(([id]) => id === value)?.[1] ?? value ?? "Chưa chọn";
  return (
    <div className="min-w-0 rounded-lg bg-well border border-edge">
      <button type="button" aria-label={`${name}: ${label}`} aria-haspopup="dialog" onClick={() => setOpen(true)} className="w-full min-w-0 flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-raised text-left focus-visible:outline-2 focus-visible:outline-white">
        <span className="shrink-0 w-14 h-14 rounded-md overflow-hidden bg-raised flex items-center justify-center text-ink3">{bare ? <Images className="w-5 h-5" /> : <React.Fragment key={value}>{picture(value ?? "", false)}</React.Fragment>}</span>
        <span className="min-w-0 text-[13px] text-ink2">{name}<span className="block text-sm leading-tight text-ink line-clamp-2">{label}</span></span>
      </button>
      {value && <IdTag key={value} id={idOf ? idOf(value) : value} className="ml-[66px] mb-1 max-w-[calc(100%-70px)]" />}
      {open && <Gallery {...rest} title={title ?? name} onClose={() => setOpen(false)} />}
    </div>
  );
};

/** Nút mở hộp chọn để thêm món mới */
export const AddLook: React.FC<Omit<GalleryProps, "onClose"> & { children: React.ReactNode; className?: string; label?: string }> = ({ children, className, label, ...rest }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className ?? button} aria-label={label} title={label} aria-haspopup="dialog" onClick={() => setOpen(true)}>{children}</button>
      {open && <Gallery {...rest} onClose={() => setOpen(false)} />}
    </>
  );
};
