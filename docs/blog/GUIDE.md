# Blog writing guide (for human and AI authors)

Audience of this guide: any writer, human or model (ChatGPT, Nemotron, open-source models). It is written in English because models follow English instructions more reliably. **The posts themselves are written in Vietnamese.** Technical terms stay in English.

If you only have room for one file, paste `PROMPT-PACK.md` instead of this guide. It contains the same rules in short form.

## 0. How the pieces fit

| File | What it is | Who uses it |
|---|---|---|
| `BRIEF-TEMPLATE.md` | The author's real experience, 6-8 bullets. **Input to every post.** | Author fills, writer reads |
| `POST-TEMPLATE.md` | Skeleton of a post for each of the 3 formats | Writer copies |
| `GUIDE.md` (this file) | Rules, block syntax, voice | Writer reads |
| `CHECKLIST.md` | Self-check before handing the draft back | Writer runs |
| `PROMPT-PACK.md` | Short system prompt plus a 3-step workflow for weaker models | Paste into the chat |
| `examples/atelier6k-example.md` | A complete post in the right voice, using the blocks | Writer imitates |
| `npm run blog:lint -- <file>` (in `site-next/`) | Machine check. Prints one fixable issue per line | Writer runs, then fixes |

Workflow in one line: **author fills a brief -> writer makes an outline -> writer drafts -> `blog:lint` is clean -> author adds screenshots and approves.**

## 1. Iron rules (never break these)

1. **Never invent facts.** No made-up numbers, benchmarks, file paths, commands output, versions, dates, prices, quotes, or things the author did or felt. Use only: the brief, files and links the author gave you, and public documentation you can cite.
2. **Unknown means a marker, not a guess.** Write `TODO(author): <what is needed>` inline. The linter counts them. A post with any `TODO(author)` cannot be published.
3. **Never invent the author's experience or feelings.** If the brief does not say how it felt, do not write how it felt.
4. **Say who did what.** If an AI or a tool did part of the work, say so in one plain sentence.
5. **Technical claims need a source.** Case studies need `source_revision` (the commit that was read) and `verified_on` (a date). Link to a permanent URL that includes the commit hash, not `main`.
6. **You cannot take screenshots or record video.** Leave a `::shot` block that says exactly what to capture (section 5). Diagrams (mermaid) and charts you can write yourself.
7. **Do not use a block that is not in section 5.** Blocks that do not exist are listed in section 9 so you know to leave them out.

## 2. Voice: how the author sounds

The author is a Vietnamese student who builds things and writes about them as a friend would. Write like a person telling a peer what happened, not like a report and not like an advertisement.

Rules:
- First person: **"mình"** for I, **"bạn"** for the reader. Never "tôi", never "chúng ta" for something only the author did.
- Short sentences. One idea per paragraph. Start with the thing, not with a warm-up.
- Say what happened in order: what I wanted, what I did, what got in the way, what I have now.
- **Humble, not self-deprecating.** Be exact about limits when they change the conclusion: one short sentence, once or twice per post at most ("Mình chưa thử trên máy thật."). Do not apologise, do not pile up "có lẽ / chắc là / hình như" (limit: 2 hedges per post), do not confess things that do not matter. If you do not know a minor detail, leave it out.
- **Natural, not stiff.** Plain words over formal ones. Contractions of thought are fine ("khá cụt", "mắc ở chỗ này"). No lecture tone.
- A short "if I did it again" line is welcome when there is a real lesson. It is optional. Never preach.
- Credit people and tools by name when they helped.
- Banned: hype and ad words ("tuyệt vời", "đột phá", "siêu nhanh", "hoàn hảo", "game-changer", "cách mạng", "đỉnh cao"), clickbait ("bạn sẽ ngạc nhiên"), AI filler ("Trong thế giới ngày nay...", "Hãy cùng khám phá...", "Hãy cùng nhau..."). The linter rejects these.

### Right and wrong, from the author's own writing

