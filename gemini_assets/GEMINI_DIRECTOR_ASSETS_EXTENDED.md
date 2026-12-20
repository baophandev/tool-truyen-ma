# TỪ ĐIỂN ASSET MỞ RỘNG — GEMINI DIRECTOR (EXTENDED ASSETS & CAMERA SPECS)

> **Tệp gốc:** [`GEMINI_DIRECTOR_ASSETS.md`](./GEMINI_DIRECTOR_ASSETS.md)  
> **Quy ước:** Từ nay trở đi, mọi asset mới (Công trình, Đạo cụ, Nhân vật, Trang phục, Khuôn mặt, Tư thế tay/chân, Đồ cầm tay, Góc quay mới) đều được ghi bổ sung vào **tệp này** để giữ cho tệp gốc gọn nhẹ.  
> **Khi chạy Bước 0 / Bước 1:** LLM Director cần đọc **cả 2 tệp** trong thư mục `gemini_assets/`.

---

## 1. ĐỘNG TÁC TAY & ĐỘNG TÁC CHÂN MỞ RỘNG (`CharacterPoseId`)

Tất cả 8 tư thế dưới đây đều là tư thế mặt đất (**Ground**, chỉ đặt tại 5 Ground Slots `far_left`, `mid_left`, `center`, `mid_right`, `far_right`, `offsetY = 0`).

### 1.1. Động tác tay (Hand / Arm Poses)

| Pose ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) | Gợi Ý `movingPose` / `camera.shot` |
| :--- | :--- | :--- | :--- |
| `pose_pointing` | Chỉ tay phía trước | Cánh tay trước giơ thẳng chỉ trỏ đầy cảnh báo, buộc tội hoặc chỉ hướng bóng ma đang ẩn nấp. | `medium`, `two_shot` |
| `pose_covering_face` | Ôm mặt / Che mắt kinh hãi | Hai tay đưa lên che mặt hoặc bịt miệng run rẩy trong cơn hoảng loạn tột độ. | `close_up`, `dutch_tilt` |
| `pose_praying` | Chắp tay vái lạy / Cầu khẩn | Hai tay chắp trước ngực khấn vái cô hồn, miếu hoang hoặc cầu xin tha mạng. | `medium`, `low_angle` |
| `pose_beckoning` | Vẫy tay gọi hồn | Một tay giơ lên ngoắc gọi chậm rãi đầy ma mị, dùng cho oan hồn hoặc kẻ dẫn dụ nạn nhân vào bẫy. | `medium`, `dutch_tilt_right` |
| `pose_arms_crossed` | Khoanh tay trước ngực | Hai tay bắt chéo trước ngực đầy uy quyền, cảnh giác hoặc lạnh lùng quan sát hiện trường. | `medium`, `two_shot` |
| `pose_hand_on_chin` | Chống cằm suy tư / Điều tra | Một tay gập lên chạm cằm suy ngẫm, tay kia khoanh ngang ngực — cực hợp cảnh phá án, đọc hồ sơ. | `close_up`, `medium` |
| `pose_hands_in_pockets` | Đút tay túi áo / Quần | Hai tay buông xuôi đút vào túi áo gió hoặc quần đầy bí ẩn, trầm tư trong đêm mưa. | `medium_wide`, `wide` |
| `pose_defensive_push` | Giơ hai tay chắn / Đẩy lùi | Hai tay giơ ra phía trước lòng bàn tay hướng ra để tự vệ, ngăn cản hoặc hoảng hốt lùi lại. | `medium`, `two_shot` |
| `pose_phone_to_ear` | Áp tay nghe điện thoại / Bộ đàm | Tay trước gập cao áp sát tai cầm điện thoại hoặc bộ đàm. | `close_up`, `medium` |
| `pose_clutching_chest` | Ôm ngực hoảng hốt / Đau đớn | Một tay ôm chặt trước ngực tim đập thình thịch, biểu đạt sốc tâm lý hoặc kiệt sức. | `close_up`, `medium` |

### 1.2. Động tác chân (Leg Poses)

| Pose ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) | Gợi Ý `movingPose` / `camera.shot` |
| :--- | :--- | :--- | :--- |
| `pose_kneeling` | Quỳ gối sụp lạy | Hai gối quỳ sát mặt đất `Y = 800`, thân hạ thấp, phù hợp cảnh van xin, khấn bái trước mộ cổ hoặc gục ngã. | `ground_level`, `high_angle` |
| `pose_running` | Chạy trốn hoảng loạn | Chân sải bước rộng, thân đổ về trước, tay đánh mạnh — chuyên dùng khi bỏ chạy bán sống bán chết. | Dùng tốt cho `movingPose`, `ground_level` |
| `pose_crouching` | Ngồi xổm / Thu mình nấp | Hai gối gập sát ngực, người thu thấp nấp sau bụi cây, bàn thờ hoặc góc tường để trốn truy sát. | `ground_level`, `high_angle` |
| `pose_limping` | Bước khập khiễng / Kéo lê chân | Một chân trụ, chân sau kéo lê dị dạng với nhịp bước chao đảo — hợp người bị thương nặng, xác sống hoặc kẻ bị ma nhập. | Dùng tốt cho `movingPose`, `low_angle` |

