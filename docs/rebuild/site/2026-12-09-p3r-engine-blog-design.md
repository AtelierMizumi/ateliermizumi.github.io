# Blog chạy trên engine P3R Camp Menu

> **KHÔNG DÙNG (2026-12-09):** tác giả dừng hướng "engine làm khung". Bản đã ship giữ hai repo tách biệt, Makoto chạy trong iframe `?embed=hero` (xem `docs/adr/0001-p3r-unified-stage-and-navigation.md`). Tài liệu giữ lại để tham khảo.

Ngày: 2026-12-09. Trạng thái: **bản thiết kế, chờ tác giả duyệt**. Đứng trên `2026-11-19-site-rebuild-master-plan.md` cho phần giao diện; kim chỉ nam trải nghiệm (`2026-11-19-experience-north-star.md`) vẫn giữ nguyên.

## Một câu

Mở `minhthuan.dev` là mở đúng Camp Menu của Persona 3 Reload, chạy bằng engine đã dựng ở `~/Projects/Apps/p3r-reload-menu` (asset thật, timing đo từ game). Mỗi mục blog là một màn hình thật của menu, và nội dung blog (bài viết, dự án, hồ sơ, liên hệ) được đổ vào màn hình đó thay cho dữ liệu game.

## Vì sao, và vì sao chỉ làm một lần

- `p3r-reload-menu` được làm ra để làm prototype, sau đó đưa vào trang cá nhân. Prototype đã đạt: 10 màn hình, FSM 60 fps, chuột/phím/tay cầm, shader nước và nhân vật, âm thanh, timing đo từ video gốc.
- Blog hiện tại mới làm lại trang chủ. Các trang trong chỉ là khung chữ navy trên nền nước. Mỗi lần mở bài phải chờ đồng hồ loading vài giây.
- Tác giả chỉ đủ quota cho **một lần làm**. Vì vậy thiết kế này tái dùng phần đã kiểm chứng của engine thay vì vẽ lại bằng CSS, và tiêu chí nghiệm thu được viết sẵn để không phải sửa nhiều vòng.

## Quyết định đã chốt với tác giả (2026-12-09)

1. **Dùng asset thật trích từ game** (font, sprite, texture, model, âm thanh) trên domain chính. Quyết định này thay quy tắc cũ "chỉ lấy ngôn ngữ thiết kế". Binary vẫn không vào git; asset nằm trên R2 như ADR 0006 của p3r.
2. **Ghép mục blog với màn hình theo ý nghĩa** (bảng ở dưới).
3. **Cách A: engine làm khung cho cả blog**, nội dung đổ vào qua một chỗ cắm; chữ dài là lớp HTML.

## Cách làm đã cân nhắc

| Cách | Là gì | Được | Mất | Kết quả |
|---|---|---|---|---|
| **A. Engine làm khung** | Mỗi trang chạy engine p3r; Astro xuất HTML tĩnh + dữ liệu; engine nhận dữ liệu blog qua chỗ cắm; chữ dài là HTML đặt vào vùng engine chừa | Chuyển động, timing, input, âm thanh, nhân vật có sẵn và đã đo khớp game | Phải thêm chỗ cắm vào p3r mà không phá chế độ 1:1; tải lần đầu nặng | **Chọn** |
| B. Port sang DOM | Giữ trang HTML, lấy font/sprite/texture và số đo sang CSS; WebGL chỉ cho nền và nhân vật | Nhẹ, responsive, tiếng Việt dễ | Phải dựng lại 9 màn hình bằng tay, cần nhiều vòng chỉnh từng chút | Loại: trái với ngân sách một lần |
| C. Nhúng iframe p3r-menu | Blog giữ nguyên, thêm link/iframe | Gần như không tốn công | Không phải làm lại blog | Loại: không giải quyết vấn đề |

## Người xem sẽ thấy gì

### Màn hình theo từng mục

