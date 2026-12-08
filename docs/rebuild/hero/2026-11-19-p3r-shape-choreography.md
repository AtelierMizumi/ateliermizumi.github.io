# Biên đạo mảng hình của menu P3R (phân tích 30 fps)

> **Sửa lần 2 (2026-11-19, theo các frame bạn chụp):** mục 6 ở cuối sửa hai chỗ mình hiểu sai ở bảng chuyển động (mục 3): mảng trắng **không tự quét vào** sau blot, mà **đã nằm sẵn bên trong blot**; và chuyển cảnh quay về cấp cha là **hai giọt tròn**, không phải một blot.

Ngày: 2026-11-19. Nguồn: video tham chiếu cục bộ `menu.webm` (854×480, 30 fps), trích các đoạn chuyển cảnh ở 6–15 fps rồi xem từng frame. Frame chỉ lưu cục bộ, không đưa vào repo. Bổ sung và **sửa** `2026-11-19-p3r-menu-video-supplement.md`: bản đó vẫn đúng ở nhiều chỗ nhưng mình đã hiểu sai vai trò của "mảng trắng".

Độ chính xác thời gian: các mốc dưới đây lấy từ nhãn thời gian của frame trích, sai số khoảng ±70 đến ±170 ms tùy tần số lấy mẫu. Nhãn: **[quan sát]** thấy trong frame; **[suy ra]** suy luận của mình.

## 1. Điều mình hiểu sai trước đây

Mình đã coi lớp trắng nghiêng như một phần **cố định của nền** và vẽ nó giống nhau ở mọi màn. Thực tế:

1. **Menu gốc không có mảng trắng riêng.** Khối trắng ở bên trái chính là **thân nhân vật** (tóc, áo) cùng một hộp trắng nhỏ (ví tiền); phần còn lại là nước. Tên dọc màu đen bị cắt ở mép trái. [quan sát: frame 145 đến 147, 002 đến 010]
2. **Mảng trắng là mặt phẳng tiền cảnh dành riêng cho từng màn.** Nó có hình dạng khác nhau ở mỗi màn, được thiết kế theo tư thế nhân vật và nội dung, và **sinh ra bằng chuyển động đúng lúc cần**. Việc của nó là tạo tương phản để nhân vật và chữ đọc rõ, không phải trang trí nền.
3. **Có màn không có mảng trắng nào** (Skill, Item): nền xanh đậm và danh sách đủ tương phản.
4. **Mảng trắng không đứng một mình.** Nó đi cùng mảng đen (sọc, đĩa, chữ), mảng xám và mảng navy quét chéo; cả bộ cùng chuyển động.

## 2. Mỗi màn dùng một hình khác nhau [quan sát]

| Màn (frame) | Hình mảng trắng/đen | Vai trò với nhân vật và chữ |
|---|---|---|
| Menu gốc (147, 146) | Không có mảng riêng. Trắng = thân nhân vật; tên dọc đen bị cắt ở mép; dải chọn trắng-hồng-đỏ ở mục chọn | Nhân vật là điểm sáng nhất, nước là nền |
| Skill (007) | Không có. Cột party đen chéo ở trái, navy toàn bộ | Danh sách đọc trên navy, nhân vật lộn ngược ở giữa |
| Item (012 đến 013) | Không có. Mặt nhân vật mờ như bóng ma sau danh sách; hàng chọn là thanh trắng | Ưu tiên đọc, nhân vật lui xuống |
| Equip (015 đến 021) | **Mặt phẳng trắng chéo khổng lồ** (từ trên giữa xuống dưới trái), chữ nền xám khổng lồ EQUIP ở dưới, nhân vật xanh ở dưới phải | Trắng làm bệ cho danh sách đen; nhân vật xanh nổi trên trắng |
| Stats danh sách (041) | **Vòng tròn trắng lớn** sau nhân vật, chữ nền xám bẻ cong theo vòng ("STATS") | Vòng tròn ôm lấy đầu nhân vật, danh sách ở trái trên xanh |
| Stats chi tiết (042, 066) | **Dải sọc trắng với hai vạch đen** chạy chéo, mảng xám lớn bên phải, số khổng lồ "3" | Sọc làm giá cho chữ; chân dung manga xám hiện trên mảng xám |
| Social Link danh sách (085 đến 086) | **Tấm chéo cao trắng-xám** sau nhân vật, chữ nền "SOCIAL LINK" xoay dọc theo mép | Nhân vật cầm bài nổi trên tấm chéo |
| Social Link chi tiết (087, 106) | Tấm tiêu đề trắng-đen có số hạng khổng lồ, **lưới chân dung xám-cyan** phía sau, tấm mô tả navy dưới phải | Nhân vật ở giữa, lưới làm nền họa tiết |
| System (118 đến 145) | **Toàn nền trắng và một đĩa xanh đậm khổng lồ**; chữ SYSTEM đen bẻ cong theo mép đĩa; số xám "9" | Menu phụ nằm trong đĩa, nhân vật nhỏ rơi ở dưới |
| Config (131, 132) | Nền navy; **dải trắng ngang ở đáy** với chữ xám khổng lồ CONFIG tràn mép; nhân vật phát sáng cyan ở phải | Dải đáy làm bệ cho chữ; phần còn lại tối để tay phát sáng nổi |
| Calendar (114) | **Vòng tròn trắng khổng lồ** chứa số tháng cực lớn và lưới ngày | Vòng tròn là sân khấu cho lịch |

