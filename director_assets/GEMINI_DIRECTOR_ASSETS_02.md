# GEMINI DIRECTOR ASSETS — PHẦN 02 (EXTENDED PACK)
> Tài liệu bổ sung cho `GEMINI_DIRECTOR_ASSETS_01.md`. Dùng định dạng súc tích để Gemini Web đọc trọn vẹn 100% không bị cắt bớt.

---

## 1. CÔNG TRÌNH & BỐI CẢNH (`StructureId` — neo `Y=800px`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa | Slot được phép |
| :--- | :--- | :--- | :--- |
| `structure_rusted_iron_gate` | Cổng sắt sơn xanh khóa xích gỉ | Cánh cổng sắt song dọc sơn xanh bạc màu, giữa hai cánh quấn xích sắt gỉ nâu và ổ khóa lớn | Tất cả 5 Ground Slots |
| `structure_wall_electric_meter` | Trụ tường gắn hộp công tơ điện cơ | Mảng tường rêu phong gắn công tơ điện vỏ đục, kính tròn lộ đĩa nhôm và dãy số `05212` phát sáng nhẹ | Tất cả 5 Ground Slots |
| `structure_wooden_stool_hanging_bulb` | Ghế đẩu gỗ & bóng đèn tròn treo dây cuộn | Ghế đẩu gỗ sát cửa, phía trên treo bóng đèn sợi đốt tỏa ánh sáng vàng ấm với dây điện cuộn gọn không cắm nguồn | Tất cả 5 Ground Slots |
| `structure_white_sheet_furniture` | Bộ bàn ghế gỗ phủ vải trắng | Bộ bàn ghế phòng khách bỏ hoang phủ kín vải trắng bám bụi mờ ảo | Tất cả 5 Ground Slots |
| `structure_mechanic_repair_stall` | Sạp sửa xe & quán nước cóc đầu hẻm | Góc sạp sửa xe đầu hẻm với thùng đồ nghề, lốp xe cũ, bàn nhựa thấp và ly thủy tinh | Tất cả 5 Ground Slots |
| `structure_two_story_abandoned_alley_house` | Mặt tiền nhà 1 trệt 1 lầu bỏ hoang rêu phong cuối hẻm | Mặt tiền nhà hẻm 1 trệt 1 lầu bỏ hoang lâu năm, tường loang rêu mốc, cửa kính mờ kéo rèm kín, ban công tầng 1 trống rỗng | Tất cả 5 Ground Slots |

---

## 2. CHI TIẾT & ĐẠO CỤ CẢNH (`DetailId`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa | Slot được phép |
| :--- | :--- | :--- | :--- |
| `detail_cut_electric_wire` | Đầu dây điện bị cắt cụt cháy đen | Cáp điện từ trên cao thòng xuống, đầu dây cắt đứt nham nhở cháy đen như đuôi chuột | Cả 5 Ground & 3 Air Slots |
| `detail_krama_bundle_altar` | Gói khăn rằn buộc nút chết trên bàn thờ | Gói vải khăn rằn buộc nút chết đặt trên mặt bàn thờ (hỗ trợ `offsetY` âm) | Tất cả 5 Ground Slots |
| `detail_ceramic_ash_urn` | Hũ gốm nhỏ đựng tro cốt | Hũ gốm men sứ nhỏ có nắp đặt trong hộc tường chùa hoặc bàn thờ (hỗ trợ `offsetY` âm) | Tất cả 5 Ground Slots |
| `detail_faceless_hair_ghost` | Hồn ma không mặt tóc xõa bí ẩn | Thực thể oan hồn phi nhân dạng: đầu trống không mặt mũi, tóc đen dài xõa rũ che kín, áo liệm tan vào sương khói | Cả 5 Ground & 3 Air Slots |
| `detail_ghost_aura_cold_mist` | Hào quang sương lạnh âm khí | Làn sương âm khí lạnh lẽo xoáy tròn màu xanh lân tinh nhạt đặt làm hào quang nền | Cả 5 Ground & 3 Air Slots |
| `detail_ghost_aura_blood_curse` | Hào quang oán khí đỏ thẫm | Luồng oán khí đỏ máu pha khói đen cuồn cuộn bốc lên quanh thực thể hoặc vật bị nguyền | Cả 5 Ground & 3 Air Slots |
| `detail_ghost_aura_void_vortex` | Vòng xoáy bóng tối nuốt sáng | Vòng xoáy bóng tối thẳm sâu bẻ cong không gian xung quanh thực thể bí ẩn | Cả 5 Ground & 3 Air Slots |

---

## 3. NHÂN VẬT, TRANG PHỤC & PHỤ KIỆN (`ActorConfig`)

### Khung cơ thể (`base`) & Khuôn mặt (`face`)
- **`base`**: `ghost_faceless_shroud` — Oan hồn không mặt tóc xõa bí ẩn (phi nhân dạng hoàn toàn: vải liệm rách tan vào sương khói, đầu trống không mặt mũi phủ kín tóc đen dài xõa rũ, tay vuốt bóng tối và hào quang lạnh).
- **`face`**: `face_hair_draped_faceless` — Đầu trống không mặt mũi, toàn bộ khuôn mặt là khoảng tối trống rỗng bị che lấp bởi mái tóc đen dài xõa rũ.

### Trang phục (`costume`)
- `outfit_electrician_uniform`: Áo sơ mi bảo hộ ngành điện tay dài cài cúc ngay ngắn, quần tây tối màu, giày vải lao động.
- `outfit_office_blouse_trousers`: Áo sơ mi nữ cổ bẻ thanh lịch phối quần âu công sở gọn gàng.
- `outfit_mechanic_workwear`: Áo lao động sờn cũ lấm lem vệt dầu nhớt, xắn tay áo cao, phối quần kaki tối màu.

### Phụ kiện Vai (`shoulderItem`) & Đầu (`headItem`)
- `shoulder_crossbody_bag`: Túi vải bố đeo chéo qua vai rủ ngang hông đựng sổ ghi điện, bút và đèn pin.
- `head_safety_helmet`: Mũ bảo hộ nhựa cứng có vành trước của công nhân kỹ thuật điện lực.

### Đồ vật cầm tay (`heldItem`)
- `item_folder_documents`: Tập hồ sơ biên bản cắt điện có dấu đỏ.
- `item_wrench`: Cây cờ lê sửa xe hai đầu bằng thép cứng.
- `item_bunch_of_keys`: Chùm chìa khóa cửa cũ kỹ xâu trên khoen sắt.
- `item_krama_bundle`: Gói tro cốt bọc khăn rằn caro buộc nút chết chặt ở đỉnh.
- `item_electric_meter`: Công tơ điện cơ tháo rời mặt kính tròn lộ đĩa nhôm và dãy số.
- `item_delivery_parcel`: Hộp carton vuông nhỏ dán băng keo giao chuyển phát.
- `item_landline_phone`: Ống nghe điện thoại bàn cổ điển có dây xoắn ốc.

---

## 4. ĐẠO CỤ MẶT BÀN TOP-DOWN (`TabletopPropId`)
- `prop_electric_meter_notebook`: Cuốn sổ ghi chỉ số điện lực bìa nhàu mở trang kẻ bảng 2009-2017, cột ghi chú viết tay nhiều màu mực `'Ghi cho đúng'`, kèm bút bi nhựa và bản đồ vẽ tay.
- `prop_power_cutoff_report`: Tờ biên bản cắt điện ố vàng ngày `28/03/2009` đóng dấu đỏ tròn, ghi lý do `'Chủ hộ đã mất'` và dòng chữ nhỏ sát lề `'Đèn vẫn sáng'`.
