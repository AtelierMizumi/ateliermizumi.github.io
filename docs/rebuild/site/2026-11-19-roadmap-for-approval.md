# Lộ trình theo trải nghiệm (bản viết lại, để duyệt)

> **Sửa 2026-11-20 (theo yêu cầu của bạn):** (1) Hai giọt khi quay về từng bị gỡ rồi **được thêm lại theo yêu cầu của bạn**. (2) **Bỏ hệ "sáu cảnh"** (đổi màu nước, chữ nền, đạo cụ, tư thế hoặc khung nhân vật theo từng mục): game gốc không có phần đó, không đổi pose hay cảnh khi đổi mục. Menu chỉ có một nền nước, một vùng nhân vật cố định; việc chọn mục chỉ đổi mục được chọn (nêm trắng, chữ đỏ, câu hỏi và hướng dẫn). Mục B và E4 dưới đây giữ lại để tham khảo nhưng **không làm**.

Ngày lập: 2026-11-19 (viết lại sau khi bạn chỉ ra mục tiêu là trải nghiệm thị giác kiểu Persona 3 Reload). Trạng thái: **chờ bạn duyệt**.
Đọc cùng: `2026-11-19-menu-output-standard.md` (chuẩn đầu ra, danh sách tương đương game gốc, số đo thời gian, ổ cắm cho nhân vật), `2026-11-19-experience-north-star.md` (tinh thần và bảy tiêu chí trải nghiệm), `2026-11-19-section-structure.md` (nội dung từng mục), `prototypes/section-wireframes.html`, `../hero/2026-11-18-p3r-menu-teardown.md` (phân tích menu gốc).

Quy ước: mỗi lát nói **bạn sẽ thấy gì** trước, cách kiểm là **ảnh chụp hoặc video đặt cạnh ảnh mục tiêu**, và có một **cổng duyệt bằng mắt** của bạn. Điều kiện kỹ thuật ở phụ lục chỉ là ràng buộc.

---

## A. Kết quả cuối cùng bạn sẽ thấy

Bạn mở `blog.minhthuan.dev` và:

1. **Màn loading đồng hồ** hiện ra: cây kim phút và kim giây quét tới đúng giờ hiện tại, kim giây gạt qua mở màn hình ra menu. Mỗi lần tải trang đầy đủ đều có (dài khoảng 3,5 giây ở `/`, khoảng 1 giây ở trang khác).
2. **Menu hiện ra giữa thế giới dưới nước màu xanh:** sáu chữ khổng lồ nghiêng −9°, mỗi chữ một góc, một độ lệch, chồng lên nhau, ba sắc cyan, chữ có gợn sóng và lấp lánh. Nền có caustics hai lớp, bong bóng, gradient độ sâu, biến dạng như cờ vẫy.
3. **Di chuột hoặc bấm phím qua từng mục thì mục được chọn đổi ngay (không đổi cả cảnh),** đúng như menu P3R: mục được chọn phóng to theo lò xo, chuyển đen, tam giác trắng và hồng trượt vào, bên trong có bản sao chữ màu đỏ bị che, tam giác hồng đập nhịp. Sáu mục là sáu cảnh nhìn là nhận ra (mục B4).
4. **Bấm chọn thì cảnh chuyển bằng một vật mang cả chuyển cảnh,** không cross-fade: nét "blot cut" mở ra từ chính chữ vừa chọn; quay về menu thì hai vòng tròn mở rộng và bong bóng nổi lên.
5. **Bên trong mỗi mục** (Journal, Projects, Portfolio, Lounge, Archive, Contact) vẫn là cùng một thế giới: tiêu đề nghiêng, nước, con trỏ, hạt trôi, màu đại diện của mục. Chữ thân bài nằm trên một tấm nền đọc được, nhưng khung quanh không bao giờ trông như một blog thường.  *(Sửa 2026-11-20: không có màu hay cảnh riêng theo mục; mọi trang dùng cùng một nền nước.)*
6. **Mọi thao tác có phản hồi hình ảnh trong chưa tới 100 ms,** kèm âm thanh tick/bloop/thud (tắt mặc định, bật bằng một nút).
7. **Luôn có cảm giác có ai đó ở đó:** mỗi cảnh chừa sẵn vùng cho nhân vật, có chuyển động nhẹ và phản ứng với lựa chọn. Nhân vật thật được thêm sau; khi chưa có, placeholder không làm trang trông hỏng.

