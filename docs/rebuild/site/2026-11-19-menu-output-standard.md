# Chuẩn đầu ra của menu

Ngày: 2026-11-19. Trạng thái: **bản đề xuất để bạn duyệt**. Mục đích: một thước đo rõ ràng để menu "không thiếu sót so với game gốc", và một ổ cắm (socket) để bạn tự rig, animate và cắm nhân vật vào sau bằng tay.

## 1. Phân chia việc

Lần rig trước của mình chưa đạt chất lượng, nên mình **không** làm rigging, pose hay animate nhân vật. Hai bên chia như sau:

| Việc | Ai làm |
|---|---|
| Menu, chữ, con trỏ, danh sách, tab, khung chỉ dẫn, các màn con | Mình |
| Thế giới nước, hạt, shard, confetti, chữ nền khổng lồ, mảng chéo | Mình |
| Sáu công thức cảnh (nền, màu, đạo cụ gốc, hạt, vùng nhân vật, chế độ nhân vật) | Mình |
| Loading đồng hồ, chuyển cảnh (blot, vòng tròn, trượt), menu mở đè lên trang | Mình |
| Âm thanh giao diện (tổng hợp), màn SYSTEM, các trang nội dung | Mình |
| Stage, sự kiện, vùng nhân vật, **ổ cắm** cho nhân vật (mục 4) | Mình |
| Nhân vật giả (hình nộm) để kiểm tra bố cục và nhịp khi chưa có model | Mình |
| **Model, rig, pose, animation clip, ảnh poster của nhân vật** | **Bạn, bằng tay** |

"Sinh ra rồi chỉnh sửa sau" nghĩa là mọi tham số (nhịp, màu, công thức cảnh, vùng nhân vật) nằm trong dữ liệu có bảng chỉnh trực tiếp (giống bảng trượt `ambient` trong ảnh mục tiêu), để bạn chỉnh lại sau khi có model mà không phải viết lại mã.

## 2. Số đo thời gian từ video gốc

Phương pháp: `ffmpeg` giải mã video tham chiếu (bản cục bộ **854×480 ở 30 fps**, không phải 720p60 như tài liệu trước ghi), đo độ lệch trung bình giữa các frame liên tiếp rồi gom các đợt chuyển động. Độ phân giải thời gian là **±33 ms**. Biên độ này gồm cả nền và camera chuyển động chậm nên đây là **ước lượng thô**; con số chính xác hơn cần video 60 fps.

| Sự kiện (đối chiếu với frame đã xem) | Đo được | Dùng làm mục tiêu |
|---|---|---|
| Menu mở từ thế giới game (t≈2,3) | khoảng 330–470 ms | 350–470 ms |
| Màn con hiện ra (t≈4,2 và 4,4) | khoảng 370 ms | 350–400 ms |
| Đổi mục chọn trong menu (các đợt ngắn quanh t≈8,4) | khoảng 70–140 ms mỗi nhịp | ≤ 200 ms (lò xo khoảng 100 ms đã biết từ mã tham chiếu) |
| Blot cắt vào mục kế (t≈14,3 đến 14,8) | khoảng 500 ms | 450–550 ms |
| Nội dung mục kế hiện trong blot rồi mở ra (t≈15,7 đến 16,0) | khoảng 270 ms | 250–300 ms |

Phần chưa đo được: nhịp lò xo khi đổi mục (chỉ biết nằm trong 1 đến 5 frame), độ trễ giữa phím bấm và phản hồi, và thời gian các lần trượt ngang. Mình sẽ đo lại khi có video 60 fps hoặc quay lại đúng đoạn đó.

## 3. Danh sách tương đương với game gốc (parity checklist)

Cột "Trạng thái": ○ chưa làm. "Thích nghi" nghĩa là cố ý khác vì dùng nội dung của mình hoặc vì lý do bản quyền. Mục nào chưa ✔ và chưa có lý do thích nghi thì chưa đạt chuẩn.