| Mục blog | URL (giữ nguyên) | Màn hình P3R | Sub-state | Nội dung đổ vào |
|---|---|---|---|---|
| (trang chủ) | `/` | Root | `root.idle` | 9 mục menu, chữ Latin bằng font game |
| JOURNAL | `/journal/` | Quest | `quest.requests` | Danh sách bài: số thứ tự, tiêu đề, ngày, trạng thái (category) |
| (một bài) | `/posts/<slug>/` | Quest | `quest.detail` mở rộng | Khung chi tiết giãn gần hết màn hình, chứa bài HTML |
| PROJECTS | `/projects/` | Item | `item.list` | Dự án như món đồ: tên, tag tech, mô tả bên khung phải |
| PORTFOLIO | `/portfolio/` | Persona | `persona.list` → `persona.status` | Sản phẩm như thẻ compendium |
| ABOUT | `/about/` | Stats | `stats.characterDetail` | Hồ sơ, kỹ năng, công cụ như chỉ số nhân vật |
| CONTACT | `/contact/` | Social Link | `socialLink.list` → `socialLink.detail` | Mỗi kênh liên lạc là một link có rank |
| ARCHIVE | `/archives/`, `/tags/*`, `/categories/*` | Calendar | `calendar.monthGrid` | Bài theo ngày; tag/category là bộ lọc |
| MUSIC | `/music/` | System | `system.configDetail` (Sound) | Bộ chọn 10 bài OST P3R có sẵn trong Sound settings, pill tên bài đang phát |
| CONFIG | `/config/` | System | `system.config` | Âm thanh, ngôn ngữ, chuyển động |
| P3R MENU | (link ngoài) | — | — | Mở `https://p3r-menu.minhthuan.dev/` (bản prototype đầy đủ) |

**Thứ tự slot ở menu gốc giữ đúng vị trí của game** (tác giả chọn 2026-12-09). Con trỏ mặc định đứng ở JOURNAL khi mở trang chủ.

| Slot game | SKILL | ITEM | EQUIP | PERSONA | STATS | QUEST | COMMU | CALENDAR | SYSTEM |
|---|---|---|---|---|---|---|---|---|---|
| Nhãn blog | P3R MENU | PROJECTS | MUSIC | PORTFOLIO | ABOUT | JOURNAL | CONTACT | ARCHIVE | CONFIG |

Màn hình **Equip** và **Skill** không dùng làm trang. LOUNGE bị bỏ (đang trống); `/lounge/` chuyển hướng 301 tới `/music/`.

### Đọc một bài

- Từ JOURNAL chọn một bài: màn Quest chuyển sang chi tiết như game, rồi khung chi tiết giãn ra gần hết màn hình. Makoto và nền nước vẫn ở phía sau.
- Thân bài là HTML thật (chọn chữ, copy, link, code block, callout, bảng), đặt đúng vào vùng engine chừa. Chữ dùng Be Vietnam Pro, cỡ và tương phản cho đọc lâu; panel, viền, màu lấy từ màn Quest.
- Cuộn chuột / phím lên xuống cuộn bài. Chuột phải, `Esc` hoặc nút back của trình duyệt quay về danh sách với chuyển cảnh của game.

### Chữ tiếng Việt

Ba font game (`Amrys-Medium`, `FOT-SkipPro-E`, `FOT-SkipStd-E`) thiếu 46–49/52 ký tự có dấu tiếng Việt (kiểm tra bằng fontTools ngày 2026-12-09). Quy tắc:

- Chuỗi ngắn trên canvas (tiêu đề trong danh sách, nhãn, tên dự án): nếu chuỗi có ký tự font game không có, **cả chuỗi** vẽ bằng font dự phòng có tiếng Việt (Be Vietnam Pro, độ đậm và nghiêng chọn cho gần font game), cùng vị trí, xoay, scale như chữ game. Không bao giờ trộn hai font trong một chuỗi.
- Chữ dài (thân bài, đoạn giới thiệu): HTML, Be Vietnam Pro.
- Chữ Latin thuần (JOURNAL, PROJECTS, nhãn tiếng Anh): font game.

### Lúc tải trang

