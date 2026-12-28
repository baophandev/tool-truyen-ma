import React, { useMemo, useState } from "react";
import { Shirt, Users } from "lucide-react";
import type { AccentColorId, AccentPartId, CharacterBaseId, CharacterFaceId, CostumeId, DirectorSceneScript, HeadItemId, LegItemId, NamedCharacterPreset, ShoulderItemId } from "../../engine/types";
import { actorOf, castList, changeCast, LOOK_NAMES, type CastChange, type CastEntry, type CastLook, type CastState, type LookField } from "../../engine/castEdit";
import { HEAD_ITEM_CATALOG, LEG_ITEM_CATALOG, SHOULDER_ITEM_CATALOG } from "../../engine/graphics/BodySocketItems";
import { ACCENT_COLOR_CATALOG } from "../../engine/silhouette/style";
import { ACCENT_PART_CATALOG } from "../../engine/silhouette/wardrobe";
import { BASE_OPTIONS, COSTUME_OPTIONS, FACE_OPTIONS, shortLabel, type Option } from "../assetOptions";
import { wearing } from "../studio/Inspector";
import { Look } from "../studio/Look";
import { ActorPicture, SideBySide } from "../studio/pictures";
import { button, Field, Heading, input, link, Note, Notice, percent, primary, sidebar, Slide, type Choice } from "../studio/ui";
import { BringCastDialog } from "./BringCastDialog";

interface Props {
  filmId: string;
  /** Rỗng khi phim chưa nạp cảnh nào */
  scenes: DirectorSceneScript[];
  characters: NamedCharacterPreset[];
  onChange: (change: (now: CastState) => CastState, label: string) => void;
  onOpenScene: (index: number) => void;
  onLoadFilm: () => void;
}

const short = <T extends string>(options: Option<T>[]): Choice[] => options.map(([id, label]) => [id, shortLabel(label)]);
const catalog = (list: { id: string; name: string }[]): Choice[] => list.map((x) => [x.id, x.name]);
/** Tên gọi trên thẻ, bỏ phần chú thích trong ngoặc */
const callName = (e: CastEntry) => e.name.replace(/\s*\(.*$/, "") || e.name;
const namesOf = (fields: LookField[]) => fields.map((f) => LOOK_NAMES[f]).join(", ");

/** Gõ xong mới đổi (rời ô hoặc Enter), vì mỗi lần đổi là cả phim đổi theo */
const Typed: React.FC<{ name: string; value: string; rows?: number; needed?: boolean; onSet: (value: string) => void }> = ({ name, value, rows, needed, onSet }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const text = draft?.trim();
    setDraft(null);
    if (text === undefined || text === value || (needed && !text)) return;
    onSet(text);
  };
  const common = { className: input, value: draft ?? value, onBlur: commit };
  return (
    <Field name={name}>
      {rows
        ? <textarea {...common} rows={rows} className={`${input} resize-y`} onChange={(e) => setDraft(e.target.value)} />
        : <input {...common} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commit()} />}
    </Field>
  );
};

