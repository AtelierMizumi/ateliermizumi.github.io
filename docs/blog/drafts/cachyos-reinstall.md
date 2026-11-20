---
title: "Cài lại Linux: từ Arch ext4 sang CachyOS btrfs, backup bằng restic"
date: 2026-11-20
description: "Root ext4 đầy dần nên mình backup bằng restic rồi chuyển sang CachyOS với btrfs zstd:5. Có số đo nén thật và vài chỉnh sửa cho osu!lazer."
lang: vi
categories: [Linux, Setup]
tags: [cachyos, arch, btrfs, restic, backup, zstd, osu]
draft: true
editorial_status: draft
---

:::tldr
Root ext4 của mình đầy dần nên mình backup bằng restic rồi cài lại sang CachyOS với btrfs nén `zstd:5`. Dữ liệu nén được thì nén khoảng 3 lần, nhưng tính cả máy thì chỉ còn 1,37× vì phần mới thêm phần lớn không nén được. Sau 2 ngày dùng, máy chạy trơn tru và osu!lazer đã ổn sau khi mình vá.
:::

## Vì sao mình cài lại

Máy Arch cũ của mình dùng ext4 trên LVM, và root chỉ có 77 GB. Công việc khiến mình cài gói liên tục: toolchain, SDK, Docker, các ứng dụng Electron từ AUR. Root cứ thế đầy dần trong khi home còn trống.

Lỗi nằm ở lúc cài đầu: mình quên tách root khỏi dữ liệu cá nhân, nên không có chỗ nào để xả. Hệ thống cũ cũng không có nén hay snapshot, và mình muốn đặt mã hóa cho đúng hơn. Thêm một lý do nữa là mình ghen tị với công nghệ mới.

Trước khi xóa gì, mình phải lo cho dữ liệu.

## Backup trước khi xóa

Mình làm việc này cùng Claude Code. Nó lên kế hoạch, viết script và đo giúp. Các lệnh cần sudo và quyết định cuối là của mình.

Công cụ là **restic** kèm rclone. restic mã hóa phía client nên Google Drive chỉ thấy dữ liệu đã mã hóa, đồng thời có dedup, nén và snapshot. Mình chia dữ liệu thành bốn lớp: định nghĩa hệ thống (danh sách gói thay vì chép đè), dotfiles, dữ liệu, và trạng thái ứng dụng.

```mermaid
flowchart LR
  N[NVMe đang chạy] -->|restic backup| S[SSD SATA nội bộ]
  S -->|restic copy| R[Ổ rời 500 GB]
  S -->|restic copy| D[Google Drive 5 TB]
```

Giữa chừng có một sự cố. Hai ổ USB ngoài nằm chung một khay JMicron JMS56x cùng biến mất lúc đang backup, và kernel báo reset lặp đi lặp lại. Hai ổ sau cùng một bridge nên chỉ là một điểm hỏng, không phải hai bản độc lập. Mình đổi repo chính sang SSD SATA nội bộ.

::shot{id="restic-snapshots" alt="Danh sách snapshot restic của repo chính" caption="Các snapshot restic trước khi xóa máy." ask="Chạy restic snapshots trên repo SSD, chụp danh sách snapshot. Che đường dẫn repo nếu có tên người dùng, không để lộ mật khẩu hay biến RESTIC_PASSWORD."}

Trước khi format, cả ba repo đều qua `restic check` không lỗi và khớp số snapshot. Mình restore thử một số thứ (khóa, tài liệu, database) và chúng khớp với bản gốc. Mình còn thử mật khẩu restic từ nơi mình cất, không đọc từ file trên máy, vì thử từ file chỉ chứng minh file đúng.

Máy này lúc đó đang chạy site TravelAI của nhóm, nên mình dừng nó trong buổi cài. Hôm đó rảnh nên nhóm không bị ảnh hưởng gì.

## Cài CachyOS

Mình chọn CachyOS vì chi phí chuyển thấp nhất. Nó vẫn là họ Arch, giữ được AUR và cách quản lý gói cũ, lại có btrfs kèm snapshot đúng như mình cần. Một điều mình học được lúc nghiên cứu: distro không phải đòn bẩy chính của độ trễ osu!. Cấu hình PipeWire, bản Wine, compositor và đường đi của GPU mới là thứ quyết định.

Cài đặt không tốn nhiều thời gian nhờ installer đồ họa. Chỗ duy nhất mình mắc là installer không cho chỉnh mức nén hay thuật toán nén của btrfs, nên mình đổi sang `zstd:5` sau khi cài. Mình chọn `zstd:5` vì mức này cân bằng; từ mức 6 trở lên lời thêm rất ít mà ghi chậm hơn.

:::terminal{title="Kiểm tra mount option của root"}
findmnt -no SOURCE,FSTYPE,OPTIONS /
:::

Mount option chỉ nén dữ liệu ghi mới. Muốn nén lại dữ liệu cũ thì phải chạy defragment, và mình đã làm vậy cho `/` và `/home`.

## Nén thật sự được bao nhiêu

Ngay sau khi nén lại, ngày 18/11, `compsize` báo 90 GB dữ liệu gốc chỉ chiếm 53 GB trên đĩa, tức 58% (1,70×). Mình đo lại sau 2 ngày dùng, lúc dữ liệu đã nhiều hơn.

