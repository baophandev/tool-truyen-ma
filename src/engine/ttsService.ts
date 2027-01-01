import type { CameraMotionConfig, CameraOperatorOptions, DirectorSceneScript } from "./types";
import { estimateVoiceDurationSec } from "./voicePacingUtils";
import { alignDialoguesToWhisperWords } from "./whisperAligner";
import { wordsUntilCut } from "./cutCheck";
import { isInserted } from "./footage";
import { transcribe16k } from "./whisperClient";

/**
 * LOCAL VOICEOVER UPLOAD, SILENCE SPLITTING & TIMELINE SYNC ENGINE
 * - Supports uploading 1 full audio file (auto-split by silence & dialogue) or per-scene audio
 * - Silence-aware AudioBuffer splitting + proportional JSON keyframe rescaling
 */

export const DEFAULT_TTS_VOICE = "Charon";

export const VOICE_LEAD_IN_SEC = 0.35;
export const VOICE_LEAD_OUT_SEC = 0.55;

export interface CachedVoiceEntry {
  buffer: AudioBuffer;
  durationSec: number;
  voiceName: string;
  cacheKey: string;
}

/** File giọng gốc và khúc của file đó dành cho một cảnh. Không có mốc thì dùng cả file */
interface VoiceSource {
  audio: string;
  startSec?: number;
  endSec?: number;
}

/** Phần giọng đọc được lưu cùng phim: file nào, cắt ở đâu. Âm thanh nằm riêng trong các file gốc */
export interface FilmVoice {
  scenes: Record<string, VoiceSource>;
  /** Mỗi file giọng dài đã cắt cho nhiều cảnh, để còn dời được điểm cắt sau khi mở lại phim */
  sessions?: SavedSplit[];
  /** Bản cũ chỉ nhớ được file cắt gần nhất */
  session?: SavedSplit;
}
interface SavedSplit { audio: string; sceneIds: string[]; cutsSec: number[]; silencesSec: number[] }
const savedSplits = (voice: FilmVoice): SavedSplit[] => voice.sessions ?? (voice.session ? [voice.session] : []);

// Giọng gắn theo mã cảnh và chỉ thuộc về phim đang mở. Trước đây còn gắn theo lời thoại,
// nên hai cảnh trùng câu, hoặc hai phim trùng câu, lấy nhầm giọng của nhau.
const sceneVoices = new Map<string, CachedVoiceEntry>();
const voiceSources = new Map<string, VoiceSource>();
const audioFiles = new Map<string, { blob: Blob; saved: boolean }>();
let sharedDecodeCtx: AudioContext | null = null;

interface FullAudioSplitSession {
  audio: string;
  fullBuffer: AudioBuffer;
  sceneIds: string[];
  splitSamples: number[];
  silencePointsSamples: number[];
}

/** Phim dài nạp giọng từng đợt, mỗi đợt một file, nên có thể có nhiều lần cắt cùng lúc */
let splitSessions: FullAudioSplitSession[] = [];
const copySessions = (list: FullAudioSplitSession[]) => list.map((s) => ({ ...s, sceneIds: [...s.sceneIds], splitSamples: [...s.splitSamples] }));
/** Lần cắt đã cho ra giọng cảnh này đang dùng. Cảnh đã đổi sang file riêng thì không còn thuộc lần cắt nào */
const sessionOf = (sceneId: string | undefined) => (sceneId ? splitSessions.find((s) => s.sceneIds.includes(sceneId) && voiceSources.get(sceneId)?.audio === s.audio) : undefined);
/** Tăng mỗi lần đổi phim, để giọng đang xử lý dở của phim trước không rơi vào phim sau */
let filmGeneration = 0;
const stillSameFilm = (generation: number) => {
  if (generation !== filmGeneration) throw new Error("Đã chuyển sang phim khác nên bỏ file giọng này");
};

/** Giọng cảnh này cắt từ một file chung nhiều cảnh, nên dời được chỗ cắt */
export function canShiftVoice(scene: { scene_id?: string } | undefined): boolean {
  return (sessionOf(scene?.scene_id)?.sceneIds.length ?? 0) > 1;
}

/** Giọng của từng cảnh ngay lúc này. Gọi hàm trả về để đặt lại đúng như vậy, dùng khi hoàn tác việc nạp JSON hoặc cắt cảnh */
export function rememberVoices(): () => void {
  const voices = new Map(sceneVoices), sources = new Map(voiceSources);
  const sessions = copySessions(splitSessions);
  return () => {
    splitSessions = copySessions(sessions);
    sceneVoices.clear();
    voiceSources.clear();
    voices.forEach((v, id) => sceneVoices.set(id, v));
    sources.forEach((v, id) => voiceSources.set(id, v));
  };
}

/** Bỏ hết giọng đang giữ, trước khi mở phim khác */
export function clearAllVoices() {
  filmGeneration++;
  sceneVoices.clear();
  voiceSources.clear();
  audioFiles.clear();
  splitSessions = [];
}

