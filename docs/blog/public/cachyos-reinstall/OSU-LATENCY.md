# Cấu hình tốt nhất cho osu! trên máy này — phân tích từng tầng

Mức bằng chứng dùng trong tài liệu:
- **[A]** đo/đọc trực tiếp trên máy bạn trong phiên này.
- **[B]** có nguồn bên ngoài (link ở cuối).
- **[C]** kiến thức chung hoặc giả thuyết — **cần đo trên máy bạn trước khi tin**.

## 0. Kết luận ngắn

1. **Distro không quyết định độ trễ osu!.** Cái quyết định: PipeWire quantum, thiết bị âm thanh, bản Wine, bộ đệm của lazer, đường đi của khung hình (GPU → compositor → màn hình), và chuột/tablet. [B]
2. **Hai thứ có khả năng gây lệch lớn nhất trên máy bạn** (cả hai đều sửa miễn phí):
   - Âm thanh mặc định đang đi qua **HDMI của màn hình** (`GA107 … Digital Stereo (HDMI) [VY249HGR]`) [A]. HDMI qua màn hình thêm đệm và xử lý. Dùng cổng analog (tai nghe có dây) hoặc USB DAC.
   - **Đường GPU (đã đo, sửa giả thuyết cũ):** niri render trên **NVIDIA** [A] ⇒ HDMI (nối NVIDIA) xuất trực tiếp; **eDP (Intel) mới bị copy**. Cần đảm bảo client osu! chạy cùng GPU với niri (`OSU_GPU=auto`).
3. **Âm thanh:** PipeWire (không có lựa chọn nào tốt hơn trên Linux). Quantum 128 → 64 → 32 thử dần, dừng ở mức không nứt tiếng. Không có "WASAPI exclusive" trên Linux; cái tương đương là quantum nhỏ trên đường analog/USB. [B]
4. **osu!stable** (Wine vá qua osu-winello): có thể cạnh tranh Windows (bằng chứng là báo cáo người dùng). **osu!lazer**: có bộ đệm cứng 10–20 ms trong ứng dụng nên **không hứa ngang Windows exclusive/ASIO**; hãy đo. [B]
5. **Compositor:** niri **không có** tearing/async-flip (không thấy trong release notes tới 26.04) [A/B]. Nếu độ trễ hiển thị là ưu tiên số 1, thử A/B với Plasma Wayland ("allow tearing") hoặc Hyprland/Sway; NVIDIA có hỗ trợ giao thức tearing hay không **chưa kiểm chứng** [C].
6. **Dữ liệu osu! của bạn (26 GB) nằm trên NTFS qua ntfs-3g (FUSE)** [A]. Chuyển sang btrfs/ext4 trên NVMe để I/O nhanh và ổn định hơn.

## 0b. Kết quả đo A/B thực tế (2026-11-17, trên chính máy này) [A]

Phương pháp: phát âm thử rất nhỏ lên từng sink, ép `clock.force-quantum`, đọc `hw_params` ALSA của đúng card và cột ERR (xrun) của `pw-top` trong 20 giây. Công cụ: `common/bin/osu-ab-audio`, `osu-ab-xrun`. **Chỉ đo phía phần mềm + buffer ALSA**, chưa đo xử lý trong màn hình HDMI/DAC, nhập liệu hay hiển thị.

| Thiết bị | Cấu hình | Period ALSA theo quantum 256 / 128 / 64 / 32 | Xrun/20 s (256 / 128 / 64 / 32) |
|---|---|---|---|
| **USB DAC** (ESS ES9280) | mặc định | **5,33 / 1,33 / 0,67 / 0,33 ms** (tự co theo quantum) | **0 / 0 / 0 / 0** |
| USB DAC | ép period 128 | cố định 1,33 ms (buffer 2,67 ms) | 128 và 64: không kết luận (node tạo lại); 32: 0 |
| Analog HDA (laptop) | mặc định | **21,33 ms cố định** (bất kể quantum) | — |
| Analog HDA | ép period 128 | 2,67 ms (buffer 5,33 ms) | 128: 0 · 64: 0 · 32: không kết luận |
| HDMI màn hình | mặc định | **21,33 ms cố định** (buffer 682 ms) | — |
| HDMI màn hình | ép period 128 | 2,67 ms | 128: 0 · **64: 14977** |

