import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Copy, Trash2 } from "lucide-react";
import type { MusicId } from "../../engine/types";
import { sideOf, type IntroSource } from "../../engine/intro/read";
import { CUTS, KINDS, MAX_SHOTS, MOVES, MUSICS, readingSeconds, SHOT_MAX, SHOT_MIN, SOUNDS, TEXT_AT, type IntroCut, type IntroMove, type IntroShot, type IntroSound, type IntroSpec, type IntroTextAt, type SceneShot } from "../../engine/intro/spec";
import { FONTS, rearrange, type ThumbBackdropId, type ThumbFontId } from "../../engine/thumbnail/spec";
import { CoverInspector } from "../cover/CoverInspector";
import type { Part } from "../cover/CoverStage";
import { BackSwatches, TextSwatches } from "../cover/Swatches";
import { Look } from "../studio/Look";
import { ScenePicture } from "../studio/pictures";
import { button, Fold, Heading, Note, percent, Pick, Segments, Slide, Text, type Choice } from "../studio/ui";

interface Props {
  spec: IntroSpec;
  source: IntroSource;
  selected: number;
  part: Part | null;
  onPart: (part: Part | null) => void;
  onSelect: (index: number) => void;
  onChange: (next: IntroSpec, label: string) => void;
}
const list = <T extends string>(all: Record<T, string>): Choice[] => Object.entries<string>(all);
const seconds = (n: number) => `${n.toFixed(1).replace(".", ",")} giây`;

