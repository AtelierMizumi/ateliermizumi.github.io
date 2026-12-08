#!/usr/bin/env bash
# btrfs-guard.sh — giữ root trong tầm kiểm soát trên btrfs. MẶC ĐỊNH CHỈ MÔ PHỎNG:  ./btrfs-guard.sh [--apply]
# Làm: (1) snapper root: tắt timeline, giới hạn số snapshot  (2) journald ≤500M  (3) paccache giữ 2 bản  (4) scrub hàng tháng
#      (5) cảnh báo dung lượng (disk-guard)  (6) công cụ: compsize, btrfs-assistant
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; F="$HERE/files-btrfs"; APPLY=0; [ "${1:-}" = "--apply" ] && APPLY=1
do_(){ if [ $APPLY -eq 1 ]; then "$@"; else echo "   [dry-run] $*"; fi; }
[ "$(id -u)" -ne 0 ] || { echo "Chạy bằng user thường."; exit 2; }
[ "$(findmnt -no FSTYPE /)" = btrfs ] || { echo "Root không phải btrfs — không cần script này."; exit 0; }
echo "== 1) snapper (config 'root')"
if snapper list-configs 2>/dev/null | grep -q '^root'; then
  echo "   hiện tại: $(snapper -c root get-config 2>/dev/null | grep -E 'TIMELINE_CREATE|NUMBER_LIMIT |NUMBER_LIMIT_IMPORTANT' | tr -s ' ' | tr '\n' ';')"
  do_ sudo snapper -c root set-config TIMELINE_CREATE=no NUMBER_CLEANUP=yes NUMBER_LIMIT=14 NUMBER_LIMIT_IMPORTANT=6 EMPTY_PRE_POST_CLEANUP=yes
  do_ sudo systemctl disable --now snapper-timeline.timer
  do_ sudo systemctl enable --now snapper-cleanup.timer
else echo "   chưa có config snapper 'root' (sudo snapper -c root create-config / rồi chạy lại)"; fi
echo "== 2) journald + paccache"
do_ sudo install -Dm644 "$F/etc/systemd/journald.conf.d/size.conf" /etc/systemd/journald.conf.d/size.conf
do_ sudo install -Dm644 "$F/etc/systemd/system/paccache.service.d/keep2.conf" /etc/systemd/system/paccache.service.d/keep2.conf
do_ sudo systemctl daemon-reload; do_ sudo systemctl enable --now paccache.timer
echo "== 3) scrub hàng tháng (btrfs-progs) + công cụ"
do_ sudo systemctl enable --now 'btrfs-scrub@-.timer'
do_ sudo pacman -S --needed compsize btrfs-assistant
echo "== 4) disk-guard (cảnh báo ≥85%)"
do_ install -Dm755 "$F/home/.local/bin/disk-guard" "$HOME/.local/bin/disk-guard"
do_ install -Dm644 "$F/home/.config/systemd/user/disk-guard.service" "$HOME/.config/systemd/user/disk-guard.service"
do_ install -Dm644 "$F/home/.config/systemd/user/disk-guard.timer" "$HOME/.config/systemd/user/disk-guard.timer"
do_ systemctl --user daemon-reload; do_ systemctl --user enable --now disk-guard.timer
[ $APPLY -eq 0 ] && echo && echo "Dry-run. Thêm --apply để áp dụng."
echo; echo "Xem dung lượng thật:  sudo btrfs filesystem usage /   |   sudo compsize -x /   |   snapper -c root list"
