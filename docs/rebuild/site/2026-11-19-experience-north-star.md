# Kim chỉ nam trải nghiệm: một menu như Persona 3 Reload

Ngày: 2026-11-19. Trạng thái: **bản mình hiểu, chờ bạn sửa và duyệt**. Tài liệu này đứng trên mọi tài liệu kỹ thuật khác: khi có mâu thuẫn, trải nghiệm thắng.

## Một câu

Mở trang ra là bước vào một thế giới dưới nước màu xanh, nơi **menu chính là trải nghiệm**: chữ khổng lồ nghiêng chồng lên nhau, mỗi lựa chọn mở ra một cảnh riêng, mọi thao tác có phản hồi ngay, và luôn có cảm giác **có ai đó ở đó**. Blog, dự án, portfolio, âm nhạc là nội dung nằm trong trải nghiệm này, không phải ngược lại.

## Mình đã hiểu sai ở đâu

Tài liệu duyệt trước (`2026-11-19-roadmap-for-approval.md`) đặt mục tiêu bằng URL, LCP, test và cutover. Đó là điều kiện để site không hỏng, không phải thứ bạn muốn. Thứ bạn muốn là cảm giác khi nhìn và chạm vào nó. Các tiêu chí kỹ thuật vẫn giữ, nhưng chuyển thành **ràng buộc**, không còn là kết quả cuối.

## Những gì làm nên "cảm giác P3R" (lấy từ phân tích menu thật, `hero/2026-11-18-p3r-menu-teardown.md`)

Đây là danh sách "gần như mọi thứ" mà mình hiểu bạn muốn áp dụng. Mỗi mục là một yêu cầu về trải nghiệm.

### 1. Bố cục
- Nhân vật là trung tâm: cắt cận, nghiêng, tràn khỏi khung; phía sau là mảng trắng nghiêng với tên dọc.
- Menu là những dòng chữ **khổng lồ**, mỗi dòng có góc xoay, độ lệch và thứ tự chồng riêng, chồng lên nhau khoảng 32 px (như cascade đã chỉnh), ba sắc cyan cho mục chưa chọn.
- Mọi thứ nghiêng theo một hướng "/" (−9°).

### 2. Thế giới nước
- Nền là cảnh đã gradient-map về bảng màu xanh, có độ biến dạng như cờ vẫy, hai lớp caustics, lớp gradient độ sâu, bong bóng.
- Chữ menu có gợn sóng (ripple) và ánh lấp lánh (shimmer).
- Phần tối của nhân vật tan vào nước; phần sáng là cel 2 tông với bóng cứng có chủ ý, kèm "bóng ma" sáng lệch phía sau.

### 3. Con trỏ và chọn
- Mục được chọn phóng to theo lò xo (~100 ms, nảy), đổi sang **đen**, có con trỏ hai tam giác (trắng và hồng); đỏ chỉ xuất hiện như một **bản sao chữ bị che** bên trong tam giác, không phải sọc đỏ. Tam giác hồng đập nhịp (~750 ms).

### 4. Mỗi lựa chọn là một cảnh riêng
- Mỗi mục có pose, đạo cụ, góc máy và nền riêng (ví dụ Skill: lộn ngược cầm evoker; Item: rơi trong nước; Equip: nhỏ trong khung, đồ vật nổi; Quest: ngồi ghế, ghế rơi; Social Link: thẻ tarot rơi, hình chữ nhật trắng cắt ngang, confetti; Stats: mảnh gương).
- Chân dung phụ dùng chế độ render khác (manga xám), mỗi nhân vật một màu đại diện.

### 5. Chuyển cảnh
- Mỗi lần đổi mục là **một vật mang cả chuyển cảnh**: hai vòng tròn mở rộng, nét "blot cut" khi vào mục con, cây kim đồng hồ quét khi loading, bong bóng nổi khi quay về menu.

### 6. Sinh động liên tục ("juice")
- Mảnh vỡ hồng/đỏ/xanh trôi trước nhân vật, confetti, bong bóng, caustics luôn chuyển động chậm; phản hồi trong 50–100 ms; **âm thanh** tick/bloop (âm thanh là một phần lớn của menu gốc).

### 7. Có ai đó ở đó
- Nhân vật là lớp phủ thêm sau, nhưng mọi màn hình đều chừa chỗ và có cảm giác "có người" (chuyển động nhẹ, phản ứng với lựa chọn).

### 8. Điều khiển kiểu game
- Phím, chuột, chạm, tay cầm đều dùng được; nút Chọn/Mở/Về hiện đúng thiết bị đang dùng.