**Kết luận từ số đo:**
1. Card PCI (HDA, HDMI) bị khóa period 1024 ⇒ hạ quantum **không** làm giảm độ trễ phía thiết bị cho tới khi ép `period-size`. Rule này có tác dụng thật (21,3 → 2,7 ms) nhưng chỉ HDA analog sạch ở 128/64; **HDMI không đi dưới 128**.
2. **USB DAC không cần rule period**: nó tự co và sạch xrun tới quantum 32. Ép period cố định còn làm xấu đi ở quantum thấp (1,33 ms so với 0,67 ms ở quantum 64). ⇒ `52-osu-lowlatency.conf` đã được sửa: rule period chỉ áp cho `alsa_output.pci-*`.
3. **Ước tính độ trễ phía phần mềm (quantum + period ALSA) với DAC:** Q128 ≈ 4,0 ms · **Q64 ≈ 2,0 ms** · Q32 ≈ 1,0 ms (chưa gồm USB microframe và xử lý nội tại của ES9280). Với HDA analog tinh chỉnh ở Q128: ≈ 5,3 ms. [C]
4. **Khuyến nghị:** dùng **DAC**, đặt quantum **64** làm mức chơi thật (`OSU_QUANTUM=64`, hoặc `pulse.min.req/min.quantum = 64/48000` cho osu!stable); 32 là mức thử thêm. Phép thử 20 giây với âm tổng hợp **chưa chứng minh** ổn định khi chơi thật: chơi ≥ 10 phút và xem `pw-top` (ERR) trước khi chốt.
5. Lưu ý đo: bộ đếm ERR bị reset khi WirePlumber tạo lại node (kết quả âm bị loại, đánh dấu "không kết luận").

## 1. Chuỗi độ trễ và ai quyết định

| Tầng | Điều gì quyết định | Trên máy bạn |
|---|---|---|
| Chuột/tablet → kernel | polling rate, USB autosuspend, dongle không dây | Chuột: **Compx VGN 2.4G Receiver** [A]; tablet: OpenTabletDriver 0.6.7 [A] |
| Kernel → compositor → game | ngắt, scheduler, libinput, XWayland | linux-zen 7.3.4, `scx_lavd --autopower` [A], governor `performance`, `intel_pstate=active` [A] |
| Vòng lặp game | FPS không giới hạn, vsync tắt, affinity | i5-12500H: P-core = CPU 0–7 (4,5 GHz), E-core = 8–15 (3,3 GHz) [A] |
| Khung hình → màn hình | compositor, tearing, đường GPU, tần số quét | eDP 144 Hz (VRR có) · HDMI 120 Hz (chỉ tới 120 Hz, VRR không) [A] |
| Âm thanh ra | quantum, period ALSA, codec/DAC, HDMI vs analog | PipeWire 1.6.11, quantum hiện 256 (min 128, max 512) [A] |

## 2. Quyết định theo từng tầng

### 2.1 Window manager / compositor
| Lựa chọn | Điều đã biết | Đánh giá cho osu! |
|---|---|---|
| **niri 26.04** (đang dùng) | VRR theo từng cửa sổ [B]; direct scanout mặt phẳng chính luôn bật [B]; không có tearing trong release notes [A]; osu!stable chạy qua XWayland (xwayland-satellite) [A] | Ổn định, hợp workflow hiện tại. Mỗi khung hình vẫn bị giữ theo nhịp màn hình ⇒ cộng trung bình ~ nửa chu kỳ quét (≈ 4 ms @120 Hz) [C] |
| **KDE Plasma 6.8 (Wayland)** | Chỉ còn phiên Wayland trên máy bạn (không có `/usr/share/xsessions`) [A]; "allow tearing" theo cửa sổ được báo là cho độ trễ nhập gần X11 [B] | Ứng viên A/B số 1. Phải kiểm tra driver NVIDIA 620 có đi qua giao thức tearing không [C] |
| Hyprland / Sway | `allow_tearing` (Sway) báo giảm lag rõ, kèm tearing [B] | Ứng viên nếu chấp nhận đổi WM chỉ cho game [C] |
| Xorg + WM trần (i3/openbox, không compositor) | Không có compositor ⇒ lật khung ngay [C] | Mốc "độ trễ tối thiểu" để so sánh; mất VRR, Wayland-only app |

