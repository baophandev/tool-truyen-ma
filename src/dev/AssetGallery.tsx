import React from "react";
import { createRoot } from "react-dom/client";
import type { AccentPartId, ActorConfig, CharacterBaseId, CostumeId, DetailId, SkyPresetId, StructureId } from "../engine/types";
import { SvgDefs } from "../engine/graphics/SvgDefs";
import { VALID_ACCENT_COLORS, VALID_FACES, VALID_HEAD_ITEMS, VALID_HELD_ITEMS, VALID_LEG_ITEMS, VALID_POSES, VALID_SHOULDER_ITEMS } from "../engine/layoutRouter";
import { DETAIL_RULES, STRUCTURE_RULES } from "../engine/placementRules";
import { hasNativeDetail, hasNativeStructure, SilhouetteDetail, SilhouetteStructure } from "../engine/silhouette/SilhouetteAssets";
import { SilhouetteCharacter } from "../engine/silhouette/SilhouetteCharacter";
import { SilhouetteDefs } from "../engine/silhouette/SilhouetteDefs";
import { BODY_PROFILES } from "../engine/silhouette/skeleton";
import { getPalette } from "../engine/silhouette/style";
import { WARDROBE } from "../engine/silhouette/wardrobe";

/**
 * BẢNG SOI ASSET (chỉ dùng khi phát triển, không nằm trong bản build).
 * Chạy `npm run dev` rồi mở /asset-gallery.html. Tên màu cam = asset chưa vẽ riêng, đang nhờ bộ lọc mực.
 */
const query = new URLSearchParams(window.location.search);
const tab = query.get("tab") ?? "pose";
const sky = (query.get("sky") ?? "foggy_night") as SkyPresetId;
const time = Number(query.get("t") ?? 1.3);
const only = query.get("id");
/** Thu nhỏ hình trong ô (?nho=0.25) để thử xem đường bao còn nhận ra không */
const shrink = Number(query.get("nho") ?? 1);

const TABS: Record<string, string> = {
  pose: "Tư thế", walk: "Chu kỳ bước", run: "Chu kỳ chạy", base: "Dáng người", costume: "Trang phục", face: "Tóc theo nét mặt", head: "Mũ nón", shoulder: "Đồ trên vai", leg: "Đồ gắn chân", accent: "Màu nhận dạng", held: "Đồ cầm tay", structure: "Công trình", detail: "Đạo cụ",
};

const actor = (patch: Partial<ActorConfig>): ActorConfig => ({
  id: "mau", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing",
  facing: "right", slot: "center", ...patch,
});

const Person: React.FC<{ patch: Partial<ActorConfig>; travelled?: number; speed?: number }> = ({ patch, travelled, speed = 130 }) => {
  const a = actor(patch);
  return <SilhouetteCharacter actor={a} state={{ pose: a.pose, facing: a.facing, travelled, averageSpeed: travelled === undefined ? undefined : speed }} time={time} rimFilter="sil-rim-right" />;
};

/** Hai góc nhìn của cùng một người, để không quên vẽ dáng quay lưng */
const bothViews = (name: string, patch: Partial<ActorConfig>): Cell[] =>
  (["side", "back"] as const).map((view) => ({ name: `${name}${view === "back" ? " (lưng)" : ""}`, node: <Person patch={{ ...patch, view }} /> }));

interface Cell {
  name: string;
  node: React.ReactNode;
  native?: boolean;
}

