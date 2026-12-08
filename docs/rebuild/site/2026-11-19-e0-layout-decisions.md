# E0: quyết định bố cục (kết quả)

> **Sửa 2026-11-19 (sau feedback của bạn):** E0 coi lớp trắng nghiêng là phần **cố định** của nền; điều đó **sai**. Ở game, mảng trắng (và các mảng khác) có hình riêng cho từng màn và sinh ra bằng chuyển động. Biên đạo đúng nằm ở `hero/2026-11-19-p3r-shape-choreography.md` và `prototypes/motion-storyboard.html`. Những gì vẫn đúng từ E0: số đo chữ Barlow Condensed, công thức khớp chữ, kiểu hàng được chọn (cạnh hồng, bóng cứng), tấm nội dung gần đặc, và thẻ tiêu đề đọc được. Những gì **không còn đúng**: vị trí cố định của lớp trắng và các phép kiểm tra phụ thuộc vào nó (mục "Sáu vấn đề" số 1, 2 và 6 trong phần liên quan tới lớp trắng).

Ngày: 2026-11-19. Bản dựng: `prototypes/section-wireframes.html` (1440×810 và 390×844). Bộ kiểm tra: `prototypes/run-checks.sh` (**119 phép kiểm tra, 119 qua**).

## Số đo chữ thật

Đo bằng canvas `measureText` trong Chrome với **Barlow Condensed in nghiêng, đậm 900**, đơn vị em (nhân với cỡ chữ để ra pixel). Wireframe cũ dùng font dự phòng rộng hơn khoảng 1,4 lần, nên các tràn mép trước đó bị phóng đại, nhưng lỗi thật vẫn có.

| Nhãn | JOURNAL | PROJECTS | PORTFOLIO | LOUNGE | ARCHIVE | CONTACT | MINH THUAN | POST |
|---|---|---|---|---|---|---|---|---|
| Bề rộng (em) | 3,33 | 3,69 | 3,92 | 2,77 | 3,09 | 3,29 | 4,39 | 1,87 |

Công thức khớp chữ vào chỗ trống: `cỡ chữ = min(cỡ tối đa, bề rộng khả dụng / bề rộng em)`.

## Sáu vấn đề và quyết định

| # | Vấn đề | Quyết định | Số cụ thể |
|---|---|---|---|
| 1 | Mục chọn màu trắng chìm vào lớp trắng trên mobile | Hàng chọn = thanh trắng + chữ đen + **cạnh hồng 6 px bên trái + bóng cứng navy 3 px**, tách rõ cả trên lớp trắng lẫn trên nước. Tấm nội dung dùng màu navy **gần đặc (alpha 0,96)** thay vì 0,72 (nền bán trong suốt trên lớp trắng làm chữ ngả xám, kém tương phản) | Menu mobile nằm hẳn phía nước: `x > mép lớp trắng(y) + 8` |
| 2 | Tiêu đề dài (PORTFOLIO, PROJECTS) đè nội dung | **Tiêu đề hai phần**: (a) chữ nền khổng lồ trang trí (`aria-hidden`, màu mực alpha 0,10, 260 px desktop / 150 px mobile, **bị cắt mép có chủ ý** như EQUIP/SYSTEM trong game) và (b) **thẻ tiêu đề đọc được**: nền mực, chữ trắng, đọc rõ trên cả trắng lẫn nước, cỡ khớp theo công thức | Thẻ: tối đa 72 px / khả dụng 360 px (desktop), 52 px / 300 px (mobile); PORTFOLIO desktop rộng 340 px |
| 3 | Tên dọc `MINH THUAN` trên Home desktop chạm nút | Tên dọc có **cột riêng** (viết dọc, 120 px, cao khoảng 527 px); nút tiện ích dời sang phải cột | Cột x 14–134, y 120–647; hộp đếm bài x 40–270, y 34–104; nút tiện ích bắt đầu x 150 |
| 4 | Tên dọc và poster chồng nhau trên Home mobile | Cột tên và poster tách nhau | Tên x 6–70, y 300–568; poster x 76–226, y 60–230 |
| 5 | Độ lệch cascade desktop không vừa mobile | Giữ độ lệch **theo em** (0, 0,9, 0,25, 1,3, 0,55, 1,6), co cỡ chữ cho vừa vùng chứa | Desktop 64 px (chọn 74 px), vùng x 850–1380; mobile 34 px (chọn 42 px), bắt đầu x 142; mọi từ nằm trong khung |
| 6 | Hộp đếm bài và vùng nhân vật chưa có thứ tự | **Thứ tự lớp (dưới lên):** nước, lớp trắng, chữ nền khổng lồ, mảng chéo, nhân vật, hạt (shard, confetti), tấm nội dung, chữ, tấm HUD và hộp đếm bài. **Chỉ hộp đếm bài được đè vùng nhân vật** (nó nằm trên đầu nhân vật như hộp ví tiền ở game) | Kiểm tra: ngoài hộp đếm bài, không phần tử nào chạm vùng nhân vật |

## Bộ kiểm tra tự động (119 phép)

Chạy bằng `prototypes/run-checks.sh` (Chrome headless, cần mạng cho Google Fonts). Mỗi khung kiểm: tên dọc, hộp đếm, nút tiện ích, menu, HUD, mô tả và nút tròn không chạm nhau; mọi từ menu nằm trong vùng và (trên mobile) ở phía nước của lớp trắng; thẻ tiêu đề nằm trong khung và không chạm nội dung hay vùng nhân vật; không khối nội dung nào chạm vùng nhân vật, HUD, nút tròn hay nhau; nội dung desktop bắt đầu bên phải mép lớp trắng; tấm nội dung đặc (alpha ≥ 0,9); font Barlow đã tải.

**Kiểm chứng âm:** làm hỏng bố cục có chủ ý thì kiểm tra đỏ đúng chỗ (tên dọc đè hộp đếm, menu mobile đè lớp trắng, poster đè cột tên). Khi dựng, bộ kiểm tra còn bắt được lỗi thật của mình: menu desktop tràn mép phải (CONTACT tới x = 1421), menu mobile tràn khung (409 px trên 390 px) và hai lỗi ở chính phép đo (đo cái hộp thay vì đo chữ; đọc sai thuộc tính). Quan sát bằng mắt còn thấy thêm hai lỗi mà kiểm tra hình học chưa có: thẻ tiêu đề đè vùng nhân vật ở Portfolio, Lounge, Contact và tấm bán trong suốt ngả xám. Cả hai đã thêm vào bộ kiểm tra và qua sau khi sửa.

## Giới hạn

- Wireframe chỉ là cấu trúc và độ chồng lấn, chưa phải thiết kế cuối. Chưa có shader nước, hạt, chuyển động.
- Nhãn mới thử tiếng Anh. Tiếng Việt có dấu (cao hơn) chưa thử trong các từ menu.
- Từ menu trên mobile cao khoảng 34 px, **dưới 44 px**; bản thật phải thêm vùng chạm đệm (padding) để đạt 44 px mà không đổi hình.
- Cần mạng để tải Barlow Condensed khi chạy kiểm tra.
- Chưa đo trên trình duyệt thật bằng nhiều kích thước giữa 390 và 1440.