Nội dung (blog, dự án, portfolio, nhạc) nằm trong trải nghiệm này.

### A1. Bảy tiêu chí trải nghiệm (bạn duyệt bằng mắt)

| # | Tiêu chí | Cách kiểm |
|---|---|---|
| 1 | 3 giây đầu: loading đồng hồ rồi menu hiện đúng nhịp | Video quay màn hình |
| 2 | Mỗi lần đổi mục chọn: lò xo, chuyển đen, tam giác trượt, mảng đỏ bị che, hồng đập nhịp, trong ≤ 100 ms | Quay video chậm, đếm frame |
| 3 | ~~Sáu mục là sáu cảnh khác nhau~~ (bỏ 2026-11-20: game gốc không đổi cảnh theo mục) | — |
| 4 | Chuyển cảnh chỉ dùng một vật mang, không cross-fade | Video |
| 5 | Luôn sống: caustics, bong bóng, hạt trôi; dừng được; đứng yên khi reduced-motion | Video, bật/tắt dừng nước |
| 6 | Có chỗ cho nhân vật ở mọi màn hình, placeholder trông không hỏng | Ảnh chụp từng trang |
| 7 | Bạn xem cạnh ảnh mục tiêu và không còn chỗ nào khiến bạn nói "cái này không giống Persona" | Bạn duyệt trực tiếp |

### A2. Không nằm trong bản này (cố ý)

- **Model, rig, pose, animation và camera nhân vật do bạn tự làm bằng tay sau.** Mình không rig hay pose (lần trước chưa đạt). Phần của mình là menu đạt chuẩn đầu ra và một ổ cắm để cắm model vào: `2026-11-19-menu-output-standard.md`.
- Bình luận, đếm lượt xem, form liên hệ, song ngữ cùng một bài, các thứ giải trí ngoài nhạc.

### A3. Giới hạn tài sản (không đổi)

Chỉ lấy **ngôn ngữ thiết kế** của P3R. Không dùng nhân vật, logo, asset hay âm thanh của Atlus hay Azur Lane trong repo public. Đạo cụ trong các cảnh là **hình gốc của mình** (không phải evoker hay vật phẩm của game).

---

## B. ~~Sáu cảnh: mỗi mục menu một "công thức cảnh"~~ (ĐÃ BỎ 2026-11-20, xem ghi chú đầu tài liệu)

Lấy cảm hứng từ cách P3R đổi cảnh theo từng mục (Skill lộn ngược, Item rơi trong nước, Equip nhỏ trong khung với đồ trôi, Quest ngồi ghế, Social Link thẻ tarot rơi, Stats cầm mảnh gương), áp dụng cho các mục của mình. Đây là **đề xuất của mình để bạn sửa**:

| Mục | Ý niệm cảnh | Nền và màu đại diện | Đạo cụ và hạt (hình gốc) | Khung nhân vật (sau này) |
|---|---|---|---|---|
| **JOURNAL** | Cuốn nhật ký, ngồi viết | Trắng đến cyan nhạt; tint `#FFFFFF` | Trang giấy lật và rơi, mực loang, bút | Ngồi, nhìn nghiêng, khung vừa |
| **PROJECTS** | Dụng cụ chế tác | Cyan sáng; tint `#8FF4FF` | Bánh răng, bản vẽ, tia lửa nổi lên | Lộn ngược, góc thấp, cầm dụng cụ |
| **PORTFOLIO** | "Mình là ai": mảnh gương | Xanh dịu; tint `#6FE0FF` | Mảnh gương phản chiếu, hình chữ nhật trắng cắt ngang thân | Đứng giữa, tay cầm mảnh gương |
| **LOUNGE** | Nghe nhạc | Xanh nhạt; tint `#9FD8FF` | Tai nghe và máy phát trôi, nốt nhạc là bong bóng | Nhỏ trong khung, đồ vật trôi quanh |
| **ARCHIVE** | Chìm sâu giữa các thứ đã lưu | Xanh tím đậm; tint `#B9C2FF` | Thẻ tag và giấy trôi lơ lửng, hạt chìm chậm | Nằm ngửa, rơi trong nước |
| **CONTACT** | Trao một tấm thẻ | Xanh tím; tint `#A3B4FF` | Thẻ và phong bì rơi, confetti dưới thân | Đứng giữa, đưa một tấm thẻ |