| Wrong | Right |
|---|---|
| Hành trình khám phá thiết kế PCB thật tuyệt vời và đầy cảm hứng! | Mình học theo video để vẽ mạch bằng KiCad, từ schematic sang bố trí linh kiện và routing. |
| Thật ra mình cũng không chắc lắm, có lẽ mình làm sai, xin lỗi nếu có thiếu sót. | Mình không còn nhớ tên phần mềm CAD đó; nó không đổi kết luận của bài. |
| Dự án đã thành công vang dội. | Dự án dừng ở bước mua linh kiện, nên chưa có chiếc keypad nào để dùng. |
| Việc đo đạc là một thách thức to lớn. | Phần mình nhớ nhất là ngồi đo cho case cutout khớp với PCB. |
| Cách đơn giản nhất là X. Nhưng thực tế phức tạp hơn nhiều. | Ý đầu tiên là X. Nó chưa đủ vì Y. |

A paragraph rewritten (illustration of the register, from the Niri/KDE case study): "Mình muốn Niri và KDE sống chung một máy mà không đụng nhau. Ý đầu tiên là cho mỗi bên một thư mục riêng. Nhưng một desktop không chỉ nằm trong thư mục của nó: portal, MIME mặc định, theme và gsettings đều là chỗ dùng chung. Đổi nhầm một chỗ, KDE vẫn chạy, chỉ là cảm giác khác đi."

## 3. The three post formats

Pick one. Copy its skeleton from `POST-TEMPLATE.md`.

**(a) Case study** (a design decision or a bug, with evidence). Sections: `:::tldr` -> Vấn đề -> Mình đã kiểm tra thế nào -> Kết quả (with a table, chart or diagram) -> Giới hạn -> Đọc thêm. Needs `categories` containing `case-study`, plus `source_revision` and `verified_on`.

**(b) Step-by-step guide** (install, setup, how-to). Sections: `:::tldr` -> Bạn cần gì trước khi bắt đầu -> a `:::steps` block, each step ending with how to check it worked -> Nếu gặp lỗi -> Đọc thêm. Commands go in `:::terminal`.

**(c) Personal project note** (what I tried and where it stands). Sections: `:::tldr` -> why I started -> what I did (2-3 headed sections) -> where it stopped or stands now -> files and links. Closest to the author's natural voice.

Length: 800-1800 words. Under 400 words with no visual block, or any stretch over 400 words with none, fails lint.

## 4. File format

Write one Markdown file with YAML front matter. File name: `<slug>.md` (lowercase, hyphens, no accents). Save drafts in `docs/blog/drafts/<slug>.md`.

```yaml
---
title: "Tiêu đề ngắn, nói đúng nội dung"
date: 2026-11-20
description: "Một câu tóm tắt, dưới 200 ký tự."
lang: vi
categories: [Projects]
tags: [atelier6k, kicad]
draft: true
editorial_status: draft
# case studies only:
# source_revision: <full commit hash that was read>
# verified_on: 2026-11-09
---
```

- `draft: true` always, until the author publishes. `editorial_status` goes `brief` -> `draft` -> `review` -> `published`. A writer sets at most `draft`. The author sets `review` and `published`.
- Title: sentence case, no clickbait, a colon only if you quote it (`"..."`).
- Body headings start at `##`. Never `#` (the title is the h1).
- Images use `::shot`, not `![](...)`, so the screenshot list stays complete. A plain image still needs alt text.

## 5. Blocks you may use

Two kinds. A **leaf** block is one line: `::name{key="value" key2="value2"}`. A **container** block wraps text: `:::name{...}`, content, then a line with only `:::`. Values are in double quotes, on one line, with no double quote inside.

### `:::tldr` (required, before the first `##`)
2-3 sentences: what this is and where it ends up.
```
:::tldr
Mình làm theo một video để vẽ keypad bằng KiCad. Dự án dừng ở bước mua linh kiện.
:::
```

