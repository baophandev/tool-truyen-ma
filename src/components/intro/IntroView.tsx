import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clapperboard, ClipboardPaste, Copy, Download, FileUp, Plus, Trash2 } from "lucide-react";
import type { DirectorSceneScript, FilmGenreId, NamedCharacterPreset } from "../../engine/types";
import { downloadFile, recordScenesToVideo } from "../../engine/exportUtils";
import { fileNameOf } from "../../engine/filmStorage";
import { introPrompt } from "../../engine/intro/prompt";
import { addShot, makeIntro, readIntros, type IntroSource } from "../../engine/intro/read";
import { introSegment } from "../../engine/intro/render";
import { introSeconds, LONG_INTRO, MAX_SHOTS, markUsed, usedIntro, type IntroSpec } from "../../engine/intro/spec";
import { castOf } from "../../engine/thumbnail/spec";
import { detectFilmGenre, GENRE_PACKS } from "../../engine/youtubePackaging";
import { CopyButton } from "../CopyButton";
import { CoverStage, movePart, type Part } from "../cover/CoverStage";
import { button, Heading, input, link, Note, Notice, Pick, primary, sidebar } from "../studio/ui";
import { IntroInspector } from "./IntroInspector";
import { IntroSmall, IntroStage } from "./IntroStage";

interface Props {
  filmName: string;
  script: string;
  /** Rỗng khi phim chưa nạp cảnh nào */
  scenes: DirectorSceneScript[];
  characters: NamedCharacterPreset[];
  intros: IntroSpec[];
  onChange: (change: (prev: IntroSpec[]) => IntroSpec[], label: string) => void;
  onLoadFilm: () => void;
}