Mỗi công thức là dữ liệu: nền (palette, độ sâu, độ méo), danh sách hạt, vị trí vùng nhân vật, màu nhấn, âm báo. Thêm cảnh mới chỉ là thêm một công thức.

### B2. Bổ sung từ video phân tích menu (4d6x1CIgLSc)

Chi tiết và dòng thời gian ở `../hero/2026-11-19-p3r-menu-video-supplement.md`. Những điều video cho thấy mà bản trước chưa có, và cách mình đưa vào:

| Điều quan sát trong video | Đưa vào trang của mình |
|---|---|
| Menu **mở đè lên thế giới đang chạy**; nền nước chính là cảnh đó đã gradient-map | Bấm Esc hoặc nút Menu trên một trang bất kỳ thì menu P3R mở **đè lên trang đó** (trang phía sau bị làm mờ và gradient-map thành nền nước), thay vì "quay về trang chủ" (E5) |
| Mọi màn hình con có **bốn lớp**: chữ nền khổng lồ của mục, mảng chéo lớn, tấm nội dung xanh đậm, chữ và số nổi | Khung chung cho mọi trang nội dung: chữ nền `JOURNAL`, `PROJECTS`... xám/đen khổng lồ, mảng chéo, tấm nội dung, chữ nổi (E7) |
| Hàng được chọn trong danh sách là **thanh trắng chữ đen** (đôi khi viền đỏ) | Mọi danh sách (Archive, Projects, tracks, kênh liên hệ) dùng đúng ngôn ngữ này, cùng họ với con trỏ ở menu gốc (E1, E7) |
| Tab **"◁ L ... R ▷" kèm chấm trang** để đổi chế độ xem trong cùng mục | Phím Q/E hoặc bumper tay cầm đổi chế độ: Archive đổi năm, Lounge đổi bộ sưu tập, Projects đổi trạng thái (E7) |
| **Khung chỉ dẫn** góc dưới phải: dòng "việc này làm gì" và một **câu hỏi** ("Whose stats do you want to view?") | Giọng điệu UI là câu hỏi ngắn: "Bạn muốn đọc bài nào?", "Dự án nào?" (E1, E7) |
| Hộp nhỏ **góc trên trái** (ví tiền) | Hộp đếm bài ("14 bài") đã đúng hướng; thêm thông tin ngữ cảnh theo mục (E1) |
| **Số khổng lồ** làm điểm nhấn (hạng 3/5/7, ngày 9, tháng 1) | Số bài, số dự án, năm, số thứ tự dự án là điểm nhấn thị giác (E7) |
| **Calendar**: vòng tròn trắng khổng lồ với số tháng cực lớn | **ARCHIVE** dùng vòng tròn trắng với năm khổng lồ ("2026") và lưới các tháng (E7) |
| **Chân dung manga xám + màu đại diện + lá bài tarot + số hạng** | **PROJECTS**: mỗi dự án là một "tấm chân dung" xám với màu đại diện, số thứ tự lớn và motif lá bài; **CONTACT**: mỗi kênh là một lá bài (E7) |
| **System**: chữ đen khổng lồ, đĩa xanh đậm, số xám, danh sách phụ nghiêng | Một màn **SYSTEM** chứa cài đặt của site: âm thanh, dừng nước, xem lại loading, giảm chuyển động (E6, E8). Cần bạn quyết định mục dưới |
| Nhân vật có **ba chế độ**: to cắt cận, nhỏ rơi ở mép, **mờ như bóng ma** khi cần đọc | Mỗi công thức cảnh khai báo chế độ nhân vật; trang nhiều chữ (Journal, Archive) dùng chế độ bóng ma (E4, E8) |
| Chuyển cảnh blot: nội dung mục kế tiếp hiện **bên trong** hình blot trước khi mở rộng | E5 làm đúng thứ tự này; chuyển giữa các thành viên cùng mục (ví dụ dự án kế tiếp) bằng trượt ngang |