## 3. Chuyển động [quan sát, thời gian từ nhãn frame]

| Chuyển cảnh | Chuỗi hình | Thời lượng ước lượng |
|---|---|---|
| **Mở menu từ thế giới game** (2,27 đến 2,93 s) | Cảnh game; **các vệt cyan nhạt chảy từ trên xuống** như sơn lỏng kèm bong bóng, game còn thấp thoáng bên dưới (2,33 đến 2,53); menu gốc hiện (2,60); chữ menu hiện dần theo thứ tự rồi mục đầu bật đỏ (2,67 đến 2,93) | khoảng 0,6 s |
| **Menu gốc sang Equip** (14,12 đến 14,75 s) | **Vệt blot navy mọc từ vùng đầu nhân vật** (14,25), phủ phần lớn trái màn hình (14,50); **nội dung (danh sách) hiện bên trong blot**; **mặt phẳng trắng chéo quét vào** (14,62 đến 14,75) rồi màn Equip yên | khoảng 0,5 s (blot khoảng 0,25 s, mặt phẳng khoảng 0,12 s) |
| **Đổi màn con trong Equip** (15,62 đến 15,88 s) | **Mảng navy chéo quét qua che mặt phẳng trắng** (15,75), màn mới có bố cục khác (trắng thu thành dải chéo phải trên, tấm navy bên trái) | khoảng 0,25 s |
| **Stats danh sách sang chi tiết** (40,62 đến 41,5 s) | **Sọc trắng-đen quét ngang từ trái** (40,75), co lại thành mảng xám và dải trắng (40,88 đến 41,0), chữ và số hiện (41,0), **chân dung hiện sau** (41,38) | khoảng 0,75 s, hiện theo tầng |
| **Menu gốc sang System** (117,5 đến 118,5 s) | Blot mọc từ đầu (117,67); **dòng chảy trắng lấp đầy** (117,83); **đĩa navy khổng lồ mọc** từ góc phải trên (118,0 đến 118,17) kèm chữ đen bẻ cong; menu phụ hiện trong đĩa (118,33 đến 118,5) | khoảng 0,85 s |
| **System sang Config** (130,67 đến 131,0 s) | Blot navy mọc và nuốt đĩa, nền đổi sang navy; dải trắng đáy và chữ xám CONFIG hiện | khoảng 0,33 s |
| **Social Link danh sách sang chi tiết** (86,33 đến 87,0 s) | Tấm tiêu đề trắng-đen và **một tấm trắng bán trong suốt quét ngang** (86,5 đến 86,67); lưới chân dung và tấm mô tả hiện (86,8 đến 87,0) | khoảng 0,7 s |

Mẫu chung của các chuyển cảnh: một **vật mang** (blot, sọc, đĩa, mảng chéo) quét qua màn hình, **nội dung của màn mới hiện bên trong hoặc ngay sau vật mang**, sau đó các mảng tiền cảnh và chữ nền vào chỗ theo từng tầng, mỗi tầng cách nhau khoảng 0,05 đến 0,15 s.

## 4. Hệ quả cho thiết kế của mình

1. **Không có "lớp trắng cố định".** Wireframe tĩnh trước (kể cả E0) sai ở điểm này. Mỗi màn có **mặt phẳng tiền cảnh riêng** (hình dạng, hướng quét, thời điểm), và có thể không có.
2. **Nước là nền duy nhất cố định.** Mọi mảng khác là tiền cảnh có biên đạo.
3. **Bộ công cụ hình:** blot (hữu cơ, mọc từ đầu nhân vật), sọc trắng-đen, vòng tròn, đĩa, dải ngang, tấm chéo cao, mảng navy quét chéo, vệt cyan chảy. Mỗi màn chọn một vài thứ trong bộ này.
4. **Tầng hóa thời gian:** vật mang trước, nội dung sau, rồi mảng, chữ nền, chân dung (nhân vật), mỗi tầng trễ khoảng 0,05 đến 0,15 s.
5. **Mặt phẳng trắng gắn với tương phản:** hình dạng của nó theo tư thế nhân vật và chỗ đặt chữ. Khi chưa có nhân vật, vùng nhân vật là placeholder và mặt phẳng vẫn giữ đúng hình để khi cắm model thì tương phản đã sẵn.

