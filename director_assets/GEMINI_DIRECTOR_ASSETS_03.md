# GEMINI DIRECTOR ASSETS — PHẦN 03 (SAIGON ALLEY & ELECTRIC METER PACK)
> Tài liệu bổ sung cho `GEMINI_DIRECTOR_ASSETS_01.md` và `GEMINI_DIRECTOR_ASSETS_02.md`. Dùng định dạng súc tích để Gemini Web đọc trọn vẹn 100% không bị cắt bớt.

---

## 1. BỐI CẢNH & PHÔNG NỀN (`ThemeId`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa | Ghi chú |
| :--- | :--- | :--- | :--- |
| `theme_old_saigon_canal_alley` | Con hẻm cũ nghèo ven kênh Quận 8 (Sài Gòn) | Phông nền 2D silhouette hẻm đô thị lao động cũ Sài Gòn (2017): mặt nền xi măng ẩm nứt nẻ, dãy nhà phố thấp mái tôn/ngói mờ phía sau, dây điện chằng chịt trên cao, rào kênh tối hậu cảnh, không có đèn neon sầm uất. | Ngoài trời |
| `theme_abandoned_saigon_house_interior` | Nội thất nhà phố 1 trệt 1 lầu bỏ hoang Sài Gòn | Không gian phòng khách nhà gạch đô thị cũ bỏ hoang: tường vôi loang ẩm rêu mốc, nền gạch bông cũ phủ bụi xám dày, trần đúc/tôn cũ tối màu và khung cửa kính mờ phía trước hé sáng từ ngoài hẻm. | Trong nhà |
| `theme_vietnamese_temple_interior` | Không gian gian gửi tro cốt chùa Việt Nam | Nội thất khu lưu giữ tro cốt trong chùa cổ: cột gỗ nâu sẫm trầm mặc, nền gạch tàu/gạch men tĩnh lặng, ánh nắng sớm xuyên chéo qua cửa tạo bầu không khí thanh thản ấm áp. | Trong chùa |

---

## 2. CÔNG TRÌNH & BỐI CẢNH (`StructureId` — neo `Y=800px`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa | Slot được phép |
| :--- | :--- | :--- | :--- |
| `structure_office_desk_files` | Bàn làm việc hành chính điện lực kèm ghế | Bàn gỗ/kim loại văn phòng mặt phẳng độ cao `Y=-75px` bày chồng sổ giao tuyến cũ và giấy bản đồ vẽ tay, kèm ghế tựa văn phòng. | Tất cả 5 Ground Slots |
| `structure_metal_filing_cabinet` | Tủ sắt đứng đựng hồ sơ lưu trữ | Tủ sắt hồ sơ cao 4 ngăn kéo dọc có tay cầm và nhãn dán năm (`2009`), một ngăn kéo hé nhẹ lộ tập biên bản cũ. | Tất cả 5 Ground Slots |
| `structure_locked_storage_locker` | Ngăn tủ kho vật tư khóa hai ổ | Kệ/tủ sắt lưới kho điện lực có cánh cửa chốt hai ổ khóa móc lớn, lộ ngăn trống rỗng không có công tơ bên trong. | Tất cả 5 Ground Slots |
| `structure_clean_columbarium_wall` | Tường hộc gửi tro cốt chùa trung tính | Bức tường chia nhiều ô vuông lưu tro cốt đồng đều trung tính (không gắn số 42), làm nổi bật hai ngăn sát cạnh nhau ở tầm mắt đặt hai hũ gốm nhỏ và hai bảng tên liền kề. | Tất cả 5 Ground Slots |
| `structure_utility_pole_transformer` | Cột điện bê tông & trạm biến áp đầu hẻm | Trụ điện bê tông cao gắn hộp trạm biến áp kim loại và bó dây cáp điện vươn ngang qua hẻm, có thể nhá tia lửa nhẹ khi mô tả sự cố cúp điện. | Tất cả 5 Ground Slots |

---