/** Cột phải: hình đang chọn ở trên, phần chung của cả intro ở dưới */
export const IntroInspector: React.FC<Props> = ({ spec, source, selected, part, onPart, onSelect, onChange }) => {
  const [tab, setTab] = useState<"shot" | "all">("shot");
  const shot = spec.shots[selected];
  const setShot = (next: IntroShot, label = `Đã sửa hình ${selected + 1} của intro`) => onChange({ ...spec, shots: spec.shots.map((s, i) => (i === selected ? next : s)) }, label);
  const patch = (p: Partial<Pick<IntroShot, "text" | "highlight" | "move" | "cut" | "sound" | "seconds">>) => setShot({ ...shot, ...p } as IntroShot);
  const isTitle = shot.kind === "title";

  const swap = (by: -1 | 1) => {
    const shots = [...spec.shots];
    [shots[selected], shots[selected + by]] = [shots[selected + by], shots[selected]];
    onChange({ ...spec, shots }, "Đã đổi thứ tự hình trong intro");
    onSelect(selected + by);
  };
  const setTextAt = (textAt: IntroTextAt) => {
    // Người luôn đứng phía đối diện với chữ
    if (shot.kind === "art" || shot.kind === "title") setShot({ ...shot, textAt, art: rearrange(shot.art, { textSide: sideOf(textAt) }) });
    else setShot({ ...shot, textAt });
  };

  const moment = (s: SceneShot) => {
    const scene = source.scenes.find((c) => c.scene_id === s.scene.id);
    const length = scene?.duration_sec || 6;
    const set = (p: Partial<SceneShot["scene"]>) => setShot({ ...s, scene: { ...s.scene, ...p } });
    return (
      <>
        <Look name="Cảnh" title="Chọn cảnh" shape="wide" bare value={s.scene.id} options={source.scenes.map((c, i): Choice => [c.scene_id, `${i + 1}. ${c.title || c.scene_id}`])}
          picture={(id) => { const c = source.scenes.find((x) => x.scene_id === id); return c && <ScenePicture scene={c} />; }}
          onPick={(id) => { const next = source.scenes.find((c) => c.scene_id === id)?.duration_sec || 6; set({ id, at: Math.max(0, Math.min(next * 0.4, next - s.seconds)) }); }} />
        <Slide name="Bắt đầu từ" value={s.scene.at} min={0} max={Math.max(0.1, length - s.seconds)} step={0.1} show={(n) => `giây ${n.toFixed(1).replace(".", ",")}`} onSet={(at) => set({ at })} />
        <Slide name="Phóng to" value={s.scene.size} min={1} max={3} step={0.05} show={percent} onSet={(size) => set({ size })} />
        {s.scene.size > 1.12 && (
          <div className="grid grid-cols-2 gap-3">
            <Slide name="Nhìn sang ngang" value={s.scene.x} min={0} max={100} step={1} show={(n) => `${n}%`} onSet={(x) => set({ x })} />
            <Slide name="Nhìn lên xuống" value={s.scene.y} min={0} max={100} step={1} show={(n) => `${n}%`} onSet={(y) => set({ y })} />
          </div>
        )}
      </>
    );
  };

  const one = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Heading>{isTitle ? "Tên phim" : `Hình ${selected + 1}: ${KINDS[shot.kind].toLowerCase()}`}</Heading>
        {!isTitle && (
          <span className="flex gap-1">
            <button type="button" className={button} disabled={selected === 0} onClick={() => swap(-1)} title="Cho lên trước" aria-label="Cho lên trước"><ArrowLeft className="w-4 h-4" /></button>
            <button type="button" className={button} disabled={selected >= spec.shots.length - 2} onClick={() => swap(1)} title="Cho ra sau" aria-label="Cho ra sau"><ArrowRight className="w-4 h-4" /></button>
            <button type="button" className={button} disabled={spec.shots.length >= MAX_SHOTS} title="Nhân bản hình này" aria-label="Nhân bản hình này"
              onClick={() => { onChange({ ...spec, shots: spec.shots.flatMap((s, i) => (i === selected ? [s, { ...s, id: `${s.id}-${Date.now().toString(36)}` }] : [s])) }, "Đã nhân bản hình trong intro"); onSelect(selected + 1); }}><Copy className="w-4 h-4" /></button>
            <button type="button" className={button} title="Bỏ hình này" aria-label="Bỏ hình này"
              onClick={() => { onSelect(Math.max(0, selected - 1)); onChange({ ...spec, shots: spec.shots.filter((_, i) => i !== selected) }, "Đã bỏ một hình khỏi intro"); }}><Trash2 className="w-4 h-4" /></button>
          </span>
        )}
      </div>
      {shot.kind === "scene" && moment(shot)}
      <Text name={isTitle ? "Tên phim" : "Chữ, nên từ 2 đến 6 tiếng. Để trống thì không có"} rows={2} value={shot.text} onSet={(text) => patch({ text })} />
      <Text name="Chữ được tô màu, chép lại từ ô trên" value={shot.highlight} onSet={(highlight) => patch({ highlight })} />
      {shot.kind === "title" && <Text name="Câu nhỏ bên dưới. Để trống thì không có" value={shot.tagline} onSet={(tagline) => setShot({ ...shot, tagline })} />}
      <Segments label="Chữ nằm ở" value={shot.textAt} options={Object.entries(TEXT_AT) as [IntroTextAt, string][]} onPick={setTextAt} />
      <Slide name="Dài" value={shot.seconds} min={SHOT_MIN} max={SHOT_MAX} step={0.1} show={seconds} onSet={(s) => patch({ seconds: s })} />
      {shot.seconds < readingSeconds(shot.text) - 0.15 && <Note>Hơi ngắn so với số chữ, nên từ {seconds(readingSeconds(shot.text))}.</Note>}
      <div className="grid grid-cols-2 gap-2">
        <Pick name="Máy quay" value={shot.move} options={list(MOVES)} onPick={(v) => patch({ move: v as IntroMove })} />
        <Pick name="Cách vào hình" value={shot.cut} options={list(CUTS)} onPick={(v) => patch({ cut: v as IntroCut })} />
      </div>
      <Pick name="Tiếng động" value={shot.sound} options={list(SOUNDS)} onPick={(v) => patch({ sound: v as IntroSound })} />
      {(shot.kind === "art" || shot.kind === "title") && (
        <section className="flex flex-col gap-3.5 border-t border-line pt-3.5">
          <CoverInspector key={shot.id} pictureOnly spec={shot.art} source={source} selected={part} onSelect={onPart} onChange={(art, label) => setShot({ ...shot, art }, label.replace("ảnh bìa", "hình intro"))} />
        </section>
      )}
    </>
  );

  const whole = (
    <>
      <BackSwatches label="Màu chủ đạo" value={spec.backdrop} onPick={(backdrop: ThumbBackdropId) => onChange({
        ...spec, backdrop,
        // Hình nào đang theo màu chung thì đổi theo, hình có màu riêng thì giữ
        shots: spec.shots.map((s) => ((s.kind === "art" || s.kind === "title") && s.art.backdrop === spec.backdrop ? { ...s, art: { ...s.art, backdrop } } : s)),
      }, "Đã đổi màu intro")} />
      <TextSwatches label="Màu của chữ được nhấn" value={spec.textColor} onPick={(textColor) => onChange({ ...spec, textColor }, "Đã đổi màu chữ intro")} />
      <Segments label="Kiểu chữ" value={spec.font} options={(Object.keys(FONTS) as ThumbFontId[]).map((id) => [id, FONTS[id].name] as const)} onPick={(font) => onChange({ ...spec, font }, "Đã đổi kiểu chữ intro")} />
      <Note>Kiểu chữ quyết định cả cách chữ hiện ra và tiếng động lúc hiện tên phim.</Note>
      <Pick name="Nhạc" value={spec.music} options={list(MUSICS)} onPick={(v) => onChange({ ...spec, music: v as MusicId }, "Đã đổi nhạc intro")} />
      {spec.music !== "none" && <Slide name="Nhạc to nhỏ" value={spec.musicVolume} min={0} max={1} step={0.05} show={percent} onSet={(musicVolume) => onChange({ ...spec, musicVolume }, "Đã chỉnh nhạc intro")} />}
      <Fold name="Mẹo để nhạc liền mạch"><Note>Chọn cùng bản nhạc với cảnh 1 thì nhạc chạy liền từ intro sang phim, không bị ngắt.</Note></Fold>
    </>
  );
  return (
    <>
      <Segments label="Chỉnh phần nào" value={tab} options={[["shot", isTitle ? "Tên phim" : `Hình ${selected + 1}`], ["all", "Cả intro"]]} onPick={setTab} />
      {tab === "shot" ? one : whole}
    </>
  );
};
