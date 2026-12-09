# Open questions

What still stands between the site and handover, grouped by who has to decide.
When one is settled, record the answer in [`decisions.md`](decisions.md) and
remove it from here. The aim is an empty file on handover day.

---

## For the client

### 1. Editors need GitHub accounts

The CMS signs in through GitHub, so every editor needs a GitHub account with
push access to `IMACE-Margarine/imace-margarine.github.io` — not the email sign-in the requirements
promised, because Netlify deprecated the service that provided it. Deviation 34
in `decisions.md` has the detail. **This blocks adding the editors** (`docs/cms.md`,
Authentication), which should wait for the client's agreement.

### 2. Footer links and the copy this build wrote

The legal links now point at imace.org's own privacy policy and disclaimer.

None of the following comes from the design export. It exists because the
Glossary page was added after the design was handed over, and because the site
gained a footer, page titles and a 404 page. All of it is editable in Decap; it
is seeded so the pages render, not because the wording is approved.

| Where | String |
|---|---|
| Nav + page title | "Glossary" |
| Mythbusters CTA label | "Glossary" |
| Footer blurb | "IMACE is the European Margarine Association." |
| Footer legal labels | "Privacy statement", "Legal notice" |
| Footer headings | "Pages", "Legal" |
| `/llms.txt` title | "Margarine — an IMACE site" |
| `/llms.txt` summary | "Plain-language information about margarine: what it is made of, how it is made, what it contributes to a healthy diet, its environmental footprint, and how it is used in professional kitchens. Published by IMACE, the European Margarine Association." |
| `/llms.txt` headings | "Pages", "Glossary" |
| Browser-tab titles | "{page} — Margarine"; Home's is "Margarine — an IMACE site" |
| Site name on shared links | "Margarine" |
| 404 page | "Page not found", "There is no page at this address. It may have moved, or the link may have a typo in it.", "Start again", "Home page" |

Reused from the export rather than invented: the outbound CTA ("Stay in the
loop" / "Visit IMACE.org"), which moved from Mythbusters to the Glossary page as
the sequence's new final step. The Glossary's heading and intro are the
client's, from the wireframe.

---

## For the designer

### 3. The sterols answer on `/mythbusters` still cites "(IMACE, 2026)"

This round removed IMACE sources everywhere else ("Remove IMACE source",
"Remove all other sources"). The source line under "Are plant-sterol enriched
margarines bad for you?" was not marked and still begins "'Margarine, NOVA and
the Butter Comparison' (IMACE, 2026)". Should it go too?

### 4. "See Pillar 3 (Everyday Healthy)"

The "Does margarine really lower cholesterol?" callout on `/mythbusters` points
readers to "Pillar 3 (Everyday Healthy)", a name the site does not use. The
section is "Everyday healthy" on `/benefits`. Should it read differently, or
link there?

### 5. "Mythbusters" or "myth busters"

The nav and the Home card say "Margarine mythbusters"; the page's own headline
now says "Margarine myth busters", as the designer wrote it. Which one?

### 6. The asterisk in the comparison table

The butter trans fat cell now ends in "*", but the footnote under the table
(Murray Skeaff) does not start with one. Should it?

### 7. The footer was never designed

The design export has no footer; this build added one (deviation 3). Its
wording is the client's question (question 2), but its look — layout, tone,
type — has never been shown to the designer as something to approve. Does it
pass?

---

## Before launch

### 8. Test the CMS in a browser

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

### 9. Sign in and save for real

Once the Worker and the OAuth app exist, sign in at `localhost:4321/admin`
without `decap-server` (`docs/cms.md`, "Signing in for real from the dev
server") and save one small edit: commit, then a green run under Actions.
Once the domain points at GitHub Pages, do it again at `/admin/` on the live
site: commit, deploy, live.

---

## On handover day

These are steps, not questions — `docs/cms.md` explains them.

- `git tag handover && git push origin handover`: the restore point for the
  client's content.
- `http://localhost:4321` out of the Worker's `ALLOWED_ORIGINS`.
- The accounts to the client: `docs/cms.md`, "Handing the accounts over".