## 3. CHI TIẾT & ĐẠO CỤ CẢNH (`DetailId`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa | Slot được phép |
| :--- | :--- | :--- | :--- |
| `detail_coal_stove_alley` | Bếp than tổ ong nhỏ đầu hẻm | Chiếc bếp lò than tổ ong thấp đặt trên nền xi măng đầu hẻm, khe gió ánh đỏ hồng và làn khói mỏng uốn lượn bay lên buổi sáng. | Tất cả 5 Ground Slots |
| `detail_vegetable_basket` | Rổ tre đựng rau xanh | Chiếc rổ tre tròn đầy cọng rau xanh sẫm và vài cọng rau nhặt dở đặt sát mặt đất trước cửa nhà hẻm. | Tất cả 5 Ground Slots |
| `detail_beer_table_glasses` | Bàn nhựa nhậu thấp & ly bia đầu hẻm | Bàn nhựa vuông thấp kiểu vỉa hè Sài Gòn cùng 2 ly thủy tinh bia đá, chai bia cũ và đĩa mồi nhỏ đặt trên mặt đất. | Tất cả 5 Ground Slots |
| `detail_alley_street_lamp` | Đèn đường cột sắt đầu/cuối hẻm | Cần đèn đường công cộng cũ nhô ra từ tường/cột cao tạo quầng sáng vàng trắng dịu. | Cả 5 Ground & 3 Air Slots |
| `detail_warm_lit_frosted_window` | Ô cửa kính mờ phát ánh đèn vàng ấm & mép rèm khẽ động | Khung cửa sổ kính mờ phát ánh vàng hổ phách đều ấm áp như đèn chờ cơm giữa bóng tối cúp điện toàn hẻm, bên trong có mép rèm vải khẽ động. | Cả 5 Ground & 3 Air Slots |
| `detail_glass_wiping_condensation` | Vết hơi nước & vòng lau tròn trên mặt kính công tơ | Cụm các vệt nước đọng dạng vòng xoắn tròn từ tâm kính lan ra mép giống dấu ống tay áo vừa lau sạch. | Cả 5 Ground & 3 Air Slots |
| `detail_wrinkled_ghost_hands_altar` | Đôi bàn tay gầy nhăn đặt lên bàn thờ | Cặp bàn tay người già gầy guộc, nổi gân và nếp nhăn mờ ảo đặt nhẹ lên mặt gỗ bàn thờ ngay cạnh gói khăn rằn (hỗ trợ `offsetY` âm). | Tất cả 5 Ground Slots |
| `detail_two_bw_altar_photos` | Hai khung ảnh thờ đen trắng đặt cạnh nhau | Hai tấm khung di ảnh cổ đen trắng phủ lớp bụi mỏng đặt sát nhau trên mặt bàn thờ (hỗ trợ `offsetY` âm). | Tất cả 5 Ground Slots |
| `detail_columbarium_nameplate` | Tấm bảng tên nhỏ trung tính gắn ngăn tro cốt | Tấm bảng tên nhỏ hình chữ nhật màu đá/mica xám nhạt gắn trước hộc lưu tro cốt, đặt hai tấm sát cạnh nhau. | Cả 5 Ground & 3 Air Slots |
| `detail_open_krama_cloth` | Tấm khăn rằn đã gỡ nút rũ xuống mặt bàn | Chiếc khăn rằn caro cũ bung mở mềm mại nằm cạnh chiếc hũ gốm nhỏ chứa tro cốt trên bàn thờ (hỗ trợ `offsetY` âm). | Tất cả 5 Ground Slots |
| `detail_tiny_3watt_bulb` | Bóng đèn tròn nhỏ 3 oát ánh vàng yếu | Bóng đèn sợi đốt nhỏ xíu tỏa ánh sáng vàng dịu rất yếu chỉ đủ soi mờ cạnh di ảnh (tương ứng 1 số điện mỗi tháng). | Cả 5 Ground & 3 Air Slots |
| `detail_dust_motes_cobwebs` | Mạng nhện góc phòng & hạt bụi lơ lửng | Mạng nhện mỏng giăng góc trần/vách cùng các hạt bụi li ti trôi chậm trong luồng sáng mờ tạo cảm giác căn nhà bỏ kín tám năm. | Cả 5 Ground & 3 Air Slots |
| `detail_wall_calendar_2017` | Tờ lịch treo tường năm 2017 | Tờ lịch giấy xé treo trên tường hiển thị rõ dãy số ngày 28, 30, 31 của các tháng Hai, Ba, Tư, Năm 2017. | Cả 5 Ground & 3 Air Slots |
| `detail_landline_phone_base` | Máy điện thoại bàn cố định kiểu cũ | Đế máy điện thoại bàn bấm nút màu ngà/xám cũ kỹ kèm dây xoắn ốc đặt trên mặt bàn gỗ (hỗ trợ `offsetY` âm `-75`). | Tất cả 5 Ground Slots |