- HTML tĩnh hiện ngay ở **chế độ đọc** (palette, sprite và tiêu đề Latin của game), nên mở bài là đọc được liền.
- Engine tải song song. Khi sẵn sàng, canvas hiện lên và trang chuyển sang đúng màn hình của URL đó. Không còn màn đồng hồ loading.
- Sau lần đầu, đi giữa các mục là chuyển cảnh trong engine (URL đổi bằng `pushState`), không tải lại trang.

### Điện thoại và máy yếu

Engine chỉ chạy khi có WebGL2 và màn hình ngang đủ rộng. Ngưỡng do builder chọn (gợi ý: rộng ≥ 1024 px và tỉ lệ ≥ 4:3). Ngoài ra: chế độ đọc. Chế độ đọc phải đẹp, không phải bản dự phòng sơ sài: header nghiêng kiểu game, danh sách dạng thẻ Quest, không có nhân vật 3D.

### Âm thanh

Hiệu ứng (di chuyển, chọn, back) bật sau tương tác đầu tiên. Nhạc nền tắt mặc định, bật ở MUSIC hoặc CONFIG; lựa chọn được nhớ trong trình duyệt.

## Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**

- Mọi mục trong bảng trên chạy trên màn hình P3R tương ứng, chuyển cảnh và input như p3r-menu.
- URL cũ giữ nguyên; mỗi URL có HTML tĩnh đọc được khi không có JS.
- Bài viết đọc thoải mái trong khung Quest mở rộng.

**Không làm (lần này)**

- Không đổi nhân vật (Makoto `PC0051` mặc định), không làm playground nhân vật trên blog.
- Không rig, không tạo pose hay animation mới.
- Không viết lại nội dung bài.
- Không dựng 3D Linux rice.

**Phản mục tiêu (làm xong mà dính một điều này là hỏng)**

- Chữ tiếng Việt vỡ dấu hoặc trộn font trong một chuỗi.
- Chế độ 1:1 của `p3r-menu.minhthuan.dev` khác đi dù một pixel (`pnpm verify` đổi kết quả).
- Phải chờ engine mới đọc được bài.
- Bất kỳ file binary nào của game vào git của một trong hai repo.
- Thêm hiệu ứng, hạt, màu không có trong game.

## Ràng buộc

- **p3r-reload-menu giữ mọi luật của nó**: gate `pnpm test:gates`, không magic value trong `src/` ngoài `src/generated/`, không sửa tay `src/generated/`, ngưỡng G4 không đổi. Mọi số đo mới (vùng đọc, ngưỡng font dự phòng…) nằm trong `data/measurements/*.json`.
- **Chính sách truy cập của p3r** cấm agent làm việc trong repo đó đọc `ateliermizumi*`. Vì vậy chỗ cắm trong p3r phải chung chung, không biết gì về blog. Phần việc trong p3r được viết thành task riêng chỉ dựa vào hợp đồng ở dưới.
- **`src/generated/` của p3r không có trong git** và chỉ tạo được trên máy tác giả. CI của blog trên GitHub không build được engine, nên blog không được import mã nguồn p3r lúc build.
- **Blog vẫn deploy bằng Worker `minhthuan-dev`** với các tính năng hiện có: redirect `blog.minhthuan.dev`, SW tự huỷ, proxy `/atelier-keypad/*`, xử lý ngôn ngữ.
- `feed.xml`, `sitemap.xml`, `src/content/posts/` (nguồn chuẩn) và `blog:lint` giữ nguyên.
- **Nhánh `feat/makoto-hero-and-i18n` (`50280c4`, 2026-12-09)** đã thêm i18n vi/en/ja theo Geo-IP (`src/lib/i18n.ts`, `src/scripts/i18n-runtime.ts`, worker) và nhúng Makoto bằng iframe `p3r-menu.minhthuan.dev/?embed=hero`. Thiết kế này **giữ phần i18n** và **thay iframe Makoto** bằng engine chạy trực tiếp. Plan bắt đầu từ nhánh đó (hoặc từ `master` sau khi nó được merge).

## Thiết kế

### 1. Hai repo nối với nhau thế nào