| | 18/11 | 20/11 |
|---|---|---|
| Dữ liệu gốc | 90 GB | 244 GB |
| Chiếm trên đĩa | 53 GB | 178 GB |
| Tổng | 58% (1,70×) | 73% (1,37×) |
| Phần nén được | 60 GB → 23 GB | 99 GB → 33 GB |
| Phần không nén | 29 GB | 144 GB |

::chart{data="compsize.csv" alt="Dữ liệu gốc và dung lượng trên đĩa ở hai lần đo" caption="Dữ liệu gốc so với dung lượng trên đĩa, ngày 18/11 và 20/11."}

Tỉ số tổng giảm nhưng thuật toán nén không kém đi: phần nén được vẫn nén khoảng 3 lần. Cái đổi là dữ liệu mới thêm vào, khoảng 150 GB, phần lớn không nén được, nên mục `none` tăng từ 29 lên 144 GB.

::shot{id="compsize-now" alt="Kết quả compsize trên root và home" caption="compsize ngày 20/11: 244 GB gốc, 178 GB trên đĩa." ask="Chạy sudo compsize -x / /home, chụp bảng TOTAL, none, zstd. Không cần chụp dòng khác."}

Ổ 473 GB hiện còn trống khoảng 273 GiB. Mình không đoán ổ chứa được bao nhiêu dữ liệu gốc, vì hỗn hợp dữ liệu đã đổi nhiều giữa hai lần đo.

:::callout{type="info"}
`compsize -x / /home` chỉ đếm hai subvolume `/` và `/home`. Số "đang dùng" của btrfs lớn hơn khoảng 15 GiB, nhiều khả năng do các subvolume còn lại như cache và log.
:::

## Chỉnh cho osu!

Mình chơi osu! nên phần này quan trọng với mình. Mình đo âm thanh trên chính máy, và kết quả khác với giả thuyết ban đầu. Card âm thanh trên bo và cổng HDMI của màn hình bị khóa period 21,3 ms, nên hạ quantum không giảm độ trễ phía thiết bị. USB DAC thì tự co period theo quantum và không có xrun trong 20 giây ở các mức 256, 128, 64 và 32.

Sau đó mình đặt quantum 64 trên DAC và cho niri xuất thẳng ra HDMI. Phần mềm cộng period của DAC ở quantum 64 vào khoảng 2 ms, đó là ước tính, chưa gồm độ trễ bên trong DAC và USB. Một điểm mình đã đoán sai: niri vốn render trên NVIDIA, nên màn HDMI không bị copy giữa hai GPU, chỉ màn trong mới bị.

::shot{id="pw-top-osu" alt="pw-top khi đang chơi osu!lazer, cột ERR đứng yên" caption="pw-top lúc chơi osu!lazer ở quantum 64." ask="Mở pw-top ở một terminal, chơi osu!lazer 10 phút, chụp lúc cột ERR còn hiện. Che tên thiết bị nếu hiện thông tin cá nhân."}

Phần mình gọi là "vá" là gom các tinh chỉnh để giảm độ trễ: tham số kernel (`threadirqs`, `usbcore.autosuspend=-1`, `nvidia-drm.fbdev=1`, `nowatchdog`), bộ điều phối sched_ext (`scx_loader`, hiện chạy Lavd ở chế độ tự động), cấu hình PipeWire, và kiểm tra để GPU rời xuất thẳng ra màn ngoài thay vì copy sang card Intel trong. Kết quả mình cảm nhận được: osu!lazer khá ổn. Mình chưa đo độ trễ đầu cuối và chưa so với Windows, nên bài này không khẳng định máy ngang Windows.

## Sau 2 ngày dùng

Phần restore mất khoảng 3 giờ. Phần lớn thời gian là kiểm tra đi kiểm tra lại, ghi đè phiên và database của các ứng dụng đã có sẵn rồi dọn đồ thừa. Không có thứ gì hỏng.

Máy đã chạy được 2 ngày và mọi thứ trơn tru. Mình đổi một phần vì cần một môi trường tùy biến được ở tầng thấp hơn, có thể chỉnh lớp nền như GPU passthrough để chơi osu! mượt hơn, và đơn giản là muốn một làn gió mới. Điều mình thấy ổn nhất là workflow, nhất là khả năng tự làm widget bằng quickshell.

::shot{id="quickshell-desktop" alt="Màn hình làm việc với niri và các widget quickshell" caption="Màn hình làm việc hiện tại với niri và widget quickshell." ask="Dọn bớt cửa sổ, chụp toàn màn hình với niri và các widget quickshell đang hiện. Che cửa sổ chat, trình duyệt và thông báo cá nhân."}

Nếu làm lại từ đầu, mình sẽ tách root khỏi dữ liệu cá nhân ngay lúc cài.

## File và link

Mình công khai một phần: ghi chú đo osu! và bố cục btrfs, các script tối ưu, và các file cấu hình PipeWire, sysctl, udev. Mật khẩu, cấu hình tài khoản và dữ liệu của nhóm thì giữ lại. TODO(author): sau khi đẩy lên repo công khai, dán link permanent (kèm commit) của thư mục `docs/blog/public/cachyos-reinstall/` vào đây.
