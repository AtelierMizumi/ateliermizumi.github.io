#!/usr/bin/env bash
# deep-optimize.sh — tối ưu theo tầng, từ firmware tới userspace, cho Acer Nitro AN515-58
# (i5-12500H, RTX 3050 Mobile, Killer AX1650i/iwlwifi, NVMe Micron 3400). MẶC ĐỊNH CHỈ MÔ PHỎNG.
#   ./deep-optimize.sh                 # dry-run: in việc sẽ làm
#   ./deep-optimize.sh --apply         # áp dụng (sudo, có backup .bak.<ngày>)
#   ./deep-optimize.sh --verify        # chỉ in trạng thái hiện tại để so trước/sau
# Nguyên tắc: chỉ ghi giá trị đang KHÁC (không đè cachyos-settings), không đụng mitigations/isolcpus,
# không tự sửa bootloader (in dòng cần thêm). Mọi thay đổi nằm trong /etc/*.d/ để xoá file là quay lại.
set -uo pipefail
APPLY=0; VERIFY=0; STAMP="$(date +%F)"
for a in "$@"; do case "$a" in --apply) APPLY=1;; --verify) VERIFY=1;; -h|--help) sed -n '2,9p' "$0"; exit 0;; esac; done
[ "$(id -u)" -ne 0 ] || { echo "Chạy bằng user thường (script tự gọi sudo)."; exit 2; }
hr(){ printf '\n==== %s\n' "$*"; }
# put <đích> : nội dung từ stdin; bỏ qua nếu giống hệt; backup nếu đã có bản khác
put(){ local dst="$1" tmp; tmp="$(mktemp)"; cat > "$tmp"
  if [ -f "$dst" ] && cmp -s "$tmp" "$dst"; then echo "   = $dst (đã đúng)"; rm -f "$tmp"; return; fi
  echo "   -> $dst"; sed 's/^/        /' "$tmp"
  if [ $APPLY -eq 1 ]; then [ -f "$dst" ] && sudo cp -a "$dst" "$dst.bak.$STAMP"; sudo install -Dm644 "$tmp" "$dst"; fi
  rm -f "$tmp"; }
sys(){ if [ $APPLY -eq 1 ]; then sudo "$@"; else echo "   [dry-run] sudo $*"; fi; }

# sysctl chỉ in dòng khác giá trị hiện tại
delta_sysctl(){ local k v cur; while IFS='=' read -r k v; do [ -z "$k" ] && continue
  cur="$(sysctl -n "$k" 2>/dev/null | tr '\t' ' ')"; [ "$cur" = "$v" ] || printf '%s = %s\n' "$k" "$v"; done; }

if [ $VERIFY -eq 1 ]; then
  hr "Trạng thái hiện tại"
  printf 'kernel: %s\ncmdline: %s\n' "$(uname -r)" "$(cat /proc/cmdline)"
  printf 'ucode/firmware: %s\n' "$(pacman -Q intel-ucode linux-firmware 2>/dev/null | paste -sd' ')"
  printf 'bios: %s %s\n' "$(cat /sys/class/dmi/id/bios_version)" "$(cat /sys/class/dmi/id/bios_date)"
  printf 'cpu: %s / %s / epp=%s\n' "$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_driver)" "$(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor)" "$(cat /sys/devices/system/cpu/cpu0/cpufreq/energy_performance_preference 2>/dev/null)"
  sysctl vm.swappiness vm.page-cluster vm.vfs_cache_pressure kernel.split_lock_mitigate kernel.nmi_watchdog net.ipv4.tcp_congestion_control net.core.default_qdisc 2>/dev/null
  printf 'thp: %s\n' "$(cat /sys/kernel/mm/transparent_hugepage/enabled)"
  printf 'nvme sched: %s\n' "$(cat /sys/block/nvme0n1/queue/scheduler 2>/dev/null)"
  i="$(ls /sys/class/net | grep -m1 '^wl')"; printf 'wifi powersave (%s): %s\n' "${i:-none}" "$( [ -n "$i" ] && command -v iw >/dev/null && iw dev "$i" get power_save || echo 'n/a (cài iw)')"
  printf 'sched_ext: %s\n' "$(cat /sys/kernel/sched_ext/root/ops 2>/dev/null || echo none)"
  printf 'boot: %s\n' "$(systemd-analyze 2>/dev/null | head -1)"
  exit 0
fi

hr "Tầng 0 — Firmware/BIOS (làm tay, ngoài OS)"
cat <<'TXT'
   BIOS Acer Nitro AN515-58: hiện V2.19 (12/01/2025). Kiểm tra bản mới nhất ở acer.com/support (nhập serial/SNID),
   cập nhật khi cắm sạc; KHÔNG cập nhật khi pin yếu. Chỉ cần làm một lần, trước hoặc sau cài đều được.
   linux-firmware + intel-ucode: lấy bản mới nhất từ repo (pacman -Syu); ucode nạp rất sớm lúc boot.
   NVMe Micron 3400: firmware cập nhật qua tiện ích Micron/Acer; fwupd chỉ hữu ích nếu thiết bị có trong LVFS.
TXT
command -v fwupdmgr >/dev/null && { sys fwupdmgr refresh --force; echo "   xem: fwupdmgr get-updates"; } || echo "   (tuỳ chọn) sudo pacman -S fwupd  rồi  fwupdmgr get-updates"

