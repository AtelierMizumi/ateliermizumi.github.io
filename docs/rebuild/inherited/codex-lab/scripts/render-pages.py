"""Render checked-in HTML from the lab's local content. Run with python-markdown-it-py and PyYAML."""
from html import escape
from pathlib import Path
import re

from markdown_it import MarkdownIt
from yaml import safe_load

root = Path(__file__).resolve().parent.parent
site = root / "listening"
post_path = "posts/window-manager-typescript-state-to-rectangles/"
project_path = "projects/mizu-l2d/"
navigation = (("", "Home"), (project_path, "Projects"), ("archives/", "Archive"), ("about/", "About"))

_, metadata, source = (root / "content/window-manager.md").read_text().split("---", 2)
post = safe_load(metadata)
heading_ids = []

def section(match):
    text = match[1]
    name = f"section-{len(heading_ids) + 1}"
    heading_ids.append((name, text))
    return f'<h2 id="{name}">{text}</h2>'

markdown = MarkdownIt("commonmark").enable("table")
article = re.sub(r"<h2>(.*?)</h2>", section, markdown.render(source))
contents = "".join(f'<li><a href="#{name}">{text}</a></li>' for name, text in heading_ids)
archive_entries = [
    ("2026-11-10", "TypeScript", post["title"], post_path, "Tiling, state và phép chia hình chữ nhật."),
    ("2026-11-14", "Linux", "mizu-l2d · GTK, WebKit và Wayland", project_path, "Ranh giới giữa host, renderer và engine."),
]
model_control = '<button data-3d-button class="scene-choice" type="button" hidden aria-pressed="false">Bật 3D</button>'
archive = "".join(
    f'<li data-topic="{topic}"><time datetime="{date}">{date}</time>'
    f'<div><a data-route href="../{href}">{escape(title)}</a><p>{desc}</p></div></li>'
    for date, topic, title, href, desc in archive_entries
)

def page(path, view, title, body, head=""):
    base = "../" * path.count("/") or "./"
    links = "".join(
        f'<a data-route href="{base + href}"' + (' aria-current="page"' if href == path else "") +
        f'>{label}</a>' for href, label in navigation
    )
    html = f"""<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="icon" href="data:,">
  <meta name="theme-color" content="#0a1421">
  <title>{escape(title if view == "home" else title + " · Midnight Atelier")}</title>
  {head}
  <link rel="stylesheet" href="{base}player.css">
  <script type="module" src="{base}main.js"></script>
</head>
<body data-view="{view}">
  <a class="skip" href="#content">Đến nội dung</a>
  <header class="site-header">
    <a class="wordmark" data-route href="{base}">MIDNIGHT<span>ATELIER</span></a>
    <nav aria-label="Điều hướng">{links}</nav>
  </header>
  <main id="content" data-view="{view}" tabindex="-1">
    {body}
  </main>
  <footer class="settings">
    <button data-sound type="button" aria-pressed="false" hidden>Âm thanh giao diện</button>
    <button data-ambient type="button" aria-pressed="false" hidden>Dừng hiệu ứng nền</button>
  </footer>
  <aside class="dock" aria-label="Nhạc nền">
    <img data-listener src="{base}media/avatars/twist-tide-article.webp" alt="" width="360" height="420">
    <div class="dock-controls">
      <button data-play type="button" hidden><span data-play-icon aria-hidden="true">▶</span><span data-play-label>Nghe Nocturne</span></button>
      <button data-collapse type="button" hidden aria-label="Thu gọn nhân vật" aria-expanded="true">−</button>
    </div>
    <p data-player-status class="dock-message" role="status" hidden></p>
    <noscript><p>Bật JavaScript để dùng trình phát nhạc.</p></noscript>
  </aside>
  <audio src="{base}nocturne.wav" preload="none" loop></audio>
</body>
</html>
"""
    directory = site / path
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(html)

page("", "home", "Midnight Atelier", f"""
<section class="home-intro">
  <div class="home-copy">
    <h1>Midnight<br><em>Atelier</em></h1>
    <p>Ghi chép về phần mềm, giao diện và desktop Linux.</p>
    <div class="home-links">
      <a class="primary-link" data-route href="archives/">Đọc blog <span aria-hidden="true">↗</span></a>
      <a data-route href="{project_path}">Xem dự án <span aria-hidden="true">↗</span></a>
    </div>
    <fieldset class="avatar-settings" data-avatar-settings hidden>
      <legend class="sr-only">Tùy chỉnh nhân vật</legend>
      <div><label for="avatar-choice">Nhân vật</label><select id="avatar-choice" data-avatar-select><option value="twist">Twist</option><option value="alicia">Alicia</option></select></div>
      <div><label for="palette-choice">Tông màu</label><select id="palette-choice" data-palette-select><option value="tide">Thủy triều</option><option value="dusk">Chạng vạng</option></select></div>
    </fieldset>
    {model_control}
  </div>
  <div class="stage" data-stage aria-hidden="true"><img src="media/avatars/twist-tide-home.webp" alt="" width="440" height="520" fetchpriority="low"></div>
</section>
""")

