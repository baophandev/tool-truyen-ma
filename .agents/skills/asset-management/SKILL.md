---
name: asset-management
description: Quy chuẩn vẽ và thêm asset 2D thuần code theo phong cách bóng đen viền sáng. BẮT BUỘC dùng khi tạo mới hoặc sửa công trình, đạo cụ, đồ cầm tay, trang phục, tóc, mũ nón, túi, dáng người, tư thế. Có bảng màu, hệ toạ độ, mẫu code, danh sách file phải đồng bộ và máy kiểm tự động.
---

# SKILL: TẠO ASSET BÓNG ĐEN VIỀN SÁNG

Skill này viết để **AI nào đọc cũng vẽ ra cùng một phong cách**. Mọi con số cần để vẽ đều nằm trong file này. Công cụ làm mọi thể loại phim 2D (ma, cổ tích, trinh thám, gia đình...), nên mô tả asset theo hình dáng và công dụng, không gắn với một truyện.

**Cách làm việc**
1. Đọc mục 1 đến 3 (luật, màu, dụng cụ vẽ). Bắt buộc với mọi loại asset.
2. Tra mục 4 để biết món cần làm thuộc loại nào, sửa những file nào.
3. Vẽ theo mục 5 (đồ vật, công trình) hoặc mục 6 (mọi thứ thuộc nhân vật).
4. Chạy máy kiểm và nhìn hình thật theo mục 7. Chưa qua mục 7 thì chưa xong.

**Nếu bạn là AI chat, không mở được mã nguồn:** vẫn làm đủ mục 1 đến 6, rồi trả về từng đoạn code kèm tên file và chỗ dán cho mọi file trong mục 4. Nói rõ là chưa chạy máy kiểm, và nhờ người dùng chạy mục 7 rồi gửi lại kết quả cùng ảnh chụp. Không tự nhận là đã kiểm.

**Trước khi vẽ mới:** tìm mã có sẵn trong `src/engine/types.ts`. Có món dùng được thì dùng, đừng tạo mã thứ hai cho cùng một thứ.

---

## 1. SÁU LUẬT PHONG CÁCH

1. **Đường bao là tất cả.** Vật là một khối mực đặc. Tô đen hết, thu còn 25% mà vẫn gọi đúng tên thì đạt. Không đạt thì sửa đường bao, đừng thêm nét bên trong.
2. **Phóng đại nét đặc trưng.** Mỗi món có một hoặc hai nét chỉ nó mới có (vành nón, lưỡi rìu, mái cong, bánh xe). Vẽ nét đó to hơn đời thật 20 đến 40%.
3. **Khoảng trống cũng là hình.** Song sắt, chân bàn, khung cửa, quai xách phải hở để thấy sương phía sau. Khối đặc lớn thì dùng `INK_SOFT` cho mặt tường, `INK` cho mái, khung, gờ.
4. **Tối đa một điểm nhấn màu mỗi món**, và phần lớn món không có điểm nhấn nào. Không chắc thì để đen.
5. **Không thẳng đuột, không đối xứng tuyệt đối** với đồ cũ, đồ tự nhiên, cơ thể: mái võng, cột nghiêng nhẹ, mép vải lệch. Đồ công nghiệp thì được thẳng nhưng phải có chi tiết phá đường viền.
6. **Engine lo ánh sáng, asset chỉ lo hình.** Viền sáng, sương, bóng đổ, độ mờ xa gần đều do engine thêm.

**Cấm tuyệt đối**
- Ảnh ngoài (PNG, JPG, `<image>`), tự tạo gradient, tự gắn `filter`, tự vẽ viền sáng hay bóng đổ.
- Vân gỗ, vân gạch, nếp nhăn, hoa văn, mắt mũi miệng, khối bóng 3D.
- Màu gõ tay ngoài bảng ở mục 2.
- `Math.random()`, `Date`, CSS animation, hook React. Chuyển động chỉ dùng tham số `t` (giây), số ngẫu nhiên chỉ dùng `seededRandom("ten")`. Làm khác đi thì bản MP4 sẽ khác bản xem trước.
- Mảng bán trong suốt lớn ở mép vật: viền sáng chỉ bám vào khối đặc.

---

## 2. BẢNG MÀU (nguồn: `src/engine/silhouette/style.ts`)

