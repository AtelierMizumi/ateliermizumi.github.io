# Nhân vật chiếm bao nhiêu khung hình ở mỗi màn của game

Ngày: 2026-11-19. Lý do: bạn nhận xét mình chừa hơi nhiều không gian cho nhân vật ở một số cảnh. Mình đo lại bằng cách đặt **lưới 10%** lên các frame của game (frame 1 giây ở `midnight-atelier-codex/frames/`, chỉ lưu cục bộ) và đọc hộp bao của nhân vật.

**Độ chính xác:** ước lượng bằng mắt trên lưới, sai số khoảng ±5% mỗi cạnh. Hộp bao tính cả phần nhân vật bị khung hình cắt. Chưa tách nhân vật bằng phần mềm nên chưa có số diện tích chính xác.

## Kết quả (tọa độ chuẩn hóa, 0 đến 1; x từ trái, y từ trên)

| Màn game | Mục của mình | Hộp bao nhân vật trong game | Vùng trước đây của mình | Kết luận |
|---|---|---|---|---|
| Root (frame 146) | Home | x 0 đến 0,38; y 0 đến 1 (cắt mép trái, trên, dưới) | x 0,07 đến 0,45; y 0,07 đến 0,94 | gần đúng, game tràn mép |
| Item (frame 12) | **Journal** | **bóng ma mờ nằm sau danh sách**; không có vùng riêng | 37% × 70%, tách hẳn khỏi nội dung | **mình chừa dư** |
| Config (frame 132) | Lounge | x 0,55 đến 0,97; y 0,20 đến 0,80 (khoảng 42% × 60%) | 37% × 65% | gần đúng |
| Stats danh sách (frame 41) | Portfolio | x 0,42 đến 1; y 0,12 đến 0,90 (khoảng 58% × 78%, **tràn mép phải**) | 37% × 70% | game **lớn hơn** |
| Stats chi tiết (frame 60) | Projects | x 0,30 đến 0,92; y 0 đến 1 (**tràn mép trên và dưới**) | 33% × 72% | game **lớn hơn** |
| Social danh sách (frame 86) | Contact | x 0,38 đến 0,80; y 0 đến 1 (tràn trên và dưới) | 31% × 69% | game **lớn hơn** |
| System (frame 120, 145) | **Archive** | **rất nhỏ**, ở đáy giữa, khoảng 18% × 18%, bị cắt ở mép dưới | 26% × 20% ở đáy trái | **mình chừa dư và đặt sai chỗ** |

## Điều rút ra

1. Bạn nói đúng ở **Journal** và **Archive**. Journal không nên có vùng nhân vật riêng: nhân vật là bóng ma nằm **sau** danh sách (nội dung đè lên). Archive chỉ cần một hình nhỏ ở đáy giữa.
2. Ở **Projects, Portfolio, Contact** game dùng nhân vật **lớn và tràn ra ngoài khung**, lớn hơn vùng mình vẽ. Cảm giác "chừa nhiều chỗ" có thể đến từ việc mình vẽ khung nét đứt gọn gàng trong khung hình, trong khi nhân vật thật bị cắt bởi mép và nội dung đè lên.
3. Quy tắc mới trong storyboard:
   - Vùng nhân vật được phép **tràn ra ngoài khung** (Projects, Portfolio, Contact).
   - **Chế độ bóng ma** được phép nằm sau danh sách, độ mờ tối đa 0,5, và tấm danh sách phải đặc (alpha ≥ 0,9) để chữ vẫn đọc rõ.
   - **HUD và dòng chỉ dẫn là UI nằm đè lên nhân vật** nên được phép chồng; thẻ tiêu đề và các tấm nội dung thì không.
   - Chữ trên dải trắng (số, tên dự án) phải nằm ngoài vùng nhân vật.

## Vùng nhân vật mới trong storyboard (960×540)

| Mục | Vùng mới | Ghi chú |
|---|---|---|
| Journal | 300×400 tại (330, 70), mờ 0,4, nằm sau danh sách | danh sách rộng 560 |
| Projects | 520×560 tại (430, −10) | tràn trên và dưới; số và tên dự án thu lại cho khỏi chạm |
| Portfolio | 540×470 tại (440, 40) | vòng tròn trắng lớn hơn (bán kính 290, tâm 690,268) |
| Lounge | 410×330 tại (530, 100) | |
| Archive | 190×90 tại (470, 464) | bị cắt ở mép dưới |
| Contact | 390×560 tại (380, −10) | tấm nội dung hẹp lại còn 330 |

## Chưa chắc

- Số đo là ước lượng bằng mắt (±5%). Nếu bạn muốn chắc hơn, mình có thể tách nhân vật bằng màu trên frame gốc rồi tính diện tích.
- Mình chưa biết phần nào của "một số cảnh" bạn muốn nói. Bảng này cho thấy Journal và Archive chắc chắn dư; các cảnh còn lại phụ thuộc bạn muốn bám sát game đến đâu.
