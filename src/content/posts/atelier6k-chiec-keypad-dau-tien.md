---
title: "Atelier6K: chiếc keypad đầu tiên của tôi dừng lại ở bản vẽ"
date: 2026-11-16
description: "Xem một video làm keypad rồi tự học KiCad. Phần làm mình mắc lại là đo case cho khớp PCB và tìm ATmega32U4 để đặt linh kiện."
lang: vi
categories: [Projects, Hardware]
tags: [atelier6k, keypad, kicad, pcb, personal]
draft: false
editorial_status: published
series: atelier6k
source_revision: rev0-kicad6
---

:::tldr
Mình tự học KiCad để vẽ Atelier6K (keypad 6 phím dùng ATmega32U4) và dựng luôn bản vẽ case, nhưng dự án bị dừng ở bước chuẩn bị đặt linh kiện vì khó tìm mua chip ATmega32U4. Bài viết ghi lại đúng phần việc mình tự làm ở **Rev 0** năm 2022 và bài học trước khi sang các revision sau.
:::

Mình bắt đầu Atelier6K vì xem một video làm keypad và thấy có vẻ cũng không quá khó. Mình có nhu cầu dùng, muốn thử tự làm, lại có một nhóm bạn cũng thấy có một cái như vậy thì hay.

Sau đó mình học KiCad, vẽ schematic, đi dây PCB rồi vẽ cả case. Nhưng chiếc keypad ấy chưa thành một món đồ để đặt lên bàn. Đến lúc lên kế hoạch mua linh kiện, mình mắc ở việc tìm ATmega32U4 và bỏ dở dự án.

Giờ nhìn lại, điều mình nhớ rõ nhất lại là chuyện ngồi đo để case cutout khớp với kích thước PCB và các lỗ bắt vít.

## Xem người ta làm, rồi muốn làm theo

