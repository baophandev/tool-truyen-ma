import { wordTimes } from "./speechTiming";
import type { ActorConfig, DirectorSceneScript } from "./types";

/**
 * LỜI KỂ ĐANG NÓI VỀ AI
 * Tìm người được gọi tên trong lời kể, ai là người làm một việc, và ai đang nói câu thoại nào.
 * Mọi câu trả lời đều kèm `sure`: không chắc thì nơi gọi phải để yên, đừng đoán bừa.
 */

export type SpokenWord = ReturnType<typeof wordTimes>[number];
export interface Mention {
  /** Chữ đầu và chữ ngay sau tên gọi */
  from: number;
  to: number;
  actor: ActorConfig;
  /** Chỉ gọi bằng ông, bà, anh, cô: suy ra từ giới tính */
  pronoun?: boolean;
  /** Có nhiều người hợp với chữ đó, tạm lấy người vừa nhắc tới */
  guess?: boolean;
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const lower = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "");
/** Chữ xưng hô, không đủ để biết là ai */
const TITLES = new Set(["anh", "chi", "co", "ong", "ba", "han", "no", "cau", "ho", "toi", "em", "bac", "chu", "di", "thim", "ga", "nguoi", "ca", "hai", "thang", "lao", "mu", "chang", "nang", "me", "cha", "ma"]);
const HE = ["ông", "anh", "hắn", "cậu", "gã", "chàng", "lão", "ba", "cha", "thằng"];
const SHE = ["bà", "cô", "chị", "nàng", "ả", "thị", "mụ", "má", "mẹ"];
/** "ba", "hai" còn là số đếm: "ba tiếng gõ", "hai người" */
const COUNTED = new Set(["tiếng", "ngày", "đêm", "giờ", "phút", "giây", "năm", "tháng", "tuần", "người", "cái", "con", "chiếc", "lần", "đứa", "tầng", "bước", "nén", "cây", "căn", "mươi", "trăm", "chục", "ngàn", "nghìn", "triệu", "số", "góc", "phía", "bên", "chữ", "hồi", "câu", "bóng", "bàn", "tay", "mắt", "nhà", "tấm", "tờ", "bức", "ly", "chén", "chìa", "hàng", "dãy", "ô", "cha", "mẹ", "má", "chị", "anh", "ông", "bà", "vợ", "đầu", "mét", "cây"]);
/** Mã những con ma có sẵn ở Mẫu cảnh ma. Mã tả hình dáng chứ không phải tên, và lời kể không biết tới chúng */
export const STOCK_GHOSTS: readonly string[] = ["ma_bay", "ma_mat_sang", "ma_toc_dai", "ma_khong_mat", "ma_tre_em", "ma_quy_den"];
/** Người ngoài cảnh, người chưa rõ là ai. Có mặt trong câu để việc của họ không bị gán cho người khác */
const SOMEONE_ELSE = { id: "~ngoài cảnh", base: "ghost_wraith", pose: "pose_lying_down", slot: "center", facing: "left", face: "face_calm", idle: "still" } as ActorConfig;
const genderOf = (a: ActorConfig): "he" | "she" | undefined => {
  const title = lower((a.name ?? "").split(" ")[0]);
  return SHE.includes(title) || a.base === "female_adult" ? "she" : HE.includes(title) || a.base === "male_adult" ? "he" : undefined;
};
const isCapital = (raw: string) => /^["“'‘(]*\p{Lu}/u.test(raw);
export const endsSentence = (raw: string) => /[.?!…]["”')]*$/.test(raw);
const endsClause = (raw: string) => /[,;:.?!…]["”')]*$/.test(raw);

/** "Linh (Cô giúp việc)" có ba cách gọi: Linh, cô giúp việc, giúp việc */
function callsOf(a: ActorConfig): { words: string[]; proper: boolean; exact: boolean }[] {
  const out: { words: string[]; proper: boolean; exact: boolean }[] = [];
  for (const part of (a.name ?? "").split(/[(),/|–—-]+/)) {
    const raw = part.trim().split(/\s+/).filter(Boolean);
    if (!raw.length) continue;
    const words = raw.map(lower);
    const own = raw.filter((w, i) => isCapital(w) && i > 0 && !TITLES.has(plain(w)));
    if (words.length > 1) out.push({ words, proper: false, exact: true });
    // Trong nhà chỉ gọi "ba", "má"
    if (words.length === 1 && TITLES.has(plain(words[0]))) out.push({ words, proper: false, exact: true });
    // "Bảo vệ Tín": phần đứng trước tên riêng cũng là một cách gọi
    const role = own.length ? words.slice(0, raw.indexOf(own[0])) : [];
    if (role.length > 1 && !role.some((w) => TITLES.has(plain(w)))) out.push({ words: role, proper: false, exact: true });
    // Cụm chỉ nghề nghiệp hay vai vế, bỏ chữ xưng hô đứng đầu
    if (!own.length && words.length > 2 && TITLES.has(plain(words[0]))) out.push({ words: words.slice(1), proper: false, exact: true });
    raw.forEach((w, i) => { if (isCapital(w) && !TITLES.has(plain(w)) && (own.includes(w) || (i === 0 && raw.length === 1))) out.push({ words: [lower(w)], proper: true, exact: true }); });
  }
  // Mã nhân vật không có dấu, nên chỉ tin khi chữ trong lời kể viết hoa
  // Chữ thường trong tên tả ("Ma nữ mắt sáng", mã ma_mat_sang) không phải tên riêng: "Sáng hôm sau" không gọi con ma đó
  const common = new Set((a.name ?? "").split(/[\s(),/|–—-]+/).filter((w) => w && !isCapital(w)).map(plain));
  if (!STOCK_GHOSTS.includes(a.id)) for (const w of a.id.replace(/^(char|nv|actor)_/, "").split("_")) if (!common.has(w) && w.length > 1 && !TITLES.has(plain(w)) && !/^\d+$/.test(w)) out.push({ words: [plain(w)], proper: true, exact: false });
  return out.sort((p, q) => q.words.length - p.words.length);
}

/** Chữ nào nằm trong ngoặc kép */
export function quotedWords(words: SpokenWord[]): boolean[] {
  let quoted = false;
  return words.map((w) => {
    if (/^["“'‘]/.test(w.raw)) quoted = true;
    const now = quoted;
    if (/["”'’][.,!?…]*$/.test(w.raw)) quoted = false;
    return now;
  });
}

/** Mọi chỗ gọi tới một người trong cảnh, theo thứ tự trong lời kể */
export function mentionsIn(words: SpokenWord[], scene: Pick<DirectorSceneScript, "actors" | "narrator_id">): Mention[] {
  const { actors, narrator_id } = scene;
  const quoted = quotedWords(words);
  const awake = actors.filter((a) => a.idle !== "still" && !/lying|hanging/.test(a.pose));
  /** Biết ai kể thì "tôi" là người đó, dù không có mặt. Chưa biết mà cảnh đông người thì không đoán */
  const teller = narrator_id ? actors.find((a) => a.id === narrator_id) ?? SOMEONE_ELSE : awake.length === 1 ? awake[0] : SOMEONE_ELSE;
  const calls = actors.map((a) => ({ a, list: callsOf(a) }));
  const out: Mention[] = [];
  for (let i = 0; i < words.length; ) {
    if (words[i].word === "tôi" && !quoted[i]) {
      out.push({ from: i, to: i + 1, actor: teller });
      i++;
      continue;
    }
    const count = ["ba", "hai"].includes(words[i].word) && (COUNTED.has(words[i + 1]?.word) || ["thứ", "tháng", "số", "mười", "mươi", "lúc"].includes(words[i - 1]?.word));
    const hits = count ? [] : calls.flatMap(({ a, list }) => {
      const hit = list.find((c) => c.words.every((w, k) => words[i + k] && (c.exact ? words[i + k].word === w : plain(words[i + k].word) === w) && (!c.proper || isCapital(words[i + k].raw))));
      return hit ? [{ a, n: hit.words.length }] : [];
    }).sort((p, q) => q.n - p.n);
    if (hits.length && (hits.length === 1 || hits[0].n > hits[1].n)) {
      // Chữ xưng hô ngay trước tên thuộc về cùng một cách gọi: "ông Hoàng"
      const from = i > 0 && TITLES.has(plain(words[i - 1].word)) && !endsClause(words[i - 1].raw) && out.at(-1)?.to !== i ? i - 1 : i;
      out.push({ from, to: i + hits[0].n, actor: hits[0].a });
      i += hits[0].n;
      continue;
    }
    // "Ông quay sang": cả cảnh chỉ có một người đàn ông đang cử động thì đó là người ấy
    const starts = i === 0 || endsClause(words[i - 1].raw);
    const she = SHE.includes(words[i].word);
    if (starts && (she || HE.includes(words[i].word)) && !isCapital(words[i + 1]?.raw ?? "")) {
      // Người chưa rõ nam nữ cũng có thể là người đó, nên có họ thì chưa chắc
      const same = awake.filter((a) => genderOf(a) !== (she ? "he" : "she"));
      const all = calls.some((c) => c.list.some((k) => k.exact && k.words[0] === words[i].word && k.words.length > 1 && k.words.every((w, n) => words[i + n]?.word === w)));
      const recent = out.at(-1)?.actor;
      if (!all && same.length === 1) out.push({ from: i, to: i + 1, actor: same[0], pronoun: true });
      else if (!all && recent && same.includes(recent)) out.push({ from: i, to: i + 1, actor: recent, pronoun: true, guess: true });
    } else if (starts && awake.length > 1 && (["người", "kẻ", "ai"].includes(words[i].word) || (["cái", "một", "có"].includes(words[i].word) && ["bóng", "người", "ai", "kẻ"].includes(words[i + 1]?.word)))) {
      out.push({ from: i, to: i + 1, actor: SOMEONE_ELSE });
    }
    i++;
  }
  return out;
}

const sentenceStart = (words: SpokenWord[], i: number) => { let k = i; while (k > 0 && !endsSentence(words[k - 1].raw)) k--; return k; };
/** Mấy chữ này nối sang việc tiếp theo của chủ ngữ cũ */
const CARRY_ON = ["rồi", "và", "để", "nhưng", "mà", "liền", "thì", "nên", "vừa", "của"];
/** Sau mấy chữ này, người được nhắc mới là người làm việc kế tiếp: "nhìn cô giúp việc đang run rẩy" */
const PASSES_ON = ["nhìn", "thấy", "bảo", "sai", "kéo", "đỡ", "dìu", "sang", "phía", "về", "khiến", "làm", "tiếng", "giọng", "nghe"];

/** Ai làm việc ở chữ thứ `i`. Không có ai được gọi tên trong câu thì trả về undefined */
export function doerAt(words: SpokenWord[], mentions: Mention[], i: number): { actor: ActorConfig; sure: boolean } | undefined {
  const from = sentenceStart(words, i);
  const before = mentions.filter((m) => m.from >= from && m.to <= i);
  if (!before.length) return undefined;
  const last = before[before.length - 1];
  const between = words.slice(last.to, i);
  if (!last.pronoun && between.length <= 2 && !endsClause(words[last.to - 1].raw) && !between.some((w) => endsClause(w.raw) || CARRY_ON.includes(w.word))) {
    const ahead = words.slice(Math.max(from, last.from - 3), last.from).some((w) => PASSES_ON.includes(w.word));
    if (between.some((w) => w.word === "đang") || ahead || before.length === 1) return { actor: last.actor, sure: true };
  }
  const first = before[0];
  return { actor: first.actor, sure: !before.some((m) => m.guess) && new Set(before.map((m) => m.actor.id)).size === 1 && first.from - from <= 3 };
}

export interface Line {
  /** Giây bắt đầu và kết thúc câu thoại */
  from: number;
  to: number;
  text: string;
  speaker?: ActorConfig;
  /** Lời kể nói thẳng ai nói. Không thì `speaker` chỉ là người có vẻ hợp nhất */
  sure: boolean;
}
const SAYS = ["hỏi", "nói", "đáp", "lắp", "thì", "thầm", "quát", "hét", "gằn", "thốt", "kêu", "gọi", "trả", "bảo", "gầm", "rít", "lẩm", "cất", "ngập", "la", "rên"];
/** Vừa nói xong thì làm việc này. Câu trước lại nói về người khác thì chưa chắc */
const ACTS = ["run", "khẽ", "nức", "ôm", "cười", "thở", "nhíu", "nghẹn", "hất", "bật", "cau"];
/** Câu trong ngoặc là ý nghĩ hoặc chữ viết, không ai mở miệng */
const SILENT = /(^| )(nghĩ|nhủ|ghi|viết|khắc|đề|in|dòng chữ|tấm bảng|tấm biển|tin nhắn|nhắn tin|điện thoại|radio|đài|loa|bộ đàm)( |$)/;

/** Từng câu thoại trong ngoặc kép và người nói câu đó */
export function linesOf(scene: DirectorSceneScript): Line[] {
  const duration = scene.duration_sec || 6;
  const words = wordTimes(scene.dialogue ?? "", duration);
  const quoted = quotedWords(words);
  const mentions = mentionsIn(words, scene);
  const spans: [number, number][] = [];
  for (let i = 0; i < words.length; i++) {
    if (!quoted[i]) continue;
    const from = i;
    while (i + 1 < words.length && quoted[i + 1] && !/["”][.,!?…]*$/.test(words[i].raw)) i++;
    spans.push([from, i]);
  }
  // Tên riêng, biệt danh trong ngoặc kép không phải câu thoại
  const around = (from: number, to: number) => words.slice(Math.max(0, from), to).filter((_, k) => !quoted[Math.max(0, from) + k]).map((w) => w.word).join(" ");
  const silent = (a: number, b: number) => (a > 0 && !quoted[a - 1] && SILENT.test(around(Math.max(sentenceStart(words, a - 1), a - 7), a))) || (/[,]["”][.,]?$/.test(words[b].raw) && /(^| )(nghĩ|nhủ)( |$)/.test(around(b + 1, b + 6)));
  return spans.filter(([a, b]) => !silent(a, b)).filter(([a, b]) => b - a >= 2 || /[.,?!…]["”][.,]?$/.test(words[b].raw)).map(([a, b]) => {
    const text = words.slice(a, b + 1).map((w) => w.raw).join(" ");
    // "Linh, tối nay..." là đang gọi Linh, nên người nói không phải Linh
    const called = mentions.filter((m) => m.from >= a && m.to <= b + 1 && m.from - a <= 1 && endsClause(words[m.to - 1].raw)).map((m) => m.actor.id);
    const next = words[b + 1] && !quoted[b + 1] ? mentions.find((m) => m.from - b <= 2 && m.from > b) : undefined;
    const follows = (list: string[]) => next && words[next.to] && !endsClause(words[next.to - 1].raw) && list.includes(words[next.to].word);
    const tail = { from: words[a].at, to: Math.min(duration, words[b + 1]?.at ?? words[b].at + 0.6), text };
    const after = next && !called.includes(next.actor.id) && next.actor !== SOMEONE_ELSE ? next.actor : undefined;
    if (after && follows(SAYS)) return { ...tail, speaker: after, sure: true };
    if (a > 0 && !quoted[a - 1]) {
      const start = sentenceStart(words, a - 1);
      const subject = mentions.find((m) => m.from >= start && m.to <= a);
      if (subject && subject.from - start <= 2 && subject.actor !== SOMEONE_ELSE && !called.includes(subject.actor.id)) {
        // "Má hỏi:" rồi mới mở ngoặc thì chắc. Chỉ kể việc rồi mở ngoặc thì có thể là người kia đáp
        if (/:$/.test(words[a - 1].raw)) return { ...tail, speaker: subject.actor, sure: !subject.guess };
        if (!after || after.id === subject.actor.id) return { ...tail, speaker: subject.actor, sure: false };
      }
      return { ...tail, sure: false };
    }
    return { ...tail, ...(after && follows(ACTS) ? { speaker: after } : {}), sure: false };
  });
}
