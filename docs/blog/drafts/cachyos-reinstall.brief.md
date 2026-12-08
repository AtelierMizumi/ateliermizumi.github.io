# Brief: từ Arch + ext4 + KDE sang CachyOS + btrfs + restic

Soạn từ các đoạn chat Claude Code ngày 17–18/11/2026 và `~/Documents/Arch-Reinstall/PLAN.md`. Mỗi dòng ghi nguồn: **[chat]** = lời tác giả nói trong chat, **[đo]** = số đo thật trong chat, **[plan]** = tài liệu `PLAN.md`/`configs/`, **[chưa đo]** = chỉ là nhận định, không được viết thành sự thật.

format: note (có thể tách thành case study cho phần btrfs và phần latency)
working title: (tác giả chọn)
one-sentence point: Mình cài lại máy từ Arch ext4 sang CachyOS btrfs để hết đầy root và bớt lo mất dữ liệu; backup trước, rồi tinh chỉnh dần.

## TLDR cho phần mở bài (ngắn)

- **Setup cũ:** Arch + ext4 trên LVM, root 77 GB đầy dần vì công việc cài gói liên tục; không có nén; tác giả tiếc vì lúc cài đầu không tách root khỏi dữ liệu. [chat]
- **Setup mới:** CachyOS (kernel 7.3.4), LUKS2 + btrfs 7 subvolume + `zstd:5`, backup bằng restic. [plan][chat]
- **Số đo duy nhất về dung lượng:** 90 GB dữ liệu gốc chiếm 53 GB trên đĩa, nén 1,70× (so với 1,29× ở `zstd:1`). [đo]
- **Cảm nhận về osu!:** sau khi dùng quantum 64 trên màn HDMI, tác giả thấy "rất ổn, tốt hơn trước rất nhiều". [chat] Chưa có phép đo độ trễ đầu-cuối. [chưa đo]

## Nỗi khó chịu của setup cũ (lời tác giả)

1. Root đầy trong khi home còn trống: root LVM 77 GB ext4, home ~392 GB; việc cài gói liên tục (toolchain, SDK, Docker, Electron/AUR) làm root phình. [chat][plan]
2. Hối hận vì lúc cài đầu quên tách root và dữ liệu cá nhân. [chat 18/11 04:43]
3. Không có nén, không có snapshot; tác giả nghĩ btrfs có nhiều tính năng hay hơn. [chat 17/11 08:50]
4. Muốn đặt mã hóa cho đúng hơn. [chat 17/11 08:50]
5. "Ghen tị với công nghệ mới". [chat 18/11 04:43]
6. Số gói đã phình: 249 gói + 44 AUR; cache 24 GB, `~/.gradle` 14 GB, `~/Android/Sdk` 8,4 GB. [plan]

## Dòng thời gian (giờ địa phương, UTC+7)

