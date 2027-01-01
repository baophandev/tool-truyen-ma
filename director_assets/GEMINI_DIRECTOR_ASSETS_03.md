# GEMINI DIRECTOR ASSETS — PHẦN 03 (PHONG CÁCH BÓNG ĐEN VIỀN SÁNG)
> Đọc cùng `GEMINI_DIRECTOR_ASSETS_01.md` và `02.md`. Mã mới (động tác, rìu, nhạc nền, tiếng nền) nằm ở mục 8. Phần còn lại nói phim **trông như thế nào** và phải dàn cảnh ra sao để ra đúng hình đó.

---

## 1. Hình ảnh mặc định của phim
- Mọi nhân vật, nhà cửa, đồ vật ở lớp chính là **bóng đen** có **viền sáng một phía**. Phía sau là trời, hai dãy nhà hoặc cây mờ dần, giữa các lớp có sương.
- Engine tự làm việc này. **Không cần** ghi gì trong JSON.

| Trường mới | Nơi đặt | Giá trị | Ghi chú |
| :--- | :--- | :--- | :--- |
| `artStyle` | gốc của scene | `"silhouette"` (mặc định), `"classic"` | Đừng xuất trường này. `"classic"` chỉ để mở lại phim cũ có mặt mũi |
| `accentColor` | trong từng `actors[]` | `"none"` (mặc định), `"red"`, `"yellow"`, `"blue"`, `"green"`, `"white"`, `"violet"` | Màu nhận dạng, cố định cho mỗi nhân vật chính suốt phim |
| `accentPart` | trong từng `actors[]` | `"auto"` (mặc định), `"scarf"`, `"hat"`, `"bag"`, `"headband"` | Món mang màu: khăn cổ, mũ đang đội, túi trên vai, băng buộc đầu |
| `view` | trong từng `actors[]` | `"side"` (mặc định), `"back"` | `"back"` = quay lưng về máy. Chỉ có tác dụng với `pose_standing`, `pose_holding`, `pose_walking` |

---

## 2. Bảy luật dàn cảnh
1. **Nhân vật phải to.** Cỡ cảnh mặc định là `medium_wide` hoặc `medium`, để người cao từ 1/3 đến 1/2 khung hình. `wide` chỉ để giới thiệu không gian, `extreme_wide` chỉ cho mở đầu và kết thúc.
2. **Một nguồn sáng chính.** Mỗi cảnh chọn đúng một: đèn dầu, bóng đèn treo, bàn thờ có nến, cửa sổ sáng, đèn đường, đèn pin hoặc trăng. Nhân vật đứng cách nguồn sáng 150 đến 500px thì viền sáng sẽ ngả màu đèn.
3. **Ít màu thì màu mới có nghĩa.** Tối đa 3 nhân vật mang màu nhận dạng trong một cảnh. Đồ vật có màu: tối đa hai món, chỉ còn một món khi cảnh có từ hai nhân vật mang màu. Đồ vật quan trọng không trùng màu với nhân vật đang đứng cạnh.
4. **2 đến 4 công trình mỗi cảnh.** Chừa ít nhất 1/3 khung hình trống để sương và khoảng lặng làm việc.
5. **Không chồng bóng lên bóng.** Nhân vật đứng trước khoảng trống, hàng rào song sắt, cửa sổ sáng. Đừng đặt trước tường đặc, tủ, quan tài. Hai người không chạm nhau thì cách ít nhất 140px.
6. **Sương vừa đủ.** `fog_density` 0.35 đến 0.65 cho ngoài trời, 0.1 đến 0.3 trong nhà.
7. **Mỗi cảnh một ý.** Người xem phải hiểu chuyện gì đang xảy ra khi tắt tiếng.

---

## 3. Xa diễn bằng dáng, gần diễn bằng mắt
Máy ở xa thì chỉ thấy bóng: cảm xúc nằm ở `pose`, `actions`, hướng nhìn, khoảng cách và đồ cầm tay. Máy vào gần (`bust`, `face`, `eyes`) thì mắt, mày, miệng hiện ra theo `mood` (mục 8.5d).

| Cảm xúc hoặc ý | Cách dàn |
| :--- | :--- |
| Sợ, khựng lại | `face_scared` với `pose_standing` (thân ngả ra sau, hai tay co lên), hoặc `pose_shivering` khi đã hoảng |
| Dò dẫm, tò mò | `pose_walking` chậm, tay cầm `item_flashlight` hoặc `item_oil_lamp` |
| Đối diện điều lớn hơn mình | `view: "back"`, đứng trước nhà, cổng hoặc bàn thờ, máy `push_in` |
| Mệt mỏi, già nua | `elder_hunched`, hoặc mặt nhóm `face_haggard...`, `face_old...` (đầu cúi thêm) |
| Ma xuất hiện | `ghost_wraith` ở slot đất với `pose_standing` hoặc `pose_reaching`, `movingPose` là `pose_floating`: tóc rủ che mặt, thân dưới tan vào sương. Cho đứng yên 1 đến 2 giây rồi mới động. Muốn bay trên cao thì `pose_floating` ở slot `air_*` kèm `offsetY` 340 đến 450, thiếu `offsetY` là ma bay khỏi khung hình |
| Ma giả làm người | Dùng `base` người bình thường, để `opacity: 1`, chỉ cho đứng quá lâu hoặc quay lưng |
| Mắt ma | Chỉ các `face` ma quỷ mới có đốm sáng ở mắt. Dành cho `close_up` |

Mỗi nhân vật chính nên có **một màu nhận dạng và một dấu nhìn ra được khi tô đen**: mũ lưỡi trai và túi đeo chéo, búi tóc và lưng còng, nón lá và quang gánh. Hai nhân vật trong cùng cảnh không nên có cùng dáng người lẫn cùng kiểu tóc.

---

## 4. Chuyển động
- Bước chân được tính theo quãng đường, bàn chân không trượt. Tốc độ đi hợp lý là **50 đến 130px mỗi giây**, chạy (`pose_running`) là **260 đến 450px mỗi giây**. Ví dụ đi 360px thì `endTimeSec - startTimeSec` khoảng 3 đến 6 giây.
- Tư thế tự chuyển mềm khi bắt đầu đi và khi dừng, nên để `endTimeSec` sớm hơn hết cảnh ít nhất 0.8 giây.

---

