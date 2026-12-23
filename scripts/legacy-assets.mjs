/**
 * Cập nhật danh sách asset bản cũ trong director_assets/GEMINI_DIRECTOR_ASSETS_03.md từ chính mã nguồn,
 * để vẽ xong món nào thì món đó tự rời danh sách. Chạy trong `npm run build`, hoặc riêng: npm run assets:legacy
 */
import { readFileSync, writeFileSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");

/** Phần mã nằm giữa `head` và dấu đóng của khối đó */
const block = (code, head, end) => {
  const start = code.indexOf(head);
  const stop = code.indexOf(end, start);
  if (start < 0 || stop < 0) throw new Error(`Không tìm thấy "${head}". Sửa lại scripts/legacy-assets.mjs cho khớp mã nguồn.`);
  return code.slice(start + head.length, stop);
};
const quoted = (text) => [...text.matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]);
const keys = (text) => new Set([...text.matchAll(/^ {2}([a-z0-9_]+):/gm)].map((m) => m[1]));

const router = read("src/engine/layoutRouter.ts");
const drawn = read("src/engine/silhouette/SilhouetteAssets.tsx");
const structures = quoted(block(router, "const VALID_STRUCTURES: StructureId[] = [", "];"));
const details = quoted(block(router, "const VALID_DETAILS: DetailId[] = [", "];"));
const newStructures = keys(block(drawn, "const STRUCTURES: Partial<Record<StructureId, Draw>> = {", "\n};"));
const newDetails = keys(block(drawn, "const DETAILS: Partial<Record<DetailId, Draw>> = {", "\n};"));
const lightTouch = new Set(quoted(block(drawn, "const LIGHT_TOUCH: ReadonlySet<DetailId> = new Set<DetailId>([", "]);")));

const oldStructures = structures.filter((id) => !newStructures.has(id));
const oldDetails = details.filter((id) => !newDetails.has(id));
const list = (ids) => ids.map((id) => `\`${id}\``).join(", ") || "không còn món nào";
const body = [
  `**Công trình bản cũ (${oldStructures.length}):** ${list(oldStructures)}.`,
  `**Đạo cụ bản cũ (${oldDetails.filter((id) => !lightTouch.has(id)).length}):** ${list(oldDetails.filter((id) => !lightTouch.has(id)))}.`,
  `**Bóng mờ và vật phát sáng (${oldDetails.filter((id) => lightTouch.has(id)).length}), không tính là bản cũ, dùng thoải mái:** ${list(oldDetails.filter((id) => lightTouch.has(id)))}.`,
].join("\n\n");

const DOC = "director_assets/GEMINI_DIRECTOR_ASSETS_03.md";
const START = "<!-- ban-cu:start (tự sinh bởi npm run build, đừng sửa tay) -->";
const END = "<!-- ban-cu:end -->";
const doc = read(DOC);
const eol = doc.includes("\r\n") ? "\r\n" : "\n";
const from = doc.indexOf(START);
const to = doc.indexOf(END);
if (from < 0 || to < from) throw new Error(`Thiếu cặp mốc ban-cu trong ${DOC}.`);
const next = doc.slice(0, from + START.length) + `\n${body}\n`.replaceAll("\n", eol) + doc.slice(to);
if (next !== doc) writeFileSync(at(DOC), next);
console.log(`Asset bản cũ: ${oldStructures.length} công trình, ${oldDetails.length} đạo cụ${next === doc ? "" : " (đã cập nhật file 03)"}`);