| Hằng | Màu | Dùng cho |
| :--- | :--- | :--- |
| `INK` | `#090C10` | Mặc định cho gần như mọi thứ |
| `INK_SOFT` | `#17222A` | Mặt tường, mặt phẳng lớn nằm sau chi tiết `INK` |
| `LAMP`, `LAMP_CORE` | `#F2B45C`, `#FFF0C0` | Kính đèn, cửa sổ sáng; tim lửa, bóng đèn |
| `PAPER` | `#CFD8D2` | Giấy, vải trắng, nhãn |
| `CLOTH_RED` | `#8C2F2A` | Vải đỏ, con dấu |
| `KRAMA` | `#C98A3C` | Khăn rằn, vải vàng nâu |

Ba màu phụ được gõ thẳng: `#22313A` (kính tối, lòng cửa không có đèn), `#FF7A3A` (đầu nhang, than hồng), `#8FA3AB` (một nét ánh thép mảnh ở lưỡi kim loại).

Tô bằng mẫu có sẵn: `url(#sil-glow)` quầng đèn ấm, `url(#sil-glow-cold)` quầng lạnh, `url(#sil-beam)` chùm đèn chiếu sang phải, `url(#sil-beam-down)` chùm đèn chiếu xuống, `url(#sil-krama)` vải khăn rằn. Không có mẫu nào khác.

`accentColor` (màu nhận dạng nhân vật) do JSON chọn. Asset không tự tô màu đó, chỉ nhận qua biến `tint` hoặc `bagColor` (mục 6.4, 6.5).

---

## 3. DỤNG CỤ VẼ (nguồn: `src/engine/silhouette/geometry.ts`)

- `ribbon([[x, y, r], ...], cap)` trả về chuỗi `d`: dải mềm đi qua các điểm, `r` là **nửa** bề dày tại điểm đó. `cap`: `"both"` (mặc định, bo hai đầu), `"start"`, `"none"`. Dùng cho cành, dây, quai, cán, tay chân, que.
- `blob([[x, y], ...])` trả về chuỗi `d`: khối kín mép mềm qua mọi điểm. Dùng cho bao, tán lá, bọc vải.
- `path` viết tay cho khối cứng: nhà, bàn, máy móc, mũ.
- `seededRandom("ten")` trả về hàm sinh số 0 đến 1 luôn giống nhau.

Có thể nối nhiều `ribbon()` bằng dấu `+` trong một `path`. **Không nối `ribbon()` với `blob()` hay với path viết tay khi hai hình chồng nhau:** chiều vẽ ngược nhau sẽ khoét thủng chỗ chồng. Vẽ thành hai `<path>` riêng. Muốn khoét thủng có chủ ý (khung cửa, quai) thì thêm `fillRule="evenodd"`.

---

## 4. LOẠI ASSET VÀ CÁC FILE PHẢI SỬA

Mọi loại đều phải có đủ 4 chỗ chung, cộng thêm chỗ riêng của loại đó.

**Chung:** (1) `src/engine/types.ts` thêm mã vào union. (2) `src/engine/layoutRouter.ts` thêm vào mảng `VALID_*`. (3) `public/asset_manifest.json` thêm một mục, chép khuôn của mục cùng loại đứng trước. (4) `director_assets/GEMINI_DIRECTOR_ASSETS_XX.md` **file số lớn nhất**, mục "Mã mới": mã, tên tiếng Việt, bóng trông thế nào, slot, cách dùng. Thiếu bước 4 thì AI viết kịch bản không biết món đó tồn tại.

