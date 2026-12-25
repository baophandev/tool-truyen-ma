import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DetailId, StructureId } from "../../engine/types";
import { SilhouetteDetail, SilhouetteStructure } from "../../engine/silhouette/SilhouetteAssets";
import { DETAIL_RULES, STRUCTURE_RULES } from "../../engine/placementRules";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

/** Hình nhỏ của một món, tự co cho vừa khung */
const Picture: React.FC<{ kind: "structure" | "detail"; id: string }> = React.memo(({ kind, id }) => {
  const art = useRef<SVGGElement | null>(null);
  const [view, setView] = useState("-100 -200 200 220");
  useLayoutEffect(() => {
    const b = art.current?.getBBox();
    if (!b?.width || !b.height) return;
    const side = Math.max(b.width, b.height) * 1.1;
    setView(`${b.x + b.width / 2 - side / 2} ${b.y + b.height / 2 - side / 2} ${side} ${side}`);
  }, []);
  return (
    <svg viewBox={view} className="w-full aspect-square bg-[#8b999d] rounded-md" aria-hidden="true">
      <g ref={art}>
        {kind === "structure" ? <SilhouetteStructure id={id as StructureId} scale={1} time={1.3} /> : <SilhouetteDetail id={id as DetailId} scale={1} time={1.3} />}
      </g>
    </svg>
  );
});

interface Props<K extends "structure" | "detail"> {
  kind: K;
  current?: string;
  onPick: (id: K extends "structure" ? StructureId : DetailId) => void;
}

/** Kho đồ: gõ tên để tìm, không cần dấu */
export function AssetPicker<K extends "structure" | "detail">({ kind, current, onPick }: Props<K>) {
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(24);
  const all = useMemo(() => Object.entries<{ name: string }>(kind === "structure" ? STRUCTURE_RULES : DETAIL_RULES).map(([id, r]) => ({ id, name: r.name, key: plain(`${r.name} ${id}`) })), [kind]);
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = all.filter((a) => words.every((w) => a.key.includes(w)));
  return (
    <div className="flex flex-col gap-2">
      <input
        type="search" value={query} placeholder="Tìm tên món, ví dụ: đèn, ghế" aria-label="Tìm món"
        onChange={(e) => { setQuery(e.target.value); setShown(24); }}
        className="w-full bg-[#101315] border border-[#3b4449] rounded-lg px-2.5 py-2 text-sm text-[#eef1f2]"
      />
      <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
        {found.slice(0, shown).map((a) => (
          <button
            key={a.id} type="button" title={a.name} onClick={() => onPick(a.id as Parameters<typeof onPick>[0])}
            className={`flex flex-col gap-1 p-1 rounded-lg border text-left text-[11px] leading-tight text-[#c4ccd0] hover:bg-[#323a3f] ${a.id === current ? "border-[#3a9be8]" : "border-transparent"}`}
          >
            <Picture kind={kind} id={a.id} />
            <span className="line-clamp-2">{a.name}</span>
          </button>
        ))}
      </div>
      {!found.length && <p className="m-0 text-[13px] text-[#b3bdc2]">Không có món nào tên như vậy.</p>}
      {found.length > shown && <button type="button" onClick={() => setShown(shown + 24)} className="text-[13px] text-[#8cc8f7] underline">Xem thêm, còn {found.length - shown} món</button>}
    </div>
  );
}
