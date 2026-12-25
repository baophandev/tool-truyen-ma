import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ActorActionId, ActorConfig, CharacterPoseId, DetailId, FacingDirection, HeldItemId, MoodId, PlaceId, StructureId } from "../../engine/types";
import { ACTION_IDS, actionName, MOVES } from "../../engine/acting";
import { HELD_ITEM_CATALOG } from "../../engine/graphics/HandheldItems";
import { DETAIL_RULES, STRUCTURE_RULES } from "../../engine/placementRules";
import { PLACES, VALID_PLACES } from "../../engine/places";
import { MOOD_IDS, MOODS } from "../../engine/silhouette/expression";
import { addFigure, switchLayout, type ThumbSource } from "../../engine/thumbnail/read";
import { arrange, BACKDROPS, FONTS, FRAMES, LAYOUTS, lookFor, MARKS, rearrange, TEXT_COLORS, TEXT_SIDES, type ThumbFigure, type ThumbFontId, type ThumbFrameId, type ThumbLayoutId, type ThumbMark, type ThumbnailSpec, type ThumbObject, type ThumbScene, type ThumbTextSide } from "../../engine/thumbnail/spec";
import { POSE_OPTIONS, shortLabel } from "../assetOptions";
import { detailPicture, doing, groupOfAction, holding, structurePicture, wearing } from "../studio/Inspector";
import { AddLook, Look } from "../studio/Look";
import { ActorPicture, ScenePicture } from "../studio/pictures";
import { button, Fold, Heading, link, Note, percent, Pick, Segments, Slide, Text, Tick, type Choice } from "../studio/ui";
import type { Part } from "./CoverStage";

interface Props {
  spec: ThumbnailSpec;
  source: ThumbSource;
  selected: Part | null;
  onSelect: (part: Part | null) => void;
  onChange: (next: ThumbnailSpec, label: string) => void;
}

const names = <T extends string>(all: Record<T, string | { name: string }>): (readonly [T, string])[] => (Object.entries(all) as [T, string | { name: string }][]).map(([id, v]) => [id, typeof v === "string" ? v : v.name] as const);
const THINGS: Choice[] = [...names(STRUCTURE_RULES), ...names(DETAIL_RULES)];
const thingPicture = (id: string) => (id in STRUCTURE_RULES ? structurePicture(id) : detailPicture(id));
const thingGroup = (id: string) => (id in STRUCTURE_RULES ? "Món lớn" : "Món nhỏ");
const VIEWS: Choice[] = [["side", "Nhìn nghiêng"], ["back", "Quay lưng lại"], ["front", "Bóng đen, chỉ thấy hai mắt"]];
const POSES: Choice[] = POSE_OPTIONS.map(([id, label]) => [id, shortLabel(label)]);
const ACTIONS: Choice[] = [["", "Đứng yên"], ...ACTION_IDS.filter((id) => !MOVES[id]).map((id): Choice => [id, actionName(id)])];

/** Chọn màu bằng chấm màu */
const Swatches = <T extends string>({ label, value, colors, onPick }: { label: string; value: T; colors: (readonly [id: T, name: string, css: string])[]; onPick: (id: T) => void }) => (
  <div className="flex flex-col gap-1.5 text-[13px] text-ink2">
    {label}
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {colors.map(([id, name, css]) => (
        <button key={id} type="button" title={name} aria-label={name} aria-pressed={id === value} onClick={() => onPick(id)} style={{ background: css }}
          className={`w-9 h-9 rounded-full border-2 focus-visible:outline-2 focus-visible:outline-white ${id === value ? "border-white ring-2 ring-pick" : "border-edge"}`} />
      ))}
    </div>
  </div>
);
const TEXT_SWATCHES = (Object.keys(TEXT_COLORS) as (keyof typeof TEXT_COLORS)[]).map((id) => [id, TEXT_COLORS[id].name, TEXT_COLORS[id].hex] as const);
const BACK_SWATCHES = (Object.keys(BACKDROPS) as (keyof typeof BACKDROPS)[]).map((id) => [id, BACKDROPS[id].name, `radial-gradient(circle, ${BACKDROPS[id].ramp[3]}, ${BACKDROPS[id].ramp[2]} 45%, ${BACKDROPS[id].ramp[1]})`] as const);