```text
p3r-reload-menu (máy tác giả)                 ateliermizumi.github.io
  pnpm gen + build:host ──► bundle "camp host"   Astro build ──► HTML tĩnh + /camp-content.<lang>.json
            │  (ESM, chia chunk)                       │
            ▼                                          ▼
  R2 p3r-reload-menu-assets                     Worker minhthuan-dev
    /@p3r/<asset>             ◄── binding R2 chỉ đọc ── phục vụ /@p3r/* cùng origin
    /@p3r/host/<version>/*                      trang tải /@p3r/host/<version>/host.js bằng import()
```

- p3r thêm một bản build thứ hai, **camp host**: engine + screens + generated, xuất một hàm `mountCampHost(...)` (hợp đồng ở mục 2). Bản build được upload lên R2 dưới tiền tố có version, bất biến.
- Worker của blog có binding R2 **chỉ đọc** tới cùng bucket và phục vụ `/@p3r/*` cùng origin (texture WebGL không cần CORS, cache `immutable` như worker p3r).
- Blog ghim version host trong một file config. Đổi version là một commit trong blog.
- CI blog không cần engine: chỉ có một file khai báo type của hợp đồng.

### 2. Hợp đồng chỗ cắm (trong p3r, không biết gì về blog)

```ts
mountCampHost({
  canvas,                       // canvas toàn màn hình
  assetBase: string,            // tiền tố asset; mặc định '/@p3r/' (chế độ 1:1)
  locale: 'vi' | 'en' | 'ja',
  content: CampContent,         // dữ liệu thay cho fixture game (gồm rootSlots)
  initialState: SubStateId,     // trạng thái ứng với URL lúc tải
  initialEntryId?: string,      // ví dụ slug bài khi tải /posts/<slug>/
  onStateChange(state, entryId?), // host đổi URL
  onReadingRect(rect | null),   // vùng host đặt HTML chữ dài (tọa độ CSS px)
  onOpenEntry(screen, entryId), // người xem chọn một mục có trang riêng
  onExternalLink(href),         // slot trỏ ra ngoài (P3R MENU)
  audio: { sfx: boolean, bgm: boolean },
  textFallbackFamily: string,   // font cho chuỗi font game không vẽ được
}) → { goTo(state, entryId?), setContent(content, locale), setAudio(...), dispose() }

CampContent = {
  rootSlots: 9 × { label: string, target: SubStateId | { href: string } },
  defaultRootSlot: number,      // con trỏ mặc định (JOURNAL = slot QUEST)
  screens: { quest?, item?, persona?, stats?, socialLink?, calendar?, system? },
}
```

- `rootSlots` theo đúng 9 vị trí slot của game. Nhãn vẽ bằng font game, con trỏ co giãn theo bề rộng chữ (xem phần quyết định sau review).
- Đường đi game không có (EQUIP → Sound, STATS → `stats.characterDetail`, SYSTEM → `system.config`) nằm trong một lớp graph riêng của chế độ host, không sửa `menuGraph` sinh từ game.
- Mỗi phần trong `screens` là dữ liệu theo từng màn hình (danh sách mục, mỗi mục có id, tiêu đề, phụ đề, ngày, nhãn, mô tả ngắn, chỉ số nếu màn hình cần). Schema chính xác do builder định nghĩa trong p3r, dựa trên những gì từng màn hình đang hiển thị từ fixture.
- **Không truyền `content`** = dùng fixture game như hiện tại. Chế độ 1:1, `?replay=`, `pnpm verify` đi đường này và không đổi.
- Mỗi màn hình đọc dữ liệu qua một lớp provider thay vì gọi thẳng `buildRequestEntries()` v.v. Fixture game là provider mặc định.
- Text renderer kiểm tra coverage của chuỗi với cmap của font game (dữ liệu coverage sinh lúc `pnpm gen`), không đủ thì vẽ bằng `textFallbackFamily`.

### 3. Phía blog

