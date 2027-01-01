# Công cụ làm phim hoạt hình bóng đen

Dán kịch bản đã chia cảnh (JSON do Gemini viết) vào, công cụ dựng thành phim 2D bóng đen viền sáng, có giọng đọc, nhạc, tiếng động, phụ đề, rồi xuất ra MP4. Mọi việc chạy trên máy, trong trình duyệt Chrome hoặc Edge.

## Chạy công cụ

```bash
npm install     # chỉ cần lần đầu
npm run dev     # rồi mở địa chỉ hiện ra trong trình duyệt
```

## Làm một phim

1. Dán các file trong `skill/` vào Gemini theo thứ tự: tìm đề tài và dò đụng hàng (kèm `node scripts/do-kenh.mjs`), viết kịch bản, chấm kịch bản, bóc tách nhân vật và bối cảnh, đạo diễn chia cảnh.
2. Trong công cụ, đi lần lượt bảy bước: Nạp phim, Nhân vật, Xem phim, Sửa cảnh, Ảnh bìa, Intro, Xuất phim.

## Thư mục

| Thư mục | Bên trong |
| --- | --- |
| `src/components` | Các màn hình |
| `src/engine` | Dựng hình, đọc và sửa JSON, giọng đọc, âm thanh, xuất phim, kèm bài kiểm tra `*.test.ts` |
| `skill` | Hướng dẫn cho Gemini |
| `director_assets` | Danh sách bối cảnh, đồ vật, nhân vật để Gemini chọn |
| `public/sfx` | Nhạc nền và tiếng động |
| `scripts` | Lệnh tạo âm thanh và cập nhật danh sách asset |
| `kich-ban` | Kịch bản. Mỗi phim một thư mục con, xem `kich-ban/DOC-TRUOC.md` |
| `json` | JSON chia cảnh, đặt tên trùng với kịch bản |
| `raccord_exports` | Nhân vật và bối cảnh đang dùng |
| `kho-phim` | Phim đang làm: cảnh, giọng đọc, video. Không đưa lên GitHub, nên nhớ tự sao lưu |

## Cho người sửa mã

- `npm run build` kiểm tra kiểu và đóng gói.
- `npx tsx src/engine/<tên>.test.ts` chạy một bài kiểm tra.
- Mở `/asset-gallery.html` khi đang chạy `npm run dev` để xem mọi asset trên một bảng.
- Muốn thêm hoặc sửa asset thì đọc `GEMINI.md` trước.