### JSON mẫu:
```json
{
  "id": "char_nan_nhan",
  "base": "male_adult",
  "costume": "outfit_modern_casual",
  "face": "face_scared",
  "facialAction": "blink_nervous",
  "pose": "pose_kneeling",
  "facing": "right",
  "slot": "center",
  "offsetX": 0,
  "offsetY": 0,
  "motion": {
    "targetSlot": "far_right",
    "startTimeSec": 0.2,
    "endTimeSec": 2.4,
    "easing": "ease_in",
    "autoFaceTarget": true,
    "movingPose": "pose_running"
  }
}
```

---

## 2. GÓC QUAY & CHUYỂN ĐỘNG MÁY QUAY MỞ RỘNG (`camera.shot` & `camera.motion.type`)

### 2.1. 6 Góc quay mới (`camera.shot`)

| Shot ID | Tên Tiếng Việt | Zoom & Góc Mặc Định | Mô Tả & Tác Dụng Ngữ Nghĩa |
| :--- | :--- | :--- | :--- |
| `dutch_tilt_right` | Góc nghiêng ma mị phải | `1.7x`, `yOffset: -150`, `+8.5°` | Đảo chiều góc nghiêng với `dutch_tilt` (`-7.5°`) giữa các cú cắt gây chóng mặt, mất phương hướng. |
| `low_angle` | Góc hất từ dưới lên | `1.75x`, `yOffset: -95`, `+2.5°` | Đặt máy thấp hất lên, khiến bóng ma hoặc kẻ thủ ác trông cao lớn, áp đảo kinh hoàng. |
| `high_angle` | Góc từ trên cao xuống | `1.35x`, `yOffset: -220`, `-3.0°` | Nhìn từ trên cao xuống (như camera an ninh hoặc ngọn cây), khiến nạn nhân nhỏ bé, bị rình rập. |
| `ground_level` | Góc sát mặt đất | `2.2x`, `yOffset: -35`, `0°` | Ống kính đặt sát mặt đất `Y = 800px`, đặc tả bước chân chạy trốn, bò lết hoặc quỳ gối. |
| `overhead_sky` | Góc ngước lên bầu trời | `1.25x`, `yOffset: -420`, `0°` | Hướng ống kính lên cao bắt trọn trăng máu, giá treo cổ, ngọn cây và hồn ma bay lượn. |
| `two_shot` | Góc đối đầu 2 nhân vật | `1.35x`, `yOffset: -145`, `0°` | Trung toàn cảnh cân đối để quay hai nhân vật đối mặt hoặc rình rập nhau. |

### 2.2. Chuyển động máy quay mới (`camera.motion.type`)

| Motion Type | Tên Tiếng Việt | Tham Số Hỗ Trợ | Tác Dụng Ngữ Nghĩa |
| :--- | :--- | :--- | :--- |
| `dutch_roll` | Xoay nghiêng ống kính dần | `endDutchAngle` (mặc định `-10°` hoặc đảo dấu `baseDutch`), `endZoom` | Xoay nghiêng khung hình từ từ theo thời gian, tạo cảm giác thực tại bị vặn xoắn khi tà khí xâm lấn. |

### JSON mẫu:
```json
"camera": {
  "shot": "low_angle",
  "target_actor_id": "char_bong_ma",
  "shake": "none",
  "keyframes": [
    {
      "startTimeSec": 0.0,
      "transition": "cut",
      "shot": "ground_level",
      "target_actor_id": "char_nan_nhan",
      "shake": "none"
    },
    {
      "startTimeSec": 2.2,
      "transition": "smooth",
      "transitionDurationSec": 1.2,
      "shot": "low_angle",
      "target_actor_id": "char_bong_ma",
      "shake": "none",
      "motion": {
        "type": "dutch_roll",
        "endDutchAngle": 10,
        "startTimeSec": 2.2,
        "endTimeSec": 5.0,
        "easing": "ease_in_out"
      }
    }
  ]
}
```

---

## 3. BỘ ASSET BỐI CẢNH CẢNG BIỂN, CÔNG NGHIỆP & ĐIỀU TRA (PORT & INDUSTRIAL HORROR PACK)

