# Midnight Atelier Companion — Implementation Plan

> Bàn giao cho Sol 6.2. Khi được giao triển khai, làm tuần tự M1 → M5 trong lab, RED → GREEN từng hành vi. Chỉ đánh dấu checkbox khi đã lưu bằng chứng.

**Mục tiêu** Người đọc bật nhạc ở Home, đi qua Archive, đọc một bài thật rồi Back về đúng chỗ. Cùng một nhân vật đi theo hành trình, cùng bản nhạc tiếp tục phát và người đọc luôn chạm được nút pause.

**Kiến trúc đề xuất** HTML tĩnh theo URL là nguồn nội dung. Khi JavaScript sẵn sàng, một document shell giữ audio và thay nội dung chính khi điều hướng nội bộ. Home và Projects có thể dùng VRM. Trang đọc dùng poster render từ cùng avatar, palette và pose ngồi.

**Stack** Vite, HTML, History API, HTMLAudioElement, three.js, three-vrm, Node test và playwright-core.

**Spec và phạm vi** Đọc RESEARCH.md trong lab và mục 10 của ~/Projects/Apps/ateliermizumi.github.io/docs/rebuild/2026-11-18-midnight-atelier-design-formula.md. Các đường dẫn triển khai dưới đây tính từ lab. Blog và atelier-ds chỉ dùng làm nguồn tham chiếu.

## Hiện trạng và ràng buộc

listening/index.html đang thay nội dung theo hash, dùng một audio loop và một listener.png cố định. lab.js có hai avatar cùng hai shot, portrait.js dựng pose ngồi riêng. Việc đổi avatar trong lab chưa làm thay ảnh bên player. Thành công trên hash chưa chứng minh điều hướng URL thật.

Giữ body bài 17–18 px, line-height 1.6, tối đa 70 ký tự mỗi dòng. Mở thẳng bài phải đọc được khi tắt JS. Khi vào thẳng bài, số request VRM bằng 0. Player bắt đầu ở trạng thái im lặng. Sample model, video nghiên cứu chỉ dùng trong lab. Tài sản cho bản xuất bản cần ghi tác giả và quyền sử dụng. Giữ mọi thay đổi trong lab tới khi chủ dự án yêu cầu tích hợp.

## Hợp đồng bàn giao

- Working directory là ~/Projects/Experiments/midnight-atelier-codex. Hai demo / và /listening/ đang có người dùng; giữ entry rig study ở / khi chạy dev từ lab. Thành phẩm static lấy listening/ làm site root với URL /, /archives/, /projects/mizu-l2d/, /posts/window-manager-typescript-state-to-rectangles/ và /about/. Kiểm tra cả Home → Projects → bài lẫn Home → Archive → bài.
- Spec nguồn bổ sung nằm ở docs/rebuild/2026-11-16-midnight-atelier-slice-spec.md trong repo blog. Vite là công cụ kiểm chứng companion; bàn giao ghi cách ánh xạ persistent audio sang Astro của slice. Chỉ tuyên bố Astro hoạt động sau một lần tích hợp và đo thật.
- Trong fixture Projects, dùng thông tin mizu-l2d có nguồn và tối thiểu hai preview có thể chọn. Archive có ít nhất một filter thật. Kiểm tra selection thay preview hoặc kết quả, focus và camera giữ ổn định. About có bio với nguồn hoặc ghi rõ nội dung demo.
- Dependencies hiện có trong package-lock.json. Verify node, npm, playwright-core và Chrome (máy hiện tại có /usr/bin/google-chrome-stable). Test harness khởi chạy server trên loopback ở port trống, chờ HTTP ready, đóng đúng process do test tạo. Không dựa vào phiên dev đang chạy. Ghi command, phiên bản và viewport trong docs/evidence/.
- Mỗi milestone tự sửa lỗi và chạy lại tới khi có bằng chứng. Không commit, push, deploy, liên hệ tester hoặc sửa workspace Claude. Trường hợp mất quyền truy cập hay thiếu quyền phát hành asset, dùng fixture local và ghi rõ giới hạn bàn giao.

## Review focus

Back lúc audio đang pause (M1), hai URL được mở liên tiếp trước khi fetch hoàn tất (M1), nút cuối bài bị dock che khi zoom (M2), phụ kiện hoặc tay cắt vào mặt khi đổi avatar (M3), deep link trên host tĩnh khi JS lỗi (M5).

## M1 · Nhạc liên tục và lịch sử đọc

Phụ thuộc: độc lập. Tạo listening/navigation.js, listening/archives/index.html và listening/posts/window-manager-typescript-state-to-rectangles/index.html. Dùng listening/index.html làm shell đầu tiên. Render bản đầy đủ từ _posts/2026-11-10-window-manager-typescript-state-to-rectangles.md của repo blog. Đối chiếu thứ tự 7 heading cấp hai, nội dung code block, bảng và metadata với nguồn. Interface: navigate(url, historyMode) cập nhật main, title, focus và scroll, giữ nguyên audio.