- Astro xuất `/camp-content.<lang>.json` lúc build từ content collections và dữ liệu hiện có (`src/data/presets/*.json`, trang about/contact). Thân bài **không** nằm trong JSON; nó nằm trong HTML của `/posts/<slug>/`.
- Một layout chung cho mọi trang: HTML chế độ đọc + `<canvas>` + script host nhỏ. Script host kiểm tra điều kiện chạy engine, tải `host.js`, gắn `onStateChange` vào `history`, đặt `<article>` theo `onReadingRect`.
- Khi điều hướng trong engine tới một bài, host lấy HTML của bài (fetch trang tĩnh, lấy `<article>`) rồi đặt vào vùng đọc.
- Bảng URL ↔ sub-state là một module dữ liệu trong blog, có test hai chiều.
- Phần sẽ xoá khỏi blog (danh sách duy nhất): `src/scripts/hero/**` (VRM cũ); menu DOM và hiệu ứng thay bằng engine (`menu.ts`, `water.ts`, `transitions.ts`, `procedural-fx.ts`, `slab-shadow.ts`, `ripples.ts`, `room.ts`, `stage-*.ts`, màn đồng hồ loading); phần nhạc cũ (`mp3-dock.ts`, `music-player.ts`, `tracks.ts`, kéo thả file, synth demo, prop MP3 3D); trang `/lounge/` (thay bằng 301 tới `/music/`). Builder xác nhận từng file không còn được dùng trước khi xoá.

### 4. Chế độ đọc

Là HTML tĩnh của mọi trang, có hai vai trò: hiện ngay lúc tải và là giao diện chính trên điện thoại/máy yếu. Style lấy từ palette và sprite của game (qua `/@p3r/*`), tiêu đề Latin bằng font game, chữ tiếng Việt bằng Be Vietnam Pro. Khi engine chạy, chế độ đọc ẩn đi trừ `<article>` được đặt vào vùng đọc.

## Nghiệm thu

Trải nghiệm trước, kỹ thuật sau.

1. **Ảnh đối chiếu cạnh nhau** cho từng mục trong bảng ở 1920×1080: màn hình blog bên cạnh cùng màn hình đó trên `p3r-menu.minhthuan.dev`. Khung, panel, nhân vật, nền, vị trí chữ phải trùng; chỉ nội dung khác.
2. **Quay video** một vòng: trang chủ → JOURNAL → mở bài → cuộn → back → PROJECTS → ABOUT → CONTACT → ARCHIVE → trang chủ, bằng chuột, rồi bằng bàn phím, rồi bằng tay cầm.
3. **Tiếng Việt**: ảnh chụp danh sách JOURNAL và một bài có đủ dấu (`ạ ợ ữ ỹ`), không vỡ, không trộn font.
4. **Điện thoại 390 px** và trình duyệt không WebGL2: chế độ đọc, ảnh chụp từng mục.
5. **Ràng buộc kỹ thuật**: p3r `pnpm test`, `pnpm test:gates`, `pnpm build`, `pnpm verify` cho kết quả như trước thay đổi ở chế độ 1:1; blog `npm test`, `npm run build`, `blog:lint`, Playwright; không binary game nào trong `git ls-files` của hai repo; bài đọc được khi tắt JS.

## Phần để builder quyết

- Schema chi tiết của `CampContent` cho từng màn hình, và cách điền những ô game có mà blog không có (ví dụ chỉ số Stats).
- Cách mở rộng khung `quest.detail` thành vùng đọc (số đo mới trong `data/measurements/`).
- Ngưỡng bật engine, cách fade từ chế độ đọc sang canvas.
- Độ đậm/nghiêng của font dự phòng cho gần font game.
- Cách chia chunk của bundle host và tên tiền tố version trên R2.
- Thứ tự làm và chia task (theo plan sẽ viết sau khi duyệt).

## Quyết định sau bước reviewer đọc thử (của Claude, tác giả có thể sửa)