**Khuyến nghị:** giữ niri làm WM chính. Để **một phiên SDDM thứ hai** (Plasma Wayland, đã có `plasma.desktop` [A]) dành cho chơi osu! nếu phép đo A/B cho thấy tearing giảm độ trễ rõ. Không đổi WM khi chưa đo.

### 2.2 Đường đi của GPU (laptop lai) — ĐÃ ĐO, sửa giả thuyết cũ
**Đo trực tiếp [A]:** niri đang giữ mở `renderD128` = **NVIDIA** (không có renderD129 = Intel) ⇒ niri render trên NVIDIA. `HDMI-A-1` nối NVIDIA, `eDP-1` nối Intel. Vậy:
- **HDMI (màn hình ngoài):** compositor render + scanout cùng trên NVIDIA ⇒ **không copy giữa GPU** (giả thuyết trước đây của tôi "Intel render rồi copy sang NVIDIA" là SAI).
- **eDP (màn hình trong):** phải copy từ NVIDIA sang Intel để scanout ⇒ đây mới là đường có copy.
- **Client osu!:** nếu osu! chạy trên GPU khác với GPU compositor (ví dụ osu! trên Intel còn niri trên NVIDIA) thì buffer của client bị copy chéo. Wrapper `osu-*-lowlat` có `OSU_GPU=auto` (mặc định): tự chọn GPU **khớp** GPU niri đang render.

**Ba cấu hình A/B/C để thử** (công tắc: `niri-render-gpu status|nvidia|intel|default`, cần đăng xuất/đăng nhập lại khi đổi chiều):
| | niri render | osu! chạy | Chơi trên | Copy giữa GPU |
|---|---|---|---|---|
| **B (hiện tại)** | NVIDIA | NVIDIA (`auto`) | HDMI | không |
| **A** | Intel (`niri-render-gpu intel`) | Intel (`auto`) | eDP trong | không |
| **C (đối chứng xấu)** | NVIDIA | Intel (`OSU_GPU=igpu`) | HDMI | **có** (client→compositor) |
Đo B so với C để thấy chi phí của copy; A so với B để chọn màn hình/GPU tốt nhất (eDP 144 Hz/VRR so với HDMI 120 Hz). NVIDIA giữ dGPU luôn thức ⇒ tốn pin hơn; cắm điện khi thử. [C]

### 2.3 Audio server và thiết bị
- **PipeWire + WirePlumber** là lựa chọn duy nhất hợp lý. `WineASIO` cần JACK nên không phải đường chính. [B]
- **Thiết bị:** chuyển mặc định khỏi HDMI sang analog laptop hoặc **USB DAC class-compliant**; tránh Bluetooth (thêm hàng chục ms) [C].
- **Quantum ↔ ms @48 kHz:** 1024 = 21,3 · 256 = 5,3 · 128 = 2,7 · 64 = 1,3 · 32 = 0,67. Độ trễ thực tế còn cộng period ALSA + codec/DAC. [B/C]
- **Cấu hình có sẵn trong bộ này:**
  - `10-osu-lowlatency.conf` (quantum 128, min 64, rate 48000/44100).
  - `pipewire-pulse.conf.d` (`pulse.min.req/min.quantum = 128/48000` — đường cho Wine) [B].
  - WirePlumber: `node.pause-on-idle=false`, `session.suspend-timeout-seconds=0`, ưu tiên cổng analog hơn HDMI. `period-size/period-num` chỉ áp cho card PCI (đã đo: có tác dụng); KHÔNG áp cho USB DAC (xem mục 0b).