- [x] Viết tests/navigation.test.mjs với node:test và playwright-core. Bật nhạc, đi Home → Archive → bài bằng link, so sánh identity của audio và playhead ngay trước/sau navigation (tính modulo duration cho loop 8 giây, đối chiếu thời gian thực trôi qua); bắt loadstart/emptied hoặc seek bất ngờ. Pause rồi Back, kiểm tra trạng thái pause, URL, focus về link đã mở và scroll Archive. Tạo đủ chiều cao danh sách trong test để scroll thực sự khác 0.
- [x] Chạy node --test tests/navigation.test.mjs với server do test harness quản lý. Xác nhận RED ở navigation thật.
- [x] Implement history, popstate, hủy request cũ, giữ native link khi mở tab mới và fallback full navigation khi fetch lỗi.
- [x] Chạy lại test, thêm case bấm hai link liên tiếp với response đầu về sau. URL, heading và title đều thuộc link cuối.

## M2 · Đọc và điều khiển player bằng một tay

Phụ thuộc M1. Tạo listening/player.js và listening/player.css. bindPlayer(audio, dock) đồng bộ control với media events. Giữ một nút play/pause dễ nhận biết khi player thu nhỏ. Màn hình rộng đặt dáng ngồi ở lề, mobile thu thành chân dung và nút viên thuốc. Cho phép thu gọn phần nhân vật mà vẫn pause được.

- [x] Viết tests/reader.test.mjs. Ở 390 và 1280 px, Tab đến player, Space đổi trạng thái; khi audio lỗi hiển thị thao tác thử lại. Cuộn tới cuối bài, link cuối không giao vùng dock.
- [x] Chạy node --test tests/reader.test.mjs, ghi assertion RED; implement dock và padding cuối bài có tính safe-area.
- [x] Chạy lại tới GREEN; kiểm tra thêm viewport 320 px, zoom 200%, reduced-motion, mở trực tiếp bài với JS tắt và network log không tải VRM.

- [x] Kiểm tra touch target ≥ 44 px, accessible name lúc play/pause, focus hiện rõ, retry sau lỗi file, và media im lặng khi reload. Ghi ảnh zoom 200% riêng với test viewport hẹp. Âm thanh UI và nhạc là hai trạng thái riêng; pause hiệu ứng nền cũng độc lập với pause nhạc.

## M3 · Một rig, năm cách xuất hiện

Độc lập với M1. Tạo shots.js, dùng chung cho lab.js và portrait.js. resolveShot(route, avatarProfile, aspect) trả pose normalized bones, camera target và crop. Profile có camera offset, mapping skin/hair/cloth/ink/water và poster theo avatar.

| Màn hình | Hành động chính | Shot và vị trí |
|---|---|---|
| Home | Chọn nơi đến | Cận mặt, ánh nhìn dẫn về menu, player cạnh tay |
| Projects | So sánh screenshot | Góc 3/4 cạnh caption, giữ camera khi lướt gallery |
| Archive | Lọc và quét tiêu đề | Bust cạnh heading, giữ pose khi đổi filter |
| Bài | Đọc và cuộn | Ngồi nghe nhạc ngoài cột chữ, poster tĩnh |
| About | Đọc giới thiệu | Chân dung ngang tầm mắt cạnh bio |

- [x] Viết tests/shots.test.mjs cho 5 route × 2 profile. Filter/gallery giữ shot, hai aspect cho crop phù hợp. Chạy node --test tests/shots.test.mjs và ghi RED.
- [x] Implement preset, thử VRM 0 và VRM 1 với cùng normalized pose; render poster riêng mỗi avatar. Chạy lại test tới GREEN.
- [x] Chụp contact sheet cả hai avatar tại 390 và 1280 px. Kiểm tra tay–mặt, chân–mép ghế, mắt–heading và độ rõ của capsule. Ghi từng shot cần offset vào profile.
- [x] Đối chiếu hai render cùng camera: tint thường và water mask lấy mẫu theo screen UV. Chọn bản còn thấy rõ mắt và cạnh hàm ở frame vân nước sáng nhất. Lưu ảnh cạnh nhau và quyết định vào RESEARCH.md.

- [x] Định nghĩa avatarId, paletteId và danh mục poster theo cả hai khóa. Cung cấp ít nhất hai palette định danh chuyển được trong companion. Test đổi cả hai ở Home, vào bài qua Projects, rồi Back. Xác nhận đúng ảnh ở dock bằng ảnh chụp, giữ audio và không tải VRM khi mở trực tiếp bài. Với palette tùy ý từ color picker của rig study, giới hạn bản companion ở các palette có poster tương ứng và ghi rõ phạm vi. Test profile thiếu material tùy chọn: dùng màu gốc ở vùng đó, layout vẫn hoạt động.
- [x] Ghi brief cho avatar gốc (silhouette, vị trí capsule, các bone/phụ kiện riêng), hướng dẫn thay một VRM mới bằng profile và poster, cùng phần nào dùng lại được với VRMA. V1 dùng hai model mẫu. Import VMD/IK và sản xuất avatar gốc là các hạng mục sau lát cắt này.