### Menu gốc
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 1 | Chữ menu khổng lồ nghiêng, mỗi dòng có góc, độ lệch và thứ tự chồng riêng, chồng ~32 px | E1 | ○ |
| 2 | Ba sắc cyan cho mục chưa chọn | E1 | ○ |
| 3 | Mục chọn: phóng to theo lò xo (~100 ms), chuyển đen | E1 | ○ |
| 4 | Con trỏ hai tam giác (trắng và hồng), tam giác hồng đập nhịp ~750 ms | E1 | ○ |
| 5 | Bản sao chữ đỏ bị che trong tam giác (không phải sọc đỏ) | E1 | ○ |
| 6 | Gợn sóng (ripple) và lấp lánh (shimmer) trên chữ | E1 | ○ |
| 7 | Tên dọc khổng lồ bị cắt ở mép trái | E1 | ○ |
| 8 | Hộp ngữ cảnh góc trên trái (ví tiền; của mình là đếm bài) | E1 | Thích nghi |
| 9 | Khung chỉ dẫn góc dưới phải: dòng "Command" và câu hỏi "Guide", cùng nút Confirm/Back | E1 | ○ |
| 10 | Nút điều khiển hiện đúng thiết bị đang dùng | E1 | ○ |
| 11 | 9 mục của game, 6 mục của mình | E1 | Thích nghi |

### Thế giới nước
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 12 | Nền là cảnh hiện tại đã gradient-map (đường nét vẫn thấp thoáng) | E2, E5 | ○ |
| 13 | Biến dạng như cờ vẫy | E2 | ○ |
| 14 | Hai lớp caustics (dải cyan treo từ mặt nước kèm giọt, mảng sáng dạng sọc) | E2 | ○ |
| 15 | Gradient độ sâu hai lớp (đậm rồi nhạt) | E2 | ○ |
| 16 | Bong bóng | E2 | ○ |
| 17 | Mảnh vỡ hồng, đỏ, xanh trôi trước nhân vật; confetti | E2 | ○ |
| 18 | "Bóng ma" sáng lệch phía sau nhân vật (không phải bóng tối) | E2, ổ cắm | ○ |

### Màn con
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 19 | Bốn lớp: chữ nền khổng lồ của mục, mảng chéo lớn, tấm nội dung xanh đậm, chữ và số nổi | E7 | ○ |
| 20 | Thanh chọn trắng chữ đen (đôi khi viền đỏ) trong mọi danh sách | E1, E7 | ○ |
| 21 | Tab "◁ L … R ▷" kèm chấm trang | E7 | ○ |
| 22 | Số khổng lồ làm điểm nhấn | E7 | ○ |
| 23 | Chế độ Calendar: vòng tròn trắng, số lớn (Archive) | E7 | Thích nghi |
| 24 | Chế độ chân dung manga xám, màu đại diện, lá bài, số hạng (Projects, Contact) | E7 | Thích nghi |
| 25 | Chế độ System: chữ đen khổng lồ, đĩa xanh đậm, số xám (màn SYSTEM) | E8 | Thích nghi |
| 26 | Màu vàng chỉ xuất hiện ở Calendar | E7 | ○ |