- **Quyền thời gian thực:** cài `realtime-privileges`, thêm user vào nhóm `realtime` (script làm), `rtkit` đã có [A].
- **Rủi ro đã biết:** period không mặc định trong lazer từng gây segfault/nứt tiếng (tháng 6/2026) [B] ⇒ đổi **một thông số một lần**.

### 2.4 Kernel, scheduler, CPU
- **Giữ `linux-zen`** (hoặc kernel CachyOS nếu chọn CachyOS). `scx_lavd` (scheduler tối ưu độ trễ) bạn đã chạy [A]; trên CachyOS BORE/EEVDF có sẵn.
- **Tham số gợi ý:** `threadirqs`, `nvidia-drm.modeset=1 nvidia-drm.fbdev=1`, `usbcore.autosuspend=-1` (xem `common/files/kernel-cmdline-osu.txt`). `mitigations=off`, `isolcpus`, `nohz_full` **không** đặt mặc định.
- **Khóa vào P-core:** `taskset -c 0-7` (wrapper làm sẵn) [A: topology]. Cắm điện, `tuned` profile `throughput-performance` hiện tại [A]; thử `latency-performance`. Laptop sẽ nóng, theo dõi nhiệt.

### 2.5 Chuột và tablet
- Kiểm tra tần số báo cáo thật: `sudo libinput debug-events --show-keycodes` rồi nhìn khoảng cách thời gian giữa các sự kiện chuột (1 ms = 1000 Hz). Dongle 2.4G hay cáp: **chưa biết polling rate thực tế** [A: thiết bị là Compx VGN 2.4G].
- niri/libinput: `accel-profile "flat"`.
- **OpenTabletDriver:** chế độ Absolute/Artist, cần quyền `uinput` (gói AUR đã kèm udev rules). Đo độ trễ tablet bằng camera tốc độ cao; không có công cụ phần mềm đáng tin.
- `usbcore.autosuspend=-1` để chuột/tablet không bị đánh thức trễ.

### 2.6 Wine / bản osu!
- **osu!stable:** osu-winello (`yawl-winello` + `wine-osu`) đã có trên máy [A]. Chạy qua `osu-stable-lowlat`. Wine 11.22 + kernel zen có `/dev/ntsync` và module `ntsync` đã nạp [A] ⇒ đồng bộ nhanh hơn esync/fsync.
- **osu!lazer:** gói `osu-lazer-bin` 2026.1005.0 → `/usr/bin/osu-lazer` [A]. Chạy qua `osu-lazer-lowlat` (đặt `PIPEWIRE_LATENCY`).
- Sau **mỗi** thay đổi backend/quantum/thiết bị: chạy lại **Offset wizard** trong osu! (độ lệch vài ms là bình thường) [B].

### 2.7 I/O và hệ tệp
- **NVMe:** scheduler `none` (hiện `kyber` đang bật [A]); SATA SSD `mq-deadline`; HDD `bfq` — rule udev có sẵn (CachyOS đã có rule tương đương).
- **Dữ liệu osu! hiện ở NTFS/FUSE (`ntfs-3g`)** [A]: Songs 19 GB, lazer `files` 17 GB, `client.realm` 17 MB. FUSE thêm độ trễ I/O và CPU; Realm (cơ sở dữ liệu của lazer) hoạt động tốt nhất trên hệ tệp native. Đưa sang **một subvolume btrfs riêng** (`@osu`, không nằm trong snapshot của `@`), `compress=zstd:1` hầu như vô ích cho ogg/mp3/jpg ⇒ `btrfs property set <thư-mục> compression none`. [C]
- Tránh bộ index nền quét thư mục Songs (KDE `baloo`: loại trừ thư mục osu!). [C]
- sysctl: `vm.dirty_background_bytes`/`vm.dirty_bytes` đặt trần để tránh đợt ghi dồn gây khựng; zram thay swap đĩa. [C]

