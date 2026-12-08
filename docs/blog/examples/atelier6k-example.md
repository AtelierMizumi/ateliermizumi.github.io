---
title: "Atelier6K: chiếc keypad đầu tiên dừng ở bước mua linh kiện"
date: 2026-11-20
description: "Mình học KiCad theo một video để làm keypad. Phần nhớ nhất là đo case cho khớp PCB, và dự án dừng khi không tìm được ATmega32U4."
lang: vi
categories: [Projects, Hardware]
tags: [atelier6k, keypad, kicad, pcb]
draft: true
editorial_status: draft
---

:::tldr
Mình xem một video làm keypad rồi tự học KiCad để vẽ Atelier6K, kể cả case. Khó nhất là làm case khớp với PCB. Dự án dừng khi mình không tìm được ATmega32U4 để mua.
:::

## Vì sao mình bắt đầu

Mình xem [một video trên YouTube](https://www.youtube.com/watch?v=amLrU65DACw) làm keypad và thấy việc tự làm có vẻ khả thi. Mình cũng có nhu cầu dùng, và một nhóm bạn thấy ý tưởng này hay. Thế là mình thử, với tên Atelier6K.

::video{yt="amLrU65DACw" alt="Video làm keypad mà mình xem để học theo" caption="Video mình làm theo lúc đầu."}

Lúc đó mình chưa nghĩ đến tối ưu thiết kế hay nhiều revision. Bản đầu tiên được lưu trong repo với tên **rev 0**.

## Vẽ board trong KiCad

Mình học theo để vẽ mạch từ schematic sang bố trí linh kiện và routing. Atelier6K có sáu phím chính và ba nút phụ. Thiết kế đầu dùng ATmega32U4, có USB-C, hot-swap và LED.

Sang PCB thì phải quyết định linh kiện nằm ở đâu, đường dây đi thế nào và chừa chỗ cho những gì. Mình vừa học vừa làm ngay trên board này.

::shot{id="kicad-board" alt="Board Atelier6K rev 0 trong KiCad" caption="Bản PCB rev 0 trong KiCad." ask="Mở file KiCad rev 0 (hardware/atelier6k/), chụp toàn board ở chế độ 2D, đóng các cửa sổ phụ."}

Repo vẫn còn file KiCad gốc, Gerber và drill files từ năm 2022, cùng bản vẽ case.

## Case phải khớp với PCB

Nếu hỏi phần nào khó nhất, mình nhớ chuyện đo đạc hơn là đi dây. Trên màn hình, vẽ PCB rồi vẽ thêm một cái case thì dễ. Khi ghép lại, đường bao board, phần khoét trên case và lỗ bắt vít phải khớp nhau, và mình phải tự đo đối chiếu giữa các bản vẽ.

```mermaid
flowchart LR
  P[PCB: đường bao và lỗ vít] --> K{Khớp?}
  C[Case: phần khoét và lỗ vít] --> K
  K -->|không| D[Đo lại và sửa bản vẽ]
  D --> P
  K -->|có| L[Sẵn sàng cắt thử]
```

Mình chưa có lần cắt và lắp thử, nên chưa thể nói mọi thứ đã vừa khít. Đoạn này dừng ở việc đo, vẽ và đối chiếu.

::shot{id="case-vs-pcb" alt="Bản vẽ case đặt chồng lên đường bao PCB" caption="Case cũ và PCB, cùng một hệ tọa độ." ask="Mở bản vẽ trong case/legacy/ cạnh file PCB, chụp phần đường bao và lỗ vít nhìn thấy được cả hai."}

## Mắc ở ATmega32U4

Sau thiết kế là lên kế hoạch mua linh kiện. Ở bước này mình không tìm được ATmega32U4, và dự án dừng lại ở đó.

:::callout{type="tip"}
Nếu làm lại, mình sẽ kiểm tra xem linh kiện chính có mua được không trước khi dành thời gian hoàn thiện thiết kế quanh nó.
:::

## Những lần quay lại sau

:::details{summary="Rev 1 và rev 2"}
Mình nhờ Claude thiết kế tiếp rev 1, với mục tiêu tối ưu thiết kế và tính chuyện mua linh kiện. Rev 2 là một nhánh riêng: mình nhờ Claude nghiên cứu keypad Hall effect. Đó là mục tiêu nghiên cứu, chưa phải lời khẳng định Atelier6K đạt hiệu năng như các keypad mình thích. Phần này đủ chuyện cho một bài khác.
:::

## File và link

Thiết kế nằm trong [repo Atelier6K](https://github.com/AtelierMizumi/atelier-keypad): KiCad gốc ở `hardware/atelier6k/`, Gerber ở `hardware/gerbers/rev0/`, case cũ ở `case/legacy/`.

:::terminal{title="Lấy repo về xem"}
git clone https://github.com/AtelierMizumi/atelier-keypad
:::

Bài này kể bản đầu tiên, không xác nhận thiết kế đã được chế tạo hay chạy được. TODO(author): xác nhận lại tên repo và đường dẫn trước khi đăng.