### Máy quay: các trường mới
Đặt ở `camera` (cả cảnh) hoặc trong từng `camera.keyframes[]` (riêng góc đó). Đều không bắt buộc, JSON cũ không có vẫn chạy.

| Trường | Giá trị | Ghi chú |
| :--- | :--- | :--- |
| `follow` | `"smooth"` (mặc định), `"loose"`, `"locked"` | Quán tính khi bám `target_actor_id` |
| `look_room` | `"auto"` (mặc định), `"front"`, `"behind"`, `"none"` | Khoảng trống trước mặt hay sau lưng. Có `pan_x` thì `"auto"` nhường cho `pan_x` |
| `foreground` | `{ "type", "side"?, "actor_id"? }` | `type`: `none`, `iron_bars`, `door_gap`, `window_frame`, `leaves`, `shoulder`, `eyelids`, `peephole`, `binoculars`. `side`: `left`, `right`, cho `leaves` và `shoulder`. `actor_id` chỉ cho `shoulder` |
| `focus` | `{ "on", "shift_to"?, "shiftAtSec"?, "shiftDurationSec"?, "strength"? }` | `on`, `shift_to`: `id` nhân vật, `id` đạo cụ, `asset_id` công trình, `foreground`, `background`, `all` |
| `angle` | `"eye"` (mặc định), `"low"`, `"high"` | Máy ngang tầm mắt, sát đất nhìn lên, trên cao nhìn xuống |
| `shot` (thêm) | `bust`, `face`, `eyes`, `hands`, `feet` | Cận ngực, mặt, mắt, tay, chân. Bắt buộc `target_actor_id`, máy tự tìm và bám, không ghi `zoom`, `pan_x`, `pan_y` |
| `motion.type` (thêm) | `drift`, `arc`, `crash_zoom`, `dolly_zoom` | Trôi nhẹ, lượn quanh, lao vào nhanh, nền giãn ra |
| `transition` của keyframe (thêm) | `whip`, `blink` | Lia vụt có nhòe, tối đi như chớp mắt |
| `shakeAtSec`, `shakeDurationSec` | giây | Rung bắt đầu lúc nào, bao lâu. `shake` được giữ đúng như JSON, không cần từ khóa trong lời thoại |

Máy tự giữ mặt đất dưới 1/4 khung và tự hạ xuống ngang tầm trẻ con, người ngồi, nên không cần `pan_y` để sửa hai việc đó. Mỗi góc máy chỉ nên dùng một thủ pháp. Cách dùng chi tiết nằm ở Phần 5 của file Đạo diễn.

---

## 5. Bầu trời và cảm giác
| `sky_preset` | Màu nền | Dùng khi |
| :--- | :--- | :--- |
| `foggy_night` | xanh xám lạnh, trăng bạc | đêm ngoài trời, mặc định |
| `dim_indoor_night` | nâu hổ phách | trong nhà có đèn, có nến |
| `flickering_fluorescent` | xanh ngọc xám | văn phòng, bệnh viện |
| `stormy_dark` | xám tím, không trăng | mưa bão |
| `blood_moon` | đỏ sẫm | cao trào, mỗi phim dùng ít cảnh |
| `eclipse_abyss` | xanh lục tối | cõi khác, cơn mê |
| `morning_dawn`, `golden_sunset`, `clear_day` | sáng, ấm | đời thường, để đêm có thứ mà tương phản |

---

## 6. JSON mẫu đúng phong cách
> Hai cảnh từ hai phim khác nhau, chỉ để học cách viết trường. Không lấy nhân vật, tình tiết trong mẫu đưa vào phim.

```json
[
  {
    "scene_id": "mau_02_truoc_mieu",
    "title": "Trước miếu hoang",
    "transitionIn": "cut",
    "duration_sec": 7,
    "dialogue": "Bảy năm rồi, ngọn đèn trong miếu vẫn chưa tắt.",
    "theme": "rural_graveyard",
    "place": "graveyard",
    "tone": "teal",
    "lighting": {"sky_preset": "foggy_night", "fog_density": 0.55, "thunder_flash": false, "weather": "haunted_mist"},
    "environment_items": [
      {"asset_id": "haunted_gallows_tree", "slot": "far_left", "offsetX": 120, "scale": 1.1},
      {"asset_id": "abandoned_shrine", "slot": "center", "offsetX": 180, "scale": 1.2}
    ],
    "actors": [
      {
        "id": "char_lam",
        "base": "male_adult",
        "costume": "outfit_motorbike_jacket",
        "face": "face_calm",
        "pose": "pose_holding",
        "view": "back",
        "facing": "right",
        "slot": "mid_left",
        "offsetX": 100,
        "heldItem": "item_storm_lantern",
        "heldHand": "right",
        "shoulderItem": "shoulder_crossbody_bag",
        "motion": {"targetSlot": "center", "targetOffsetX": -140, "startTimeSec": 0.3, "endTimeSec": 2.6, "easing": "ease_out", "movingPose": "pose_walking"},
        "accentColor": "blue",
        "accentPart": "scarf"
      }
    ],
    "details": [],
    "camera": {
      "shot": "medium_wide",
      "keyframes": [
        {
          "startTimeSec": 0,
          "transition": "cut",
          "shot": "medium_wide",
          "target_slot": "center",
          "pan_x": 20,
          "pan_y": -20,
          "motion": {"type": "push_in", "endShot": "medium", "startTimeSec": 2.2, "endTimeSec": 7}
        }
      ]
    },
    "audio": {"ambience": "amb_night_wind", "ambience_volume": 0.35, "sfx": [], "voiceFx": "normal"},
    "subtitle_style": "smoky_grey",
    "subtitle_anim": "smooth_fade",
    "narrative_note": "Phim phiêu lưu bí ẩn. Đổi: người đi tới rồi đứng sững. Quay lưng để người xem cùng nhìn vào ngọn nến trong miếu."
  },
  {
    "scene_id": "mau_04_no_o_sau_lung",
    "title": "Nó đứng sau lưng",
    "duration_sec": 5,
    "dialogue": "",
    "theme": "abandoned_village",
    "place": "village",
    "tone": "teal",
    "lighting": {"sky_preset": "blood_moon", "fog_density": 0.6, "thunder_flash": false, "weather": "haunted_mist"},
    "environment_items": [{"asset_id": "creepy_banyan_tree", "slot": "far_right", "offsetX": -40, "scale": 1.2}],
    "actors": [
      {
        "id": "char_lam",
        "base": "male_adult",
        "costume": "outfit_motorbike_jacket",
        "face": "face_calm",
        "pose": "pose_standing",
        "facing": "left",
        "slot": "mid_left",
        "offsetX": 130,
        "heldItem": "item_storm_lantern",
        "heldHand": "right",
        "shoulderItem": "shoulder_crossbody_bag",
        "accentColor": "blue",
        "accentPart": "scarf"
      },
      {
        "id": "ghost_ao_liem",
        "base": "ghost_wraith",
        "costume": "outfit_shredded_burial",
        "face": "face_glowing_hollow",
        "pose": "pose_reaching",
        "facing": "left",
        "slot": "mid_right",
        "offsetX": 0,
        "opacity": 0.9,
        "motion": {"targetSlot": "center", "targetOffsetX": 0, "startTimeSec": 1.4, "endTimeSec": 4, "easing": "ease_in", "movingPose": "pose_floating"}
      }
    ],
    "details": [],
    "camera": {
      "shot": "medium",
      "keyframes": [
        {"startTimeSec": 0, "transition": "cut", "shot": "medium", "target_actor_id": "char_lam", "look_room": "behind"},
        {
          "startTimeSec": 1.2,
          "transition": "smooth",
          "transitionDurationSec": 0.8,
          "shot": "medium_wide",
          "target_slot": "center",
          "pan_x": -60,
          "motion": {"type": "push_in", "endZoom": 1.75}
        },
        {"startTimeSec": 4, "transition": "cut", "shot": "close_up", "target_actor_id": "ghost_ao_liem", "dutch_angle": -8, "shake": "heavy_jumpscare"}
      ]
    },
    "audio": {
      "ambience": "none",
      "sfx": [{"id": "sfx_scream_terror", "atTimeSec": 4, "durationSec": 0.9, "volume": 0.9}],
      "voiceFx": "normal",
      "tensionRiser": true,
      "suddenSilenceBeforeSfx": true
    },
    "subtitle_style": "blood_red",
    "subtitle_anim": "static",
    "narrative_note": "Đỉnh phim ma, không lời. Người xem thấy bóng sau lưng trước nhân vật. face_calm vì Lâm chưa biết."
  }
]
```