### Mảng hình và biên đạo (bổ sung sau phân tích 30 fps, `hero/2026-11-19-p3r-shape-choreography.md`)
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 40 | Mỗi màn có mặt phẳng tiền cảnh **riêng** (hình, hướng quét, thời điểm), có màn không có; không có lớp trắng cố định | E4, E7 | ○ |
| 41 | Mở menu: vệt cyan chảy từ trên xuống, nhân vật rơi vào, chữ menu hiện lần lượt (~0,6 s) | E3 | ○ |
| 42 | **Blot nước đặc** (viền gợn, không tròn đều) mọc từ vùng đầu nhân vật; **màn mới đã render sẵn bên trong** ở vị trí cuối cùng; blot chỉ lộ ra (~0,25 đến 0,5 s, ease-in-out) | E5 | ○ |
| 43 | ~~Quay về cấp cha: **hai giọt tròn** (nhỏ ở dưới trái, lớn hơn ở trên phải), bên trong là màn cha đã render sẵn, ease-in-out, hòa vào nhau phủ hết khung~~ **ĐÃ BỎ 2026-11-20 theo yêu cầu** | E5 | — |
| 44 | Sọc trắng-đen quét ngang từ trái, co thành mảng xám và dải trắng; chân dung hiện sau (~0,75 s theo tầng) | E7 (Projects) | ○ |
| 45 | Vòng tròn trắng mọc từ vùng đầu rồi nằm sau nhân vật, chữ nền bẻ cong theo vòng | E7 (Portfolio) | ○ |
| 46 | Dải trắng ngang trồi lên từ đáy, chữ nền xám tràn mép | E7 (Lounge) | ○ |
| 47 | Nền trắng tràn vào, đĩa navy khổng lồ mọc, chữ đen bẻ cong theo mép đĩa | E7 (Archive) | ○ |
| 48 | Tấm chéo cao trượt vào sau nhân vật, chữ nền xoay dọc theo mép; thẻ rơi vào | E7 (Contact) | ○ |
| 49 | Mảng navy chéo **quét từ ngoài khung vào** khi đổi màn con hoặc thành viên (~0,25 s) | E5, E7 | ○ |
| 51 | Một mảng mở rộng **không lộ quá 3 cạnh và không lộ nguyên đa giác** ở bất kỳ thời điểm nào | E5, E7 | Kiểm tra tự động |
| 52 | Chữ cong **bám sát viền** hình nó đi theo (cùng tâm, bán kính = hình + 4 px); chữ nghiêng xoay đúng góc cạnh | E7 | Kiểm tra tự động |
| 53 | Hình tròn chỉ cho các mảng vốn tròn; vào sâu hơn dùng blot | E5 | ○ |
| 50 | Tầng hóa: vật mang trước, nội dung sau, mảng, chữ nền, chân dung; mỗi tầng trễ ~0,05 đến 0,15 s | E4, E5 | ○ |

### Nhân vật (phần của bạn, mình chỉ giữ chỗ)
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 27 | Ba chế độ: to cắt cận, nhỏ rơi ở mép, bóng ma khi cần đọc | E4, ổ cắm | Chỗ giữ sẵn |
| 28 | Mỗi mục một pose, góc máy và đạo cụ | bạn làm | Bạn làm |
| 29 | Vật liệu phẳng, phần tối tan vào nước, mép Fresnel | ổ cắm | Đặc tả ở mục 4 |

### Chuyển cảnh và mở màn
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 30 | Menu mở đè lên thế giới đang chạy | E5 | ○ |
| 31 | Blot cắt, nội dung mục kế hiện bên trong blot rồi mở rộng | E5 | ○ |
| 32 | Hai vòng tròn mở rộng khi thoát | E5 | ○ |
| 33 | Trượt ngang giữa các thành viên cùng mục | E5 | ○ |
| 34 | Loading đồng hồ: kim quét tới giờ thật, kim giây thành tia quét | E3 | ○ |
| 35 | Bong bóng nổi lên khi quay về menu sau lần quét | E3 | ○ |
| 36 | Dải trắng chéo khi menu gốc vào lại | E5 | ○ |

### Chuyển động và âm thanh
| # | Phần tử | Lát | Trạng thái |
|---|---|---|---|
| 37 | Mọi thứ luôn có chuyển động nhẹ (caustics, bong bóng, hạt) | E2 | ○ |
| 38 | Phản hồi hình ảnh ≤ 100 ms sau mọi thao tác | E1 | ○ |
| 39 | Âm thanh: tick, bloop, thud, nhịp kim, bong bóng nổ (tổng hợp, không dùng âm gốc) | E6 | Thích nghi |

### Cố ý khác (bản quyền và nội dung)
Không dùng nhân vật, logo, font Atlus, nhạc hay âm thanh của game; chữ dùng Barlow Condensed và Be Vietnam Pro; đạo cụ trong các cảnh là hình gốc; nội dung menu là của mình.

## 4. Ổ cắm cho nhân vật (đặc tả để bạn rig theo)