const cells: Record<string, () => { width: number; height: number; items: Cell[] }> = {
  pose: () => ({ width: 270, height: 330, items: VALID_POSES.map((pose) => ({ name: pose, node: <Person patch={{ pose }} /> })) }),
  walk: () => ({ width: 230, height: 330, items: Array.from({ length: 16 }, (_, i) => ({ name: `${i * 10}px`, node: <Person patch={{ pose: "pose_walking" }} travelled={i * 10} /> })) }),
  run: () => ({ width: 260, height: 330, items: Array.from({ length: 16 }, (_, i) => ({ name: `${i * 16}px`, node: <Person patch={{ pose: "pose_running" }} travelled={i * 16} speed={340} /> })) }),
  base: () => ({
    width: 230, height: 340,
    items: (Object.keys(BODY_PROFILES) as CharacterBaseId[]).flatMap((base) =>
      (["side", "back"] as const).map((view) => ({ name: `${base} ${view === "back" ? "(lưng)" : ""}`, node: <Person patch={{ base, view, costume: undefined }} /> }))
    ),
  }),
  costume: () => ({ width: 210, height: 330, items: (Object.keys(WARDROBE) as CostumeId[]).flatMap((costume) =>
    // Lọc một bộ thì soi luôn các dáng dễ làm hỏng tà và vạt áo
    only
      ? [...bothViews(costume, { costume }), ...(["pose_walking", "pose_running", "pose_reaching", "pose_sitting", "pose_kneeling"] as const).map((pose) => ({ name: `${costume} ${pose}`, node: <Person patch={{ costume, pose }} /> }))]
      : [{ name: costume, node: <Person patch={{ costume }} /> }]
  ) }),
  face: () => ({ width: 210, height: 330, items: VALID_FACES.flatMap((face) => bothViews(face, { face })) }),
  head: () => ({ width: 230, height: 360, items: VALID_HEAD_ITEMS.flatMap((headItem) => bothViews(headItem, { headItem })) }),
  shoulder: () => ({ width: 300, height: 340, items: VALID_SHOULDER_ITEMS.flatMap((shoulderItem) => bothViews(shoulderItem, { shoulderItem })) }),
  leg: () => ({ width: 300, height: 340, items: VALID_LEG_ITEMS.flatMap((legItem) => bothViews(legItem, { legItem })) }),
  accent: () => ({
    width: 190, height: 340,
    items: VALID_ACCENT_COLORS.filter((c) => c !== "none").flatMap((accentColor) =>
      ([
        ["scarf", {}], ["hat", { headItem: "head_conical_hat" }], ["bag", { shoulderItem: "shoulder_crossbody_bag" }],
        ["headband", { base: "female_adult" }],
      ] as [AccentPartId, Partial<ActorConfig>][]).flatMap(([accentPart, extra]) =>
        (["side", "back"] as const).map((view) => ({
          name: `${accentColor} ${accentPart}${view === "back" ? " (lưng)" : ""}`,
          node: <Person patch={{ accentColor, accentPart, view, ...extra }} />,
        }))
      )
    ),
  }),
  held: () => ({ width: 250, height: 330, items: VALID_HELD_ITEMS.map((heldItem) => ({ name: heldItem, node: <Person patch={{ heldItem, pose: "pose_holding" }} /> })) }),
  structure: () => ({
    width: 460, height: 500,
    items: (Object.keys(STRUCTURE_RULES) as StructureId[]).map((id) => ({
      name: id, native: hasNativeStructure(id),
      node: <g transform="scale(0.8)"><SilhouetteStructure id={id} scale={1} time={time} rimFilter="sil-rim-right" /></g>,
    })),
  }),
  detail: () => ({
    width: 230, height: 240,
    items: (Object.keys(DETAIL_RULES) as DetailId[]).map((id) => ({ name: id, native: hasNativeDetail(id), node: <SilhouetteDetail id={id} scale={1} time={time} /> })),
  }),
};

const Gallery: React.FC = () => {
  const sheet = (cells[tab] ?? cells.pose)();
  const items = only ? sheet.items.filter((c) => c.name.includes(only)) : sheet.items;
  const columns = Math.max(1, Math.floor(1880 / sheet.width));
  const height = Math.ceil(items.length / columns) * sheet.height + 20;
  const palette = getPalette(sky);
  return (
    <div style={{ fontFamily: "system-ui", padding: 12 }}>
      <nav style={{ display: "flex", gap: 14, marginBottom: 10 }}>
        {Object.entries(TABS).map(([key, label]) => (
          <a key={key} href={`?tab=${key}&sky=${sky}`} style={{ color: key === tab ? "#F2B45C" : "#A9C9D6" }}>{label}</a>
        ))}
      </nav>
      <svg width="1880" height={height} viewBox={`0 0 1880 ${height}`} style={{ background: palette.skyBottom, display: "block" }}>
        <SvgDefs />
        <SilhouetteDefs sky={sky} />
        {items.map((cell, i) => (
          <g key={cell.name} transform={`translate(${((i % columns) + 0.5) * sheet.width},${(Math.floor(i / columns) + 1) * sheet.height - 30})`}>
            <line x1={-sheet.width / 2 + 8} x2={sheet.width / 2 - 8} stroke={palette.mid} />
            <g transform={`scale(${shrink})`}>{cell.node}</g>
            <text y="20" textAnchor="middle" fontSize="13" fill={cell.native === false ? "#8A3B12" : "#0A0C0E"}>{cell.name.replace(/^(structure|detail|outfit|item)_/, "")}</text>
          </g>
        ))}
      </svg>
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<Gallery />);