function keepAudioFile(file: Blob & { name?: string }): string {
  const ext = /\.([a-z0-9]{1,5})$/i.exec(file.name ?? "")?.[1].toLowerCase();
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}${ext ? `.${ext}` : ""}`;
  audioFiles.set(name, { blob: file, saved: false });
  return name;
}

/** Tình trạng giọng để ghi vào phim, chỉ gồm các cảnh còn trong phim */
export function describeVoices(scenes: Pick<DirectorSceneScript, "scene_id">[]): FilmVoice {
  const out: FilmVoice = { scenes: {} };
  for (const { scene_id } of scenes) {
    const source = voiceSources.get(scene_id);
    if (source) out.scenes[scene_id] = source;
  }
  const inUse = new Set(Object.values(out.scenes).map((s) => s.audio));
  const sessions = splitSessions.filter((s) => inUse.has(s.audio)).map(({ audio, fullBuffer, sceneIds, splitSamples, silencePointsSamples }) => {
    const sec = (n: number) => n / fullBuffer.sampleRate;
    return { audio, sceneIds: [...sceneIds], cutsSec: splitSamples.map(sec), silencesSec: silencePointsSamples.map(sec) };
  });
  if (sessions.length) out.sessions = sessions;
  return out;
}

/** Các file giọng phim đang dùng mà chưa ghi xuống đĩa */
export function unsavedAudio(voice: FilmVoice): Array<{ name: string; blob: Blob }> {
  const used = new Set([...Object.values(voice.scenes), ...savedSplits(voice)].map((s) => s.audio));
  return [...used].flatMap((name) => {
    const f = audioFiles.get(name);
    return f && !f.saved ? [{ name, blob: f.blob }] : [];
  });
}
/** Phim chuyển sang thư mục mới thì mọi file giọng phải ghi lại ở đó */
export function markAllAudioUnsaved() {
  audioFiles.forEach((f) => { f.saved = false; });
}
export function markAudioSaved(name: string) {
  const f = audioFiles.get(name);
  if (f) f.saved = true;
}

/** Nạp lại giọng của một phim đã lưu. Trả về mã các cảnh có giọng mà không đọc lại được file */
export async function restoreVoices(voice: FilmVoice | undefined, load: (name: string) => Promise<Blob>): Promise<string[]> {
  clearAllVoices();
  if (!voice) return [];
  const buffers = new Map<string, AudioBuffer | null>();
  const open = async (name: string) => {
    if (!buffers.has(name)) {
      try {
        const blob = await load(name);
        buffers.set(name, await getDecodeContext().decodeAudioData(await blob.arrayBuffer()));
        audioFiles.set(name, { blob, saved: true });
      } catch (err) {
        console.warn(`Không đọc lại được giọng ${name}:`, err);
        buffers.set(name, null);
      }
    }
    return buffers.get(name) ?? null;
  };
  const generation = filmGeneration;
  await Promise.all([...new Set([...Object.values(voice.scenes), ...savedSplits(voice)].map((s) => s.audio))].map(open));
  stillSameFilm(generation);
  const lost: string[] = [];
  for (const [sceneId, source] of Object.entries(voice.scenes)) {
    const full = await open(source.audio);
    // Vẫn giữ nguồn, để lần lưu sau không xoá mất dấu của giọng trên đĩa
    voiceSources.set(sceneId, source);
    if (!full) { lost.push(sceneId); continue; }
    const sr = full.sampleRate;
    const buffer = source.startSec === undefined ? full : sliceAndTrimAudioBuffer(full, Math.round(source.startSec * sr), Math.round((source.endSec ?? full.duration) * sr));
    sceneVoices.set(sceneId, { buffer, durationSec: buffer.duration, voiceName: "custom_upload", cacheKey: `custom::${sceneId}` });
  }
  for (const saved of savedSplits(voice)) {
    const full = await open(saved.audio);
    if (!full) continue;
    const samples = (list: number[]) => list.map((t) => Math.min(full.length, Math.round(t * full.sampleRate)));
    splitSessions.push({ audio: saved.audio, fullBuffer: full, sceneIds: [...saved.sceneIds], splitSamples: samples(saved.cutsSec), silencePointsSamples: samples(saved.silencesSec) });
  }
  return lost;
}

function moveVoice(fromId: string, toId: string, keepOriginal: boolean) {
  const entry = sceneVoices.get(fromId), source = voiceSources.get(fromId);
  if (entry) sceneVoices.set(toId, { ...entry, cacheKey: `custom::${toId}` });
  if (source) voiceSources.set(toId, source);
  if (keepOriginal || fromId === toId) return;
  sceneVoices.delete(fromId);
  voiceSources.delete(fromId);
  const session = splitSessions.find((s) => s.audio === source?.audio);
  if (session) session.sceneIds = session.sceneIds.map((id) => (id === fromId ? toId : id));
}
/** Khúc giọng của mỗi cảnh bắt đầu ở giây nào trong file gốc, sau khi đã bỏ quãng lặng ở đầu */
const startsInFile = new WeakMap<AudioBuffer, number>();
/** Quãng lặng ngắn hơn chừng này là hơi trong một chữ, cắt vào đó thì mất tiếng */
const SHORTEST_PAUSE = 0.07;

/** Những quãng nghỉ trong giọng của cảnh, tính theo giây của giọng. `lasts`: nghỉ bao lâu */
export function voicePauses(scene: DirectorSceneScript): { at: number; lasts: number }[] {
  const buffer = getCachedVoiceEntry(scene)?.buffer;
  if (!buffer) return [];
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.round(buffer.sampleRate * 0.01));
  const loud = Array.from({ length: Math.floor(data.length / size) }, (_, k) => {
    let sum = 0;
    for (let i = k * size; i < (k + 1) * size; i++) sum += data[i] * data[i];
    return Math.sqrt(sum / size);
  });
  const limit = ([...loud].sort((a, b) => b - a)[Math.floor(loud.length * 0.2)] ?? 0) * 0.12;
  const out: { at: number; lasts: number }[] = [];
  let from = -1;
  loud.forEach((v, k) => {
    if (v < limit) { if (from < 0) from = k; return; }
    if (from > 0 && (k - from) * 0.01 >= SHORTEST_PAUSE) out.push({ at: ((from + k) / 2) * 0.01, lasts: (k - from) * 0.01 });
    from = -1;
  });
  return out;
}

/** Giây trong giọng ứng với chỗ hết `before` và sang `after`, luôn rơi vào một quãng nghỉ. undefined khi cảnh không có giọng */
export function voiceCutFor(scene: DirectorSceneScript, before: string, after: string): number | undefined {
  const buffer = getCachedVoiceEntry(scene)?.buffer;
  if (!buffer || !before.trim() || !after.trim()) return undefined;
  const guess = splitBatchAudioBySilenceWithMeta(buffer, [before, after]).splitSamples[1] / buffer.sampleRate;
  const pauses = voicePauses(scene);
  return pauses.length ? pauses.reduce((best, p) => (Math.abs(p.at - guess) < Math.abs(best.at - guess) ? p : best)).at : guess;
}

/** Cảnh vừa bị cắt đôi thì giọng cũng cắt ở giây `cut` của nó, và giờ giấc mỗi cảnh kéo theo nửa giọng của mình */
export function splitVoice(first: DirectorSceneScript, second: DirectorSceneScript, cut: number): [DirectorSceneScript, DirectorSceneScript] {
  const id = first.scene_id;
  const buffer = sceneVoices.get(id)?.buffer;
  const source = voiceSources.get(id);
  if (!buffer || !source) return [first, second];
  const sr = buffer.sampleRate;
  const middle = Math.round(cut * sr);
  const start = startsInFile.get(buffer) ?? 0;
  const part = (from: number, to: number) => {
    const half = sliceAndTrimAudioBuffer(buffer, from, to);
    startsInFile.set(half, start + startsInFile.get(half)!);
    return half;
  };
  const halves: [DirectorSceneScript, DirectorSceneScript] = [
    applyBufferToScene(first, part(0, middle), { audio: source.audio, startSec: start, endSec: start + cut }),
    applyBufferToScene(second, part(middle, buffer.length), { audio: source.audio, startSec: start + cut, endSec: start + buffer.duration }),
  ];
  const session = sessionOf(id);
  if (session) {
    const k = session.sceneIds.indexOf(id);
    session.sceneIds.splice(k + 1, 0, second.scene_id);
    session.splitSamples.splice(k + 1, 0, Math.round((start + cut) * session.fullBuffer.sampleRate));
  }
  return halves;
}
/** Cảnh nhân bản dùng chung giọng với cảnh gốc */
export const copyVoice = (fromId: string, toId: string) => moveVoice(fromId, toId, true);

/**
 * Cảnh vừa thay bằng JSON mới: lời kể giữ nguyên thì giữ giọng và kéo mốc giờ theo giọng,
 * lời kể đã đổi thì bỏ giọng cũ vì nó không còn khớp.
 */
export function carryVoices(before: DirectorSceneScript[], after: DirectorSceneScript[]): DirectorSceneScript[] {
  const words = (s: DirectorSceneScript) => (s.dialogue ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const untouched = new Set(before);
  const afterIds = new Set(after.map((s) => s.scene_id));
  const old = new Map(before.map((s) => [s.scene_id, s]));
  const taken = new Set<string>();
  return after.map((s) => {
    if (untouched.has(s)) return s;
    const same = old.get(s.scene_id);
    // Lời kể không đổi thì vẫn là cảnh đó, nên giữ luôn video, ảnh người dùng đã thay vào
    if (same?.footage && !same.footage.inserted && !s.footage && words(same) === words(s)) s = { ...s, footage: same.footage };
    if (same && words(same) !== words(s)) {
      sceneVoices.delete(s.scene_id);
      voiceSources.delete(s.scene_id);
    } else if (!same) {
      // Mã này từng thuộc về một cảnh đã xoá: giọng còn sót lại là của cảnh cũ
      sceneVoices.delete(s.scene_id);
      voiceSources.delete(s.scene_id);
      const twin = words(s) && before.find((b) => !afterIds.has(b.scene_id) && !taken.has(b.scene_id) && voiceSources.has(b.scene_id) && words(b) === words(s));
      if (twin) { taken.add(twin.scene_id); moveVoice(twin.scene_id, s.scene_id, false); }
    }
    const voice = sceneVoices.get(s.scene_id);
    return voice ? rescaleSceneToVoiceDuration(s, voice.durationSec) : s;
  });
}

function getDecodeContext(): AudioContext {
  if (!sharedDecodeCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedDecodeCtx = new AudioCtx();
  }
  return sharedDecodeCtx;
}

export function getCachedVoiceEntry(
  scene: { scene_id?: string },
  _voiceName = DEFAULT_TTS_VOICE
): CachedVoiceEntry | null {
  return (scene.scene_id && sceneVoices.get(scene.scene_id)) || null;
}

export function clearCustomSceneVoice(scene: DirectorSceneScript, _voiceName = DEFAULT_TTS_VOICE) {
  sceneVoices.delete(scene.scene_id);
  voiceSources.delete(scene.scene_id);
}

export async function uploadCustomAudioForScene(
  scene: DirectorSceneScript,
  file: File,
  _voiceName = DEFAULT_TTS_VOICE
): Promise<DirectorSceneScript> {
  const generation = filmGeneration;
  const ctx = getDecodeContext();
  const raw = await file.arrayBuffer();
  const buffer = await ctx.decodeAudioData(raw.slice(0));

  stillSameFilm(generation);
  return applyBufferToScene(scene, buffer, { audio: keepAudioFile(file) });
}

export async function uploadCustomAudioBatch(
  scenes: DirectorSceneScript[],
  files: File[],
  voiceName = DEFAULT_TTS_VOICE,
  /** Chỉ nạp cho các cảnh này. Bỏ trống là cả phim */
  only?: ReadonlySet<string>
): Promise<{ scenes: DirectorSceneScript[]; matchedCount: number }> {
  const sorted = [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
  );

  const nextScenes = [...scenes];
  // Đoạn chèn dùng tiếng của chính nó, nên không nhận file giọng
  const assignedIdx = new Set<number>(scenes.flatMap((s, i) => (isInserted(s) || (only && !only.has(s.scene_id)) ? [i] : [])));
  let matchedCount = 0;

  // First pass: match by scene_id in filename (e.g., scene_01.mp3, scene_02.wav)
  const unmatchedFiles: File[] = [];
  for (const file of sorted) {
    const lowerName = file.name.toLowerCase();
    // canh_1 không được nhận nhầm file canh_10.mp3
    const named = (id: string) => { const at = lowerName.indexOf(id.toLowerCase()); return at >= 0 && !/^\d/.test(lowerName.slice(at + id.length)); };
    const byIdIdx = nextScenes.findIndex((sc, idx) => !assignedIdx.has(idx) && sc.scene_id && named(sc.scene_id));
    if (byIdIdx >= 0) {
      assignedIdx.add(byIdIdx);
      nextScenes[byIdIdx] = await uploadCustomAudioForScene(nextScenes[byIdIdx], file, voiceName);
      matchedCount++;
    } else {
      unmatchedFiles.push(file);
    }
  }

  // Second pass: assign remaining files sequentially to unassigned scenes
  let cursor = 0;
  for (const file of unmatchedFiles) {
    while (cursor < nextScenes.length && assignedIdx.has(cursor)) {
      cursor++;
    }
    if (cursor >= nextScenes.length) break;
    assignedIdx.add(cursor);
    nextScenes[cursor] = await uploadCustomAudioForScene(nextScenes[cursor], file, voiceName);
    matchedCount++;
    cursor++;
  }

  return { scenes: nextScenes, matchedCount };
}

/**
 * Resamples any decoded AudioBuffer to 16kHz Mono Float32Array required by Whisper.
 */
async function resampleAudioBufferTo16kMono(buffer: AudioBuffer): Promise<Float32Array> {
  const targetSr = 16000;
  if (buffer.sampleRate === targetSr && buffer.numberOfChannels === 1) {
    return buffer.getChannelData(0);
  }
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  const targetLen = Math.max(1, Math.ceil(buffer.duration * targetSr));
  const offline = new OfflineCtx(1, targetLen, targetSr);
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

/** Dưới mức này thì hai quãng nghỉ khó phân biệt nếu chỉ dựa vào số chữ, phải nghe thử */
const DOUBTFUL_MARGIN = 1.5;
/** Người đọc nhanh chậm thất thường thì phải nghe thử nhiều chỗ hơn */
const DOUBTFUL_MARGIN_UNEVEN = 2.5;
const UNEVEN_MISS = 1.1;
/** Độ dài một lần nghe thử, đủ cho hơn chục chữ */
const CHECK_CLIP_SEC = 5;

/**
 * Nghe thử những chỗ cắt còn phân vân, mỗi chỗ vài giây, thay vì nghe cả file.
 * Trả về null khi lời nghe được không khớp lời thoại, lúc đó phải nghe cả file.
 */
async function confirmDoubtfulCuts(
  audio16k: Float32Array,
  sampleRate: number,
  dialogues: string[],
  sceneNumbers: number[],
  first: SilenceSplit,
  solve: (pins: Map<number, number>) => SilenceSplit,
  onProgress?: (msg: string) => void
): Promise<SilenceSplit | null> {
  const pins = new Map<number, number>();
  const unclear = new Set<number>();
  const threshold = first.worstMiss > UNEVEN_MISS ? DOUBTFUL_MARGIN_UNEVEN : DOUBTFUL_MARGIN;
  let split = first;

  for (;;) {
    const open = split.doubts.filter((d) => !pins.has(d.cut) && !unclear.has(d.cut)).sort((a, b) => a.margin - b.margin);
    // Luôn phải có ít nhất một chỗ nghe ra đúng lời, để nhận ra ngay khi chọn nhầm file giọng hoặc người đọc bỏ câu
    const next = open[0] && (open[0].margin < threshold || pins.size === 0) ? open[0] : null;
    if (!next) return split;
    const left = open.filter((d) => d.margin < threshold).length;
    onProgress?.(`Đang nghe kiểm tra chỗ cắt giữa cảnh ${sceneNumbers[next.cut - 1]} và ${sceneNumbers[next.cut]}${left > 1 ? `, còn ${left} chỗ` : ""}...`);

    const cut = next.cut;
    const before = dialogues.slice(0, cut).join(" "), after = dialogues.slice(cut).join(" ");
    // Bắt đầu nghe ngay từ chỗ đang chọn: nghe ra đúng câu của cảnh sau là đúng chỗ. Nếu không thì
    // dời tới quãng nghỉ hợp với lời nghe được nhất rồi nghe lại, tối đa ba lần
    const evidence = split.pauses.map((p) => p.costOfCut(cut) - split.pauses.reduce((m, q) => Math.min(m, q.costOfCut(cut)), Infinity));
    const heardFrom = new Set<number>();
    let at = split.pauses.findIndex((p) => p.sample === next.sample);
    while (at >= 0 && !heardFrom.has(at) && heardFrom.size < 3) {
      const from = split.pauses[at];
      const startSec = from.sample / sampleRate;
      const clip = audio16k.subarray(Math.round(startSec * 16000), Math.round((startSec + CHECK_CLIP_SEC) * 16000));
      const heard = await transcribe16k(clip, onProgress);
      const words = wordsUntilCut(heard.map((w) => w.text), before, after);
      if (words === null) { at = -1; break; }
      heardFrom.add(at);
      split.pauses.forEach((p, i) => {
        // Số chữ tới một quãng nghỉ chỉ là ước lượng, càng xa càng kém chắc
        const off = (p.wordsBefore - from.wordsBefore - words) / (1 + 0.15 * Math.abs(words));
        evidence[i] += Math.min(20, 2 * off * off);
      });
      at = evidence.indexOf(Math.min(...evidence));
    }

    const trial = at >= 0 ? solve(new Map(pins).set(cut, split.pauses[at].sample)) : null;
    if (trial?.reliable) {
      pins.set(cut, split.pauses[at].sample);
      split = trial;
    } else unclear.add(cut);
    if (unclear.size >= 2 && unclear.size > pins.size) return null;
    if (unclear.size === 1 && pins.size === 0 && !split.doubts.some((d) => !unclear.has(d.cut))) return null;
  }
}

/** Người dùng xem lời nhắc rồi thôi không nạp nữa */
export class VoiceCancelled extends Error {}

/**
 * Uploads ONE single full narration audio file for the entire film,
 * cuts it at pauses by syllable count, listens to the doubtful cuts with Whisper
 * (or to the whole file when the reading does not follow the script), caches every scene's voice, and rescales timelines.
 */
export async function uploadSingleFullAudioForAllScenes(
  scenes: DirectorSceneScript[],
  file: File,
  _voiceName = DEFAULT_TTS_VOICE,
  options?: {
    useWhisper?: boolean;
    onProgress?: (msg: string) => void;
    /** Chỉ nạp cho các cảnh này, giọng các cảnh khác giữ nguyên. Bỏ trống là cả phim */
    only?: ReadonlySet<string>;
    /** File dài ngắn lệch hẳn với lời kể: hỏi trước khi cắt. Trả về false là thôi */
    onOdd?: (message: string) => boolean;
  }
): Promise<{ scenes: DirectorSceneScript[]; matchedCount: number; method: "whisper" | "silence_dp" }> {
  const generation = filmGeneration;
  const ctx = getDecodeContext();
  const raw = await file.arrayBuffer();
  const fullBuffer = await ctx.decodeAudioData(raw.slice(0));

  const inScope = (s: DirectorSceneScript) => !options?.only || options.only.has(s.scene_id);
  const targetIndices: number[] = [];
  const dialogues: string[] = [];

  scenes.forEach((sc, idx) => {
    const text = sc.dialogue?.trim();
    if (text && inScope(sc)) {
      targetIndices.push(idx);
      dialogues.push(text);
    }
  });

  // Fallback if no scene has dialogue: split equally across all scenes
  const hasRealDialogue = targetIndices.length > 0;
  if (!hasRealDialogue) {
    scenes.forEach((sc, idx) => {
      if (isInserted(sc) || !inScope(sc)) return;
      targetIndices.push(idx);
      dialogues.push(`scene ${idx + 1} ${"x".repeat(Math.max(10, Math.round((sc.duration_sec || 5) * 8)))}`);
    });
  }

  if (!targetIndices.length) throw new Error("Không có cảnh nào có lời kể trong phần đã chọn");
  if (hasRealDialogue) {
    const words = dialogues.join(" ").split(/\s+/).length;
    const pace = words / fullBuffer.duration;
    const about = `File dài ${Math.round(fullBuffer.duration)} giây, còn lời kể của ${targetIndices.length} cảnh có ${words} chữ`;
    const odd = pace > 6.5 ? `${about}, nên có lẽ file này chỉ đọc một phần. Kiểm tra lại đã chọn đúng cảnh chưa. Vẫn cắt?` : pace < 1.2 ? `${about}, nên có lẽ file này đọc cả những cảnh khác. Kiểm tra lại đã chọn đúng cảnh chưa. Vẫn cắt?` : "";
    if (odd && options?.onOdd && !options.onOdd(odd)) throw new VoiceCancelled();
  }

  const dpResult = splitBatchAudioBySilenceWithMeta(fullBuffer, dialogues);
  let splitSamples = dpResult.splitSamples;
  const silencePointsSamples = dpResult.silencePointsSamples;
  let method: "whisper" | "silence_dp" = "silence_dp";

  if (options?.useWhisper !== false && hasRealDialogue && dialogues.length > 1) {
    try {
      options?.onProgress?.("Đang chuẩn bị âm thanh 16kHz cho Whisper...");
      const audio16k = await resampleAudioBufferTo16kMono(fullBuffer);
      const checked = dpResult.reliable
        ? await confirmDoubtfulCuts(audio16k, fullBuffer.sampleRate, dialogues, targetIndices.map((i) => i + 1), dpResult, (pins) => splitBatchAudioBySilenceWithMeta(fullBuffer, dialogues, pins), options?.onProgress)
        : null;
      if (checked) {
        splitSamples = checked.splitSamples;
        method = "whisper";
      }
      const words = checked ? [] : await transcribe16k(audio16k, options?.onProgress);

      if (words.length > 0) {
        options?.onProgress?.("Đang so khớp lời đọc với kịch bản JSON...");
        const sr = fullBuffer.sampleRate;
        const silencePointsSec = silencePointsSamples.map((s) => s / sr);
        const ranges = alignDialoguesToWhisperWords(
          dialogues,
          words,
          fullBuffer.duration,
          silencePointsSec
        );
        const alignedSamples = [0];
        for (let i = 0; i < ranges.length - 1; i++) {
          alignedSamples.push(Math.round(ranges[i].endSec * sr));
        }
        alignedSamples.push(fullBuffer.length);
        splitSamples = alignedSamples;
        method = "whisper";
      }
    } catch (err) {
      console.warn("Whisper alignment failed, falling back to DP silence split:", err);
      options?.onProgress?.("Whisper không khả dụng, chuyển sang cắt khoảng lặng DP...");
    }
  }

  stillSameFilm(generation);
  const audio = keepAudioFile(file);
  const session: FullAudioSplitSession = {
    audio,
    fullBuffer,
    sceneIds: targetIndices.map((idx) => scenes[idx].scene_id),
    splitSamples: [...splitSamples],
    silencePointsSamples,
  };

  const nextScenes = [...scenes];
  let matchedCount = 0;

  for (let i = 0; i < targetIndices.length; i++) {
    const scIdx = targetIndices[i];
    const buf = sliceAndTrimAudioBuffer(fullBuffer, splitSamples[i], splitSamples[i + 1]);
    nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, sourceOfCut(session, i));
    matchedCount++;
  }

  // File cũ không còn cảnh nào dùng thì thôi giữ, mỗi file giải nén chiếm cả trăm MB
  splitSessions = [...splitSessions.filter((s) => s.sceneIds.some((id) => voiceSources.get(id)?.audio === s.audio)), session];

  return { scenes: nextScenes, matchedCount, method };
}

const sourceOfCut = (session: FullAudioSplitSession, k: number): VoiceSource => ({
  audio: session.audio,
  startSec: session.splitSamples[k] / session.fullBuffer.sampleRate,
  endSec: session.splitSamples[k + 1] / session.fullBuffer.sampleRate,
});

function applyBufferToScene(
  scene: DirectorSceneScript,
  buf: AudioBuffer,
  source: VoiceSource
): DirectorSceneScript {
  sceneVoices.set(scene.scene_id, {
    buffer: buf,
    durationSec: buf.duration,
    voiceName: "custom_upload",
    cacheKey: `custom::${scene.scene_id}`,
  });
  voiceSources.set(scene.scene_id, source);
  return rescaleSceneToVoiceDuration(scene, buf.duration);
}

/**
 * Shifts the start or end cut point of a scene in the active full-audio session
 * to the previous (-1) or next (+1) detected silence boundary, keeping adjacent scenes seamless.
 */
export function shiftSceneSplitBoundary(
  scenes: DirectorSceneScript[],
  sceneIndex: number,
  boundary: "start" | "end",
  direction: -1 | 1
): DirectorSceneScript[] | null {
  const session = sessionOf(scenes[sceneIndex]?.scene_id);
  if (!session) return null;
  const { fullBuffer, sceneIds, splitSamples, silencePointsSamples } = session;

  // Tìm theo mã cảnh, vì từ lúc cắt tới giờ có thể đã thêm, xoá hoặc đổi chỗ cảnh
  const targetPos = sceneIds.indexOf(scenes[sceneIndex]?.scene_id);

  const splitIdx = boundary === "start" ? targetPos : targetPos + 1;
  // Cannot move the very beginning (0) or very end (N) outside valid neighbor bounds
  if (splitIdx <= 0 || splitIdx >= splitSamples.length - 1) return null;

  const sr = fullBuffer.sampleRate;
  const minGap = Math.floor(sr * 0.25);
  const loBound = splitSamples[splitIdx - 1] + minGap;
  const hiBound = splitSamples[splitIdx + 1] - minGap;
  if (loBound >= hiBound) return null;

  const curSample = splitSamples[splitIdx];
  const minStep = Math.floor(sr * 0.12);
  let nextSample: number | null = null;

  if (direction < 0) {
    for (let i = silencePointsSamples.length - 1; i >= 0; i--) {
      const sp = silencePointsSamples[i];
      if (sp < curSample - minStep && sp >= loBound) {
        nextSample = sp;
        break;
      }
    }
    if (nextSample === null) {
      nextSample = Math.max(loBound, curSample - Math.floor(sr * 0.35));
    }
  } else {
    for (let i = 0; i < silencePointsSamples.length; i++) {
      const sp = silencePointsSamples[i];
      if (sp > curSample + minStep && sp <= hiBound) {
        nextSample = sp;
        break;
      }
    }
    if (nextSample === null) {
      nextSample = Math.min(hiBound, curSample + Math.floor(sr * 0.35));
    }
  }

  if (nextSample === curSample) return null;
  splitSamples[splitIdx] = nextSample;

  const nextScenes = [...scenes];
  // Re-slice the two scenes sharing this boundary (splitIdx - 1 and splitIdx)
  for (const segIdx of [splitIdx - 1, splitIdx]) {
    const scIdx = nextScenes.findIndex((s) => s.scene_id === sceneIds[segIdx]);
    if (scIdx >= 0 && voiceSources.get(sceneIds[segIdx])?.audio === session.audio) {
      const buf = sliceAndTrimAudioBuffer(
        fullBuffer,
        splitSamples[segIdx],
        splitSamples[segIdx + 1]
      );
      nextScenes[scIdx] = applyBufferToScene(nextScenes[scIdx], buf, sourceOfCut(session, segIdx));
    }
  }

  return nextScenes;
}

/**
 * Slices an AudioBuffer from startSample to endSample and trims leading/trailing silence.
 */
function sliceAndTrimAudioBuffer(
  source: AudioBuffer,
  startSample: number,
  endSample: number
): AudioBuffer {
  const ctx = getDecodeContext();
  const sr = source.sampleRate;
  const data = source.getChannelData(0);
  const safeStart = Math.max(0, Math.min(data.length - 1, startSample));
  const safeEnd = Math.max(safeStart + 1, Math.min(data.length, endSample));

  // Trim leading/trailing near-silence while keeping 60ms natural breath padding
  const padSamples = Math.floor(sr * 0.06);
  const trimThresh = 0.006;

  let firstActive = safeStart;
  while (firstActive < safeEnd - 1 && Math.abs(data[firstActive]) < trimThresh) {
    firstActive++;
  }
  let lastActive = safeEnd - 1;
  while (lastActive > firstActive && Math.abs(data[lastActive]) < trimThresh) {
    lastActive--;
  }

  const trimmedStart = Math.max(safeStart, firstActive - padSamples);
  const trimmedEnd = Math.min(safeEnd, lastActive + padSamples);
  const len = Math.max(Math.floor(sr * 0.25), trimmedEnd - trimmedStart);

  const out = ctx.createBuffer(1, len, sr);
  startsInFile.set(out, trimmedStart / sr);
  const outData = out.getChannelData(0);
  const copyLen = Math.min(len, data.length - trimmedStart);
  if (copyLen > 0) {
    outData.set(data.subarray(trimmedStart, trimmedStart + copyLen));
  }

  // Apply 15ms micro-fade at edges to prevent click artifacts
  const fadeSamples = Math.min(Math.floor(sr * 0.015), Math.floor(len / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const gain = i / fadeSamples;
    outData[i] *= gain;
    outData[len - 1 - i] *= gain;
  }

  return out;
}

/**
 * Computes an adaptive RMS silence threshold using low-energy noise floor (8th percentile)
 * and typical speech energy (70th percentile), robust against loud outlier peaks.
 */
function computeAdaptiveSilenceThreshold(rms: Float32Array): number {
  if (rms.length === 0) return 0.005;
  const sorted = Float32Array.from(rms).sort();
  const noiseFloor = sorted[Math.floor(sorted.length * 0.08)] || 0;
  const speechLevel = sorted[Math.floor(sorted.length * 0.70)] || 0.05;
  return Math.max(0.003, noiseFloor + Math.max(0, speechLevel - noiseFloor) * 0.08);
}

/** Một chỗ cắt và mức chắc chắn của nó so với quãng nghỉ hợp thứ nhì. margin càng nhỏ thì càng khó phân biệt */
interface CutDoubt {
  /** Chỗ cắt nằm giữa cảnh cut - 1 và cảnh cut */
  cut: number;
  sample: number;
  margin: number;
}

interface SilenceSplit {
  splitSamples: number[];
  silencePointsSamples: number[];
  /** Mọi quãng nghỉ có thể cắt, và ước lượng số chữ đã đọc tới đó */
  pauses: Array<{ sample: number; wordsBefore: number; costOfCut: (cut: number) => number }>;
  doubts: CutDoubt[];
  /** Cảnh lệch số chữ nhiều nhất, tính theo mức lệch cho phép */
  worstMiss: number;
  /** false khi file có quá ít quãng nghỉ nên phải đoán chỗ cắt */
  reliable: boolean;
}

const NOTHING_TO_CHECK: Pick<SilenceSplit, "pauses" | "doubts" | "worstMiss" | "reliable"> = { pauses: [], doubts: [], worstMiss: 0, reliable: false };

/**
 * Splits a single-pass AudioBuffer into N segments using Global Dynamic Programming
 * over detected silence gaps, returning both split sample offsets and all silence candidates.
 * `pins` holds cuts already confirmed by listening (cut index -> sample).
 */
function splitBatchAudioBySilenceWithMeta(
  batchBuffer: AudioBuffer,
  dialogues: string[],
  pins?: Map<number, number>
): SilenceSplit {
  const sr = batchBuffer.sampleRate;
  const data = batchBuffer.getChannelData(0);
  if (dialogues.length <= 1) {
    return { splitSamples: [0, data.length], silencePointsSamples: [], ...NOTHING_TO_CHECK };
  }

  const winSize = Math.max(1, Math.floor(sr * 0.02)); // 20ms windows
  const numWins = Math.floor(data.length / winSize);
  if (numWins < dialogues.length * 4) {
    const even: number[] = [0];
    for (let i = 1; i < dialogues.length; i++) {
      even.push(Math.floor((i / dialogues.length) * data.length));
    }
    even.push(data.length);
    return { splitSamples: even, silencePointsSamples: [], ...NOTHING_TO_CHECK };
  }

  const rms = new Float32Array(numWins);
  for (let w = 0; w < numWins; w++) {
    let sumSq = 0;
    const base = w * winSize;
    for (let j = 0; j < winSize; j++) {
      const v = data[base + j];
      sumSq += v * v;
    }
    rms[w] = Math.sqrt(sumSq / winSize);
  }

  const silenceThresh = computeAdaptiveSilenceThreshold(rms);

  // Trim leading and trailing global silence before proportional DP alignment
  let activeStartWin = 0;
  while (activeStartWin < numWins - 1 && rms[activeStartWin] <= silenceThresh) {
    activeStartWin++;
  }
  let activeEndWin = numWins;
  while (activeEndWin > activeStartWin + 1 && rms[activeEndWin - 1] <= silenceThresh) {
    activeEndWin--;
  }
  const activeSpanWins = Math.max(1, activeEndWin - activeStartWin);

  // Collect all silence gaps inside the active speech span (>= 260ms)
  const minCandidateWins = Math.floor(0.26 / 0.02);
  // Cảnh kết thúc ở dấu phẩy thì người đọc chỉ ngắt rất ngắn, nên quãng nghỉ từ 80ms cũng được xét làm chỗ cắt
  const minBreathWins = 4;
  const candidates: Array<{ midWin: number; lenWins: number }> = [];
  let runStart = -1;
  for (let w = activeStartWin; w < activeEndWin; w++) {
    if (rms[w] <= silenceThresh) {
      if (runStart === -1) runStart = w;
    } else if (runStart !== -1) {
      const len = w - runStart;
      if (len >= minBreathWins && runStart > activeStartWin && w < activeEndWin) {
        candidates.push({ midWin: Math.floor((runStart + w) / 2), lenWins: len });
      }
      runStart = -1;
    }
  }
  const silencePointsSamples = candidates.filter((c) => c.lenWins >= minCandidateWins).map((c) => c.midWin * winSize);

  const N = dialogues.length;
  const estDurations = dialogues.map((d) =>
    Math.max(0.6, estimateVoiceDurationSec(d, "slow_horror", { minDuration: 0.6, includePunctuationPauses: true }))
  );
  const totalEstDur = estDurations.reduce((a, b) => a + b, 0);

  // Tiếng Việt mỗi chữ một âm tiết, nên thời gian có tiếng (không tính quãng nghỉ) đi sát với số chữ, dù người đọc nghỉ dài ngắn thế nào
  const voicedUpTo = new Float32Array(numWins + 1);
  for (let w = 0; w < numWins; w++) {
    voicedUpTo[w + 1] = voicedUpTo[w] + (w >= activeStartWin && w < activeEndWin && rms[w] > silenceThresh ? 1 : 0);
  }
  const syllables = dialogues.map((d) => Math.max(1, d.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length));
  const winsPerSyllable = voicedUpTo[numWins] / syllables.reduce((a, b) => a + b, 0);
  const endsSentence = dialogues.map((d) => /[.!?…]["”')\]]*\s*$/.test(d));
  const estRatios = estDurations.map((d) => d / totalEstDur);

  // Add synthetic proportional fallback anchors if silence candidates are too sparse
  const padded = candidates.length < N - 1;
  if (padded) {
    let cum = 0;
    for (let k = 0; k < N - 1; k++) {
      cum += estRatios[k];
      const targetW = activeStartWin + Math.round(cum * activeSpanWins);
      // Pick lowest energy window near targetW
      const lo = Math.max(activeStartWin + 5, targetW - 20);
      const hi = Math.min(activeEndWin - 5, targetW + 20);
      let minE = Infinity;
      let bestW = targetW;
      for (let w = lo; w <= hi; w++) {
        if (rms[w] < minE) {
          minE = rms[w];
          bestW = w;
        }
      }
      if (!candidates.some((c) => Math.abs(c.midWin - bestW) < 8)) {
        candidates.push({ midWin: bestW, lenWins: 4 });
      }
    }
    candidates.sort((a, b) => a.midWin - b.midWin);
  }

  // Build DP node list: node 0 = activeStartWin, nodes 1..M = candidates, node M+1 = activeEndWin
  const nodes = [
    { win: activeStartWin, lenWins: 0 },
    ...candidates.map((c) => ({ win: c.midWin, lenWins: c.lenWins })),
    { win: activeEndWin, lenWins: 0 },
  ];
  const M = nodes.length; // >= N + 1

  // Chi phí nếu khúc thứ k (tính từ 1) đọc từ quãng nghỉ p tới quãng nghỉ j. Trả về null khi dài quá xa số chữ
  const INF = 1e12;
  const minSegWins = Math.floor(0.3 / 0.02); // >= 300ms per scene
  const segmentCost = (k: number, p: number, j: number): number | null => {
    const expected = syllables[k - 1] * winsPerSyllable;
    const voiced = voicedUpTo[nodes[j].win] - voicedUpTo[nodes[p].win];
    if (voiced > expected * 3 + 100) return null;
    if (nodes[j].win - nodes[p].win < minSegWins) return INF;
    // Câu ngắn lệch vài phần mười giây là thường, câu dài thì cho lệch theo tỉ lệ
    const miss = (voiced - expected) / (0.12 * expected + 0.3 / 0.02);
    // Cắt ở cuối câu thì ưu tiên quãng nghỉ dài. Chỉ để phân xử khi hai chỗ hợp số chữ ngang nhau
    const pauseBonus = k < N && endsSentence[k - 1] ? Math.min(1.6, nodes[j].lenWins * 0.04) : 0;
    return miss * miss - pauseBonus;
  };

  // Chỗ cắt đã nghe kiểm tra rồi thì chỉ được nằm đúng quãng nghỉ đó
  const allowed = (k: number, j: number) => !pins?.has(k) || nodes[j].win * winSize === pins.get(k);

  // before[k][j]: chi phí thấp nhất để k khúc đầu kết thúc ở j. after[k][j]: chi phí thấp nhất cho các khúc còn lại, bắt đầu từ j
  const table = () => Array.from({ length: N + 1 }, () => new Float64Array(M).fill(INF));
  const before = table();
  const after = table();
  const parent = Array.from({ length: N + 1 }, () => new Int32Array(M).fill(-1));
  before[0][0] = 0;
  after[N][M - 1] = 0;
  for (let k = 1; k <= N; k++) {
    for (let j = k === N ? M - 1 : k; j <= M - 1 - (N - k); j++) {
      if (!allowed(k, j)) continue;
      // Càng lùi khúc càng dài thêm, nên gặp chỗ quá dài là dừng luôn cho phim dài khỏi chậm
      for (let p = j - 1; p >= k - 1; p--) {
        const cost = segmentCost(k, p, j);
        if (cost === null) break;
        if (before[k - 1][p] + cost < before[k][j]) {
          before[k][j] = before[k - 1][p] + cost;
          parent[k][j] = p;
        }
      }
    }
  }
  for (let k = N; k >= 1; k--) {
    for (let p = k === 1 ? 0 : k - 1; p <= (k === 1 ? 0 : M - 1 - (N - k + 1)); p++) {
      if (!allowed(k - 1, p)) continue;
      for (let j = p + 1; j <= M - 1; j++) {
        const cost = segmentCost(k, p, j);
        if (cost === null) break;
        if (after[k][j] + cost < after[k - 1][p]) after[k - 1][p] = after[k][j] + cost;
      }
    }
  }

  // Backtrack optimal split points
  const splitWins = new Array(N + 1).fill(0);
  const doubts: CutDoubt[] = [];
  const solved = before[N][M - 1] < INF;
  let worstMiss = 0;
  if (!solved) {
    // Safe proportional fallback if DP had no valid path
    let cum = 0;
    for (let i = 0; i <= N; i++) {
      splitWins[i] = i === 0 ? 0 : i === N ? numWins : activeStartWin + Math.round(cum * activeSpanWins);
      if (i < N) cum += estRatios[i];
    }
  } else {
    let node = M - 1;
    for (let k = N; k >= 2; k--) {
      node = parent[k][node];
      splitWins[k - 1] = nodes[node].win;
      const best = before[k - 1][node] + after[k - 1][node];
      let rivalCost = INF;
      for (let j = 0; j < M; j++) {
        const cost = before[k - 1][j] + after[k - 1][j];
        if (j !== node && cost < rivalCost) rivalCost = cost;
      }
      doubts.push({ cut: k - 1, sample: nodes[node].win * winSize, margin: rivalCost - best });
    }
    for (let k = 1; k <= N; k++) {
      const voiced = voicedUpTo[k === N ? numWins : splitWins[k]] - voicedUpTo[splitWins[k - 1]];
      const expected = syllables[k - 1] * winsPerSyllable;
      worstMiss = Math.max(worstMiss, Math.abs(voiced - expected) / (0.12 * expected + 0.3 / 0.02));
    }
  }
  splitWins[N] = numWins;

  return {
    splitSamples: splitWins.map((w, i) => (i === N ? data.length : w * winSize)),
    silencePointsSamples,
    pauses: nodes.slice(1, -1).map((n, i) => ({
      sample: n.win * winSize,
      wordsBefore: voicedUpTo[n.win] / winsPerSyllable,
      costOfCut: (cut: number) => before[cut][i + 1] + after[cut][i + 1],
    })),
    doubts,
    worstMiss,
    reliable: solved && !padded,
  };
}

/**
 * Rescales a scene's duration_sec, actor motions, camera keyframes, and SFX timestamps
 * proportionally so the entire 2-beat choreography & camera motion fits the uploaded voice audio.
 */
export function rescaleSceneToVoiceDuration(
  scene: DirectorSceneScript,
  actualAudioSec: number
): DirectorSceneScript {
  const oldDuration = Math.max(0.5, Number(scene.duration_sec) || 6);
  const rawNewDuration = Math.max(2.0, actualAudioSec + VOICE_LEAD_IN_SEC + VOICE_LEAD_OUT_SEC);
  // Quantize to exact 30fps frame boundary to eliminate video/audio frame drift
  const newDuration = Math.round(rawNewDuration * 30) / 30;
  const ratio = newDuration / oldDuration;

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const rescaleTransition = (sec: number) => round2(Math.min(2.0, Math.max(0.2, sec * ratio)));

  /** Lấy nét và rung máy cũng phải dời theo, nếu không sẽ lệch khỏi câu đọc và tiếng động */
  const rescaleOperatorTimes = (shot: CameraOperatorOptions): CameraOperatorOptions => {
    const { focus, shakeAtSec, shakeDurationSec } = shot;
    const newShakeAt = shakeAtSec !== undefined ? round2(Math.min(newDuration - 0.1, shakeAtSec * ratio)) : undefined;
    return {
      ...(focus
        ? {
            focus: {
              ...focus,
              ...(focus.shiftAtSec !== undefined ? { shiftAtSec: round2(Math.min(newDuration, focus.shiftAtSec * ratio)) } : {}),
              ...(focus.shiftDurationSec !== undefined ? { shiftDurationSec: rescaleTransition(focus.shiftDurationSec) } : {}),
            },
          }
        : {}),
      ...(newShakeAt !== undefined ? { shakeAtSec: newShakeAt } : {}),
      // Một cú rung dài bao nhiêu là do tiếng động gây ra nó, nên giữ nguyên độ dài như SFX
      ...(shakeDurationSec !== undefined
        ? { shakeDurationSec: round2(Math.min(shakeDurationSec, Math.max(0.2, newDuration - (newShakeAt ?? 0)))) }
        : {}),
    };
  };
  const rescaleCameraMotion = (motion: CameraMotionConfig): CameraMotionConfig => ({
    ...motion,
    ...(motion.startTimeSec !== undefined ? { startTimeSec: round2(motion.startTimeSec * ratio) } : {}),
    ...(motion.endTimeSec !== undefined ? { endTimeSec: round2(motion.across ? motion.endTimeSec * ratio : Math.min(newDuration, motion.endTimeSec * ratio)) } : {}),
  });

  /** Động tác và sự kiện dời theo lời đọc. Một cú giật mình dài bao lâu là do cơ thể, nên chỉ kéo dãn động tác trên 2 giây */
  const rescaleBeats = <T extends { atSec: number; lastsSec?: number }>(beats: T[]): T[] =>
    beats.map((b) => ({
      ...b,
      atSec: round2(Math.min(newDuration - 0.1, b.atSec * ratio)),
      ...(b.lastsSec !== undefined ? { lastsSec: b.lastsSec > 2 ? round2(b.lastsSec * ratio) : b.lastsSec } : {}),
    }));

  const rescaledActors = (scene.actors || []).map((scriptedActor) => {
    const actor = {
      ...scriptedActor,
      ...(scriptedActor.actions ? { actions: rescaleBeats(scriptedActor.actions) } : {}),
      ...(scriptedActor.speaks ? { speaks: scriptedActor.speaks.map((l) => ({ atSec: round2(l.atSec * ratio), lastsSec: round2(l.lastsSec * ratio) })) } : {}),
    };
    if (!actor.motion) return actor;
    const mStart = round2(Math.max(0, (actor.motion.startTimeSec ?? 0.2) * ratio));
    const rawEnd = round2((actor.motion.endTimeSec ?? Math.max(0.5, oldDuration - 1.5)) * ratio);
    // Đang đi cho tới hết cảnh (rượt đuổi, đi ra khỏi khung) thì cứ đi tiếp, không khựng lại giữa đường.
    const movesUntilCut = (actor.motion.endTimeSec ?? 0) >= oldDuration - 0.35;
    // Còn lại: đi tới nơi rồi mới diễn, nên chừa ít nhất 1.2s cho tư thế ở điểm đến
    const maxEnd = movesUntilCut ? newDuration : newDuration > 2.2 ? newDuration - 1.2 : newDuration - 0.3;
    const mEnd = round2(Math.max(mStart + 0.25, Math.min(maxEnd, rawEnd)));
    return {
      ...actor,
      motion: {
        ...actor.motion,
        startTimeSec: mStart,
        endTimeSec: mEnd,
      },
    };
  });

  const rescaledCamera = scene.camera
    ? {
        ...scene.camera,
        ...rescaleOperatorTimes(scene.camera),
        ...(scene.camera.motion ? { motion: rescaleCameraMotion(scene.camera.motion) } : {}),
        keyframes: scene.camera.keyframes?.map((kf) => ({
          ...kf,
          startTimeSec: round2(Math.min(newDuration - 0.2, Math.max(0, kf.startTimeSec * ratio))),
          ...(kf.transitionDurationSec !== undefined
            ? { transitionDurationSec: rescaleTransition(kf.transitionDurationSec) }
            : {}),
          ...rescaleOperatorTimes(kf),
          ...(kf.motion ? { motion: rescaleCameraMotion(kf.motion) } : {}),
        })),
      }
    : undefined;

  const rescaledAudio = scene.audio
    ? {
        ...scene.audio,
        sfx: scene.audio.sfx?.map((cue) => {
          const scaledAt = round2(Math.min(newDuration - 0.1, Math.max(0, cue.atTimeSec * ratio)));
          return {
            ...cue,
            atTimeSec: scaledAt,
            ...(cue.durationSec !== undefined
              ? { durationSec: round2(Math.min(cue.durationSec, Math.max(0.2, newDuration - scaledAt))) }
              : {}),
          };
        }),
      }
    : undefined;

  return {
    ...scene,
    duration_sec: newDuration,
    actors: rescaledActors,
    ...(scene.events ? { events: rescaleBeats(scene.events) } : {}),
    ...(scene.notes ? { notes: rescaleBeats(scene.notes) } : {}),
    ...(scene.car?.events ? { car: { ...scene.car, events: rescaleBeats(scene.car.events) } } : {}),
    ...(rescaledCamera ? { camera: rescaledCamera } : {}),
    ...(rescaledAudio ? { audio: rescaledAudio } : {}),
  };
}
