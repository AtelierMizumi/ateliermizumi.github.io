# Bố cục btrfs có làm root phình nhanh hơn bạn kiểm soát được không?

Mức bằng chứng: **[A]** đo trên máy bạn · **[C]** tính toán/giả thuyết (cần kiểm tra sau cài).

## Kết luận
1. **Nỗi đau cũ (root đầy trong khi home còn trống) sẽ không còn:** btrfs dùng *một pool chung*; `@` (root) và `@home` chia sẻ chỗ trống, không có ranh giới LV cố định. Không cần resize nữa. [C]
2. **Nhưng root vẫn có thể phình** theo một cách khác — **snapshot**. Dữ liệu root của bạn đổi rất nhanh (xem dưới), nên cấu hình snapshot mặc định sẽ là thủ phạm chính. Đã chuẩn bị `btrfs-guard.sh` để giữ nó trong tầm kiểm soát.
3. **Nén (zstd:1) giúp rõ rệt:** 40 GB root hiện tại sẽ còn khoảng 16–20 GB. [A]

## Số liệu thật của máy bạn [A]
- Root hiện tại: `/usr` 24G + `/opt` 8.6G + `/var` 7.5G (trong đó cache pacman 3.6G) ≈ 40G.
- **Tốc độ "ghi lại" của root: ≈ 25 GiB / 30 ngày** (cộng kích thước các gói nâng cấp trong `pacman.log`, top 40 gói). Chủ yếu là app Electron/AUR: VS Code ≈ 5.4G, Antigravity ≈ 3.3G, claude-code ≈ 2.1G, Chrome ≈ 1.8G, Signal ≈ 1.4G, headers kernel ≈ 2.6G.
- **91 lần `pacman -Syu` trong 30 ngày** (≈ 3 lần/ngày). Mỗi giao dịch pacman sẽ tạo một cặp snapshot nếu cài `snap-pac`.
- Mức nén đo thực tế (tar | zstd -1): `/opt/codex-desktop` 2.39×, `dsh-desktop` 2.78×, `/usr/share/steam` 2.61×, `/usr/lib/modules` 1.87× (tiết kiệm 46–64%). btrfs nén theo khối 128 KiB nên thực tế kém hơn chút.

## Vì sao snapshot mặc định nguy hiểm với bạn [C]
Snapshot *ghim* các khối cũ. Phần bị ghim ≈ lượng dữ liệu đã đổi kể từ snapshot cũ nhất còn giữ.
- Cấu hình mặc định của snapper (timeline hàng giờ/ngày/tháng/năm + `NUMBER_LIMIT=50`) có thể giữ snapshot **hàng chục tháng**: 25 GiB/tháng × 10 tháng ≈ **250 GiB thô (~100–130 GiB sau nén)** — vượt cả root 77G hiện tại.
  *(Tôi không kiểm chứng được archinstall ghi cấu hình snapper nào; kiểm tra bằng `snapper -c root get-config`.)*
- Cấu hình đề xuất: tắt timeline, `NUMBER_LIMIT=14` (≈ 7 cặp trước/sau), `NUMBER_LIMIT_IMPORTANT=6`, dọn cặp rỗng. Nếu nâng cấp **một lần/ngày** (`pkg up`), tầm rollback ≈ 1 tuần và phần bị ghim ≈ 25/30 × 7 ≈ **6 GiB thô (~2,5–3 GiB nén)**. Nếu vẫn nâng cấp 3 lần/ngày, tầm rollback chỉ ≈ 2 ngày (ghim ≈ 1,9 GiB thô).

## Bố cục subvolume đã chọn (archinstall)
| Subvolume | Mount | Vì sao |
|---|---|---|
| `@` | `/` | Có snapshot (snapper) |
| `@home` | `/home` | **Không** snapshot mặc định (Steam/osu!/cache biến động lớn) |
| `@log` | `/var/log` | Nhật ký không cần quay lui |
| `@pkg` | `/var/cache/pacman/pkg` | Cache gói: ra khỏi snapshot |
| `@docker` | `/var/lib/docker` | Image/volume lớn, đổi liên tục |
| `@libvirt` | `/var/lib/libvirt` | Image VM |

**Không tách `/opt`/`/usr` ra subvolume riêng**: quay lui root phải khớp với `/var/lib/pacman` (cơ sở dữ liệu gói); tách ra sẽ làm hệ thống lệch trạng thái sau rollback.
**Cân nhắc sau:** `@osu`/`@games` riêng (không snapshot, `compression none`) cho dữ liệu osu!/Steam nếu đưa vào home.

## Giữ trong tầm kiểm soát — `common/btrfs-guard.sh`
Mặc định chỉ mô phỏng; `--apply` để áp dụng:
1. Snapper: `TIMELINE_CREATE=no`, `NUMBER_LIMIT=14`, `NUMBER_LIMIT_IMPORTANT=6`, `EMPTY_PRE_POST_CLEANUP=yes`; bật `snapper-cleanup.timer`.
2. journald `SystemMaxUse=500M`; `paccache` giữ 2 bản.
3. `btrfs scrub` hàng tháng (timer có sẵn trong btrfs-progs) + cài `compsize`, `btrfs-assistant`.
4. `disk-guard` (timer người dùng, mỗi 30 phút): thông báo desktop khi pool ≥ 85% (nghiêm trọng ≥ 92%).

## Bảng lệnh "xem là biết"
| Muốn biết | Lệnh |
|---|---|
| Dung lượng thật của pool | `sudo btrfs filesystem usage /` (đừng tin riêng `df`) |
| Dữ liệu thô vs sau nén | `sudo compsize -x /` |
| Snapshot đang giữ gì | `snapper -c root list` · `sudo btrfs qgroup` *(chỉ nếu bật quota; không khuyến nghị)* |
| Dọn snapshot theo luật | `sudo snapper -c root cleanup number` |
| Gói/cache/log | `paccache -d -k2` · `journalctl --disk-usage` · `docker system df` |
| Cân bằng khi báo hết chỗ giả | `sudo btrfs balance start -dusage=50 -musage=50 /` |

## Rủi ro btrfs cần biết
- `df` có thể báo còn chỗ trong khi metadata đã cạn → dùng `btrfs filesystem usage`; xử lý bằng `balance` với `usage` thấp.
- Không bật **quota/qgroup** chỉ để giới hạn snapshot (phạt hiệu năng); dùng giới hạn số lượng như trên.
- Tệp VM/DB lớn nên `chattr +C` *trước khi* tạo (đã có `@libvirt`, `@docker` riêng).
