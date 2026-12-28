import { useCallback, useEffect, useRef, useState } from "react";
import type { DirectorSceneScript, NamedCharacterPreset, NamedEnvironmentPreset } from "../engine/types";
import { loadStoredNamedEnvironments, resetStoredNamedEnvironments, setProjectNamedEnvironments } from "../engine/environmentPresets";
import { loadStoredNamedCharacters, resetStoredNamedCharacters, setProjectNamedCharacters } from "../engine/characterPresets";
import { clearAllVoices, describeVoices, getCachedVoiceEntry, markAllAudioUnsaved, markAudioSaved, rememberVoices, rescaleSceneToVoiceDuration, restoreVoices, unsavedAudio } from "../engine/ttsService";
import { defaultFilmName, deleteMark, FilmStorageError, listFilms, listMarks as fetchMarks, restoreMark as putBackMark, saveMark, loadAudio, loadFilm, loadMedia, newFilmId, purgeFilm, saveAudio, saveFilm, saveMedia, type Film } from "../engine/filmStorage";
import { uniqueIds } from "../engine/filmAssembly";
import { clearFootage, markAllFootageUnsaved, markFootageSaved, restoreFootage, unsavedFootage } from "../engine/footage";
import type { IntroSpec } from "../engine/intro/spec";
import type { ThumbnailSpec } from "../engine/thumbnail/spec";
import { emptyHistory, firstDifference, record, type Step } from "../engine/editHistory";
import type { CastState } from "../engine/castEdit";
import { saveRaccordFilesToDisk } from "../engine/raccordStorage";

const LAST_FILM = "limbo_last_film";

interface Raccord { characters: NamedCharacterPreset[]; environments: NamedEnvironmentPreset[] }
interface FilmState {
  id: string;
  name: string;
  createdAt: string;
  script: string;
  scenes: DirectorSceneScript[];
  /** Đang hiện cảnh mẫu, phim chưa có cảnh nào của mình */
  placeholder: boolean;
  /** Từng cảnh đúng như lúc nạp JSON, theo scene_id */
  originals: Record<string, DirectorSceneScript>;
  raccord: Raccord;
  thumbnails: ThumbnailSpec[];
  intros: IntroSpec[];
}
export interface ChangeOptions {
  /** Việc vừa làm, hiện cạnh nút Hoàn tác */
  label?: string;
  /** Cảnh mới lấy từ JSON: nhớ lại làm bản đầu, và hoàn tác thì trả cả giọng đọc */
  loaded?: boolean;
  /** Việc này đổi cả giọng đọc: hoàn tác thì trả giọng về như trước */
  voices?: boolean;
  /** Giọng đọc vừa đổi, nên các bản cũ không còn khớp giờ: bắt đầu lại lịch sử */
  resetHistory?: boolean;
}
export type SaveState = "loading" | "idle" | "dirty" | "saving" | "error" | "conflict";

const readRaccord = (): Raccord => ({ characters: loadStoredNamedCharacters(), environments: loadStoredNamedEnvironments() });
function writeRaccord({ characters, environments }: Raccord) {
  if (environments.length) setProjectNamedEnvironments(environments); else resetStoredNamedEnvironments();
  if (characters.length) setProjectNamedCharacters(characters); else resetStoredNamedCharacters();
}
/** Nhớ riêng từng tab để tải lại trang vẫn ở đúng phim, và nhớ chung cho lần mở sau */
const rememberFilm = (id: string) => {
  try { sessionStorage.setItem(LAST_FILM, id); localStorage.setItem(LAST_FILM, id); } catch { /* trình duyệt chặn thì lần sau mở phim mới nhất */ }
};
const lastFilm = () => {
  try { return sessionStorage.getItem(LAST_FILM) ?? localStorage.getItem(LAST_FILM); } catch { return null; }
};

const blankFilm = (placeholderScenes: DirectorSceneScript[], raccord: Raccord, name = defaultFilmName()): FilmState => ({
  id: newFilmId(name), name, createdAt: new Date().toISOString(), script: "", scenes: placeholderScenes, placeholder: true, originals: {}, raccord, thumbnails: [], intros: [],
});
const isEmpty = (f: FilmState) => f.placeholder && !f.script.trim() && !f.raccord.characters.length && !f.raccord.environments.length && !f.thumbnails.length && !f.intros.length;

