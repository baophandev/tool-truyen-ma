# QUY TẮC PHÁT TRIỂN DỰ ÁN (PROJECT RULES & GUIDELINES)

## 1. NGUYÊN TẮC BẮT BUỘC KHI THÊM HOẶC CHỈNH SỬA ASSET
Mỗi khi thêm mới hoặc chỉnh sửa bất kỳ asset nào (Công trình, Đạo cụ cảnh, Khung cơ thể nhân vật, Trang phục, Tóc, Mũ, Túi, Tư thế, Đồ vật cầm tay), **BẮT BUỘC PHẢI THỰC HIỆN CẬP NHẬT ĐỒNG THỜI VÀO CÁC TỆP SAU**:

1. **`director_assets/GEMINI_DIRECTOR_ASSETS_XX.md`** *(BẮT BUỘC)*:
   - Toàn bộ tài liệu asset cho LLM Director được đặt cùng thư mục `director_assets/` và đánh số thứ tự (`GEMINI_DIRECTOR_ASSETS_01.md`, `GEMINI_DIRECTOR_ASSETS_02.md`, ...).
   - **Không nhồi thêm vào file cũ** khi file đã dài: luôn ghi các asset mới vào file số thứ tự mới nhất (hoặc tạo file số thứ tự kế tiếp, ví dụ `GEMINI_DIRECTOR_ASSETS_03.md`), kèm đầy đủ: ID chuẩn, Tên tiếng Việt, Vai trò ngữ nghĩa và Slot cho phép để Gemini Web đọc trọn vẹn không bị cắt bớt.
   - Giữ `GEMINI_DIRECTOR_ASSETS.md` ở thư mục gốc đồng bộ chỉ mục (hoặc cập nhật khi cần).
2. **`src/engine/types.ts`**: Khai báo Union Type / Enum tương ứng.
3. **`src/engine/silhouette/`** *(phong cách mặc định, bắt buộc)*: Vẽ asset dạng bóng đen theo mục 5 và 6 của Skill `asset-management`. Nhân vật dùng khung xương trong `skeleton.ts`, trang phục trong `wardrobe.ts`, công trình và đạo cụ trong `SilhouetteAssets.tsx`, nền ngoài trời trong `SilhouetteWorld.tsx`, phòng trong nhà trong `Scenery.tsx`, luồng sáng và bóng đổ trong `SetLight.tsx`.
   **`src/engine/graphics/`** *(bản cũ, `artStyle: "classic"`)*: Dựng hình bằng procedural SVG JSX thuần code (100% pure code, không dùng ảnh PNG/JPG ngoài).
4. **`src/engine/placementRules.ts`**: Định nghĩa quy tắc vùng cho phép (`allowedSlots`) và lý do ngữ nghĩa.
5. **`src/engine/layoutRouter.ts`**: Đưa vào mảng `VALID_*` tương ứng và cập nhật hàm `validateDirectorScript` để script chứa asset mới hợp lệ.
6. **`src/components/assetOptions.ts`**: Bổ sung lựa chọn vào dropdown của Studio để người dùng chọn và kéo thả được.
7. **`public/asset_manifest.json`**: Cập nhật từ điển JSON cho máy.

**Trước khi vẽ hoặc sửa asset, BẮT BUỘC đọc hết Skill** (bảng màu, hệ toạ độ, mẫu code cho đồ vật và nhân vật, file phải sửa theo từng loại). Vẽ xong phải chạy `node .agents/skills/asset-management/scripts/check-asset.mjs <mã>` và sửa hết mục LỖI: [`.agents/skills/asset-management/SKILL.md`](.agents/skills/asset-management/SKILL.md).

---

## 2. QUY CHUẨN KỸ THUẬT GRAPHICS & LAYOUT
- **ViewBox cố định:** `1920 x 1080` (16:9).
- **Trục mặt đất chuẩn:** `Y = 800px`. Điểm neo tiếp đất là `[bottom-center]` (`[0, 0]` trên Ground Line `Y = 800px`).
- **Hand Socket chuẩn:** Đồ vật cầm tay neo tại cán cầm `[0, 0]` (tâm lòng bàn tay của nhân vật), đồng bộ chuyển động và hướng nhìn (`facing: left | right`).
- **Phong cách đồ họa:** Bóng đen viền sáng trên nền sương nhiều lớp. Màu lấy từ `src/engine/silhouette/style.ts`, không gõ mã màu mới vào asset. Mỗi asset tối đa một điểm nhấn màu, mỗi cảnh một nguồn sáng chính. Cảm xúc diễn bằng dáng, không bằng mặt.
- **Soi asset:** Chạy `npm run dev` rồi mở `/asset-gallery.html` để xem mọi tư thế, trang phục, công trình, đạo cụ trên cùng một bảng.
- **Nghiệm thu:** Luôn chạy `npm run build` (`tsc -b && vite build`) đảm bảo `exit code 0` trước khi hoàn tất công việc.