## 7. Asset bản cũ
Những món dưới đây chưa được vẽ riêng cho phong cách bóng đen. Engine tự ép chúng về cùng tông mực nên dùng vẫn hợp, nhưng đường bao kém gọn hơn, lộ rõ khi máy lại gần.

- Có món vẽ mới thay được mà không sai chuyện thì dùng món mới: `structure_ancestor_altar` thay `structure_wooden_altar`, `structure_motorbike` thay `detail_motorbike_parked`, `detail_two_bw_altar_photos` thay `detail_vintage_framed_photo` khi ảnh nằm trên bàn thờ.
- Kịch bản cần đúng món cũ thì cứ dùng. **Đúng chuyện quan trọng hơn đẹp.** Để nó ở `wide`, `medium_wide`, lệch tâm, không làm mục tiêu của `close_up`, `extreme_close_up`.
- Mỗi cảnh nên có ít nhất một công trình không nằm trong danh sách này, khi bối cảnh cho phép.

<!-- ban-cu:start (tự sinh bởi npm run build, đừng sửa tay) -->
**Công trình bản cũ (34):** `broken_wooden_bridge`, `scarecrow_of_the_damned`, `hospital_operating_bed`, `hotel_reception_desk`, `supermarket_shelf_aisle`, `creepy_elevator_doors`, `dining_table_chairs`, `creepy_bathtub`, `market_stall_tent`, `abandoned_subway_station`, `rusty_train_tracks_tunnel`, `structure_old_apartment_gate`, `structure_wooden_sampan`, `structure_monkey_bridge`, `structure_wooden_coffin`, `structure_bamboo_bed_net`, `structure_rural_passenger_bus`, `structure_coconut_banana_grove`, `structure_wooden_bed`, `structure_hammock`, `structure_wooden_stairs`, `structure_overgrown_ruins`, `structure_grocery_counter`, `structure_rolling_shutter_door`, `structure_columbarium_wall`, `structure_wooden_altar`, `structure_wooden_wardrobe`, `structure_hospital_ward_bed`, `structure_grocery_shelves`, `structure_car_exterior`, `structure_mechanic_repair_stall`, `structure_metal_filing_cabinet`, `structure_locked_storage_locker`, `structure_clean_columbarium_wall`.

**Đạo cụ bản cũ (30):** `detail_black_crow`, `detail_incense_bowl`, `detail_skull_pile`, `detail_iv_drip_stand`, `detail_shopping_cart`, `detail_surveillance_camera`, `detail_flickering_ceiling_lamp`, `detail_broken_mirror`, `detail_muddy_water_puddle`, `detail_vintage_radio`, `detail_water_hyacinth`, `detail_offering_tray_toys`, `detail_matchbox`, `detail_porridge_bowl`, `detail_fish_splash`, `detail_falling_coconut`, `detail_rooster_crowing`, `detail_water_spinach_garden`, `detail_wooden_abacus`, `detail_cookie_tin_box`, `detail_vintage_framed_photo`, `detail_ceiling_fan`, `detail_sweet_soup_pot`, `detail_motorbike_parked`, `detail_small_stone_plaque`, `detail_coal_stove_alley`, `detail_vegetable_basket`, `detail_beer_table_glasses`, `detail_columbarium_nameplate`, `detail_wall_calendar_2017`.

**Bóng mờ và vật phát sáng (20), không tính là bản cũ, dùng thoải mái:** `detail_will_o_wisp`, `detail_blood_lantern`, `detail_hanging_talisman`, `detail_water_droplets`, `detail_npc_silhouette_standing`, `detail_npc_silhouette_walking`, `detail_npc_crowd_group`, `detail_npc_crowd_walking`, `detail_wet_footprints`, `detail_peeking_shadow_door`, `detail_distant_mist_figure`, `detail_shadow_hand_reach`, `detail_eerie_glowing_eyes`, `detail_faceless_hair_ghost`, `detail_ghost_aura_cold_mist`, `detail_ghost_aura_blood_curse`, `detail_ghost_aura_void_vortex`, `detail_glass_wiping_condensation`, `detail_dust_motes_cobwebs`, `detail_ghost_hand_gentle_pat`.
<!-- ban-cu:end -->

---