- **Nhãn menu gốc**: chữ ở menu gốc của game là sprite hình (SKILL…SYSTEM), không phải text. Blog vẽ nhãn của mình bằng font game (FOT-Skip, đủ chữ Latin hoa). Hình con trỏ (wedge, mặt nạ đỏ) giữ tỉ lệ của game nhưng co giãn theo bề rộng từng chữ. Ảnh đối chiếu `/` so khung, vị trí slot, độ nghiêng và con trỏ; không so nét chữ.
- **Đường đi game không có** (ví dụ từ menu gốc vào thẳng Sound, hoặc vào thẳng `stats.characterDetail`): dùng đúng chuyển cảnh lúc vào màn hình đó của game, rồi dừng ở sub-state đích. Không tự chế chuyển cảnh, không chạy qua các màn trung gian. Back từ những trang này về thẳng menu gốc. Các đường này nằm trong một lớp graph riêng của chế độ host; `menuGraph` sinh từ game không đổi.
- **Ngôn ngữ**: blog đang có vi/en/ja (`src/lib/i18n.ts`, `lang` trong bài). Hợp đồng nhận thêm `locale` và có `setContent(content, locale)`; Astro xuất `/camp-content.<lang>.json`. Chữ UI trên canvas theo ngôn ngữ đang chọn. Kiểm tra fontTools ngày 2026-12-09: `FOT-SkipPro-E` và `FOT-SkipStd-E` có đủ kana/kanji mẫu, nên tiếng Nhật dùng font game. Chỉ tiếng Việt cần font dự phòng.
- **Ghim asset**: file dưới `/@p3r/<asset>` bị ghi đè mỗi lần deploy p3r, và đường dẫn `/@p3r/...` được ghi cứng ở hàng nghìn chỗ trong `src/generated/` (đếm ngày 2026-12-09: `sprites.ts` 4960, `assets.ts` 977, `audio.ts` 596…). Ràng buộc: **URL asset của chế độ 1:1 không đổi**. Chế độ host nhận `assetBase`, và mọi URL `/@p3r/` được đổi tiền tố tại một chỗ duy nhất lúc tải. Mỗi version host có một bản snapshot asset riêng trên R2 dưới `/@p3r/h/<version>/`; khoảng 611 MiB mỗi bản, vài bản vẫn nằm trong free tier.

## Lát cắt đầu tiên (bắt buộc)

Làm một lần không có nghĩa là làm hết trong một phiên. Trước khi làm 7 màn hình còn lại, builder làm trọn một đường: **menu gốc → JOURNAL → mở một bài tiếng Việt trong khung Quest mở rộng → back**, deploy lên một URL preview. Tác giả xem một lần; các màn hình còn lại chép theo mẫu đã duyệt. Hai điều chưa biết rủi ro nhất (vị trí vùng đọc, font dự phòng đứng cạnh font game) chỉ lộ ra trên màn hình.

## Ghi chú cho người viết plan

- Plan đặt ở Tier 2: `~/.local/state/agent-artifacts/ateliermizumi.github.io/2026-12/`, không đặt trong repo.
- Phần việc trong p3r cần spec riêng nằm trong repo p3r, viết chỉ từ hợp đồng ở mục 2. Chính sách truy cập của p3r cấm agent ở đó đọc repo blog.
- Sau khi duyệt: sửa dòng về asset trong `~/Projects/_workspace/MEMORY.md` (đang ghi "rips stay local") cho khớp quyết định dùng asset thật, rồi chạy `workspace-lint.sh`.

## Câu hỏi đã được tác giả trả lời (2026-12-09)

1. **Thứ tự menu gốc**: giữ vị trí slot của game; con trỏ mặc định ở JOURNAL.
2. **Phần sửa dở trong `p3r-reload-menu`** (20 file, ~450 dòng, trên `6338fdd`): bước đầu tiên của plan là chạy test/gate trên phần đó, tác giả duyệt và commit. Commit đó là mốc so sánh cho mọi kiểm tra "không đổi" của chế độ 1:1.
3. **MUSIC và LOUNGE**: MUSIC dùng bộ chọn OST P3R có sẵn. Bỏ khỏi blog: dock MP3 (`mp3-dock.ts`), `music-player.ts`, kéo thả file, synth demo, prop MP3 3D, `tracks.ts`. Slot thứ 9 là "P3R MENU", link sang `p3r-menu.minhthuan.dev`.
