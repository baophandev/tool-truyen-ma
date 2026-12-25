import React from "react";
import type {
  TabletopConfig,
  TabletopPropId,
  TabletopSurfaceId,
} from "../types";
import { CANVAS_WIDTH, CANVAS_HEIGHT, COLOR_PALETTE } from "../constants";

export interface TabletopSurfaceMeta {
  id: TabletopSurfaceId;
  name: string;
  desc: string;
}

export const TABLETOP_SURFACE_CATALOG: TabletopSurfaceMeta[] = [
  { id: "old_wood_table", name: "Mặt bàn gỗ cũ nứt nẻ", desc: "Bàn gỗ nhà lá/quán ăn tối màu, hằn vết xước" },
  { id: "tattered_cloth_table", name: "Bàn phủ khăn vải rách", desc: "Khăn trải bàn ố màu vương vết bẩn nhà hàng" },
  { id: "bamboo_mat", name: "Chiếu cói / Phản tre", desc: "Chiếu cói nông thôn Nam Bộ nhìn từ trên xuống" },
  { id: "hospital_metal_tray", name: "Bàn inox bệnh viện", desc: "Mặt kim loại lạnh lẽo phản quang ánh đèn tuýp" },
  { id: "stone_altar", name: "Bàn đá / Bệ thờ rêu phong", desc: "Phiến đá cổ khắc chữ mờ, bám rêu ẩm ướt" },
  { id: "surface_grocery_counter", name: "Mặt quầy gỗ tiệm tạp hóa (Top-down)", desc: "Bề mặt ván gỗ nâu sẫm bóng mờ vết thời gian của quầy tạp hóa nhìn từ trên xuống" },
];

export interface TabletopPropMeta {
  id: TabletopPropId;
  name: string;
  desc: string;
}

export const TABLETOP_PROP_CATALOG: TabletopPropMeta[] = [
  { id: "prop_mysterious_note", name: "Lá thư / Mẩu giấy cũ", desc: "Tờ giấy ố vàng viết chữ đỏ bí ẩn" },
  { id: "prop_open_book", name: "Cuốn sổ / Nhật ký mở", desc: "Cuốn sổ cũ mở trang giữa nằm trên bàn" },
  { id: "prop_old_photo", name: "Tấm ảnh cũ nứt kính", desc: "Bức ảnh chân dung đen trắng bị xước mặt" },
  { id: "prop_candle_melted", name: "Nến sáp chảy (Top-down)", desc: "Đĩa nến chảy sáp tỏa ánh sáng lập lòe" },
  { id: "prop_incense_bowl", name: "Bát nhang trên bàn", desc: "Bát hương gốm với chân nhang đỏ và khói mỏng" },
  { id: "prop_oil_lamp", name: "Đèn dầu đặt bàn", desc: "Đèn dầu hột vịt chiếu quầng sáng vàng ấm" },
  { id: "prop_smartphone", name: "Điện thoại trên bàn", desc: "Màn hình smartphone sáng xanh báo tin nhắn lạ" },
  { id: "prop_blood_knife", name: "Con dao vương máu", desc: "Lưỡi dao sắc lạnh đặt chéo trên bàn" },
  { id: "prop_yellow_talisman", name: "Lá bùa vàng", desc: "Bùa chú chu sa đặt phẳng trên mặt bàn" },
  { id: "prop_porcelain_bowl", name: "Chén cơm / Chén cháo", desc: "Chén sứ sứt mẻ nhìn từ trên xuống" },
  { id: "prop_vintage_radio", name: "Đài radio cổ", desc: "Chiếc radio cũ bám bụi đặt góc bàn" },
  { id: "prop_matchbox", name: "Bao diêm & que diêm", desc: "Bao diêm gỗ và vài que diêm cháy dở" },
  { id: "prop_blood_stain", name: "Vết máu loang / Dấu tay", desc: "Vết máu thẫm loang lổ trên mặt bàn" },
  { id: "prop_betel_tray", name: "Đĩa trầu cau", desc: "Đĩa sứ đựng lá trầu, quả cau và bình vôi" },
  { id: "prop_hand_resting", name: "Bàn tay đặt trên bàn", desc: "Bàn tay gân guốc úp hoặc ngửa trên mặt bàn" },
  { id: "prop_brown_envelope", name: "Phong bì nâu mực tím & tiền gấp tư", desc: "Phong bì giấy nâu hơi ẩm viết chữ mực tím 'Chân số 7, Tám Thơm...', lấp ló tờ tiền cũ gấp tư" },
  { id: "prop_wooden_abacus", name: "Bàn tính gỗ (Top-Down)", desc: "Bàn tính gỗ nhìn từ trên xuống với các hạt gỗ gạt theo con số kỳ hụi" },
  { id: "prop_crooked_pinky_hands", name: "Đôi bàn tay gầy ngón út trái cong vẹo", desc: "Đôi bàn tay người già nổi gân, ngón út trái cong vẹo đang vuốt phẳng phong bì trên quầy" },
  { id: "prop_black_ledger", name: "Cuốn sổ hụi bìa đen mở trang", desc: "Sổ kẻ ngang mở đôi lộ cột chân số 7 với các dòng chữ mực tím nhỏ xíu" },
  { id: "prop_purple_pen", name: "Cây bút mực tím trên quầy", desc: "Thân bút máy nắp mở nằm chéo bên cạnh cuốn sổ hụi" },
  { id: "prop_green_oil_bottle", name: "Chai dầu gió xanh trên quầy", desc: "Lọ dầu gió thủy tinh nhỏ ánh sắc xanh lục đặt góc mặt bàn" },
  { id: "prop_memorial_stone_plaque", name: "Tấm bia đá nhỏ khắc tên & ảnh ép nhựa", desc: "Tấm bia đá hoa cương xám đen khắc tên Nguyễn Thị Thơm, tức Tám Thơm, sinh năm 1964 kèm ảnh đen trắng ép nhựa" },
  { id: "prop_electric_meter_notebook", name: "Cuốn sổ ghi chỉ số điện lực bìa nhàu & bút bi (Top-Down)", desc: "Sổ ghi điện mở trang kẻ cột chỉ số 2009-2017, ghi chú 'Ghi cho đúng' nhiều màu mực, kèm bút bi nhựa và bản đồ vẽ tay" },
  { id: "prop_power_cutoff_report", name: "Tờ biên bản cắt điện ố vàng năm 2009 (Top-Down)", desc: "Biên bản cắt điện ố vàng đóng dấu đỏ ngày 28/03/2009, dòng lý do 'Chủ hộ đã mất' và chữ viết tay sát lề 'Đèn vẫn sáng'" },
  { id: "prop_calendar_calculation_sheet", name: "Tờ lịch & giấy nháp đối chiếu 40W / 3W", desc: "Góc nhìn top-down tờ lịch tháng 2-5 năm 2017 cạnh tờ giấy nháp tính nhẩm 40W x 12h và bóng 3W kèm bút chì gỗ" },
  { id: "prop_hand_drawn_alley_map", name: "Hai tờ bản đồ vẽ tay hẻm 215", desc: "Góc nhìn top-down hai tờ giấy kẻ ô vẽ tay sơ đồ nhánh hẻm 215, khoanh đỏ nhà 14/3" },
  { id: "prop_meter_dial_closeup", name: "Cận cảnh mặt kính công tơ cơ & vòng lau ướt", desc: "Đặc tả mặt kính tròn công tơ điện cơ lộ đĩa nhôm, vạch đỏ, dãy số nhảy và vòng hơi nước lau ướt" },
  { id: "prop_krama_bundle_topdown", name: "Gói khăn rằn buộc nút chết (Top-Down)", desc: "Cận cảnh mặt gỗ sạch bóng tương phản viền bụi, chính giữa là bọc khăn rằn caro đen-trắng buộc nút chết (hỗ trợ nhãn 'mở'/'open' lộ hũ tro cốt)" },
  { id: "prop_meter_dial_05352_closeup", name: "Đặc tả mặt công tơ điện tháng 12 khô ráo số 05352", desc: "Mặt kính tròn công tơ cơ khô sạch bóng hiển thị dãy số 05352 và đĩa nhôm vạch đỏ quay cực chậm" },
  { id: "prop_four_seal_clearance_order", name: "Tờ lệnh thông quan bốn con dấu (con dấu xám 407)", desc: "Tờ giấy lệnh gấp tư vuốt phẳng top-down, phía dưới chia 4 ô vuông thẳng hàng đóng dấu; ô thứ tư ngoài cùng bên phải là khung chữ nhật mờ nhạt màu xám tro ghi 407 kèm hai nét gạch chéo song song cực mảnh" },
];

