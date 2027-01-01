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
  { id: "item_axe", name: "Rìu đốn củi", desc: "Rìu lưỡi sắt cán gỗ của tiều phu" },
  { id: "item_golden_axe", name: "Rìu vàng", desc: "Rìu lưỡi vàng sáng rực trong truyện cổ tích" },
  { id: "item_silver_axe", name: "Rìu bạc", desc: "Rìu lưỡi bạc ánh sáng lạnh" },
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
  { id: "item_incense_sticks", name: "Nén / Bó nhang đang cháy cầm tay khấn vái", desc: "Ba nén nhang mảnh cầm thẳng đứng, đầu nhang đốm lửa đỏ hồng lập lòe kèm làn khói trắng mỏng" },
  { id: "item_book", name: "Cuốn sách giấy bìa cũ", desc: "Cuốn sách mở đôi cầm tay đọc sách, trang giấy trắng ngà đổ bóng tối giản 2D silhouette" },
  { id: "item_betel_quid", name: "Miếng trầu têm cánh phượng", desc: "Miếng trầu xanh têm vôi trắng nhỏ gọn cầm trên tay cụ bà nông thôn Nam Bộ" },
  { id: "item_water_spinach_bundle", name: "Bó rau muống tươi mới hái", desc: "Bó rau muống cọng dài lá xanh sẫm buộc dây chuối cầm tay" },
  { id: "item_water_lily_flowers", name: "Bó bông súng và bông điên điển", desc: "Bó bông súng cuống dài và chùm bông điên điển vàng mùa nước nổi miền Tây" },
  { id: "item_brown_envelope", name: "Phong bì nâu đựng tiền hụi", desc: "Phong bì giấy xi măng màu nâu hơi ẩm, vuốt phẳng phiu có chữ mực tím" },
  { id: "item_ledger_book", name: "Cuốn sổ hụi bìa đen", desc: "Cuốn sổ tay bìa cứng màu đen sờn gáy ghi chép các chân hụi mực tím" },
  { id: "item_wooden_abacus", name: "Bàn tính gỗ cổ", desc: "Khung bàn tính gỗ truyền thống với các thanh trúc xuyên hàng hạt gỗ tròn" },
  { id: "item_fountain_pen_purple", name: "Cây bút mực tím", desc: "Cây bút máy cổ điển ngòi kim loại rỉ nhẹ vệt mực tím ở đầu ngòi" },
  { id: "item_green_medicated_oil", name: "Chai dầu gió xanh", desc: "Chai thủy tinh nhỏ đựng dầu gió nước xanh nắp trắng đặc trưng Nam Bộ" },
  { id: "item_black_bean_sweet_soup", name: "Chén chè đậu đen", desc: "Chén sứ nhỏ đựng chè đậu đen sánh đặc bốc làn khói ấm mỏng" },
  { id: "item_lottery_tickets", name: "Xấp vé số kiến thiết", desc: "Xấp vé số giấy in nhiều màu kẹp trên tay người bán vé số dạo" },
  { id: "item_tin_cookie_box", name: "Hộp thiếc bánh quy cũ", desc: "Hộp thiếc tròn rỉ sét đựng cọc tiền buộc dây thun vàng và sổ nhỏ" },
  { id: "item_framed_old_photo", name: "Tấm ảnh đen trắng ép nhựa năm 1983", desc: "Tấm ảnh cũ ngả vàng ép nhựa bóng chụp hai người phụ nữ đứng cạnh nhau" },
  { id: "item_hand_towel", name: "Khăn vải cầm tay", desc: "Chiếc khăn mặt vải bông nhỏ gấp gọn cầm trong lòng bàn tay" },
  { id: "item_folded_cash_bundle", name: "Xấp tiền giấy cũ gấp tư / cọc tiền buộc dây thun", desc: "Xấp tiền giấy cũ nhàu nhĩ gấp làm tư hoặc cọc tiền buộc dây thun vàng" },
  { id: "item_folder_documents", name: "Tập hồ sơ biên bản cắt điện", desc: "Bìa hồ sơ giấy kẹp các tờ biên bản ố vàng có đóng dấu đỏ" },
  { id: "item_wrench", name: "Cờ lê sửa xe kim loại", desc: "Cây cờ lê hai đầu bằng thép cứng cầm trên tay thợ sửa xe" },
  { id: "item_cutting_torch", name: "Mỏ hàn cắt đang phụt lửa", desc: "Mỏ hàn cắt kim loại cổ cong, đầu mỏ phụt ngọn lửa sáng và bắn tia lửa" },
  { id: "item_thermos_flask", name: "Bình giữ nhiệt", desc: "Bình giữ nhiệt có nắp cốc úp trên, quai xách bên hông, đai vàng nâu" },
  { id: "item_bunch_of_keys", name: "Chùm chìa khóa cũ", desc: "Khoen sắt xâu nhiều chìa khóa cửa cũ kỹ cầm trên tay" },
  { id: "item_krama_bundle", name: "Gói tro cốt bọc khăn rằn buộc nút chết", desc: "Gói vải khăn rằn caro cũ kỹ bọc khối tròn nhỏ, buộc thắt một nút chết chặt ở đỉnh" },
  { id: "item_electric_meter", name: "Công tơ điện cơ tháo rời", desc: "Hộp công tơ điện cơ mặt kính tròn lộ đĩa nhôm và dãy số cơ học" },
  { id: "item_delivery_parcel", name: "Gói hàng giao chuyển phát", desc: "Hộp carton vuông nhỏ dán băng keo trên tay nhân viên giao hàng" },
  { id: "item_landline_phone", name: "Ống nghe điện thoại bàn cổ điển", desc: "Ống nghe điện thoại bàn có dây xoắn ốc áp lên tai" },
  { id: "item_electric_meter_notebook", name: "Sổ ghi chỉ số điện dày bìa nhàu kèm bút bi", desc: "Cuốn sổ dày gáy sờn bìa nhàu kèm cây bút bi nhựa xanh gắn ở Hand Socket" },
  { id: "item_hand_drawn_map", name: "Hai tờ bản đồ hẻm vẽ tay", desc: "Tờ giấy đôi gấp mép vẽ ngoằn ngoèo sơ đồ các con hẻm và ký hiệu nhà 14/3" },
  { id: "item_pencil_note_sheet", name: "Tờ giấy nháp tính nhẩm & bút chì gỗ", desc: "Tờ giấy rời ghi cột số ngày đối chiếu số điện kèm cây bút chì gỗ mảnh" },
  { id: "item_folded_paper_fan", name: "Quạt giấy xếp cầm tay", desc: "Chiếc quạt giấy gấp nan tre cổ điển phe phẩy tạo nhịp khi nóng bức mất điện" },
  { id: "item_insulated_pliers", name: "Kìm điện cách điện cầm tay", desc: "Cây kìm thép mũi bằng cán bọc nhựa cách điện sẫm màu dành cho thợ kỹ thuật" },
  { id: "item_beer_glass", name: "Ly bia đá vỉa hè cầm tay", desc: "Chiếc ly thủy tinh dày đựng bia màu vàng hổ phách lẫn viên đá trắng" },
  { id: "item_ceramic_ash_urn_held", name: "Hũ gốm nhỏ đựng tro cốt (cầm tay)", desc: "Chiếc hũ gốm men sứ nhỏ có nắp kín được ôm bằng hai tay" },
  { id: "item_handwritten_page", name: "Tờ giấy viết tay gấp tư", desc: "Tờ giấy trắng ngả vàng có nếp gấp tư, sáu dòng chữ viết tay" },
  { id: "item_straw_broom", name: "Cây chổi rơm", desc: "Chổi rơm cán tre ngắn, đầu bông xoè, cầm một tay để quét sân" },
  { id: "item_silver_spoon", name: "Chiếc thìa bạc ngả màu xám", desc: "Chiếc thìa kim loại dài cầm săm soi tại Hand Socket, đầu thìa tròn bầu tối màu xám xịt" },
  { id: "item_iron_fireplace_poker", name: "Thanh sắt lò sưởi phá khóa", desc: "Thanh sắt dài thẳng đầu hơi cong dẹt dùng để cạy phá khóa cửa" },
  { id: "item_spare_key", name: "Chìa khóa dự phòng nhỏ", desc: "Chiếc chìa khóa đồng nhỏ đơn lẻ kẹp giữa hai ngón tay" },
  { id: "item_suitcase", name: "Vali xách tay", desc: "Vali chữ nhật bo góc, có quai trên, xách thõng dưới tay" },
  { id: "item_teacup", name: "Chén trà cầm tay", desc: "Chén trà sứ nhỏ miệng loe, có làn khói mỏng" },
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

    case "item_incense_sticks":
      return (
        <g className="held-incense-sticks">
          {/* 3 thin incense sticks held upright at Hand Socket [0, 0] */}
          {/* Stick 1 (left-tilted) */}
          <line x1="-1.5" y1="6" x2="-3.5" y2="-10" stroke="#991B1B" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="-3.5" y1="-10" x2="-7" y2="-48" stroke="#44403C" strokeWidth="1.6" strokeLinecap="round" />
          {/* Stick 2 (center upright) */}
          <line x1="0" y1="6" x2="0" y2="-10" stroke="#991B1B" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="0" y1="-10" x2="0" y2="-52" stroke="#292524" strokeWidth="1.7" strokeLinecap="round" />
          {/* Stick 3 (right-tilted) */}
          <line x1="1.5" y1="6" x2="3.5" y2="-10" stroke="#991B1B" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="3.5" y1="-10" x2="7" y2="-47" stroke="#44403C" strokeWidth="1.6" strokeLinecap="round" />

          {/* Glowing red-pink burning ember tips */}
          <g className="anim-flicker-ember">
            <circle cx="-7" cy="-48" r="5" fill="#EF4444" opacity="0.28" pointerEvents="none" />
            <circle cx="-7" cy="-48" r="2" fill="#DC2626" />
            <circle cx="-7" cy="-48" r="1" fill="#FCA5A5" />

            <circle cx="0" cy="-52" r="5.5" fill="#EF4444" opacity="0.32" pointerEvents="none" />
            <circle cx="0" cy="-52" r="2.2" fill="#DC2626" />
            <circle cx="0" cy="-52" r="1.1" fill="#FCA5A5" />

            <circle cx="7" cy="-47" r="5" fill="#EF4444" opacity="0.28" pointerEvents="none" />
            <circle cx="7" cy="-47" r="2" fill="#DC2626" />
            <circle cx="7" cy="-47" r="1" fill="#FCA5A5" />
          </g>

          {/* Thin wispy white smoke tendrils rising up */}
          <g className="anim-smoke-rise" fill="none" strokeLinecap="round">
            <path
              d="M -7 -50 C -11 -62, -3 -74, -8 -88 C -12 -98, -5 -108, -9 -116"
              stroke="#E2E8F0"
              strokeWidth="1.1"
              opacity="0.55"
            />
            <path
              d="M 0 -54 C 5 -66, -4 -78, 2 -92 C 6 -102, -2 -112, 1 -120"
              stroke="#F1F5F9"
              strokeWidth="1.2"
              opacity="0.65"
            />
            <path
              d="M 7 -49 C 11 -60, 4 -72, 9 -85 C 12 -94, 6 -104, 8 -112"
              stroke="#CBD5E1"
              strokeWidth="0.9"
              opacity="0.45"
            />
          </g>
        </g>
      );

    case "item_book":
      return (
        <g className="held-book" transform="rotate(-12)">
          {/* Dark weathered hardcover outer shell anchored at spine [0, 0] */}
          <path
            d="M -22 -14 L 0 -6 L 22 -14 L 24 4 L 0 11 L -24 4 Z"
            fill="#1C1917"
            stroke="#0A0A0C"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Left curved ivory page */}
          <path
            d="M -20 -13 C -13 -16, -5 -13, 0 -8 L 0 8 C -5 4, -13 2, -21 3 Z"
            fill="#E7E5E4"
            stroke="#78716C"
            strokeWidth="0.9"
          />
          {/* Right curved ivory page */}
          <path
            d="M 0 -8 C 5 -13, 13 -16, 20 -13 L 21 3 C 13 2, 5 4, 0 8 Z"
            fill="#D6D3D1"
            stroke="#78716C"
            strokeWidth="0.9"
          />
          {/* Center spine shadow crease */}
          <line x1="0" y1="-8" x2="0" y2="8" stroke="#57534E" strokeWidth="1.3" />
          {/* Minimalist text lines on left page */}
          <g stroke="#57534E" strokeWidth="0.8" opacity="0.55">
            <line x1="-16" y1="-9" x2="-4" y2="-6" />
            <line x1="-16" y1="-5" x2="-4" y2="-2" />
            <line x1="-17" y1="-1" x2="-4" y2="2" />
          </g>
          {/* Minimalist text lines on right page */}
          <g stroke="#57534E" strokeWidth="0.8" opacity="0.55">
            <line x1="4" y1="-6" x2="16" y2="-9" />
            <line x1="4" y1="-2" x2="16" y2="-5" />
            <line x1="4" y1="2" x2="17" y2="-1" />
          </g>
        </g>
      );

    case "item_betel_quid":
      return (
        <g className="held-betel-quid">
          {/* Compact folded green betel leaf (trầu têm cánh phượng) anchored at [0, 0] */}
          <path
            d="M -5 4 C -10 -4, -6 -14, 0 -17 C 6 -14, 10 -4, 5 4 Z"
            fill="#14532D"
            stroke="#052E16"
            strokeWidth="1.2"
          />
          {/* Stylized phoenix-wing folded inner flap */}
          <path
            d="M -6 -2 C -2 -9, 3 -9, 6 -2 C 2 2, -2 2, -6 -2 Z"
            fill="#166534"
            stroke="#052E16"
            strokeWidth="0.9"
          />
          {/* White slaked lime dab (vôi trắng) */}
          <ellipse cx="0" cy="-6" rx="3.2" ry="2" fill="#F8FAFC" opacity="0.92" />
          {/* Small reddish-brown areca nut wedge & bark sliver */}
          <path
            d="M -2 -10 L 2 -13 L 3 -8 Z"
            fill="#991B1B"
            stroke="#450A0A"
            strokeWidth="0.7"
          />
          <line x1="2" y1="-5" x2="6" y2="-11" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );

    case "item_water_spinach_bundle":
      return (
        <g className="held-water-spinach-bundle" transform="rotate(14)">
          {/* Long hollow stems bundled at palm grip [0, 0] */}
          <g stroke="#052E16" strokeWidth="2.2" strokeLinecap="round">
            <path d="M -3 18 Q -4 6, -7 -22" fill="none" />
            <path d="M -1 20 Q -1 5, -2 -27" fill="none" />
            <path d="M 1 20 Q 1 5, 3 -28" fill="none" />
            <path d="M 3 18 Q 5 6, 8 -23" fill="none" />
          </g>
          <g stroke="#166534" strokeWidth="1.2" strokeLinecap="round">
            <path d="M -3 18 Q -4 6, -7 -22" fill="none" />
            <path d="M -1 20 Q -1 5, -2 -27" fill="none" />
            <path d="M 1 20 Q 1 5, 3 -28" fill="none" />
            <path d="M 3 18 Q 5 6, 8 -23" fill="none" />
          </g>
          {/* Narrow pointed water spinach leaves fanning at top */}
          <g fill="#14532D" stroke="#052E16" strokeWidth="0.9">
            <path d="M -7 -16 C -15 -22, -16 -30, -10 -34 C -5 -29, -5 -22, -7 -16 Z" />
            <path d="M -3 -20 C -9 -29, -8 -37, -2 -40 C 2 -34, 1 -26, -3 -20 Z" />
            <path d="M 2 -21 C 0 -31, 4 -39, 9 -40 C 11 -33, 8 -25, 2 -21 Z" />
            <path d="M 6 -17 C 11 -24, 17 -28, 16 -34 C 11 -32, 7 -25, 6 -17 Z" />
            <path d="M -5 -10 C -13 -13, -15 -19, -11 -23 C -7 -19, -5 -14, -5 -10 Z" fill="#166534" />
            <path d="M 5 -11 C 12 -14, 15 -19, 12 -24 C 8 -20, 5 -15, 5 -11 Z" fill="#166534" />
          </g>
          {/* Dried banana-leaf tie (dây chuối) wrapped around [0, 0] */}
          <rect x="-5" y="-3" width="10" height="6" rx="1.5" fill="#78350F" stroke="#0A0A0C" strokeWidth="1" />
          <path d="M -4 0 L 4 0" stroke="#A16207" strokeWidth="1" />
          <path d="M 4 2 Q 9 6, 7 11" fill="none" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );

    case "item_water_lily_flowers":
      return (
        <g className="held-water-lily-flowers" transform="rotate(12)">
          {/* Long curving water lily & sesbania stems anchored at [0, 0] */}
          <g stroke="#052E16" strokeWidth="2.1" strokeLinecap="round" fill="none">
            <path d="M -2 19 Q -3 4, -8 -24" />
            <path d="M 0 21 Q 0 5, -1 -30" />
            <path d="M 2 20 Q 4 5, 8 -26" />
            <path d="M 3 18 Q 6 6, 11 -18" />
          </g>
          <g stroke="#166534" strokeWidth="1.1" strokeLinecap="round" fill="none">
            <path d="M -2 19 Q -3 4, -8 -24" />
            <path d="M 0 21 Q 0 5, -1 -30" />
            <path d="M 2 20 Q 4 5, 8 -26" />
          </g>
          {/* Water lily blossoms (bông súng) */}
          <g transform="translate(-8, -25) rotate(-14)">
            <path d="M 0 2 C -6 -2, -7 -10, -3 -14 C -1 -8, 0 -3, 0 2 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.8" />
            <path d="M 0 2 C 6 -2, 7 -10, 3 -14 C 1 -8, 0 -3, 0 2 Z" fill="#CBD5E1" stroke="#1E293B" strokeWidth="0.8" />
            <path d="M 0 2 C -3 -5, -2 -13, 0 -16 C 2 -13, 3 -5, 0 2 Z" fill="#FDA4AF" stroke="#881337" strokeWidth="0.8" />
            <ellipse cx="0" cy="2" rx="3" ry="1.8" fill="#14532D" />
          </g>
          <g transform="translate(-1, -31) rotate(4)">
            <path d="M 0 2 C -6 -2, -7 -11, -3 -15 C -1 -8, 0 -3, 0 2 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="0.8" />
            <path d="M 0 2 C 6 -2, 7 -11, 3 -15 C 1 -8, 0 -3, 0 2 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.8" />
            <path d="M 0 2 C -3 -6, -2 -14, 0 -17 C 2 -14, 3 -6, 0 2 Z" fill="#FB7185" stroke="#881337" strokeWidth="0.8" />
            <ellipse cx="0" cy="2" rx="3.2" ry="1.8" fill="#14532D" />
          </g>
          {/* Yellow sesbania blossom clusters (bông điên điển vàng) */}
          <g fill="#FACC15" stroke="#854D0E" strokeWidth="0.7">
            <ellipse cx="7" cy="-27" rx="3" ry="2" transform="rotate(-20 7 -27)" />
            <ellipse cx="11" cy="-24" rx="2.8" ry="1.8" transform="rotate(15 11 -24)" />
            <ellipse cx="5" cy="-22" rx="2.6" ry="1.7" transform="rotate(-10 5 -22)" />
            <ellipse cx="10" cy="-19" rx="2.8" ry="1.9" transform="rotate(20 10 -19)" />
            <ellipse cx="13" cy="-15" rx="2.6" ry="1.8" transform="rotate(10 13 -15)" />
            <ellipse cx="8" cy="-14" rx="2.4" ry="1.6" transform="rotate(-15 8 -14)" />
          </g>
          {/* Rustic tie at palm grip [0, 0] */}
          <rect x="-4.5" y="-3" width="9" height="5.5" rx="1.5" fill="#78350F" stroke="#0A0A0C" strokeWidth="1" />
          <path d="M -3.5 0 L 3.5 0" stroke="#CA8A04" strokeWidth="0.9" />
        </g>
      );

    case "item_brown_envelope":
      return (
        <g className="held-brown-envelope" transform="rotate(-14)">
          <rect x="-12" y="-8" width="26" height="16" rx="1.2" fill="#5C4028" stroke="#26180D" strokeWidth="1.2" />
          <path d="M -12 -8 L 1 1 L 14 -8" fill="#4A331F" stroke="#26180D" strokeWidth="1" />
          <line x1="-7" y1="3" x2="8" y2="1" stroke="#7E22CE" strokeWidth="1.2" opacity="0.85" />
          <line x1="-5" y1="5.5" x2="5" y2="4" stroke="#7E22CE" strokeWidth="0.9" opacity="0.7" />
        </g>
      );

    case "item_ledger_book":
      return (
        <g className="held-ledger-book" transform="rotate(10)">
          <rect x="-10" y="-15" width="22" height="28" rx="1.5" fill="#0F1115" stroke="#334155" strokeWidth="1.2" />
          <rect x="-10" y="-15" width="4" height="28" fill="#1E293B" />
          <rect x="10" y="-13" width="3" height="24" fill="#CBD5E1" opacity="0.8" />
          <line x1="-2" y1="-6" x2="7" y2="-6" stroke="#7E22CE" strokeWidth="1.2" opacity="0.8" />
          <line x1="-2" y1="-1" x2="7" y2="-1" stroke="#7E22CE" strokeWidth="1" opacity="0.65" />
        </g>
      );

    case "item_wooden_abacus":
      return (
        <g className="held-wooden-abacus" transform="rotate(-10)">
          <rect x="-15" y="-11" width="30" height="22" rx="1.5" fill="#241911" stroke="#5C4332" strokeWidth="1.4" />
          <rect x="-13" y="-9" width="26" height="18" fill="#0E0A07" />
          <rect x="-13" y="-3" width="26" height="2" fill="#3E2E23" />
          {[-8, -3, 2, 7].map((x) => (
            <g key={x}>
              <line x1={x} y1="-9" x2={x} y2="9" stroke="#6B533B" strokeWidth="0.9" />
              <circle cx={x} cy="-6" r="1.6" fill="#5C4332" />
              <circle cx={x} cy="2" r="1.6" fill="#5C4332" />
              <circle cx={x} cy="6" r="1.6" fill="#4A3525" />
            </g>
          ))}
        </g>
      );

    case "item_fountain_pen_purple":
      return (
        <g className="held-fountain-pen" transform="rotate(-35)">
          <rect x="-2" y="-14" width="4" height="24" rx="1.5" fill="#18181B" stroke="#52525B" strokeWidth="0.9" />
          <rect x="-2.5" y="-4" width="5" height="2.5" fill="#CA8A04" />
          <polygon points="-1.8,-14 1.8,-14 0,-21" fill="#CBD5E1" stroke="#475569" strokeWidth="0.6" />
          <circle cx="0" cy="-21" r="1.4" fill="#7E22CE" />
        </g>
      );

    case "item_green_medicated_oil":
      return (
        <g className="held-green-medicated-oil">
          <rect x="-6" y="-8" width="12" height="16" rx="2" fill="#15803D" stroke="#052E16" strokeWidth="1.1" />
          <rect x="-4" y="-6" width="8" height="12" rx="1" fill="#22C55E" opacity="0.45" />
          <rect x="-3.5" y="-13" width="7" height="5" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
        </g>
      );

    case "item_black_bean_sweet_soup":
      return (
        <g className="held-black-bean-soup">
          {/* Small porcelain bowl */}
          <path d="M -11 -4 Q -10 8, 0 8 Q 10 8, 11 -4 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <ellipse cx="0" cy="-4" rx="11" ry="3.2" fill="#1E1418" stroke="#64748B" strokeWidth="1" />
          {/* Warm thin steam */}
          <path d="M -3 -9 Q -6 -15, -2 -20" fill="none" stroke="#E2E8F0" strokeWidth="1" opacity="0.5" />
          <path d="M 3 -8 Q 6 -14, 2 -19" fill="none" stroke="#E2E8F0" strokeWidth="1" opacity="0.45" />
        </g>
      );

    case "item_lottery_tickets":
      return (
        <g className="held-lottery-tickets" transform="rotate(-12)">
          <rect x="-8" y="-16" width="16" height="24" rx="1" transform="rotate(-8)" fill="#FDE047" stroke="#713F12" strokeWidth="0.9" />
          <rect x="-7" y="-16" width="16" height="24" rx="1" transform="rotate(4)" fill="#F87171" stroke="#7F1D1D" strokeWidth="0.9" />
          <rect x="-6" y="-15" width="16" height="24" rx="1" fill="#E2E8F0" stroke="#334155" strokeWidth="1" />
          <line x1="-2" y1="-9" x2="7" y2="-9" stroke="#1E293B" strokeWidth="1.1" />
          <line x1="-2" y1="-5" x2="7" y2="-5" stroke="#DC2626" strokeWidth="1" />
        </g>
      );

    case "item_tin_cookie_box":
      return (
        <g className="held-tin-cookie-box">
          <rect x="-13" y="-9" width="26" height="16" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1.2" />
          <rect x="-14" y="-12" width="28" height="4" rx="1" fill="#334155" stroke="#94A3B8" strokeWidth="0.9" />
          <line x1="-7" y1="-4" x2="7" y2="-4" stroke="#FACC15" strokeWidth="1.2" opacity="0.7" />
        </g>
      );

    case "item_framed_old_photo":
      return (
        <g className="held-framed-old-photo" transform="rotate(8)">
          <rect x="-11" y="-15" width="22" height="28" rx="1.5" fill="#1E1B18" stroke="#78716C" strokeWidth="1.2" />
          <rect x="-8.5" y="-12.5" width="17" height="23" fill="#A89F81" opacity="0.88" />
          <circle cx="-3" cy="-5" r="2.2" fill="#1C1917" />
          <path d="M -6 5 L -5 -2 L -1 -2 L 0 5 Z" fill="#1C1917" />
          <circle cx="3.5" cy="-6" r="2.4" fill="#1C1917" />
          <path d="M 1 6 L 2 -3 L 6 -3 L 7 6 Z" fill="#1C1917" />
        </g>
      );

    case "item_hand_towel":
      return (
        <g className="held-hand-towel" transform="rotate(10)">
          {/* Soft folded cotton hand towel clutched at [0,0] */}
          <path
            d="M -11 -7 C -12 -11, 10 -11, 12 -6 L 11 9 C 10 12, -9 12, -11 8 Z"
            fill="#E2E8F0"
            stroke="#64748B"
            strokeWidth="1.2"
          />
          {/* Folded fabric layers & creases */}
          <path d="M -9 -2 Q 0 1 9 -2" fill="none" stroke="#94A3B8" strokeWidth="1.1" />
          <path d="M -8 4 Q 0 6 8 3" fill="none" stroke="#94A3B8" strokeWidth="1" />
          <line x1="-10" y1="6" x2="10" y2="6" stroke="#CBD5E1" strokeWidth="1.3" strokeDasharray="2,1.5" />
        </g>
      );

    case "item_folded_cash_bundle":
      return (
        <g className="held-folded-cash-bundle" transform="rotate(-14)">
          {/* Stacked worn old banknotes */}
          <rect x="-13" y="-8" width="26" height="15" rx="1.5" fill="#1E2F23" stroke="#0F1F14" strokeWidth="1.1" />
          <rect x="-12" y="-10" width="25" height="14" rx="1.5" fill="#294030" stroke="#4ADE80" strokeWidth="0.6" strokeOpacity="0.45" />
          <rect x="-11" y="-12" width="24" height="13" rx="1.2" fill="#324D3A" stroke="#86EFAC" strokeWidth="0.6" strokeOpacity="0.5" />
          {/* Yellow rubber band wrapped around the middle */}
          <line x1="-1" y1="-12" x2="-1" y2="3" stroke="#FACC15" strokeWidth="2.2" />
          <line x1="2" y1="-12" x2="2" y2="3" stroke="#EAB308" strokeWidth="1.4" />
        </g>
      );

    case "item_folder_documents":
      return (
        <g className="held-folder-documents" transform="rotate(-12)">
          {/* Folder back & yellowed document sheets */}
          <rect x="-14" y="-20" width="28" height="36" rx="1.5" fill="#451A03" stroke="#1C1917" strokeWidth="1.2" />
          <rect x="-11" y="-22" width="23" height="32" rx="1" fill="#E7E5E4" stroke="#A8A29E" strokeWidth="0.8" />
          <line x1="-7" y1="-15" x2="8" y2="-15" stroke="#64748B" strokeWidth="1" />
          <line x1="-7" y1="-10" x2="8" y2="-10" stroke="#64748B" strokeWidth="1" />
          <line x1="-7" y1="-5" x2="4" y2="-5" stroke="#64748B" strokeWidth="1" />
          {/* Red official stamp */}
          <circle cx="4" cy="2" r="4" fill="none" stroke="#DC2626" strokeWidth="1.2" opacity="0.85" />
          <circle cx="4" cy="2" r="1.5" fill="#DC2626" opacity="0.65" />
          {/* Folder front cover */}
          <rect x="-14" y="-16" width="26" height="32" rx="1.5" fill="#78350F" stroke="#292524" strokeWidth="1.1" opacity="0.92" />
        </g>
      );

    case "item_axe":
    case "item_golden_axe":
    case "item_silver_axe": {
      const metal = itemId === "item_golden_axe" ? "#EAB308" : itemId === "item_silver_axe" ? "#CBD5E1" : "#64748B";
      return (
        <g className="held-axe" transform="rotate(12)">
          <rect x="-2.5" y="-64" width="5" height="96" rx="2" fill="#78350F" stroke="#0F172A" strokeWidth="1.2" />
          <path d="M-4,-60L11,-62C20,-69 27,-72 34,-72C38,-60 38,-44 33,-32C26,-36 19,-40 10,-43L-4,-45Z" fill={metal} stroke="#0F172A" strokeWidth="1.2" />
        </g>
      );
    }

    case "item_wrench":
      return (
        <g className="held-wrench" transform="rotate(-35)">
          {/* Steel shaft */}
          <rect x="-3" y="-26" width="6" height="44" rx="1.5" fill="#64748B" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="-1" y1="-20" x2="-1" y2="12" stroke="#CBD5E1" strokeWidth="0.9" opacity="0.6" />
          {/* Top open-end jaw */}
          <path d="M -8 -24 C -9 -32, -3 -35, -3 -28 L 3 -28 C 3 -35, 9 -32, 8 -24 L 4 -21 L -4 -21 Z" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.2" />
          {/* Bottom jaw */}
          <path d="M -7 16 C -8 24, -3 26, -3 20 L 3 20 C 3 26, 8 24, 7 16 Z" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.2" />
        </g>
      );

    case "item_bunch_of_keys":
      return (
        <g className="held-bunch-of-keys">
          {/* Iron key ring */}
          <circle cx="0" cy="-2" r="6" fill="none" stroke="#94A3B8" strokeWidth="2" />
          {/* Dangling old keys */}
          {[-22, -6, 10, 26].map((deg, i) => (
            <g key={i} transform={`translate(0, 3) rotate(${deg})`}>
              <rect x="-1.2" y="0" width="2.4" height="16" rx="0.8" fill={i % 2 === 0 ? "#64748B" : "#78716C"} stroke="#0F172A" strokeWidth="0.8" />
              <rect x="1" y="10" width="3.5" height="2" fill="#475569" />
              <rect x="1" y="13.5" width="2.5" height="2" fill="#475569" />
            </g>
          ))}
        </g>
      );

    case "item_krama_bundle":
      return (
        <g className="held-krama-bundle">
          {/* Round cloth bundle */}
          <path
            d="M -14 8 C -16 20, 16 20, 14 8 C 14 -2, 6 -6, 0 -6 C -6 -6, -14 -2, -14 8 Z"
            fill="#1E293B"
            stroke="#09090B"
            strokeWidth="1.4"
          />
          {/* Krama checkered pattern */}
          <line x1="-10" y1="2" x2="10" y2="2" stroke="#94A3B8" strokeWidth="1.2" opacity="0.45" />
          <line x1="-12" y1="9" x2="12" y2="9" stroke="#94A3B8" strokeWidth="1.2" opacity="0.45" />
          <line x1="-5" y1="-4" x2="-5" y2="16" stroke="#CBD5E1" strokeWidth="1.1" opacity="0.4" />
          <line x1="5" y1="-4" x2="5" y2="16" stroke="#CBD5E1" strokeWidth="1.1" opacity="0.4" />
          {/* Tight dead knot & rabbit ears at top */}
          <circle cx="0" cy="-7" r="4.5" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
          <path d="M -2 -10 L -8 -18 L -3 -14 Z M 2 -10 L 8 -18 L 3 -14 Z" fill="#1E293B" stroke="#475569" strokeWidth="0.9" />
        </g>
      );

    case "item_electric_meter":
      return (
        <g className="held-electric-meter">
          {/* Outer casing */}
          <rect x="-15" y="-22" width="30" height="38" rx="3" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="-11" y="-18" width="22" height="24" rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1" />
          {/* Circular glass window & spinning disc */}
          <circle cx="0" cy="-8" r="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
          <line x1="-6" y1="-6" x2="6" y2="-6" stroke="#CBD5E1" strokeWidth="1.8" />
          {/* Mechanical number strip */}
          <rect x="-8" y="2" width="16" height="4.5" fill="#09090B" stroke="#64748B" strokeWidth="0.6" />
          <text x="0" y="5.5" textAnchor="middle" fill="#E2E8F0" fontSize="3.8" fontFamily="monospace">05212</text>
          {/* Terminal block */}
          <rect x="-10" y="10" width="20" height="5" fill="#1E293B" />
        </g>
      );

    case "item_delivery_parcel":
      return (
        <g className="held-delivery-parcel">
          {/* Cardboard box */}
          <rect x="-15" y="-14" width="30" height="26" rx="1.5" fill="#78350F" stroke="#292524" strokeWidth="1.3" />
          {/* Packing tape */}
          <rect x="-4" y="-14" width="8" height="26" fill="#D4AF37" opacity="0.65" />
          {/* Shipping label */}
          <rect x="-12" y="-9" width="10" height="7" fill="#E2E8F0" opacity="0.85" />
          <line x1="-10" y1="-6" x2="-4" y2="-6" stroke="#0F172A" strokeWidth="0.8" />
          <line x1="-10" y1="-4" x2="-5" y2="-4" stroke="#0F172A" strokeWidth="0.8" />
        </g>
      );

    case "item_landline_phone":
      return (
        <g className="held-landline-phone" transform="rotate(-18)">
          {/* Classic telephone handset */}
          <path
            d="M -6 -22 C -12 -22, -14 -14, -8 -10 L -6 -10 L -6 10 L -8 10 C -14 14, -12 22, -6 22 C 0 22, 2 14, 0 8 L 0 -8 C 2 -14, 0 -22, -6 -22 Z"
            fill="#0F172A"
            stroke="#475569"
            strokeWidth="1.3"
          />
          {/* Coiled spiral cord */}
          <path
            d="M -6 22 Q -11 26 -6 30 Q -1 34 -6 38 Q -11 42 -6 46"
            fill="none"
            stroke="#334155"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );

    case "item_electric_meter_notebook":
      return (
        <g className="held-electric-meter-notebook" transform="rotate(-12)">
          {/* Thick worn notebook */}
          <rect x="-13" y="-18" width="26" height="32" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
          <rect x="-11" y="-16" width="20" height="28" fill="#CBD5E1" opacity="0.85" />
          <line x1="-13" y1="-18" x2="-13" y2="14" stroke="#09090B" strokeWidth="3" />
          {/* Ledger lines */}
          {[-10, -4, 2, 8].map((ly) => (
            <line key={ly} x1="-8" y1={ly} x2="6" y2={ly} stroke="#64748B" strokeWidth="0.9" />
          ))}
          {/* Blue plastic ballpoint pen */}
          <g transform="translate(8, -8) rotate(25)">
            <rect x="-1.5" y="-12" width="3" height="22" rx="0.8" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.6" />
            <polygon points="-1.5,10 1.5,10 0,14" fill="#94A3B8" />
          </g>
        </g>
      );

    case "item_hand_drawn_map":
      return (
        <g className="held-hand-drawn-map" transform="rotate(-10)">
          {/* Folded double map sheet */}
          <polygon points="-16,-14 14,-16 18,12 -12,14" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <line x1="0" y1="-15" x2="2" y2="13" stroke="#94A3B8" strokeWidth="1" strokeDasharray="2 2" />
          {/* Hand-drawn alley paths & red circle */}
          <path d="M -10 -6 L 10 -4 M -2 -10 L 0 8 M 4 -4 L 12 4" stroke="#1E293B" strokeWidth="1.1" fill="none" />
          <circle cx="9" cy="3" r="3.5" fill="none" stroke="#DC2626" strokeWidth="1.1" />
        </g>
      );

    case "item_pencil_note_sheet":
      return (
        <g className="held-pencil-note-sheet" transform="rotate(-8)">
          <rect x="-12" y="-16" width="24" height="28" rx="1" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.2" />
          <line x1="-8" y1="-10" x2="8" y2="-10" stroke="#334155" strokeWidth="1" />
          <line x1="-8" y1="-5" x2="5" y2="-5" stroke="#334155" strokeWidth="1" />
          <line x1="-8" y1="0" x2="7" y2="0" stroke="#334155" strokeWidth="1" />
          {/* Thin wooden pencil */}
          <g transform="translate(6, -2) rotate(32)">
            <rect x="-1.2" y="-14" width="2.4" height="22" fill="#CA8A04" stroke="#422006" strokeWidth="0.6" />
            <polygon points="-1.2,8 1.2,8 0,12" fill="#1E293B" />
          </g>
        </g>
      );

    case "item_folded_paper_fan":
      return (
        <g className="held-folded-paper-fan" transform="rotate(-22)">
          <path d="M 0 2 L -18 -18 A 22 22 0 0 1 18 -18 Z" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
          {[-12, -6, 0, 6, 12].map((fx) => (
            <line key={fx} x1="0" y1="2" x2={fx} y2="-18" stroke="#475569" strokeWidth="0.8" />
          ))}
          <rect x="-2" y="0" width="4" height="8" rx="1" fill="#78350F" />
        </g>
      );

    case "item_insulated_pliers":
      return (
        <g className="held-insulated-pliers" transform="rotate(-28)">
          {/* Steel jaws */}
          <path d="M -3 -16 L -1 -4 L 1 -4 L 3 -16 L 1 -16 L 0 -8 L -1 -16 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
          <circle cx="0" cy="-3" r="3" fill="#475569" stroke="#0F172A" strokeWidth="1" />
          {/* Dark insulated handles */}
          <path d="M -2 0 Q -6 10 -4 18" fill="none" stroke="#991B1B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 2 0 Q 6 10 4 18" fill="none" stroke="#991B1B" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case "item_beer_glass":
      return (
        <g className="held-beer-glass">
          <polygon points="-7,-14 7,-14 5,6 -5,6" fill="#F59E0B" opacity="0.78" stroke="#CBD5E1" strokeWidth="1.4" />
          <rect x="-3.5" y="-11" width="4" height="4" fill="#F8FAFC" opacity="0.8" />
          <rect x="0.5" y="-8" width="3.5" height="3.5" fill="#F8FAFC" opacity="0.75" />
          <ellipse cx="0" cy="-14" rx="7" ry="2" fill="#FEF3C7" opacity="0.6" />
        </g>
      );

    case "item_ceramic_ash_urn_held":
      return (
        <g className="held-ceramic-ash-urn">
          <path
            d="M -10 8 L -13 -7 C -14 -17, -8 -23, -7 -25 L 7 -25 C 8 -23, 14 -17, 13 -7 L 10 8 Z"
            fill="#475569"
            stroke="#0F172A"
            strokeWidth="1.4"
          />
          <path d="M -7 -19 C -9 -13, -9 -5, -6 4" fill="none" stroke="#CBD5E1" strokeWidth="1.4" opacity="0.55" />
          <ellipse cx="0" cy="-26" rx="9" ry="2.8" fill="#64748B" stroke="#0F172A" strokeWidth="1.1" />
          <circle cx="0" cy="-30" r="2.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1" />
        </g>
      );
  }
}

