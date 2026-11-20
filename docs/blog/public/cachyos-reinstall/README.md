# Cấu hình cài lại CachyOS (bản công khai một phần)

Một phần cấu hình và ghi chú đo từ lần cài lại ngày 17–18/11/2026 (máy Acer Nitro AN515-58, i5-12500H, RTX 3050 Mobile, CachyOS kernel 7.3.4). Đây là ảnh chụp để tham khảo, **không phải bộ cài chạy độc lập**: các script giả định đúng phần cứng và bố cục ổ của máy này. Script mặc định chỉ mô phỏng (dry-run); đọc kỹ trước khi dùng `--apply`.

Có gì:
- `OSU-LATENCY.md`: phân tích từng tầng độ trễ osu! và số đo A/B âm thanh (có mức bằng chứng A/B/C cho từng khẳng định).
- `BTRFS-LAYOUT.md`: bố cục subvolume btrfs, vì sao snapshot mặc định làm root phình, cách giữ trong tầm kiểm soát.
- `common/deep-optimize.sh`, `apply-osu-tuning.sh`, `btrfs-guard.sh`, `bin/`, `files/`, `files-btrfs/`: script và file cấu hình (PipeWire, sysctl, udev, journald).

Cố ý không đưa vào: mật khẩu và khóa backup, cấu hình tài khoản, danh sách gói đầy đủ, kế hoạch backup chi tiết, và dữ liệu của các dự án khác.
