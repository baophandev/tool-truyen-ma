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