export const TableSurfaceLayer: React.FC<{
  surface: TabletopSurfaceId;
  ambientLamp?: boolean;
}> = ({ surface, ambientLamp = true }) => {
  return (
    <g id="layer-tabletop-surface">
      {surface === "old_wood_table" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#1B130E" />
          {/* Wood planks */}
          {[0, 180, 360, 540, 720, 900].map((y, idx) => (
            <g key={idx}>
              <rect
                x="0"
                y={y}
                width={CANVAS_WIDTH}
                height="178"
                fill={idx % 2 === 0 ? "#201610" : "#18100C"}
                stroke="#0B0705"
                strokeWidth="4"
              />
              <path
                d={`M ${120 + idx * 90} ${y + 50} Q ${560 + idx * 40} ${y + 30}, ${1120} ${y + 65} T 1860 ${y + 48}`}
                fill="none"
                stroke="#120B08"
                strokeWidth="3"
                opacity="0.65"
              />
              <path
                d={`M 60 ${y + 125} Q 680 ${y + 145}, 1350 ${y + 115}`}
                fill="none"
                stroke="#2D2018"
                strokeWidth="2"
                opacity="0.45"
              />
            </g>
          ))}
        </>
      )}

      {surface === "tattered_cloth_table" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#161414" />
          <rect x="90" y="70" width="1740" height="940" rx="18" fill="#292321" stroke="#0C0A0A" strokeWidth="6" />
          {/* Checkered / woven faint pattern */}
          {Array.from({ length: 10 }).map((_, i) => (
            <line
              key={`v-${i}`}
              x1={180 + i * 170}
              y1="70"
              x2={180 + i * 170}
              y2="1010"
              stroke="#1C1817"
              strokeWidth="2"
              opacity="0.45"
            />
          ))}
          <ellipse cx="1280" cy="410" rx="190" ry="120" fill="#450A0A" opacity="0.22" />
        </>
      )}

      {surface === "bamboo_mat" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#1B1912" />
          <rect x="60" y="50" width="1800" height="980" fill="#2E291C" stroke="#14120B" strokeWidth="8" />
          {Array.from({ length: 24 }).map((_, i) => (
            <line
              key={`mat-${i}`}
              x1="60"
              y1={65 + i * 40}
              x2="1860"
              y2={65 + i * 40}
              stroke="#1E1B12"
              strokeWidth="2"
              opacity="0.55"
            />
          ))}
          <rect x="60" y="50" width="1800" height="24" fill="#451A1A" opacity="0.55" />
          <rect x="60" y="1006" width="1800" height="24" fill="#451A1A" opacity="0.55" />
        </>
      )}

      {surface === "hospital_metal_tray" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#0E151B" />
          <rect x="110" y="80" width="1700" height="920" rx="34" fill="#1E293B" stroke="#475569" strokeWidth="8" />
          <rect x="135" y="105" width="1650" height="870" rx="22" fill="#16202C" stroke="#334155" strokeWidth="3" />
          <path d="M 220 140 L 760 930" stroke="#94A3B8" strokeWidth="90" opacity="0.06" />
        </>
      )}

      {surface === "stone_altar" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#111315" />
          <rect x="50" y="40" width="1820" height="1000" fill="#1A1D21" stroke="#090A0C" strokeWidth="10" />
          <path d="M 320 120 L 540 410 L 490 680" fill="none" stroke="#090A0C" strokeWidth="5" opacity="0.8" />
          <path d="M 1420 920 L 1280 650 L 1560 440" fill="none" stroke="#090A0C" strokeWidth="4" opacity="0.7" />
          <ellipse cx="260" cy="240" rx="140" ry="85" fill="#14532D" opacity="0.16" />
          <ellipse cx="1640" cy="830" rx="170" ry="95" fill="#14532D" opacity="0.14" />
        </>
      )}

      {surface === "surface_grocery_counter" && (
        <>
          <rect x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="#241710" />
          {[0, 270, 540, 810].map((y, idx) => (
            <g key={`counter-plank-${idx}`}>
              <rect
                x="0"
                y={y}
                width={CANVAS_WIDTH}
                height="268"
                fill={idx % 2 === 0 ? "#291A12" : "#22150E"}
                stroke="#120B07"
                strokeWidth="4"
              />
              <path
                d={`M 40 ${y + 90} Q 540 ${y + 70}, 1220 ${y + 105} T 1880 ${y + 85}`}
                fill="none"
                stroke="#3A271C"
                strokeWidth="2.5"
                opacity="0.55"
              />
            </g>
          ))}
          {/* Worn polished sheen across center of grocery counter */}
          <ellipse cx="960" cy="540" rx="680" ry="340" fill="#4A3224" opacity="0.16" />
        </>
      )}

      {ambientLamp && (
        <ellipse
          cx="960"
          cy="520"
          rx="740"
          ry="460"
          fill="url(#lantern-warm-glow)"
          opacity="0.28"
          pointerEvents="none"
        />
      )}
    </g>
  );
};