### `::shot` (screenshot or photo the author will add)
All four attributes are required. `id` is lowercase-with-hyphens and names the file `public/img/posts/<slug>/<id>.png` (or jpg/webp/svg). `ask` tells the author what to capture: which screen or command, what must be visible, what to hide (hostnames, tokens, emails).
```
::shot{id="kicad-board" alt="Board 6 phím trong KiCad, nhìn từ trên xuống" caption="Bản vẽ PCB rev 0 trong KiCad." ask="Mở file PCB rev 0 trong KiCad, chụp toàn board, ẩn cửa sổ phụ."}
```

### mermaid diagram (you write it)
A fenced block with language `mermaid`. Use for flows, timelines, structure. Keep it under 12 nodes, labels in Vietnamese.
````
```mermaid
flowchart LR
  A[Xem video] --> B[Vẽ trong KiCad] --> C[Vẽ case] --> D[Mua linh kiện]
```
````

### `:::terminal` (commands the reader types)
Put only commands, one per line, no `$`. Do not invent the output. If the output matters, add a `::shot` or ask the author with `TODO(author)`.
```
:::terminal{title="Lấy repo"}
git clone https://github.com/AtelierMizumi/atelier-keypad
:::
```

### `:::callout{type="info|tip|warning|danger"}`
Use sparingly: at most one per ~500 words. `warning` for things that break, `tip` for shortcuts, `info` for context.

### `:::steps`
Numbered list inside; every step ends with a line starting `Kiểm tra:` that says how to see it worked.

### `:::details{summary="Tiêu đề phần gập"}`
Optional or long side content (logs, extra background). Never put the main argument here.

### `::video{yt="VIDEO_ID" alt="..." caption="..."}` or `::video{src="clip.mp4" alt="..." caption="..."}`
For a video the author or someone else made. `alt` describes what is shown. Local `src` files are added by the author.

### `::chart{data="results.csv" alt="..." caption="..."}`
A chart drawn from a CSV at `public/data/posts/<slug>/results.csv`. You may write the CSV only from numbers in the brief or a cited source. First row is a header. The component picks bar or line from the columns.

### `::compare{before="shot-id" after="shot-id" alt="..." caption="..."}`
A before/after slider between two `::shot` ids that exist in the post.

Tables are normal Markdown tables. Footnotes are `[^1]`.

## 6. Visual anchors: how to avoid a wall of text

- **Every 300-400 words there must be at least one visual block**: `::shot`, mermaid, `:::terminal`, `:::callout`, `::chart`, `::compare` or `::video`. Linter limit: 400 words.
- Each `##` section opens with one sentence saying what the section answers.
- Put the most important number or result in a table, chart or callout, not buried in a paragraph.
- A diagram should show the mechanism (what talks to what, in what order), not decorate.
- The reader gets, for free, a side menu with the current section highlighted, a reading-progress bar, anchor links on headings, and zoom on images. Do not write these. Keep headings short and meaningful so the side menu reads well.

## 7. Evidence and links

- Link to code at a fixed commit: `https://github.com/AtelierMizumi/<repo>/blob/<commit>/<path>`.
- Quote at most one short sentence from any source, with the link. Never paste long text from other sites.
- Do not rely on a link you have not opened. If you cannot open it, leave `TODO(author): kiểm tra link`.
- The linter does not check that links are alive. The author checks links in review.

## 8. Quality gate

From `site-next/`:

```
npm run blog:lint -- ../docs/blog/drafts/<slug>.md
```

Output lines look like `file:42 error [shot-attrs] ::shot is missing caption. Fix: add caption="...".` Fix every `error`. Fix `warn` unless the warning is a `TODO(author)` or a missing screenshot file, which only the author can resolve. The post is ready for `review` when there are no errors.

## 9. What does not exist yet (do not write these)

These are planned and will be added later. Writing them now breaks the post: audio player, 3D hero scene, scrollytelling steps, animated graph beyond `::chart`, glossary tooltips, code tabs, KaTeX maths. If a post would benefit from one, add `TODO(author): <which block and why>` and carry on with the blocks above.

Also note: the site does not render the `::` and `:::` blocks yet (the components are built after this guide). Drafts in `docs/blog/drafts/` are safe; do not copy a draft into `site-next/src/content/posts/` (that folder is wiped and rebuilt from the old Jekyll posts on every build).
