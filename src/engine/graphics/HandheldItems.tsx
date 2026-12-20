import React from "react";
import type { HeldItemId } from "../types";
import { COLOR_PALETTE } from "../constants";

export interface HeldItemMeta {
  id: HeldItemId;
  name: string;
  desc: string;
}

export const HELD_ITEM_CATALOG: HeldItemMeta[] = [
  { id: "none", name: "Không cầm đồ vật", desc: "Hai tay trống không" },
  { id: "item_storm_lantern", name: "Đèn bão sắt cổ phát sáng", desc: "Quầng sáng vàng ấm soi rọi màn sương" },
  { id: "item_paper_lantern", name: "Đèn lồng giấy đỏ cầm tay", desc: "Đèn lồng cán gỗ tỏa ánh đỏ ma mị" },
  { id: "item_soul_candle", name: "Nến cầu hồn sáp chảy", desc: "Ngọn lửa lân tinh lập lòe trên đĩa đồng" },
  { id: "item_peach_wood_sword", name: "Kiếm gỗ đào trừ tà", desc: "Kiếm đạo sĩ khắc ấn chú & tua chỉ đỏ" },
  { id: "item_yellow_talisman", name: "Lá bùa vàng trấn yểm", desc: "Bùa giấy vàng viết chữ chu sa giơ tay" },
  { id: "item_rusty_sickle", name: "Liềm gỉ vương máu", desc: "Lưỡi liềm rỉ sét sắc lạnh mang dấu máu" },
  { id: "item_ritual_bell", name: "Chuông đồng triệu hồn", desc: "Chuông Tam Thanh dùng trong nghi lễ gọi hồn" },
  { id: "item_tattered_doll", name: "Búp bê vải rách kinh dị", desc: "Búp bê mất đầu bằng vải bố khâu vá" },
  { id: "item_tattered_umbrella", name: "Ô giấy dầu cổ rách nát", desc: "Cây dù cổ rách tơi tả che sương đêm" },
  { id: "item_flashlight", name: "Đèn pin rọi nón sáng kinh dị", desc: "Đèn pin hiện đại phát luồng sáng hình nón rọi bóng đêm" },
  { id: "item_scalpel", name: "Dao mổ phẫu thuật sắc lạnh", desc: "Dao mổ kim loại sáng loáng vương vệt máu" },
  { id: "item_smartphone", name: "Điện thoại di động phát sáng", desc: "Màn hình smartphone xanh lạnh ma mị soi tỏ bóng đêm" },
  { id: "item_severed_head", name: "Thủ cấp đứt lìa vương máu", desc: "Đầu người bị chém đứt túm tóc xách tay, mắt trợn trừng, máu rỉ giọt" },
  { id: "item_mysterious_note", name: "Mẩu giấy bí ẩn vương máu", desc: "Mẩu giấy / lá thư cũ nát viết thông điệp rùng rợn trên tay" },
  { id: "item_offering_toys", name: "Nải chuối & đồ chơi đất nung cúng cô hồn", desc: "Mẹt lá chuối đựng nải chuối cùng bộ đồ chơi đất nung nhỏ và nén hương cúng cô hồn" },
  { id: "item_areca_palm_fan", name: "Quạt mo cau", desc: "Chiếc quạt mo cau quê nhà khô sạm, phe phẩy trong đêm hè oi bức" },
  { id: "item_fresh_ginger", name: "Lát gừng tươi", desc: "Lát gừng vàng tươi tỏa hơi ấm giữ khí chống lại tà khí ban đêm" },
  { id: "item_oil_lamp", name: "Đèn dầu hột vịt cầm tay", desc: "Đèn dầu hột vịt thủy tinh thon eo cầm tay, ngọn lửa vàng cam leo lét soi tỏ bóng đêm" },
  { id: "item_steel_pen", name: "Bút sắt cầm tay", desc: "Bút bi vỏ kim loại sáng mảnh bóng thép" },
  { id: "item_thermos_flask", name: "Bình giữ nhiệt trà gừng", desc: "Bình giữ nhiệt trụ tối màu tỏa hơi ấm nhạt" },
  { id: "item_black_umbrella", name: "Ô đen bản rộng sờn quai gỗ cong", desc: "Ô hiện đại tán rộng đen đặc cán gỗ cong" },
  { id: "item_brass_lighter", name: "Bật lửa đồng cũ lóe lửa vàng", desc: "Bật lửa nắp gập vỏ đồng thau xỉn màu" },
  { id: "item_vintage_camera", name: "Máy ảnh cơ cũ không kết nối mạng", desc: "Máy ảnh phim cơ hộp đen bạc ống kính tròn" },
  { id: "item_bolt_cutters", name: "Kìm cắt sắt nhỏ", desc: "Kìm cắt dây chì/cáp thép cán cao su tối màu" },
  { id: "item_walkie_talkie", name: "Bộ đàm cầm tay", desc: "Bộ đàm cảng màu đen có ăng-ten và đèn báo đỏ" },
  { id: "item_wrapped_tin_box", name: "Hộp thiếc quấn ba lớp vải dầu nâu", desc: "Hộp thiếc dày quấn 3 lớp vải dầu nâu buộc dây dù" },
  { id: "item_box_cutter", name: "Dao rọc giấy", desc: "Dao rọc giấy văn phòng lưỡi thép mảnh" },
  { id: "item_brown_ledger_book", name: "Cuốn sổ cái bìa cứng nâu khâu chỉ sáp", desc: "Sổ cái bìa cứng nâu sẫm gáy khâu chỉ sáp đen" },
  { id: "item_brass_key_bunch", name: "Chùm 3 chìa khóa đồng buộc chỉ đỏ", desc: "Chùm 3 chìa khóa đồng xâu chỉ đỏ & thẻ MX - TỦ 14" },
  { id: "item_four_stamp_permit", name: "Tờ lệnh miễn kiểm 4 con dấu", desc: "Tờ giấy trắng ngà gấp tư đóng 4 ô vuông dấu" },
  { id: "item_cargo_stub_note", name: "Cuống phiếu 8402 / Mẩu lịch bàn mực xanh", desc: "Mảnh giấy cuống phiếu ẩm mưa mực tím 8402" },
  { id: "item_cracked_phone_evidence", name: "Điện thoại vỡ kính dính bùn hiện cuộc gọi 18s", desc: "Điện thoại cũ nứt màn hình dính bùn hiện 02:28 (18s)" },
  { id: "item_eyeglasses_cleaning_cloth", name: "Cặp kính gọng mảnh & miếng vải lụa xám", desc: "Kính gọng kim loại mảnh kèm vải lụa xám" },
  { id: "item_blue_wax_pencil", name: "Bút chì sáp xanh biển nhạt", desc: "Bút chì sáp vỏ gỗ ngắn màu xanh biển nhạt" },
  { id: "item_lit_cigarette", name: "Điếu thuốc lá đang cháy", desc: "Điếu thuốc trắng lập lòe than đỏ cam và vệt khói" },
  { id: "item_motorbike_key_bunch", name: "Chùm chìa khóa xe máy", desc: "Chùm chìa khóa xe gắn móc nhựa cũ" },
  { id: "item_dossier_folder", name: "Tập hồ sơ kẹp mật / biên bản", desc: "Cặp bìa kẹp hồ sơ niêm phong hải quan" },
  { id: "item_cut_grey_seal", name: "Sợi dây chì niêm phong xám đứt", desc: "Vòng dây chì niêm phong xám đục đã bấm đứt" },
];

