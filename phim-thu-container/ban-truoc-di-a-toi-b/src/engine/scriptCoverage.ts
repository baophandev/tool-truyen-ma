/** Dò lời kể trong các cảnh với kịch bản gốc: đã kể tới đâu, sót đoạn nào, cảnh nào sai chữ */

interface Word { text: string; start: number; end: number }

export interface SceneMatch {
  /** Vị trí từ đầu và sau từ cuối trong kịch bản. null khi cảnh không lời hoặc không tìm thấy trong kịch bản */
  range: [number, number] | null;
  /** Số chữ lệch so với kịch bản */
  edits: number;
}
export interface ScriptGap { text: string; words: number; afterScene: number }
export interface ScriptCoverage {
  totalWords: number;
  /** Kể tới từ thứ mấy của kịch bản */
  reachedWords: number;
  missing: ScriptGap[];
  /** Dòng ngắn không có dấu câu: thường là tiêu đề, tên hồi, không đọc thành tiếng */
  headings: string[];
  changed: Array<{ scene: number; script: string; dialogue: string }>;
  extra: Array<{ scene: number; dialogue: string }>;
  repeated: Array<{ scene: number; dialogue: string }>;
  /** 12 chữ cuối đã kể, và 12 chữ sẽ kể tiếp */
  lastWords: string;
  nextWords: string;
  matches: SceneMatch[];
}

export function wordsOf(text: string): Word[] {
  const out: Word[] = [];
  // Chuẩn hoá NFC trước để "à" gõ một phím hay hai phím đều như nhau
  for (const m of text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) out.push({ text: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
  return out;
}
export const plain = (text?: string) => wordsOf((text ?? "").normalize("NFC")).map((w) => w.text).join(" ");

/** Hai lời kể có phải cùng một câu không, cho phép lệch vài chữ */
export function sameWords(a?: string, b?: string): boolean {
  const x = plain(a).split(" ").filter(Boolean), y = plain(b).split(" ").filter(Boolean);
  if (!x.length || !y.length) return x.length === y.length;
  const left = new Map<string, number>();
  x.forEach((w) => left.set(w, (left.get(w) ?? 0) + 1));
  let hit = 0;
  y.forEach((w) => { const n = left.get(w) ?? 0; if (n > 0) { hit++; left.set(w, n - 1); } });
  return hit / Math.max(x.length, y.length) >= 0.6;
}

/** Tìm chỗ khớp nhất của `line` trong script[from, to). Mỗi chữ sai, thiếu, thừa tính 1 */
function locate(line: string[], script: Word[], from: number, to: number, gapCost: number): { start: number; end: number; edits: number } {
  const n = line.length;
  // cost[k]: k chữ đầu của câu đã khớp tới vị trí đang xét. begin[k]: chỗ bắt đầu của cách khớp đó
  let cost = Array.from({ length: n + 1 }, (_, k) => k);
  let begin = new Array<number>(n + 1).fill(from);
  let best = { start: from, end: from, edits: n, score: n as number };
  for (let j = from; j < to; j++) {
    const nextCost = new Array<number>(n + 1), nextBegin = new Array<number>(n + 1);
    nextCost[0] = 0;
    nextBegin[0] = j + 1;
    for (let k = 1; k <= n; k++) {
      let c = cost[k - 1] + (line[k - 1] === script[j].text ? 0 : 1), b = begin[k - 1];
      if (cost[k] + 1 < c) { c = cost[k] + 1; b = begin[k]; }
      if (nextCost[k - 1] + 1 < c) { c = nextCost[k - 1] + 1; b = nextBegin[k - 1]; }
      nextCost[k] = c;
      nextBegin[k] = b;
    }
    cost = nextCost;
    begin = nextBegin;
    const score = cost[n] + Math.min(2, (begin[n] - from) * gapCost);
    if (score < best.score) best = { start: begin[n], end: j + 1, edits: cost[n], score };
  }
  return best;
}

export function coverScript(scriptText: string, dialogues: string[]): ScriptCoverage {
  const text = scriptText.normalize("NFC");
  const script = wordsOf(text);
  const slice = (a: number, b: number) => (b > a ? text.slice(script[a].start, script[b - 1].end).replace(/\s+/g, " ").trim() : "");
  const covered = new Uint8Array(script.length);
  const matches: SceneMatch[] = [];
  const changed: ScriptCoverage["changed"] = [], extra: ScriptCoverage["extra"] = [], repeated: ScriptCoverage["repeated"] = [];
  const owner = new Int32Array(script.length).fill(-1);
  let cursor = 0;

  dialogues.forEach((raw, scene) => {
    const dialogue = (raw ?? "").normalize("NFC");
    const line = wordsOf(dialogue).map((w) => w.text);
    if (!line.length) { matches.push({ range: null, edits: 0 }); return; }
    const good = (m: { edits: number }) => m.edits <= Math.max(line.length <= 3 ? 0 : 1, line.length * 0.4);
    let found = locate(line, script, cursor, Math.min(script.length, cursor + 400), 0.05);
    // Không thấy ở quãng kế tiếp thì dò cả kịch bản. Câu quá ngắn thì chỗ nào cũng có, dò xa chỉ khớp nhầm
    if (!good(found) && line.length >= 4) found = locate(line, script, 0, script.length, 0);
    if (!good(found)) { matches.push({ range: null, edits: line.length }); extra.push({ scene, dialogue }); return; }
    const { start, end, edits } = found;
    let fresh = 0;
    for (let k = start; k < end; k++) { if (!covered[k]) fresh++; covered[k] = 1; if (owner[k] < 0) owner[k] = scene; }
    if (fresh < (end - start) / 2) repeated.push({ scene, dialogue });
    if (edits > 0) changed.push({ scene, script: slice(start, end), dialogue });
    matches.push({ range: [start, end], edits });
    cursor = Math.max(cursor, end);
  });

  const missing: ScriptGap[] = [], headings: string[] = [];
  for (let k = 0; k < cursor; ) {
    if (covered[k]) { k++; continue; }
    let e = k;
    while (e < cursor && !covered[e]) e++;
    // Tách từng dòng: tiêu đề đứng riêng một dòng và không có dấu câu ở cuối
    const afterScene = k > 0 ? owner[k - 1] : -1;
    let from = k;
    const flush = (a: number, b: number) => { if (b > a) missing.push({ text: slice(a, b), words: b - a, afterScene }); };
    for (let a = k; a < e; ) {
      let b = a + 1;
      while (b < e && !text.slice(script[b - 1].end, script[b].start).includes("\n")) b++;
      const lineStart = a === 0 || text.slice(script[a - 1].end, script[a].start).includes("\n");
      const tail = b < script.length ? text.slice(script[b - 1].end, script[b].start) : "";
      const lineEnd = b >= script.length || tail.includes("\n");
      if (lineStart && lineEnd && b - a <= 12 && !/[.!?…,;"”]/.test(tail.split("\n")[0])) { flush(from, a); headings.push(slice(a, b)); from = b; }
      a = b;
    }
    flush(from, e);
    k = e;
  }

  return {
    totalWords: script.length, reachedWords: cursor, missing, headings, changed, extra, repeated,
    lastWords: slice(Math.max(0, cursor - 12), cursor), nextWords: slice(cursor, Math.min(script.length, cursor + 12)), matches,
  };
}
