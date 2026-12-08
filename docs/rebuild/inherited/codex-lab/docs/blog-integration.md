# Bàn giao Midnight Atelier Companion

Lab ở `/home/thuanc177/Projects/Experiments/midnight-atelier-codex`.

```sh
npm ci
npm run dev
npm run build
npm run preview
COMPANION_STATIC=1 npm test
```

Dev dùng `http://127.0.0.1:4385/` cho rig study và `http://127.0.0.1:4385/listening/` cho companion. `npm run preview` in port trống của server tĩnh. Static test host phục vụ `dist-companion/` làm site root và trả 404 thực. Bản preview loopback chứa model mẫu.

| Vite static | Đích trong Astro | Nội dung |
|---|---|---|
| `/` | `src/pages/index.astro` | Menu HTML, poster có sẵn, VRM import sau first paint |
| `/projects/mizu-l2d/` | `src/pages/projects/mizu-l2d.astro` | Hai preview, caption và shot 3/4 |
| `/archives/` | `src/pages/archives/index.astro` | Tiêu đề/link, filter chủ đề |
| `/posts/window-manager-typescript-state-to-rectangles/` | `src/pages/posts/[slug].astro` | Nội dung collection, permalink, title/date/categories/tags gốc, TOC |
| `/about/` | `src/pages/about.astro` | Bio và chân dung |

1. Giữ một body layout Astro chung, dùng `ClientRouter` cho điều hướng nội bộ. Để HTML bài là route độc lập. Dùng một phần tử audio có tên ổn định như `transition:persist="companion-audio"` trên mọi route. Giữ URL nguồn audio bất biến giữa các trang và ràng buộc transport với media events của đúng instance. Gắn hoặc refresh phần điều khiển sau `astro:page-load`. Kiểm tra identity, playhead qua loop, reload im lặng, pause rồi Back, và fallback document. Cơ chế Astro là phương án tích hợp theo tài liệu, cần đo thật sau khi tích hợp. [Astro View Transitions](https://docs.astro.build/en/guides/view-transitions/)
2. Dùng kết quả `resolveShot` và cùng catalog poster ở shell. Mount scene client-only cho Home và Projects, tái sử dụng renderer khi chuyển giữa hai route và dispose khi vào route tĩnh. So sánh việc di chuyển canvas với render fallback. Đo bundle cold post từ module graph và network. Với reduced motion hoặc lỗi WebGL/model, dùng poster tương ứng avatar và palette.
3. Dùng style bài và kiểm tra focus, history, 44 px touch target, màn 320, zoom 200%, no-JS, hai mobile variant. Chạy Lighthouse mobile ba lượt cold cho Home và bài cùng cấu hình. Giữ hiệu ứng dưới 400 ms sau khi main sẵn sàng. Dựng preview tích hợp trước khi nghiên cứu cutover RSS, sitemap, CNAME và URL category/tag.

## Nguồn và phạm vi assets

| Tài sản | Nguồn/credit | Phạm vi handover |
|---|---|---|
| `Twist.vrm` và ảnh dẫn xuất | VRM1 Constraint Twist Sample, © 2022 pixiv Inc. VRM metadata cho phép modification và redistribution theo [VRM Public License 1.0](https://vrm.dev/licenses/1.0/) và ràng buộc usage trong metadata. [three-vrm](https://github.com/pixiv/three-vrm) | Model mẫu trong bản local. Xác nhận phạm vi sử dụng và credit nếu chọn phát hành. |
| `Alicia.vrm` và ảnh dẫn xuất | Alicia Solid, DWANGO Co., Ltd. VRM-0 metadata trỏ [điều khoản riêng](http://3d.nicovideo.jp/alicia/rule.html). Nguồn mẫu [UniVRMTest](https://github.com/vrm-c/UniVRMTest). | Local. Trang điều khoản chưa xác minh được. Thay bằng avatar có quyền rõ trước khi đưa lên web. |
| Loop `nocturne.wav` | Fixture của prototype `/listening/`, 8 giây PCM mono, 16 kHz. | Local. Dùng track gốc có credit hoặc track có giấy phép được xác nhận để phát hành. |
| `architecture.webp`, `telemetry.webp` | Ảnh showcase từ repo mizu-l2d của AtelierMizumi. [Repo dự án](https://github.com/AtelierMizumi/mizu-l2d) | Giữ credit và xác nhận quyền sử dụng các screenshot trong bản phát hành. |
| Be Vietnam Pro, Instrument Serif, JetBrains Mono | SIL OFL 1.1. Các file thông báo từ [Google Fonts](https://github.com/google/fonts). | Có thể kèm trong bản phát hành cùng thông báo OFL. |
| Bài Window Manager và bio | Snapshot Markdown của repo blog và `_tabs/about.md`; metadata bỏ trạng thái chỉ dùng cho workflow nội bộ. | Ánh xạ từ nguồn blog khi tích hợp. |
| UI, ghế, capsule, headset và water shader | Dựng trong lab. | Có thể chuyển sang slice dưới quyền của chủ dự án. |
| Video, frame phân tích, raw render, log | Tư liệu nghiên cứu local. | Nằm ngoài artifact static. |

Danh mục trên phân biệt phạm vi quyền cho từng asset. Build preview giữ cả hai sample để kiểm chứng rig. Quyết định dùng asset production và tích hợp thuộc chủ dự án.
