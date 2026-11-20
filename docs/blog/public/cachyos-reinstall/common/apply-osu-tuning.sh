#!/usr/bin/env bash
# apply-osu-tuning.sh — áp dụng cấu hình tinh chỉnh độ trễ. MẶC ĐỊNH CHỈ MÔ PHỎNG.
#   ./apply-osu-tuning.sh                 # dry-run
#   ./apply-osu-tuning.sh --apply         # áp dụng (phần hệ thống sẽ hỏi sudo)
#   ./apply-osu-tuning.sh --apply --cachyos   # bỏ sysctl/udev (cachyos-settings đã có)
#   --user-only | --system-only                # chỉ phần ~/.config, hoặc chỉ phần cần sudo
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; F="$HERE/files"; APPLY=0; CACHY=0; ONLY=all
for a in "$@"; do case "$a" in --apply) APPLY=1;; --cachyos) CACHY=1;; --user-only) ONLY=user;; --system-only) ONLY=system;; -h|--help) sed -n '2,6p' "$0"; exit 0;; esac; done
# Tự nhận diện CachyOS: không cài udev rule scheduler (cachyos dùng kyber cho NVMe)
pacman -Q cachyos-settings >/dev/null 2>&1 && CACHY=1
STAMP="$(date +%F-%H%M%S)"; do_(){ if [ $APPLY -eq 1 ]; then "$@"; else echo "   [dry-run] $*"; fi; }
[ "$(id -u)" -ne 0 ] || { echo "Chạy bằng user thường (script tự gọi sudo cho phần hệ thống)."; exit 2; }

if [ "$ONLY" != system ]; then
echo "== 1) Cấu hình người dùng (~/.config): pipewire, pipewire-pulse, wireplumber"
while IFS= read -r -d '' src; do
  rel="${src#$F/home/}"; dst="$HOME/$rel"; do_ mkdir -p "$(dirname "$dst")"
  [ -e "$dst" ] && ! cmp -s "$src" "$dst" && do_ cp -a "$dst" "$dst.bak.$STAMP"
  do_ install -m644 "$src" "$dst"; echo "   -> $dst"
done < <(find "$F/home" -type f -print0)
# file cũ 99-low-latency.conf (256/128/512) sẽ ĐÈ cấu hình mới vì số lớn hơn => cất đi
OLD="$HOME/.config/pipewire/pipewire.conf.d/99-low-latency.conf"
[ -e "$OLD" ] && { echo "   phát hiện $OLD (sẽ đè 10-osu-lowlatency.conf) -> đổi tên .disabled"; do_ mv "$OLD" "$OLD.disabled.$STAMP"; }

fi
if [ "$ONLY" != user ]; then
echo "== 2) Cấu hình hệ thống (sudo)"
SYS=(etc/modules-load.d/ntsync.conf)
[ $CACHY -eq 0 ] && SYS+=(etc/sysctl.d/99-osu-latency.conf etc/udev/rules.d/60-io-schedulers.rules)
[ $CACHY -eq 1 ] && SYS+=(etc/sysctl.d/99-osu-latency.conf)  # bản rút gọn, chỉ phần cachyos không có
for rel in "${SYS[@]}"; do echo "   -> /$rel"; do_ sudo install -Dm644 "$F/$rel" "/$rel"; done
[ $APPLY -eq 1 ] && { sudo sysctl --system >/dev/null 2>&1; sudo udevadm control --reload; sudo udevadm trigger --subsystem-match=block; sudo modprobe ntsync 2>/dev/null; }

echo "== 3) Nhóm 'realtime' (quyền ưu tiên thời gian thực cho PipeWire/game)"
getent group realtime >/dev/null && do_ sudo gpasswd -a "$USER" realtime || echo "   chưa có nhóm realtime (cài gói realtime-privileges)"

fi
if [ "$ONLY" != system ]; then
echo "== 4) Wrapper chạy osu! (~/.local/bin)"
for w in osu-lazer-lowlat osu-stable-lowlat; do do_ install -Dm755 "$HERE/bin/$w" "$HOME/.local/bin/$w"; echo "   -> ~/.local/bin/$w"; done

echo "== 5) Khởi động lại PipeWire (nếu --apply)"
[ $APPLY -eq 1 ] && systemctl --user restart pipewire pipewire-pulse wireplumber 2>&1 | head -2
fi
echo; echo "Tham số kernel (tự thêm thủ công, theo bootloader): $F/kernel-cmdline-osu.txt"
[ $APPLY -eq 0 ] && echo "Đây là dry-run. Thêm --apply để áp dụng."
echo "Kiểm tra sau áp dụng:  pw-metadata -n settings | grep quantum ;  pactl info | grep 'Default Sink' ;  cat /sys/block/nvme0n1/queue/scheduler"
