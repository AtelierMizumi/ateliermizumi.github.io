# minhthuan.dev Domain Architecture Design

Ngày: 2026-11-09 (rev 2026-11-09 14:55 — bỏ Vercel)
Trạng thái: ĐÃ DUYỆT (sau grill Q1-Q5 + chốt bỏ Vercel)
Owner: Minh Thuận — AtelierMizumi

## 1. Yêu cầu đã chốt

- Domain mới: minhthuan.dev đăng ký trên Cloudflare, dùng Cloudflare DNS đồng bộ.
- **Tất cả web deploy lên Cloudflare Pages/Workers, bỏ Vercel hoàn toàn.** Không còn `*.vercel.app` làm fallback cho domain mới (giữ vercel.app cũ tới khi Pages mới ổn định, sau đó tắt project Vercel).
- Apex (minhthuan.dev + www) = Portfolio (terminal-portfolio). Blog tách bạch hoàn toàn ở blog.minhthuan.dev.
- Blog hiện có là ateliermizumi.github.io (Jekyll Chirpy 7.2.4). Chuyển lên Cloudflare Pages (không còn GitHub Pages custom domain), cộng thêm file CNAME tương thích để tương thích Pages và redirect. Giữ user.github.io làm redirect 301 về blog.minhthuan.dev sau khi FFmpeg-Converter-App đã có subdomain riêng.
- Phase 1 Cloudflare Pages/Workers migrate ngay: terminal-portfolio, blog, TheBookOfAnswers, riceboot, jlpt-countdown.
- Phạm vi ngoài Phase 1 (Phase 2): KotobaFlow, miraigo-fe, mizu-l2d showcase, FFmpeg-Converter-App, kamlux docs — **tất cả về Cloudflare Pages**, bỏ Vercel/Netlify/GitHub Pages.
- **RESERVED**: `travelai.minhthuan.dev` đã được Claude / TravelAI deploy đặt tên và chạy qua Cloudflare Tunnel (School/TravelAI/docker-compose.edge.yml + Caddy, PUBLIC_ORIGIN=https://travelai.minhthuan.dev). Tuyệt đối không chiếm, không redirect, không ghi đè.
- Các project thuộc School/ nói chung không cấp subdomain Phase 1/2 khi chưa duyệt.
- 85 repos trên GitHub AtelierMizumi; 45 repos đã clone local. 2 repo web mới clone vào Tools/ateliermizumi.github.io và Tools/terminal-static-site (repo trống).
- Wrangler oauth token hết hạn 2026-10-20, wrangler không có trong PATH. Trước khi deploy cần: cài wrangler (npx wrangler) và user tự refresh token trên dashboard Cloudflare.

## 2. Kiến trúc DNS (Cloudflare only)

```
minhthuan.dev (Apex)
├── Portfolio (terminal-portfolio -> Cloudflare Pages qua OpenNext) 
├── blog.minhthuan.dev (Cloudflare Pages: ateliermizumi.github.io Jekyll)
├── answers.minhthuan.dev (Cloudflare Pages: TheBookOfAnswers)
├── riceboot.minhthuan.dev (Cloudflare Workers/Pages: riceboot)
├── jlpt.minhthuan.dev (Cloudflare Workers: jlpt-countdown)
├── kotoba.minhthuan.dev [Phase 2 -> Cloudflare Pages]
├── miraigo.minhthuan.dev [Phase 2 -> Cloudflare Pages]
├── mizu.minhthuan.dev [Phase 2 -> Cloudflare Pages]
├── ffmpeg.minhthuan.dev [Phase 2 -> Cloudflare Pages]
└── kamlux.minhthuan.dev [Phase 2 -> Cloudflare Pages]

RESERVED:
└── travelai.minhthuan.dev (Cloudflare Tunnel -> Caddy)
```

### Record DNS Phase 1 (Cloudflare Pages)

- Apex + www: **A record @ -> Cloudflare (proxied)** ngay khi bạn Add Custom Domain trong Pages project `terminal-portfolio`. Cloudflare tự tạo DNS. Không dùng CNAME/A IP Vercel.
- blog/answers/riceboot/jlpt: Cloudflare Pages Custom Domain tự tạo DNS record (A proxied), không tạo thủ công.
- Email Routing: Bật Cloudflare Email Routing (free) ngay từ đầu, tạo MX + SPF/DKIM/DMARC. Tạo tài khoản `me@minhthuan.dev` và `thuanc177@minhthuan.dev`.
- Xóa record `@ A 76.76.21.21 DNS only` và `www CNAME cname.vercel-dns.com` cũ nếu đã tạo (TLS error trước đó là do record Vercel chưa có domain).

### Quy ước tên

- lowercase, không dấu, bỏ hậu tố tools/apps_, dùng tên sản phẩm ngắn.
- Không dùng xeres, moodle, t3code (fork upstream).

## 3. Ràng buộc thực tế trong code

- terminal-portfolio: Next.js 16. Deploy Cloudflare Pages cần `@opennextjs/cloudflare` adapter (OpenNext) — chưa cài trong package.json, phải `npm i -D @opennextjs/cloudflare` và sửa `next.config.js` (xem plan Task 3). URL Vercel hiện tại bỏ dùng sau khi Pages mới OK.
- ateliermizumi.github.io/_config.yml: url `https://www.thuanc177.me` -> `https://blog.minhthuan.dev`. File CNAME chứa `blog.minhthuan.dev` (cho tương thích, Pages đọc custom domain trên dashboard, không cần CNAME GitHub Pages nữa).
- TheBookOfAnswers: local folder `TheBookOfAnswer` (số ít) khác remote `TheBookOfAnswers` (số nhiều). Phải rename/clone đúng tên remote trước khi deploy.
- riceboot/jlpt-countdown: wrangler.jsonc đã có, assets ./dist SPA.
- terminal-static-site: repo trống, chưa gán subdomain.
- travelai: không có wrangler config, Tunnel + Caddy, không thuộc Cloudflare Pages.

## 4. Luồng deploy / rollback

- Cloudflare DNS: chỉ tạo record tự động qua Pages Custom Domain, không tạo tay apex A Vercel.
- Cloudflare Pages: deploy từng project qua `npx wrangler pages deploy` hoặc GitHub integration. Giữ `*.pages.dev` làm fallback.
- Rollback: xóa Custom Domain trên dashboard Pages là rollback về `*.pages.dev`.
- Tắt Vercel project `terminal-portfolio` sau khi Pages apex đã 200 ổn định 7 ngày.

## 5. Bảo mật / Email

- Cloudflare Email Routing (free): MX/SPF/DKIM/DMARC ngay từ đầu. Kiểm tra gửi mail thử.
- Không lưu secret trong conversation; Wrangler token chỉ ở local config, không commit.

## 6. Test & Verification

- `curl -I https://minhthuan.dev` 200, www redirect về apex.
- `curl -I https://blog.minhthuan.dev` 200, layout không vỡ.
- `curl -I https://answers.minhthuan.dev` 200.
- `curl -I https://riceboot.minhthuan.dev` 200, SPA fallback OK.
- `curl -I https://jlpt.minhthuan.dev` 200.
- `curl -I https://travelai.minhthuan.dev` 200 giữ nguyên.
- Mail test: gửi `me@minhthuan.dev` nhận được.

## 7. Ngoài phạm vi

- 60 repos non-web, fork upstream không gán subdomain.
- Migrate blog Jekyll sang Astro (Phase 2).
- Domain thuanc177.me cũ.

## 8. Rủi ro

- terminal-portfolio Next.js cần OpenNext adapter — setup thêm ~30 phút và test build local trước khi deploy.
- Wrangler token hết hạn chặn deploy.
- Tên thư mục local TheBookOfAnswer sai số nhiều dễ nhầm khi deploy.
- Cloudflare Tunnel TravelAI có thể xung đột DNS nếu tạo record trùng travelai — phải né.

---
Self-review sau grill + chốt Cloudflare only: đã sửa TravelAI reserved, DNS Pages-only (bỏ Vercel), blog redirect, OpenNext adapter cho portfolio, Wrangler refresh. Không placeholder.

> **Amendment 2026-11-19:** superseded in part by `../site/2026-11-19-site-rebuild-master-plan.md` (see its "Supersedes" table). The plan wins where they differ.