---

## 4. NHÂN VẬT, TRANG PHỤC & PHỤ KIỆN (`ActorConfig`)

### Trang phục (`costume`)
- `outfit_faded_dark_ba_ba`: Bộ áo bà ba sẫm màu nâu xám cũ kỹ sờn mép phối quần lụa đen rộng mặc ở nhà (bà Hạnh).
- `outfit_90s_worker_shirt`: Áo sơ mi ngắn tay sọc mờ hơi rộng thùng thình kiểu năm 1998 bỏ ngoài quần kaki tối màu sờn gấu (anh Quân).
- `outfit_dusty_laborer_clothes`: Áo thun/sơ mi ngắn tay bạc màu lấm bụi đất công trình, quần vải dài cũ sờn và đôi dép lê giản dị.
- `outfit_delivery_shipper_jacket`: Áo khoác gió mỏng thể thao có vạch sọc phản quang nhạt ngang ngực phối quần jean tối màu đặc trưng shipper.
- `outfit_electrician_coverall`: Áo quần bảo hộ kỹ thuật điện lực tay ngắn màu xanh xám sẫm kèm dây đai nhỏ cài túi đồ nghề bên hông.
- `outfit_electrician_vest_polo`: Áo thun tối màu mặc bên trong chiếc áo gile kỹ thuật nhiều túi có dải phản quang nhạt phối quần tây lao động.
- `outfit_countryside_floral_ba_ba`: Áo bà ba vải bông họa tiết hoa nhí nền xanh rêu dịu mắt kiểu mẹ quê Bến Tre, phối quần đen ống rộng (mẹ Khôi).
- `outfit_faded_purple_ba_ba`: Áo bà ba mặc nhà màu tím than sẫm bạc phếch theo năm tháng phối quần lụa đen (bà cụ 1).
- `outfit_plaid_elder_blouse`: Áo cánh cổ tròn kẻ ca-rô nhỏ tông nâu xám nhạt của phụ nữ lớn tuổi miền Nam xưa phối quần đen (bà cụ 2).

### Khuôn mặt (`face`)
- `face_office_woman_calm`: Gương mặt phụ nữ ngoài 30 tuổi tóc buộc gọn, ánh mắt điềm tĩnh né tránh cùng nụ cười mỉm gượng.
- `face_kind_mechanic_man`: Người đàn ông trung niên Nam Bộ da sạm nắng, tóc ngắn điểm bạc, nếp nhăn chân chim hiền hậu nhưng đượm nét lo âu.
- `face_haggard_elder_mother`: Bà lão gầy gò tóc bạc búi thấp, gò má cao hốc mắt sâu chất chứa ân hận và mong mỏi mòn mỏi suốt nhiều năm.
- `face_stubborn_young_man`: Thanh niên khoảng 22–25 tuổi tóc rẽ ngôi kiểu thập niên 90, lông mày chau lại nét nóng nảy bướng bỉnh pha uất ức.
- `face_sunburned_stranger`: Khuôn mặt đàn ông trung niên rám nắng sạm đen vì gió bụi công trình xa, ánh mắt trầm lặng nặng nghĩa tình.
- `face_confused_young_courier`: Gương mặt trẻ trung tóc ngắn gọn, ánh mắt ngơ ngác hơi nheo lại tìm số nhà trong con hẻm vắng.
- `face_weathered_technician`: Nam thợ kỹ thuật trung niên hàm vuông rắn rỏi, râu lún phún, ánh mắt nghi hoặc và bất an.
- `face_nervous_junior_worker`: Khuôn mặt nam thanh niên trẻ gầy, lông mày nhíu nhẹ, đôi mắt mở lớn kinh ngạc trước hiện tượng siêu nhiên.
- `face_kind_middle_aged_mother`: Phụ nữ trung niên miền Tây tóc búi thấp pha sợi bạc, nụ cười dịu dàng nhân hậu, ánh mắt hơi nheo mờ vì bệnh mắt.
- `face_toothless_grandma_calm`: Cụ bà tóc bạc trắng búi tròn nhỏ, nhiều nếp nhăn hiền hậu, khuôn miệng móm nhẹ.

