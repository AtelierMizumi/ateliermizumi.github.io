# SFX cue mapping (UI action → cue)

Source of truth: `src/scripts/procedural-fx.ts` (synth, clean-room). Default: SFX **on**, volume 0.7.
Cột **Game gốc** phân biệt cue đã xác nhận trong footage P3R, cue chỉ có trong bank, và thao tác riêng của site. Dùng làm tham chiếu cho synth clean-room; không đưa audio game vào site.

| Thao tác UI | Cue hiện tại | Nơi gọi | Synth hiện tại | Game gốc / cách áp dụng cho site |
|---|---|---|---|---|
| Rê/di chuyển con trỏ giữa các hàng submenu | `cursor` | `submenu.ts:58` | triangle 1175→1319Hz, 60ms | **Đã xác nhận: Sys_Cursor (#0).** Phát khi lựa chọn thực sự đổi. Ví dụ f5654.63 (NCC 0,4154). Clip 600 ms, phần năng lượng nổi bật 0–100 ms; đỉnh phổ cục bộ ~875 Hz, không phải nốt cố định. Không lặp khi con trỏ ở cùng hàng. |
| Xác nhận mục submenu | `confirm` | `submenu.ts:82` | sine 659→988Hz, 240ms (+octave) | **Tương đương: ok_1 (#1)** khi xác nhận hợp lệ để mở màn/hộp chọn. Ví dụ Skill: âm f252.40, hình bắt đầu f253. Clip 1.000 ms, nổi bật 0–300 ms; phổ sáng/nhiều thành phần, đỉnh cục bộ ~1.375 Hz. Không dùng cho hover hoặc input không được xử lý. |
| Rê/chọn mục menu chính | `select` | `menu.ts:93` | triangle 587→880Hz, 140ms | **Dùng cùng họ Sys_Cursor (#0)** khi hover/focus thực sự đổi mục highlight. Footage xác nhận tiếng đổi lựa chọn, không xác nhận hover kiểu web. Tách đổi highlight khỏi xác nhận điều hướng. |
| Xác nhận mục menu chính (vào scene) | `confirm` + `wipe` cùng lúc | `menu.ts:177-178` | confirm + noise sweep nước 300ms | **Vào submenu Camp: ok_1 (#1)**, đã khớp mẫu f252.40; chưa xác minh một tiếng noise wipe riêng. **Mở cả Camp từ gameplay** mới là camp_open (#3): âm f127.36 (NCC 0,7312), hình f138; clip stereo 1.094,5 ms, nổi bật 10–1.020 ms. Wipe scene của site không phải mở toàn bộ Camp. |
| Quay lại (menu / scene / transition back) | `back` | `menu.ts:193,202`, `transitions.ts:171`, `smart-nav.ts:34`, `SceneFrame.astro:107` | triangle 494→294Hz, 130ms | **Thoát submenu: cancel (#2)**, âm f499.36 trước khi hình về root f501. Clip 300 ms, nổi bật 20–210 ms, đỉnh cục bộ ~1.825 Hz. **Thoát cả Camp:** bank có camp_close (#4), clip stereo 866,7 ms, nổi bật 20–490 ms; chưa xác minh trong đoạn footage. Không dùng camp_close cho Back thường. |
| Chọn/điều hướng bằng smart-nav | `select` | `smart-nav.ts:42` | như trên | **Riêng của site**, không có cue 1:1. Đổi highlight → cursor; thật sự chuyển đi → confirm; thật sự quay lại → cancel. Không phát nếu chỉ rê qua link mà trạng thái không đổi. |
| Bật/tắt SFX, đổi tuỳ chọn ở /config | `select` / `confirm` | `config.astro:137-152`, `menu.ts:47` | như trên | Bank có **Sys_Configue_Switch (#28)**, clip 128,7 ms, nổi bật 0–110 ms, đỉnh cục bộ ~2.175 Hz. Tham chiếu cho đổi giá trị/toggle; chưa xác minh thao tác bật/tắt SFX cụ thể trong footage. Di chuyển hàng vẫn là cursor. Khi đã tắt SFX, không ép phát âm xem trước. |
| Click track nhạc (mp3) | `mp3Click` | định nghĩa có, **không có chỗ gọi** (player cũ đã bị gỡ) | square 920→440Hz | không áp dụng |
| Đổi layout | `layoutSwitch` | định nghĩa có (nhánh `else`), **không có chỗ gọi** | triangle 523→784Hz | không áp dụng |

## Phát hiện
- `mp3Click` và `layoutSwitch` là cue chết, nên xoá hoặc gán lại.
- `select` dùng cho cả di chuyển lẫn xác nhận nhỏ, nên không phân biệt được như game (di chuyển ≠ xác nhận).
- Menu chính dùng `select` để di chuyển còn submenu dùng `cursor`, nên hai nơi nghe khác nhau cho cùng một thao tác.
- Chưa có cue cho: mở/đóng submenu, đổi bộ lọc series, lỗi/không hợp lệ, loading/Dark Hour.

## Các thao tác chưa có hàng

| Thao tác | Tham chiếu P3R | Quy tắc cho site |
|---|---|---|
| Mở / đóng submenu | ok_1 / cancel; cue theo thao tác đã được chấp nhận, không đợi animation xong | Một nơi xử lý cho chuột/bàn phím/nút Back, không phát confirm nếu điều hướng bị từ chối. |
| Đổi bộ lọc series | Tính năng riêng của site. page (#5) là tham chiếu cho đổi trang thật: f6837.76 và f7640.80. Clip 500 ms, nổi bật 30–180 ms, đỉnh cục bộ ~600 Hz. | Chỉ phát cue kiểu page khi bộ lọc thật sự đổi; đổi focus thì cursor; chọn lại cùng bộ lọc thì im. |
| Lỗi / không hợp lệ | Bank có error (#8), clip 100 ms, nổi bật 0–100 ms; chưa xác minh ví dụ trong clip. | Dành cho thao tác bị từ chối có phản hồi lỗi, không phát với phím vô nghĩa. |
| Loading Dark Hour | Màn loading riêng của site, không có đối chiếu 1:1. camp_open là cue khác. | Để im cho tới khi chốt thiết kế; nếu thêm thì phát một lần theo trạng thái loading thật. |
| Ngoại lệ từ game | persona_change (#16), clip 1.094,9 ms: khớp f1734.40 và f1826.32. | Không cần thêm vào site nếu không có hành vi tương ứng. Đừng chọn tiếng chỉ dựa vào tên phím. |

## Cách đo và giới hạn

- Nguồn: footage **4d6x1CIgLSc** (60 fps), mẫu WAV cục bộ từ bank CriWare system.acb. SHA-256 WAV khớp manifest trước khi đo. Không chép mẫu audio vào website.
- Tìm onset bằng tương quan chéo chuẩn hóa (NCC) trên audio footage sau lọc thông cao 800 Hz. Vào Skill khớp **0,8101**, thoát Skill **0,8001**. Các frame hình lấy từ timeline, không phải độ trễ bắt buộc cho UI web.
- “Clip” là độ dài cả tệp; “nổi bật” là từ khối RMS 10 ms đầu tới khối cuối còn trên ngưỡng −24 dB so với đỉnh cue. Có thể có đuôi hoặc khoảng lặng trong đó. Đỉnh phổ đo trên cửa sổ 40 ms quanh đoạn mạnh nhất: **không phải cao độ cảm nhận hoặc nốt**. Dùng đặc trưng ngắn/dài, sáng/tối và đường bao âm lượng để thử synth trước; nghe A/B rồi mới chốt pitch.
- “Bank có” không có nghĩa là trigger đã được xác nhận. Không gán MP3 hay đổi layout cho game khi không có thao tác tương đương.

## Bước tiếp

1. Dùng một cue cursor khi lựa chọn đổi (menu chính, submenu, smart-nav); confirm/cancel chỉ khi chuyển trạng thái hợp lệ. Giữ nguyên âm lượng mặc định của site.
2. Test: hover cùng mục không lặp; chuột/bàn phím có cùng cue khi đổi mục; mỗi confirm/back thành công phát đúng một lần; tắt SFX giữ im kể cả sau reload.
3. Chỉnh synth clean-room; giữ thao tác riêng của site im lặng nếu chưa có thiết kế, không gộp mọi thứ vào select và không import audio game.