/**
 * Phim đang mở, và việc tự lưu nó xuống ổ đĩa.
 * Mỗi thay đổi được ghi sau khoảng một giây. Đổi phim thì lưu phim cũ xong mới mở phim mới.
 */
export function useFilm(placeholderScenes: DirectorSceneScript[], firstPlaceholder: DirectorSceneScript[]) {
  const [film, setFilm] = useState<FilmState>(() => blankFilm(firstPlaceholder, readRaccord()));
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");

  const latest = useRef(film);
  /** Bản giống hệt trên đĩa. null khi phim chưa từng được lưu */
  const saved = useRef<FilmState | null>(null);
  const rev = useRef(0);
  const conflicted = useRef(false);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const switching = useRef(false);
  const history = useRef(emptyHistory());
  const [lastAction, setLastAction] = useState("");

  /** Đổi phim ngay lập tức trong bộ nhớ, rồi mới báo cho trang vẽ lại, để lưu ngay sau đó luôn thấy bản mới */
  const update = useCallback((change: (f: FilmState) => FilmState) => {
    latest.current = change(latest.current);
    setFilm(latest.current);
  }, []);
  const isDirty = () => latest.current !== saved.current && !(saved.current === null && isEmpty(latest.current));

  const save = useCallback((): Promise<boolean> => {
    const job = chain.current.then(async () => {
      if (!isDirty()) return true;
      if (conflicted.current) return false;
      const snap = latest.current;
      setSaveState("saving");
      try {
        const scenes = snap.placeholder ? [] : snap.scenes;
        const voice = describeVoices(scenes);
        for (const f of unsavedAudio(voice)) {
          await saveAudio(snap.id, f.name, f.blob);
          markAudioSaved(f.name);
        }
        for (const f of unsavedFootage(scenes)) {
          await saveMedia(snap.id, f.name, f.blob);
          markFootageSaved(f.name);
        }
        const data: Film = {
          id: snap.id, name: snap.name, createdAt: snap.createdAt, updatedAt: new Date().toISOString(),
          scenes, originals: snap.originals, ...snap.raccord, thumbnails: snap.thumbnails, intros: snap.intros, script: snap.script, voice,
        };
        rev.current = await saveFilm(data, rev.current);
        saved.current = snap;
        rememberFilm(snap.id);
        setSaveError("");
        setSaveState(isDirty() ? "dirty" : "idle");
        return true;
      } catch (err) {
        conflicted.current = err instanceof FilmStorageError && err.status === 409;
        setSaveError(err instanceof Error ? err.message : String(err));
        setSaveState(conflicted.current ? "conflict" : "error");
        return false;
      }
    });
    chain.current = job;
    return job;
  }, []);

  // Tự lưu. Lưu hỏng thì thử lại đều đặn, vì cửa sổ lệnh có thể vừa bị tắt rồi mở lại
  useEffect(() => {
    if (saveState === "loading" || saveState === "saving" || saveState === "conflict" || !isDirty()) return;
    if (saveState === "idle") setSaveState("dirty");
    const timer = window.setTimeout(() => void save(), saveState === "error" ? 6000 : 900);
    return () => window.clearTimeout(timer);
  }, [film, saveState, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!isDirty() || !saved.current && isEmpty(latest.current)) return;
      void save();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  // Rắc-co được các màn hình khác sửa trong bộ nhớ trình duyệt, chép về phim đang mở
  useEffect(() => {
    const pull = () => {
      if (!switching.current) update((f) => ({ ...f, raccord: readRaccord() }));
    };
    // Tab khác mở phim khác sẽ đè rắc-co chung của trình duyệt, nên quay lại tab này thì đặt lại cho đúng phim
    const restore = () => {
      if (switching.current || JSON.stringify(readRaccord()) === JSON.stringify(latest.current.raccord)) return;
      switching.current = true;
      writeRaccord(latest.current.raccord);
      switching.current = false;
    };
    window.addEventListener("limbo-records-updated", pull);
    window.addEventListener("focus", restore);
    return () => {
      window.removeEventListener("limbo-records-updated", pull);
      window.removeEventListener("focus", restore);
    };
  }, [update]);

  const show = useCallback((next: FilmState, onDisk: boolean, revision: number) => {
    switching.current = true;
    writeRaccord(next.raccord);
    switching.current = false;
    latest.current = next;
    saved.current = onDisk ? next : null;
    rev.current = revision;
    conflicted.current = false;
    history.current = emptyHistory();
    setLastAction("");
    setFilm(next);
    setSaveError("");
    setSaveState("idle");
  }, []);

  /** Lưu phim đang mở trước khi rời nó. Trả về false nếu người dùng chọn ở lại */
  const leave = useCallback(async () => {
    if (await save()) return true;
    return window.confirm(`Phim "${latest.current.name}" chưa lưu được xuống ổ đĩa. Đi tiếp thì mất các thay đổi chưa lưu. Vẫn đi tiếp?`);
  }, [save]);

  const read = useCallback(async (id: string) => {
    const f = await loadFilm(id);
    const lost = await restoreVoices(f.voice, (name) => loadAudio(id, name));
    const lostMedia = await restoreFootage(f.scenes, (name) => loadMedia(id, name));
    const placeholder = f.scenes.length === 0;
    show({
      id: f.id, name: f.name, createdAt: f.createdAt, script: f.script ?? "",
      scenes: placeholder ? placeholderScenes : f.scenes, placeholder,
      // Phim lưu từ trước khi có mục này: bản lúc mở là bản cũ nhất còn giữ được
      originals: f.originals ?? Object.fromEntries(f.scenes.map((s) => [s.scene_id, s])),
      raccord: { characters: f.characters ?? [], environments: f.environments ?? [] },
      thumbnails: f.thumbnails ?? [],
      intros: f.intros ?? [],
    }, true, f.rev);
    rememberFilm(id);
    setNotice([
      ...(lost.length ? [`Không đọc lại được giọng của ${lost.length} cảnh. Hãy tải lại file giọng cho phim này.`] : []),
      ...(lostMedia.length ? [`Không đọc lại được ${lostMedia.length} video, ảnh đã chèn. Hãy mở cảnh đó ở bước Sửa cảnh rồi chọn lại file.`] : []),
    ].join(" "));
    return f;
  }, [placeholderScenes, show]);

  const openFilm = useCallback(async (id: string, force = false): Promise<Film | null> => {
    if (!force && id === latest.current.id && saved.current) return (await save()) ? loadFilm(id) : null;
    if (!force && !(await leave())) return null;
    setSaveState("loading");
    try {
      return await read(id);
    } catch (err) {
      setSaveState("idle");
      window.alert(`Không mở được phim: ${err instanceof Error ? err.message : err}`);
      return null;
    }
  }, [leave, read, save]);

  const listMarks = useCallback(async () => (saved.current ? fetchMarks(latest.current.id) : []), []);
  const mustSave = useCallback(async () => {
    if (!(await save())) throw new Error("Phim chưa lưu được xuống ổ đĩa nên chưa làm được việc này");
  }, [save]);
  /** Giữ lại phim như lúc này để sau còn quay về */
  const addMark = useCallback(async (name: string) => {
    await mustSave();
    await saveMark(latest.current.id, name);
  }, [mustSave]);
  /** Cả phim trở lại như lúc lưu mốc. Bản đang có được giữ thành một mốc khác */
  const restoreMark = useCallback(async (mark: string) => {
    await mustSave();
    const { id } = latest.current;
    setSaveState("loading");
    try {
      await putBackMark(id, mark, rev.current);
      await read(id);
    } catch (err) {
      setSaveState("idle");
      throw err;
    }
  }, [mustSave, read]);
  const removeMark = useCallback((mark: string) => deleteMark(latest.current.id, mark), []);

  const newFilm = useCallback(async (options: { name?: string; keepRaccord?: boolean; keepScript?: boolean; raccord?: Raccord; script?: string } = {}) => {
    if (!(await leave())) return false;
    const old = latest.current;
    clearAllVoices();
    clearFootage();
    show({
      ...blankFilm(placeholderScenes, options.raccord ?? (options.keepRaccord ? old.raccord : { characters: [], environments: [] }), options.name),
      script: options.script ?? (options.keepScript ? old.script : ""),
    }, false, 0);
    setNotice("");
    return true;
  }, [leave, placeholderScenes, show]);

  /**
   * Xoá thật phim đang mở khỏi đĩa rồi mở phim trống. Các phim khác giữ nguyên.
   * Nằm chung hàng với việc lưu, để một lần tự lưu đang chờ không ghi phim trở lại sau khi xoá.
   */
  const eraseFilm = useCallback((): Promise<void> => {
    const job = chain.current.then(async () => {
      try {
        await purgeFilm(latest.current.id);
      } catch (err) {
        // Phim chưa từng được lưu thì trên đĩa không có gì để xoá
        if (!(err instanceof FilmStorageError && err.status === 404 && !saved.current)) throw err;
      }
      clearAllVoices();
      clearFootage();
      show(blankFilm(placeholderScenes, { characters: [], environments: [] }), false, 0);
      setNotice("");
    });
    chain.current = job.catch(() => undefined);
    return job;
  }, [placeholderScenes, show]);

  /** Phim đang mở bị tab khác sửa: giữ bản trong tab này thành một phim riêng */
  const saveAsNew = useCallback(async () => {
    markAllAudioUnsaved();
    markAllFootageUnsaved();
    const name = `${latest.current.name} (bản của tab này)`;
    update((f) => ({ ...f, id: newFilmId(name), name }));
    saved.current = null;
    rev.current = 0;
    conflicted.current = false;
    await save();
  }, [save, update]);

  // Mở lại phim đang làm dở. Chỉ chạy một lần
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const { films } = await listFilms();
        const usable = films.filter((f) => !f.broken);
        const pick = usable.find((f) => f.id === lastFilm()) ?? usable[0];
        if (pick) await read(pick.id);
        else setSaveState("idle");
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : String(err));
        setSaveState("error");
      }
    })();
  }, [read]);

  const setScenes = useCallback((next: DirectorSceneScript[] | ((prev: DirectorSceneScript[]) => DirectorSceneScript[]), options: ChangeOptions = {}) => {
    const { label = "Đã sửa cảnh", loaded, voices, resetHistory } = options;
    const before: Step = { scenes: latest.current.scenes, thumbnails: latest.current.thumbnails, intros: latest.current.intros, placeholder: latest.current.placeholder, label, voices: loaded || voices ? rememberVoices() : undefined };
    update((f) => {
      const scenes = uniqueIds(typeof next === "function" ? next(f.scenes) : next);
      const known = new Set(f.scenes);
      const originals = loaded ? { ...f.originals, ...Object.fromEntries(scenes.filter((s) => !known.has(s)).map((s) => [s.scene_id, s])) } : f.originals;
      return { ...f, scenes, originals, placeholder: false };
    });
    history.current = resetHistory ? emptyHistory() : record(history.current, before, latest.current.scenes);
    setLastAction(resetHistory ? "" : label);
  }, [update]);

  const setThumbnails = useCallback((change: (prev: ThumbnailSpec[]) => ThumbnailSpec[], label: string) => {
    const { scenes, thumbnails, intros, placeholder } = latest.current;
    update((f) => ({ ...f, thumbnails: change(f.thumbnails) }));
    history.current = record(history.current, { scenes, thumbnails, intros, placeholder, label }, scenes, Date.now(), latest.current.thumbnails);
    setLastAction(label);
  }, [update]);

  const setIntros = useCallback((change: (prev: IntroSpec[]) => IntroSpec[], label: string) => {
    const { scenes, thumbnails, intros, placeholder } = latest.current;
    update((f) => ({ ...f, intros: change(f.intros) }));
    history.current = record(history.current, { scenes, thumbnails, intros, placeholder, label }, scenes, Date.now(), thumbnails, latest.current.intros);
    setLastAction(label);
  }, [update]);

  /** Ghi rắc-co của phim vào chỗ các màn hình khác đọc, và vào thư mục raccord_exports */
  const publishRaccord = useCallback((raccord: Raccord) => {
    switching.current = true;
    writeRaccord(raccord);
    switching.current = false;
    void saveRaccordFilesToDisk(raccord.environments, raccord.characters);
  }, []);
  /** Đổi nhân vật ở mọi cảnh và trong rắc-co, hoàn tác một lần là trả lại cả hai */
  const setCast = useCallback((change: (now: CastState) => CastState, label: string) => {
    const { scenes, thumbnails, intros, placeholder, raccord } = latest.current;
    // Cảnh mẫu không phải cảnh của phim
    const next = change({ scenes: placeholder ? [] : scenes, characters: raccord.characters });
    const to = { ...raccord, characters: next.characters };
    publishRaccord(to);
    update((f) => ({ ...f, scenes: placeholder ? scenes : next.scenes, raccord: to }));
    history.current = record(history.current, { scenes, thumbnails, intros, placeholder, label, raccord }, latest.current.scenes);
    setLastAction(label);
  }, [publishRaccord, update]);

  /** Lùi hoặc tiến một bước. Trả về cảnh vừa đổi, hoặc null khi hết bước */
  const travel = useCallback((from: "past" | "future", viewing: number): number | null => {
    const h = history.current;
    const step = from === "past" ? h.past.at(-1) : h.future[0];
    if (!step) return null;
    const now: Step = { scenes: latest.current.scenes, thumbnails: latest.current.thumbnails, intros: latest.current.intros, placeholder: latest.current.placeholder, label: step.label, voices: step.voices && rememberVoices(), raccord: step.raccord && latest.current.raccord };
    history.current = from === "past"
      ? { past: h.past.slice(0, -1), future: [now, ...h.future], key: "", at: 0 }
      : { past: [...h.past, now], future: h.future.slice(1), key: "", at: 0 };
    step.voices?.();
    if (step.raccord) publishRaccord(step.raccord);
    update((f) => ({ ...f, scenes: step.scenes, thumbnails: step.thumbnails, intros: step.intros, placeholder: step.placeholder, ...(step.raccord ? { raccord: step.raccord } : {}) }));
    setLastAction(`${from === "past" ? "Đã hoàn tác" : "Đã làm lại"}: ${step.label.replace(/^Đã /, "")}`);
    // Bước chỉ sửa ảnh bìa hay intro thì vẫn đứng ở cảnh đang xem
    return now.scenes === step.scenes ? viewing : Math.max(0, firstDifference(now.scenes, step.scenes, viewing));
  }, [publishRaccord, update]);
  const undo = useCallback((viewing: number) => travel("past", viewing), [travel]);
  const redo = useCallback((viewing: number) => travel("future", viewing), [travel]);

  /** Cảnh này đúng như lúc nạp JSON, giờ giấc kéo theo giọng đang có. null khi cảnh không đến từ JSON */
  const originalOf = (scene: DirectorSceneScript): DirectorSceneScript | null => {
    const first = film.placeholder ? undefined : film.originals[scene.scene_id];
    if (!first) return null;
    const voice = getCachedVoiceEntry(scene);
    return voice ? rescaleSceneToVoiceDuration(first, voice.durationSec) : first;
  };
  const setName = useCallback((name: string) => update((f) => ({ ...f, name })), [update]);
  const setScript = useCallback((script: string) => update((f) => ({ ...f, script })), [update]);
  const currentId = useCallback(() => latest.current.id, []);

  return { film, saveState, saveError, notice, clearNotice: () => setNotice(""), save, openFilm, newFilm, eraseFilm, saveAsNew, setScenes, setThumbnails, setIntros, setCast, undo, redo, canUndo: history.current.past.length > 0, canRedo: history.current.future.length > 0, lastAction, originalOf, setName, setScript, currentId, listMarks, addMark, restoreMark, removeMark };
}
