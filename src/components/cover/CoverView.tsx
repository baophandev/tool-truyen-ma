import React, { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, Copy, Download, FileUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import type { DirectorSceneScript, FilmGenreId, NamedCharacterPreset } from "../../engine/types";
import { downloadFile } from "../../engine/exportUtils";
import { fileNameOf } from "../../engine/filmStorage";
import { thumbnailFile } from "../../engine/thumbnail/paint";
import { thumbnailPrompt } from "../../engine/thumbnail/prompt";
import { readThumbnail, readThumbnails, type ThumbSource } from "../../engine/thumbnail/read";
import { castOf, type ThumbnailSpec } from "../../engine/thumbnail/spec";
import { detectFilmGenre, GENRE_PACKS } from "../../engine/youtubePackaging";
import { CopyButton } from "../CopyButton";
import { button, Heading, input, link, Note, Notice, Pick, primary, sidebar, Text } from "../studio/ui";
import { CoverInspector } from "./CoverInspector";
import { CoverSmall, CoverStage, movePart, type Part } from "./CoverStage";
import { paint } from "./usePainted";

interface Props {
  filmName: string;
  script: string;
  /** Rỗng khi phim chưa nạp cảnh nào */
  scenes: DirectorSceneScript[];
  characters: NamedCharacterPreset[];
  currentSceneIndex: number;
  thumbnails: ThumbnailSpec[];
  onChange: (change: (prev: ThumbnailSpec[]) => ThumbnailSpec[], label: string) => void;
  onLoadFilm: () => void;
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
/** YouTube cắt tiêu đề dài hơn mức này */
const TITLE_MAX = 100;

/** Ảnh bìa của phim: nạp JSON của Gemini, chọn ảnh ưng nhất, chỉnh rồi tải về */
export const CoverView: React.FC<Props> = ({ filmName, script, scenes, characters, currentSceneIndex, thumbnails, onChange, onLoadFilm }) => {
  const [genreChoice, setGenre] = useState<FilmGenreId | null>(null);
  const genre = genreChoice ?? detectFilmGenre(scenes);
  const cast = useMemo(() => castOf(scenes, characters), [scenes, characters]);
  const film = useMemo(() => ({ cast, scenes }), [cast, scenes]);
  const source: ThumbSource = { cast, scenes, genre };

  const [openId, setOpenId] = useState("");
  const [part, setPart] = useState<Part | null>(null);
  const [adding, setAdding] = useState(false);
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const [news, setNews] = useState<{ count: number; warnings: string[]; cut: boolean } | null>(null);
  const [saving, setSaving] = useState("");
  const file = useRef<HTMLInputElement | null>(null);

  const spec = thumbnails.find((t) => t.id === openId) ?? thumbnails[0];
  const loading = adding || !spec;
  useEffect(() => setPart(null), [spec?.id]);
  const seconds = scenes.reduce((sum, s) => sum + (s.duration_sec || 6), 0);
  const prompt = useMemo(() => thumbnailPrompt({ name: filmName, genre, scenes, script, cast }), [filmName, genre, scenes, script, cast]);

  const change = (next: ThumbnailSpec, label: string) => onChange((all) => all.map((t) => (t.id === next.id ? next : t)), label);
  const add = (fresh: ThumbnailSpec[], label: string) => {
    onChange((all) => [...all, ...fresh], label);
    setOpenId(fresh[0].id);
    setAdding(false);
  };
  const read = (text: string) => {
    setNews(null);
    try {
      const { thumbs, warnings, cut } = readThumbnails(text, source);
      add(thumbs, `Đã nạp ${thumbs.length} ảnh bìa`);
      setNews({ count: thumbs.length, warnings, cut });
      setJson("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setJson(text);
      read(text);
    } catch {
      setError("Trình duyệt chưa cho phép dán bằng nút này. Hãy bấm vào ô rồi nhấn Ctrl+V.");
    }
  };
  const openFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const text = (await Promise.all([...list].map((f) => f.text()))).join("\n```\n");
    setJson(text);
    read(text);
  };
  /** Ảnh dựng sẵn để tự chỉnh, không cần Gemini */
  const make = (raw: Record<string, unknown>) => {
    setNews(null);
    add([readThumbnail({ text: GENRE_PACKS[genre].thumbnail, ...raw }, thumbnails.length, source, () => {})], "Đã thêm ảnh bìa");
  };
  const remove = () => {
    const at = thumbnails.indexOf(spec);
    setOpenId((thumbnails[at + 1] ?? thumbnails[at - 1])?.id ?? "");
    onChange((all) => all.filter((t) => t.id !== spec.id), "Đã xoá ảnh bìa");
  };
  const duplicate = () => {
    const copy = { ...spec, id: `${spec.id}-${Date.now().toString(36)}` };
    onChange((all) => all.flatMap((t) => (t.id === spec.id ? [t, copy] : [t])), "Đã nhân bản ảnh bìa");
    setOpenId(copy.id);
  };
  const download = async (list: ThumbnailSpec[]) => {
    setError("");
    try {
      for (const t of list) {
        const n = thumbnails.indexOf(t) + 1;
        setSaving(`Đang lưu ảnh ${n}`);
        const image = await paint(t, film);
        downloadFile(await thumbnailFile(image!.canvas), `${fileNameOf(filmName)} - ảnh bìa ${n}.jpg`, "image/jpeg");
      }
    } catch (err) {
      setError(`Chưa lưu được ảnh: ${err instanceof Error ? err.message : err}`);
    } finally {
      setSaving("");
    }
  };

  const steps = (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
      {!cast.length && !scenes.length && <Notice tone="warn">Phim này chưa có nhân vật và cảnh nào nên ảnh bìa chưa biết vẽ ai. <button type="button" className={link} onClick={onLoadFilm}>Nạp phim trước</button></Notice>}
      <section className="flex flex-col gap-2.5">
        <Heading>1. Chép lời nhắc, dán vào Gemini Pro</Heading>
        <Note>Lời nhắc đã có sẵn nhân vật và lời kể của phim này. Gemini trả về bốn ý tưởng ảnh bìa.</Note>
        <div className="flex flex-wrap items-end gap-3">
          <CopyButton text={prompt} label="Chép lời nhắc" primary />
          <div className="w-52"><Pick name="Thể loại phim" value={genre} options={Object.entries(GENRE_PACKS).map(([id, pack]) => [id, pack.label] as const)} onPick={(v) => setGenre(v as FilmGenreId)} /></div>
        </div>
      </section>
      <section className="flex flex-col gap-2.5">
        <Heading>2. Dán câu trả lời của Gemini vào đây</Heading>
        <div className="flex flex-wrap gap-2">
          <input ref={file} type="file" accept=".json,.txt,.md,application/json,text/plain" multiple className="hidden" onChange={(e) => { void openFiles(e.target.files); e.target.value = ""; }} />
          <button type="button" className={button} onClick={() => file.current?.click()}><FileUp className="w-4 h-4" />Chọn file</button>
          <button type="button" className={button} onClick={() => void paste()}><ClipboardPaste className="w-4 h-4" />Dán</button>
        </div>
        <textarea aria-label="JSON ảnh bìa" placeholder="Dán JSON ảnh bìa vào đây, hoặc bấm Chọn file" rows={8} value={json} onChange={(e) => { setJson(e.target.value); setError(""); }} className={`${input} font-mono text-xs resize-y`} />
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={primary} disabled={!json.trim()} onClick={() => read(json)}><ImagePlus className="w-4 h-4" />Tạo ảnh bìa</button>
          {spec && <button type="button" className={button} onClick={() => { setAdding(false); setError(""); }}>Quay lại các ảnh đã có</button>}
        </div>
      </section>
      {(cast.length > 0 || scenes.length > 0) && (
        <section className="flex flex-col gap-2.5 border-t border-line pt-4">
          <Heading>Hoặc tự làm, không cần Gemini</Heading>
          <div className="flex flex-wrap gap-2">
            {cast.length > 0 && <button type="button" className={button} onClick={() => make({ layout: "hero" })}>Nhân vật chính thật to</button>}
            {scenes.length > 0 && <button type="button" className={button} onClick={() => make({ layout: "scene", scene_id: scenes[currentSceneIndex]?.scene_id, text_side: "bottom" })}>Lấy hình từ cảnh {currentSceneIndex + 1}</button>}
          </div>
        </section>
      )}
    </div>
  );
  if (loading) return <main className="flex-1 min-h-0 overflow-y-auto px-4 py-6">{steps}</main>;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[212px_minmax(0,1fr)_360px]">
      <nav aria-label="Các ảnh bìa" className="min-h-0 overflow-y-auto p-3 border-r border-line bg-panel flex flex-col gap-3">
        <button type="button" className={button} onClick={() => { setAdding(true); setNews(null); }}><Plus className="w-4 h-4" />Thêm ảnh bìa</button>
        <Note>Cỡ này gần giống lúc hiện trên điện thoại. Chữ phải đọc được ngay.</Note>
        {thumbnails.map((t, i) => (
          <button key={t.id} type="button" aria-current={t === spec ? "true" : undefined} aria-label={`Ảnh bìa ${i + 1}`} onClick={() => { setOpenId(t.id); setError(""); }}
            className={`flex flex-col gap-1.5 p-1.5 rounded-lg border-2 text-left focus-visible:outline-2 focus-visible:outline-white ${t === spec ? "border-pick bg-raised" : "border-transparent hover:bg-raised"}`}>
            <span className="relative block w-full aspect-video rounded-md overflow-hidden bg-well">
              <CoverSmall spec={t} film={film} label={`Ảnh bìa ${i + 1}`} />
              {seconds > 0 && <span className="absolute right-1 bottom-1 px-1 rounded bg-black/80 text-white text-[11px] leading-4 font-medium">{clock(seconds)}</span>}
            </span>
            <span className="text-[13px] leading-snug text-ink line-clamp-2">{t.title || `Ảnh ${i + 1}`}</span>
          </button>
        ))}
      </nav>

      <main className="min-h-0 overflow-y-auto p-4 flex flex-col gap-4">
        {news && (
          <Notice tone={news.warnings.length || news.cut ? "warn" : "good"}>
            Đã tạo {news.count} ảnh bìa.{news.cut && " Câu trả lời của Gemini bị ngắt giữa chừng nên ảnh cuối bị bỏ."}
            {news.warnings.length > 0 && <ul className="my-1 pl-4 list-disc">{news.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            {" "}<button type="button" className={link} onClick={() => setNews(null)}>Đã hiểu</button>
          </Notice>
        )}
        {/* Ảnh không cao hơn màn hình, để nút tải luôn ở trong tầm mắt */}
        <div className="w-full max-w-[calc((100vh-19rem)*16/9)] min-w-80 mx-auto">
          <CoverStage key={spec.id} spec={spec} film={film} selected={part} onSelect={setPart} onMove={(p, dx, dy) => change(movePart(spec, p, dx, dy), "Đã dời chỗ trên ảnh bìa")} />
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={primary} disabled={Boolean(saving)} onClick={() => void download([spec])}><Download className="w-4 h-4" />{saving || "Tải ảnh này"}</button>
          {thumbnails.length > 1 && <button type="button" className={button} disabled={Boolean(saving)} onClick={() => void download(thumbnails)}><Download className="w-4 h-4" />Tải cả {thumbnails.length} ảnh</button>}
          <button type="button" className={button} onClick={duplicate}><Copy className="w-4 h-4" />Nhân bản</button>
          <button type="button" className={button} onClick={remove}><Trash2 className="w-4 h-4" />Xoá</button>
        </div>
        <section className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0"><Text name={`Tiêu đề YouTube đi cùng ảnh này (${spec.title.length}/${TITLE_MAX} chữ cái)`} value={spec.title} onSet={(title) => change({ ...spec, title }, "Đã sửa tiêu đề")} /></div>
            <CopyButton text={spec.title} label="Chép" />
          </div>
          {spec.title.length > TITLE_MAX && <Notice tone="warn">YouTube chỉ nhận tiêu đề tối đa {TITLE_MAX} chữ cái.</Notice>}
          {spec.idea && <Note>Ý của ảnh: {spec.idea}</Note>}
        </section>
      </main>

      <aside className={sidebar} aria-label="Chỉnh ảnh bìa">
        <CoverInspector key={spec.id} spec={spec} source={source} selected={part} onSelect={setPart} onChange={change} />
      </aside>
    </div>
  );
};