[Video trên YouTube](https://www.youtube.com/watch?v=amLrU65DACw&pp=ygURaSBtYWRlIG9zdSBrZXlwYWQ%3D) là điểm bắt đầu. Mình xem rồi học theo để làm một chiếc keypad của mình, đặt tên là Atelier6K.

Lý do lúc đó khá đơn giản: mình muốn có một cái để dùng và thấy việc tự làm có vẻ khả thi. Nhóm bạn cũng thấy ý tưởng này hay, nên mình có thêm lý do để thử. Mình chưa nghĩ xa đến chuyện tối ưu thiết kế hay làm nhiều revision.

Bản đầu tiên này hiện được lưu trong repo dưới tên **rev 0**. Rev 1 và rev 2 là những lần mình quay lại dự án sau này, có Claude hỗ trợ thiết kế và nghiên cứu. Bài này kể phần mình tự học làm ban đầu.

:::callout{type="info"}
Bạn có thể xem trực tiếp mô hình 3D, sơ đồ mạch KiCanvas & BOM của từng revision tại trang demo độc lập: [Rev 0 (2022)](/atelier-keypad/#rev0) · [Rev 1 (2026)](/atelier-keypad/#rev1) · [Rev 2 Hall Effect](/atelier-keypad/#rev2).
:::

## Tự vẽ một board trong KiCad

Mình học theo để vẽ mạch bằng KiCad, từ schematic sang bố trí linh kiện và routing. Atelier6K có sáu phím chính và ba nút phụ; thiết kế ban đầu dùng ATmega32U4, có USB-C, hot-swap và LED.

Với mình lúc ấy, đó là những thứ phải tự ghép lại thành một thiết kế. Schematic là một phần, còn sang PCB thì phải quyết định linh kiện nằm ở đâu, đường dây đi thế nào và chừa chỗ cho những gì. Mình vừa học vừa làm ngay trên board này.

Repo vẫn còn các file KiCad gốc, cùng Gerber và drill files từ năm 2022. Có cả bản vẽ case. Nhìn vào đó, mình thấy dự án đã đi xa hơn một ý tưởng trong đầu, nhưng vẫn còn cách một chiếc keypad dùng được một quãng nữa.

## Khó nhất là làm cho case và PCB khớp nhau

Nếu hỏi phần nào khó nhất, mình nhớ chuyện đo đạc hơn là đi dây.

Mình tự vẽ case bằng một phần mềm CAD mà giờ không còn nhớ chắc tên. Phần mềm nào không quan trọng lắm với câu chuyện này; việc mất công là làm cho case cutout khớp với PCB size và vị trí các lỗ.

Trên màn hình, mình có thể vẽ xong PCB rồi vẽ tiếp một cái case. Nhưng khi ghép chúng lại, kích thước và tọa độ phải khớp. Đường bao board, phần khoét trên case và lỗ bắt vít đều liên quan đến nhau. Mình phải tự đo và đối chiếu giữa các bản vẽ ấy.

Đây là phần làm mình nhận ra thiết kế case có nhiều việc hơn mình tưởng lúc mới xem video. Có một hình dáng trông hợp lý chưa đủ để biết nó sẽ lắp vừa. Mình còn phải lo xem những chi tiết mình vẽ ở hai nơi có đang nói về đúng cùng một vị trí hay không.

:::callout{type="warning"}
Các file trong `case/legacy/` là bản vẽ gốc chưa cắt lắp thử ngoài đời; không nên nhầm với các render 3D và case tái dựng ở các revision sau.
:::

Repo hiện vẫn giữ các file DWG/DXF cũ trong `case/legacy/`. Khi nhìn lại dự án, mình muốn giữ chúng như phần việc của lần tự làm đó, thay vì dùng bản case được dựng lại sau này rồi coi như đó là thứ mình đã làm ngay từ đầu.

Mình cũng chưa có lần cắt và lắp thử để kể rằng mọi thứ cuối cùng đã vừa khít. Đoạn trải nghiệm này dừng ở việc đo, vẽ và cố làm cho các bản thiết kế khớp nhau.

## Mắc lại ở ATmega32U4

Sau phần thiết kế là chuyện lên kế hoạch đặt linh kiện. Đây là lúc dự án bị chặn lại: mình gặp khó khăn trong việc tìm ATmega32U4.

Mình không còn nhớ đủ chi tiết để kể đã tìm ở những cửa hàng nào, hay một mức giá cụ thể lúc đó. Điều mình nhớ là con chip này trở thành roadblock, và dự án bị bỏ dở ở bước chuẩn bị mua linh kiện.

Kết thúc khá cụt. Mình đã bỏ công học phần mềm, vẽ mạch và tính chuyện làm case, nhưng chưa có chiếc keypad nào để dùng cùng nhóm bạn như ý tưởng ban đầu.

:::callout{type="tip"}
Bài học rút ra cho các revision sau: kiểm tra tồn kho và khả năng đặt mua MCU / linh kiện chính ngay từ lúc chốt schematic, trước khi tối ưu layout PCB và đo khít case.
:::

Nếu làm lại từ đầu, mình sẽ kiểm tra khả năng mua những linh kiện chính sớm hơn, trước khi dành quá nhiều thời gian hoàn thiện thiết kế quanh chúng. Riêng với Atelier6K, việc tìm ATmega32U4 đáng lẽ cần được xử lý sớm hơn trong kế hoạch của mình.

## Những lần quay lại sau này

Sau này mình nhờ Claude thiết kế tiếp rev 1, với mục tiêu tối ưu thiết kế và tính cả chuyện mua linh kiện. Đó là một giai đoạn khác với lần mình ngồi học KiCad theo video.

Rev 2 lại là một nhánh riêng: mình nhờ Claude nghiên cứu keypad Hall effect, hướng tới những khả năng mình quan tâm ở các keypad như UwU và thiết bị của Wooting. Đó là mục tiêu nghiên cứu, chưa phải lời khẳng định Atelier6K đã đạt hiệu năng tương đương chúng. Phần HE đủ nhiều chuyện để dành cho một bài khác.

Còn bản đầu tiên, mình muốn ghi lại đúng chỗ nó dừng. Mình đã tự học để vẽ một chiếc keypad, loay hoay làm cho case và PCB khớp nhau, rồi mắc ở việc mua linh kiện. Đến lần làm tiếp theo, mình muốn bắt đầu bằng một câu hỏi thực tế hơn: những linh kiện mình định dùng có mua được không?

---

### File dự án

Thiết kế nằm trong [repository Atelier6K](https://github.com/AtelierMizumi/atelier-keypad): bản KiCad gốc ở `hardware/atelier6k/`, Gerber và drill files ở `hardware/gerbers/rev0/`, bản vẽ case cũ ở `case/legacy/`.

Bài này là hồi ức về bản đầu tiên, không phải xác nhận thiết kế đã được chế tạo hay hoạt động. Các revision mới và hình render case được tạo sau này cần được phân biệt với phần việc ban đầu.