| Loại, tiền tố mã | Union trong types.ts | Vẽ ở (`src/engine/silhouette/`) | Chỗ riêng phải thêm |
| :--- | :--- | :--- | :--- |
| Công trình `structure_` | `StructureId` | `SilhouetteAssets.tsx`, bảng `STRUCTURES` | `placementRules.ts` (`STRUCTURE_RULES`), `assetOptions.ts` (`STRUCTURE_OPTIONS`) |
| Đạo cụ cảnh `detail_` | `DetailId` | `SilhouetteAssets.tsx`, bảng `DETAILS` | `placementRules.ts` (`DETAIL_RULES`), menu tự lấy từ đó |
| Đồ cầm tay `item_` | `HeldItemId` | `SilhouetteHeldItem.tsx`, bảng `NATIVE` | `graphics/HandheldItems.tsx`: chỉ thêm dòng vào `HELD_ITEM_CATALOG` |
| Đồ đội đầu `head_` | `HeadItemId` | `SilhouetteCharacter.tsx`, `HeadGear` | `graphics/BodySocketItems.tsx`: dòng trong `HEAD_ITEM_CATALOG`; `wardrobe.ts`: `TINTABLE_HATS` |
| Đồ trên vai, lưng `shoulder_` | `ShoulderItemId` | `SilhouetteCharacter.tsx`, `ShoulderGear` **và** `BackFigure` | `graphics/BodySocketItems.tsx`: `SHOULDER_ITEM_CATALOG`; `wardrobe.ts`: `TINTABLE_BAGS` |
| Đồ gắn chân `leg_` | `LegItemId` | `graphics/BodySocketItems.tsx`, `LegItemRenderer` | `LEG_ITEM_CATALOG` cùng file |
| Trang phục `outfit_` | `CostumeId` | `wardrobe.ts`, bảng `WARDROBE` | `constants.ts` (`COSTUME_PALETTES`, chép bộ gần nhất), `assetOptions.ts` |
| Nét mặt, tóc `face_` | `CharacterFaceId` | `SilhouetteCharacter.tsx` (`HAIR`), `wardrobe.ts` (`HAIR_BY_FACE`) | `assetOptions.ts` |
| Dáng người | `CharacterBaseId` | `skeleton.ts`, bảng `BODY_PROFILES` | `constants.ts` (`BASE_APPEARANCE`), `assetOptions.ts` |
| Tư thế `pose_` | `CharacterPoseId` | `skeleton.ts`, hàm `getPoseTargets` | `assetOptions.ts` ở **hai** danh sách (đứng yên, khi di chuyển) |

- **Nơi chốn `place`** (phông, tường, cửa sổ, vật sát máy) không phải asset. Thêm một nơi thì sửa: `types.ts` (`PlaceId`), `places.ts` (`PLACES`: tên, trong nhà hay ngoài trời, luồng sáng, sàn, chữ nhận ra), vẽ ở `Scenery.tsx` (`ROOMS`, thêm `WINDOWS` nếu có cửa sổ) hoặc `SilhouetteWorld.tsx` (`ROWS`), vật sát máy ở `NEAR` trong `SilhouetteWorld.tsx`, rồi ghi mã vào bảng 8.5a của file `03`, mục 3.1 của `skill/3. Bóc tách nhân vật và bối cảnh.txt` và mục 7.1 của `skill/4. Đạo diễn chia cảnh.txt`.
- **Ghế trong khoang xe** cũng không phải asset: chỗ ngồi tính ở `src/engine/cabin.ts`, hình ghế ở `silhouette/CabinSeats.tsx`. Sửa hình ghế hoặc `bus_interior` thì giữ khớp `SEAT_HIP`, `DRIVER_SEAT` và chạy `npx tsx src/engine/cabin.test.ts`.
- **Trong ô tô (`place: "car"`)** vẽ trọn khung hình theo góc nhìn, không dùng slot: ai ngồi đâu, góc máy, tình huống tính ở `src/engine/car.ts`; hình bốn góc ở `silhouette/CarScene.tsx`; người nhìn thẳng mặt và từ sau lưng ở `silhouette/SeatedFigure.tsx`. Đổi chỗ vẽ ghế thì sửa `CAR_PLACES`, vì máy quay ngắm theo bảng đó. Thêm tình huống thì sửa `CarEventId`, `CAR_EVENTS`, `EVENT_WORDS`, từ điển mục 8.5f và skill 4. Chạy `npx tsx src/engine/car.test.ts`.
- Tường, đồ treo trong phòng phải nhạt và mờ hơn nhân vật. Không vẽ món nào có dáng giống người đứng.
- Mã viết `snake_case` tiếng Anh, có tiền tố, tả vật chứ không tả truyện: `item_black_umbrella`, không phải `item_minh_umbrella`.
- Món phát sáng đặt trong cảnh: thêm mã vào `LIGHT_SOURCES` trong `style.ts` để viền sáng của nhân vật quay về phía nó.
- **Không cần vẽ bản cũ** trong `graphics/`. Đó là phong cách `artStyle: "classic"` chỉ để mở phim cũ.
- Mục 7 của `GEMINI_DIRECTOR_ASSETS_03.md` (danh sách asset bản cũ) tự cập nhật khi `npm run build`. Không sửa tay phần giữa hai mốc `ban-cu`. Vẽ lại một món đang có trong danh sách đó thì bỏ câu khuyên dùng món thay thế cho nó, nếu có.
- `geminiDirector.ts` có danh sách mã rút gọn cho nút đạo diễn trong công cụ. Muốn nút đó dùng được món mới thì thêm vào đó, không bắt buộc.
- Repo có thể đang có thay đổi chưa commit. Chỉ thêm phần của mình, đừng định dạng lại file, đừng hoàn tác phần khác.