| Giờ | Việc | Nguồn |
|---|---|---|
| 17/11 15:29 | Bắt đầu bằng việc dọn máy: cài công cụ theo dõi token, thống nhất cách cài/gỡ gói bằng `pkg`, xóa mingw, dọn journal. | chat |
| 15:50 | Quyết định cài lại. Yêu cầu: backup mọi thứ (code, game, tài liệu) và lo phần khó là "apply lại đúng chỗ", không chỉ lưu. | chat |
| 16:04–16:21 | Ràng buộc: tuần sau demo TravelAI nên không được mất chi tiết nào, kể cả database và ghi chú quy trình dev ở các tool AI. Chốt backup toàn bộ. | chat |
| ~16:30 | Dựng backup bằng **restic + rclone** (mã hóa phía client, dedup, nén, snapshot). Chia 4 lớp: định nghĩa hệ thống, dotfiles, dữ liệu, trạng thái app; dùng danh sách gói khai báo thay vì chép đè hệ thống. | plan |
| 16:55 | **Sự cố:** hai ổ USB ngoài (cùng khay JMicron JMS56x) cùng biến mất giữa lúc backup, kernel báo reset lặp lại. Hai ổ nằm sau một bridge nên là một điểm hỏng, không phải hai bản độc lập. Đích backup chính chuyển sang SSD SATA nội bộ. | plan §16 |
| 17:22 | Thêm bản copy lên ổ rời 500 GB và cấu hình Google Drive 5 TB (off-site). | chat |
| 18:18–18:48 | Tìm distro thay Arch: kết luận "distro không phải đòn bẩy chính của độ trễ osu!"; chọn CachyOS vì chi phí chuyển thấp nhất (họ Arch, giữ AUR, có btrfs + snapshot). Viết sẵn cấu hình cài đặt và tối ưu osu!. | plan §18–19 |
| 19:36 | Cắm USB DAC (ESS ES9280), đo A/B: DAC tự co period theo quantum, **0 xrun/20 s ở quantum 256, 128, 64, 32**. HDMI màn hình và card PCI analog: period cố định 21,3 ms; HDMI xrun nặng ở quantum 64. | đo |
| 19:48–20:33 | Áp thử trên máy cũ: PipeWire quantum 64 trên DAC, niri xuất thẳng HDMI không copy giữa GPU. Chơi thử osu!lazer: "rất ổn, tốt hơn trước rất nhiều". Sửa giả thuyết cũ: niri vốn render trên NVIDIA, chỉ eDP mới bị copy. | chat, plan §22 |
| 21:00–21:12 | Thêm tham số kernel `threadirqs`, `usbcore.autosuspend=-1`, `nvidia-drm.fbdev=1`. Claude nói thẳng: phần này nhỏ, "mượt hơn một chút", không phải thay đổi lớn. | chat |
| 21:41 | Viết `deep-optimize.sh` tối ưu theo tầng (firmware, kernel, mạng, bộ nhớ, GPU, userspace). Cố ý không bật `mitigations=off`, `isolcpus`, `nohz_full`. Claude khuyên chờ sau demo mới cài; tác giả chọn cài ngay. | chat, plan |
| 21:55–22:09 | Backup cuối: dump DB TravelAI lần cuối, ba repo (SSD, ổ rời, Google Drive) `restic check` không lỗi và khớp 28 snapshot; **restore thử khớp từng byte**. Tác giả thử mật khẩu restic từ nơi đã cất. Chọn ổ cài theo model (tên `nvme0n1`/`nvme1n1` đổi chỗ giữa các lần boot), không đụng ổ Windows. Site TravelAI tạm dừng. | chat, plan §17 |
| (~22:10–02:07) | **Cài CachyOS và restore.** Không có chat nào về phần này; mốc giờ chỉ suy ra từ giờ chat. | (trống) |
| 18/11 02:07 | Máy mới chạy: kernel 7.3.4-1-cachyos, `scx_loader`, `ananicy-cpp`, zram `zstd` 31 GB, `tuned`, NVMe scheduler `kyber`. Mount ban đầu `zstd:1`. | chat |
| 02:10–02:26 | Sửa cấu hình lệch (sysctl và udev của mình đè lên `cachyos-settings`), nâng nén lên `zstd:5`, chạy defragment để nén lại dữ liệu cũ. | chat |
| 02:26 | `compsize`: trước 77% (1,29×, 66 GB trên 85 GB gốc), **sau 58% (1,70×, 53 GB trên 90 GB gốc)**. Tác giả: "không ngờ file system còn nén chính nó nhanh tới vậy". | đo, chat |
| 18/11 11:28 | Quyết định tổng hợp thành bài blog và dựng hướng dẫn viết blog nhiều hình. | chat |

## Lợi ích: đã đo và chưa đo

**Đã đo**
- Dung lượng: 90 GB gốc → 53 GB trên đĩa (58%, 1,70×); phần không nén 29 GB còn lại nhiều khả năng là video, zip, model. [đo]
- Root không còn là một khối cố định: btrfs dùng một pool chung cho `@` và `@home`. [plan] (tác giả chưa chạy lâu dài nên chưa xác nhận bằng thực tế)
- Audio với USB DAC: 0 xrun/20 s ở quantum 256 → 32; ước tính độ trễ phần mềm (quantum + period ALSA) ở quantum 64 khoảng 2 ms, chưa gồm DAC và USB. [đo, một phần ước tính]
- Backup: restore thử khớp bản gốc; có 3 nơi lưu (SSD nội bộ, ổ rời, Google Drive). [plan]

