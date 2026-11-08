# Open questions

What still stands between the site and handover, grouped by who has to decide.
When one is settled, record the answer in [`decisions.md`](decisions.md) and
remove it from here. The aim is an empty file on handover day.

---

## For the client

### 1. The production domain

`astro.config.mjs` still has a placeholder `site: 'https://margarine.imace.org'`.
It feeds every canonical URL and the absolute links in `/llms.txt`.

### 2. Editors need GitHub accounts

The CMS signs in through GitHub, so every editor needs a GitHub account with
push access to `twlyp/imace-margarine` — not the email sign-in the requirements
promised, because Netlify deprecated the service that provided it. Deviation 34
in `decisions.md` has the detail. **This blocks the OAuth setup** (`docs/cms.md`,
Authentication), which should wait for the client's agreement.

### 3. Footer links and the copy this build wrote

Both legal links point at the imace.org home page; the client agreed to link
their existing legal pages, but the actual URLs are still needed.

None of the following comes from the design export. It exists because the
Glossary page was added after the design was handed over, and because the site
gained a footer. All of it is editable in Decap; it is seeded so the pages
render, not because the wording is approved.

| Where | String |
|---|---|
| Nav + page title | "Glossary" |
| Mythbusters CTA label | "Glossary" |
| Footer blurb | "IMACE is the European Margarine Association." |
| Footer legal labels | "Privacy statement", "Legal notice" — both pointing at imace.org pending real URLs |
| Footer headings | "Pages", "Legal" |
| `/llms.txt` title | "Margarine — an IMACE site" |
| `/llms.txt` summary | "Plain-language information about margarine: what it is made of, how it is made, what it contributes to a healthy diet, its environmental footprint, and how it is used in professional kitchens. Published by IMACE, the European Margarine Association." |
| `/llms.txt` headings | "Pages", "Glossary" |

Reused from the export rather than invented: the outbound CTA ("Stay in the
loop" / "Visit IMACE.org"), which moved from Mythbusters to the Glossary page as
the sequence's new final step. The Glossary's heading and intro are the
client's, from the wireframe.

---

## For the designer

### 4. The pull-quote's weight

The pull-quote is set in Noto Serif 400, following the export's preview rather
than the 700/900 that `components.md` specifies. See
[the discrepancy note](decisions.md#noto-serif-weight-400--followed-preview-not-componentsmd).

### 5. `/mythbusters` is a long run of prose

Eighteen questions, each answered in full, make for twenty-odd text bands in a
row. Sharing a background now groups each question with its answer
(deviation 38), but the page is still a wall of reading. The export solved it
by cutting each answer to a one-line summary; whether to do that is now the
client's call on their own copy. The alternative is a design one: a component
that holds a question and its full answer, such as a disclosure list with the
answers open by default, so nothing is hidden from a reader without JavaScript
or from a search engine.

The October 2026 preview round showed the designer one version of this, an
index of the questions with each answer laid out as a numbered entry (idea 8,
deviation 47). It was not adopted, and the designer's feedback did not say
why, so the question stays open.

### 6. The sterols answer on `/mythbusters` still cites "(IMACE, 2026)"

This round removed IMACE sources everywhere else ("Remove IMACE source",
"Remove all other sources"). The source line under "Are plant-sterol enriched
margarines bad for you?" was not marked and still begins "'Margarine, NOVA and
the Butter Comparison' (IMACE, 2026)". Should it go too?

### 7. "See Pillar 3 (Everyday Healthy)"

The "Does margarine really lower cholesterol?" callout on `/mythbusters` points
readers to "Pillar 3 (Everyday Healthy)", a name the site does not use. The
section is "Everyday healthy" on `/benefits`. Should it read differently, or
link there?

### 8. "Mythbusters" or "myth busters"

The nav and the Home card say "Margarine mythbusters"; the page's own headline
now says "Margarine myth busters", as the designer wrote it. Which one?

### 9. The asterisk in the comparison table

The butter trans fat cell now ends in "*", but the footnote under the table
(Murray Skeaff) does not start with one. Should it?

### 10. The same photograph twice

The new Home photograph (hands spreading margarine on bread) is the one already
beside "Let's talk about taste" on `/benefits`. Intended?

---

## Before launch

### 11. Test the CMS in a browser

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
- [ ] `site.json` saves, and a new glossary entry is written as
      `src/content/glossary/<slug>.md`.
- [ ] A Heading 1 typed into a body field still passes `pnpm check`.

Then `pnpm check`, and `git checkout -- src/content public/images` to drop the
test edits.

**Progress, 2026-10-08.** Saving `/benefits` (the page title, and the body of
a box in a nested list) and `/glossary` (the title) changed exactly the edited
lines: no key dropped, reordered or reformatted, and the `GlossaryList` block
came back as it was. That settles the round-trip and the no-settings block.
Still to try: the block list and the Anchor-only field as they appear in the
editor, adding and reordering blocks, an image upload, `site.json`, a new
glossary term, and a Heading 1 in a body field.

**Also to decide:** the CMS sidebar has a Glossary collection (the terms) and a
Glossary page under Pages (its heading and intro). Renaming the collection to
"Glossary terms" would stop an editor confusing the two.

### 12. Image transformations on the Netlify plan

Photographs are resized by the Netlify Image CDN, which is metered: about 200
unique transformations today (46 photographs). Check that the plan covers it.

### 13. Sign in on the live site

Once the OAuth app exists (question 2), log in at `/admin/` on the deployed
site and save one small edit end to end: commit, deploy, live.

---

## On handover day

These are steps, not questions — `docs/cms.md` explains both.

- `git tag handover && git push origin handover`: the restore point for the
  client's content.
- Netlify's **Deploy failed** email, sent to the client's editors.