## M4 · Chuyển cảnh và kiểm chứng với người đọc

Phụ thuộc M2, M3. Trong listening/navigation.js, gắn shot theo route sau khi main sẵn sàng. Đổi từ avatar 3D sang poster cùng palette; reduced-motion hiển thị ngay trạng thái cuối. Tạo tests/companion.test.mjs.

- [x] Viết test đổi avatar → mở bài → Back. Assert poster khớp avatar, audio giữ playhead và focus đến main. Chạy node --test tests/companion.test.mjs để thấy RED.
- [x] Nối profile vào dock, giải phóng render loop khi rời màn 3D. Chạy lại tới GREEN; thu trace xác nhận canvas ngừng vẽ lúc đọc.
- [x] Thử hai bố cục mobile: dáng ngồi nhỏ và capsule có chân dung. Đề xuất thử với 5 người: tìm một bài trong 5 giây, cuộn qua code, dừng nhạc rồi quay lại. Chọn bố cục nếu ít nhất 4/5 tìm bài và pause không cần gợi ý, mọi người đọc được dòng cuối. Ghi quan sát thật và lý do chọn vào docs/reading-trial.md. Sol lập protocol và test cả hai variant bằng trình duyệt. Nếu chưa có người thử, ghi “chưa thử với người đọc”, dùng capsule làm mặc định tạm thời và chuyển sang M5. Chỉ kết luận về sở thích khi có dữ liệu thật.

- [x] Ghi trace chuyển Home → bài. Link và chữ nhận input ngay khi HTML sẵn sàng, phần animation vào bài kết thúc trong 400 ms; khi reduced-motion bật, dùng poster tĩnh và bỏ camera move. Khi WebGL hoặc VRM load lỗi, link, ảnh dự phòng và player vẫn hoạt động. Khi audio đang pause, tránh hình ảnh báo đang phát.

## M5 · Handover cho tích hợp blog

Phụ thuộc phần kỹ thuật M4. Tạo docs/blog-integration.md ghi mapping route, vòng đời audio qua internal link, hành vi full reload (về im lặng), poster fallback, credit và danh sách tài sản được phát hành.

- [x] Dựng bản static của lát cắt trong lab. Mở deep link từ tab mới, reload bài, Back/Forward, mở external link và tắt JS. Kiểm tra HTML vẫn đọc được và lịch sử trình duyệt đúng.
- [x] Chạy node --test tests/*.test.mjs; đối chiếu network, contact sheet, kết quả đọc và license. Ghi rõ sample nào cần thay bằng avatar/nhạc gốc.
- [x] Bàn giao URL demo, lệnh chạy và các kết quả còn mở. Quyết định tích hợp vào repo blog thuộc chủ dự án.

## Gate trước khi báo hoàn thành

1. M5 bổ sung npm run build: khai báo đủ năm HTML entry và asset local phục vụ chúng. Xuất dist-companion/ bằng allowlist. Server tĩnh phục vụ thư mục này như site root, trả 404 cho path lạ. Test trực tiếp cả năm URL bằng HTTP, title và main đặc trưng; lặp lại với JS tắt. Duyệt manifest và dist để chặn video tham khảo, frame nghiên cứu, log và asset không dùng. Model mẫu cần cho demo chỉ xuất vào **bản local**, ghi quyền từng file.
2. Chạy node --test tests/*.test.mjs trên build tĩnh ngoài các vòng RED/GREEN trong dev. Cold load bài: đối chiếu network với module graph để xác nhận 0 KB Three.js/VRM runtime, 0 request model, 0 canvas. Home: ghi filmstrip cho thấy menu/chữ xuất hiện trước scene.
3. Lưu Lighthouse mobile cho Home và bài trên build tĩnh (3 cold run mỗi route, ghi median LCP, cấu hình throttling và phiên bản). Budget của bài < 2,0 s. Nếu trượt, điều tra và đo lại; ghi giá trị thật khi bàn giao. Ghi rõ số đo trong lab. Dùng performance trace cho interaction và frame time của demo; phân biệt với INP thực địa.
4. docs/evidence/index.md ghi từng mục: pass/fail/chưa đo, lệnh tái hiện, artifact và giới hạn. Bằng chứng chính gồm trace audio/history, visual matrix 5 màn × 2 avatar × 2 viewport, đối chứng shader, ảnh mobile/zoom, báo cáo build và kết quả bàn phím. Checklist kỹ thuật đạt khi các test, visual gate và budget ở trên đạt. Trial với người thật và quyền xuất bản ghi trạng thái riêng; hoàn thành lab chưa đồng nghĩa sẵn sàng deploy.

Kết quả thực thi local ở [evidence index](../../evidence/index.md). Trial với người đọc và quyền asset production có trạng thái riêng theo M4/M5.
