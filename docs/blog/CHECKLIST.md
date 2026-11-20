# Checklist before handing a draft back

Run top to bottom. Tick each line honestly; if a line is false, fix the draft first.

**Truth**
- [ ] Every fact comes from the brief, a file the author gave, or a source I linked. Nothing guessed.
- [ ] Every unknown is a `TODO(author): ...`, not a plausible answer.
- [ ] I wrote no feelings or events the brief does not contain.
- [ ] Anything an AI or tool did is said in one plain sentence.
- [ ] Case study: `source_revision` and `verified_on` are set and links use the commit hash.
- [ ] No output of a command is invented.

**Voice**
- [ ] "mình" and "bạn" throughout. No "tôi".
- [ ] No hype words, no AI filler, no clickbait.
- [ ] At most two hedges in the whole post; at most one or two short statements of what I did not check.
- [ ] Short sentences, one idea per paragraph, each `##` opens with what it answers.
- [ ] Reads like a person telling a friend, not a report, not an advert.

**Reading experience**
- [ ] `:::tldr` is before the first `##`.
- [ ] A visual block at least every 400 words (aim for 300).
- [ ] Every `::shot` says exactly what to capture and what to hide.
- [ ] The main result is in a table, chart or callout.
- [ ] Headings are short and make sense as a side menu.

**Machine**
- [ ] `npm run blog:lint -- ../docs/blog/drafts/<slug>.md` shows 0 errors.
- [ ] Remaining warnings are only `todo-author` or `shot-file` (the author's job). I listed them in my handoff message.
- [ ] `draft: true` and `editorial_status: draft`.

**Handoff message** (end your reply with this, in Vietnamese): the file path, the lint result, the number of `TODO(author)`, and the list of screenshots the author still has to capture.