## 8. Tự kiểm trước khi xuất JSON
- Tắt tiếng có hiểu cảnh không? Nhân vật có đủ to không?
- Có đúng một nguồn sáng chính? Không quá 3 nhân vật và 2 đồ vật có màu? Màu của từng người có giữ nguyên từ cảnh trước?
- Có bóng nào dính vào bóng khác không?
- Có cảnh `close_up` nào lấy một món bản cũ (mục 7) làm hình chính không?
- Cảm xúc đã nằm trong `mood` và `actions` chưa, hay còn trông cậy vào `face`? Có góc cận nào cho người xem thấy nó không?

## 8. Mã mới
Dùng được ngay như mọi mã trong phần 01 và 02.

### 8.1. Tư thế (`pose`, `movingPose`)
| Mã | Bóng trông thế nào | Slot | Cách dùng |
| :--- | :--- | :--- | :--- |
| `pose_running` | thân đổ tới, gối nhấc cao, gót đá sau, tay gập đánh mạnh | đất | Đặt ở `movingPose`. 260 đến 450px/giây, `easing: "linear"` |
| `pose_hugging` | hai tay vòng ra trước ôm người đối diện | đất | Hai người cùng `slot`, `offsetX` -28 và 28, quay vào nhau. Công cụ tự kéo vừa vòng tay |
| `pose_piggyback_carry` | khom lưng, hai tay vòng ra sau đỡ | đất | Cho người cõng, cả ở `pose` lẫn `movingPose`. 45 đến 90px/giây |
| `pose_piggyback_ride` | ngồi trên lưng, ôm vai, chân kẹp hông | theo người cõng | Bắt buộc có `"carried_by": "<id người cõng>"`. Không ghi `slot`, `offsetX`, `motion` |

### 8.2. Đồ cầm tay (`heldItem`)
| Mã | Bóng trông thế nào |
| :--- | :--- |
| `item_axe` | rìu đốn củi: cán gỗ dài, lưỡi sắt loe, tối màu |
| `item_golden_axe` | rìu vàng: lưỡi vàng sáng, có quầng sáng ấm. Tính là một món có màu |
| `item_silver_axe` | rìu bạc: lưỡi trắng bạc, có quầng sáng lạnh. Tính là một món có màu |
| `item_cutting_torch` | mỏ hàn cắt: cổ cong, đầu mỏ phụt lửa sáng, tia lửa bắn ra. Dùng cho thợ hàn, cắt thép; kèm động tác `push` có `on` là món đang bị cắt. Tính là một món có màu |
| `item_thermos_flask` | bình giữ nhiệt: thân trụ cao, nắp cốc úp trên, quai bên hông, đai vàng nâu. Cầm tay, hoặc đặt trên bàn qua `details` |
| `item_silver_spoon` | chiếc thìa bạc ngả màu xám: cán mảnh, đầu thìa tròn bầu tối màu xám xịt, cầm tay săm soi |
| `item_handwritten_page` | tờ giấy viết tay gấp tư: giấy trắng ngả vàng, sáu dòng chữ |
| `item_straw_broom` | cây chổi rơm: cán tre ngắn, đầu bông rơm xoè, cầm một tay để quét sân |
| `item_iron_fireplace_poker` | thanh sắt lò sưởi phá khóa: thanh sắt dài thẳng có vòng tay cầm và đầu dẹt hơi cong để cạy phá khóa |
| `item_spare_key` | chìa khóa dự phòng nhỏ: một chiếc chìa khóa đồng nhỏ đơn lẻ kẹp giữa hai ngón tay |
| `item_suitcase` | vali xách tay: thân chữ nhật bo góc, hai nẹp dọc, xách thõng dưới tay |
| `item_teacup` | chén trà sứ trắng miệng loe, có quai và làn khói mỏng. Dùng khi nhân vật cầm chén, uống trà |

### 8.3. Nhạc nền (`audio.music`, `audio.music_volume`)
Nhạc do chính công cụ tổng hợp ra, không lấy từ bản thu nào. Cảnh liền nhau cùng một mã thì nhạc chạy liền mạch. `music_volume` mặc định 0.4, tự nhỏ lại khi có giọng đọc.

| Mã | Cảm giác | Nhạc cụ |
| :--- | :--- | :--- |
| `none` | im lặng có chủ ý | |
| `mus_warm` | ấm áp, gia đình, quê nhà | piano, sáo |
| `mus_sad` | buồn, chia ly, tiếc nuối | piano chậm |
| `mus_wonder` | cổ tích, phép màu, thiên nhiên | đàn tranh, sáo |
| `mus_mystery` | điều tra, nghi ngờ | bass gảy, tiếng gõ |
| `mus_chase` | rượt đuổi, gấp gáp | trống, bass dồn |
| `mus_playful` | hài hước, trẻ con | piano nảy, sáo |
| `mus_dark` | ma quái, bất an | nền trầm, tiếng đàn lạc |
| `mus_hope` | hy vọng, đoàn tụ, kết phim sáng | piano, sáo, dàn nền |

### 8.4. Tiếng nền đời thường (`audio.ambience`)
| Mã | Nghe thấy |
| :--- | :--- |
| `amb_countryside_day` | ban ngày ở quê: chim hót thưa, lá xào xạc |
| `amb_city_day` | đường phố ban ngày: xe chạy qua, còi xa |
| `amb_stream` | suối, bờ sông, giếng nước |
| `amb_night_crickets` | đêm yên bình có dế kêu |
| `amb_room_clock` | trong nhà yên ắng, đồng hồ tích tắc |

### 8.5. Trường mới
| Trường | Nơi đặt | Giá trị |
| :--- | :--- | :--- |
| `genre` | gốc của cảnh đầu phim | `horror`, `drama`, `fairy_tale`, `detective`, `comedy`, `adventure`. Quyết định tên phim, mô tả và thẻ gợi ý khi đăng YouTube |
| `carried_by` | trong `actors[]` | `id` của người đang cõng nhân vật này |

