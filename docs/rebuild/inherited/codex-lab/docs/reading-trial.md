# Thử bố cục player trên điện thoại

**Trạng thái** Chưa thử với người đọc. Chủ dự án chọn dáng ngồi nhỏ cạnh nút viên thuốc, đổi sang dáng nghỉ khi pause và ẩn nhân vật khi thu gọn. Đây là mặc định của lab.

| Bố cục | Cách mở | Kiểm chứng bằng Chrome |
|---|---|---|
| Dáng ngồi | `/listening/?player=seated` | Có thể bật và dừng bằng touch, đọc tới link cuối và Back về Archive. |
| Chân dung | `/listening/?player=portrait` | Cùng thao tác và đường đi. Chỉ đổi crop ảnh ở mobile. |

Với static preview, bỏ tiền tố `/listening` khỏi hai URL. Hai phiên bản có cùng bài, lựa chọn audio, palette và nhãn nút. Ảnh và tọa độ hit target ở [visual](evidence/visual/) và [capture.json](evidence/capture.json).

## Protocol cho 5 người

1. Dùng điện thoại thật với viewport khoảng 360–430 CSS px. Mỗi người thử hai bố cục, xen kẽ bố cục thử trước. Mở tab sạch, âm thanh tắt. Dùng hai đường vào bài qua Archive hoặc Projects và đảo phân công để giảm hiệu ứng nhớ bài.
2. Giao nhiệm vụ bằng câu nói trung tính. Mở bài về Window Manager, đọc qua đoạn code đầu, bật nhạc, dừng nhạc khi đang ở giữa bài, đọc dòng cuối rồi quay lại. Không giới thiệu player trước.
3. Ghi thời gian từ lúc giao nhiệm vụ đến lúc tìm đúng bài, dừng nhạc không cần gợi ý, cuộn ngang code, thao tác nhầm và dòng cuối có đọc được hay không. Ghi màn hình kèm đồng ý hoặc chỉ ghi số liệu.
4. Một bố cục đạt khi ít nhất 4/5 người tìm bài trong 5 giây, ít nhất 4/5 người dừng nhạc mà không cần gợi ý và cả 5 người đọc được dòng cuối. Hỏi người đọc cảm thấy nhân vật ở đâu gây xao nhãng sau khi thử xong cả hai.
5. Ghi kết quả riêng từng biến thể và dữ liệu quan sát trước khi quyết định giữ mặc định. Thời gian Playwright trong lab chỉ phản ánh thao tác tự động.

| Người | Thứ tự | Tìm bài trong 5 s | Pause không gợi ý | Dòng cuối | Quan sát |
|---|---|---|---|---|---|
| Chưa có buổi thử | | | | | |
