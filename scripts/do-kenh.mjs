// Dò xem trên YouTube đã có ai làm một chuyện chưa. Chỉ đọc trang tìm kiếm công khai, không cần khoá API.
//
// node scripts/do-kenh.mjs --ten "Tàu Batavia" --loc "batavia|cornelisz" --vi "tàu Batavia 1629" --vi "..." --en "Batavia shipwreck 1629"
//   --ten  tên chuyện, để in ra
//   --loc  các chữ nhận ra đúng chuyện, cách nhau bằng dấu |
//   --vi   một từ khoá tiếng Việt (ghi nhiều lần)
//   --en   một từ khoá tiếng Anh, để đo sức hút (ghi nhiều lần)
//   --json in ra JSON thay vì bảng
import { pathToFileURL } from "node:url";

const VIET = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const HEADERS = { "accept-language": "vi-VN,vi;q=0.9", "user-agent": "Mozilla/5.0", cookie: "SOCS=CAI" };
const LANES = 6;

export const plain = (text) => (text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/** "7.440 lượt xem", "1,2 Tr lượt xem", "43 N lượt xem", "1,234 views", "1.2M views" */
export const viewsOf = (text) => {
  const m = (text ?? "").trim().match(/^([\d.,]+)\s*(N|K|Tr|M|T|B)?(?=\s|$)/i);
  if (!m) return 0;
  if (!m[2]) return Number(m[1].replace(/[.,]/g, ""));
  const unit = { n: 1e3, k: 1e3, tr: 1e6, m: 1e6, t: 1e9, b: 1e9 }[m[2].toLowerCase()];
  return Math.round(Number(m[1].replace(",", ".")) * unit);
};

export const secondsOf = (length) => (length ?? "").split(":").reduce((sum, part) => sum * 60 + Number(part), 0) || 0;

export const parseResults = (html) => {
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return null;
  const out = [];
  const join = (x) => x?.runs?.map((r) => r.text).join("") ?? x?.simpleText ?? "";
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    const v = o.videoRenderer;
    if (v?.videoId) {
      out.push({
        id: v.videoId, title: join(v.title), channel: join(v.ownerText), views: viewsOf(join(v.viewCountText)),
        length: join(v.lengthText), ago: join(v.publishedTimeText),
        snippet: (v.detailedMetadataSnippets ?? []).map((s) => join(s.snippetText)).join(" "),
      });
    }
    for (const k in o) walk(o[k]);
  };
  walk(JSON.parse(m[1]));
  return out;
};

/** Mức đụng hàng, tính trên video tiếng Việt dài từ 3 phút. */
export const verdict = (videos) => {
  const long = videos.filter((v) => secondsOf(v.length) >= 180);
  const top = Math.max(0, ...long.map((v) => v.views));
  if (!long.length) return "TRỐNG";
  if (top >= 200_000 || long.length >= 10) return "ĐỤNG NẶNG";
  return top >= 20_000 ? "CÓ NGƯỜI LÀM" : "CÒN NHỎ";
};

/** Sức hút: lượt xem đứng giữa của 5 video nước ngoài nhiều lượt xem nhất. Dưới 5 phút và kênh nhạc tự động thì bỏ. */
export const demand = (videos) => {
  const top = videos.filter((v) => secondsOf(v.length) >= 300 && !/ - Topic$/.test(v.channel.trim())).map((v) => v.views).sort((a, b) => b - a).slice(0, 5);
  const mid = top[Math.floor(top.length / 2)] ?? 0;
  return { mid, top: top[0] ?? 0, level: mid >= 500_000 ? "MẠNH" : mid >= 50_000 ? "VỪA" : "YẾU" };
};

const pool = async (items, work) => {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(LANES, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await work(items[i]); }
  }));
  return out;
};
const get = (url) => fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });

