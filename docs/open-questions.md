# Open questions

What still stands between the site and handover, grouped by who has to decide.
When one is settled, record the answer in [`decisions.md`](decisions.md) and
remove it from here. The aim is an empty file on handover day.

---

## Before launch

### 1. Test the CMS in a browser

Nothing about Decap has been clicked through yet — the model is checked by
`pnpm verify:cms`, but only against the files, not against Decap itself. Run
it against the working copy (`docs/cms.md`, "Editing locally"), then:

- [ ] Every page opens, and its block list shows each block with its summary.
- [ ] `GlossaryList`, a block type with no settings, shows on `/glossary` with
      only its Anchor field, and the page saves with it intact.
- [ ] Saving a page **without changing anything** leaves `git diff` empty. If
      Decap rewrites the JSON (key order, indentation), that is noise in the
      history rather than lost data — but any key that disappears is a bug in
      the model.
- [ ] Editing one nested field (a box, a carousel card, a timeline entry)
      changes only that field.
- [ ] Adding, removing and reordering blocks works, including an anchor.
- [ ] An image upload lands in `public/images/` as WebP, and the block points
      at it.
- [ ] A PDF uploaded under Footer → Factsheets lands in `public/files/`
      unconverted, and the link points at it.
- [ ] `site.json` saves, and a new glossary entry is written as
      `src/content/glossary/<slug>.md`.
- [ ] A Heading 1 typed into a body field still passes `pnpm check`.

Then `pnpm check`, and `git checkout -- src/content public/images public/files`
to drop the test edits.

**Progress, 2026-10-08.** Saving `/benefits` (the page title, and the body of
a box in a nested list) and `/glossary` (the title) changed exactly the edited
lines: no key dropped, reordered or reformatted, and the `GlossaryList` block
came back as it was. That settles the round-trip and the no-settings block.
Still to try: the block list and the Anchor-only field as they appear in the
editor, adding and reordering blocks, an image upload, a PDF upload,
`site.json`, a new glossary term, and a Heading 1 in a body field.

---

## On handover day

These are steps, not questions — `docs/cms.md` explains them.

- `git tag handover && git push origin handover`: the restore point for the
  client's content.
- `http://localhost:4321` out of the Worker's `ALLOWED_ORIGINS`.
- The accounts to the client: `docs/cms.md`, "Handing the accounts over".