export const TabletopEdgeHandsLayer: React.FC<{
  edgeHands: TabletopConfig["edge_hands"];
  time?: number;
}> = ({ edgeHands = "none", time = 0 }) => {
  if (!edgeHands || edgeHands === "none") return null;
  const showLeft = edgeHands === "left_resting" || edgeHands === "both_resting";
  const showRight = edgeHands === "right_resting" || edgeHands === "both_resting";
  // Tay sống: nhịp thở nhẹ, thỉnh thoảng nhích tới món đồ rồi rụt về. Hai tay lệch nhịp nhau
  const live = (phase: number) => {
    const c = (time + phase) % 4.6;
    const reach = Math.max(0, Math.sin(Math.min(1, Math.max(0, (c - 1.4) / 1.9)) * Math.PI)) ** 1.5;
    return { x: Math.sin(time * 0.9 + phase) * 5 + reach * 62, y: Math.sin(time * 1.3 + phase) * 4 - reach * 96, r: Math.sin(time * 0.8 + phase) * 1.6 + reach * 7 };
  };
  const l = live(2.1);
  const r = live(0);

  return (
    <g id="layer-tabletop-edge-hands" pointerEvents="none">
      {showLeft && (
        <g transform={`translate(${(460 + l.x).toFixed(1)}, ${(1020 + l.y).toFixed(1)}) rotate(${(12 + l.r).toFixed(1)})`}>
          <path d="M -90 260 L -38 -15 L 38 -15 L 95 260 Z" fill="#13131A" stroke="#27272F" strokeWidth="3" />
          <path
            d="M -38 -15 C -46 -65, -34 -95, -18 -95 C -6 -95, -4 -60, -4 -40 C -4 -75, 8 -102, 22 -100 C 36 -98, 34 -55, 34 -35 C 44 -60, 56 -72, 66 -58 C 72 -48, 52 -15, 38 -15 Z"
            fill="#1D1A21"
            stroke="#3F3A47"
            strokeWidth="2.5"
          />
        </g>
      )}
      {showRight && (
        <g transform={`translate(${(1460 - r.x).toFixed(1)}, ${(1020 + r.y).toFixed(1)}) rotate(${(-12 - r.r).toFixed(1)}) scale(-1, 1)`}>
          <path d="M -90 260 L -38 -15 L 38 -15 L 95 260 Z" fill="#13131A" stroke="#27272F" strokeWidth="3" />
          <path
            d="M -38 -15 C -46 -65, -34 -95, -18 -95 C -6 -95, -4 -60, -4 -40 C -4 -75, 8 -102, 22 -100 C 36 -98, 34 -55, 34 -35 C 44 -60, 56 -72, 66 -58 C 72 -48, 52 -15, 38 -15 Z"
            fill="#1D1A21"
            stroke="#3F3A47"
            strokeWidth="2.5"
          />
        </g>
      )}
    </g>
  );
};

export const TabletopPropRenderer: React.FC<{
  assetId: TabletopPropId;
  scale?: number;
  label?: string;
  currentTime?: number;
}> = ({ assetId, scale = 1, label, currentTime = 0 }) => {
  return (
    <g transform={`scale(${scale})`} className="tabletop-prop-root">
      {/* Subtle contact shadow on tabletop */}
      <ellipse cx="8" cy="10" rx="58" ry="38" fill="#000000" opacity="0.42" />
      {renderTabletopPropSvg(assetId, label, currentTime)}
    </g>
  );
};

