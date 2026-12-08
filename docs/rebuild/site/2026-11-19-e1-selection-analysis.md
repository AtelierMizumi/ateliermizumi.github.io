# E1 phần A: cơ chế chọn của menu (điểm dừng để duyệt cảm giác)

Ngày: 2026-11-19. Phạm vi: **chỉ cơ chế chọn mục** trên trang chủ thật (`site-next/`). Chưa có nước, đồng hồ HUD, loading, chuyển cảnh, âm thanh. Làm dừng ở đây theo đề nghị của advisor: bạn đã sửa thiết kế hai lần, nên cần bạn duyệt cảm giác trước khi mình làm phần còn lại của E1.

## 1. Phân tích 30 fps của video gốc (đoạn Skill → Item, 9,38 đến 9,62 s)

Trích mọi frame ở 30 fps (cục bộ, không đưa vào repo), đọc theo thứ tự. [quan sát]

| Câu hỏi | Câu trả lời từ frame |
|---|---|
| Con trỏ có **di chuyển** từ mục cũ sang mục mới không? | **Không.** Frame 9,38 con trỏ ở SKILL; frame 9,42 con trỏ đã ở ITEM và SKILL trở về cyan **cùng một frame**. |
| Mảng trắng-hồng hành xử thế nào? | **Mọc tại mục mới**: ngắn ở 9,42, dài dần ở 9,45 và 9,48, đủ dài ở 9,52, rồi yên (khoảng 3 đến 4 frame, tức khoảng 100 đến 130 ms). Mũi nhọn kéo dài sang trái; mảng dẹt, cao khoảng một chữ ở đầu bên phải. |
| Vùng đỏ là gì? | **Phần chữ nằm trong mảng trắng.** Chữ được chọn màu đen; chỗ chữ nằm trong mảng thì đỏ, ngoài mảng vẫn đen (khớp với mã nguồn bản dựng lại: mảng đọc lớp chữ bên dưới và hiện đỏ ở chỗ chữ đen). |
| Từ bên cạnh có xê dịch không? | **Có**, vài phần trăm: SKILL nhích lên và các từ dưới nhích xuống khi từ được chọn to ra. |
| Từ chưa chọn có chuyển động (đổi màu, lấp lánh) không? | **Không thấy** trong chuỗi này; màu cyan giữ nguyên. Gợn sóng và lấp lánh (từ mã nguồn bản dựng lại) **chưa xác nhận được bằng frame**, nên mình chưa làm. |
| Có động tác chuẩn bị trước khi đổi không? | **Không**: trạng thái đổi ngay ở frame đầu. |
| Các từ có cùng một góc nghiêng? | **Không.** Mỗi từ một góc: SKILL khoảng −23°, ITEM −20°, EQUIP −12°, PERSONA −10°, STATS −12°, QUEST −5°; lệch ngang cũng khác nhau, chồng sát nhau. |

Các đoạn "quay về từ Calendar" (116,7 s) và "vào Item" (9,7 s) cũng đã xem: ở đó con trỏ đã nằm sẵn ở mục chọn ngay frame đầu, và mục chọn đổi cùng lúc với chuyển cảnh.

## 2. Đã dựng (trang thật, WAAPI để tua được từng frame)

- `site-next/src/pages/index.astro`, `src/data/menu.ts`, `src/styles/home.css`, `src/scripts/menu.ts`; dùng lại `createNavigator` của `atelier-ds` (phím mũi tên, W/S/J/K, Home/End, 1 đến 6, tay cầm, nút hiện đúng thiết bị).
- Con trỏ **không trượt**: mục cũ mất con trỏ ngay, mục mới bật con trỏ và mảng **mọc** (white 120 ms, pink trễ 20 ms), đồng thời từ chọn nảy lên (1 → 1,38 → 1,3 trong 130 ms), từ cũ co về 100 ms, các từ bên cạnh bị đẩy 140 ms. Mảng hồng đập nhịp (1,05 trong 100 ms, chu kỳ 750 ms) sau khi mọc xong.
- **Không có transition CSS** trong menu (design system mặc định có; nó làm màu chữ mờ dần thay vì đổi một frame).
- **Không có viền focus** (con trỏ chính là dấu focus, theo design formula 6.2).
- Mục chưa có trang (PROJECTS, LOUNGE): bấm Enter không chuyển trang, rung nhẹ và dòng hỏi đổi thành "Mục này sắp có". Mục có trang tạm: JOURNAL và ARCHIVE → `/archives/`; PORTFOLIO và CONTACT → `/about/` (đánh dấu tạm).
- Hộp đếm bài lấy số thật từ nội dung (14 bài); chưa ghi "dự án" vì chưa có dự án.

## 3. Bằng chứng so sánh (cục bộ, không commit)