interface HandheldItemRendererProps {
  itemId?: HeldItemId;
  scale?: number;
}

/**
 * Pure SVG/JSX procedural handheld props anchored at [0, 0] = character palm grip point.
 * Attached directly inside ArmsRig hand socket so CSS animations and facing flips move it in lockstep.
 */
export const HandheldItemRenderer: React.FC<HandheldItemRendererProps> = ({
  itemId = "none",
  scale = 1,
}) => {
  if (!itemId || itemId === "none") return null;

  return (
    <g transform={`scale(${scale})`} className="handheld-item-root">
      {renderHeldItemSvg(itemId)}
    </g>
  );
};

function renderHeldItemSvg(itemId: Exclude<HeldItemId, "none">) {
  switch (itemId) {
    case "item_storm_lantern":
      return (
        <g className="held-storm-lantern anim-sway-subtle">
          {/* Warm atmospheric glow */}
          <circle cx="0" cy="34" r="56" fill="url(#lantern-warm-glow)" opacity="0.68" />
          {/* Bail wire hooking palm [0, 0] */}
          <path
            d="M -6 0 C -8 10, -10 14, -7 18 L 7 18 C 10 14, 8 10, 6 0"
            fill="none"
            stroke="#334155"
            strokeWidth="2.2"
          />
          <circle cx="0" cy="0" r="3" fill="#475569" />
          {/* Lantern chimney & dome */}
          <path d="M -9 18 L 9 18 L 6 12 L -6 12 Z" fill="#1E293B" stroke="#090B0E" strokeWidth="1.2" />
          <rect x="-12" y="18" width="24" height="5" rx="2" fill="#0F172A" />
          {/* Glowing glass chamber */}
          <path
            d="M -10 23 C -13 31, -13 40, -9 46 L 9 46 C 13 40, 13 31, 10 23 Z"
            fill="#FDE047"
            opacity="0.92"
            stroke="#78350F"
            strokeWidth="1.5"
          />
          {/* Inner flame */}
          <path d="M 0 28 C 3 34, 3 41, 0 43 C -3 41, -3 34, 0 28 Z" fill="#FFFBEB" className="anim-flicker-ember" />
          {/* Protective cage ribs & base */}
          <line x1="-10" y1="23" x2="-9" y2="46" stroke="#1E293B" strokeWidth="1.6" />
          <line x1="0" y1="23" x2="0" y2="46" stroke="#1E293B" strokeWidth="1.2" opacity="0.8" />
          <line x1="10" y1="23" x2="9" y2="46" stroke="#1E293B" strokeWidth="1.6" />
          <rect x="-13" y="46" width="26" height="7" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        </g>
      );

    case "item_paper_lantern":
      return (
        <g className="held-paper-lantern">
          {/* Carrying bamboo stick held at [0,0] extending forward */}
          <line x1="-8" y1="3" x2="40" y2="-14" stroke="#4A3525" strokeWidth="3.5" strokeLinecap="round" />
          {/* Hanging red paper lantern */}
          <g transform="translate(38, -13)" className="anim-sway-subtle">
            <circle cx="0" cy="30" r="46" fill="url(#blood-moon-glow-radial)" opacity="0.65" />
            <line x1="0" y1="0" x2="0" y2="12" stroke="#D4AF37" strokeWidth="1.8" />
            <rect x="-8" y="12" width="16" height="4" rx="1" fill="#0F172A" />
            <ellipse cx="0" cy="29" rx="14" ry="17" fill="#B91C1C" stroke="#450A0A" strokeWidth="1.4" />
            <ellipse cx="0" cy="29" rx="8" ry="12" fill="#F59E0B" opacity="0.65" className="anim-flicker-ember" />
            <path d="M -12 22 Q 0 25 12 22" fill="none" stroke="#450A0A" strokeWidth="1" />
            <path d="M -13 30 Q 0 33 13 30" fill="none" stroke="#450A0A" strokeWidth="1" />
            <path d="M -11 38 Q 0 41 11 38" fill="none" stroke="#450A0A" strokeWidth="1" />
            <rect x="-7" y="45" width="14" height="4" rx="1" fill="#0F172A" />
            {/* Tassel */}
            <line x1="0" y1="49" x2="0" y2="63" stroke={COLOR_PALETTE.accent_bright_red} strokeWidth="2.5" />
          </g>
        </g>
      );

    case "item_soul_candle":
      return (
        <g className="held-soul-candle">
          {/* Eerie spirit glow */}
          <circle cx="0" cy="-42" r="44" fill="url(#candle-eerie-glow)" opacity="0.7" />
          {/* Bronze saucer handle */}
          <ellipse cx="0" cy="2" rx="12" ry="4" fill="#92400E" stroke="#451A03" strokeWidth="1.2" />
          <path d="M -12 2 C -18 2, -18 11, -11 10" fill="none" stroke="#B45309" strokeWidth="2.4" />
          {/* Melted wax candle stick */}
          <rect x="-5" y="-32" width="10" height="33" rx="1.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          {/* Wax drips */}
          <path d="M -5 -26 Q -7 -16 -5 -12" stroke="#CBD5E1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M 5 -22 Q 7 -10 5 -6" stroke="#CBD5E1" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* Wick & Flame */}
          <line x1="0" y1="-32" x2="0" y2="-36" stroke="#0F172A" strokeWidth="1.5" />
          <path
            d="M 0 -49 C 5 -42, 4 -36, 0 -35 C -4 -36, -5 -42, 0 -49 Z"
            fill="#FDE047"
            className="anim-flicker-ember"
          />
          <circle cx="0" cy="-40" r="2.2" fill="#ECFDF5" />
        </g>
      );

    case "item_peach_wood_sword":
      return (
        <g className="held-peach-sword" transform="rotate(-38)">
          {/* Tassel dangling from pommel */}
          <path d="M 0 12 Q -6 22 -3 30" stroke={COLOR_PALETTE.accent_bright_red} strokeWidth="2.5" fill="none" />
          {/* Hilt & Pommel */}
          <rect x="-3" y="-6" width="6" height="18" rx="1.5" fill="#451A03" stroke="#1C0F07" strokeWidth="1" />
          <circle cx="0" cy="12" r="4" fill="#D4AF37" />
          {/* Bronze guard */}
          <polygon points="-13,-7 13,-7 9,-12 -9,-12" fill="#D4AF37" stroke="#78350F" strokeWidth="1" />
          {/* Dark crimson-brown peach wood blade pointing up */}
          <polygon
            points="-5,-12 5,-12 3,-92 0,-104 -3,-92"
            fill="#5C2318"
            stroke="#1C0C0E"
            strokeWidth="1.3"
          />
          <line x1="0" y1="-18" x2="0" y2="-92" stroke="#D4AF37" strokeWidth="1.1" strokeDasharray="5,4" opacity="0.85" />
          {/* Red spirit binding near guard */}
          <rect x="-4.5" y="-22" width="9" height="5" fill={COLOR_PALETTE.accent_blood_red} />
        </g>
      );

    case "item_yellow_talisman":
      return (
        <g className="held-yellow-talisman" transform="rotate(14)">
          <circle cx="0" cy="-26" r="30" fill="url(#lantern-warm-glow)" opacity="0.35" />
          <g className="anim-sway-subtle">
            <polygon
              points="-9,4 9,4 11,-50 4,-54 0,-49 -4,-54 -11,-50"
              fill={COLOR_PALETTE.accent_talisman_yellow}
              stroke="#854D0E"
              strokeWidth="1"
            />
            <line x1="0" y1="-44" x2="0" y2="-6" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="2.4" />
            <line x1="-6" y1="-34" x2="6" y2="-34" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.8" />
            <line x1="-5" y1="-22" x2="5" y2="-22" stroke={COLOR_PALETTE.accent_blood_red} strokeWidth="1.8" />
            <circle cx="0" cy="-12" r="2.6" fill={COLOR_PALETTE.accent_blood_red} />
          </g>
        </g>
      );

    case "item_rusty_sickle":
      return (
        <g className="held-rusty-sickle" transform="rotate(-12)">
          {/* Worn wooden grip */}
          <rect x="-3.5" y="-16" width="7" height="28" rx="2" fill="#4A3222" stroke="#1A110B" strokeWidth="1" />
          <circle cx="0" cy="-16" r="4" fill="#334155" />
          {/* Curved rusty crescent blade */}
          <path
            d="M 0 -18 C 30 -32, 50 -20, 44 12 C 36 -8, 22 -14, 0 -10 Z"
            fill="#475569"
            stroke="#0F172A"
            strokeWidth="1.4"
          />
          {/* Inner sharp edge & rust patches */}
          <path d="M 3 -12 C 23 -15, 36 -8, 43 9" fill="none" stroke="#94A3B8" strokeWidth="1.3" />
          {/* Blood stain at blade tip */}
          <path d="M 41 0 C 46 4, 46 11, 43 13 C 40 9, 40 4, 41 0 Z" fill={COLOR_PALETTE.accent_blood_red} />
        </g>
      );

    case "item_ritual_bell":
      return (
        <g className="held-ritual-bell anim-sway-subtle">
          {/* Ornate pronged handle */}
          <rect x="-2.5" y="-12" width="5" height="18" rx="1.5" fill="#B45309" stroke="#451A03" strokeWidth="1" />
          <circle cx="0" cy="-14" r="3.5" fill="#D4AF37" />
          {/* Crimson cord knot */}
          <rect x="-4" y="2" width="8" height="4" rx="1" fill={COLOR_PALETTE.accent_blood_red} />
          {/* Flared bronze bell */}
          <path
            d="M -7 6 L 7 6 C 10 18, 15 26, 17 31 L -17 31 C -15 26, -10 18, -7 6 Z"
            fill="#D4AF37"
            stroke="#78350F"
            strokeWidth="1.4"
          />
          <line x1="-11" y1="20" x2="11" y2="20" stroke="#78350F" strokeWidth="2" />
          <circle cx="0" cy="32" r="3" fill="#451A03" />
        </g>
      );

    case "item_tattered_doll":
      return (
        <g className="held-tattered-doll" transform="translate(2, 16) rotate(14)">
          <ellipse cx="0" cy="0" rx="8.5" ry="14" fill="#8C7355" stroke="#2D2218" strokeWidth="1.1" />
          <line x1="-6" y1="-5" x2="-15" y2="5" stroke="#8C7355" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="6" y1="-5" x2="15" y2="5" stroke="#8C7355" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="-4" y1="12" x2="-6" y2="23" stroke="#8C7355" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="4" y1="12" x2="6" y2="23" stroke="#8C7355" strokeWidth="3.5" strokeLinecap="round" />
          {/* Severed neck stitch & blood spot */}
          <circle cx="0" cy="-14" r="3.4" fill={COLOR_PALETTE.accent_blood_red} />
          <line x1="-4" y1="-2" x2="4" y2="6" stroke="#2D2218" strokeWidth="1" />
          <line x1="4" y1="-2" x2="-4" y2="6" stroke="#2D2218" strokeWidth="1" />
        </g>
      );

    case "item_tattered_umbrella":
      return (
        <g className="held-tattered-umbrella" transform="rotate(-18)">
          {/* Hook handle at palm */}
          <path d="M 0 0 L 0 12 C 0 18, -8 18, -8 12" fill="none" stroke="#451A03" strokeWidth="3.2" strokeLinecap="round" />
          {/* Bamboo shaft going upward */}
          <line x1="0" y1="0" x2="0" y2="-92" stroke="#5C4033" strokeWidth="3.2" />
          {/* Tattered oil-paper canopy */}
          <path
            d="M -58 -62 C -45 -88, -20 -96, 0 -92 C 20 -96, 45 -88, 58 -62 L 42 -66 L 32 -56 L 18 -66 L 0 -58 L -14 -67 L -30 -55 L -44 -66 Z"
            fill="#1F1614"
            stroke="#090B0E"
            strokeWidth="1.5"
          />
          {/* Exposed bamboo ribs */}
          <line x1="0" y1="-92" x2="-42" y2="-65" stroke="#78350F" strokeWidth="1.2" opacity="0.8" />
          <line x1="0" y1="-92" x2="-16" y2="-64" stroke="#78350F" strokeWidth="1.2" opacity="0.8" />
          <line x1="0" y1="-92" x2="18" y2="-64" stroke="#78350F" strokeWidth="1.2" opacity="0.8" />
          <line x1="0" y1="-92" x2="42" y2="-65" stroke="#78350F" strokeWidth="1.2" opacity="0.8" />
          {/* Top finial */}
          <polygon points="-3,-92 3,-92 0,-102" fill="#451A03" />
        </g>
      );

    case "item_flashlight":
      return (
        <g className="held-flashlight">
          {/* Tactical Flashlight Body held at palm [0, 0] */}
          <rect x="-18" y="-5" width="34" height="10" rx="2" fill="#0A0C10" stroke="#334155" strokeWidth="1.2" />
          <line x1="-12" y1="-5" x2="-12" y2="5" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="-6" y1="-5" x2="-6" y2="5" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="0" y1="-5" x2="0" y2="5" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="6" y1="-5" x2="6" y2="5" stroke="#1E293B" strokeWidth="1.5" />
          <rect x="-22" y="-4" width="4" height="8" rx="1" fill="#1E293B" />
          <polygon points="16,-5 26,-9 26,9 16,5" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <ellipse cx="26" cy="0" rx="2" ry="9" fill="#F8FAFC" className="anim-flicker-ember" />

          {/* Conical Light Beam */}
          <path
            d="M 27 -8 L 380 -85 L 380 85 L 27 8 Z"
            fill="url(#flashlight-beam-glow)"
            style={{ mixBlendMode: "screen", pointerEvents: "none" }}
          />
          {/* Dust motes */}
          <g opacity="0.6">
            <circle cx="80" cy="-12" r="1.5" fill="#FFFFFF" />
            <circle cx="150" cy="18" r="1.8" fill="#FFFFFF" />
            <circle cx="230" cy="-25" r="1.2" fill="#FFFFFF" />
            <circle cx="310" cy="15" r="2" fill="#FFFFFF" />
          </g>
        </g>
      );

    case "item_scalpel":
      return (
        <g className="held-scalpel">
          {/* Surgical Handle held at [0, 0] */}
          <path
            d="M -24 -2 L 8 -2 L 10 3 L -24 3 Z"
            fill="#94A3B8"
            stroke="#475569"
            strokeWidth="1"
          />
          <line x1="-16" y1="-1" x2="-16" y2="2" stroke="#334155" strokeWidth="1" />
          <line x1="-10" y1="-1" x2="-10" y2="2" stroke="#334155" strokeWidth="1" />
          <line x1="-4" y1="-1" x2="-4" y2="2" stroke="#334155" strokeWidth="1" />
          <polygon points="8,-3 14,-2 14,2 8,3" fill="#64748B" />
          {/* Scalpel Blade */}
          <path
            d="M 14 -2 L 28 -2 C 32 0, 32 3, 26 4 L 14 3 Z"
            fill="#F1F5F9"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <line x1="14" y1="3" x2="26" y2="4" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="27" cy="2" r="1.5" fill={COLOR_PALETTE.accent_blood_red} />
        </g>
      );

    case "item_smartphone":
      return (
        <g className="held-smartphone">
          {/* Ambient Radial Aura around Phone */}
          <circle cx="6" cy="-8" r="48" fill="url(#smartphone-glow-radial)" opacity="0.65" pointerEvents="none" />

          {/* Forward Conical Light Beam cast from glowing screen */}
          <polygon
            points="12,-20 220,-75 220,55 12,6"
            fill="url(#smartphone-beam-glow)"
            style={{ mixBlendMode: "screen", pointerEvents: "none" }}
            opacity="0.48"
          />

          {/* Floating Atmospheric Dust Specks in screen beam */}
          <g opacity="0.6" pointerEvents="none">
            <circle cx="55" cy="-18" r="1.2" fill="#E0F2FE" />
            <circle cx="110" cy="8" r="1.6" fill="#BAE6FD" />
            <circle cx="165" cy="-28" r="1.1" fill="#E0F2FE" />
            <circle cx="195" cy="22" r="1.4" fill="#BAE6FD" />
          </g>

          {/* Phone Chassis / Slim Bezel anchored at palm [0, 0] */}
          <g transform="rotate(-12, 4, -4)">
            {/* Outer Case / Bumper */}
            <rect
              x="-4"
              y="-26"
              width="18"
              height="36"
              rx="4"
              fill="#090D16"
              stroke="#334155"
              strokeWidth="1.2"
            />
            {/* Volume / Power Button bumps */}
            <rect x="-5.5" y="-18" width="1.5" height="5" rx="0.5" fill="#475569" />
            <rect x="-5.5" y="-11" width="1.5" height="5" rx="0.5" fill="#475569" />
            <rect x="14" y="-15" width="1.5" height="7" rx="0.5" fill="#475569" />

            {/* Glowing Smartphone Display Screen */}
            <rect
              x="-1.5"
              y="-23"
              width="13"
              height="30"
              rx="2.5"
              fill="#0369A1"
              stroke="#0284C7"
              strokeWidth="0.8"
            />
            {/* Bright screen light wash */}
            <rect
              x="-0.5"
              y="-22"
              width="11"
              height="28"
              rx="1.5"
              fill="#38BDF8"
              opacity="0.85"
              className="anim-flicker-ember"
            />

            {/* Top Speaker Slit & Front Camera Notch */}
            <rect x="3" y="-22" width="4" height="1" rx="0.5" fill="#090D16" />
            <circle cx="8.5" cy="-21.5" r="0.6" fill="#090D16" />

            {/* Status Bar Indicators */}
            <line x1="1" y1="-19.5" x2="3.5" y2="-19.5" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.9" />
            <rect x="7.5" y="-20" width="3" height="1.2" rx="0.4" fill="#FFFFFF" opacity="0.9" />

            {/* Screen Content: Eerie Incoming Midnight Call */}
            {/* Pulsing red caller avatar / warning indicator */}
            <circle cx="5" cy="-13" r="3" fill="#DC2626" className="anim-pulse-eerie" />
            <circle cx="5" cy="-13" r="1.4" fill="#FEF2F2" />

            {/* Call Action Icons (Green Accept & Red Decline buttons) */}
            <circle cx="2" cy="-4" r="1.6" fill="#16A34A" />
            <circle cx="8" cy="-4" r="1.6" fill="#DC2626" />
            <path d="M 1.2 -4 L 2.8 -4" stroke="#FFFFFF" strokeWidth="0.6" strokeLinecap="round" />
            <path d="M 7.2 -4 L 8.8 -4" stroke="#FFFFFF" strokeWidth="0.6" strokeLinecap="round" />
          </g>
        </g>
      );

    case "item_severed_head":
      return (
        <g className="held-severed-head anim-sway-subtle">
          {/* Blood drips falling toward ground */}
          <path d="M -2 38 L -3 49" stroke="#991B1B" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="-3" cy="51" r="1.3" fill="#991B1B" />
          <path d="M 3 38 L 4 46" stroke="#DC2626" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="4" cy="48" r="1.1" fill="#DC2626" />
          <circle cx="0" cy="54" r="0.9" fill="#7F1D1D" className="anim-pulse-slow" />

          {/* Hair clump held tightly in palm socket [0, 0] */}
          <ellipse cx="0" cy="0" rx="4.5" ry="3.5" fill="#0A0A0C" />
          <path
            d="M -5 1 C -7 8, -9 16, -11 26 L 11 26 C 9 16, 7 8, 5 1 Z"
            fill="#0F172A"
          />

          {/* Severed Head Skull Base */}
          <ellipse cx="0" cy="22" rx="11" ry="14" fill="#CBD5E1" stroke="#0A0A0C" strokeWidth="1.2" />

          {/* Messy wet hair hanging down and framing face */}
          <path
            d="M -11 12 C -15 22, -14 36, -10 46 C -9 36, -9 22, -6 14 Z"
            fill="#09090B"
          />
          <path
            d="M 11 12 C 15 22, 14 36, 10 46 C 9 36, 9 22, 6 14 Z"
            fill="#09090B"
          />
          {/* Bangs across forehead */}
          <path
            d="M -9 11 Q 0 16 9 11 Q 0 13 -9 11 Z"
            fill="#0A0A0C"
          />

          {/* Dead horrified eyes */}
          <ellipse cx="-4" cy="20" rx="3" ry="2.5" fill="#0F172A" />
          <circle cx="-4" cy="20" r="1.6" fill="#F8FAFC" />
          <circle cx="-4" cy="20" r="0.7" fill="#450A0A" />
          <ellipse cx="4" cy="20" rx="3" ry="2.5" fill="#0F172A" />
          <circle cx="4" cy="20" r="1.6" fill="#F8FAFC" />
          <circle cx="4" cy="20" r="0.7" fill="#450A0A" />

          {/* Bleeding tear trails down dead cheeks */}
          <path d="M -4 22 L -4.5 32" stroke="#991B1B" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 4 22 L 4.5 31" stroke="#991B1B" strokeWidth="1.2" strokeLinecap="round" />

          {/* Gaping dead slack mouth */}
          <ellipse cx="0" cy="29" rx="3.5" ry="2.5" fill="#18181B" stroke="#450A0A" strokeWidth="0.8" />
          <path d="M -1 30 L -1.5 36" stroke="#7F1D1D" strokeWidth="1" strokeLinecap="round" />

          {/* Severed neck stump at bottom of head */}
          <ellipse cx="0" cy="36" rx="6.5" ry="2.8" fill="#450A0A" stroke="#1C0C0E" strokeWidth="0.8" />
          <ellipse cx="0" cy="36" rx="4" ry="1.5" fill="#7F1D1D" />
          {/* Exposed bone fragment */}
          <rect x="-1" y="34.5" width="2" height="3" rx="0.5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.6" />
        </g>
      );

    case "item_mysterious_note":
      return (
        <g className="held-mysterious-note anim-sway-subtle" transform="translate(0, 0) rotate(8)">
          {/* Faint eerie aura around cursed letter */}
          <ellipse cx="6" cy="18" rx="18" ry="22" fill="url(#candle-eerie-glow)" opacity="0.35" />

          {/* Folded / Crumpled Parchment Paper Sheet anchored at thumb grip [0, 0] */}
          {/* Main Paper Body with torn irregular edges */}
          <polygon
            points="-3,0 18,2 22,26 16,33 6,31 -2,35 -6,28 -3,14"
            fill="url(#note-parchment-grad)"
            stroke="#78350F"
            strokeWidth="0.8"
          />

          {/* Crumple 3D diagonal fold lines */}
          <line x1="-3" y1="0" x2="16" y2="18" stroke="#CA8A04" strokeWidth="0.8" opacity="0.7" />
          <line x1="6" y1="12" x2="-2" y2="35" stroke="#B45309" strokeWidth="0.8" opacity="0.6" />
          <line x1="10" y1="2" x2="22" y2="26" stroke="#E2BD6E" strokeWidth="0.6" opacity="0.7" />

          {/* Dark Blood Smear / Thumbprint at grip point */}
          <ellipse cx="0" cy="3" rx="3.5" ry="4.5" fill="#991B1B" opacity="0.75" />
          <ellipse cx="1" cy="4" rx="2" ry="2.5" fill="#450A0A" />

          {/* Cryptic handwritten scribbles / runes in dried blood & ink */}
          <g stroke="#1C1917" strokeWidth="0.9" strokeLinecap="round" opacity="0.85">
            <line x1="2" y1="8" x2="14" y2="9" />
            <line x1="0" y1="13" x2="16" y2="14" />
            <line x1="1" y1="18" x2="13" y2="19" stroke="#991B1B" />
            <line x1="-1" y1="23" x2="11" y2="24" stroke="#7F1D1D" />
          </g>

          {/* Broken Red Wax Seal remnant */}
          <circle cx="14" cy="27" r="3.5" fill="#991B1B" stroke="#450A0A" strokeWidth="0.6" />
          <circle cx="14" cy="27" r="1.8" fill="#DC2626" />

          {/* Dripping blood drop from corner of note */}
          <path d="M 6 31 Q 6 37 6 39" stroke="#DC2626" strokeWidth="1" strokeLinecap="round" />
          <circle cx="6" cy="39" r="1.2" fill="#DC2626" className="anim-pulse-eerie" />
        </g>
      );

    case "item_offering_toys":
      return (
        <g className="held-offering-toys">
          {/* Faint spiritual eerie mist aura around offering tray */}
          <ellipse cx="14" cy="-12" rx="34" ry="24" fill="url(#candle-eerie-glow)" opacity="0.32" pointerEvents="none" />

          {/* Woven bamboo tray (Mẹt tre) held in palm at [0, 0] */}
          <ellipse cx="14" cy="1" rx="26" ry="7" fill="#5C4026" stroke="#1C140C" strokeWidth="1.4" />
          <ellipse cx="14" cy="0" rx="23" ry="5.5" fill="#785332" stroke="#3F2A17" strokeWidth="0.9" />
          {/* Dark banana leaf lining (Tàu lá chuối) */}
          <path
            d="M -10 -1 C -2 -6, 26 -7, 38 -1 C 28 5, 0 5, -10 -1 Z"
            fill="#1E3A1E"
            stroke="#0F1F0F"
            strokeWidth="1"
          />
          <line x1="-8" y1="-1" x2="36" y2="-1" stroke="#365314" strokeWidth="0.8" opacity="0.7" />

          {/* Hand of bananas (Nải chuối cúng cô hồn) on left/center of tray */}
          <g transform="translate(2, -4)">
            {/* Dark curved stem crown */}
            <path d="M -8 -10 Q -2 -14 5 -11 L 4 -7 Q -2 -9 -7 -6 Z" fill="#292524" stroke="#0C0A09" strokeWidth="0.9" />
            {/* 4 distinct curved bananas */}
            <path
              d="M -8 -8 C -15 -3, -14 3, -7 4 C -9 0, -9 -4, -5 -7 Z"
              fill="#A16207"
              stroke="#422006"
              strokeWidth="0.9"
            />
            <path
              d="M -5 -9 C -10 -2, -8 4, -1 5 C -4 0, -4 -5, -1 -8 Z"
              fill="#CA8A04"
              stroke="#422006"
              strokeWidth="0.9"
            />
            <path
              d="M -1 -9 C -4 -2, -1 4, 5 4 C 1 0, 1 -5, 2 -8 Z"
              fill="#EAB308"
              stroke="#713F12"
              strokeWidth="0.9"
            />
            <path
              d="M 2 -8 C 2 -2, 6 3, 11 2 C 7 -1, 5 -5, 5 -8 Z"
              fill="#65A30D"
              stroke="#365314"
              strokeWidth="0.9"
            />
            {/* Dark banana tips */}
            <circle cx="-7" cy="4" r="0.9" fill="#1C1917" />
            <circle cx="-1" cy="5" r="0.9" fill="#1C1917" />
            <circle cx="5" cy="4" r="0.9" fill="#1C1917" />
            <circle cx="11" cy="2" r="0.9" fill="#1C1917" />
          </g>

          {/* Miniature terracotta clay toys (Bộ đồ chơi đất nung: nồi đất, chén nhỏ, con giống) */}
          <g transform="translate(22, -3)">
            {/* Tiny clay cooking pot (Nồi đất nung nhỏ) */}
            <ellipse cx="-2" cy="0" rx="5.5" ry="4.5" fill="#9A3412" stroke="#431407" strokeWidth="1" />
            <ellipse cx="-2" cy="-3.5" rx="4" ry="1.4" fill="#7C2D12" stroke="#431407" strokeWidth="0.8" />
            {/* Tiny clay lid knob */}
            <path d="M -5 -4 Q -2 -7.5 1 -4 Z" fill="#C2410C" stroke="#431407" strokeWidth="0.8" />
            <circle cx="-2" cy="-6.5" r="1.1" fill="#EA580C" />

            {/* Tiny clay bowl (Chén đất nhỏ) */}
            <path d="M 5 1 Q 9 5 13 1 L 12 -1 L 6 -1 Z" fill="#B45309" stroke="#451A03" strokeWidth="0.9" />
            <ellipse cx="9" cy="-1" rx="3.2" ry="1.1" fill="#78350F" />

            {/* Tiny clay figurine / animal toy (Con giống đất nung nhỏ) */}
            <g transform="translate(8, -6)">
              <ellipse cx="0" cy="0" rx="3" ry="2.2" fill="#C2410C" stroke="#431407" strokeWidth="0.8" />
              <circle cx="-2.2" cy="-2.2" r="1.7" fill="#EA580C" stroke="#431407" strokeWidth="0.7" />
              <line x1="-1.5" y1="2" x2="-1.5" y2="4" stroke="#431407" strokeWidth="1" />
              <line x1="1.5" y1="2" x2="1.5" y2="4" stroke="#431407" strokeWidth="1" />
            </g>
          </g>

          {/* Tiny lit incense sticks stuck into offering (Nén nhang cúng cô hồn lập lòe) */}
          <g transform="translate(13, -6)">
            <line x1="0" y1="2" x2="-3" y2="-18" stroke="#78350F" strokeWidth="1.2" />
            <line x1="2" y1="2" x2="2" y2="-20" stroke="#78350F" strokeWidth="1.2" />
            {/* Glowing red embers */}
            <circle cx="-3" cy="-18" r="1.5" fill="#DC2626" className="anim-flicker-ember" />
            <circle cx="2" cy="-20" r="1.6" fill="#EF4444" className="anim-flicker-ember" />
            {/* Rising faint spirit smoke */}
            <path
              d="M -3 -20 Q -7 -28 -2 -36 M 2 -22 Q 6 -31 1 -40"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="1"
              opacity="0.55"
              className="anim-smoke-rise"
            />
          </g>
        </g>
      );

    case "item_areca_palm_fan":
      return (
        <g className="held-areca-palm-fan anim-sway-subtle" transform="rotate(-24)">
          {/* Tapered palm sheath handle gripped at palm socket [0, 0] */}
          <path
            d="M -3 12 L -4 -6 L 4 -6 L 3 12 C 2 15, -2 15, -3 12 Z"
            fill="#5C3D24"
            stroke="#1C1108"
            strokeWidth="1.2"
          />
          {/* Bamboo twine binding around neck of fan */}
          <line x1="-4.5" y1="-4" x2="4.5" y2="-4" stroke="#D4AF37" strokeWidth="1.6" />
          <line x1="-4.5" y1="-1" x2="4.5" y2="-1" stroke="#92400E" strokeWidth="1.4" />

          {/* Wide organic spade / teardrop dried areca palm sheath blade (Lá mo cau) */}
          <path
            d="M -4 -6 C -24 -12, -32 -32, -26 -50 C -20 -64, -8 -68, 0 -72 C 8 -68, 20 -64, 26 -50 C 32 -32, 24 -12, 4 -6 Z"
            fill="#8C6239"
            stroke="#2D1B0E"
            strokeWidth="1.5"
          />
          {/* Inner lighter dried sheath surface */}
          <path
            d="M -2.5 -9 C -19 -14, -26 -31, -21 -47 C -16 -59, -6 -63, 0 -66 C 6 -63, 16 -59, 21 -47 C 26 -31, 19 -14, 2.5 -9 Z"
            fill="#B8926A"
            opacity="0.72"
          />

          {/* Natural fibrous vertical veins of areca palm sheath */}
          <g stroke="#5C3D24" strokeWidth="1" opacity="0.65" fill="none">
            <path d="M 0 -7 L 0 -68" strokeWidth="1.3" />
            <path d="M -2 -8 C -10 -22, -12 -42, -9 -62" />
            <path d="M 2 -8 C 10 -22, 12 -42, 9 -62" />
            <path d="M -3 -8 C -17 -20, -20 -38, -17 -55" />
            <path d="M 3 -8 C 17 -20, 20 -38, 17 -55" />
          </g>

          {/* Subtle weathered spots & worn rim edge */}
          <ellipse cx="-10" cy="-38" rx="4" ry="7" fill="#5C3D24" opacity="0.28" transform="rotate(-12, -10, -38)" />
          <ellipse cx="12" cy="-28" rx="3.5" ry="6" fill="#452C1A" opacity="0.25" transform="rotate(15, 12, -28)" />
          <path d="M -24 -45 L -20 -43 L -25 -40" fill="none" stroke="#2D1B0E" strokeWidth="1.1" />
        </g>
      );

    case "item_fresh_ginger":
      return (
        <g className="held-fresh-ginger">
          {/* Warm protective aura ("giữ khí" chống tà khí ban đêm) */}
          <circle cx="4" cy="-4" r="24" fill="url(#lantern-warm-glow)" opacity="0.42" pointerEvents="none" />

          {/* Small gnarly fresh ginger root knob held between fingers at [0, 0] */}
          <g transform="translate(2, -2) rotate(-18)">
            {/* Back ginger rhizome lobe */}
            <path
              d="M -7 2 C -10 -4, -6 -10, 0 -9 C 4 -14, 11 -13, 12 -7 C 16 -4, 14 4, 8 6 C 3 8, -4 7, -7 2 Z"
              fill="#A16207"
              stroke="#422006"
              strokeWidth="1.2"
            />
            {/* Earthy ginger skin rings */}
            <path d="M -5 -2 Q 0 -4 5 -1" fill="none" stroke="#713F12" strokeWidth="0.9" opacity="0.8" />
            <path d="M 1 -7 Q 6 -9 10 -6" fill="none" stroke="#713F12" strokeWidth="0.9" opacity="0.8" />

            {/* Freshly cut bright golden-yellow ginger slice in foreground */}
            <g transform="translate(6, -2) rotate(14)">
              <ellipse cx="0" cy="0" rx="8.5" ry="6.5" fill="#92400E" stroke="#451A03" strokeWidth="1.1" />
              <ellipse cx="0" cy="0" rx="7" ry="5.2" fill="#FACC15" />
              <ellipse cx="-0.5" cy="-0.4" rx="5" ry="3.5" fill="#FEF08A" opacity="0.85" />
              {/* Fibrous ginger ring & subtle speckles */}
              <ellipse cx="0" cy="0" rx="3.4" ry="2.2" fill="none" stroke="#CA8A04" strokeWidth="0.7" strokeDasharray="2,1.5" />
              <circle cx="-2.5" cy="1" r="0.6" fill="#A16207" />
              <circle cx="2.8" cy="-1.2" r="0.6" fill="#A16207" />
              <circle cx="1.2" cy="1.8" r="0.5" fill="#CA8A04" />
            </g>
          </g>
        </g>
      );

    case "item_oil_lamp":
      return (
        <g className="held-oil-lamp">
          {/* 1. Atmospheric Warm Amber Radial Glow radiating around the flame */}
          <circle cx="0" cy="-28" r="46" fill="#D4AF37" opacity="0.3" pointerEvents="none" />
          <circle cx="0" cy="-28" r="26" fill="#FACC15" opacity="0.24" pointerEvents="none" />

          {/* 2. Metal Base & Finger Loop Handle held in palm [0, 0] */}
          {/* Tin base foot resting in/below palm */}
          <rect x="-9" y="1" width="18" height="5" rx="1.5" fill="#141419" stroke="#272733" strokeWidth="1" />
          <line x1="-7" y1="3" x2="7" y2="3" stroke="#374151" strokeWidth="0.8" />
          {/* Wire loop finger handle on the side for holding */}
          <path
            d="M 8 -4 C 15 -4, 15 4, 7 4"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* 3. Glass Fuel Bowl (Bầu dầu hột vịt tròn phình) */}
          <ellipse cx="0" cy="-7" rx="11" ry="8.5" fill="#12141C" stroke="#2F3647" strokeWidth="1.2" />
          {/* Kerosene oil fuel level inside glass */}
          <ellipse cx="0" cy="-6" rx="9" ry="5.5" fill="#2E2310" opacity="0.8" />
          {/* Submerged cotton wick */}
          <line x1="0" y1="-14" x2="-2" y2="-4" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />

          {/* 4. Brass Burner Collar & Adjustment Knob */}
          <rect x="-5" y="-17" width="10" height="4.5" rx="0.8" fill="#78350F" stroke="#B45309" strokeWidth="0.8" />
          <circle cx="7" cy="-15" r="2.2" fill="#D97706" stroke="#78350F" strokeWidth="0.6" />
          <line x1="5" y1="-15" x2="7" y2="-15" stroke="#78350F" strokeWidth="1.2" />

          {/* 5. Flickering Teardrop Wick Flame (Ngọn lửa bấc giọt nước leo lét) */}
          <g className="anim-flicker-ember">
            {/* Outer golden-orange flame */}
            <path
              d="M 0 -36 
                 C -4.5 -30, -4 -21, 0 -18 
                 C 4 -21, 4.5 -30, 0 -36 Z"
              fill="#F59E0B"
            />
            {/* Inner brilliant yellow core */}
            <path
              d="M 0 -32 
                 C -2.2 -27, -2 -21, 0 -19 
                 C 2 -21, 2.2 -27, 0 -32 Z"
              fill="#FEF08A"
            />
            {/* Incandescent white core center */}
            <ellipse cx="0" cy="-21" rx="1" ry="1.5" fill="#FFFFFF" />
          </g>

          {/* 6. Glass Chimney (Bóng đèn thủy tinh hột vịt thon eo) */}
          <path
            d="M -5 -16 
               C -9 -25, -8 -33, -5 -42 
               C -4 -46, -6 -48, -4 -50 
               L 4 -50 
               C 6 -48, 4 -46, 5 -42 
               C 8 -33, 9 -25, 5 -16 Z"
            fill="#CBD5E1"
            fillOpacity="0.14"
            stroke="#94A3B8"
            strokeWidth="1.1"
          />
          {/* Curved white specular reflection */}
          <path
            d="M -4 -20 C -6 -26, -6 -32, -3 -39"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      );
    case "item_steel_pen":
      return (
        <g transform="rotate(-35)">
          <rect x="-2" y="-22" width="4" height="28" rx="1" fill="#CBD5E1" stroke="#475569" strokeWidth="0.8" />
          <polygon points="-2,6 2,6 0,12" fill="#94A3B8" />
        </g>
      );
    case "item_thermos_flask":
      return (
        <g>
          <rect x="-8" y="-12" width="16" height="32" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.2" />
          <rect x="-7" y="-18" width="14" height="6" rx="1" fill="#64748B" />
          <path d="M 0 -24 Q 3 -31 0 -38" fill="none" stroke="#E2E8F0" strokeWidth="1.2" opacity="0.45" />
        </g>
      );
    case "item_black_umbrella":
      return (
        <g>
          <path d="M 0 -46 L 0 8 C 0 13, 6 13, 6 8" fill="none" stroke="#78350F" strokeWidth="2.5" />
          <path d="M -38 -24 Q 0 -54 38 -24 Q 18 -29 0 -24 Q -18 -29 -38 -24 Z" fill="#09090B" stroke="#27272A" strokeWidth="1.2" />
        </g>
      );
    case "item_brass_lighter":
      return (
        <g>
          <rect x="-6" y="-8" width="12" height="16" rx="2" fill="#B45309" stroke="#D4AF37" strokeWidth="1" />
          <path d="M 0 -10 C 3 -15, 2 -21, 0 -24 C -2 -21, -3 -15, 0 -10 Z" fill="#FACC15" className="anim-flicker-ember" />
          <circle cx="0" cy="-16" r="14" fill="#FACC15" opacity="0.22" />
        </g>
      );
    case "item_vintage_camera":
      return (
        <g>
          <rect x="-15" y="-10" width="30" height="18" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.2" />
          <circle cx="0" cy="-1" r="7" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="0" cy="-1" r="3" fill="#020617" />
        </g>
      );
    case "item_bolt_cutters":
      return (
        <g transform="rotate(20)">
          <rect x="-5" y="-4" width="4" height="24" rx="1.5" fill="#1E293B" />
          <rect x="2" y="-4" width="4" height="24" rx="1.5" fill="#1E293B" />
          <polygon points="-6,-4 -1,-18 1,-18 6,-4" fill="#64748B" />
        </g>
      );
    case "item_walkie_talkie":
      return (
        <g>
          <rect x="-7" y="-16" width="14" height="28" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
          <line x1="-4" y1="-16" x2="-4" y2="-32" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="3" cy="-12" r="2" fill="#EF4444" className="anim-flicker-fast" />
        </g>
      );
    case "item_wrapped_tin_box":
      return (
        <g>
          <rect x="-16" y="-12" width="32" height="22" rx="2" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
          <line x1="-16" y1="-1" x2="16" y2="-1" stroke="#D6D3D1" strokeWidth="1.5" />
          <line x1="0" y1="-12" x2="0" y2="10" stroke="#D6D3D1" strokeWidth="1.5" />
        </g>
      );
    case "item_box_cutter":
      return (
        <g transform="rotate(-30)">
          <rect x="-3" y="-10" width="6" height="20" rx="1" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
          <polygon points="-2,-10 2,-10 2,-19 -2,-16" fill="#E2E8F0" />
        </g>
      );
    case "item_brown_ledger_book":
      return (
        <g>
          <rect x="-14" y="-18" width="28" height="34" rx="2" fill="#451A03" stroke="#78350F" strokeWidth="1.5" />
          <line x1="-10" y1="-18" x2="-10" y2="16" stroke="#0A0A0C" strokeWidth="2" />
          <rect x="-6" y="-12" width="16" height="6" fill="#FEF3C7" opacity="0.8" />
        </g>
      );
    case "item_brass_key_bunch":
      return (
        <g>
          <circle cx="0" cy="-2" r="5" fill="none" stroke="#DC2626" strokeWidth="1.8" />
          <line x1="-2" y1="3" x2="-5" y2="16" stroke="#D4AF37" strokeWidth="2" />
          <line x1="0" y1="3" x2="0" y2="18" stroke="#D4AF37" strokeWidth="2" />
          <line x1="2" y1="3" x2="5" y2="15" stroke="#B45309" strokeWidth="2" />
        </g>
      );
    case "item_four_stamp_permit":
      return (
        <g>
          <rect x="-12" y="-16" width="24" height="30" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
          <rect x="-9" y="5" width="4" height="4" fill="#2563EB" />
          <rect x="-3" y="5" width="4" height="4" fill="#7C3AED" />
          <rect x="3" y="5" width="4" height="4" fill="#0F172A" />
        </g>
      );
    case "item_cargo_stub_note":
      return (
        <g transform="rotate(-10)">
          <rect x="-10" y="-7" width="20" height="14" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <line x1="-6" y1="-1" x2="6" y2="-1" stroke="#6D28D9" strokeWidth="1.5" />
        </g>
      );
    case "item_cracked_phone_evidence":
      return (
        <g>
          <rect x="-7" y="-13" width="14" height="24" rx="2" fill="#0F172A" stroke="#64748B" strokeWidth="1.2" />
          <rect x="-5" y="-10" width="10" height="18" fill="#38BDF8" opacity="0.55" />
          <line x1="-5" y1="-8" x2="4" y2="3" stroke="#0F172A" strokeWidth="1" />
        </g>
      );
    case "item_eyeglasses_cleaning_cloth":
      return (
        <g>
          <circle cx="-6" cy="-4" r="5" fill="none" stroke="#CBD5E1" strokeWidth="1.2" />
          <circle cx="6" cy="-4" r="5" fill="none" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="-1" y1="-4" x2="1" y2="-4" stroke="#CBD5E1" strokeWidth="1.2" />
          <polygon points="-8,2 10,4 6,16 -10,12" fill="#94A3B8" opacity="0.8" />
        </g>
      );
    case "item_blue_wax_pencil":
      return (
        <g transform="rotate(-35)">
          <rect x="-2.5" y="-16" width="5" height="22" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.8" />
          <polygon points="-2.5,6 2.5,6 0,11" fill="#0284C7" />
        </g>
      );
    case "item_lit_cigarette":
      return (
        <g transform="rotate(-15)">
          <rect x="0" y="-2" width="16" height="3" fill="#F8FAFC" />
          <rect x="14" y="-2" width="3" height="3" fill="#EF4444" />
          <path d="M 16 -4 Q 19 -14 14 -24" fill="none" stroke="#CBD5E1" strokeWidth="1.2" opacity="0.5" />
        </g>
      );
    case "item_motorbike_key_bunch":
      return (
        <g>
          <circle cx="0" cy="-2" r="4" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="-3" y="2" width="6" height="10" rx="1" fill="#1E293B" />
          <line x1="0" y1="12" x2="0" y2="20" stroke="#CBD5E1" strokeWidth="2" />
        </g>
      );
    case "item_dossier_folder":
      return (
        <g>
          <rect x="-14" y="-16" width="28" height="34" rx="2" fill="#92400E" stroke="#451A03" strokeWidth="1.2" />
          <rect x="-10" y="-10" width="20" height="8" fill="#FEF3C7" opacity="0.7" />
        </g>
      );
    case "item_cut_grey_seal":
      return (
        <g>
          <path d="M -8 -6 Q 0 -14 8 -4" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="6,3" />
          <circle cx="2" cy="2" r="2.5" fill="#991B1B" />
        </g>
      );
  }
}