Chưa biết từ video: nhịp chính xác của lò xo/blot/trượt (cần quay chậm theo frame 60 fps) và âm thanh giao diện. Mình sẽ ghi rõ chỗ nào là đo và chỗ nào là ước lượng.

---

## C. Lộ trình: trải nghiệm trước, nội dung sau

Cỡ việc là ước lượng tương đối (S nhỏ, M vừa, L lớn), không phải lời hứa về thời gian. Hạn mức tuần của bạn cạn nên mỗi lát cắt vừa một phiên và có thể tách đôi.

### Đã có (nền tảng, không phải trải nghiệm)

Spike chứng minh stage và audio sống qua điều hướng; S1 đã dựng khung Astro và port 14 bài; wireframe sáu mục, Home và mobile. Chi tiết ở sổ kết quả mục D.

### E0: Bố cục và biên đạo mảng hình (làm lại sau feedback)

**Bạn sẽ thấy:** bản wireframe sửa: kiểu đánh dấu mục chọn trên mobile không chìm vào lớp trắng, tiêu đề dài không đè nội dung, tên dọc `MINH THUAN` không chạm nút, thứ tự chồng lớp rõ ràng.
**Cổng duyệt:** bạn xem wireframe.

### E1: Cảm giác của menu (cỡ L, lát quan trọng nhất)

**Bạn sẽ thấy:** trang chủ chỉ có menu và nước, nhưng chữ và con trỏ đúng như menu P3R: sáu chữ khổng lồ nghiêng và chồng, lò xo phóng to, chuyển đen, tam giác trắng và hồng trượt, bản sao đỏ bị che, hồng đập nhịp, gợn sóng và lấp lánh trên chữ, phím 1–6, W/S/J/K, chuột, chạm, tay cầm.
**Việc làm:** component menu bằng DOM và CSS/WAAPI; vị trí và góc từng chữ theo cascade; bản sao đỏ bị che bằng clip-path; nhịp lò xo ~100 ms; ripple/shimmer cho chữ; input của `atelier-ds`; các bố cục mobile đã quyết ở E0; kiểu thanh chọn trắng chữ đen dùng chung cho mọi danh sách; hộp ngữ cảnh góc trên trái; khung chỉ dẫn góc dưới phải viết dạng câu hỏi.
**Cổng duyệt:** video chậm bạn xem so với P3R (tiêu chí 2). Dựa trên `atelier-ds` và `home-motion.html`.

### E2: Thế giới nước (cỡ L)

**Bạn sẽ thấy:** nền sống: gradient độ sâu, biến dạng như cờ, hai lớp caustics (một dải cyan treo từ mặt nước với giọt rơi, một mảng sáng dạng sọc), bong bóng, bóng "ma" sáng lệch phía sau vùng nhân vật, mảnh vỡ hồng/đỏ/xanh và confetti trôi. Có nút Dừng nước và tự dừng khi tab ẩn.
**Việc làm:** shader xếp lớp theo thứ tự trong `hero/2026-11-18-p3r-render-pipeline.md`; hạt; điều khiển dừng; một khung tĩnh khi reduced-motion.
**Cổng duyệt:** video và ảnh chụp cạnh ảnh mục tiêu (tiêu chí 5).

### E3: Mở màn (cỡ M)

