# Cách cất kịch bản và JSON

- Kịch bản mới luôn lưu vào `kich-ban/<ten-phim>/`, mỗi tập một file `tap-1.txt`, `tap-2.txt`...
- JSON của phim đó luôn lưu vào `json/<ten-phim>/`, ví dụ `tap-1-raccord.json` (nhân vật, bối cảnh) và `tap-1-canh.json` (các cảnh), `tap-1-asset-thieu.json` (hình còn thiếu, để vẽ thêm).
- File `tap-*.txt` chỉ chứa lời sẽ được đọc lên. Ghi chú, nhân vật, lời giải để trong `00-tong-quan.md`.
- Chỉ tạo JSON khi kịch bản đã được duyệt.

## Danh sách phim

| Thư mục | Tên phim | Kịch bản | JSON |
| --- | --- | --- | --- |
| `chu-ky-nguoi-chet` | Chữ ký của người đã chết (5 tập) | Bản 2, tự chấm 82/100, chờ duyệt | Tập 1 xong (114 cảnh). Tập 2 đến 5 chưa làm |