**Cảm nhận của tác giả**
- osu!lazer trên HDMI + DAC + quantum 64: "rất ổn, tốt hơn trước rất nhiều". [chat]

**Chưa đo, không được viết như sự thật** [chưa đo]
- Độ trễ osu! tổng thể so với Windows, và so với trước/sau khi cài lại.
- Hiệu quả của `threadirqs`, `usbcore.autosuspend=-1`, `nvidia-drm.fbdev=1`, BBR, tắt power-save Wi-Fi, THP `madvise`, tắt `wait-online`.
- "Boot nhanh hơn", "Wi-Fi hết jitter".
- Dung lượng ổ NVMe 473 GB tương đương ~800 GB dữ liệu: chỉ là phép nhân từ tỉ số nén.

## Điều đã sửa trong lúc làm (đáng kể ngắn, giúp bài thật hơn)

- Giả thuyết ban đầu "Intel render rồi copy sang NVIDIA" là sai; đo lại: niri render trên NVIDIA, chỉ eDP bị copy. [plan]
- Hai file cấu hình của mình đè `cachyos-settings` (`dirty_ratio` về 0, rule scheduler vô tác dụng); đã rút gọn. [chat]
- Ổ USB ngoài hỏng giữa lúc backup, phải đổi đích backup. [plan]
- Số đo nén ban đầu ước 4–6 GB tiết kiệm thêm, thực tế 13 GB. [chat]

## Những chỗ chỉ tác giả trả lời được (TODO cho bài)

- Cài CachyOS: không tốn nhiều thời gian nhờ installer đồ họa (Calamares, tên do tác giả nhớ lại; TODO(author): xác nhận tên). Điểm mắc duy nhất: installer này không cho chỉnh mức nén hay thuật toán nén của btrfs, nên phải đổi sang `zstd:5` sau khi cài. [chat 20/11]
- Restore mất khoảng 3 giờ, chủ yếu là kiểm tra đi kiểm tra lại, ghi đè phiên và database của các ứng dụng đã có sẵn, rồi dọn đồ dư thừa. [chat 20/11] (TODO(author): thứ gì thiếu hoặc hỏng, nếu có)
- Đã dùng máy mới khoảng 2 ngày, mọi thứ trơn tru. [chat 20/11] Dung lượng hiện tại (đo 20/11 18:28, không cần root): `df` báo 199 GB đã dùng trên 473 GB, còn trống 274 GB (42% dùng); `btrfs filesystem df`: Data 193,26 GiB đã dùng trên 200,01 GiB cấp phát, Metadata 2,18 GiB trên 3,00 GiB. [đo] Tỉ số nén hiện tại (đo 20/11 18:30, `compsize -x / /home`): xem mục "Số đo nén ngày 20/11" bên dưới.
- Site TravelAI chỉ dừng trong buổi cài đặt đó; hôm ấy rảnh nên nhóm không bị ảnh hưởng gì. [chat 20/11] (Claude đã khuyến nghị chờ sau demo; tác giả chọn cài ngay.)
- Ảnh chụp: tác giả cho phép chụp tự động (chỉ chụp cửa sổ terminal riêng, không chụp cửa sổ khác). Quy trình đã chạy thử được bằng `niri msg action screenshot-window`. Còn thiếu: `compsize` và `btrfs filesystem usage` (cần root), `pw-top` lúc chơi osu! (cần đang chơi).
- Lý do đổi: cần một môi trường tùy biến được và ở tầng thấp hơn, có thể chỉnh lớp nền (kể cả GPU passthrough) để chơi osu! mượt hơn, và đơn giản là muốn tìm một làn gió mới. [chat 20/11]
- TODO(author): bỏ KDE Plasma sang niri/noctalia cảm giác thế nào (chat chỉ nhắc niri làm WM chính, KDE không bị nhắc lại).

## Không đưa vào bài

- Mật khẩu restic, serial ổ đĩa, hostname, token, đường dẫn `.env`, nội dung kit TravelAI.
- Chi tiết production TravelAI ngoài việc "đang chạy trên máy này".

## Liên kết nội bộ