page("archives/", "archive", "Archive", f"""
<section class="section-head">
  <div>
    <p class="eyebrow">Ghi chép</p>
    <h1>Archive</h1>
    <p>Tìm theo chủ đề hoặc mở bài để đọc.</p>
  </div>
  <div class="stage stage-bust" data-stage aria-hidden="true"><img src="../media/avatars/twist-tide-archive.webp" alt="" width="440" height="520"></div>
</section>
<div class="filters" data-filters hidden role="group" aria-label="Lọc theo chủ đề">
  <button aria-pressed="true" data-filter="all">Tất cả</button>
  <button aria-pressed="false" data-filter="TypeScript">TypeScript</button>
  <button aria-pressed="false" data-filter="Linux">Linux</button>
  <output data-count aria-live="polite"></output>
</div>
<ul class="archive" data-archive-list>{archive}</ul>
""")

page(project_path, "projects", "mizu-l2d", f"""
<section class="section-head">
  <div>
    <p class="eyebrow">Projects / Linux</p>
    <h1>mizu-l2d</h1>
    <p>Live2D wallpaper cho Wayland và Niri. GTK quản lý lớp nền, WebKit hiển thị scene.</p>
    {model_control}
  </div>
  <div class="stage stage-project" data-stage aria-hidden="true"><img src="../../media/avatars/twist-tide-projects.webp" alt="" width="440" height="520"></div>
</section>
<div class="gallery" data-gallery>
  <div class="gallery-tabs" data-gallery-controls role="group" aria-label="Chọn ảnh dự án" hidden>
    <button type="button" data-preview="architecture" aria-pressed="true">Kiến trúc</button>
    <button type="button" data-preview="telemetry" aria-pressed="false">Telemetry</button>
  </div>
  <figure data-panel="architecture" data-caption="Luồng từ GTK và WebKit đến engine Live2D.">
    <img src="../../media/architecture.webp" alt="Sơ đồ các thành phần của mizu-l2d" width="1000" height="486">
    <figcaption>Luồng từ GTK và WebKit đến engine Live2D.</figcaption>
  </figure>
  <figure data-panel="telemetry" data-caption="Trang showcase trình bày tính năng mirror, pause-on-cover và quickstart.">
    <img src="../../media/telemetry.webp" alt="Ảnh trang showcase về tính năng quản lý tài nguyên" width="1000" height="486">
    <figcaption>Trang showcase trình bày tính năng mirror, pause-on-cover và quickstart.</figcaption>
  </figure>
  <output data-caption-status class="sr-only" aria-live="polite"></output>
</div>
<div class="project-links">
  <a data-route href="../../{post_path}">Đọc bài về layout phần mềm <span aria-hidden="true">↗</span></a>
  <a href="https://github.com/AtelierMizumi/mizu-l2d">Mã nguồn mizu-l2d <span aria-hidden="true">↗</span></a>
</div>
""")

page(post_path, "article", post["title"], f"""
<article class="reading">
  <header class="article-head">
    <a data-route class="eyebrow" href="../../archives/">← Archive</a>
    <h1>{escape(post["title"])}</h1>
    <p class="article-meta"><time datetime="{post['date']}">10/11/2026</time><span>TypeScript</span></p>
  </header>
  <details class="toc">
    <summary>Mục lục</summary>
    <ol>{contents}</ol>
  </details>
  {article}
  <footer class="article-end"><a data-route href="../../archives/">← Về Archive</a></footer>
</article>
""", f"""
  <meta name="description" content="{escape(post['description'], quote=True)}">
  <meta name="authoring-revision" content="{post['source_revision']}">
  <meta name="article:published_time" content="{post['date']}">
  <meta name="article:section" content="{', '.join(post['categories'])}">
  <meta name="keywords" content="{', '.join(post['tags'])}">
""")

page("about/", "about", "About", """
<section class="section-head">
  <div>
    <p class="eyebrow">Atelier Mizumi</p>
    <h1>About</h1>
    <p>Mình là Thuận, còn dùng tên AtelierMizumi. Mình học ở VKU, thích viết phần mềm, chơi game thư giãn và osu!.</p>
    <p><a href="https://github.com/AtelierMizumi">GitHub ↗</a> · <a href="mailto:me@minhthuan.dev">Email ↗</a></p>
  </div>
  <div class="stage stage-bust" data-stage aria-hidden="true"><img src="../media/avatars/twist-tide-about.webp" alt="" width="440" height="520"></div>
</section>
""")
