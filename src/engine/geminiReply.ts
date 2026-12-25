/**
 * Đọc JSON trong câu trả lời của Gemini. Nhận cả câu trả lời có lời dẫn, nhiều khối, nhiều lượt dán liền nhau,
 * và sửa các lỗi Gemini hay mắc: dấu phẩy thừa hoặc thiếu, chú thích, ngoặc kép trong lời thoại, bị ngắt giữa chừng.
 */
export interface GeminiReply {
  values: unknown[];
  /** Có chỗ phải tự sửa cú pháp */
  repaired: boolean;
  /** Các khối { } chưa viết xong thì bị ngắt */
  cut: WeakSet<object>;
  wasCut: boolean;
}

const KEY_AHEAD = /^"[^"\n]{1,60}"\s*:/;

export function readGeminiReply(input: string): GeminiReply {
  const text = input.replace(/\uFEFF|\u200B/g, "");
  const reply: GeminiReply = { values: [], repaired: false, cut: new WeakSet(), wasCut: false };
  let i = 0;
  /** Hết khối mã là hết JSON, dù JSON chưa đóng ngoặc */
  let end = text.length;

  const skip = () => {
    for (;;) {
      while (i < end && /\s/.test(text[i])) i++;
      if (text.startsWith("//", i)) { while (i < end && text[i] !== "\n") i++; reply.repaired = true; }
      else if (text.startsWith("/*", i)) { const e = text.indexOf("*/", i); i = e < 0 || e + 2 > end ? end : e + 2; reply.repaired = true; }
      else return;
    }
  };

  /** Dấu ngoặc kép tại `at` có thật sự đóng chuỗi không, hay chỉ là ngoặc kép trong lời thoại */
  const closesString = (at: number, where: "key" | "object" | "array") => {
    const rest = text.slice(at + 1, Math.min(end, at + 200));
    const next = rest.trimStart();
    if (!next) return true;
    if (where === "key") return next[0] === ":";
    if (next[0] === "}" || next[0] === "]") return true;
    if (next[0] === ",") {
      const after = next.slice(1).trimStart();
      if (!after || after[0] === "}" || after[0] === "]" || after.startsWith("//") || after.startsWith("/*")) return true;
      return where === "object" ? KEY_AHEAD.test(after) : /^["{[\d\-tfn]/.test(after);
    }
    if (next.startsWith("//") || next.startsWith("/*")) return true;
    // Quên dấu phẩy ở cuối dòng
    return /^\s*\n/.test(rest) && (where === "object" ? KEY_AHEAD.test(next) : next[0] === '"');
  };

  const readString = (where: "key" | "object" | "array"): { value: string; closed: boolean } => {
    let out = "";
    i++;
    while (i < end) {
      const c = text[i];
      if (c === "\\" && i + 1 < end) {
        const n = text[i + 1];
        if (n === "u" && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) { out += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16)); i += 6; continue; }
        const plain: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", '"': '"', "\\": "\\", "/": "/" };
        if (!(n in plain)) reply.repaired = true;
        out += plain[n] ?? n;
        i += 2;
        continue;
      }
      if (c === '"') {
        if (closesString(i, where)) { i++; return { value: out, closed: true }; }
        reply.repaired = true;
      }
      if (c === "\n") reply.repaired = true;
      out += c;
      i++;
    }
    return { value: out, closed: false };
  };

  const STOP = Symbol("hết chữ");
  const readValue = (where: "object" | "array"): unknown => {
    skip();
    if (i >= end) return STOP;
    const c = text[i];
    if (c === "{") {
      const obj: Record<string, unknown> = {};
      i++;
      for (;;) {
        skip();
        if (i >= end) { reply.cut.add(obj); reply.wasCut = true; return obj; }
        if (text[i] === "}") { i++; return obj; }
        if (text[i] === ",") { i++; skip(); if (text[i] === "}" || text[i] === ",") reply.repaired = true; continue; }
        if (text[i] !== '"') throw new Error(at("chờ tên trường trong ngoặc kép"));
        const key = readString("key");
        skip();
        if (!key.closed || i >= end) { reply.cut.add(obj); reply.wasCut = true; return obj; }
        if (text[i] !== ":") throw new Error(at("thiếu dấu hai chấm"));
        i++;
        const value = readValue("object");
        if (value === STOP) { reply.cut.add(obj); reply.wasCut = true; return obj; }
        Object.defineProperty(obj, key.value, { value, enumerable: true, writable: true, configurable: true });
        skip();
        if (i < end && text[i] !== "," && text[i] !== "}") {
          if (text[i] !== '"') throw new Error(at("thiếu dấu phẩy"));
          reply.repaired = true;
        }
      }
    }
    if (c === "[") {
      const arr: unknown[] = [];
      i++;
      for (;;) {
        skip();
        if (i >= end) { reply.wasCut = true; return arr; }
        if (text[i] === "]") { i++; return arr; }
        if (text[i] === ",") { i++; skip(); if (text[i] === "]" || text[i] === ",") reply.repaired = true; continue; }
        const value = readValue("array");
        if (value === STOP) { reply.wasCut = true; return arr; }
        arr.push(value);
        skip();
        if (i < end && text[i] !== "," && text[i] !== "]") {
          if (!/["{[]/.test(text[i])) throw new Error(at("thiếu dấu phẩy"));
          reply.repaired = true;
        }
      }
    }
    if (c === '"') {
      const s = readString(where);
      return s.closed ? s.value : STOP;
    }
    const word = /^[^\s,\]}:"]+/.exec(text.slice(i, Math.min(end, i + 60)))?.[0] ?? "";
    if (i + word.length >= end) { i = end; return STOP; }
    i += word.length;
    if (word === "true") return true;
    if (word === "false") return false;
    if (word === "null") return null;
    if (word === "undefined" || word === "NaN") { reply.repaired = true; return null; }
    const num = Number(word);
    if (!word || Number.isNaN(num)) throw new Error(at(`không hiểu "${word || text[i]}"`));
    return num;
  };

  const at = (why: string) => {
    const before = text.slice(0, i);
    return `Dòng ${before.split("\n").length}: ${why}, gần chỗ "${text.slice(Math.max(0, i - 25), i + 25).replace(/\s+/g, " ").trim()}"`;
  };

  let failure: Error | null = null;
  while (i < text.length) {
    const start = text.slice(i).search(/\[\s*[{\]]|\{\s*["}]/);
    if (start < 0) break;
    i += start;
    const fence = text.indexOf("```", i);
    end = fence < 0 ? text.length : fence;
    const from = i;
    try {
      const value = readValue("array");
      if (value !== STOP) reply.values.push(value);
    } catch (err) {
      failure ??= err as Error;
      // Khối hỏng thì bỏ qua cả khối, đừng moi các mảnh con bên trong ra làm cảnh
      i = Math.max(end, from + 1);
    }
  }
  if (failure) throw failure;
  return reply;
}

const looksLikeScene = (s: any) => Boolean(s && typeof s === "object" && !Array.isArray(s) && (s.actors || s.environment_items || s.theme || s.scene_id));
/** Mọi cảnh trong câu trả lời, gộp các khối theo đúng thứ tự */
export const rawScenesOf = (values: unknown[]): any[] =>
  values.flatMap((v: any) => (Array.isArray(v) ? v : Array.isArray(v?.scenes) ? v.scenes : Array.isArray(v?.sceneScripts) ? v.sceneScripts : [v])).filter(looksLikeScene);