/** Cả dàn nhân vật của phim. Sửa ở đây thì mọi cảnh và rắc-co cùng đổi */
export const CastView: React.FC<Props> = ({ filmId, scenes, characters, onChange, onOpenScene, onLoadFilm }) => {
  const cast = useMemo(() => castList(scenes, characters), [scenes, characters]);
  const [openId, setOpenId] = useState("");
  const [bringing, setBringing] = useState(false);
  const who = cast.find((c) => c.id === openId) ?? cast[0];
  const bring = <button type="button" className={button} aria-haspopup="dialog" onClick={() => setBringing(true)}><Users className="w-4 h-4" />Lấy nhân vật từ phim khác</button>;
  const dialog = bringing && <BringCastDialog filmId={filmId} here={cast} onChange={onChange} onClose={() => setBringing(false)} />;

  if (!who) return (
    <main className="flex-1 min-h-0 overflow-y-auto px-4 py-6">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-4">
        <Heading>Phim này chưa có nhân vật</Heading>
        <Note>Nạp rắc-co hoặc JSON cảnh quay thì các nhân vật hiện ra ở đây. Làm phim nhiều tập thì lấy luôn dàn nhân vật của tập trước.</Note>
        <div className="flex flex-wrap gap-2"><button type="button" className={primary} onClick={onLoadFilm}>Nạp phim</button>{bring}</div>
      </div>
      {dialog}
    </main>
  );

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_400px]">
      <main className="min-h-0 overflow-y-auto p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Heading>{cast.length} nhân vật</Heading>
          <span className="ml-auto">{bring}</span>
        </div>
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
          {cast.map((c) => {
            const actor = actorOf(c);
            return (
              <button key={c.id} type="button" data-cast={c.id} aria-pressed={c === who} onClick={() => setOpenId(c.id)}
                className={`flex flex-col rounded-lg overflow-hidden border-2 bg-raised text-left hover:bg-raised2 focus-visible:outline-2 focus-visible:outline-white ${c === who ? "border-pick" : "border-transparent hover:border-edge"}`}>
                <span className="w-full grid grid-cols-[1fr_1fr] gap-px bg-line">
                  <span className="block aspect-[2/3]"><ActorPicture actor={actor} /></span>
                  <span className="block bg-ink3"><span className="block w-full h-full"><ActorPicture actor={actor} crop="face" /></span></span>
                </span>
                <span className="w-full px-2.5 py-2 leading-tight">
                  <span className="block text-sm font-semibold text-ink line-clamp-2">{c.name}</span>
                  <span className="block mt-1 text-[13px] text-ink2">{c.scenes.length ? `${c.scenes.length} cảnh` : "Chưa có cảnh nào"}</span>
                </span>
              </button>
            );
          })}
        </div>
      </main>
      <aside className={sidebar} aria-label={`Sửa ${callName(who)}`}>
        <CastPanel key={who.id} who={who} beside={cast.find((c) => c !== who)} onChange={onChange} onOpenScene={onOpenScene} />
      </aside>
      {dialog}
    </div>
  );
};