**Bạn sẽ thấy:** màn loading đồng hồ: kim quét tới giờ thật, hiện ngày, kim giây thành tia quét mở màn hình ra menu; bản 3,5 giây trên `/` và 1 giây ở trang khác (bỏ qua được); nút "Xem lại loading"; bong bóng nổi lên khi quay về menu sau lần quét.
**Cổng duyệt:** video (tiêu chí 1).

### E4: ~~Sáu cảnh sống trên trang chủ~~ (ĐÃ BỎ 2026-11-20; đã làm thử rồi gỡ, `fac9f74`)

**Bạn sẽ thấy:** đưa chuột hoặc bấm tới từng mục thì **cả cảnh đổi ngay** theo công thức ở mục B: nền, màu nhấn, đạo cụ trôi, vùng nhân vật dời chỗ (còn là khung placeholder). Sáu cảnh nhìn là nhận ra.
**Việc làm:** hệ công thức cảnh dạng dữ liệu (thêm chế độ nhân vật: cắt cận, nhỏ rơi, bóng ma; thêm chữ nền khổng lồ và các mảng chéo); sáu công thức; hạt và đạo cụ vẽ gốc; chuyển cảnh nội bộ ngắn giữa hai công thức; sự kiện `menu:select` điều khiển stage.
**Cổng duyệt:** ảnh sáu cảnh xếp cạnh nhau (tiêu chí 3).

### E5: Chuyển cảnh (cỡ M)

**Bạn sẽ thấy:** bấm một mục thì "blot cut" mở ra từ chính chữ vừa chọn và đưa bạn vào trang; quay về thì hai vòng tròn mở rộng cùng bong bóng. Không cross-fade, không giật. Stage không bị dựng lại giữa các trang (đã được chứng minh ở spike).
**Việc làm:** mặt nạ blot (nội dung mục kế tiếp hiện bên trong hình blot trước khi mở rộng) và vòng tròn, trượt ngang giữa các thành viên cùng mục, tích hợp View Transitions với stage persist; **menu mở đè lên trang hiện tại** (trang phía sau thành nền nước) khi bấm Esc hoặc nút Menu.
**Lưu ý đổi quyết định:** trước đây ghi dải trắng chém chéo cho mọi chuyển cảnh (X1). Bản này dùng blot cut và vòng tròn đúng như phân tích menu gốc. Bạn có thể giữ dải chém nếu thích hơn.
**Cổng duyệt:** video (tiêu chí 4).

### E6: Âm thanh (cỡ M)

**Bạn sẽ thấy và nghe:** tick khi đổi mục, bloop khi chọn, thud khi quay về, nhịp kim ở loading, bong bóng nổ. Tắt mặc định, một nút bật, mỗi âm có phản hồi hình ảnh đi kèm. Tự tổng hợp bằng Web Audio, không dùng âm thanh của game.
**Cổng duyệt:** bạn nghe.

### E7: Khung P3R cho các trang nội dung (cỡ L, tách thành vài phiên)

**Bạn sẽ thấy:** Journal, bài viết, Archive (vòng tròn năm khổng lồ kiểu Calendar), Projects (tấm chân dung xám với màu đại diện), Portfolio, Lounge, Contact (mỗi kênh một lá bài) đều trong thế giới nước với công thức cảnh của mục đó: tiêu đề nghiêng kiểu menu, con trỏ và màu đại diện, hạt trôi, và tấm nền đọc được cho chữ thân bài. Trang đọc có bộ component (hình có chú thích, trích dẫn, callout, biểu đồ). Projects: danh sách dọc nghiêng, panel preview, mỗi dự án có màu đại diện riêng. Lounge: player trong HUD với bong bóng theo âm lượng.  *(Sửa 2026-11-20: bỏ "màu đại diện" theo mục/dự án; chỉ dùng bảng màu chung của game.)*
**Cổng duyệt:** ảnh chụp từng trang cạnh ảnh mục tiêu (tiêu chí 6, 7).
**Cần bạn cung cấp:** 6 dự án cuối cùng và media, file CV, các track có quyền dùng.

### E8: Chỗ cho nhân vật, màn SYSTEM, mobile, truy cập (cỡ M)