- Bản nháp đã có: `_drafts/arch-sang-cachyos-backup-btrfs-setup.md` (v2, TL;DR đã có số 90 → 53 GB).
- Nguồn dài: `~/Documents/Arch-Reinstall/PLAN.md`, `configs/OSU-LATENCY.md`, `configs/BTRFS-LAYOUT.md`, `configs/common/deep-optimize.sh`.

## Số đo nén ngày 20/11 (sau 2 ngày dùng) [đo]

Nguồn: `evidence/cachyos-compsize-2026-11-20.txt` (`sudo compsize -x / /home` và `sudo btrfs filesystem usage /`, chạy 18:30).

| | 18/11 (ngay sau khi nén lại) | 20/11 (sau 2 ngày dùng) |
|---|---|---|
| Dữ liệu gốc | 90 GB | 244 GB |
| Chiếm trên đĩa | 53 GB | 178 GB |
| Tổng (Perc) | 58% (1,70×) | **73% (1,37×)** |
| Phần không nén (`none`) | 29 GB | 144 GB (59% dữ liệu) |
| Phần nén (`zstd`) | 60 GB gốc → 23 GB (38%) | 99 GB gốc → 33 GB (**33%, khoảng 3,0×**) |

- Tiết kiệm trên đĩa: 244 − 178 = khoảng 66 GB.
- Ổ 473 GB: đã cấp phát 206 GiB, còn trống khoảng 273,6 GiB (tối thiểu 140 GiB theo btrfs). Dữ liệu dùng 193,26 GiB, metadata 2,18 GiB (DUP).
- Đọc số: tỉ số tổng giảm từ 58% xuống 73% **không phải do thuật toán nén kém đi**. Phần dữ liệu nén được vẫn nén khoảng 3 lần (còn tốt hơn 18/11). Cái đổi là dữ liệu mới thêm vào (khoảng 150 GB) phần lớn không nén được (`none` tăng từ 29 lên 144 GB).
- Chưa biết dữ liệu `none` mới là gì (có thể game, media, model, file đã nén sẵn). TODO(author): đoán hoặc kiểm tra bằng `compsize` từng thư mục (ví dụ `~/.local/share/Steam`, `~/Games`, `~/Videos`).
- `compsize -x / /home` chỉ đếm hai subvolume `/` và `/home`. Con số "đang dùng" của btrfs (193 GiB) lớn hơn 178G của compsize khoảng 15 GiB: nhiều khả năng là các subvolume khác (cache, log, tmp, srv), nhưng mình chưa kiểm chứng.
- Không nên viết "ổ chứa được ~X GB": hỗn hợp dữ liệu đã đổi nhiều giữa hai lần đo.

## Ảnh chụp: trạng thái

- Đã thử chụp tự động cửa sổ terminal riêng, nhưng lần chạy này niri không ghi ảnh (không thấy cửa sổ nào đang được focus; chưa rõ lý do, có thể màn hình đang khóa hoặc focus đang ở lớp shell). Chưa có ảnh `compsize` và `btrfs usage`. Dữ liệu text đã có để chụp lại khi máy sẵn sàng. Ảnh phải lọc UUID của ổ LUKS.

## Trạng thái để làm tiếp (20/11/2026 19:05, tác giả đang ở xa máy)

- Bài nháp: `cachyos-reinstall.md` (draft, lint 0 lỗi, 5 cảnh báo). Bản công khai một phần: `docs/blog/public/cachyos-reinstall/`.
- Chưa commit gì thuộc workstream này (bài nháp, `public/`, `drafts/evidence/`, `site-next/public/data/`).
- Cần tác giả ngồi ở máy: 4 ảnh (`restic-snapshots` cần mật khẩu restic, `compsize-now` và `btrfs usage` đã có text sẵn, `pw-top-osu` cần đang chơi osu!, `quickshell-desktop` cần dọn cửa sổ). Chụp tự động qua `niri msg action screenshot-window` chỉ chạy khi có người ở máy; khi tác giả vắng, niri báo không có cửa sổ focus và không ghi ảnh (đã thử 2 lần, kể cả `power-on-monitors`).
- Cần tác giả: link permanent sau khi đẩy thư mục công khai lên repo công khai.
- Chưa làm: component hiển thị các khối `::shot`, `::chart`, `:::tldr`... và nối nguồn bài mới vào build (`prebuild` đang xóa `src/content/posts`).