`~/Projects/_archive/e1/stacked_cmp.jpg`: hàng trên là chuỗi 30 fps của game, hàng dưới là chuỗi của trang mình (dừng mọi animation rồi tua `currentTime` tới 16, 49, 82 ... ms bằng `scripts/capture-selection.mjs`). Ảnh toàn trang 1440×810: `~/Projects/_archive/e1/home1440.png`.

Còn khác game (nói thẳng): mảng của mình vẫn hơi to và dốc hơn của game; chữ được chọn của game có vẻ to hơn một chút; pha thời gian (frame nào là t = 0) không biết nên mình lấy tâm của khung 33 ms.

## 4. Một quyết định cần bạn (mình đề xuất, chưa chọn thay)

**Câu hỏi:** bản phân tích gốc nói mỗi từ có góc nghiêng, độ lệch và thứ tự chồng riêng (−25° đến +8°) và từ chưa chọn xoay vòng **ba sắc cyan** (`#16CFFB`, `#7DE6FD`, `#77FEFC`). Bản mình dựng trước đó dùng một khối nghiêng đều −9° và sáu màu tint đã chỉnh tương phản. Hiện trang đang dùng **góc riêng từng từ và ba sắc cyan của game**.

| | Sáu tint cũ | Ba cyan của game |
|---|---|---|
| Tương phản trên nước giữa (`#0B4DE0`) | 3,3 đến 4,6 | **3,6 đến 5,5** |
| Tương phản trên nước sáng (`#1A8CFF`) | 1,7 đến 2,3 | 1,8 đến 2,8 |
| Tương phản trên nước đậm (`#0A2BB0`) | 5,3 đến 6,9 | **5,7 đến 8,7** |

Cả hai đều chỉ đạt 3:1 cho chữ lớn ở nước giữa và đậm, nên menu phải nằm ở vùng nước giữa trở xuống (đúng quy tắc scrim của design formula).

➡️ **Đề xuất:** dùng **góc riêng từng từ và ba cyan của game** cho các từ menu (đúng game, tương phản không kém), và **giữ sáu tint làm màu nhấn của từng mục** khi vào mục đó (Q26). Bạn đồng ý, hay muốn giữ khối nghiêng đều −9° và sáu tint cho menu?

## 5. Ràng buộc đang kiểm (không phải cổng)

10 test Playwright: phím (mũi tên, w/s/j/k, Home/End, chữ số), hover chọn, chữ chọn đen và bản đỏ bị cắt theo mảng, mọi chuyển động ổn định trong 200 ms (trừ nhịp hồng), mục chưa có trang không chuyển trang, **khởi tạo lại 3 lần không chồng listener** (một lần bấm phím di chuyển đúng một bước; kiểm chứng âm: bỏ `destroy()` thì di chuyển 4 bước), chạm lần đầu chọn lần hai mở, giảm chuyển động không còn animation vô tận, và bố cục vừa khung ở 1440×810 và 390×844 với từng mục được chọn. Cộng 18 test vitest của S1 vẫn qua.

## 6. Chưa làm trong E1

Nước (E2), loading và đồng hồ (E3), blot và giọt chuyển cảnh (E5), âm thanh (E6), gợn sóng và lấp lánh chữ (chưa xác nhận bằng frame), phần "menu mở đè lên trang", font Barlow tự host (cần tải file, sẽ hỏi bạn khi tới lúc), kiểm trong Chrome thật bằng extension.

## 7. Vòng phản hồi 2 (2026-11-20): sắp xếp góc và khoảng cách

Bạn nhận xét: về UI giống, nhưng **sắp xếp góc độ khác**: ở game các dòng gần nhau hơn, và có dòng (ví dụ STATS) **nghiêng ngược chiều** các dòng khác; bên mình thì không. Mình đo lại từ frame 3,8 s và 117,2 s của video (854×480, tách pixel chữ cyan rồi lấy trục chính của từng cụm).

| Từ trong game | Góc đo được | Độ tin cậy |
|---|---|---|
| SKILL | khoảng −28° (nghiêng lên) | cao (hai phương pháp khớp nhau) |
| STATS | khoảng **+2°** (nghiêng ngược) | trung bình (nhất quán ở hai frame: +2,2 và +2,6) |
| SYSTEM | khoảng **+7°** (nghiêng ngược) | trung bình (nhất quán: +7,0 và +6,9) |
| ITEM, EQUIP, PERSONA, QUEST, SOCIAL LINK, CALENDAR | nghiêng lên khoảng −9° đến −22° | thấp (chữ chồng nhau nên sai số khoảng ±6°, hai frame cho số khác nhau) |

Lệch ngang giữa các dòng cũng **xen kẽ hai phía** (khoảng −0,5 đến +0,5 chiều cao chữ), không chỉ lệch về một phía như bản trước.