**Bạn sẽ thấy:** màn **SYSTEM** chứa cài đặt site (âm thanh, dừng nước, xem lại loading, giảm chuyển động); vùng nhân vật ở mọi trang với placeholder đúng kích thước; mobile dùng một ngón cái với menu xếp dọc; reduced-motion dừng mọi chuyển động nền; bàn phím và tay cầm tới được mọi thứ.

### E9: Cutover (cỡ M, cần bạn tham gia)

**Bạn sẽ thấy:** site mới thay Chirpy mà không gãy link; quay lại được trong vài phút. **Việc làm:** deploy Cloudflare Workers, so sánh feed và sitemap với bản đang chạy, thử 5 người trên điện thoại, kế hoạch và diễn tập quay lại. **Cần bạn:** refresh token wrangler.

**Nguyên tắc xuyên suốt:** sau mỗi lát mình cập nhật sổ kết quả, quay video/chụp ảnh làm bằng chứng, chờ bạn duyệt rồi mới commit. Không push, không đụng `main`/`master`, không commit file bên thứ ba.

---

## D. Sổ kết quả

### D1. Đã làm

| Việc | Kết quả | Bằng chứng |
|---|---|---|
| Grill thiết kế (31 câu và cấu trúc từng mục) | Đã chốt; riêng Q17 bạn đổi thành "chỉ dự án cá nhân hấp dẫn" | Master plan |
| Dọn folder, workspace VS Code một cửa sổ | Xong | commit `e2677c6`, `STATUS.md` |
| `atelier-ds` module `ambient` | 51/51 test, chưa push | commit `6a9cb5d` (repo `atelier-ds`) |
| Spike stage + audio qua điều hướng | 10/10 test, xác nhận trên Chrome thật; `persist` là chính | `evidence/2026-11-19-spike.md`, commit `05d37bd` |
| Wireframe sáu mục, bài viết, Home, mobile | Đã vẽ; lộ sáu vấn đề bố cục | `prototypes/section-wireframes.html`, commit `f4cc6f3` |
| S1: khung Astro, port 14 bài, hợp đồng URL | 18/18 test; build đúng 14 bài, feed Atom, sitemap, tags, redirect; **chưa commit** | `site-next/` |
| Kim chỉ nam trải nghiệm | Đã viết; bạn đồng ý cả bốn điểm kéo xa khỏi P3R | `2026-11-19-experience-north-star.md` |

### D2. Sẽ điền khi làm