## Bổ sung từ video phân tích menu

Dòng thời gian và 12 điều mới (menu mở đè lên thế giới đang chạy, bốn lớp của mọi màn hình con, thanh chọn trắng chữ đen, tab L/R, khung chỉ dẫn dạng câu hỏi, số khổng lồ, Calendar/System/chân dung manga, ba chế độ nhân vật, blot hiện nội dung bên trong): `../hero/2026-11-19-p3r-menu-video-supplement.md`. Cách đưa vào trang: mục B2 của `2026-11-19-roadmap-for-approval.md`.

## Bảng so với bản kế hoạch hiện tại: chỗ nào đang kéo xa khỏi P3R

| Quyết định cũ của mình | Vấn đề | Đề xuất |
|---|---|---|
| **Q26**: dùng chung một shader nước, mỗi mục chỉ đổi tint/camera/độ sâu | Mất đúng điểm làm menu P3R đáng nhớ: mỗi mục là một **cảnh riêng** | Mỗi mục có "công thức cảnh" riêng: nền, đạo cụ, hạt trôi, góc khung, màu đại diện. Nhân vật thêm vào sau |
| **Q11/Q27 và quy tắc 10**: trang đọc "calm", nhân vật chỉ dock nhỏ | Dễ biến thành một blog Chirpy có trang chủ đẹp | Giữ vùng chữ thân bài dễ đọc, nhưng **toàn bộ khung trang** (tiêu đề nghiêng, nước, cursor, chuyển cảnh) vẫn mang ngôn ngữ P3R |
| **Q19**: chọn dự án chỉ đổi video preview | Yếu hơn "mỗi mục một cảnh" | Mỗi dự án có màu đại diện và khung riêng (như chân dung phụ của party) |
| **Q25**: âm thanh để sau | Âm thanh là một phần lớn của cảm giác menu gốc | Đưa vào lõi, tắt mặc định, bật bằng một nút, mỗi âm có phản hồi hình ảnh đi kèm |
| Tiêu chí nghiệm thu hiện tại toàn kỹ thuật | Không đo được "có giống P3R không" | Thêm tiêu chí trải nghiệm ở mục dưới |

## Tiêu chí nghiệm thu về trải nghiệm (đề xuất)

Đo bằng **ảnh chụp và video quay màn hình** đối chiếu với ảnh mục tiêu và các frame P3R phân tích, rồi bạn xem trực tiếp.

1. **3 giây đầu:** loading đồng hồ rồi menu hiện ra theo đúng nhịp đã thiết kế.
2. **Mỗi lần đổi mục chọn:** lò xo phóng to, chuyển đen, tam giác trượt, mảng đỏ bị che, hồng đập nhịp, tất cả trong ≤ 100 ms.
3. **6 mục = 6 cảnh khác nhau nhìn là nhận ra**, kể cả khi chưa có nhân vật (nền, đạo cụ, hạt, màu, khung).
4. **Chuyển cảnh** giữa Home và các mục chỉ dùng một vật mang chuyển cảnh, không có cross-fade.
5. **Luôn sống:** caustics, bong bóng, hạt trôi chuyển động liên tục, tạm dừng khi cần, dừng hẳn khi reduced-motion.
6. **Có chỗ cho nhân vật** ở mọi màn hình, và placeholder không làm trang trông hỏng.
7. **Bạn duyệt bằng mắt**: bản dựng chạy cạnh ảnh mục tiêu, không có chỗ nào khiến bạn nói "cái này không giống Persona".

Ràng buộc kỹ thuật giữ nguyên ở `2026-11-19-roadmap-for-approval.md` mục A2 (URL, feed, LCP, WebGL, truy cập, mobile, test, không lộ tài sản bên thứ ba).

## Hệ quả với lộ trình

Thứ tự việc nên đổi: làm **trải nghiệm menu** trước (Home + 6 cảnh + chuyển cảnh + hiệu ứng + âm thanh), rồi mới đổ nội dung vào. Phần nội dung (đọc bài, Projects, Portfolio, Lounge) mặc khung P3R từ đầu thay vì làm xong rồi "trang trí" sau. Hạ tầng đã làm (spike, S1) giữ nguyên.

## Giới hạn không đổi

- Không dùng nhân vật, logo, asset của Atlus hay Azur Lane trong repo public. Chỉ lấy **ngôn ngữ thiết kế**. Nhân vật là lớp thêm sau, dùng art gốc hoặc có giấy phép.
- Hiệu ứng nặng phải có đường lùi cho máy yếu và reduced-motion; trang vẫn dùng được khi không có nhân vật.