### 3.1. Bối cảnh / Không gian (`ThemeId`)

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) | Gợi Ý `sky_preset` |
| :--- | :--- | :--- | :--- |
| `theme_port_guard_shack` | Không gian trong chòi trực mái tôn cảng biển | Chòi bảo vệ hẹp dưới 12m², vách tôn gỉ, trần dốc lộ xà gồ, ánh sáng màn hình CCTV xanh xám. | `dim_indoor_night`, `flickering_fluorescent` |
| `theme_seaport_container_yard` | Bãi container cảng biển đêm mưa | Bãi cảng ngoài trời, mặt sân bê tông kẻ vạch sơn trắng ướt phản đèn vàng, xa xa có cần cẩu giàn. | `stormy_dark`, `foggy_night` |
| `theme_container_interior` | Bên trong khoang container thép tối | Khoang thép hộp hẹp ngột ngạt sâu >12m, vách tôn sóng, sàn gỗ mục ẩm, khe sáng hắt từ cửa. | `dim_indoor_night` |
| `theme_seaport_canal_road` | Đường công vụ ven kênh cảng đêm mưa | Đường nhựa vắng ven kênh nước đen loang dầu, cột điện xiêu vẹo, rào tôn công nghiệp. | `foggy_night`, `stormy_dark` |
| `theme_overpass_highway_night` | Gầm cầu vượt đại lộ cảng đêm mưa | Đại lộ dưới cầu vượt bê tông khổng lồ, con kè tối sâu, ánh đèn đường chập chờn. | `stormy_dark`, `foggy_night` |
| `theme_scrapyard_industrial` | Bãi phế liệu sắt thép ngoại ô | Bãi phế liệu ngổn ngang thép vụn, cẩu gỉ sét mờ ảo, sắc thái hồ sơ cũ kèm tia hàn cam. | `foggy_night`, `dim_indoor_night` |
| `theme_customs_office_interior` | Không gian văn phòng cố vấn hải quan cấp cao | Gian phòng hành chính ốp gỗ sẫm, cửa sổ cao rèm sáo ánh sáng vàng dịu (không có EXIT hay đèn bệnh viện). | `dim_indoor_night` |

### 3.2. Công trình & Bề mặt cận cảnh (`StructureId` & `TabletopSurfaceId`)