### Đồ vật cầm tay (`heldItem` — Hand Socket `[0, 0]`)
- `item_electric_meter_notebook`: Cuốn sổ dày gáy sờn bìa nhàu kèm cây bút bi nhựa xanh để Khôi cầm tay đọc số, lật sổ và ghi chép.
- `item_hand_drawn_map`: Tờ giấy đôi gấp mép vẽ ngoằn ngoèo sơ đồ các con hẻm và ký hiệu nhà `14/3` bằng bút bi.
- `item_pencil_note_sheet`: Tờ giấy rời ghi cột số ngày đối chiếu số điện kèm cây bút chì gỗ mảnh cho cảnh tính nhẩm `40W` và `3W`.
- `item_folded_paper_fan`: Chiếc quạt giấy gấp nan tre cổ điển phe phẩy tạo nhịp khi nóng bức mất điện.
- `item_insulated_pliers`: Cây kìm thép mũi bằng cán bọc nhựa cách điện sẫm màu dành cho thợ kỹ thuật tháo công tơ và giá đỡ.
- `item_beer_glass`: Chiếc ly thủy tinh dày đựng bia màu vàng hổ phách lẫn viên đá trắng để Khôi và chú Bảy nâng cụng ly.
- `item_ceramic_ash_urn_held`: Chiếc hũ gốm men sứ nhỏ có nắp kín được ôm bằng hai tay khi mang tro cốt ra chùa cuối đường.

### Đạo cụ Vai (`shoulderItem`) & Đầu (`headItem`)
- `shoulder_old_duffel_bag`: Chiếc túi trống vải bạt/bố sờn màu dây đeo dài vắt ngang vai thanh niên thập niên 90 bỏ đi làm công trình xa.
- `head_motorbike_helmet`: Mũ bảo hiểm chạy xe máy nửa đầu kiểu trơn tối giản dành cho người giao hàng đi lạc.

---

## 5. ĐẠO CỤ MẶT BÀN TOP-DOWN (`TabletopPropId`)
| Asset ID | Tên tiếng Việt | Vai trò ngữ nghĩa |
| :--- | :--- | :--- |
| `prop_calendar_calculation_sheet` | Tờ lịch & giấy nháp đối chiếu 40W / 3W | Góc nhìn top-down mặt bàn gồm tờ lịch tháng 2–5 năm 2017 cạnh tờ giấy nháp viết tay `13/28`, `15/31`, `14/30` (`40W x 12h`) và phép tính chia 1 số điện ra bóng `3W`, kèm bút chì gỗ. |
| `prop_hand_drawn_alley_map` | Hai tờ bản đồ vẽ tay hẻm 215 | Góc nhìn top-down hai tờ giấy kẻ ô vẽ tay sơ đồ nhánh hẻm `215`, khoanh đỏ vị trí nhà số `14/3` ở cuối cụt hẻm. |
| `prop_meter_dial_closeup` | Cận cảnh mặt kính công tơ cơ & vòng lau ướt | Góc nhìn đặc tả mặt kính tròn công tơ điện cơ sạch bóng thấy rõ đĩa nhôm, vạch đỏ, dãy số nhảy và các vòng hơi nước lau ướt. |