## 5. Chưa biết

- Đường cong easing chính xác của từng mảng (sample 6 đến 15 fps chưa đủ); mình dùng ease-out và ease-out-back làm ước lượng và gắn nhãn là ước lượng.
- Chuyển cảnh **quay về menu** (thoát màn con): đoạn video xem được chưa cho thấy rõ.
- Nhịp chữ nền khổng lồ (trượt, phóng, hay mờ hiện) khi vào màn.

## 6. Sửa lần 2: blot, giọt nước, và hai quy tắc hình học

Nguồn: các frame bạn chụp (frame 015, và chuỗi 17 đến 21 ở nhãn phụ đề "Feeling the") đối chiếu với frame 13 (blot đang mở). Hình học là **ước lượng bằng mắt**, chưa đo pixel.

### 6.1 Vào sâu hơn một cấp: blot nước đặc, màn mới đã render sẵn bên trong [quan sát]
- Hình mở rộng là một **blob nước đặc**, viền gợn và không tròn đều (hơi giống giọt nước dày, có chỗ phình), chứ không phải hình tròn hoàn hảo.
- **Bên trong blob là màn mới ở đúng vị trí cuối cùng** (danh sách party, các thanh đen, mảng trắng, hình nhân vật), nên blob chỉ **lộ** màn đó ra. Màn cũ nằm bên ngoài blob. Khi blob phủ hết khung hình thì chuyển cảnh xong.
- Hệ quả: **không có mảng nào tự bay vào riêng sau blot.** Ở bảng mục 3 mình ghi "mặt phẳng trắng quét vào sau blot"; đó là cách đọc sai: cạnh trắng chéo thấy ở frame 14,62 chính là **mép của blot** hoặc mảng trắng nằm sẵn bên trong.

### 6.2 Quay về cấp cha: hai giọt tròn [quan sát]
- Hai **giọt tròn**: một giọt **nhỏ hơn ở dưới trái**, một giọt **lớn hơn một chút ở trên phải**. Ước lượng từ chuỗi frame: giọt dưới trái có tâm quanh (0,25 W; 0,8 H), giọt trên phải quanh (0,75 W; 0,2 H).
- **Bên trong hai giọt là màn cha đã render sẵn** (ở giọt dưới trái thấy gương mặt nhân vật, ở giọt trên phải thấy các từ menu). Màn con nằm bên ngoài. Hai giọt lớn dần, cuối cùng hòa vào nhau và phủ hết khung.
- Tốc độ mép giọt theo **ease-in-out** (chậm rồi nhanh rồi chậm), theo nhận xét của bạn. Giọt trên phải bắt đầu sớm hơn một chút.

### 6.3 Hai quy tắc hình học (bạn yêu cầu)
1. **Một mảng mở rộng không được lộ hơn 3 cạnh một lúc và không được lộ nguyên một đa giác** (ví dụ hình thang ở frame 0,46 của tấm chéo Contact). Cách đúng: mảng đủ lớn để các cạnh còn lại nằm **ngoài khung hình**, rồi **quét từ ngoài khung vào**, chỉ lộ một cạnh dẫn (cộng cùng lắm hai cạnh trùng với mép khung).
2. **Chữ cong phải bám sát viền của hình nó đi theo:** cùng tâm với hình, bán kính chữ = bán kính hình + khoảng cách cố định (4 px); chữ nghiêng theo cạnh thẳng thì xoay đúng góc của cạnh đó và đặt sát cạnh.

### 6.4 Đừng lạm dụng hình tròn
Hình tròn chỉ dùng cho **hai việc**: giọt quay về cấp cha, và các mảng có chủ ý là vòng tròn (Stats danh sách, System, Calendar). **Chuyển cảnh vào sâu hơn dùng blot hữu cơ**, không dùng vòng tròn.

### 6.5 Còn chưa biết
- Hình học chính xác (tâm, bán kính theo thời gian) của hai giọt và của blot: cần đo pixel trên video 60 fps.
- Blot mọc từ đâu khi mục được chọn khác nhau (mình đang dùng vùng đầu nhân vật làm điểm gốc cho mọi mục).
- Có hay không các mảng nhỏ chuyển động bên trong màn đích sau khi blot phủ xong (frame 15,62 đến 15,88 gợi ý mảng navy quét khi đổi màn con).