Tất cả công trình tiếp đất tại `Y = 800px` (`[bottom-center]`).

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) | Slot Được Phép |
| :--- | :--- | :--- | :--- |
| `structure_guard_desk_monitors` | Bàn trực gỗ & dãy màn hình CCTV cũ | Bàn làm việc chòi trực đặt 3 màn hình CRT/LCD phát sáng trắng xám, khay giấy, lịch ca trực. | `mid_left`, `center`, `mid_right` |
| `structure_shack_iron_door_locker` | Cửa sắt chòi trực & tủ sắt hồ sơ khóa | Vách tôn có cửa sắt gỉ 2 chốt ngang cạnh tủ sắt 2 cánh khóa kín giấu vỏ hộp thiếc. | `far_left`..`far_right` |
| `structure_shack_window_blue_curtain` | Cửa sổ kính chòi trực kèm rèm vải xanh dày | Cửa sổ nhìn ra bãi mưa, rèm vải xanh dày vén hoặc kéo để lọt vệt đèn xe quét ngang. | `far_left`, `mid_left`, `mid_right`, `far_right` |
| `structure_container_stack_wall` | Chồng container rỉ sét 4-5 tầng | Bức tường thùng container xếp chồng 4-5 tầng đen ngòm áp đảo. | `far_left`, `center`, `far_right` |
| `structure_shipping_container_bn8402` | Thùng container thép xanh xám BN 8402 | Khối container 12m sơn xanh xám tróc loang, in mã trắng `BN 8402`, cửa đôi 2 thanh gài. | `mid_left`, `center`, `mid_right` |
| `structure_barbed_wire_fence_gate` | Hàng rào thép gai & cổng phụ hàn xích khóa | Dãy lưới sắt thép gai phân cách bãi cảng với đường công vụ, cổng phụ quấn xích hàn kín. | `far_left`..`far_right` |
| `structure_container_heavy_doors` | Cửa sắt đôi khoang container nhìn từ bên trong | Hai cánh cửa thép dày mở hé hướng ra ánh sáng vàng đục hẹp ngoài trời mưa. | `far_left`, `center`, `far_right` |
| `structure_container_back_wall_tarp` | Vách trong container, bạt đen rách & mũi tên phấn | Vách sâu nhất khoang container, thanh xà sàn, bạt đen rách và mũi tên phấn trắng xóa vội. | `mid_left`, `center`, `mid_right` |
| `structure_official_office_desk` | Bàn làm việc gỗ lớn cố vấn hải quan | Bàn gỗ công vụ rộng đặt tập dự thảo tờ khai, bút ký và bộ tách trà sen. | `mid_left`, `center`, `mid_right` |
| `structure_metal_filing_cabinet` | Tủ sắt tài liệu hải quan cao | Tủ hồ sơ kim loại xám đậm 4 ngăn kéo cao ngang đầu người. | `far_left`..`far_right` |
| `structure_office_swivel_chair` | Ghế xoay văn phòng cũ | Ghế xoay 5 chấu bọc đệm tối màu, hỗ trợ nhân vật ngồi `pose_sitting`. | `far_left`..`far_right` |
| `structure_tilted_tin_fence` | Hàng rào tôn công nghiệp xiêu vẹo | Dãy vách tôn sóng rỉ sét dựng nghiêng ngả dọc mép đường ven kênh. | `far_left`..`far_right` |
| `structure_old_motorbike` | Xe máy cũ bật đèn pha vàng đục | Xe máy số phổ thông cũ nhìn ngang, đầu đèn pha rọi nón sáng vàng xuyên mưa. | `far_left`..`far_right` |
| `structure_overpass_pillar_crashed_truck` | Trụ bê tông cầu vượt & xe tải trắng bẹp dúm | Trụ cầu vượt khổng lồ kèm xe tải nhỏ màu trắng ép bẹp đầu, kính chắn gió nứt vỡ. | `mid_left`, `center`, `mid_right` |
| `structure_dumped_sand_truck` | Xe ben chở cát móp đầu bật đèn pha | Xe tải ben chở đầy cát nằm chếch làn đường, cản đầu móp, đèn pha sáng quắc. | `far_left`..`far_right` |
| `structure_iron_bridge_railing_alley` | Lan can cầu sắt & hẻm tối chân kè | Lan can sắt ven cầu vượt, phía sau tụt xuống con dốc hẻm tối om dưới chân kè. | `far_left`..`far_right` |
| `structure_port_iron_gate_padlock` | Cổng sắt lớn Bãi Bảy treo ổ khóa đồng | Cánh cổng sắt song dọc công nghiệp cao rộng, chính giữa khóa bằng ổ khóa đồng nguyên vẹn. | `mid_left`, `center`, `mid_right` |
| `structure_scrapyard_container_welding` | Thùng container xanh xám bị cắt bốn góc | Xác thùng thép xanh xám nằm nghiêng ở bãi phế liệu, bốn góc có vết cháy lửa hàn. | `mid_left`, `center`, `mid_right` |
| `structure_guard_shack_exterior` | Mặt ngoài chòi trực mái tôn cảng biển có hiên nhỏ | Căn chòi bảo vệ vách tôn gỉ, hiên sắt che cửa sắt khóa chốt và cửa sổ rèm xanh lộ ánh đèn bàn. | `far_left`..`far_right` |
| `structure_dark_sedan_car` | Xe ô tô con tối màu bí ẩn đỗ ven đường | Xe sedan tối màu kính đen kịt phản chiếu mưa đêm, cặp đèn pha vàng đục rọi qua sương. | `far_left`..`far_right` |
| `structure_ambulance_van` | Xe cứu thương đỗ xa dưới cầu vượt | Xe cứu thương màu xám trắng mờ sương mưa ở trung/hậu cảnh, đèn nóc đỏ - xanh dương. | `far_left`..`far_right` |
| `structure_forklift_silhouette` | Xe nâng hàng công nghiệp tối màu | Xe nâng kho cảng nhìn ngang, khung bảo vệ nóc, trụ nâng dọc, hai càng thép và đèn vàng đục `#D4AF37`. | `far_left`..`far_right` |
| `table_shack_wooden_desk` | Góc mặt bàn gỗ cũ chòi trực Bãi Bảy (`TabletopSurface`) | Bề mặt bàn gỗ nhìn từ trên cao xuống góc chéo, rọi sáng vàng ấm phục vụ cảnh cận soi tang vật. | `center` |

