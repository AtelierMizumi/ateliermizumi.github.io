# Bổ sung từ video phân tích menu P3R (4d6x1CIgLSc)

Ngày: 2026-11-19. Nguồn: video gameplay [4d6x1CIgLSc](https://www.youtube.com/watch?v=4d6x1CIgLSc) (167 giây, lấy mẫu mỗi giây một frame, lưu **cục bộ** ở `~/Projects/Experiments/midnight-atelier-codex/frames/`, không đưa vào repo). Bổ sung cho `2026-11-18-p3r-menu-teardown.md` §8; không lặp lại những gì đã có ở đó. Nhãn: **[quan sát]** thấy trong frame, **[suy ra]** suy luận của mình.

Giới hạn: phụ đề của video chỉ là lời bài hát nên không có thông tin; **âm thanh giao diện chưa phân tích được** từ video này. Frame tĩnh không cho thấy thời gian chuyển động; nhịp chuyển động chính xác cần quay lại video ở tốc độ chậm.

## 1. Dòng thời gian (cái gì xảy ra lúc nào)

| t (s) | Màn hình | Quan sát |
|---|---|---|
| 2 | Thế giới game (lớp học), HUD ngày giờ | Menu **mở đè lên thế giới đang chạy**, không phải một trang riêng |
| 4–10 | Menu gốc (Skill, Item, Equip...) | Dải chữ nghiêng bên phải; nhân vật lộn ngược bên trái, tóc bay lên; tên dọc bị cắt ở mép trái; hộp ví tiền ở góc trên trái; dòng hướng dẫn và nút ở góc dưới phải |
| 6 | Skill | Danh sách party ở cột trái, **mảng trắng chéo khổng lồ** cắt ngang phải, nhân vật lộn ngược, giá SP ở góc phải trên |
| 12–14 | Item | Danh sách vật phẩm trên nền tối; hàng được chọn là **thanh trắng chữ đen**; mặt nhân vật mờ dần như bóng ma phía sau |
| 14–15 | Chuyển sang Equip | **Một vệt xanh đậm hữu cơ (blot) cắt màn hình, nội dung mục kế tiếp hiện ra bên trong hình blot** rồi blot mới mở rộng |
| 17–22 | Equip | Từ khóa **EQUIP** khổng lồ làm nền chữ xám; tab "◁ L ... R ▷"; hàng chọn là thanh trắng viền đỏ; nhân vật nằm ngửa ở dưới phải |
| 25 | Persona | Chữ nền khổng lồ "DAWN OF A NEW TALE", nhân vật Persona ở giữa, danh sách arcana màu |
| 30 | Chi tiết Persona | Bảng chỉ số màu (cyan, vàng), thanh dọc, hình lửa |
| 34–38 | Stats | Mặt nhân vật gần cạnh, tay che trán, cắt cận nghiêng; danh sách party với mảnh chân dung |
| 42–70 | Chi tiết Stats | **Chân dung manga xám** (đen-trắng) trên nền nhiều mảng chéo xám/trắng/đen/xanh; **số khổng lồ** ("3") làm điểm nhấn; mỗi nhân vật một màu đại diện |
| 73–78 | Quest | Nhân vật nhỏ rơi ở mép phải; danh sách nhiệm vụ dạng bảng với thanh chọn trắng |
| 85–108 | Social Link | Chân dung xám có **lá bài tarot** và **số hạng khổng lồ** (7, 5, 3); bảng tên đậm xanh ở dưới phải |
| 111–116 | Calendar | **Vòng tròn trắng khổng lồ** chứa số tháng cực lớn và lịch; tab tháng "12 ◁ L ... R ▷ 2"; một bảng vàng "JOBS" (màu vàng chỉ xuất hiện ở đây) |
| 118–145 | System | **Chữ SYSTEM đen khổng lồ**, đĩa xanh đậm, số xám khổng lồ ("9" là ngày); danh sách phụ nghiêng (Tutorial, Config, Load Data...) |
| 126–133 | Tutorial, Config | Tab chữ pill cho thể loại, chữ nền xám khổng lồ (TUTORIAL, CONFIG), nhân vật cuộn tròn có tay phát sáng cyan |
| 145–165 | Quay lại Equip qua mục party | Nhân vật nằm ngửa ở dưới phải, danh sách party trượt vào từ trái |

## 2. Những điều mới so với bản phân tích trước

1. **Menu là lớp phủ lên thế giới đang chạy.** Ở t=2 màn hình là cảnh game; sau đó nền nước **chính là cảnh đó đã gradient-map** (đường nét lớp học vẫn thấp thoáng dưới nước). [quan sát] Tức là mở menu từ đâu thì nền mang hình dạng của nơi đó.
2. **Mọi màn hình con đều có bốn lớp:** (a) chữ nền khổng lồ của chính mục (EQUIP, SYSTEM, CONFIG, TUTORIAL, PERSONA...), xám hoặc đen; (b) các mảng chéo lớn trắng/xám/đen cắt màn hình; (c) tấm nội dung xanh đậm; (d) chữ và số nổi trên cùng. [quan sát]
3. **Thanh chọn trong danh sách = thanh trắng chữ đen, đôi khi viền hoặc dấu đỏ,** các hàng còn lại chữ trắng trên xanh đậm. Cùng ngôn ngữ với con trỏ ở menu gốc. [quan sát]
4. **Tab "◁ L ... R ▷" kèm chấm trang** ở trên cùng để đổi chế độ xem trong cùng một mục (Calendar chuyển tháng, Quest chuyển Requests/Missing Persons, Tutorial chuyển thể loại). [quan sát]
5. **Khung chỉ dẫn ở góc dưới phải:** một dòng "Command" (việc này làm gì) và một câu hỏi "Guide" ("Whose stats do you want to view?") cùng các nút (Confirm/Back). Giọng điệu là **câu hỏi**. [quan sát]
6. **Hộp nhỏ ở góc trên trái** (ví tiền hiện tại) là một tấm trắng viền đen. [quan sát] Khớp với hộp "14 bài" của mình.
7. **Số khổng lồ** làm điểm nhấn thay cho trang trí: hạng 3/5/7, ngày 9, số tháng 1. [quan sát]
8. **Chế độ chân dung manga xám** có màu đại diện riêng cho từng người, kèm lá bài tarot và bảng tên đậm xanh dưới phải. [quan sát]
9. **Calendar dùng một vòng tròn trắng khổng lồ** làm nền; **System dùng đĩa xanh đậm**. Màu vàng chỉ xuất hiện ở Calendar. [quan sát]
10. **Nhân vật có ba chế độ trên màn hình:** to và cắt cận; nhỏ rơi ở mép; **mờ như bóng ma** khi danh sách cần đọc (Item). [quan sát]
11. **Chuyển cảnh blot:** nội dung kế tiếp hiện ra **bên trong** hình blot trước khi blot mở rộng ra toàn màn hình, không phải một lớp phủ đồng màu. [quan sát]
12. **Một mục có hai nhịp:** vào từ menu gốc bằng blot; chuyển giữa các thành viên party bằng trượt ngang (danh sách trượt vào từ trái). [quan sát]

## 3. Điều chưa biết

- Nhịp thời gian chính xác của lò xo, blot và trượt (cần quay chậm hoặc phân tích video theo frame 60 fps).
- Âm thanh giao diện (video không có ngoài nhạc nền).
- Độ rộng đo được của các mảng chéo và vị trí chính xác từng chữ nền (cần đo trên frame gốc 720p).