## 3. Việc áp dụng (một lệnh)
```
cd configs/common && ./apply-osu-tuning.sh            # xem trước
./apply-osu-tuning.sh --apply                         # áp dụng (Arch)
./apply-osu-tuning.sh --apply --cachyos               # CachyOS: bỏ sysctl/udev trùng cachyos-settings
```
Sau đó chạy osu! bằng `osu-lazer-lowlat` / `osu-stable-lowlat` (biến `OSU_QUANTUM`, `OSU_GPU`, `OSU_CORES`).

## 4. Cách đo (làm TRƯỚC và SAU mỗi thay đổi)

1. **Âm thanh ra (đáng tin nhất):** nối jack tai nghe vào line-in (hoặc USB DAC có loopback), cài `jack-example-tools`, chạy `jack_iodelay` qua pipewire-jack ở từng quantum. Kết quả = độ trễ khứ hồi (vào + ra).
2. **Xrun/nứt tiếng:** `pw-top` (cột ERR) khi chơi 5 phút; nếu tăng ⇒ nâng quantum lên một nấc.
3. **Hiển thị + nhập liệu (tổng hợp):** quay camera ≥ 240 fps cả nút chuột/phím có đèn và màn hình; đếm khung từ lúc bấm tới lúc con trỏ/hiệu ứng đổi. Lặp ≥ 30 lần, lấy trung vị.
4. **Khung hình:** MangoHud (`mangohud`) đo frametime/FPS; mong đợi FPS cao ổn định, không dao động lớn.
5. **Polling chuột:** `libinput debug-events` (mục 2.5).

## 5. Lộ trình thử (mỗi bước chỉ đổi một thứ)

1. Đo baseline hiện tại (quantum 256, âm thanh HDMI).
2. Chuyển sang analog/USB DAC, đo lại. (kỳ vọng: thay đổi lớn nhất)
3. Quantum 128 → 64 → (32), chọn mức thấp nhất không có xrun.
4. A/B GPU: màn hình trong + iGPU **so với** màn hình ngoài + `render-drm-device` NVIDIA.
5. A/B compositor: niri **so với** Plasma Wayland (allow tearing), nếu driver cho phép.
6. Chuyển dữ liệu osu! sang btrfs native, đo thời gian vào bài.

## 6. Không nên
- Bluetooth/HDMI cho âm thanh; quantum 32 mà không thử; đổi nhiều thông số cùng lúc.
- `mitigations=off` (đánh đổi bảo mật, lợi ích nhỏ với osu!) trên máy có chạy production.
- Xóa `Songs`/`files` của lazer mà chưa copy `client.realm` (17 MB, đã có trong tag `osu` của backup).

## Nguồn
- [Installing osu! on Linux with low-latency [2026] (osu! forum)](https://osu.ppy.sh/community/forums/topics/1248084)
- [osu-winello wiki: Even lower latency: PipeWire settings](https://github.com/NelloKudo/osu-winello/wiki/Even-lower-latency:-PipeWire-settings)
- [ppy/osu #30527: quantum trên Linux/PipeWire](https://github.com/ppy/osu/discussions/30527)
- [ppy/osu #38001: lazer segfault khi đổi audio period](https://github.com/ppy/osu/discussions/38001)
- [ppy/osu #29085: WASAPI minimum buffer](https://github.com/ppy/osu/discussions/29085)
- [BeanGreen247/osu-lazer-tools](https://github.com/BeanGreen247/osu-lazer-tools)
- [Fikser0/osu-linux-audio-latency](https://github.com/Fikser0/osu-linux-audio-latency)
- [niri issue #2205](https://github.com/niri-wm/niri/issues/2205) · [niri wiki: Debug Options](https://niri-wm.github.io/niri/Configuration:-Debug-Options.html)
- [KDE bug 510892 / 448496 (compositing, direct scanout, tearing)](https://bugs.kde.org/show_bug.cgi?id=510892)
- [ArchWiki: Variable refresh rate](https://wiki.archlinux.org/title/Variable_refresh_rate)
- [CachyOS January 2026 release](https://cachyos.org/blog/2601-january-release/)