const search = async ({ q, en }) => {
  const url = `https://www.youtube.com/results?${en ? "hl=en&gl=US" : "hl=vi&gl=VN"}&search_query=${encodeURIComponent(q)}`;
  for (let turn = 0; turn < 2; turn++) {
    try { const list = parseResults(await (await get(url)).text()); if (list) return { q, en, list }; } catch { /* thử lại một lần */ }
  }
  return { q, en, list: null };
};
// YouTube tự dịch tiêu đề theo ngôn ngữ người xem; oembed trả tiêu đề gốc.
const original = async (v) => {
  try { return { ...v, title: (await (await get(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v.id}`)).json()).title, sure: true }; }
  catch { return { ...v, sure: false }; }
};

export const scan = async ({ ten, loc, vi, en }) => {
  const words = loc.split("|").map((w) => plain(w.trim())).filter(Boolean);
  const hits = (text) => words.some((w) => plain(text).includes(w));
  const pages = await pool([...vi.map((q) => ({ q })), ...en.map((q) => ({ q, en: true }))], search);
  const failed = pages.filter((p) => !p.list).map((p) => p.q);
  const unique = new Map(pages.flatMap((p) => p.list ?? []).map((v) => [v.id, v]));
  const all = await pool([...unique.values()], original);
  const mine = all.filter((v) => hits(unique.get(v.id).title) || hits(v.title) || hits(v.snippet));
  const sort = (list) => list.sort((a, b) => b.views - a.views);
  const viet = sort(mine.filter((v) => VIET.test(v.title)));
  const foreign = sort(mine.filter((v) => !VIET.test(v.title)));
  const viFailed = vi.some((q) => failed.includes(q));
  return {
    ten, seen: all.length, failed, unsure: all.filter((v) => !v.sure).length, viet, foreign,
    verdict: viFailed && !viet.length ? "CHƯA RÕ" : verdict(viet),
    demand: en.length && !en.every((q) => failed.includes(q)) ? demand(foreign) : null,
  };
};

const table = (list) => ["| Lượt xem | Dài | Đăng | Kênh | Video |", "|---|---|---|---|---|",
  ...list.map((v) => `| ${v.views.toLocaleString("vi")} | ${v.length || "?"} | ${v.ago || "?"} | ${v.channel.trim().replace(/\|/g, "/")} | [${v.title.trim().replace(/\|/g, "/")}](https://www.youtube.com/watch?v=${v.id}) |`)].join("\n");

const main = async () => {
  const opt = { ten: "", loc: "", vi: [], en: [] };
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  for (let i = 0; i < args.length; i++) {
    const key = args[i].replace(/^--/, "");
    if (key === "vi" || key === "en") opt[key].push(args[++i]);
    else if (key === "ten" || key === "loc") opt[key] = args[++i];
  }
  if (!opt.loc || !opt.vi.length) { console.error('Thiếu --loc hoặc --vi. Ví dụ: node scripts/do-kenh.mjs --ten "Tàu Batavia" --loc "batavia" --vi "tàu Batavia 1629" --en "Batavia shipwreck"'); process.exit(1); }
  const r = await scan(opt);
  if (asJson) return console.log(JSON.stringify(r, null, 1));
  console.log(`## ${r.ten || r.loc}\n\nĐụng hàng: **${r.verdict}**. Sức hút nước ngoài: **${r.demand ? `${r.demand.level}** (giữa top 5: ${r.demand.mid.toLocaleString("vi")}, cao nhất: ${r.demand.top.toLocaleString("vi")} lượt xem)` : "chưa đo**"}.`);
  console.log(`Đã xem ${r.seen} video từ ${opt.vi.length + opt.en.length} từ khoá.${r.failed.length ? ` KHÔNG TẢI ĐƯỢC: ${r.failed.join("; ")}.` : ""}${r.unsure ? ` ${r.unsure} video chưa lấy được tiêu đề gốc.` : ""}\n`);
  console.log(`### Tiếng Việt (${r.viet.length})\n${r.viet.length ? table(r.viet.slice(0, 15)) : "Không thấy video nào."}\n`);
  if (opt.en.length) console.log(`### Nước ngoài (${r.foreign.length})\n${r.foreign.length ? table(r.foreign.slice(0, 10)) : "Không thấy video nào."}`);
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