| `actions` | trong `actors[]` | chuỗi động tác theo giờ, xem 8.5b |
| `mood` | trong `actors[]` và `actors[].actions[]` | tâm trạng, xem 8.5d |
| `on` | trong `actors[].actions[]` | chạm hoặc nhìn vào: `id` nhân vật, `id` trong `details`, mã công trình có trong cảnh. `"none"`: cố ý không chạm vào đâu. Bỏ trống thì công cụ tự tìm bàn, cửa gần nhất. `put_down` nhận thêm `"ground"`: đặt xuống sàn |
| `idle` | trong `actors[]` | `"still"`: đứng im như tượng. Bỏ trống: tự thở, dồn chân, nhìn quanh |
| `events` | gốc của cảnh | đèn, màn hình, cửa, đồ vật thay đổi giữa cảnh, xem 8.5c |
| `target_prop` | trong `camera`, `camera.keyframes[]` | cận vào một món: `id` trong `details` hoặc mã công trình có trong cảnh |
| `onWords`, `shiftSec` | trong `actions[]`, `events[]`, `camera.keyframes[]`, `audio.sfx[]` | thay cho số giây: vài chữ nguyên văn trong `dialogue`, công cụ tự tính lúc chữ đó được đọc |

Mọi mã đồ cầm tay (`item_...`) dùng được làm `asset_id` trong `details`: món đó nằm trên bàn, trên sàn, và nhấc lên được bằng `pick_up` có `on` là `id` của nó.

### 8.5a. Nơi chốn, tông màu, luồng sáng
Công cụ tự vẽ phông xa, tường, cửa sổ, đồ treo và vật mờ sát ống kính theo `place`. Nhân vật và công trình tự đổ bóng theo `key_light`. Cách dùng để kể chuyện nằm ở lời nhắc Đạo diễn, mục 7.1.

| Trường | Nơi đặt | Giá trị |
| :--- | :--- | :--- |
| `place` | gốc của cảnh, gốc của mỗi `environment` | một mã trong bảng dưới. Bỏ trống thì công cụ đoán từ tên bối cảnh, lời kể và công trình |
| `tone` | gốc của mọi cảnh, cả phim một giá trị | `teal` xanh két, bí ẩn; `indigo` chàm, cô độc; `moss` rêu, ẩm cũ; `amber` hổ phách, hoài niệm; `rose` hồng đất, buồn; `ash` tro xám, nặng |
| `key_light` | trong `lighting` | `window` qua cửa sổ, `blinds` sọc rèm lá, `top` chụp đèn trần, `doorway` cửa hé, `headlights` đèn xe quét, `none` không có |
| `key_side` | trong `lighting` | `left`, `right`: bên có luồng sáng, giữ nguyên cho cùng một nơi |

| `place` | Nơi chốn | Loại | `key_light` khi bỏ trống |
| :--- | :--- | :--- | :--- |
| `office` | Phòng làm việc, đồn, cơ quan | Trong nhà | `blinds` |
| `guard_hut` | Chòi gác, chòi tôn | Trong nhà | `window` |
| `living_room` | Phòng khách nhà phố, nhà cũ | Trong nhà | `window` |
| `bedroom` | Phòng ngủ | Trong nhà | `window` |
| `kitchen` | Nhà bếp | Trong nhà | `window` |
| `classroom` | Lớp học | Trong nhà | `window` |
| `hospital` | Bệnh viện, trạm xá | Trong nhà | `window` |
| `warehouse` | Nhà kho, xưởng | Trong nhà | `window` |
| `container` | Trong thùng công ten nơ | Trong nhà | `doorway` |
| `shop` | Cửa hàng, quán | Trong nhà | `window` |
| `corridor` | Hành lang chung cư, khách sạn | Trong nhà | `doorway` |
| `thatched_house` | Trong nhà lá, nhà tranh | Trong nhà | `window` |
| `temple` | Trong chùa, đền | Trong nhà | `doorway` |
| `vehicle` | Trong khoang xe, tàu | Trong nhà | `headlights` |
| `car` | Trong ô tô cá nhân, xe hơi, taxi. Xem mục 8.5f | Trong nhà | `none` |
| `alley` | Hẻm phố, khu xóm | Ngoài trời | `none` |
| `city` | Đường phố lớn | Ngoài trời | `none` |
| `port` | Bến cảng, bãi công ten nơ | Ngoài trời | `none` |
| `highway` | Đường lớn, cầu vượt | Ngoài trời | `none` |
| `village` | Đường làng | Ngoài trời | `none` |
| `field` | Đồng ruộng | Ngoài trời | `none` |
| `forest` | Rừng cây | Ngoài trời | `none` |
| `graveyard` | Nghĩa địa | Ngoài trời | `none` |
| `riverside` | Bến sông, đầm nước | Ngoài trời | `none` |
| `hillside` | Triền đồi, rừng thông | Ngoài trời | `none` |

**`outside`** (gốc của cảnh, không bắt buộc): mấy giây cho xem nơi chốn từ bên ngoài trong lúc lời kể tả nó, rồi hình tự cắt vào trong.

| Trường | Nghĩa |
| :--- | :--- |
| `place` | Một mã ngoài trời ở bảng trên |
| `building` | Công trình đứng giữa hình, thường là `structure_hill_villa`, `structure_villa`, `structure_big_block`, `structure_pagoda`, `structure_thatched_tile_house`, `structure_two_story_abandoned_alley_house`, `structure_alley_shophouse_facade`, `dilapidated_hut`, `abandoned_shrine`. Bỏ trống thì chỉ có phong cảnh |
| `fromWords` | Cụm chữ trong `dialogue`, đọc tới đó thì ra ngoài. Bỏ trống là từ đầu cảnh |
| `untilWords` | Cụm chữ trong `dialogue`, đọc tới đó thì vào trong. Bỏ trống là hết câu |

Trong nhà mà ghi `weather: "heavy_rain"` thì mưa chảy trên kính cửa sổ, không rơi trong phòng. Phụ đề to, tối đa hai dòng, chiếm sát đáy khung.

### 8.5b. Động tác (`actors[].actions[].do`)
Mỗi mục: `do`, `atSec` hoặc `onWords`, và nếu cần `lastsSec`, `facing`, `hold` (món trên tay từ lúc đó).