function renderTabletopPropSvg(assetId: TabletopPropId, label?: string, currentTime = 0) {
  switch (assetId) {
    case "prop_mysterious_note":
      return (
        <g>
          <path d="M -95 -125 L 92 -120 L 100 122 L -90 128 Z" fill="#D6C6A5" stroke="#4A3D31" strokeWidth="3" />
          <ellipse cx="48" cy="68" rx="28" ry="18" fill="#7F1D1D" opacity="0.32" />
          {label && (
            <text x="0" y="-42" textAnchor="middle" fill="#7F1D1D" fontSize={Math.min(40, 165 / (Math.min(label.length, 22) * 0.56))} fontWeight="bold" fontFamily="serif">
              {label.slice(0, 22)}
            </text>
          )}
          <line x1="-62" y1="-8" x2="62" y2="-6" stroke="#5C4D3C" strokeWidth="2.5" opacity="0.6" />
          <line x1="-62" y1="22" x2="55" y2="24" stroke="#5C4D3C" strokeWidth="2.5" opacity="0.6" />
          <line x1="-62" y1="52" x2="36" y2="54" stroke="#5C4D3C" strokeWidth="2.5" opacity="0.55" />
        </g>
      );

    case "prop_open_book":
      return (
        <g>
          <rect x="-155" y="-110" width="310" height="220" rx="6" fill="#291D18" stroke="#0F0A08" strokeWidth="4" />
          <rect x="-142" y="-98" width="138" height="196" fill="#DFD5BE" stroke="#57473C" strokeWidth="2" />
          <rect x="4" y="-98" width="138" height="196" fill="#D5C9AE" stroke="#57473C" strokeWidth="2" />
          <line x1="0" y1="-102" x2="0" y2="102" stroke="#1C1411" strokeWidth="5" />
          {[-60, -30, 0, 30, 60].map((y, i) => (
            <React.Fragment key={i}>
              <line x1="-122" y1={y} x2="-22" y2={y} stroke="#44403C" strokeWidth="2.2" opacity="0.55" />
              <line x1="22" y1={y} x2="122" y2={y} stroke="#44403C" strokeWidth="2.2" opacity="0.55" />
            </React.Fragment>
          ))}
        </g>
      );

    case "prop_old_photo":
      return (
        <g>
          <rect x="-80" y="-100" width="160" height="200" fill="#CBD5E1" stroke="#334155" strokeWidth="3" />
          <rect x="-66" y="-86" width="132" height="148" fill="#1E293B" />
          {/* Ghostly silhouette in photo */}
          <circle cx="0" cy="-35" r="22" fill="#090B0E" />
          <path d="M -38 62 C -35 12, 35 12, 38 62 Z" fill="#090B0E" />
          <circle cx="-8" cy="-36" r="2.5" fill="#EF4444" />
          <circle cx="8" cy="-36" r="2.5" fill="#EF4444" />
          {/* Crack across photo */}
          <path d="M -64 -70 L 10 -8 L 62 45" fill="none" stroke="#E2E8F0" strokeWidth="2" opacity="0.7" />
        </g>
      );

    case "prop_candle_melted": {
      const flicker = 1 + Math.sin(currentTime * 12) * 0.1;
      return (
        <g>
          <circle cx="0" cy="0" r="95" fill="url(#lantern-warm-glow)" opacity="0.45" />
          <circle cx="0" cy="0" r="42" fill="#27272A" stroke="#52525B" strokeWidth="3" />
          <path d="M -24 -12 C -28 18, 28 24, 24 -8 C 18 -24, -18 -26, -24 -12 Z" fill="#E7E5E4" />
          <circle cx="0" cy="0" r={10 * flicker} fill="#FACC15" />
          <circle cx="0" cy="0" r={4.5 * flicker} fill="#FFFBEB" />
        </g>
      );
    }

    case "prop_incense_bowl":
      return (
        <g>
          <circle cx="0" cy="0" r="56" fill="#292524" stroke="#57534E" strokeWidth="4" />
          <circle cx="0" cy="0" r="42" fill="#78716C" />
          {/* Red incense sticks seen from above */}
          <line x1="-10" y1="4" x2="-48" y2="-45" stroke="#991B1B" strokeWidth="3.5" />
          <line x1="0" y1="0" x2="5" y2="-58" stroke="#991B1B" strokeWidth="3.5" />
          <line x1="10" y1="4" x2="46" y2="-40" stroke="#991B1B" strokeWidth="3.5" />
          <circle cx="-48" cy="-45" r="3.5" fill="#EF4444" />
          <circle cx="5" cy="-58" r="3.5" fill="#EF4444" />
          <circle cx="46" cy="-40" r="3.5" fill="#EF4444" />
        </g>
      );

    case "prop_oil_lamp":
      return (
        <g>
          <circle cx="0" cy="0" r="130" fill="url(#lantern-warm-glow)" opacity="0.52" />
          <circle cx="0" cy="0" r="44" fill="#1E293B" stroke="#475569" strokeWidth="3.5" />
          <circle cx="0" cy="0" r="24" fill="#FDE047" opacity="0.85" />
          <circle cx="0" cy="0" r="10" fill="#FFFBEB" />
        </g>
      );

    case "prop_smartphone":
      return (
        <g>
          <rect x="-48" y="-88" width="96" height="176" rx="14" fill="#090D16" stroke="#475569" strokeWidth="3" />
          <rect x="-40" y="-76" width="80" height="148" rx="6" fill="#0F172A" />
          <text x="0" y="-20" textAnchor="middle" fill="#38BDF8" fontSize="14" fontWeight="bold" fontFamily="monospace">
            03:17
          </text>
          <text x="0" y="14" textAnchor="middle" fill="#EF4444" fontSize="11" fontWeight="bold">
            {label ? label.slice(0, 12) : "1 CUỘC GỌI LỠ"}
          </text>
        </g>
      );

    case "prop_blood_knife":
      return (
        <g transform="rotate(-32)">
          <rect x="-12" y="25" width="24" height="72" rx="5" fill="#1C1917" stroke="#44403C" strokeWidth="2.5" />
          <path d="M -10 25 L -10 -85 L 14 -112 L 12 25 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="2.5" />
          <path d="M -8 -35 C 0 -55, 8 -75, 11 -102 L 10 -20 Z" fill="#991B1B" opacity="0.85" />
        </g>
      );

    case "prop_yellow_talisman":
      return (
        <g>
          <rect x="-38" y="-95" width="76" height="190" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="2.5" />
          <path
            d="M 0 -72 L 0 55 M -18 -48 L 18 -48 M -20 -15 L 20 -15 M -15 20 L 15 20"
            fill="none"
            stroke={COLOR_PALETTE.accent_bright_red}
            strokeWidth="4"
          />
        </g>
      );

    case "prop_porcelain_bowl":
      return (
        <g>
          <circle cx="0" cy="0" r="54" fill="#E2E8F0" stroke="#64748B" strokeWidth="3.5" />
          <circle cx="0" cy="0" r="40" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="-4" cy="2" r="32" fill="#F8FAFC" opacity="0.7" />
        </g>
      );

    case "prop_vintage_radio":
      return (
        <g>
          <rect x="-95" y="-56" width="190" height="112" rx="10" fill="#291D16" stroke="#0F0A08" strokeWidth="4" />
          <rect x="-78" y="-38" width="98" height="76" rx="4" fill="#14110F" stroke="#57473C" strokeWidth="2" />
          <circle cx="52" cy="-16" r="16" fill="#44403C" stroke="#A8A29E" strokeWidth="2" />
          <circle cx="52" cy="22" r="12" fill="#44403C" stroke="#A8A29E" strokeWidth="2" />
        </g>
      );

    case "prop_matchbox":
      return (
        <g>
          <rect x="-44" y="-28" width="88" height="56" rx="3" fill="#7C2D12" stroke="#291D16" strokeWidth="2.5" />
          <rect x="-32" y="-18" width="64" height="36" fill="#FDE68A" opacity="0.85" />
          <line x1="60" y1="-22" x2="108" y2="10" stroke="#D6C6A5" strokeWidth="4" />
          <circle cx="108" cy="10" r="5" fill="#7F1D1D" />
        </g>
      );

    case "prop_blood_stain":
      return (
        <g>
          <path
            d="M -68 -18 C -85 -48, -32 -78, 12 -52 C 48 -68, 86 -28, 62 18 C 78 52, 24 78, -14 54 C -52 72, -88 22, -68 -18 Z"
            fill="#7F1D1D"
            opacity="0.82"
          />
          <circle cx="88" cy="42" r="14" fill="#991B1B" opacity="0.75" />
          <circle cx="-82" cy="56" r="9" fill="#991B1B" opacity="0.7" />
        </g>
      );

    case "prop_betel_tray":
      return (
        <g>
          <circle cx="0" cy="0" r="68" fill="#1E293B" stroke="#475569" strokeWidth="3.5" />
          <ellipse cx="-18" cy="-8" rx="22" ry="14" transform="rotate(-24 -18 -8)" fill="#15803D" />
          <ellipse cx="14" cy="12" rx="20" ry="13" transform="rotate(18 14 12)" fill="#166534" />
          <circle cx="22" cy="-20" r="12" fill="#E2E8F0" />
        </g>
      );

    case "prop_hand_resting":
      return (
        <g>
          <path
            d="M -32 80 L -26 0 C -36 -38, -28 -68, -16 -68 C -6 -68, -4 -35, -4 -22 C -4 -52, 6 -75, 18 -73 C 28 -71, 26 -35, 26 -20 C 34 -42, 46 -52, 54 -40 C 60 -30, 42 0, 32 10 L 36 80 Z"
            fill="#1D1A21"
            stroke="#3F3A47"
            strokeWidth="2.5"
          />
        </g>
      );

    case "prop_brown_envelope":
      return (
        <g>
          {/* Damp brown paper envelope */}
          <rect x="-126" y="-74" width="252" height="148" rx="4" fill="#5C4028" stroke="#2D1E12" strokeWidth="3.5" />
          {/* Damp water stains on corners */}
          <ellipse cx="-92" cy="48" rx="34" ry="22" fill="#3B2717" opacity="0.5" />
          <ellipse cx="96" cy="-42" rx="28" ry="18" fill="#3B2717" opacity="0.4" />
          {/* Quarter-folded old banknote peeking out from right flap */}
          <g transform="translate(88, -18) rotate(8)">
            <rect x="0" y="-32" width="54" height="64" rx="2" fill="#647462" stroke="#2E382D" strokeWidth="2.5" />
            <rect x="8" y="-22" width="36" height="44" fill="none" stroke="#3F4D3E" strokeWidth="1.5" strokeDasharray="4,3" />
            <circle cx="26" cy="0" r="9" fill="#4B594A" opacity="0.6" />
          </g>
          {/* Envelope flap crease */}
          <path d="M 126 -74 L 78 0 L 126 74" fill="#4A331F" stroke="#2D1E12" strokeWidth="2.5" />
          {/* Purple ink handwriting */}
          <text
            x="-98"
            y="-12"
            fill="#6B21A8"
            fontSize="20"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="bold"
            transform="rotate(-4 -98 -12)"
            opacity="0.9"
          >
            {label ? label.slice(0, 26) : "Chân số 7, Tám Thơm..."}
          </text>
          <line x1="-96" y1="8" x2="45" y2="-2" stroke="#6B21A8" strokeWidth="1.5" strokeDasharray="8,4" opacity="0.55" />
        </g>
      );

    case "prop_wooden_abacus":
      return (
        <g>
          {/* Outer wooden frame */}
          <rect x="-160" y="-82" width="320" height="164" rx="6" fill="#241911" stroke="#0B0705" strokeWidth="5" />
          <rect x="-144" y="-66" width="288" height="132" fill="#0E0A07" stroke="#3B2A1E" strokeWidth="2.5" />
          {/* Divider beam */}
          <rect x="-144" y="-24" width="288" height="12" fill="#2D1F15" stroke="#0F0A07" strokeWidth="2" />
          {/* 9 vertical bamboo rods & wooden beads */}
          {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((rx, idx) => {
            const topY = idx % 2 === 0 ? -36 : -52;
            const b1 = idx % 3 === 0 ? 4 : 18;
            const b2 = idx % 2 === 0 ? 28 : 42;
            return (
              <g key={`top-rod-${idx}`}>
                <line x1={rx} y1="-66" x2={rx} y2="66" stroke="#6B533B" strokeWidth="4" />
                {/* Upper bead */}
                <ellipse cx={rx} cy={topY} rx="12" ry="8" fill="#4A3525" stroke="#1A110B" strokeWidth="2" />
                {/* Lower beads */}
                <ellipse cx={rx} cy={b1} rx="12" ry="8" fill="#4A3525" stroke="#1A110B" strokeWidth="2" />
                <ellipse cx={rx} cy={b2} rx="12" ry="8" fill="#3B291C" stroke="#1A110B" strokeWidth="2" />
                <ellipse cx={rx} cy="56" rx="12" ry="8" fill="#3B291C" stroke="#1A110B" strokeWidth="2" />
              </g>
            );
          })}
        </g>
      );

    case "prop_crooked_pinky_hands":
      return (
        <g opacity="0.92">
          {/* Left elderly hand with visibly crooked pinky finger */}
          <g transform="translate(-75, 10) rotate(12)">
            {/* Forearm & wrist */}
            <path
              d="M -34 115 L -26 20 C -44 -2, -58 -36, -54 -44 C -48 -50, -34 -28, -24 -12 C -26 -46, -24 -86, -12 -86 C -2 -86, 0 -46, -2 -20 C 4 -54, 14 -92, 24 -90 C 34 -88, 28 -44, 22 -18 C 32 -44, 44 -68, 52 -62 C 60 -56, 42 -18, 30 14 L 34 115 Z"
              fill="#19161D"
              stroke="#3B3444"
              strokeWidth="2.5"
            />
            {/* Crooked left pinky finger explicitly bent inward at middle knuckle */}
            <path
              d="M -42 -12 C -54 -28, -68 -42, -74 -58 C -76 -64, -64 -76, -50 -74 C -42 -72, -52 -58, -56 -54 C -48 -40, -38 -26, -30 -16 Z"
              fill="#19161D"
              stroke="#473F52"
              strokeWidth="2.5"
            />
            {/* Prominent veins on back of hand */}
            <path d="M -10 55 Q -16 20, -24 -2 M 6 60 Q 10 24, 16 -4 M -2 40 L 18 12" fill="none" stroke="#3D3547" strokeWidth="2.2" opacity="0.85" />
          </g>

          {/* Right elderly hand smoothing flat */}
          <g transform="translate(85, 8) rotate(-14)">
            <path
              d="M -32 115 L -26 16 C -38 -18, -54 -52, -46 -58 C -38 -64, -24 -36, -16 -14 C -16 -48, -10 -88, 0 -88 C 10 -88, 12 -46, 10 -18 C 18 -50, 28 -82, 38 -78 C 48 -74, 38 -36, 30 -12 C 40 -32, 54 -48, 60 -40 C 66 -32, 46 2, 34 22 L 36 115 Z"
              fill="#19161D"
              stroke="#3B3444"
              strokeWidth="2.5"
            />
            {/* Prominent veins */}
            <path d="M 8 56 Q 4 20, -4 -4 M 18 58 Q 22 26, 26 2 M 0 38 L 18 14" fill="none" stroke="#3D3547" strokeWidth="2.2" opacity="0.85" />
          </g>
        </g>
      );

    case "prop_black_ledger":
      return (
        <g>
          {/* Open black hardbound ledger */}
          <rect x="-175" y="-120" width="350" height="240" rx="5" fill="#111318" stroke="#050608" strokeWidth="4" />
          {/* Left & Right ruled pages */}
          <rect x="-162" y="-108" width="154" height="216" fill="#E5DEC9" stroke="#A89F89" strokeWidth="2" />
          <rect x="8" y="-108" width="154" height="216" fill="#DFD7C1" stroke="#A89F89" strokeWidth="2" />
          {/* Center spine shadow */}
          <rect x="-8" y="-108" width="16" height="216" fill="#1C1917" opacity="0.35" />
          {/* Horizontal notebook lines */}
          {[-72, -48, -24, 0, 24, 48, 72].map((ly) => (
            <g key={ly}>
              <line x1="-154" y1={ly} x2="-16" y2={ly} stroke="#94A3B8" strokeWidth="1" opacity="0.55" />
              <line x1="16" y1={ly} x2="154" y2={ly} stroke="#94A3B8" strokeWidth="1" opacity="0.55" />
            </g>
          ))}
          {/* Purple ink entries */}
          <path d="M -144 -54 L -36 -54 M -144 -30 L -50 -30 M 26 -54 L 138 -54 M 26 -30 L 116 -30 M 26 -6 L 140 -6" stroke="#7E22CE" strokeWidth="2.2" strokeDasharray="16,6" opacity="0.82" />
        </g>
      );

    case "prop_purple_pen":
      return (
        <g transform="rotate(-28)">
          {/* Fountain pen body */}
          <rect x="-8" y="-70" width="16" height="125" rx="6" fill="#18181B" stroke="#3F3F46" strokeWidth="2.5" />
          {/* Gold band */}
          <rect x="-9" y="-22" width="18" height="7" fill="#CA8A04" />
          {/* Metallic nib with purple ink tip */}
          <polygon points="-7,-70 7,-70 0,-102" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <circle cx="0" cy="-102" r="3.5" fill="#7E22CE" />
          {/* Detached pen cap lying beside */}
          <rect x="26" y="-42" width="16" height="62" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="2.2" />
          <rect x="40" y="-34" width="4" height="38" rx="1.5" fill="#CA8A04" />
        </g>
      );

    case "prop_green_oil_bottle":
      return (
        <g>
          {/* Subtle green glass reflection */}
          <circle cx="0" cy="0" r="56" fill="#22C55E" opacity="0.1" />
          {/* Green medicated oil bottle */}
          <rect x="-28" y="-36" width="56" height="72" rx="10" fill="#14532D" stroke="#052E16" strokeWidth="3.5" />
          <rect x="-20" y="-26" width="40" height="52" rx="6" fill="#16A34A" opacity="0.6" />
          {/* White screw cap */}
          <circle cx="0" cy="0" r="16" fill="#E2E8F0" stroke="#64748B" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="10" fill="#CBD5E1" />
        </g>
      );

    case "prop_memorial_stone_plaque":
      return (
        <g className="prop-memorial-stone-plaque">
          {/* Dark granite stone plaque base */}
          <rect x="-150" y="-96" width="300" height="192" rx="8" fill="#18181B" stroke="#52525B" strokeWidth="4" />
          <rect x="-140" y="-86" width="280" height="172" rx="4" fill="#0F1115" stroke="#3F3F46" strokeWidth="1.5" />
          {/* Laminated B&W portrait photo glued at top-left corner */}
          <g transform="translate(-86, -10)">
            <rect x="-42" y="-56" width="84" height="112" rx="2" fill="#E2E8F0" opacity="0.22" />
            <rect x="-38" y="-52" width="76" height="104" fill="#9CA3AF" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* B&W portrait silhouette of elderly woman */}
            <circle cx="0" cy="-16" r="16" fill="#1F2937" />
            <path d="M -26 46 C -24 12, 24 12, 26 46 Z" fill="#111827" />
            {/* Glossy laminated plastic sheen */}
            <polygon points="-38,-52 10,-52 -38,4" fill="#FFFFFF" opacity="0.18" />
          </g>
          {/* Engraved white memorial inscription */}
          <text x="38" y="-36" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="bold" fontFamily="serif">
            {label ? label.slice(0, 22) : "Nguyễn Thị Thơm"}
          </text>
          <text x="38" y="-8" textAnchor="middle" fill="#CBD5E1" fontSize="11.5" fontFamily="serif">
            tức Tám Thơm
          </text>
          <text x="38" y="18" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="serif">
            Sinh năm 1964
          </text>
          <line x1="-18" y1="36" x2="94" y2="36" stroke="#52525B" strokeWidth="1.2" />
        </g>
      );

    case "prop_electric_meter_notebook":
      return (
        <g className="prop-electric-meter-notebook">
          {/* Hand-drawn alley map sheet tucked under right corner */}
          <g transform="translate(135, 38) rotate(12)">
            <rect x="-52" y="-68" width="104" height="136" rx="2" fill="#D6C6A5" stroke="#57473C" strokeWidth="2" />
            <path d="M -36 -44 L 24 -44 L 24 40 M -12 -44 L -12 22 L 32 22" fill="none" stroke="#1E293B" strokeWidth="1.8" opacity="0.7" />
            <rect x="14" y="28" width="16" height="14" fill="none" stroke="#991B1B" strokeWidth="1.5" />
          </g>
          {/* Worn thick hardbound notebook */}
          <rect x="-178" y="-122" width="340" height="244" rx="5" fill="#18181B" stroke="#09090B" strokeWidth="4" />
          <rect x="-166" y="-110" width="152" height="220" fill="#E5DEC9" stroke="#A89F89" strokeWidth="2" />
          <rect x="-2" y="-110" width="152" height="220" fill="#DFD7C1" stroke="#A89F89" strokeWidth="2" />
          <rect x="-14" y="-110" width="12" height="220" fill="#0F172A" opacity="0.35" />
          {/* Table grid columns & rows (2009-2017) */}
          {[-76, -50, -24, 2, 28, 54, 80].map((ry) => (
            <g key={ry}>
              <line x1="-158" y1={ry} x2="-20" y2={ry} stroke="#94A3B8" strokeWidth="1" opacity="0.6" />
              <line x1="6" y1={ry} x2="142" y2={ry} stroke="#94A3B8" strokeWidth="1" opacity="0.6" />
            </g>
          ))}
          <line x1="-112" y1="-102" x2="-112" y2="98" stroke="#64748B" strokeWidth="1" opacity="0.55" />
          <line x1="-66" y1="-102" x2="-66" y2="98" stroke="#64748B" strokeWidth="1" opacity="0.55" />
          <line x1="56" y1="-102" x2="56" y2="98" stroke="#64748B" strokeWidth="1" opacity="0.55" />
          <text x="-152" y="-84" fill="#1E293B" fontSize="9.5" fontFamily="monospace" fontWeight="bold">2009-2017</text>
          <text x="14" y="-84" fill="#1E293B" fontSize="9.5" fontFamily="monospace" fontWeight="bold">CHỈ SỐ</text>
          {/* Multi-ink handwritten "Ghi cho đúng" notes */}
          <text x="-106" y="-56" fill="#1D4ED8" fontSize="9.5" fontFamily="serif" fontStyle="italic">Ghi cho đúng</text>
          <text x="-106" y="-30" fill="#B91C1C" fontSize="9.5" fontFamily="serif" fontStyle="italic">Ghi cho đúng</text>
          <text x="14" y="-56" fill="#6B21A8" fontSize="9.5" fontFamily="serif" fontStyle="italic">05212</text>
          <text x="14" y="-30" fill="#1D4ED8" fontSize="9.5" fontFamily="serif" fontStyle="italic">05212</text>
          <text x="14" y="-4" fill="#B91C1C" fontSize="9.5" fontFamily="serif" fontStyle="italic">Ghi cho đúng</text>
          {/* Plastic ballpoint pen */}
          <g transform="translate(168, -10) rotate(22)">
            <rect x="-5" y="-68" width="10" height="122" rx="4" fill="#1E40AF" stroke="#0F172A" strokeWidth="1.5" />
            <polygon points="-4,54 4,54 0,72" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
            <rect x="-5" y="-68" width="10" height="22" rx="2" fill="#E2E8F0" opacity="0.85" />
          </g>
        </g>
      );

    case "prop_power_cutoff_report":
      return (
        <g className="prop-power-cutoff-report" transform="rotate(-3)">
          {/* Yellowed 2009 report sheet */}
          <path d="M -112 -148 L 108 -144 L 114 146 L -108 150 Z" fill="#D6C6A5" stroke="#57473C" strokeWidth="2.8" />
          <ellipse cx="-68" cy="108" rx="34" ry="20" fill="#92400E" opacity="0.14" />
          <text x="0" y="-114" textAnchor="middle" fill="#1C1917" fontSize="13" fontWeight="bold" fontFamily="serif">
            BIÊN BẢN CẮT ĐIỆN
          </text>
          <text x="0" y="-94" textAnchor="middle" fill="#44403C" fontSize="9.5" fontFamily="monospace">
            Ngày: 28/03/2009
          </text>
          <line x1="-84" y1="-80" x2="84" y2="-80" stroke="#57473C" strokeWidth="1.4" opacity="0.6" />
          {/* Reason line */}
          <text x="-82" y="-48" fill="#1C1917" fontSize="10.5" fontFamily="serif">
            Lý do: Chủ hộ đã mất
          </text>
          <line x1="-82" y1="-24" x2="72" y2="-24" stroke="#57473C" strokeWidth="1.5" opacity="0.45" />
          <line x1="-82" y1="2" x2="64" y2="2" stroke="#57473C" strokeWidth="1.5" opacity="0.45" />
          <line x1="-82" y1="28" x2="48" y2="28" stroke="#57473C" strokeWidth="1.5" opacity="0.45" />
          {/* Red official stamp */}
          <g transform="translate(46, 86)">
            <circle cx="0" cy="0" r="28" fill="none" stroke="#991B1B" strokeWidth="2.2" opacity="0.72" />
            <circle cx="0" cy="0" r="21" fill="none" stroke="#DC2626" strokeWidth="1" opacity="0.6" />
            <text x="0" y="3" textAnchor="middle" fill="#991B1B" fontSize="7.5" fontFamily="monospace" fontWeight="bold" opacity="0.8">
              ĐÃ CẮT
            </text>
          </g>
          {/* Tiny handwritten margin note */}
          <text x="-98" y="128" fill="#7F1D1D" fontSize="8.5" fontFamily="serif" fontStyle="italic" opacity="0.9">
            {label ? label.slice(0, 22) : "Đèn vẫn sáng"}
          </text>
        </g>
      );

    case "prop_calendar_calculation_sheet":
      return (
        <g className="prop-calendar-calculation-sheet">
          {/* 2017 Wall Calendar tear-off sheet on left */}
          <g transform="translate(-85, -10) rotate(-6)">
            <rect x="-65" y="-92" width="130" height="184" rx="2" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" />
            <rect x="-65" y="-92" width="130" height="34" fill="#991B1B" />
            <text x="0" y="-70" textAnchor="middle" fill="#FEF2F2" fontSize="14" fontWeight="bold" fontFamily="monospace">
              2017 | T2 - T5
            </text>
            <text x="0" y="-12" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="bold" fontFamily="sans-serif">
              28 / 30 / 31
            </text>
            <line x1="-45" y1="15" x2="45" y2="15" stroke="#94A3B8" strokeWidth="1.5" />
            <text x="0" y="42" textAnchor="middle" fill="#334155" fontSize="12" fontFamily="monospace">
              13/28  15/31  14/30
            </text>
          </g>
          {/* Calculation scratch paper on right */}
          <g transform="translate(80, 12) rotate(4)">
            <rect x="-72" y="-98" width="144" height="196" rx="2" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
            <text x="-52" y="-62" fill="#1E293B" fontSize="13" fontFamily="monospace" fontWeight="bold">
              40W x 12h = 0.48
            </text>
            <line x1="-52" y1="-44" x2="54" y2="-44" stroke="#CBD5E1" strokeWidth="1.2" />
            <text x="-52" y="-20" fill="#991B1B" fontSize="14" fontFamily="monospace" fontWeight="bold">
              1 kWh / 30d -&gt; 3W
            </text>
            <circle cx="14" cy="-25" r="22" fill="none" stroke="#DC2626" strokeWidth="1.6" opacity="0.75" />
            <text x="-52" y="16" fill="#475569" fontSize="11" fontFamily="monospace">
              13d | 15d | 14d
            </text>
          </g>
          {/* Wooden pencil */}
          <g transform="translate(15, 115) rotate(22)">
            <rect x="-6" y="-80" width="12" height="145" rx="1.5" fill="#CA8A04" stroke="#422006" strokeWidth="1.5" />
            <polygon points="-6,65 6,65 0,85" fill="#FDE68A" stroke="#422006" strokeWidth="1" />
            <polygon points="-2,78 2,78 0,85" fill="#0F172A" />
          </g>
        </g>
      );

    case "prop_hand_drawn_alley_map":
      return (
        <g className="prop-hand-drawn-alley-map">
          {/* Second graph-paper sheet underneath */}
          <g transform="translate(32, -16) rotate(7)">
            <rect x="-95" y="-125" width="190" height="250" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
            {[-60, -30, 0, 30, 60].map((gx) => (
              <line key={gx} x1={gx} y1="-125" x2={gx} y2="125" stroke="#CBD5E1" strokeWidth="0.9" />
            ))}
          </g>
          {/* Primary graph-paper map of Alley 215 */}
          <g transform="translate(-22, 10) rotate(-4)">
            <rect x="-98" y="-128" width="196" height="256" fill="#F1F5F9" stroke="#334155" strokeWidth="2.4" />
            {[-64, -32, 0, 32, 64].map((gx) => (
              <line key={gx} x1={gx} y1="-128" x2={gx} y2="128" stroke="#CBD5E1" strokeWidth="0.9" />
            ))}
            {[-96, -64, -32, 0, 32, 64, 96].map((gy) => (
              <line key={gy} x1="-98" y1={gy} x2="98" y2={gy} stroke="#CBD5E1" strokeWidth="0.9" />
            ))}
            {/* Hand-drawn alley branches */}
            <path d="M -70 -90 L -70 90 M -70 -10 L 65 -10 L 65 55" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
            <text x="-62" y="-75" fill="#0F172A" fontSize="12" fontWeight="bold" fontFamily="monospace">
              HẺM 215
            </text>
            {/* Red circle on dead-end house 14/3 */}
            <circle cx="65" cy="55" r="20" fill="none" stroke="#DC2626" strokeWidth="2.5" />
            <text x="65" y="92" textAnchor="middle" fill="#991B1B" fontSize="13" fontWeight="bold" fontFamily="monospace">
              14/3
            </text>
          </g>
        </g>
      );

    case "prop_meter_dial_closeup":
      return (
        <g className="prop-meter-dial-closeup">
          {/* Outer bakelite/plastic meter casing */}
          <rect x="-135" y="-145" width="270" height="290" rx="18" fill="#18181B" stroke="#334155" strokeWidth="4" />
          {/* Circular glass dial window */}
          <circle cx="0" cy="-10" r="108" fill="#0F172A" stroke="#64748B" strokeWidth="4" />
          <circle cx="0" cy="-10" r="98" fill="#1E293B" />
          {/* Odometer number drum */}
          <rect x="-66" y="-62" width="132" height="32" rx="3" fill="#09090B" stroke="#475569" strokeWidth="2" />
          <text x="0" y="-40" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="bold" fontFamily="monospace" letterSpacing="4">
            {label ? label.slice(0, 10) : "05352"}
          </text>
          {/* Aluminum rotating disc & red marker */}
          <rect x="-74" y="8" width="148" height="12" rx="2" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-12" y="8" width="22" height="12" fill="#DC2626" />
          {/* Circular wet sleeve wipe swirls & condensation droplets on glass */}
          <path d="M -54 -10 A 54 54 0 1 1 38 28" fill="none" stroke="#E2E8F0" strokeWidth="2.5" opacity="0.45" strokeDasharray="34 10" />
          <path d="M -36 -25 A 38 38 0 1 0 42 4" fill="none" stroke="#CBD5E1" strokeWidth="1.8" opacity="0.38" />
          {[
            [-72, -55],
            [68, -62],
            [78, 35],
            [-64, 52],
          ].map(([dx, dy], i) => (
            <circle key={i} cx={dx} cy={dy} r="3" fill="#E2E8F0" opacity="0.55" />
          ))}
        </g>
      );

    case "prop_krama_bundle_topdown": {
      const isOpenVariant = Boolean(label && /mở|open|gỡ|unwrap/i.test(label));
      return (
        <g className="prop-krama-bundle-topdown">
          {/* Outer dusty altar rim contrasting with wiped-clean center wood */}
          <rect x="-190" y="-170" width="380" height="340" rx="14" fill="#1E293B" opacity="0.22" />
          {[
            [-172, -148], [-148, -156], [160, -145], [176, -120],
            [-168, 146], [-136, 154], [154, 148], [174, 126],
            [-178, 12], [178, -18],
          ].map(([dx, dy], idx) => (
            <circle key={idx} cx={dx} cy={dy} r="2.2" fill="#94A3B8" opacity="0.45" />
          ))}
          {/* Clean polished wood surface halo around the bundle */}
          <ellipse cx="0" cy="4" rx="142" ry="124" fill="#2A1D15" opacity="0.88" stroke="#3F2B1F" strokeWidth="2" />
          {/* Soft drop shadow */}
          <ellipse cx="4" cy="14" rx="102" ry="84" fill="#000000" opacity="0.55" />

          {isOpenVariant ? (
            <g className="krama-unwrapped-urn">
              {/* Unfolded checkered krama cloth draped across the altar */}
              <path
                d="M -126 -36 Q -75 -112 18 -104 Q 108 -96 132 -18 Q 142 66 74 108 Q -18 122 -106 82 Q -146 26 -126 -36 Z"
                fill="#1E293B"
                stroke="#09090B"
                strokeWidth="2.5"
              />
              {/* Black & white checkered krama grid */}
              {[-75, -40, -5, 30, 65].map((gx) => (
                <line key={`vx-${gx}`} x1={gx} y1="-92" x2={gx - 12} y2="96" stroke="#CBD5E1" strokeWidth="2" opacity="0.32" />
              ))}
              {[-60, -25, 10, 45, 78].map((gy) => (
                <line key={`hy-${gy}`} x1="-112" y1={gy} x2="112" y2={gy + 6} stroke="#94A3B8" strokeWidth="2" opacity="0.35" />
              ))}
              {/* Small glazed ceramic ash urn revealed in center (top-down) */}
              <circle cx="0" cy="0" r="46" fill="#334155" stroke="#0F172A" strokeWidth="3" />
              <circle cx="0" cy="0" r="36" fill="#475569" stroke="#1E293B" strokeWidth="2" />
              <circle cx="0" cy="0" r="14" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
              <path d="M -24 -18 A 28 28 0 0 1 18 -24" fill="none" stroke="#CBD5E1" strokeWidth="2.5" opacity="0.5" />
            </g>
          ) : (
            <g className="krama-knotted-bundle">
              {/* Round tightly tied krama cloth bundle (top-down) */}
              <path
                d="M -98 -12 C -104 -78, -54 -116, 0 -116 C 58 -116, 106 -76, 102 -8 C 98 62, 54 108, 0 108 C -56 108, -94 64, -98 -12 Z"
                fill="#1E293B"
                stroke="#09090B"
                strokeWidth="3"
              />
              {/* Checkered krama pattern */}
              {[-66, -34, 0, 34, 66].map((gx) => (
                <line key={`kx-${gx}`} x1={gx} y1="-96" x2={gx} y2="92" stroke="#CBD5E1" strokeWidth="2.4" opacity="0.36" />
              ))}
              {[-72, -38, -4, 30, 64].map((gy) => (
                <line key={`ky-${gy}`} x1="-88" y1={gy} x2="88" y2={gy} stroke="#94A3B8" strokeWidth="2.4" opacity="0.38" />
              ))}
              {/* Fabric tension folds converging to center dead knot */}
              <path d="M -72 -58 Q -28 -24 0 -4 M 74 -54 Q 30 -22 0 -4 M -70 62 Q -26 26 0 -4 M 70 58 Q 26 24 0 -4" fill="none" stroke="#09090B" strokeWidth="2.2" opacity="0.65" />
              {/* Tight dead knot at crown */}
              <circle cx="0" cy="-4" r="22" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
              <path d="M -10 -14 L -48 -46 L -18 -26 Z M 10 -14 L 48 -46 L 18 -26 Z" fill="#1E293B" stroke="#475569" strokeWidth="1.8" />
              <path d="M -8 6 L -38 38 L -14 18 Z M 8 6 L 38 38 L 14 18 Z" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            </g>
          )}
        </g>
      );
    }

    case "prop_meter_dial_05352_closeup":
      return (
        <g className="prop-meter-dial-05352-closeup">
          {/* Outer bakelite/plastic meter casing */}
          <rect x="-135" y="-145" width="270" height="290" rx="18" fill="#18181B" stroke="#334155" strokeWidth="4" />
          {/* Clean dry circular glass dial window (no condensation/wet wipe marks) */}
          <circle cx="0" cy="-10" r="108" fill="#0F172A" stroke="#64748B" strokeWidth="4" />
          <circle cx="0" cy="-10" r="98" fill="#1E293B" />
          {/* Odometer number drum displaying 05352 */}
          <rect x="-66" y="-62" width="132" height="32" rx="3" fill="#09090B" stroke="#475569" strokeWidth="2" />
          <text x="0" y="-40" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="bold" fontFamily="monospace" letterSpacing="4">
            {label ? label.slice(0, 10) : "05352"}
          </text>
          {/* Aluminum rotating disc & ultra-slow red marker (3W load) */}
          <rect x="-74" y="8" width="148" height="12" rx="2" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.5" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-24,0; 24,0; -24,0"
              dur="14s"
              repeatCount="indefinite"
            />
            <rect x="-11" y="8" width="22" height="12" fill="#DC2626" />
          </g>
          {/* Clean dry glass specular highlight */}
          <path d="M -68 -52 L -24 -88 M -52 -42 L -16 -72" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" opacity="0.16" />
        </g>
      );

    case "prop_four_seal_clearance_order":
      return (
        <g className="prop-four-seal-clearance-order" transform="rotate(-2)">
          {/* Quarter-folded clearance order sheet smoothed flat */}
          <path d="M -114 -148 L 112 -146 L 114 148 L -112 146 Z" fill="#D8D5CC" stroke="#475569" strokeWidth="2.5" />
          {/* Quarter-fold crease lines */}
          <line x1="0" y1="-146" x2="0" y2="146" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.45" />
          <line x1="-112" y1="0" x2="112" y2="0" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.45" />
          {/* Document header */}
          <text x="0" y="-114" textAnchor="middle" fill="#1E293B" fontSize="13" fontWeight="bold" fontFamily="serif" letterSpacing="0.8">
            LỆNH THÔNG QUAN
          </text>
          <text x="0" y="-94" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="monospace">
            Số: BN-8402 / HẢI QUAN
          </text>
          <line x1="-86" y1="-82" x2="86" y2="-82" stroke="#475569" strokeWidth="1.3" opacity="0.6" />
          {/* Body lines */}
          <line x1="-84" y1="-56" x2="82" y2="-56" stroke="#334155" strokeWidth="1.5" opacity="0.5" />
          <line x1="-84" y1="-34" x2="74" y2="-34" stroke="#334155" strokeWidth="1.5" opacity="0.5" />
          <line x1="-84" y1="-12" x2="62" y2="-12" stroke="#334155" strokeWidth="1.5" opacity="0.5" />
          <line x1="-84" y1="14" x2="78" y2="14" stroke="#334155" strokeWidth="1.5" opacity="0.45" />
          {/* Four aligned square seal boxes at bottom */}
          {[-90, -42, 6].map((bx, idx) => (
            <g key={idx} transform={`translate(${bx}, 48)`}>
              <rect x="0" y="0" width="40" height="44" fill="none" stroke="#334155" strokeWidth="1.3" opacity="0.7" />
              <circle cx="20" cy="22" r="14" fill="none" stroke="#991B1B" strokeWidth="1.8" opacity="0.78" />
              <circle cx="20" cy="22" r="9.5" fill="none" stroke="#DC2626" strokeWidth="0.9" opacity="0.65" />
              <text x="20" y="24.5" textAnchor="middle" fill="#991B1B" fontSize="6" fontFamily="monospace" fontWeight="bold" opacity="0.82">
                {idx === 0 ? "KIỂM" : idx === 1 ? "KHO" : "CẢNG"}
              </text>
            </g>
          ))}
          {/* 4th box (outermost right): faint ash-gray rectangular frame with 407 and two ultra-thin parallel slashes */}
          <g transform="translate(54, 48)">
            <rect x="0" y="0" width="40" height="44" fill="none" stroke="#334155" strokeWidth="1.3" opacity="0.7" />
            <rect x="5" y="10" width="30" height="24" fill="none" stroke="#64748B" strokeWidth="1.2" opacity="0.52" />
            <text x="20" y="26" textAnchor="middle" fill="#64748B" fontSize="10" fontFamily="monospace" fontWeight="bold" opacity="0.62">
              {label ? label.slice(0, 6) : "407"}
            </text>
            <line x1="8" y1="36" x2="26" y2="8" stroke="#64748B" strokeWidth="0.7" opacity="0.55" />
            <line x1="14" y1="36" x2="32" y2="8" stroke="#64748B" strokeWidth="0.7" opacity="0.55" />
          </g>
        </g>
      );
  }
}