---

## 5. VẼ CÔNG TRÌNH VÀ ĐẠO CỤ CẢNH

**Hệ toạ độ:** đơn vị px, gốc `(0,0)` là **giữa đáy, chạm đất**. Đi lên là y âm. Món treo thì gốc là điểm treo hoặc tâm vật. Món đặt trên bàn thì đáy vẫn ở y = 0, JSON tự nâng lên.

**Thước tỉ lệ:** người lớn cao **260**. Cửa đi 300 đến 340, bệ cửa sổ cách đất 100, mặt bàn 75, mặt ghế 60 đến 66, xe máy cao 135 dài 235, nhà một tầng cao 260 đến 330 rộng 360 đến 460, cây lớn 480 đến 580, đạo cụ nhỏ 30 đến 110. Đạo cụ nhỏ phóng to hơn đời thật khoảng 1,3 lần. Sửa món cũ thì giữ nguyên kích thước cũ.

**Các bước**
1. Viết ra một câu: "Nhận ra nó nhờ ...". Đó là nét phải phóng đại.
2. Vẽ khối chính bằng một `path` tô `INK`.
3. Đẩy chi tiết ra **mép**: gờ mái, chốt, ống khói, tay cầm nhô ra khỏi khối. Chi tiết nằm trọn trong lòng khối đen là vô hình.
4. Khoét khoảng trống. Vật là khối đặc (thùng, tủ, tường) thì tô mặt bằng `INK_SOFT`, rồi đặt khung, gân, bản lề bằng `INK` lên trên, bề rộng nét từ 4 trở lên.
5. Thêm nhiều nhất một điểm nhấn, nếu món đó cần.

Tối đa khoảng 14 hình con. Nét rời mảnh hơn 2,4 sẽ biến mất khi máy ở xa.

**Mẫu 1, đồ hở:**
```tsx
structure_wooden_stool: () => (
  <path fill={INK} d="M-30,-66H30V-58H-30ZM-26,-60L-34,0H-28L-20,-60ZM26,-60L34,0H28L20,-60ZM-26,-28H26V-23H-26Z" />
),
```
**Mẫu 2, khối đặc có một đèn:**
```tsx
structure_guard_booth: () => (
  <>
    <path fill={INK_SOFT} d="M-78,0V-236H78V0Z" />
    <path fill={INK} d="M-104,-232L-92,-256H96L108,-232ZM-84,-236H-70V0H-84ZM70,-236H84V0H70ZM-84,-112H84V-100H-84ZM-60,-256V-292H-54V-256Z" />
    <circle cx="0" cy="-160" r="120" fill="url(#sil-glow)" opacity="0.6" />
    <path fill={LAMP} d="M-56,-206H56V-116H-56Z" />
    <path fill={INK} d="M-3,-206H3V-116H-3Z" />
  </>
),
```
Hàm vẽ công trình và đạo cụ là `(t, height) => ...`; `height` là khoảng cách từ gốc xuống đất, chỉ cần cho đồ treo có dây hoặc chùm đèn.

**Đạo cụ cảnh không được engine viền sáng.** Vì vậy đường bao phải tự rõ trên nền tối, và đừng dùng chi tiết mảnh.

---

## 6. VẼ NHÂN VẬT VÀ MỌI THỨ TRÊN NGƯỜI

### 6.1. Ba điều phải nhớ
- **Không có mặt.** Người xem nhận ra nhân vật theo thứ tự: dáng người, mũ hoặc tóc, đồ mang theo, trang phục, màu nhận dạng. Cảm xúc nằm ở tư thế.
- **Hai góc nhìn.** Nhân vật có `view: "side"` (nhìn nghiêng, mặt quay sang phải) và `view: "back"` (quay lưng). Mũ, tóc, đồ trên vai phải vẽ **cả hai**, thiếu một là món đó biến mất khi nhân vật quay lưng.
- **Chỉ đường bao là thấy được.** Cổ áo, cúc, túi áo, hoa văn đều vô hình. Hai trang phục chỉ khác hoạ tiết là một trang phục.