| Lát | Kết quả (điền sau) | Bằng chứng | Ngày |
|---|---|---|---|
| E0 Bố cục và biên đạo | Làm lần 1 (wireframe tĩnh, 119/119 kiểm tra) bị bạn bác vì coi lớp trắng là cố định. **Làm lại hai lần:** lần 2 theo frame bạn chụp: vào sâu hơn bằng blot nước đặc với màn đích đã render sẵn bên trong, quay về bằng hai giọt tròn, mảng quét từ ngoài khung (≤ 3 cạnh), chữ cong bám viền; 53 kiểm tra, mỗi quy tắc mới đã được kiểm chứng âm; kích thước vùng nhân vật đã đo lại từ game (`hero/2026-11-19-p3r-character-space.md`) (`prototypes/motion-storyboard.html`, `hero/2026-11-19-p3r-shape-choreography.md` mục 6). Từ lần 1 còn dùng: số đo chữ, công thức khớp chữ, kiểu hàng chọn | `prototypes/motion-storyboard.html`, `prototypes/run-checks.sh` | 2026-11-19 |
| E1 Cảm giác của menu | **Phần A (cơ chế chọn) xong, chờ bạn duyệt:** phân tích 30 fps rồi dựng trên trang thật (con trỏ không trượt mà mảng mọc tại mục mới, chữ đỏ trong mảng và đen ngoài mảng, hàng xóm bị đẩy, nhịp hồng đập); đặt cạnh chuỗi game; 10 test ràng buộc. Chưa làm: nước, chữ gợn, âm thanh, mobile đầy đủ | `site/2026-11-19-e1-selection-analysis.md`, `site-next/` (chưa commit) | 2026-11-19 |
| E2 Thế giới nước | | | |
| E3 Mở màn | Màn loading đồng hồ mỗi lần tải đầy đủ: kim giờ/phút/giây quét tới giờ thật, hiện ngày, kim giây chạy một vòng và mở màn hình ra menu (mask conic). 3,5 s ở `/`, 1 s ở trang khác; phím/chuột bỏ qua được; chuyển trang client không chạy lại; nút "Xem lại loading"; reduced-motion không hiện. 6 test E3 + 2 unit. **Chưa có:** bong bóng nổi khi về menu sau lần quét, nhịp tick (E6) | `site-next/src/scripts/loading.ts`, `tests/e3/` (chưa commit) | 2026-11-20 |
| E3 Mở màn | | | |
| E4 Sáu cảnh | **Đã bỏ theo yêu cầu 2026-11-20:** làm thử (màu nước, chữ nền, đạo cụ, khung nhân vật đổi theo mục) rồi gỡ vì game gốc không có. | (revert `fac9f74`) | 2026-11-20 |
| E7a Journal và bài viết | Journal là danh sách bài thật (mới nhất trước) trên nền nước, trong tấm nền tối đọc được; bấm vào bài mở trong cùng khung (tiêu đề, ngày, tag, nội dung); Esc từ bài về Journal, Esc lần nữa về menu; nước dựng một lần mỗi trang. 4 test E7. **Chưa có:** Projects, Portfolio, Lounge, Contact, Archive trong khung mới, component bài (hình có chú thích, callout, biểu đồ), mobile | `site-next/src/pages/{journal,posts/[slug]}.astro`, `tests/e7/` | 2026-11-20 |
| E5 Chuyển cảnh | **Làm sớm theo yêu cầu:** blot nước đặc khi vào sâu (màn đích đã render sẵn bên trong), hai giọt khi về (gỡ rồi thêm lại 2026-11-20), chạy trên trang thật bằng View Transitions; 6 test E5, kiểm chứng âm; còn thiếu mảng quét đổi màn con và menu mở đè lên trang | `site/2026-11-20-e5-transitions.md`, `site-next/` (chưa commit) | 2026-11-20 |
| E2 Thế giới nước | Nước WebGL thuần làm nền trang chủ, bê từ bản prototype: nền gradient-map 5 bậc + sóng cờ + tint, hai lớp caustic (dải mặt nước + chói), 6 lần cập nhật/giây, gradient tối/sáng; chỉ sáng gần mặt nước (nửa dưới <1% caustic); nút "Dừng nước" nhớ trạng thái, reduced-motion không chạy; nguồn nền thay được (`setSource`); frame đầu vẽ ngay nên giọt khi quay về thấy nước (đã kiểm từng frame). 5 test E2 + 6 unit, có kiểm chứng âm; 40 lần điều hướng không rò context. **Chưa có:** bong bóng 2D, confetti (chỉ gần nhân vật), số FPS thật trên máy bạn (mở `/?debug`) | `site-next/src/scripts/{water,waterstack,room,home-water}.ts` (chưa commit) | 2026-11-20 |
| E6 Âm thanh | | | |
| E7 Khung P3R cho nội dung | | | |
| E8 Nhân vật, mobile, truy cập | | | |
| E9 Cutover | | | |

---

## E. Cần bạn duyệt

- [ ] Kết quả cuối cùng (mục A) và bảy tiêu chí (A1) đúng ý bạn.
- [x] Bảng sáu cảnh và ánh xạ mới (Archive là Calendar, Projects là chân dung, Contact là lá bài), bạn xác nhận "đúng ý" (mục B). Phần nhân vật trong bảng do bạn làm: ý niệm, màu và đạo cụ từng mục. Đây là phần mình tự đề xuất nhiều nhất, bạn sửa thoải mái.
- [ ] Thứ tự E0 đến E9, đặc biệt "menu và cảnh trước, nội dung sau".
- [ ] E5: dùng blot cut và vòng tròn thay cho dải chém X1.
- [x] **Menu mở đè lên trang hiện tại** (như menu P3R mở đè lên thế giới game), thay cho quy tắc cũ Q8 "menu lớn chỉ có ở trang chủ, trang con quay về bằng Esc/Về".
- [x] **Màn SYSTEM** chứa cài đặt site, mở từ một nút nhỏ hoặc phím, **không** thêm mục thứ 7 vào menu (giữ 6 mục).
- [ ] Commit S1 lên `rebuild/midnight-atelier`; Q13: `editorial_status` không chặn xuất bản.
- [ ] Việc chỉ bạn làm được: token wrangler (trước E9), 6 dự án và media (trước E7), CV, các track (trước E7).