### 3.3. Trang phục (`CostumeId`) & Phụ kiện mặc (`ShoulderItemId`, `HeadItemId`, `LegItemId`)

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) |
| :--- | :--- | :--- |
| `outfit_port_guard_windbreaker` | Áo gió trực bãi đêm & quần tối màu | Áo khoác gió công vụ cổ cao túi rộng (chứa kìm cắt sắt/hộp thiếc). |
| `outfit_torn_blue_raincoat` | Áo mưa xanh rách một vạt | Áo mưa trùm xanh lam cũ sờn rộng thùng thình của tài xế hợp đồng lớn tuổi. |
| `outfit_dark_long_raincoat` | Áo mưa dài sẫm màu kiểu măng-tô | Áo mưa dáng dài chấm bắp chân đen xám đặc, vai vuông bí hiểm trong đêm. |
| `outfit_senior_customs_suit` | Trang phục công vụ cấp cao cố vấn hải quan | Áo vest công sở hải quan lịch lãm tối màu cài khuy chỉnh tề. |
| `outfit_grey_tshirt_work_pants` | Áo thun xám & quần lao động lái xe ben | Áo thun xám bám bụi cát phối quần lao động rộng rãi. |
| `outfit_reflective_vest_rain_gear` | Áo gile phản quang đội kỹ thuật hiện trường | Áo mưa mỏng tối màu khoác ngoài gile phản quang vàng/xanh chanh. |
| `outfit_mototaxi_jacket_raincoat` | Áo khoác/áo mưa sờn bác xe ôm đêm | Áo khoác gió cũ bạc màu mặc ngoài áo mưa mỏng của bác xe ôm đêm. |
| `outfit_port_blue_uniform` | Đồng phục công nhân cảng xanh dương | Đồ bảo hộ lao động xanh dương đậm có vạch phản quang mờ ngang ngực. |
| `outfit_dark_inspector_coat` | Âu phục/áo khoác tối màu cán bộ thanh tra | Áo khoác tối màu dài ngang hông phủ ngoài sơ mi phẳng phiu. |
| `outfit_police_rain_uniform` | Đồng phục áo mưa chỉ huy tổ khám nghiệm | Áo khoác mưa công vụ xanh rêu/đen dài ngang đùi có cầu vai, đai lưng và quần tối màu. |
| `outfit_young_customs_shirt` | Áo sơ mi công vụ điều tra viên hải quan (Hồi tưởng) | Áo sơ mi dài tay cổ bẻ tối màu, hàng cúc dọc mảnh, thắt lưng khóa vuông và quần âu công sở. |
| `shoulder_waterproof_crossbody_bag` | Túi vải chống thấm đeo chéo ngực (`ShoulderItem`) | Túi vải bố chống thấm đen xám đeo chéo trước ngực đựng sổ nâu, tờ lệnh, chìa khóa. |
| `head_old_helmet` | Mũ bảo hiểm cũ tối màu (`HeadItem`) | Mũ bảo hiểm nửa đầu cũ xước có quai cài cằm. |
| `head_yellow_hardhat` | Mũ bảo hộ công nhân cảng màu vàng (`HeadItem`) | Mũ cứng bảo hộ lao động màu vàng sậm cho công nhân ca gãy. |
| `head_police_cap` | Mũ kê-pi công vụ / chỉ huy khám nghiệm (`HeadItem`) | Mũ kê-pi lưỡi trai cứng xanh rêu/tối sẫm có vành bóng nhẹ và huy hiệu nhỏ mờ. |
| `leg_rubber_rain_boots` | Ủng cao su đi mưa cảng biển (`LegItem`) | Đôi ủng cao su cao gần bắp chân màu đen bóng ướt nước mưa. |

### 3.4. Khuôn mặt (`CharacterFaceId`)

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa (Semantic Role) |
| :--- | :--- | :--- |
| `face_weary_investigator` | Gương mặt trầm tĩnh, sắc bén & thiếu ngủ | Nam ngoài 30 góc cạnh gầy sạm, mắt sâu cảnh giác của cựu điều tra viên. |
| `face_senior_official_glasses` | Gương mặt trung niên đeo kính gọng mảnh | Đàn ông đứng tuổi thâm sâu, tóc hoa râm, kính gọng kim loại mảnh. |
| `face_hollow_deadpan` | Gương mặt thô ráp, ánh mắt rỗng không | Khuôn mặt bạnh vuông lỳ lợm của tài xế xe ben, mắt trân trân rỗng tuếch. |
| `face_nervous_young_officer` | Gương mặt thanh niên trẻ lo lắng, cảnh giác | Cán bộ trẻ đôi mươi, lông mày nhíu nhẹ, mắt liếc dáo dác e dè. |
| `face_weathered_middle_aged` | Gương mặt trung niên dãi nắng gió | Người lao động đêm rám nắng, râu quai nón lún phún, chân chim mệt mỏi. |
| `face_tired_worker` | Gương mặt công nhân ca đêm mệt mỏi | Khuôn mặt gầy hóp thiếu ngủ sau ca gãy, mắt trũng nhẹ cam chịu. |
| `face_stern_bureaucratic` | Gương mặt thanh tra lạnh lùng nghiêm nghị | Khuôn mặt vuông góc cạnh lạnh nhạt, cặp mắt hẹp nghiêm khắc vô cảm. |
| `face_obscured_shadow` | Gương mặt khuất bóng đen dưới vành ô | Gương mặt chìm khuất hoàn toàn trong bóng đen đặc `#050507` dưới vành ô nghiêng, không lộ ngũ quan. |
| `face_stern_commander` | Gương mặt chỉ huy trung niên rắn rỏi, nghiêm nghị | Đàn ông trung niên góc cạnh, hàm chắc, chân mày rậm nhíu nghiêm khắc. |
| `face_shocked_wide` | Sửng sốt trợn tròn mắt | Hai mắt mở to, đồng tử thu nhỏ, lông mày nhướng cao, miệng hơi hé ngỡ ngàng. |
| `face_suspicious_squint` | Nheo mắt nghi ngờ / Dò xét | Một bên mày nhướng, hai mắt nheo hẹp sắc lẹm, khóe miệng mím chặt đầy nghi hoặc. |
| `face_smirk_sinister` | Cười nhếch mép nham hiểm | Khóe miệng nhếch lệch một bên đầy toan tính, ánh mắt sắc lạnh nhìn xéo. |
| `face_grief_sorrow` | Đau khổ / Sầu bi thẫn thờ | Mày xệch xuống u sầu, mắt cụp nặng trĩu, khóe miệng trễ buồn bã. |
| `face_terrified_sweat` | Kinh hãi toát mồ hôi lạnh | Mắt mở lớn run rẩy, giọt mồ hôi lạnh lăn bên thái dương, môi mím run. |
| `face_whispering_secret` | Thì thầm bí mật / Căng thẳng | Mắt liếc dè chừng sang bên, miệng hé nhỏ như đang nói khẽ bí mật. |