const CastPanel: React.FC<{ who: CastEntry; beside?: CastEntry } & Pick<Props, "onChange" | "onOpenScene">> = ({ who, beside, onChange, onOpenScene }) => {
  const name = callName(who);
  const actor = actorOf(who);
  const change = (next: CastChange, label: string, everywhere = false) => onChange((now) => changeCast(now, who.id, next, everywhere), label);
  const dress = (patch: Partial<CastLook>, what: string) => change({ look: patch }, `Đã đổi ${what} của ${name} ở cả phim`);
  // Kéo thanh cỡ thì hình đổi ngay, thả tay mới đổi cả phim
  const [size, setSize] = useState<number | null>(null);
  const commitSize = () => {
    if (size !== null && size !== who.look.scale) dress({ scale: size }, "kích thước");
    setSize(null);
  };
  // Cỡ khác nhau thường là cố ý, vì đứng gần hay đứng xa
  const odd = who.odd.map((o) => ({ ...o, fields: o.fields.filter((f) => f !== "scale") })).filter((o) => o.fields.length);
  const { scale: _scale, ...clothes } = who.look;
  return (
    <>
      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <div className="aspect-[4/5] rounded-lg overflow-hidden"><SideBySide actor={{ ...actor, scale: size ?? who.look.scale }} beside={beside && actorOf(beside)} /></div>
        <div className="flex flex-col gap-2"><div className="aspect-square rounded-lg overflow-hidden"><ActorPicture actor={actor} crop="face" /></div>
          <Note>{beside ? `Đứng cạnh ${callName(beside)} để so cỡ.` : ""}</Note></div>
      </div>
      <div onPointerUp={commitSize} onKeyUp={commitSize} onBlur={commitSize}>
        <Slide name="Kích thước" value={size ?? who.look.scale} min={0.4} max={1.6} step={0.05} show={percent} onSet={setSize} />
      </div>
      <Note>{who.scenes.length ? `Sửa ở đây là đổi cả ${who.scenes.length} cảnh có ${name} và rắc-co. Hoàn tác một lần là trả lại hết.` : `${name} chưa có trong cảnh nào. Sửa ở đây là sửa rắc-co.`}</Note>
      {who.stale.length > 0 && (
        <Notice tone="warn">Rắc-co đang ghi khác với trong phim: {namesOf(who.stale)}. <button type="button" className={link} onClick={() => change({}, `Đã ghi lại ${name} vào rắc-co`)}>Ghi rắc-co theo phim</button></Notice>
      )}
      {odd.length > 0 && (
        <Notice tone="warn">
          Có {odd.length} cảnh {name} ăn mặc khác phần còn lại. Khi bạn đổi đồ, chỗ khác đó được giữ nguyên.
          <span className="mt-1.5 max-h-28 overflow-y-auto flex flex-col items-start gap-1">
            {odd.map((o) => <button key={o.index} type="button" className={`${link} text-left`} onClick={() => onOpenScene(o.index)}>Cảnh {o.index + 1}: {namesOf(o.fields)}</button>)}
          </span>
          <button type="button" className={`${button} mt-2`} onClick={() => change({ look: clothes }, `Đã cho ${name} mặc giống nhau ở cả phim`, true)}><Shirt className="w-4 h-4" />Cho mọi cảnh mặc giống nhau</button>
        </Notice>
      )}
      <Typed name="Tên" needed value={who.name} onSet={(v) => change({ name: v }, `Đã đổi tên ${name} thành ${v}`)} />
      <Look name="Quần áo" shape="tall" picture={wearing(actor, "costume")} value={who.look.costume} options={short(COSTUME_OPTIONS)} onPick={(v) => dress({ costume: v as CostumeId }, "quần áo")} />
      <Look name="Dáng người" shape="tall" picture={wearing(actor, "base")} value={who.look.base} options={short(BASE_OPTIONS)} onPick={(v) => dress({ base: v as CharacterBaseId }, "dáng người")} />
      <Look name="Khuôn mặt, tóc" picture={wearing(actor, "face", "head")} value={who.look.face} options={short(FACE_OPTIONS)} onPick={(v) => dress({ face: v as CharacterFaceId }, "khuôn mặt")} />
      <Look name="Trên đầu" picture={wearing(actor, "headItem", "head")} value={who.look.headItem} options={catalog(HEAD_ITEM_CATALOG)} onPick={(v) => dress({ headItem: v as HeadItemId }, "đồ trên đầu")} />
      <Look name="Trên vai" picture={wearing(actor, "shoulderItem", "shoulders")} value={who.look.shoulderItem} options={catalog(SHOULDER_ITEM_CATALOG)} onPick={(v) => dress({ shoulderItem: v as ShoulderItemId }, "đồ trên vai")} />
      <Look name="Ở chân" picture={wearing(actor, "legItem", "legs")} value={who.look.legItem} options={catalog(LEG_ITEM_CATALOG)} onPick={(v) => dress({ legItem: v as LegItemId }, "đồ ở chân")} />
      <Look name="Màu nhận dạng" shape="tall" picture={wearing(actor, "accentColor")} value={who.look.accentColor} options={catalog(ACCENT_COLOR_CATALOG)} onPick={(v) => dress({ accentColor: v as AccentColorId }, "màu nhận dạng")} />
      {who.look.accentColor !== "none" && <Look name="Món mang màu đó" shape="tall" picture={wearing(actor, "accentPart")} value={who.look.accentPart} options={catalog(ACCENT_PART_CATALOG)} onPick={(v) => dress({ accentPart: v as AccentPartId }, "món mang màu")} />}
      <Typed name="Mô tả trong rắc-co" rows={4} value={who.description} onSet={(v) => change({ description: v }, `Đã sửa mô tả của ${name}`)} />
    </>
  );
};