### 6.2. Hệ toạ độ khung xương
Người lớn cao **560 đơn vị** (engine tự thu về 260px). Gốc là mặt đất giữa hai chân, lên là y âm, mặt nhìn về +x. Engine tự lật khi quay trái.

| Mốc (đứng thẳng) | Nam lớn | Nữ lớn | Người già còng |
| :--- | :--- | :--- | :--- |
| Tâm đầu | 42, -528 | 30, -535 | 118, -482 |
| Vai | 18, -448 | 10, -449 | 60, -427 |
| Hông | 0, -283 | 0, -283 | 0, -283 |
| Bàn tay buông | 40, -276 | 32, -284 | 82, -255 |
| Bàn tay khi `pose_holding` | 123, -365 | 111, -370 | 164, -342 |

Nhìn từ sau lưng (nam lớn): tâm đầu `2, -517`, đỉnh vai `y = -463`, vai rộng từ `-58` đến `58`, hông `y = -290`. Trong `BackFigure` dùng biến `w` (nửa vai) và `top` (đỉnh vai) thay cho số, để vừa mọi dáng người.

### 6.3. Trang phục: một dòng trong `WARDROBE`
Không vẽ path. Khai báo dáng vải, engine tự khoác lên mọi tư thế.

| Trường | Ý nghĩa | Mức hay dùng |
| :--- | :--- | :--- |
| `sleeve` | bề rộng ống tay | 1,05 ôm; 1,2 sơ mi; 1,4 áo khoác, bà ba; 1,8 đến 2 áo choàng, áo thụng |
| `shortSleeve` | tay ngắn tới khuỷu | `true` hoặc bỏ |
| `legs` | ống quần | `"trousers"`, `"wide"`, `"shorts"`, `"bare"` |
| `body` | độ phồng thân | 0,96 ôm; 1,1 thường; 1,2 áo khoác; 1,3 đến 1,4 áo dày, áo choàng |
| `hem` | vạt dài quá hông | 10 bỏ trong quần; 20 sơ mi; 44 bà ba; 58 rất dài |
| `skirt` | tà, váy, vạt áo dài phủ chân, theo tỉ lệ chân | 0 không có; 0,4 tới đùi; 0,6 tới gối; 0,86 tới cổ chân; 1 chạm đất |
| `skirtFlare` | độ xoè của tà | 4 thẳng; 16 vừa; 30 đến 46 xoè rộng |
| `cap` | mũ lưỡi trai đi kèm | `true` hoặc bỏ |
| `hood` | mũ trùm liền áo. **Tô đen thì trông y như tóc bob của nữ**, chỉ dùng cho áo choàng dài chạm đất | hầu như luôn bỏ. Áo mưa thì kèm nón, mũ hoặc ô |
| `tattered` | gấu rách. **Chỉ thấy khi `skirt` lớn hơn 0** | `true` hoặc bỏ |
| `bareFeet` | chân trần | `true` hoặc bỏ |
| `scarf` | khăn cổ sẵn màu | hầu như luôn bỏ, để dành cho màu nhận dạng |

Khác bộ có sẵn ở ít nhất **hai** trường nhìn thấy được (`skirt`, `skirtFlare`, `legs`, `shortSleeve`, `sleeve` lệch từ 0,4 trở lên). Không làm được thì đừng tạo mã mới: dùng bộ cũ với mũ hoặc túi khác. Khởi đầu từ `shirt` (hiện đại) hoặc `baba` (truyền thống):
```ts
outfit_long_raincoat: { ...shirt, sleeve: 1.7, body: 1.3, hem: 40, skirt: 0.62, skirtFlare: 34 },
```
Tên trang phục có `ba_ba`, `ao_dai`, `blouse`, `apron` thì người già mặc nó tự búi tóc.

### 6.4. Đồ đội đầu: một `case` trong `HeadGear`
Gốc `(0,0)` là **tâm đầu**, hình tự xoay theo đầu. Đầu trần: x từ -40 đến 41, đỉnh tóc y = -50, trán y = -20, mắt y = -3, gáy x = -40. Quay lưng: x từ -39 đến 41, đỉnh y = -54.

