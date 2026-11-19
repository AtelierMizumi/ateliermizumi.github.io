# E5: chuyển cảnh (blot khi vào; hai giọt khi về ĐÃ BỎ)

> **2026-11-20:** theo yêu cầu của bạn, hiệu ứng hai giọt đã gỡ. Quay về dùng chuyển mặc định của trình duyệt. Các đoạn nói về hai giọt dưới đây là lịch sử.

Ngày: 2026-11-20. Làm sớm hơn lộ trình theo yêu cầu của bạn. Mã trong `site-next/` (chưa commit).

## Cơ chế (khớp với phân tích của bạn về frame game)

- Dùng View Transitions của trình duyệt qua Astro `ClientRouter`. **Màn đích đã được render sẵn trong ảnh chụp "mới"**; mình chỉ chọn lộ bao nhiêu của nó. Không có mảng nào tự bay vào riêng.
- **Vào sâu hơn:** một **blot nước đặc** (không tròn đều: một hình tròn cộng các hài bậc 2, 3 và 5, nên viền gợn) mọc từ vùng đầu nhân vật (22% rộng, 24% cao), phủ hết khung trong 520 ms, vận tốc ease-in-out. Là `clip-path: polygon` 72 điểm, 28 keyframe, nội suy mượt.
- **Quay về cấp cha:** **hai giọt tròn**, giọt nhỏ ở dưới trái (24%, 80%) và giọt lớn hơn ở trên phải (74%, 22%), giọt trên phải mọc sớm hơn 30 ms và kết thúc lớn hơn. Là mặt nạ radial với bán kính là thuộc tính CSS đã đăng ký (`@property --d1`, `--d2`), ease-in-out, hòa vào nhau phủ hết khung trong khoảng 560 ms.
- Nút Esc, Backspace, nút "Về" và **nút Back của trình duyệt** đều đi qua hướng "về" (hai giọt).
- **Giảm chuyển động:** không áp dụng hiệu ứng tùy chỉnh (dùng mờ dần mặc định của trình duyệt).
- **Xem chậm:** mở trang chủ với `?slow=0.25` để chạy mọi chuyển cảnh chậm 4 lần (nhớ theo phiên).

## Màn đích hiện chỉ là màn mẫu

Mỗi mục có một màn mẫu chỉ gồm nền, hình lớn đặc trưng và chữ nền (mô phỏng storyboard): Journal (nền navy, bảng danh sách), Projects (mảng xám, dải trắng, hai vạch đen), Portfolio (vòng tròn trắng), Lounge (nền tối, dải trắng đáy), Archive (nền trắng, đĩa navy; vẫn là danh sách bài thật), Contact (tấm chéo cao). Nội dung thật của từng mục thuộc lát E7. `/archives/` giữ nguyên nội dung và URL.

## Những lỗi mình tìm ra và sửa trong lúc làm

- **Enter không mở mục đang chọn** khi mới vào trang (chưa có link nào được focus). Lỗi từ E1, người dùng bàn phím sẽ gặp ngay.
- **Animation `fill: both` của lần chuyển trước vẫn sống** trên pseudo-element và đè lên lần sau (chiều về hiện blot thay vì hai giọt). Giờ hủy khi kết thúc.
- **Astro ghi đè `style` của `<html>` khi swap**, làm các biến tọa độ giọt bị xóa, mặt nạ thành `none`. Giờ đặt sau bước swap.
- **Khởi tạo menu hai lần** (một lần ngay khi tải, một lần từ `astro:page-load`) làm hiệu ứng nhịp đập chạy chồng; và `createNavigator` không gỡ listener hover/focus khi `destroy()`. Giờ chỉ khởi tạo qua `astro:page-load` và thay link bằng bản sao khi khởi tạo lại trên cùng DOM.
- Test "blot không phải hình tròn" ban đầu **vẫn qua với hình tròn bị bóp méo thành elip**; đã đổi sang đo hài bậc 3 và 5, kiểm chứng âm đỏ đúng.

## Kiểm chứng

- Chụp từng frame 33 ms bằng cách dừng animation của `::view-transition-new(root)` rồi tua (`scripts/capture-transition.mjs`); bảng cục bộ ở `~/Projects/_archive/e5/sheet_forward.jpg` và `sheet_back.jpg`.
- 16 test Playwright (10 của E1 và 6 của E5: blot có gợn và phủ kín bốn góc, hai giọt với giọt trên phải lớn hơn và mọc trước và phủ kín, không còn animation tồn đọng, nút Back, giảm chuyển động, mọi mục tới được màn và Esc về) cộng 18 test vitest. Kiểm chứng âm đỏ cho: không hủy animation cũ, blot hình tròn, giọt sai kích cỡ.

## Giới hạn

- Hình học blot và hai giọt là ước lượng từ các frame bạn chụp, chưa đo pixel. Easing ease-in-out là theo nhận xét của bạn, chưa đo.
- Điểm mọc của blot cố định ở "vùng đầu nhân vật" cho mọi mục (nhân vật chưa có).
- **Chưa làm** trong E5: mảng quét khi đổi màn con hoặc thành viên (ví dụ dự án kế tiếp), và việc menu mở đè lên trang hiện tại.
- Mới thử trong Chrome 158 (cả hai nơi: không đầu và Chrome thật của bạn qua trang test). Trình duyệt không hỗ trợ View Transitions sẽ dùng chuyển cảnh dự phòng của Astro.