### 3.5. Đồ vật cầm tay (`HeldItemId`)

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa |
| :--- | :--- | :--- |
| `item_steel_pen` | Bút sắt cầm tay | Bút bi vỏ kim loại sáng mảnh bóng thép. |
| `item_thermos_flask` | Bình giữ nhiệt trà gừng | Bình giữ nhiệt trụ tối màu có nắp vặn, tỏa hơi ấm nhạt. |
| `item_black_umbrella` | Ô đen bản rộng sờn quai gỗ cong | Ô hiện đại tán rộng đen đặc, cán gỗ cong sờn cũ. |
| `item_brass_lighter` | Bật lửa đồng cũ lóe lửa vàng | Bật lửa nắp gập vỏ đồng xỉn phát đốm lửa vàng nhỏ. |
| `item_vintage_camera` | Máy ảnh cơ cũ không kết nối mạng | Máy ảnh phim/cơ hộp đen bạc ống kính tròn, không màn hình LCD. |
| `item_bolt_cutters` | Kìm cắt sắt nhỏ | Kìm cắt dây chì/cáp thép cán bọc cao su tối màu. |
| `item_walkie_talkie` | Bộ đàm cầm tay | Bộ đàm cảng màu đen có ăng-ten ngắn và đèn đỏ nhấp nháy. |
| `item_wrapped_tin_box` | Hộp thiếc quấn ba lớp vải dầu nâu | Hộp thiếc chữ nhật quấn 3 lớp vải dầu nâu buộc dây dù. |
| `item_box_cutter` | Dao rọc giấy | Dao rọc giấy văn phòng lưỡi thép mảnh. |
| `item_brown_ledger_book` | Cuốn sổ cái bìa cứng nâu khâu chỉ sáp | Sổ cái bìa cứng nâu sẫm gáy khâu chỉ sáp đen. |
| `item_brass_key_bunch` | Chùm 3 chìa khóa đồng buộc chỉ đỏ | Chùm 3 chìa khóa đồng xâu chỉ đỏ & thẻ kim loại `MX - TỦ 14`. |
| `item_four_stamp_permit` | Tờ lệnh miễn kiểm 4 con dấu | Tờ giấy trắng ngà gấp tư đóng 4 ô vuông dấu. |
| `item_cargo_stub_note` | Cuống phiếu 8402 / Mẩu lịch bàn mực xanh | Mảnh giấy cuống phiếu ẩm mưa in mực tím `8402`. |
| `item_cracked_phone_evidence` | Điện thoại vỡ kính dính bùn hiện cuộc gọi 18s | Điện thoại cũ nứt màn hình dính bùn hiện cuộc gọi 02:28 (18s). |
| `item_eyeglasses_cleaning_cloth` | Cặp kính gọng mảnh & miếng vải lụa xám | Kính gọng kim loại mảnh kèm mảnh vải lụa xám. |
| `item_blue_wax_pencil` | Bút chì sáp xanh biển nhạt | Bút chì sáp vỏ gỗ ngắn màu xanh biển nhạt vạch `PĐ-08`. |
| `item_lit_cigarette` | Điếu thuốc lá đang cháy | Điếu thuốc trắng đầu lập lòe than đỏ cam và vệt khói. |
| `item_motorbike_key_bunch` | Chùm chìa khóa xe máy | Chùm chìa khóa xe gắn móc nhựa cũ. |
| `item_dossier_folder` | Tập hồ sơ kẹp mật / biên bản | Cặp bìa kẹp hồ sơ niêm phong hải quan. |
| `item_cut_grey_seal` | Sợi dây chì niêm phong xám đứt | Vòng dây chì niêm phong xám đục đã bấm đứt dính vụn sáp đỏ. |