- Mảnh phụ (đuôi khăn, quai, chỏm) phải **chồng lên** khối chính ít nhất 8 đơn vị. Chỉ chạm mép là khi dựng ra thấy nó rời ra, bay cạnh đầu.
- Lòng mũ phải trùm ra ngoài tóc: đỉnh từ y = -56 trở lên trên, hai bên từ x = -44 đến 44. Nhỏ hơn thì tóc lòi ra.
- Vành trước không thấp hơn y = -4 kẻo che mất mũi, là chỗ duy nhất cho biết đang nhìn hướng nào.
- Tô `fill={tint}` để mũ mang được màu nhận dạng, rồi thêm mã vào `TINTABLE_HATS`.
- Hình đối xứng trái phải thì dùng chung cho hai góc. Có lưỡi trai, quai, đuôi thì viết `back ? "..." : "..."`; từ sau lưng không thấy lưỡi trai.
```tsx
case "head_bucket_hat":
  return <path d="M-70,-4C-60,-22 -50,-32 -44,-36C-44,-58 -28,-68 0,-68C28,-68 44,-58 44,-36C50,-32 62,-22 72,-6C40,-16 -38,-14 -70,-4Z" fill={tint} />;
```

### 6.5. Đồ trên vai, trên lưng: hai chỗ
**Chỗ 1, nhìn nghiêng**, một `case` trong `ShoulderGear`. Có sẵn `s` (vai) và `hip` (hông). Vẽ quanh `(0,0)` rồi `translate` tới mốc. Sau lưng là **-x**. Lưng ở khoảng x = `s.x - 50`, nên món đeo lưng phải nhô tới x = `s.x - 90` trở ra mới thấy. Khi cúi, vật phải nghiêng theo thân: chép phép xoay của `shoulder_firewood_bundle` hoặc nối từ `s` tới `hip` bằng `ribbon()`.
**Chỗ 2, quay lưng**, một dòng ở cuối `BackFigure`, dùng `w` và `top`. Ở góc này người và đồ cùng màu mực nên rất dễ dính làm một, trông như người gù:
- Món nằm **trong** lòng lưng (ba lô, gùi): tô `bagColor ?? INK_SOFT`, chừa hai bên cho thấy vai và tay (rộng tối đa `w * 0.8` mỗi bên), rồi thêm một hai nét `INK` cho nắp, ngăn. Đừng cho trùm lên vai.
- Món nhô **ra ngoài** thân (bao, túi hông, cuốc, đòn gánh): tô `bagColor ?? INK`, cho nhô quá `w + 20`.

Chỗ 1 tô `tint ?? INK`. Nhập thêm `INK_SOFT` từ `./style` nếu file chưa có. Rồi thêm mã vào `TINTABLE_BAGS`.
```tsx
// ShoulderGear
case "shoulder_backpack":
  return <path transform={`translate(${s.x - 64},${s.y + 62}) rotate(${((Math.atan2(s.x - hip.x, hip.y - s.y) * 180) / Math.PI).toFixed(1)})`} d="M30,-72C0,-86 -34,-78 -44,-52C-54,-20 -54,30 -46,62C-30,76 8,76 30,68Z" fill={tint ?? INK} />;
// BackFigure
{actor.shoulderItem === "shoulder_backpack" && (
  <>
    <path d={`M${-w * 0.5},${top + 6}C${-w * 0.3},${top - 12} ${w * 0.3},${top - 12} ${w * 0.5},${top + 6}C${w * 0.78},${top + 20} ${w * 0.8},${top + 110} ${w * 0.76},${top + 152}C${w * 0.4},${top + 164} ${-w * 0.4},${top + 164} ${-w * 0.76},${top + 152}C${-w * 0.8},${top + 110} ${-w * 0.78},${top + 20} ${-w * 0.5},${top + 6}Z`} fill={bagColor ?? INK_SOFT} />
    <path d={`M${-w * 0.8},${top + 56}H${w * 0.8}V${top + 63}H${-w * 0.8}ZM${-w * 0.42},${top + 92}H${w * 0.42}V${top + 98}H${-w * 0.42}Z`} fill={INK} />
  </>
)}
```

### 6.6. Đồ cầm tay: một mục trong `NATIVE`
Gốc `(0,0)` là **lòng bàn tay**, cùng đơn vị khung xương, bàn tay dài 33. Vật phải đi qua gốc, nếu không trông như đang bay.