| Nhóm | Mã |
| :--- | :--- |
| Đi, cần `toSlot` (slot đất), `toOffsetX` | `walk`, `run`, `back_away`, `sneak`, `stagger`, `limp`, `pace` |
| Đổi dáng | `stand_up`, `sit_down`, `crouch`, `kneel`, `fall` |
| Quay, nghỉ | `turn`, `idle`, `feel` (chỉ đổi `mood`) |
| Tại bàn | `type`, `write`, `drag`, `search` |
| Với, chạm | `reach`, `reach_up`, `knock`, `push`, `pull`, `give`, `pick_up`, `put_down`, `touch`, `open_door`, `unlock` |
| Mạnh | `grab`, `slam`, `throw`, `punch`, `jump`, `dodge`, `stumble` |
| Với người khác | `comfort`, `beckon`, `halt` |
| Cầm, xem | `read`, `raise`, `phone`, `drink`, `light_lighter`, `eat`, `pour`, `smoke`, `take_photo` |
| Chỉ, chào | `point`, `wave`, `nod`, `shake_head`, `bow`, `shrug`, `pray` |
| Nhìn, nghe | `look_at`, `look_up`, `look_down`, `look_back`, `look_around`, `peek`, `listen` |
| Thân người | `lean_in`, `lean_back`, `think`, `cross_arms`, `hands_on_hips`, `check_watch`, `fix_clothes`, `rub_eyes`, `yawn` |
| Phản ứng | `freeze`, `startle`, `scream`, `recoil`, `shiver`, `clutch_chest`, `hold_head`, `cover_mouth`, `hug_self`, `cough` |
| Khóc, cười, thở | `cover_face`, `sob`, `wipe_tears`, `sigh`, `laugh` |
| Nói | `talk`, `talk_low` |

### 8.5d. Tâm trạng (`mood`)
`neutral`, `sad`, `crying`, `afraid`, `shocked`, `screaming`, `angry`, `happy`, `suspicious`, `determined`, `tired`, `pain`, `cold`. Bỏ trống thì công cụ đoán theo `face`. Mã khác bị bỏ qua. Ma quỷ và người bị che mặt giữ mắt riêng của `face`.

### 8.5c. Sự kiện (`events[].do`)
Mỗi mục: `do`, `atSec` hoặc `onWords`, `target` (bỏ trống ở nhóm đèn = cả phòng), và nếu cần `lastsSec`.

| Mã | Dùng với |
| :--- | :--- |
| `lights_off`, `lights_on`, `flicker` | cả phòng, hoặc `detail_oil_lamp`, `detail_alley_street_lamp`, `detail_tiny_3watt_bulb` |
| `flash` | cả phòng |
| `screen` kèm `state`: `on`, `static`, `white`, `gray`, `alert`, `off` | `detail_cctv_monitor` |
| `open`, `close` | `structure_frosted_glass_door`, `structure_wooden_latch_door` |
| `show`, `hide`, `shake`, `move` (`toOffsetX`, `toOffsetY`) | mọi đạo cụ, công trình, đồ trên mặt bàn. `show`, `hide` dùng được cho cả nhân vật |

### 8.5e. Ngồi trên xe (`place: "vehicle"`)
- **Trong xe (`place: "vehicle"`):** xe có sẵn dãy ghế, không ghi thêm ghế nào vào `environment_items`. Ai ngồi thì ghi `pose_sitting` và `slot` gần chỗ muốn ngồi, để `offsetX`, `offsetY` bằng 0; công cụ tự đưa vào ghế trống gần nhất, mỗi người một ghế, ghế quay theo `facing`. Muốn thấy bác tài thì thêm `{"asset_id": "bus_interior", "slot": "mid_right"}`: buồng lái tự nằm ở đầu xe bên phải (`mid_left` thì đầu xe bên trái) và có sẵn bác tài. Bác tài là nhân vật trong truyện thì đặt `id` là `tai_xe` hoặc `bac_tai`, `pose_driving_car`, cùng `slot` với buồng lái. Xe ma không người lái thì thêm `"driver": "none"` vào món `bus_interior`. Giữ nguyên bên đặt buồng lái ở mọi cảnh trên cùng chuyến xe.

### 8.5f. Trong ô tô (`place: "car"`)
Dùng cho mọi cảnh trong ô tô cá nhân, xe hơi, taxi. Xe buýt, xe khách, tàu vẫn dùng `vehicle`. `theme` ghi `vehicle_interior`. Kính, ghế, vô lăng, gương, bùa treo, con đường chạy ngoài kính có sẵn, nên `environment_items` và `details` để rỗng.

- **Ai trong xe cũng phải có trong `actors`**, kể cả người chỉ được nhắc một câu, hồn ma hiện trong gương, xác nằm ở băng ghế sau. Truyện nói ghế sau có người thì cảnh đó, và mọi cảnh sau trên cùng chuyến xe, phải có người đó. Người mới hiện ra giữa cảnh thì thêm `events`: `{"do": "show", "target": "<id>", "onWords": "..."}`, biến mất thì `hide`.
- **`car_seat`** của từng nhân vật: `driver` ghế lái, `front` ghế phụ, `back_left` sau lưng người lái, `back_middle` giữa băng sau (hiện rõ nhất, hợp với hồn ma), `back_right` sau lưng ghế phụ, `outside` đứng ngoài áp sát cửa kính, `road` đứng giữa đường trước mũi xe. Giữ nguyên ghế suốt chuyến xe. Người ngồi ghi `pose_sitting`, người lái `pose_driving_car`, nằm hoặc bất tỉnh ở ghế sau `pose_lying_ground`. `slot` ghi `center`. Không dùng động tác đi lại; ngoái ra sau là `look_back`, nhìn ai là `look_at` kèm `on`.
- **`car_view`** trong từng mục `camera.keyframes`, quyết định máy đặt ở đâu:

| Mã | Thấy gì | Dùng khi |
| :--- | :--- | :--- |
| `front` | Từ đầu xe nhìn vào qua kính lái: rõ mặt hai người ghế trước, người ghế sau lộ ra ở khoảng giữa | Mở cảnh, nói chuyện, để lộ có người ngồi phía sau |
| `road` | Từ băng sau nhìn tới: lưng người ghế trước, con đường, gương nhỏ có bóng người ghế sau | Đường vắng, có người đứng giữa đường, xe ngược chiều |
| `mirror` | Gương chiếu hậu chiếm gần hết khung, soi băng ghế sau | Liếc gương thấy có người, thấy đèn xe bám theo |
| `side` | Nhìn ngang khoang xe, thấy tay trên vô lăng | Cận tay, hai người đối đáp, có người ngoài cửa kính |

Mỗi cảnh trong xe nên có ít nhất hai góc khác nhau. Đổi góc thì `transition` là `cut`. `shot` và `target_actor_id` dùng như mọi cảnh.
- **`car`** (gốc của cảnh, không bắt buộc): `kind` là `private` hoặc `taxi` (có đèn nóc, đồng hồ tiền, tài xế); `moving` là `false` khi xe đỗ; `scenery` là `country`, `forest`, `city`, `mountain`; `driverless: true` khi xe chạy mà ghế lái trống; `events` là những chuyện xảy ra, mỗi mục có `do`, `onWords` hoặc `atSec`, và `lastsSec` nếu chỉ kéo dài một lúc:

| `do` | Hình trên phim |
| :--- | :--- |
| `tailing` | Đèn pha của chiếc xe bám theo rọi qua kính sau |
| `oncoming` | Xe ngược chiều lao tới, đèn quét qua khoang xe |
| `police` | Đèn xanh đỏ của xe cảnh sát |
| `handprints` | Từng dấu bàn tay hiện lên trên kính |
| `fogged` | Kính mờ hơi nước |
| `cabin_light` | Đèn trần bật sáng |
| `brake` | Phanh gấp, mọi người chúi tới, xe dừng hẳn (có `lastsSec` thì dừng ngần ấy giây rồi chạy tiếp) |
| `stall` | Xe chết máy, đèn chập chờn rồi tắt |
| `start` | Nổ máy, xe lăn bánh |

Trời mưa (`weather: "heavy_rain"`) thì cần gạt nước tự chạy. `lights_off`, `flicker` trong `events` của cảnh vẫn dùng được cho đèn trong xe.

Ví dụ, phần liên quan của một cảnh:

```json
{
  "theme": "vehicle_interior", "place": "car",
  "dialogue": "Minh liếc lên gương chiếu hậu. Ở ghế sau, một người phụ nữ tóc dài đang ngồi im. Anh đạp phanh gấp.",
  "car": { "kind": "private", "scenery": "forest", "events": [{ "do": "brake", "onWords": "đạp phanh gấp" }] },
  "environment_items": [], "details": [],
  "actors": [
    { "id": "minh", "name": "Minh", "base": "male_adult", "face": "face_calm", "costume": "outfit_modern_casual", "pose": "pose_driving_car", "slot": "center", "facing": "left", "car_seat": "driver", "mood": "tired",
      "actions": [{ "do": "startle", "onWords": "người phụ nữ" }, { "do": "look_back", "onWords": "ngồi im" }] },
    { "id": "nguoi_dan_ba", "name": "Người đàn bà", "base": "ghost_wraith", "face": "face_hair_draped_faceless", "pose": "pose_sitting", "slot": "center", "facing": "left", "car_seat": "back_middle" }
  ],
  "events": [{ "do": "show", "target": "nguoi_dan_ba", "onWords": "ghế sau" }],
  "camera": { "keyframes": [
    { "startTimeSec": 0, "shot": "close_up", "target_actor_id": "minh", "car_view": "front" },
    { "onWords": "gương chiếu hậu", "shot": "wide", "car_view": "mirror" },
    { "onWords": "Anh đạp", "shot": "medium", "car_view": "front" }
  ] }
}
```