### 3.6. Chi tiết cảnh (`DetailId`) & Tang vật mặt bàn (`TabletopPropId`)

| Asset ID | Tên Tiếng Việt | Vai Trò Ngữ Nghĩa | Slot Được Phép |
| :--- | :--- | :--- | :--- |
| `detail_port_floodlight_pole` | Cột đèn cao áp vàng đục cảng biển | Cột thép rọi nón sáng vàng đục xuyên mưa đêm. | `far_left`..`far_right` |
| `detail_rain_puddle_concrete` | Vũng nước mưa loang trên bê tông vạch trắng | Vũng nước mưa phẳng tối phản ánh đèn vàng trên ô C9. | `far_left`..`far_right` |
| `detail_oil_tracks_ground` | Hai vệt dầu mỡ đen trên nền bê tông | Hai lằn dầu đen kéo dài từ ô container hướng về cổng phụ. | `far_left`..`far_right` |
| `detail_concrete_dry_rectangle` | Hình chữ nhật bê tông khô ráo giữa nền ướt | Mảng nền bê tông khô sắc cạnh cỡ container 12m. | `mid_left`, `center`, `mid_right` |
| `detail_broken_grey_seal` | Mảnh dây chì xám và sáp đỏ vụn rơi nền | Sợi chì kẹp đứt nằm cạnh vụn sáp đỏ sát cửa container. | `far_left`..`far_right` |
| `detail_corrugated_wood_floor` | Sàn gỗ mục & vòng cung bụi sạch trong container | Sàn gỗ phủ bụi xám có vòng cung quét tay sạch nhẵn. | `mid_left`, `center`, `mid_right` |
| `detail_wrapped_tin_box` | Hộp thiếc quấn vải dầu đặt sát góc vách | Hộp thiếc quấn 3 lớp vải dầu nằm sát thanh xà trong container. | `far_left`..`far_right` |
| `detail_desk_iron_lamp` | Đèn bàn chụp sắt rọi vàng ấm | Đèn chao sắt bẻ gập hắt nón sáng vàng ấm lên bàn. | Mọi slot |
| `detail_thermos_ginger_tea` | Bình giữ nhiệt trà gừng đặt bàn trực | Bình giữ nhiệt vỏ tối đặt cạnh lịch ca trực. | Mọi slot |
| `detail_hanging_keys` | Chùm chìa khóa xe treo trên đinh tường | Chùm chìa khóa xe máy treo lủng lẳng trên vách tôn. | Mọi slot |
| `detail_police_yellow_tape` | Dải băng phản quang màu vàng giăng ngang | Dây băng phong tỏa hiện trường tai nạn đêm mưa. | `far_left`..`far_right` |
| `detail_shattered_glass_debris` | Mảnh kính chắn gió vỡ vụn trên nhựa đường | Đám mảnh kính vụn lấp lánh ánh đèn xanh đỏ. | `far_left`..`far_right` |
| `detail_emergency_siren_glow` | Quầng đèn chớp xanh đỏ xe cứu thương/cảnh sát | Lớp ánh sáng ambient chớp nhịp xanh dương - đỏ thẫm. | Mọi slot |
| `detail_welding_spark_torch` | Ngọn lửa hàn cắt kim loại & chùm tia lửa | Ngọn lửa hàn xanh trắng kèm chùm tia lửa cam bắn tung tóe. | Mọi slot |
| `detail_npc_silhouette_standing` | Bóng người NPC đứng nền | Bóng người đứng tĩnh tối giản 2D silhouette. | `far_left`..`far_right` |
| `detail_npc_silhouette_walking` | Bóng người NPC bước đi nền | Bóng người bước đi tối giản 2D silhouette. | `far_left`..`far_right` |
| `detail_npc_crowd_group` | Nhóm bóng người NPC đám đông nền | Cụm bóng nhiều người tụ họp tại hiện trường. | `far_left`..`far_right` |
| `detail_ambulance_stretcher_team` | Bóng nhóm nhân viên y tế khiêng cáng cứu thương | Cụm 2 nhân viên y tế mặc đồ bảo hộ khiêng cáng phủ bạt dưới dải băng vàng phong tỏa. | `far_left`..`far_right` |
| `prop_cargo_stub_8402` | Cuống phiếu 8402 ẩm mưa (`TabletopProp`) | Mảnh cuống phiếu mực tím `8402` và chữ bi xanh mặt sau. | Mọi slot |
| `prop_thermos_ginger_tea` | Bình giữ nhiệt trà gừng để bàn (`TabletopProp`) | Bình giữ nhiệt kim loại đặt đứng góc bàn. | Mọi slot |
| `prop_opened_tin_box` | Vỏ hộp thiếc mở nắp & vải dầu nâu rạch rời (`TabletopProp`) | Hộp thiếc mở bật nắp bên 3 lớp vải dầu nâu đã rạch. | Mọi slot |
| `prop_brown_ledger_open` | Cuốn sổ cái nâu mở trang gạch đỏ (`TabletopProp`) | Sổ cái khâu chỉ sáp mở phẳng hiện nét gạch chéo đỏ. | Mọi slot |
| `prop_brass_keys_mx14` | Chùm 3 chìa khóa đồng & thẻ MX Tủ 14 (`TabletopProp`) | Chùm 3 chìa khóa đồng xâu chỉ đỏ và thẻ `MX - TỦ 14`. | Mọi slot |
| `prop_four_stamp_permit_doc` | Tờ lệnh miễn kiểm 4 con dấu dưới đèn (`TabletopProp`) | Tờ lệnh 4 con dấu hiện dòng chì sáp xanh `PĐ-08 //`. | Mọi slot |
| `prop_torn_calendar_note` | Mẩu giấy lịch bàn nét chữ ông Bền (`TabletopProp`) | Mảnh giấy lịch bàn mực bi run rẩy bị xước nét cuối. | Mọi slot |
| `prop_paperweight_blocks` | Hai khối chặn giấy kim loại (`TabletopProp`) | Cặp khối chặn giấy chữ nhật kim loại nặng. | Mọi slot |
| `prop_desk_lamp_iron` | Chụp đèn bàn sắt rọi nghiêng (`TabletopProp`) | Đèn bàn chụp sắt hạ thấp rọi xéo tờ lệnh miễn kiểm. | Mọi slot |
| `prop_utility_knife_tray` | Khay đựng dao rọc giấy & bút sắt (`TabletopProp`) | Khay văn phòng đặt dao rọc giấy cạnh bút thép. | Mọi slot |
| `prop_night_shift_log` | Bảng lịch ca trực & tờ biên bản bỏ trống (`TabletopProp`) | Bảng kẹp lịch ca trực và tờ biên bản trắng trơn. | Mọi slot |
| `prop_scrapped_container_photo` | Trang hồ sơ máy tính đính kèm ảnh tiêu hủy (`TabletopProp`) | Màn hình tra cứu cũ hiện ảnh hàn cắt container xanh xám. | Mọi slot |
| `prop_cctv_monitor_bai7` | Màn hình CCTV số 3 ô C9 (`TabletopProp`) | Màn hình giám sát cũ quay ô C9 Bãi Bảy. | Mọi slot |
| `prop_bent_finger_cracked_watch` | Bàn tay ngón út cong & đồng hồ nứt chéo (`TabletopProp`) | Cận cảnh bàn tay phải sần sùi ngón út cong quặp, đeo đồng hồ dây da mặt kính nứt chéo `#E2E8F0`. | Mọi slot |

### JSON mẫu (Cảnh điều tra chòi trực Bãi Bảy):
```json
{
  "scene_id": "scene_port_shack_01",
  "title": "Ca Trực Đêm Chòi Bãi Bảy",
  "duration_sec": 6,
  "theme": "theme_port_guard_shack",
  "lighting": { "sky_preset": "dim_indoor_night", "fog_density": 0.35, "weather": "heavy_rain" },
  "environment_items": [
    { "asset_id": "structure_guard_desk_monitors", "slot": "center" },
    { "asset_id": "structure_shack_window_blue_curtain", "slot": "far_right" }
  ],
  "actors": [
    {
      "id": "minh",
      "base": "male_adult",
      "costume": "outfit_port_guard_windbreaker",
      "face": "face_weary_investigator",
      "pose": "pose_holding",
      "facing": "right",
      "slot": "mid_left",
      "heldItem": "item_steel_pen",
      "shoulderItem": "shoulder_waterproof_crossbody_bag",
      "legItem": "leg_rubber_rain_boots"
    }
  ],
  "details": [
    { "id": "lamp_1", "asset_id": "detail_desk_iron_lamp", "slot": "center", "offsetY": -75 }
  ]
}
```