hr "Tầng 1 — Kernel/bootloader (CHỈ IN, tự sửa theo bootloader)"
cat <<'TXT'
   CachyOS + Limine: thêm vào /etc/default/limine
        KERNEL_CMDLINE[default]+="nvidia-drm.modeset=1 nvidia-drm.fbdev=1 threadirqs usbcore.autosuspend=-1 nowatchdog"
   rồi: sudo limine-update   (hoặc limine-mkinitcpio / limine-entry-tool tuỳ bản CachyOS)
   intel_iommu=on: chỉ cần khi passthrough thiết bị (VM). Nếu có dùng thì thêm iommu=pt; nếu không, bỏ hẳn.
   KHÔNG đặt mặc định: mitigations=off, isolcpus, nohz_full (đổi bảo mật/ổn định, cần đo trước).
TXT

hr "Tầng 2 — Bộ nhớ, scheduler, mạng (sysctl: chỉ dòng đang khác)"
SYSCTL="$(delta_sysctl <<'EOF'
vm.page-cluster=0
vm.vfs_cache_pressure=50
vm.max_map_count=2147483642
kernel.nmi_watchdog=0
kernel.split_lock_mitigate=0
net.core.default_qdisc=fq
net.ipv4.tcp_congestion_control=bbr
net.ipv4.tcp_fastopen=3
net.ipv4.tcp_mtu_probing=1
fs.inotify.max_user_watches=1048576
EOF
)"
if [ -n "$SYSCTL" ]; then
  printf '# deep-optimize.sh: chỉ giá trị khác mặc định hệ thống lúc áp dụng\n%s\n' "$SYSCTL" | put /etc/sysctl.d/99-deep.conf
  if [ $APPLY -eq 1 ]; then sys modprobe tcp_bbr; sys sysctl --system >/dev/null; fi
else echo "   mọi sysctl đã đúng giá trị"; fi
printf 'w /sys/kernel/mm/transparent_hugepage/enabled - - - - madvise\n' | put /etc/tmpfiles.d/deep-thp.conf

hr "Tầng 3 — Wi-Fi (Killer AX1650i, iwlwifi/iwlmvm): tắt tiết kiệm điện gây jitter"
printf 'options iwlwifi power_save=0\noptions iwlmvm power_scheme=1\n' | put /etc/modprobe.d/iwlwifi-deep.conf
printf '[connection]\nwifi.powersave = 2\n' | put /etc/NetworkManager/conf.d/wifi-powersave-off.conf

hr "Tầng 4 — GPU NVIDIA (RTX 3050, nvidia-open)"
printf 'options nvidia NVreg_PreserveVideoMemoryAllocations=1 NVreg_TemporaryFilePath=/var/tmp\n' | put /etc/modprobe.d/nvidia-deep.conf
for u in nvidia-suspend.service nvidia-resume.service nvidia-hibernate.service; do
  systemctl list-unit-files "$u" 2>/dev/null | grep -q "^$u" && sys systemctl enable "$u"; done
echo "   (cần sudo mkinitcpio -P hoặc lệnh tương ứng của CachyOS để modprobe options vào initramfs nếu nvidia nằm trong initramfs)"

hr "Tầng 5 — Lưu trữ"
sys systemctl enable --now fstrim.timer
echo "   btrfs: giữ noatime,compress=zstd:5,discard=async (installer CachyOS đặt sẵn). Kiểm tra: findmnt -no OPTIONS /"

hr "Tầng 6 — systemd/userspace"
printf '[Journal]\nSystemMaxUse=200M\nRuntimeMaxUse=64M\nCompress=yes\n' | put /etc/systemd/journald.conf.d/deep.conf
printf '[Coredump]\nStorage=none\nProcessSizeMax=0\n' | put /etc/systemd/coredump.conf.d/deep.conf
printf '[Manager]\nDefaultTimeoutStopSec=10s\nDefaultTimeoutStartSec=30s\nDefaultLimitNOFILE=1048576\n' | put /etc/systemd/system.conf.d/deep.conf
systemctl is-enabled NetworkManager-wait-online.service 2>/dev/null | grep -q enabled && {
  echo "   NetworkManager-wait-online đang bật (chặn boot chờ mạng) -> tắt"; sys systemctl disable NetworkManager-wait-online.service; }

hr "Tầng 7 — CPU/scheduler (CachyOS)"
cat <<'TXT'
   Gói CachyOS đã build x86-64-v3 (i5-12500H hỗ trợ AVX2, không có AVX-512 nên KHÔNG dùng v4) — installer tự chọn repo v3.
   sched_ext: scxctl switch --sched lavd --mode gaming   ⚠ kiểm tra cú pháp bằng 'scxctl --help' trên bản đã cài.
   Nguồn/pin: giữ governor performance + EPP khi cắm sạc, balance_power khi dùng pin (power-profiles-daemon).
TXT

echo; [ $APPLY -eq 0 ] && echo "Đây là dry-run. Thêm --apply để áp dụng. Trước/sau: $0 --verify > file." || echo "Đã áp dụng. Khởi động lại để nạp modprobe/tmpfiles/cmdline, rồi chạy --verify."