- [ ] **Chuẩn đầu ra** (`2026-11-19-menu-output-standard.md`): danh sách tương đương game gốc (39 dòng), số đo thời gian, ổ cắm cho nhân vật và các ngân sách đề xuất (model ≤ 6 MB, ~20 draw call).

## F. Rủi ro lớn nhất, nói thẳng

1. **Độ giống P3R là phần khó nhất và dễ lệch nhất.** Shader nước, chữ chồng nhau, con trỏ có bản sao đỏ bị che là chi tiết tinh. Mình sẽ đối chiếu video với ảnh mục tiêu trước khi báo xong và nói rõ chỗ nào chưa khớp. Không có cách nào đảm bảo "giống" bằng test; cổng duyệt bằng mắt của bạn là thước đo thật.
2. **Phạm vi "không thiếu so với game gốc"** mình hiểu là menu và các màn con của nó, không phải toàn bộ game. Nhân vật do bạn làm nên độ giống cuối cùng phụ thuộc cả phần đó.
3. **Đạo cụ cho sáu cảnh cần vẽ gốc.** Mình làm được hình vector và hạt đơn giản. Nếu bạn muốn minh họa công phu hơn thì cần nguồn art của bạn.
4. **Hạn mức tuần cạn.** E1, E2, E4, E7 đều nặng và có thể phải tách phiên.
5. **Chưa đo hiệu năng trên điện thoại thật.** Nhiều lớp shader và hạt có thể nặng; vì vậy mỗi lát có đường lùi (poster tĩnh, bớt lớp) và được đo trước khi duyệt.
6. **Cutover đổi hosting.** Cần diễn tập quay lại trước khi đổi DNS.

---

## Phụ lục: ràng buộc kỹ thuật (điều kiện cần, không phải mục tiêu)

| Ràng buộc | Cách kiểm |
|---|---|
| 14 bài tại `/posts/<slug>/`, `/feed.xml` (Atom, id là URL), `/sitemap.xml`, `/archives/`, `/tags/*`, `CNAME`; `/categories/*` và `/about/` chuyển hướng | Test tự động trên `dist/` và so với site đang chạy |
| Trang bài tải nhanh: LCP < 2,0 s trên Lighthouse mobile; không có three.js trước `load`; lớp nhân vật và hiệu ứng nặng tải sau LCP | Lighthouse 3 lần cold |
| Không rò WebGL: 40 lần điều hướng, một canvas, context sống, loading không chạy lại khi chuyển trang client | Test Playwright (đã có) và Chrome thật |
| Độ tương phản đạt bảng §3.1 của design formula, kiểm trên ảnh chụp thật | Công cụ đo tương phản |
| Truy cập: bàn phím và tay cầm tới được mọi thứ, vùng chạm ≥ 44 px, reduced-motion, có nút dừng nước, screen reader, zoom 200% | Checklist §8 và `a11y-debugging` |
| Thử 5 người trên điện thoại thật, đạt khi ≥ 4/5 tìm được bài trong 5 giây | Protocol của lab |
| `npm test` xanh từ trạng thái sạch, cả dưới `TZ=UTC` | Chạy từ clone mới |
| Không lộ tài sản bên thứ ba trong repo public | Quét trước mỗi commit lớn và trước cutover |
| Có kế hoạch quay lại site cũ, đã diễn tập | Diễn tập trước khi đổi DNS |