/** Intro của phim: nạp JSON của Gemini, xem thử, chỉnh, rồi chọn một cái ghép vào đầu phim */
export const IntroView: React.FC<Props> = ({ filmName, script, scenes, characters, intros, onChange, onLoadFilm }) => {
  const [genreChoice, setGenre] = useState<FilmGenreId | null>(null);
  const genre = genreChoice ?? detectFilmGenre(scenes);
  const cast = useMemo(() => castOf(scenes, characters), [scenes, characters]);
  const film = useMemo(() => ({ cast, scenes }), [cast, scenes]);
  const source: IntroSource = { cast, scenes, genre, filmName };

  const [openId, setOpenId] = useState("");
  const [picked, setPicked] = useState(0);
  const [part, setPart] = useState<Part | null>(null);
  const [arranging, setArranging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const [news, setNews] = useState<{ count: number; warnings: string[]; cut: boolean } | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const file = useRef<HTMLInputElement | null>(null);

  const spec = intros.find((t) => t.id === openId) ?? usedIntro(intros) ?? intros[0];
  const selected = spec ? Math.min(picked, spec.shots.length - 1) : 0;
  const shot = spec?.shots[selected];
  useEffect(() => { setPart(null); setArranging(false); }, [spec?.id, shot?.id]);
  useEffect(() => setPicked(0), [spec?.id]);
  const prompt = useMemo(() => introPrompt({ name: filmName, genre, scenes, script, cast }), [filmName, genre, scenes, script, cast]);

  const change = (next: IntroSpec, label: string) => onChange((all) => all.map((t) => (t.id === next.id ? next : t)), label);
  const add = (fresh: IntroSpec[], label: string) => {
    // Phim chưa có intro nào được chọn thì dùng luôn cái đầu
    onChange((all) => (usedIntro(all) ? [...all, ...fresh] : markUsed([...all, ...fresh], fresh[0].id)), label);
    setOpenId(fresh[0].id);
    setAdding(false);
  };
  const read = (text: string) => {
    setNews(null);
    try {
      const reply = readIntros(text, source);
      add(reply.intros, `Đã nạp ${reply.intros.length} intro`);
      setNews({ count: reply.intros.length, warnings: reply.warnings, cut: reply.cut });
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
  const remove = () => {
    const at = intros.indexOf(spec);
    setOpenId((intros[at + 1] ?? intros[at - 1])?.id ?? "");
    onChange((all) => all.filter((t) => t.id !== spec.id), "Đã xoá intro");
  };
  const duplicate = () => {
    const copy = { ...spec, id: `${spec.id}-${Date.now().toString(36)}`, used: false };
    onChange((all) => all.flatMap((t) => (t.id === spec.id ? [t, copy] : [t])), "Đã nhân bản intro");
    setOpenId(copy.id);
  };
  const append = (raw: Record<string, unknown>) => {
    setPicked(spec.shots.length - 1);
    change(addShot(spec, raw, source), "Đã thêm hình vào intro");
  };
  const download = async () => {
    setError("");
    setSaving(0);
    const { segment, close } = introSegment(spec, film);
    try {
      const { blob, extension, silentReason } = await recordScenesToVideo(() => null, [segment], (pct) => setSaving(pct));
      downloadFile(blob, `${fileNameOf(filmName)} - intro.${extension}`, blob.type);
      if (silentReason) setError(`Intro vừa tải về không có tiếng. ${silentReason}`);
    } catch (err) {
      setError(`Chưa lưu được intro: ${err instanceof Error ? err.message : err}`);
    } finally {
      close();
      setSaving(null);
    }
  };

  if (!scenes.length) {
    return (
      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-6">
        <div className="w-full max-w-2xl mx-auto"><Notice tone="warn">Phim này chưa có cảnh nào. Intro lấy khoảnh khắc từ các cảnh, nên <button type="button" className={link} onClick={onLoadFilm}>nạp phim trước</button>.</Notice></div>
      </main>
    );
  }
  if (adding || !spec) {
    return (
      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-6">
        <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
          <section className="flex flex-col gap-2.5">
            <Heading>1. Chép lời nhắc, dán vào Gemini Pro</Heading>
            <Note>Lời nhắc đã có sẵn nhân vật, lời kể và những giây có chuyện xảy ra trong phim này. Gemini trả về ba ý tưởng intro.</Note>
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
            <textarea aria-label="JSON intro" placeholder="Dán JSON intro vào đây, hoặc bấm Chọn file" rows={8} value={json} onChange={(e) => { setJson(e.target.value); setError(""); }} className={`${input} font-mono text-xs resize-y`} />
            {error && <Notice tone="danger">{error}</Notice>}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={primary} disabled={!json.trim()} onClick={() => read(json)}><Clapperboard className="w-4 h-4" />Tạo intro</button>
              {spec && <button type="button" className={button} onClick={() => { setAdding(false); setError(""); }}>Quay lại các intro đã có</button>}
            </div>
          </section>
          <section className="flex flex-col gap-2.5 border-t border-line pt-4">
            <Heading>Hoặc tự làm, không cần Gemini</Heading>
            <Note>Công cụ lấy sẵn ba khoảnh khắc và tên phim, bạn sửa chữ và chọn lại cảnh.</Note>
            <button type="button" className={`${button} self-start`} onClick={() => { setNews(null); add([makeIntro(source)], "Đã thêm intro"); }}>Dựng sẵn một intro</button>
          </section>
        </div>
      </main>
    );
  }

  const art = shot && (shot.kind === "art" || shot.kind === "title") ? shot : undefined;
  const total = introSeconds(spec);
  return (
    <div className="flex-1 min-h-0 grid grid-cols-[212px_minmax(0,1fr)_360px]">
      <nav aria-label="Các intro" className="min-h-0 overflow-y-auto p-3 border-r border-line bg-panel flex flex-col gap-3">
        <button type="button" className={button} onClick={() => { setAdding(true); setNews(null); }}><Plus className="w-4 h-4" />Thêm intro</button>
        {intros.map((t, i) => (
          <button key={t.id} type="button" aria-current={t === spec ? "true" : undefined} aria-label={`Intro ${i + 1}${t.used ? ", đang dùng cho phim" : ""}`} onClick={() => { setOpenId(t.id); setError(""); }}
            className={`flex flex-col gap-1.5 p-1.5 rounded-lg border-2 text-left focus-visible:outline-2 focus-visible:outline-white ${t === spec ? "border-pick bg-raised" : "border-transparent hover:bg-raised"}`}>
            <span className="block w-full aspect-video rounded-md overflow-hidden bg-well"><IntroSmall spec={t} film={film} label={`Intro ${i + 1}`} /></span>
            <span className="text-[13px] leading-snug text-ink line-clamp-3">{t.idea || `Intro ${i + 1}`}</span>
            <span className="text-xs text-ink3">{introSeconds(t).toFixed(1).replace(".", ",")} giây{t.used && <b className="text-good font-semibold">, đang dùng</b>}</span>
          </button>
        ))}
      </nav>

      <main className="min-h-0 overflow-y-auto p-4 flex flex-col gap-4">
        {news && (
          <Notice tone={news.warnings.length || news.cut ? "warn" : "good"}>
            Đã tạo {news.count} intro.{news.cut && " Câu trả lời của Gemini bị ngắt giữa chừng nên intro cuối bị bỏ."}
            {news.warnings.length > 0 && <ul className="my-1 pl-4 list-disc">{news.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            {" "}<button type="button" className={link} onClick={() => setNews(null)}>Đã hiểu</button>
          </Notice>
        )}
        <div className="w-full max-w-[calc((100vh-22rem)*16/9)] min-w-80 mx-auto flex flex-col gap-2.5">
          {arranging && art
            ? <>
                <CoverStage key={art.id} spec={art.art} film={film} selected={part} onSelect={setPart} onMove={(p, dx, dy) => change({ ...spec, shots: spec.shots.map((s) => (s === art ? { ...art, art: movePart(art.art, p, dx, dy) } : s)) }, "Đã dời chỗ trên hình intro")} />
                <button type="button" className={`${primary} self-start`} onClick={() => setArranging(false)}><Check className="w-4 h-4" />Xong, quay lại xem thử</button>
              </>
            : <IntroStage key={spec.id} spec={spec} film={film} selected={selected} onSelect={setPicked} />}
          {!arranging && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {spec.shots.length < MAX_SHOTS && <>
                <button type="button" className={`${link} inline-flex items-center gap-1`} onClick={() => append({ type: "scene", scene_id: scenes[0].scene_id })}><Plus className="w-3.5 h-3.5" />Thêm hình lấy từ phim</button>
                <button type="button" className={`${link} inline-flex items-center gap-1`} onClick={() => append({ type: "art", layout: "hero" })}><Plus className="w-3.5 h-3.5" />Thêm hình dựng riêng</button>
                <button type="button" className={`${link} inline-flex items-center gap-1`} onClick={() => append({ type: "text", text: GENRE_PACKS[genre].thumbnail })}><Plus className="w-3.5 h-3.5" />Thêm hình chỉ có chữ</button>
              </>}
              {art && (art.art.figures.length > 0 || art.art.object) && <button type="button" className={link} onClick={() => setArranging(true)}>Kéo người và món đồ trên hình</button>}
            </div>
          )}
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
        {total > LONG_INTRO && <Notice tone="warn">Intro dài {total.toFixed(1).replace(".", ",")} giây. Nên dưới {LONG_INTRO} giây, dài hơn người xem dễ bỏ đi.</Notice>}
        <div className="flex flex-wrap items-center gap-2">
          {spec.used
            ? <button type="button" className={button} onClick={() => onChange((all) => markUsed(all, null), "Đã bỏ intro khỏi phim")}><Check className="w-4 h-4 text-good" />Đang dùng cho phim. Bấm để bỏ</button>
            : <button type="button" className={button} onClick={() => onChange((all) => markUsed(all, spec.id), "Đã chọn intro cho phim")}><Clapperboard className="w-4 h-4" />Dùng intro này cho phim</button>}
          <button type="button" className={button} disabled={saving !== null} onClick={() => void download()}><Download className="w-4 h-4" />{saving === null ? "Tải riêng intro" : `Đang lưu ${saving}%`}</button>
          <button type="button" className={button} onClick={duplicate}><Copy className="w-4 h-4" />Nhân bản</button>
          <button type="button" className={button} onClick={remove}><Trash2 className="w-4 h-4" />Xoá</button>
        </div>
        <Note>{spec.used ? "Lúc bấm Xuất phim, intro này tự đứng trước cảnh 1. Giọng đọc và phụ đề tự lùi theo." : "Intro này chưa được ghép vào phim."}{spec.idea && ` Ý của intro: ${spec.idea}`}</Note>
      </main>

      <aside className={sidebar} aria-label="Chỉnh intro">
        <IntroInspector key={spec.id} spec={spec} source={source} selected={selected} part={part} onPart={setPart} onSelect={setPicked} onChange={change} />
      </aside>
    </div>
  );
};