- `follow: true`: xoay theo cẳng tay, +x là hướng ngón tay. Cho đồ chĩa tới: đèn pin, dao, cờ lê.
- `follow: false`: luôn thẳng đứng. Cho đồ xách (vẽ xuống dưới, y dương), đồ giơ (vẽ lên trên, y âm), giấy tờ.
- Đẩy vật ra trước (x từ 10 đến 30) để không dính vào bụng. Phóng to 1,3 đến 1,5 lần: điện thoại cao 52, sổ 70, rìu dài 220.
- Vật che trên đầu (ô, lá chuối): mép dưới phải cao hơn y = -230, thấp hơn là đè lên đầu người cầm.
- Cán, quai dày từ 5 đơn vị trở lên (`r` từ 2,6).
```tsx
item_black_umbrella: {
  follow: false,
  draw: () => (
    <g transform="rotate(6)">
      <path fill={INK} d={ribbon([[0, 40, 4], [0, -140, 4], [0, -358, 3]])} />
      <path fill={INK} transform="translate(0,-46)" d="M-170,-196C-150,-262 -80,-300 0,-304C80,-300 150,-262 170,-196C142,-212 114,-212 88,-198C60,-214 28,-214 0,-200C-28,-214 -60,-214 -88,-198C-114,-212 -142,-212 -170,-196Z" />
    </g>
  ),
},
```

### 6.7. Tóc
Tóc đi theo `face`. Thêm tên kiểu vào `HairStyle`, thêm `{ side, back }` vào `HAIR` (gốc là tâm đầu như mũ), rồi gán `face` trong `HAIR_BY_FACE`. Tóc phải phủ từ trán (32, -20) qua đỉnh (0, -50) tới gáy (-40, 10). Dấu nhận dạng (búi, đuôi, bím) phải **nhô ra khỏi đầu** ít nhất 18. Tóc dài thêm tên vào mảng `["long", "drape", "ponytail", "braid"]` để buông thẳng khi cúi đầu.

### 6.8. Dáng người: một dòng trong `BODY_PROFILES`
`stature` chiều cao (0,64 trẻ nhỏ; 0,8 thiếu niên; 1 người lớn; 1,16 khổng lồ). `girth` bề ngang (0,6 gầy trơ xương; 0,84 nữ; 1 nam; 1,42 lực lưỡng). `belly` bụng (0 đến 18). `hunch` còng (0 đến 0,8). `headScale` cỡ đầu (trẻ em 1,2 đến 1,42, người lớn quanh 1). `neck` cổ. `armLength` tay (người thường 0,94 đến 1,04, trên 1,1 chỉ dành cho ma quỷ). Khác dáng có sẵn ở ít nhất hai trường, mỗi trường từ 0,15 trở lên.

### 6.9. Tư thế: một `case` trong `getPoseTargets`
Chỉ khai báo **đích đến**. Gối, khuỷu, cột sống tự tính, bàn chân tự chạm đất.

| Trường | Ý nghĩa |
| :--- | :--- |
| `hipX`, `hipH` | hông lệch trước sau; hông cao bao nhiêu so với đất: 283 đứng, 252 khuỵu, 158 quỳ, 146 ngồi ghế, 112 ngồi xổm, 42 nằm |
| `lean` | thân nghiêng tới trước, độ: 0 thẳng, 15 cúi nhẹ, 60 cúi gập, -90 nằm ngửa |
| `nod` | đầu cúi thêm so với thân; số âm là ngẩng |
| `handF`, `handB` | bàn tay trước, sau, **tính từ vai**: `[tới trước, xuống dưới]`. Buông là `[22, 172]`. Xa nhất 180 |
| `footF`, `footB` | `[x, độ cao gót, góc xoay bàn chân]`, tính từ mặt đất. Chạm đất thì độ cao 0, góc 0. Quỳ: `[-110, 14, 82]` |

