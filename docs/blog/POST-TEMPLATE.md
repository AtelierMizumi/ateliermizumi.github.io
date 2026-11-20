# Post templates

Copy one skeleton, delete the others, replace everything in `<angle brackets>`. Section titles are in Vietnamese because the post is. Keep the order.

## (a) Case study

```markdown
---
title: "<Quyết định hoặc lỗi, nói đúng nội dung>"
date: <YYYY-MM-DD>
description: "<Một câu, dưới 200 ký tự>"
lang: vi
categories: [<Area>, case-study]
tags: [<tag>, <tag>]
draft: true
editorial_status: draft
source_revision: <full commit hash that was read>
verified_on: <YYYY-MM-DD>
---

:::tldr
<2-3 câu: vấn đề, cách mình kiểm tra, kết quả.>
:::

## Vấn đề

<Một câu nói mục này trả lời gì. Rồi tình huống thật, theo thứ tự đã xảy ra.>

::shot{id="<id>" alt="<mô tả>" caption="<chú thích>" ask="<chụp gì, ẩn gì>"}

## Mình đã kiểm tra thế nào

<Các bước, link tới file ở đúng commit. Lệnh nằm trong :::terminal.>

:::terminal{title="<tên>"}
<lệnh>
:::

## Kết quả

<Con số hoặc quan sát thật. Đặt kết quả chính vào bảng, ::chart hoặc callout.>

## Giới hạn

<Điều bài này không chứng minh. Một đến ba câu.>

## Đọc thêm

- <link kèm commit>
```

## (b) Step-by-step guide

````markdown
---
title: "<Làm X trên Y>"
date: <YYYY-MM-DD>
description: "<Một câu>"
lang: vi
categories: [<Area>, Setup]
tags: [<tag>]
draft: true
editorial_status: draft
---

:::tldr
<Bạn sẽ làm được gì sau bài này, mất bao lâu, cần gì.>
:::

## Bạn cần gì trước khi bắt đầu

<Danh sách ngắn: hệ điều hành, phần mềm, quyền.>

:::callout{type="warning"}
<Điều có thể mất dữ liệu hoặc làm hỏng máy, nếu có.>
:::

## Các bước

:::steps
1. <Làm gì.>

   Kiểm tra: <thấy gì thì là đúng>.
2. <Làm gì.>

   Kiểm tra: <...>.
:::

::shot{id="<id>" alt="<mô tả>" caption="<chú thích>" ask="<chụp gì, ẩn gì>"}

## Nếu gặp lỗi

<Lỗi mình thật sự gặp, kèm cách xử lý. Không thêm lỗi chưa gặp.>

## Đọc thêm

- <link>
````

## (c) Personal project note

```markdown
---
title: "<Dự án, và nó đang ở đâu>"
date: <YYYY-MM-DD>
description: "<Một câu>"
lang: vi
categories: [Projects]
tags: [<tag>]
draft: true
editorial_status: draft
---

:::tldr
<Mình làm gì, vì sao, hiện nó dừng hoặc đứng ở đâu.>
:::

## Vì sao mình bắt đầu

<Lý do thật, lấy từ brief.>

## <Phần việc chính 1>

<...>

::shot{id="<id>" alt="<mô tả>" caption="<chú thích>" ask="<chụp gì, ẩn gì>"}

## <Phần việc chính 2>

```mermaid
flowchart LR
  A[<bước>] --> B[<bước>]
```

## Hiện giờ

<Nó đang ở đâu. Nếu có bài học thật thì một đoạn ngắn "nếu làm lại".>

## File và link

- <repo + commit>
```