### 8.6. Công trình & đạo cụ mới
| Mã | Tên tiếng Việt | Bóng trông thế nào | Slot | Cách dùng |
| :--- | :--- | :--- | :--- | :--- |
| `bus_interior` | Buồng lái bác tài | Ghế lái lưng cao, vô lăng lớn nghiêng, táp lô bo tròn có một vệt đèn, gương chiếu hậu treo bùa đung đưa, kính lái cao tới trần. Có sẵn bác tài đội mũ lưỡi trai, vắt khăn | `mid_left`, `mid_right` | Chỉ trong xe. Tự nằm sát đầu xe, xem mục 8.5e |
| `structure_hill_villa` | Biệt thự trên triền đồi | Sườn đồi rộng ~1.000px, trên cao là biệt thự kiểu Pháp mái dốc, ống khói, một ô cửa kính sáng đèn, hai bên là thông | Đất (`ALL_GROUND_SLOT_IDS`), nên ở `center` | Chỉ ngoài trời, đi với `place: "hillside"` |
| `structure_villa` | Biệt thự kiểu Pháp | Nhà hai tầng rộng ~370px cao 300px, đầu hồi dốc bên trái, mái dài, ống khói, hiên kính bên phải | Đất (`ALL_GROUND_SLOT_IDS`) | Chỉ ngoài trời |
| `structure_big_block` | Khối nhà nhiều tầng | Khối chữ nhật năm tầng rộng ~490px cao 430px, hàng cửa sổ đều, vài ô sáng, sảnh ở giữa | Đất (`ALL_GROUND_SLOT_IDS`) | Bệnh viện, trường, khách sạn, chung cư, công sở nhìn từ ngoài |
| `structure_pagoda` | Ngôi chùa mái cong | Hai tầng mái cong hai đầu, cửa giữa sáng đèn, bậc tam cấp, rộng ~480px cao 350px | Đất (`ALL_GROUND_SLOT_IDS`) | Chùa, đền, tu viện nhìn từ ngoài |
| `structure_shipping_container` | Thùng công ten nơ thép 12m (BN-8402) | Khối hộp chữ nhật dài ~440px cao 210px, vách tôn sóng dọc, đầu phải có hai cánh cửa sắt kèm thanh gài dọc và dây chì niêm phong nhỏ chính giữa | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt ngoài sân bãi cảng, kho hàng, bãi container |
| `prop_four_seal_clearance_order` | Tờ lệnh thông quan bốn con dấu (con dấu xám 407) | Tờ giấy lệnh gấp tư vuốt phẳng top-down, phía dưới chia 4 ô vuông thẳng hàng; 3 ô đầu đóng dấu đỏ, ô thứ 4 bên phải là khung chữ nhật mờ màu xám tro ghi `407` kèm hai nét gạch chéo song song mảnh | Tabletop (`tabletop.props[]`) | Đặt trên mặt bàn trong cảnh đặc tả `tabletop` |
| `detail_steaming_teacup_tray` | Khay trà nóng, tách gốm bốc khói, đĩa chanh & thìa bạc | Khay nhỏ đặt bàn rộng ~104px, tách trà gốm có quai C bên trái bốc làn khói trắng mỏng bay lên, đĩa nhỏ đựng lát chanh và thìa bạc bên phải | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên mặt bàn (dùng `offsetY` âm, ví dụ `-75`) |
| `detail_sleeping_pill_bottle` | Lọ thuốc an thần nhỏ đổ lăn lóc | Lọ thủy tinh nhỏ có nhãn trắng nằm nghiêng đổ ngang, nắp lọ bật rời bên cạnh cùng hai viên thuốc nhỏ | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên mặt bàn (`offsetY` âm) hoặc trên sàn |
| `detail_ceramic_tea_warmer` | Đế hâm nóng gốm sứ cắm điện dưới gầm bàn | Đế tròn dẹt cao ~24px rộng ~56px có chấm đèn báo đỏ/vàng rất yếu và dây cắm gọn vào ổ điện âm tường bên phải | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt dưới gầm bàn hoặc sát chân tường ở trục Ground `Y=800` |
| `structure_border_station` | Nhà ga trên đèo có tháp đồng hồ | Tháp vuông cao ~500px gắn mặt đồng hồ sáng, cánh trái hai tầng bắc trên vòm đường ray, cánh phải ăn vào vách đá, rộng ~700px | Đất (`ALL_GROUND_SLOT_IDS`) | Chỉ ngoài trời, hợp với `place: "hillside"`. Dùng được làm `building` của `outside` |
| `structure_border_line` | Vạch sơn ranh giới | Vạch trắng trên sàn, to dần về phía máy, tới chân tường thì trèo thẳng lên và nhạt dần | Đất (`ALL_GROUND_SLOT_IDS`) | Biên giới, vạch chia hai phe, vạch cấm. Ghi **sau** quầy, bàn trong `environment_items` thì vạch trèo lên cả mặt quầy |
| `structure_open_window` | Cửa sổ mở toang | Hai cánh mở hẳn, rèm bay theo gió | `far_left`, `mid_left`, `mid_right`, `far_right` | Trong nhà: cửa sổ có sẵn của phòng tự mở ra, song sắt và rèm lá tự mất. Không có tác dụng với `corridor`, `container`, `temple`, `thatched_house` |
| `detail_biscuit_tray` | Khay bánh quy đổ lăn lóc | Khay dẹt rộng ~108px, sáu chiếc bánh tròn vàng nâu chồng nghiêng, một chiếc rơi ngoài khay, không có hộp | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên mặt bàn (`offsetY` âm). Tính là một món có màu |
| `detail_tape_recorder` | Máy ghi âm băng cát xét | Máy rộng ~108px cao 70px có quai, hai cuộn băng trắng quay liên tục | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên mặt bàn (`offsetY` âm). Dùng khi lời kể có máy ghi âm, cuộn băng |
| `detail_neu_pole` | Cây nêu ngày Tết | Cây tre cao khoảng 470px, ngọn cong có lá, treo mấy miếng đất nung đung đưa | Đất (`ALL_GROUND_SLOT_IDS`) | Dựng giữa sân ở trục Ground Y=800px, chỉ dùng ngoài trời. |
| `detail_neu_pole_down` | Cây nêu đã hạ, nằm dưới đất | Cây tre dài khoảng 440px nằm ngang mặt đất, ngọn lá và miếng đất nung ở đầu phải | Đất (`ALL_GROUND_SLOT_IDS`) | Nằm sát đất ở trục Ground Y=800px, chỉ dùng ngoài trời. |
| `detail_neu_pole_shadow` | Bóng cây nêu in trên vách | Cái bóng mờ của cây nêu, cao khoảng 470px, đứng yên không đung đưa | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt sau lưng nhân vật, trước mặt tiền nhà; dùng events show/hide để bóng hiện ra hoặc biến mất. |
| `detail_lime_arrow` | Cung tên rắc bằng vôi trên sân | Vệt vôi trắng hình cung tên nằm bẹt trên đất, rộng khoảng 300px | Đất (`ALL_GROUND_SLOT_IDS`) | Nằm bẹt ở trục Ground Y=800px ngoài sân; dùng events hide khi bị quét sạch. |
| `detail_straw_sandals` | Đôi dép cỏ bện rơm | Hai chiếc dép rơm cỡ người lớn nhìn từ phía gót, rộng khoảng 76px, không có chân người | Đất (`ALL_GROUND_SLOT_IDS`) | Tiếp đất Y=800px hoặc nằm trên bậc thềm (xem detail_door_steps). |
| `detail_meal_tray` | Mâm cơm | Mâm tròn có tô thịt kho, đĩa dưa, chén nước mắm, chén cơm và đôi đũa, rộng khoảng 130px | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên bàn bằng offsetY âm (bàn gỗ nhỏ: -75) hoặc trên đất Y=800px. |
| `detail_rice_jar` | Chum gạo | Chum sành bụng tròn có nắp gỗ, cao khoảng 96px | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên đất ở trục Ground Y=800px, thường ở góc bếp. |
| `detail_low_chair` | Ghế thấp của con nít | Ghế gỗ có lưng tựa, cao khoảng 84px, bằng nửa ghế người lớn | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên đất ở trục Ground Y=800px. |
| `detail_bamboo_fence` | Hàng rào tre thấp | Hàng rào cọc tre thưa, rộng khoảng 320px, cao khoảng 92px, nhìn xuyên qua được | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trên đất ở trục Ground Y=800px ngoài trời. |
| `detail_door_steps` | Bậc thềm ba bậc | Ba bậc gạch đi xuống về phía người xem, mỗi bậc 24px, rộng nhất 350px | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt cùng chỗ với cửa, offsetY 0. Đồ nằm trên bậc trên cùng: offsetY 16, giữa 40, dưới 64, chân thềm 92. |
| `detail_bare_footprints` | Dấu chân trần lún trong đất | Hàng dấu chân trần lún trong đất ướt, đủ năm ngón, mũi chân quay về bên phải, rộng khoảng 300px | Đất (`ALL_GROUND_SLOT_IDS`) | Nằm bẹt ở trục Ground Y=800px ngoài trời. |
| `detail_house_back_wall` | Vách sau nhà lá | Mảng vách ván và mái lá rộng khoảng 1240px, cao khoảng 560px | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt sau cánh cửa khi quay cửa nhà từ bên ngoài, zIndex thấp nhất cảnh. |
| `detail_smoke_crawling` | Khói nhang bẻ ngang, bò về bên phải | Ba sợi khói bốc lên rồi gãy ngang, bò khoảng 430px sang phải và hạ dần xuống đất | Đất (`ALL_GROUND_SLOT_IDS`) | Đặt trùng chỗ với bát nhang nhỏ (scale 0.6), cùng offsetY. |

`"actors": []` nghĩa là cảnh không có người: công cụ để trống, không tự thêm ai.