- Khoảng cách từ hông tới cổ chân (cao 24) không quá 262, từ vai tới tay không quá 180. Quá là khớp duỗi đơ và không tới đích.
- Giữ thăng bằng: tâm đầu nằm trong khoảng hai bàn chân, lệch tối đa 60. Cúi sâu thì đẩy `hipX` ra sau (số âm).
- Hai tay, hai chân lệch nhau ít nhất 15, nếu không sẽ dính thành một.
- Nhịp thở: `breathe` nhân 2 đến 5 vào tay hoặc `lean`. Không để tư thế đứng im tuyệt đối.
- Tay nên tách khỏi thân: `handF` có x từ 60 trở lên, hoặc âm hẳn ra sau.
- Trải `...STAND` rồi sửa phần khác. Quên `case` thì nhân vật đứng thẳng mà **không báo lỗi**.
```ts
case "pose_picking_up":
  return { hipX: -52, hipH: 214, lean: 62, nod: -14, handF: [60, 168 + breathe * 2], handB: [16, 120], footF: [34, 0, 0], footB: [-34, 0, 0] };
```
Tư thế trên không thì thêm vào `isAirPose` (`placementRules.ts`) và `UNGROUNDED` (`SilhouetteCharacter.tsx`). Tư thế hai người (ôm, cõng) còn phải khớp khoảng cách trong `pairPoses.ts`. Tư thế di chuyển mới thì tính bước chân từ `ctx.distance` như hàm `walk`, `run`, để chân không trượt.

### 6.10. Đồ gắn chân (xe lăn, xiềng, nạng)
Loại này chưa có bảng vẽ riêng. Vẽ trong `LegItemRenderer` (`graphics/BodySocketItems.tsx`), đơn vị **px sân khấu** (người cao 260, không phải 560), gốc là mặt đất giữa hai chân, tô đặc `#090C10`. Engine tự đưa qua bộ lọc mực. Vẫn theo sáu luật ở mục 1.

---

## 7. NGHIỆM THU (bắt buộc, theo thứ tự)

1. **Máy kiểm**, chạy ở thư mục gốc với mọi mã vừa thêm:
   ```powershell
   node .agents/skills/asset-management/scripts/check-asset.mjs structure_abc item_xyz
   ```
   Nó kiểm đủ file chưa, có màu lạ hay kỹ thuật bị cấm không, đo kích thước, chạm đất, đồ có dính tay không, quay lưng có mất không, trang phục có trùng bộ cũ không. Sửa hết `LỖI`. Với `NHẮC` thì nhìn lại hình rồi quyết.
2. **Build:** `npm run build` phải kết thúc với `exit code 0`.
3. **Nhìn hình thật:** `npm run dev`, mở `/asset-gallery.html`. Thẻ: `structure`, `detail`, `held`, `head`, `shoulder`, `leg`, `costume`, `face`, `base`, `pose`, `accent`. Lọc: `?tab=head&id=bucket_hat`. Thu nhỏ: thêm `&nho=0.25`. Đổi trời: `&sky=dim_indoor_night`. Tên màu cam là món chưa vẽ riêng. Trả lời bốn câu:
   - Thu còn 25% có còn gọi đúng tên không?
   - Có lỗ thủng, mảng lem, khớp gãy hay chỗ nào đang bay không?
   - Nhân vật quay lưng và khi đi, ngồi, cúi có còn đúng không?
   - Đặt cạnh món có sẵn có lạc tông, quá nhiều nét hoặc quá sáng không?
4. Không xem được hình thì nói thẳng là chưa xem, và nhờ người dùng chụp bảng soi gửi lại. Không tự nhận là đẹp.

**Lỗi hay gặp**

| Thấy | Do | Sửa |
| :--- | :--- | :--- |
| Quay lưng trông như người gù | Ba lô cùng màu mực, trùm lên vai | Tô `INK_SOFT`, thu vào trong lưng |
| Vật chỉ là hình chữ nhật đen | Chi tiết nằm trọn trong lòng khối | Đưa chi tiết ra mép, mặt lớn tô `INK_SOFT` |
| Có lỗ thủng giữa hình | Nối `ribbon` với `blob` hoặc path | Tách thành hai `<path>` |
| Nhân vật mới trông như nhân vật cũ | Chỉ đổi trang phục | Đổi dáng người, mũ, tóc hoặc túi |
| Tà áo mất khi ngồi | Engine ẩn tà lúc không đứng, đúng thiết kế | Không cần sửa |
| Mã có trong JSON mà bị thay món khác | Thiếu mảng `VALID_*` | Thêm vào `layoutRouter.ts` |
| Tư thế mới vẫn đứng thẳng | Thiếu `case` trong `getPoseTargets` | Thêm `case` |
