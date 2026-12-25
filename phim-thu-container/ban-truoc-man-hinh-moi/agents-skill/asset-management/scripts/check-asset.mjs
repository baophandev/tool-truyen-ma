/**
 * MÁY KIỂM ASSET BÓNG ĐEN
 * Chạy ở thư mục gốc dự án:  node .agents/skills/asset-management/scripts/check-asset.mjs <id> [<id> ...]
 * Kiểm ba thứ: mã đã khai đủ file chưa, hình có đúng luật phong cách không, và hình thật khi dựng ra (kích thước, chạm đất, nhìn từ sau lưng).
 * LỖI = phải sửa. NHẮC = mở bảng soi nhìn lại rồi tự quyết. Chỉ đọc, không sửa file nào.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
if (!existsSync(resolve(ROOT, "src/engine/silhouette/style.ts"))) {
  console.error("Hãy chạy lệnh này ở thư mục gốc của dự án (nơi có package.json).");
  process.exit(2);
}
const read = (p) => readFileSync(resolve(ROOT, p), "utf8").replaceAll("\r\n", "\n");
const S = "src/engine/silhouette/";
const F = {
  types: "src/engine/types.ts", router: "src/engine/layoutRouter.ts", rules: "src/engine/placementRules.ts", constants: "src/engine/constants.ts",
  editor: "src/components/EditorView.tsx", manifest: "public/asset_manifest.json", body: "src/engine/graphics/BodySocketItems.tsx", hand: "src/engine/graphics/HandheldItems.tsx",
  assets: `${S}SilhouetteAssets.tsx`, held: `${S}SilhouetteHeldItem.tsx`, character: `${S}SilhouetteCharacter.tsx`, skeleton: `${S}skeleton.ts`, wardrobe: `${S}wardrobe.ts`,
};
const KINDS = {
  StructureId: { name: "công trình", files: ["rules", "assets", "editor"] },
  DetailId: { name: "đạo cụ cảnh", files: ["rules", "assets"] },
  HeldItemId: { name: "đồ cầm tay", files: ["held", "hand"] },
  HeadItemId: { name: "đồ đội đầu", files: ["character", "body"] },
  ShoulderItemId: { name: "đồ trên vai", files: ["character", "body"] },
  LegItemId: { name: "đồ gắn chân", files: ["body"] },
  CostumeId: { name: "trang phục", files: ["wardrobe", "constants", "editor"] },
  CharacterPoseId: { name: "tư thế", files: ["skeleton", "editor"] },
  CharacterBaseId: { name: "dáng người", files: ["skeleton", "constants", "editor"] },
  CharacterFaceId: { name: "nét mặt", files: ["editor"] },
};

const ids = process.argv.slice(2);
if (!ids.length) {
  console.error("Thiếu mã asset. Ví dụ: node .agents/skills/asset-management/scripts/check-asset.mjs structure_motorbike item_axe");
  process.exit(2);
}

/* ---------- 1. Đọc hình SVG đã dựng thành các đa giác ---------- */
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function transform(text = "") {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, op, raw] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b, c] = raw.split(/[\s,]+/).map(Number);
    if (op === "translate") m = mul(m, [1, 0, 0, 1, a, b || 0]);
    if (op === "scale") m = mul(m, [a, 0, 0, b ?? a, 0, 0]);
    if (op === "rotate") {
      const r = (a * Math.PI) / 180;
      const [x, y] = [b || 0, c || 0];
      m = mul(mul(mul(m, [1, 0, 0, 1, x, y]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -x, -y]);
    }
  }
  return m;
}
const ring = (cx, cy, rx, ry) => Array.from({ length: 24 }, (_, i) => [cx + Math.cos((i / 12) * Math.PI) * rx, cy + Math.sin((i / 12) * Math.PI) * ry]);
function flatten(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const out = [];
  let poly = [], x = 0, y = 0, cmd = "", i = 0, ctrl = null;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const [ox, oy] = rel ? [x, y] : [0, 0];
    const C = cmd.toUpperCase();
    const curve = (pts) => {
      const p = [[x, y], ...pts];
      for (let k = 1; k <= 8; k++) {
        let q = p;
        while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + (b[0] - q[j][0]) * (k / 8), q[j][1] + (b[1] - q[j][1]) * (k / 8)]);
        poly.push(q[0]);
      }
      ctrl = pts.at(-2);
      [x, y] = pts.at(-1);
    };
    if (C === "M") {
      if (poly.length) out.push(poly);
      [x, y] = [num() + ox, num() + oy];
      poly = [[x, y]];
      cmd = rel ? "l" : "L";
    } else if (C === "L") { [x, y] = [num() + ox, num() + oy]; poly.push([x, y]); }
    else if (C === "H") { x = num() + ox; poly.push([x, y]); }
    else if (C === "V") { y = num() + oy; poly.push([x, y]); }
    else if (C === "C") curve([[num() + ox, num() + oy], [num() + ox, num() + oy], [num() + ox, num() + oy]]);
    else if (C === "S") curve([ctrl ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y], [num() + ox, num() + oy], [num() + ox, num() + oy]]);
    else if (C === "Q") curve([[num() + ox, num() + oy], [num() + ox, num() + oy]]);
    else if (C === "A") {
      let [rx, ry, , large, sweep] = [num(), num(), num(), num(), num()];
      const [ex, ey] = [num() + ox, num() + oy];
      const [hx, hy] = [(x - ex) / 2, (y - ey) / 2];
      const over = Math.sqrt((hx / rx) ** 2 + (hy / ry) ** 2);
      if (over > 1) { rx *= over; ry *= over; }
      const k = Math.sqrt(Math.max(0, (rx * ry) ** 2 / ((rx * hy) ** 2 + (ry * hx) ** 2 || 1) - 1)) * (large === sweep ? -1 : 1);
      const [ux, uy] = [(k * rx * hy) / ry, (-k * ry * hx) / rx];
      const [cx, cy] = [ux + (x + ex) / 2, uy + (y + ey) / 2];
      const a0 = Math.atan2((hy - uy) / ry, (hx - ux) / rx);
      let da = Math.atan2((-hy - uy) / ry, (-hx - ux) / rx) - a0;
      if (sweep && da < 0) da += 2 * Math.PI;
      if (!sweep && da > 0) da -= 2 * Math.PI;
      for (let s = 1; s <= 16; s++) poly.push([cx + rx * Math.cos(a0 + (da * s) / 16), cy + ry * Math.sin(a0 + (da * s) / 16)]);
      [x, y] = [ex, ey];
    } else if (C === "Z") { [x, y] = poly[0] ?? [x, y]; if (poly.length) out.push(poly); poly = [[x, y]]; }
    else throw new Error(`lệnh path "${cmd}" không hợp lệ`);
    if (!"CS".includes(C)) ctrl = null;
    if (Number.isNaN(x + y)) throw new Error("path có toạ độ không phải số (NaN)");
  }
  if (poly.length > 1) out.push(poly);
  return out;
}
/** Chỉ lấy khối đặc: bỏ quầng sáng, chùm đèn, mảng mờ. */
function solids(markup) {
  const stack = [{ m: [1, 0, 0, 1, 0, 0], fill: "#000", stroke: "none", o: 1, w: 1 }];
  const shapes = [];
  for (const [, close, tag, rawAttrs, self] of markup.matchAll(/<(\/?)([a-zA-Z]+)((?:\s[^<>]*?)?)(\/?)>/g)) {
    if (close) { stack.pop(); continue; }
    const at = Object.fromEntries([...rawAttrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
    const up = stack.at(-1);
    const st = { m: mul(up.m, transform(at.transform)), fill: at.fill ?? up.fill, stroke: at.stroke ?? up.stroke, w: Number(at["stroke-width"] ?? up.w), o: up.o * Number(at.opacity ?? 1), rule: at["fill-rule"] };
    if (!self) stack.push(st);
    const n = (k) => Number(at[k] ?? 0);
    const polys = tag === "path" ? flatten(at.d ?? "") : tag === "rect" ? [[[n("x"), n("y")], [n("x") + n("width"), n("y")], [n("x") + n("width"), n("y") + n("height")], [n("x"), n("y") + n("height")]]]
      : tag === "circle" ? [ring(n("cx"), n("cy"), n("r"), n("r"))] : tag === "ellipse" ? [ring(n("cx"), n("cy"), n("rx"), n("ry"))] : [];
    if (!polys.length || st.o < 0.6 || /sil-(glow|beam)/.test(st.fill)) continue;
    const put = (p) => p.map(([a, b]) => [st.m[0] * a + st.m[2] * b + st.m[4], st.m[1] * a + st.m[3] * b + st.m[5]]);
    if (st.fill !== "none") shapes.push({ polys: polys.map(put), evenodd: st.rule === "evenodd" });
    if (st.stroke !== "none") {
      for (const p of polys) for (let i = 1; i < p.length; i++) {
        const [[ax, ay], [bx, by]] = [p[i - 1], p[i]];
        const l = Math.hypot(bx - ax, by - ay) || 1;
        const [nx, ny] = [(-(by - ay) / l) * st.w * 0.5, ((bx - ax) / l) * st.w * 0.5];
        shapes.push({ polys: [put([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]])] });
      }
    }
  }
  return shapes;
}
const box = (shapes) => {
  const p = shapes.flatMap((s) => s.polys.flat());
  const xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
  const low = (v) => v.reduce((a, b) => Math.min(a, b), Infinity), high = (v) => v.reduce((a, b) => Math.max(a, b), -Infinity);
  return { x0: low(xs), x1: high(xs), y0: low(ys), y1: high(ys) };
};
/** Tô bóng lên lưới 3px để so hai dáng với nhau */
function mask(shapes, X0 = -210, Y0 = -390, W = 140, H = 140, step = 3) {
  const grid = new Uint8Array(W * H);
  for (const { polys, evenodd } of shapes) for (let r = 0; r < H; r++) {
    const y = Y0 + (r + 0.5) * step, hits = [];
    for (const p of polys) p.forEach(([ax, ay], i) => {
      const [bx, by] = p[(i + 1) % p.length];
      if (ay <= y !== by <= y) hits.push([ax + ((y - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
    });
    hits.sort((a, b) => a[0] - b[0]);
    let wind = 0;
    hits.forEach(([x, dir], i) => {
      wind += evenodd ? 1 : dir;
      if (!(evenodd ? wind % 2 : wind) || !hits[i + 1]) return;
      for (let c = Math.max(0, Math.ceil((x - X0) / step - 0.5)); c < W && X0 + (c + 0.5) * step <= hits[i + 1][0]; c++) grid[r * W + c] = 1;
    });
  }
  return grid;
}
/** Phần khác nhau giữa hai bóng, 0 = trùng khít */
const differ = (a, b) => {
  let both = 0, any = 0;
  a.forEach((v, i) => { both += v & b[i]; any += v | b[i]; });
  return any ? 1 - both / any : 0;
};

/** Số mảng rời nhau trong bóng (bỏ qua mảng dưới 4 ô) */
function pieces(grid, W = 140) {
  const left = Uint8Array.from(grid);
  let count = 0;
  for (let i = 0; i < left.length; i++) {
    if (!left[i]) continue;
    const queue = [i];
    left[i] = 0;
    let size = 0;
    while (queue.length) {
      const c = queue.pop();
      size++;
      for (const n of [c - W - 1, c - W, c - W + 1, c - 1, c + 1, c + W - 1, c + W, c + W + 1]) if (left[n]) { left[n] = 0; queue.push(n); }
    }
    if (size >= 4) count++;
  }
  return count;
}

/* ---------- 2. Nạp mã nguồn thật ---------- */
const { createServer } = await import(pathToFileURL(resolve(ROOT, "node_modules/vite/dist/node/index.js")).href);
const server = await createServer({ root: ROOT, configFile: false, appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(`/${p}`).catch(async (err) => {
  console.error(`\nMã nguồn đang có lỗi cú pháp nên chưa kiểm được. Sửa chỗ này trước:\n${String(err.message).slice(0, 900)}`);
  await server.close();
  process.exit(2);
});
const need = createRequire(resolve(ROOT, "package.json"));
const { createElement } = need("react");
const { renderToStaticMarkup } = need("react-dom/server");
const render = (type, props) => solids(renderToStaticMarkup(createElement(type, props)));

const src = Object.fromEntries(Object.entries(F).map(([k, p]) => [k, read(p)]));
const docs = readdirSync(resolve(ROOT, "director_assets")).filter((f) => f.endsWith(".md")).map((f) => read(`director_assets/${f}`)).join("\n");
const style = read(`${S}style.ts`);
const defs = read(`${S}SilhouetteDefs.tsx`);
const TOKENS = new Set((style.slice(0, style.indexOf("ACCENT_COLORS")).match(/#[0-9A-Fa-f]{6}/g) ?? []).map((c) => c.toUpperCase()).concat(["#22313A", "#FF7A3A", "#8FA3AB"]));
const DEFS = new Set([...defs.matchAll(/\bid="(sil-[\w-]+)"/g)].map((m) => m[1]));
const union = (type) => {
  const at = src.types.indexOf(`export type ${type} =`);
  return new Set([...src.types.slice(at, src.types.indexOf(";", at)).replace(/\/\/.*$/gm, "").matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]));
};
const unions = Object.fromEntries(Object.keys(KINDS).map((k) => [k, union(k)]));
const has = (text, id) => new RegExp(`(?<![a-z0-9_])${id}(?![a-z0-9_])`).test(text.replace(/^\s*\/\/.*$/gm, ""));

/** Đoạn mã vẽ của một mã: mục trong bảng, hoặc nhánh case, hoặc dòng dành cho dáng sau lưng */
function drawing(kind, id) {
  const file = { StructureId: "assets", DetailId: "assets", HeldItemId: "held", HeadItemId: "character", ShoulderItemId: "character" }[kind];
  if (!file) return "";
  const text = src[file];
  if (file !== "character") {
    const m = new RegExp(`^  ${id}:`, "m").exec(text);
    if (!m) return "";
    const rest = text.slice(m.index + 2);
    const end = rest.search(/\n(?:  [a-z0-9_]+:|  \/\/|\};)/);
    return rest.slice(0, end < 0 ? undefined : end);
  }
  const at = text.indexOf(`case "${id}":`);
  if (at < 0) return "";
  const rest = text.slice(at);
  const stop = rest.slice(1).search(/\n    (?:case "|default:)/);
  // Các case đứng liền nhau dùng chung một hình
  let code = rest.slice(0, stop + 1);
  if (!/return/.test(code)) code = rest.slice(0, rest.search(/return[\s\S]*?\n    (?:case "|default:)/) + 2000);
  return code + text.split("\n").filter((l) => l.includes(`shoulderItem === "${id}"`)).join("\n");
}

/* ---------- 3. Kiểm từng mã ---------- */
const { SilhouetteCharacter } = await load(F.character);
const { SilhouetteStructure, SilhouetteDetail, hasNativeStructure, hasNativeDetail } = await load(F.assets);
const { SilhouetteHeldItem } = await load(F.held);
const { getPoseTargets, solveSkeleton, BODY_PROFILES } = await load(F.skeleton);
const { WARDROBE } = await load(F.wardrobe);
const { isAirPose } = await load(F.rules);
const person = (patch = {}, time = 1.3) => {
  const actor = { id: "mau", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "center", ...patch };
  return render(SilhouetteCharacter, { actor, state: { pose: actor.pose, facing: "right" }, time });
};
const pct = (n) => `${(n * 100).toFixed(1)}%`;
let failed = 0;

for (const id of ids) {
  const errors = [], notes = [], facts = [];
  const kind = Object.keys(KINDS).find((k) => unions[k].has(id));
  if (!kind) {
    console.log(`\n✗ ${id}\n  LỖI  Chưa khai báo trong ${F.types} (hoặc viết sai mã).`);
    failed++;
    continue;
  }
  const spec = KINDS[kind];
  for (const key of ["router", ...spec.files, "manifest"]) if (!has(src[key], id)) errors.push(`Chưa có trong ${F[key]}`);
  if (!has(docs, id)) errors.push("Chưa có trong director_assets/ (ghi vào file số lớn nhất)");
  if (kind === "CharacterPoseId" && src.editor.split(`value="${id}"`).length < 3) notes.push("EditorView.tsx có hai danh sách tư thế (đứng yên, khi di chuyển). Mã này chưa nằm ở cả hai");

  const code = drawing(kind, id);
  if (code) {
    const bad = [
      [/linearGradient|radialGradient/, "tự tạo gradient"], [/<image|\.png|\.jpe?g|href=/, "dùng ảnh ngoài"], [/<filter|filter=/, "tự gắn bộ lọc (viền sáng, làm mờ)"],
      [/<animate|className=|transition:/, "dùng chuyển động CSS hoặc SMIL"], [/Math\.random|Date\b|performance\./, "dùng Math.random hoặc đồng hồ máy"], [/use(State|Effect|Ref)/, "dùng hook của React"],
    ];
    for (const [re, what] of bad) if (re.test(code)) errors.push(`Phạm luật phong cách: ${what}`);
    const strange = [...new Set((code.match(/#[0-9A-Fa-f]{3,8}\b/g) ?? []).filter((c) => !TOKENS.has(c.toUpperCase())))];
    if (strange.length) errors.push(`Màu lạ ${strange.join(", ")}. Chỉ dùng màu trong style.ts (INK, INK_SOFT, LAMP, LAMP_CORE, PAPER, CLOTH_RED, KRAMA) và ba màu phụ ghi trong SKILL.md`);
    if (/rgba?\(|hsla?\(|(?:fill|stroke)="(?!none|url|#)[a-z]+"/i.test(code)) errors.push("Màu viết bằng rgb(), hsl() hoặc tên màu. Dùng hằng trong style.ts");
    for (const [, ref] of code.matchAll(/url\(#([\w-]+)\)/g)) if (!DEFS.has(ref)) errors.push(`url(#${ref}) không có trong SilhouetteDefs.tsx`);
    const accents = [/\bLAMP|FF7A3A|sil-glow\b|<Bulb|<LitWindow/, /\bPAPER\b/, /\bCLOTH_RED\b/, /\bKRAMA\b|sil-krama/, /sil-glow-cold/].filter((re) => re.test(code)).length;
    if (accents > 1) notes.push(`${accents} loại màu nhấn trong một món. Luật là tối đa một`);
    if (!/\bINK|\btint\b/.test(code)) notes.push("Không có mảng mực INK nào. Món này có còn là bóng đen không?");
    const count = (code.match(/<(path|rect|circle|ellipse)/g) ?? []).length;
    if (count > 14) notes.push(`${count} hình con. Quá nhiều nét, hãy gộp vào đường bao`);
    if (/<text/.test(code)) notes.push("Có chữ trong hình. Chỉ giữ nếu câu chuyện cần đọc được nó");
  }

  try {
    if (kind === "StructureId" || kind === "DetailId") {
      const structure = kind === "StructureId";
      if (!(structure ? hasNativeStructure : hasNativeDetail)(id)) errors.push(`Chưa có hình riêng trong bảng ${structure ? "STRUCTURES" : "DETAILS"}, đang phải mượn hình bản cũ`);
      else {
        const b = box(render(structure ? SilhouetteStructure : SilhouetteDetail, { id, scale: 1, time: 1.3 }));
        const [w, tall] = [b.x1 - b.x0, b.y1 - b.y0];
        facts.push(`rộng ${w.toFixed(0)}px, cao ${tall.toFixed(0)}px (người lớn cao 260px), đáy ở y = ${b.y1.toFixed(0)}, lệch tâm ${((b.x0 + b.x1) / 2).toFixed(0)}px`);
        if (structure && Math.abs(b.y1) > 10) errors.push(`Đáy phải ở y = 0 (chạm đất), đang ở ${b.y1.toFixed(0)}`);
        if (!structure && Math.abs(b.y1) > 6) notes.push(`Đáy ở y = ${b.y1.toFixed(0)}. Chỉ đúng nếu là đồ treo hoặc nằm bẹt trên mặt đất`);
        if (structure && w < 640 && Math.abs(b.x0 + b.x1) / 2 > w * 0.2) notes.push("Hình lệch khỏi tâm x = 0 nhiều");
        if (structure && (tall > 640 || w > 700)) notes.push("Rất lớn, dễ lấp nhân vật và che hết sương");
        if (!structure && tall > 200) notes.push("Quá lớn so với đạo cụ. Cân nhắc khai là công trình");
      }
    } else if (kind === "HeldItemId") {
      const shapes = render(SilhouetteHeldItem, { itemId: id, at: { x: 0, y: 0 }, from: { x: -80, y: 0 }, unit: 1 / 0.46, time: 1.3 });
      const b = box(shapes);
      facts.push(`x ${b.x0.toFixed(0)} đến ${b.x1.toFixed(0)}, y ${b.y0.toFixed(0)} đến ${b.y1.toFixed(0)} (đơn vị khung xương, người cao 560, bàn tay dài 33)`);
      if (!drawing(kind, id)) errors.push("Chưa có hình riêng trong bảng NATIVE, đang phải mượn hình bản cũ");
      const gap = Math.max(b.x0, -b.x1, b.y0, -b.y1, 0);
      if (gap > 16) errors.push(`Đồ vật cách lòng bàn tay ${gap.toFixed(0)} đơn vị: trông như đang bay`);
      if (Math.max(b.x1 - b.x0, b.y1 - b.y0) < 26) notes.push("Nhỏ hơn bàn tay, người xem sẽ không thấy. Phóng to hơn đời thật");
    } else if (kind === "HeadItemId" || kind === "ShoulderItemId" || kind === "LegItemId") {
      const field = { HeadItemId: "headItem", ShoulderItemId: "shoulderItem", LegItemId: "legItem" }[kind];
      for (const [view, label] of [["side", "nhìn nghiêng"], ["back", "nhìn từ sau lưng"]]) {
        const worn = mask(person({ view, [field]: id }));
        const d = differ(worn, mask(person({ view })));
        if (pieces(worn) > pieces(mask(person({ view })))) notes.push(`Khi ${label} có mảnh rời khỏi người. Cho mảnh đó chồng lên khối chính ít nhất 8 đơn vị`);
        facts.push(`${label}: làm bóng người đổi ${pct(d)}`);
        if (d < 0.004) (id === "head_talisman_mask" ? notes : errors).push(`Khi ${label} không thấy món này. ${view === "back" ? "Thiếu bản vẽ cho view: \"back\"" : "Quên thêm case trong SilhouetteCharacter.tsx?"}`);
        else if (d < 0.02) notes.push(`Khi ${label} món này gần như không làm đổi đường bao`);
      }
    } else if (kind === "CostumeId") {
      const near = Object.keys(WARDROBE).filter((c) => c !== id).map((c) => [c, ["side", "back"].map((view) => differ(mask(person({ costume: id, view })), mask(person({ costume: c, view })))).reduce((a, b) => a + b) / 2]).sort((a, b) => a[1] - b[1]);
      facts.push(`giống nhất với ${near[0][0]} (khác ${pct(near[0][1])})`);
      if (near[0][1] < 0.035) notes.push(`Tô đen thì gần như không phân biệt được với ${near[0][0]}. Đổi vạt, tà, ống tay, ống quần, hoặc dùng luôn mã đó kèm mũ, túi khác`);
    } else if (kind === "CharacterPoseId") {
      const p = getPoseTargets(id, { time: 1.3 });
      const sk = solveSkeleton(p, BODY_PROFILES.male_adult);
      const shapes = person({ pose: id });
      const b = box(shapes);
      // Dáng chạy có lúc rời đất: lấy lúc chạm thấp nhất trong hai giây
      b.y1 = Math.max(...Array.from({ length: 20 }, (_, i) => box(person({ pose: id }, i * 0.1)).y1));
      facts.push(`rộng ${(b.x1 - b.x0).toFixed(0)}px, cao ${(b.y1 - b.y0).toFixed(0)}px, đáy ở y = ${b.y1.toFixed(0)}, khác dáng đứng ${pct(differ(mask(shapes), mask(person())))}`);
      if (id !== "pose_standing" && differ(mask(shapes), mask(person())) < 0.02) errors.push("Trùng dáng đứng. Quên thêm case trong getPoseTargets của skeleton.ts?");
      if (!isAirPose(id) && !/float|hang|drown|swim|ride|riding/.test(id) && Math.abs(b.y1) > 8) errors.push(`Bóng không chạm vạch đất: đáy ở y = ${b.y1.toFixed(0)}`);
      const far = (h2, max, what) => h2 > max + 4 && notes.push(`${what} đặt xa quá tầm với (${h2.toFixed(0)}, tối đa ${max}). Khớp duỗi thẳng đơ và không tới đích`);
      far(Math.hypot(...p.handF), 180, "Tay trước");
      far(Math.hypot(...p.handB), 180, "Tay sau");
      far(Math.hypot(p.footF[0] - sk.hip.x - 5, -p.footF[1] - 24 - sk.hip.y), 262, "Chân trước");
      far(Math.hypot(p.footB[0] - sk.hip.x + 5, -p.footB[1] - 24 - sk.hip.y), 262, "Chân sau");
    } else if (kind === "CharacterBaseId") {
      const mine = mask(person({ base: id }));
      const near = Object.keys(BODY_PROFILES).filter((c) => c !== id).map((c) => [c, differ(mine, mask(person({ base: c })))]).sort((a, b) => a[1] - b[1])[0];
      facts.push(`giống nhất với ${near[0]} (khác ${pct(near[1])})`);
      if (near[1] < 0.08) notes.push(`Dáng quá giống ${near[0]}. Đổi chiều cao, bề ngang, độ còng hoặc cỡ đầu mạnh tay hơn`);
    }
  } catch (err) {
    errors.push(`Không dựng được hình: ${err.message}`);
  }

  console.log(`\n${errors.length ? "✗" : "✓"} ${id} (${spec.name})`);
  facts.forEach((f) => console.log(`  ĐO   ${f}`));
  errors.forEach((e) => console.log(`  LỖI  ${e}`));
  notes.forEach((n) => console.log(`  NHẮC ${n}`));
  if (errors.length) failed++;
}
await server.close();
console.log(`\n${ids.length - failed}/${ids.length} mã đạt.${failed ? " Sửa hết LỖI rồi chạy lại." : " Còn một bước máy không làm thay được: mở bảng soi và nhìn bằng mắt."}`);
process.exit(failed ? 1 : 0);