**Đã áp dụng** (đúng thứ tự cho sáu từ đầu của game): JOURNAL −27°, PROJECTS −15°, PORTFOLIO −20°, LOUNGE −16°, **ARCHIVE +3° (ngược chiều)**, CONTACT −10°; lệch ngang xen kẽ; tâm xoay chuyển từ góc dưới trái về giữa từ (xoay quanh góc làm các từ tách xa nhau, đó là một lý do "xa nhau hơn" game). Gán theo thứ tự là chọn của mình, bạn có thể đổi từ nào nghiêng ngược.

**Khác biệt không sửa được:** game dùng phông rộng hơn (Rodin), mình dùng Barlow Condensed hẹp và cao theo quyết định thiết kế; vì vậy tỉ lệ chữ so với khoảng cách dòng khác đi.

**Chưa khớp:** khoảng cách dòng của game vẫn sát hơn một chút; số đo góc của sáu từ giữa chỉ là ước lượng.

## 8. "Không thấy transition nào"

Mình kiểm tra: hệ thống của bạn (KDE, GTK, portal) đều **bật** animation, nên không phải mình tắt chuyển động vì giảm chuyển động. Trang có chạy 12 animation mỗi lần đổi mục chọn (đã kiểm trong Chrome không đầu). Nhưng **chuyển cảnh giữa các màn (blot, hai giọt) chưa được dựng**: chúng thuộc lát E5. Hiện chỉ có cơ chế chọn mục; bấm Enter thì chuyển trang ngay không có hiệu ứng. Chưa kiểm được trong Chrome thật của bạn vì extension chưa kết nối lại.

## 9. Vòng phản hồi 3 (2026-11-20): chữ LOUNGE cấn vào các chữ khác

Bạn chỉ ra LOUNGE chồng lên chữ khác khá nhiều. Mình đo thay vì chỉnh bằng mắt: `scripts/menu-overlap.mjs` tính giao của hai hình chữ nhật đã xoay (diện tích giao chia cho diện tích từ nhỏ hơn) cho mọi cặp kề nhau ở **cả sáu trạng thái chọn** (từ được chọn to 1,3 lần và đẩy từ bên cạnh).

| Cặp | Trước | Sau |
|---|---|---|
| JOURNAL / PROJECTS | 6% | 10% |
| PROJECTS / PORTFOLIO | 29% | 16% |
| **PORTFOLIO / LOUNGE** | **43%** | 16% |
| LOUNGE / ARCHIVE | 16% | 16% |
| ARCHIVE / CONTACT | 21% | 19% |

Cách sửa: dò tìm góc và độ lệch ngang quanh mẫu đo từ game, với giới hạn cứng 22% và phạt khi lệch xa góc đã đo; kết quả giữ nguyên nét "quạt" (−27°, −15°, −20°, −17°, **+2° ngược chiều**, −8°) và chỉ dịch độ lệch ngang (0,35; 0,55; 0,4; 0,86; 0,66; 0). Lần dò đầu cho chồng lấn thấp hơn (15%) nhưng làm các góc phẳng ra (PORTFOLIO còn −5°), nên mình đổi mục tiêu để giữ mẫu của game. Test Playwright mới giữ giới hạn 22% ở 1440×810 và 390×844 (kiểm chứng âm: đặt lại giá trị cũ thì test báo 43%).

Giới hạn: 22% là chọn của mình, chưa đo độ chồng lấn của chính game; hộp chữ nhật xoay là xấp xỉ của hình chữ thực.

## 10. Phát hiện về tay cầm (2026-11-20)

Một test chập chờn (khoảng 1 trong 6 lượt) hóa ra do **tay cầm thật trên máy**: trong lúc chạy test máy đang chạy P3R, có một tay cầm không dây và một tay cầm Xbox ảo của Steam đều báo nút A (nút 0) đang nhấn, và `createNavigator` coi đó là "xác nhận" nên trang tự mở mục đang chọn. Bằng chứng: chặn `getGamepads` thì 0 lỗi trong 60 lần, không chặn thì lỗi ngay. Hỗ trợ tay cầm hoạt động đúng thiết kế.

Hệ quả cho sản phẩm: (1) trang chỉ chấp nhận thiết bị có ánh xạ `standard` (chuột gaming và thiết bị HID lạ thường báo ánh xạ rỗng, nút của chúng không được phép mở mục); (2) test chặn Gamepad API mặc định để không phụ thuộc thiết bị của người chạy, và có hai test tay cầm giả lập (ánh xạ chuẩn: D-pad xuống và A hoạt động, nút hiện đúng bộ Xbox; ánh xạ rỗng: bị bỏ qua, kiểm chứng âm đỏ khi bỏ bộ lọc). Sửa gốc nên nằm ở `atelier-ds` `createNavigator` (chưa làm vì đó là repo khác).