Các con số ngân sách ở đây là **đề xuất, cần bạn xác nhận**.

### 4.1 Mình cung cấp
- **Stage:** một WebGL stage duy nhất được giữ nguyên qua mọi trang (đã chứng minh ở spike).
- **Sự kiện:** `menu:select {index}`, `menu:confirm {index}`, `menu:back {index}`, `page:enter {type}`, `hero:ready`.
- **Công thức cảnh dạng dữ liệu:** mỗi cảnh khai báo `characterMode` (`closeup`, `smallFall`, `ghost`), khung nhân vật (hộp chuẩn hóa theo khung hình), thứ tự lớp, tham số bóng ma, màu nhấn.
- **Thứ tự lớp:** nước → mảng sau → **nhân vật** → chữ → hạt và UI.
- **Vật liệu chuẩn:** không đèn (unlit); vùng trong suốt của texture để lộ nước phía sau (lấy mẫu nền theo UV màn hình); mép làm hòa vào nền bằng Fresnel; bóng ma sáng lệch phía sau (mục 3, #18 và #29).
- **Hình nộm** để kiểm tra bố cục và nhịp khi chưa có model.
- **Bảng chỉnh trực tiếp** (dev-only) cho khung, tỉ lệ, góc nghiêng, mức bóng ma của từng cảnh, có nút sao chép cấu hình.

### 4.2 Bạn cung cấp
| Hạng mục | Quy ước đề xuất |
|---|---|
| Model | glTF hoặc VRM, humanoid, xương chuẩn; art gốc hoặc có giấy phép rõ |
| Texture | phẳng 3 giá trị (trắng, một cyan, đen) và vùng alpha để lộ nước, đúng cách tiếp cận ở `2026-11-18-p3r-menu-teardown.md` §6 |
| Clip animation | đặt tên theo cảnh: `idle_<scene>`, `enter_<scene>`, `exit_<scene>`; scene gồm `journal`, `projects`, `portfolio`, `lounge`, `archive`, `contact` |
| Poster tĩnh | một ảnh WebP cho mỗi cảnh, dùng cho mobile, máy yếu và reduced-motion |
| Ngân sách | file model ≤ 6 MB, một lần vẽ (draw call) cho nhân vật tối đa khoảng 20, tải sau LCP; số này sẽ chốt sau khi đo trên máy |
| Giấy phép | ghi nguồn và giấy phép trong tệp đi kèm; không Atlus, không Azur Lane |

### 4.3 Khi bạn cắm model vào
Mình không cần viết lại gì: model thay hình nộm, bạn mở bảng chỉnh, kéo khung từng cảnh cho vừa, sao chép cấu hình vào dữ liệu công thức cảnh.

## 5. Cổng chuẩn đầu ra

Menu đạt chuẩn khi tất cả những điều sau đúng. Đây là cổng trước E9 (cutover), và có cổng nhỏ cho từng lát.

1. Mọi dòng ở mục 3 là ✔ hoặc "Thích nghi" kèm lý do, hoặc "Bạn làm".
2. Các thời gian ở mục 2 nằm trong khoảng mục tiêu, đo bằng video quay chậm của bản dựng.
3. Bạn xem video bản dựng cạnh ảnh mục tiêu và video gốc, và không chỉ ra chỗ nào "thiếu so với game".
4. Hình nộm trông không làm hỏng trang, và nhân vật thật cắm vào mà không cần sửa mã.
5. Ràng buộc kỹ thuật ở phụ lục của `2026-11-19-roadmap-for-approval.md` vẫn đạt.

## 6. Chưa chắc

- Nhịp lò xo chính xác, độ trễ phản hồi, thời gian trượt ngang: chưa đo.
- Ngân sách model và số draw call: cần bạn xác nhận và cần đo thực tế.
- "Không thiếu sót so với game gốc" nhưng game gốc có thêm nhiều thứ ngoài menu (chiến đấu, v.v.); mình hiểu phạm vi là **menu và các màn con của nó**, không phải toàn bộ game.