/** Cột phải: món nào đang được bấm trên ảnh thì hiện phần chỉnh của món đó lên đầu */
export const CoverInspector: React.FC<Props> = ({ spec, source, selected, onSelect, onChange }) => {
  const set = (patch: Partial<ThumbnailSpec>, label = "Đã sửa ảnh bìa") => onChange({ ...spec, ...patch }, label);
  const isScene = spec.layout === "scene";
  const nameOf = (f: ThumbFigure) => source.cast.find((c) => c.id === f.who)?.name ?? f.who;

  const person = (f: ThumbFigure, i: number) => {
    const patch = (p: Partial<ThumbFigure>, label = `Đã sửa ${nameOf(f)} trên ảnh bìa`) => set({ figures: spec.figures.map((o, k) => (k === i ? { ...o, ...p } : o)) }, label);
    const actor: ActorConfig = { id: "cover", slot: "center", facing: f.facing, ...lookFor(f, source.cast), pose: f.pose, mood: f.mood, heldItem: f.heldItem ?? "none" };
    const known = source.cast.map((c): Choice => [c.id, c.name]);
    return (
      <>
        <Look name="Là ai" shape="tall" value={f.who} options={known.some(([id]) => id === f.who) ? known : [[f.who, f.who], ...known]}
          picture={(id) => <ActorPicture actor={{ ...actor, ...lookFor({ ...f, who: id }, source.cast) }} />} onPick={(who) => patch({ who, look: undefined }, "Đã đổi người trên ảnh bìa")} />
        <Look name="Tâm trạng" picture={wearing(actor, "mood", "face")} value={f.mood ?? ""} options={[["", "Theo khuôn mặt"], ...MOOD_IDS.map((id): Choice => [id, MOODS[id].name])]} onPick={(v) => patch({ mood: (v || undefined) as MoodId | undefined })} />
        <Look name="Đang làm gì" picture={doing(actor)} groupOf={(id) => (id ? groupOfAction(id) : "Không làm gì")} value={f.action ?? ""} options={ACTIONS} onPick={(v) => patch({ action: (v || undefined) as ActorActionId | undefined })} />
        <Segments label="Cỡ hình" value={f.frame} options={names<ThumbFrameId>(FRAMES)} onPick={(frame) => patch({ frame })} />
        <Slide name="To nhỏ" value={f.size} min={0.3} max={2} step={0.05} show={percent} onSet={(size) => patch({ size })} />
        <div className="grid grid-cols-2 gap-2">
          <Pick name="Mặt hướng về" value={f.facing} options={[["left", "Bên trái"], ["right", "Bên phải"]]} onPick={(v) => patch({ facing: v as FacingDirection })} />
          <Pick name="Góc nhìn" value={f.view ?? "side"} options={VIEWS} onPick={(v) => patch({ view: v === "side" ? undefined : (v as ThumbFigure["view"]) })} />
        </div>
        <Tick name="Đứng phía sau, mờ theo màu nền" on={Boolean(f.behind)} onSet={(behind) => patch({ behind })} />
        <Fold name="Tư thế, đồ cầm trên tay">
          <Look name="Tư thế" picture={wearing(actor, "pose", "fit")} value={f.pose} options={POSES} onPick={(v) => patch({ pose: v as CharacterPoseId })} />
          <Look name="Cầm trên tay" picture={holding(actor)} value={f.heldItem ?? "none"} options={HELD_ITEM_CATALOG.map((x): Choice => [x.id, x.name])} onPick={(v) => patch({ heldItem: v === "none" ? undefined : (v as HeldItemId) })} />
        </Fold>
        <button type="button" className={`${button} self-start`} onClick={() => { onSelect(null); set({ figures: spec.figures.filter((_, k) => k !== i) }, `Đã bỏ ${nameOf(f)} khỏi ảnh bìa`); }}><Trash2 className="w-4 h-4" />Bỏ người này</button>
      </>
    );
  };

  const thing = (o: ThumbObject) => {
    const patch = (p: Partial<ThumbObject>) => set({ object: { ...o, ...p } }, "Đã sửa món đồ trên ảnh bìa");
    return (
      <>
        <Look name="Là món" title="Chọn món đồ" value={o.id} options={THINGS} groupOf={thingGroup} picture={thingPicture} onPick={(id) => patch({ id: id as StructureId | DetailId })} />
        <Slide name="To nhỏ" value={o.size} min={0.2} max={3} step={0.05} show={percent} onSet={(size) => patch({ size })} />
        <Pick name="Dấu chỉ vào món này" value={o.mark} options={names<ThumbMark>(MARKS)} onPick={(v) => patch({ mark: v as ThumbMark })} />
        <button type="button" className={`${button} self-start`} onClick={() => { onSelect(null); set({ object: undefined }, "Đã bỏ món đồ khỏi ảnh bìa"); }}><Trash2 className="w-4 h-4" />Bỏ món này</button>
      </>
    );
  };

  const shot = (s: ThumbScene) => {
    const scene = source.scenes.find((c) => c.scene_id === s.id);
    const patch = (p: Partial<ThumbScene>) => set({ scene: { ...s, ...p } }, "Đã sửa hình cảnh trên ảnh bìa");
    return (
      <section className="flex flex-col gap-3">
        <Heading>Cảnh trong phim</Heading>
        <Look name="Cảnh" title="Chọn cảnh" shape="wide" bare value={s.id} options={source.scenes.map((c, i): Choice => [c.scene_id, `${i + 1}. ${c.title || c.scene_id}`])}
          picture={(id) => { const c = source.scenes.find((x) => x.scene_id === id); return c && <ScenePicture scene={c} />; }}
          onPick={(id) => patch({ id, at: (source.scenes.find((c) => c.scene_id === id)?.duration_sec || 6) * 0.4 })} />
        <Slide name="Lúc nào trong cảnh" value={s.at} min={0} max={Math.max(0.5, scene?.duration_sec || 6)} step={0.1} show={(n) => `giây ${n.toFixed(1).replace(".", ",")}`} onSet={(at) => patch({ at })} />
        <Slide name="Phóng to" value={s.size} min={1} max={3} step={0.05} show={percent} onSet={(size) => patch({ size })} />
        <Note>Kéo hình trên ảnh lớn để dời khung.</Note>
      </section>
    );
  };

  /** Người và món đồ trong ảnh, để bấm khi khó bấm trúng trên hình */
  const members = !isScene && (
    <section className="flex flex-col gap-3">
      <Heading>Người và món đồ</Heading>
      <div className="flex flex-wrap gap-2">
        {spec.figures.map((f, i) => <button key={i} type="button" aria-pressed={selected === i} className={`${button} ${selected === i ? "border-pick!" : ""}`} onClick={() => onSelect(selected === i ? null : i)}>{nameOf(f)}</button>)}
        {spec.object && <button type="button" aria-pressed={selected === "object"} className={`${button} ${selected === "object" ? "border-pick!" : ""}`} onClick={() => onSelect(selected === "object" ? null : "object")}>{THINGS.find(([id]) => id === spec.object!.id)?.[1] ?? spec.object.id}</button>}
      </div>
      {typeof selected === "number" && spec.figures[selected] && <React.Fragment key={selected}>{person(spec.figures[selected], selected)}</React.Fragment>}
      {selected === "object" && spec.object && thing(spec.object)}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {spec.figures.length < 3 && source.cast.length > 0 && <button type="button" className={`${link} inline-flex items-center gap-1`} onClick={() => { onSelect(spec.figures.length); onChange(addFigure(spec, source), "Đã thêm người vào ảnh bìa"); }}><Plus className="w-3.5 h-3.5" />Thêm người</button>}
        {!spec.object && (
          <AddLook className={`${link} inline-flex items-center gap-1`} label="Thêm món đồ" title="Chọn món đồ" options={THINGS} groupOf={thingGroup} picture={thingPicture}
            onPick={(id) => { onSelect("object"); set({ object: { id: id as StructureId | DetailId, mark: "none", ...arrange(spec.layout, spec.textSide, spec.figures.length).object } }, "Đã thêm món đồ vào ảnh bìa"); }}>
            <Plus className="w-3.5 h-3.5" />Thêm món đồ
          </AddLook>
        )}
      </div>
    </section>
  );

  const words = (
    <section className="flex flex-col gap-3">
      <Heading>Chữ trên ảnh</Heading>
      <Text name="Chữ lớn, nên từ 2 đến 5 tiếng" rows={2} value={spec.text} onSet={(text) => set({ text })} />
      <Text name="Chữ được tô màu, chép lại từ ô trên" value={spec.highlight} onSet={(highlight) => set({ highlight })} />
      <Swatches label="Màu của chữ đó" value={spec.textColor} colors={TEXT_SWATCHES} onPick={(textColor) => set({ textColor })} />
      <Segments label="Chữ nằm ở" value={spec.textSide} options={names<ThumbTextSide>(TEXT_SIDES)} onPick={(textSide) => onChange(rearrange(spec, { textSide }), "Đã đổi chỗ của chữ")} />
      <Fold name="Kiểu chữ, nhãn nhỏ">
        <Segments label="Kiểu chữ" value={spec.font} options={names<ThumbFontId>(FONTS)} onPick={(font) => set({ font })} />
        <Text name="Nhãn nhỏ, ví dụ: Tập 1. Để trống thì không có" value={spec.badge} onSet={(badge) => set({ badge })} />
      </Fold>
    </section>
  );
  const whole = (
    <section className="flex flex-col gap-3">
      <Heading>Bố cục và nền</Heading>
      <Pick name="Bố cục" value={spec.layout} options={names<ThumbLayoutId>(LAYOUTS)} onPick={(v) => { onSelect(null); onChange(switchLayout(spec, v as ThumbLayoutId, source), "Đã đổi bố cục ảnh bìa"); }} />
      <Swatches label="Màu nền" value={spec.backdrop} colors={BACK_SWATCHES} onPick={(backdrop) => set({ backdrop })} />
      {!isScene && <Pick name="Nơi chốn phía sau" value={spec.place} options={VALID_PLACES.map((id): Choice => [id, PLACES[id].name])} onPick={(v) => set({ place: v as PlaceId })} />}
    </section>
  );
  const first = typeof selected === "number" || selected === "object";
  return <>{first && members}{isScene && spec.scene && shot(spec.scene)}{words}{!first && members}{whole}</>;
};
