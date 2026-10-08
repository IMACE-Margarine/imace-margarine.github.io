# Open questions & deviations

Running record for this build. Two categories: **deviations** (things that
depart from the design export, and who signed them off) and **open questions**
(things that need a decision from the client or the project owner).

---

## Deviations from the design export

| # | Deviation | Approved by |
|---|---|---|
| 1 | Glossary built as a dedicated list — not the Carousel the export uses on Mythbusters, which cannot be scanned, searched or read straight through. One column at the reading measure, each entry in its own card | Pre-approved in `requirements/margarine-requirements.md`; boxed on the project owner's call |
| 2 | Glossary added as a 7th nav link; Mythbusters' CTANext → `/glossary`; Glossary's CTANext → imace.org; the removed carousel block replaced by a `callout` Prose block | Project owner, this build |
| 3 | Site-wide footer added — absent from the design export entirely | Project owner, this build |
| 4 | Carousel arrows step one card at a time, not ~90% of track width as `components.md` specifies | Project owner, this build |
| 5 | Body copy is markdown-rendered rather than `white-space: pre-line` | Project owner, this build |
| 6 | AudienceChooser is a signpost holding only two labels and the anchors they jump to. The two audience sections are ordinary blocks at their wireframe positions — not panels inside the block. This restores what the wireframe actually specifies; see open question 8 | Project owner, this build |
| 7 | Nav lifted out of each page's block list into the layout (identical props on all 6 pages; leaving it deletable per-page is a content-modelling hazard) | Proposed by the build, flagged |
| 8 | Skip-to-content link and `<th scope>` on the Stats table added for accessibility | Proposed by the build, flagged |
| 9 | Routes shortened from `content.json` ids: `/ingredients`, `/benefits`, `/planet`, `/professionals`, `/mythbusters` | Project owner, this build |
| 10 | Content config at `src/content.config.ts` (Astro 7 Content Layer API), not `src/content/config.ts` as the requirements state | Forced by the framework version |
| 11 | `GlossaryList` added as an 11th block type, so the Glossary stays a normal ordered-block page composing a Hero and CTANext from data rather than a hand-built template | Follows from deviations 1 and 2 |
| 12 | Site chrome (`src/content/site.json`) is a plain import validated with Zod rather than a content collection — a single nested entry would otherwise need a one-item array or a three-way union every call site has to narrow. Decap edits it as a `file` collection either way | Proposed by the build, flagged |
| 13 | The nav's link list is derived from the pages collection (title/route/order) rather than stored in `site.json`, so there is one source of truth for what pages exist | Proposed by the build, flagged |
| 14 | `Stats` split into two block types, `StatsTable` and `StatsTiles`, instead of one component with a `variant` prop. Each has its own component, `StatsTable.astro` and `StatsTiles.astro` | Project owner, this build |
| 18 | ~~`/specimen` is a temporary type-and-primitive reference page, not part of the site. **Delete before launch** — it is not in the nav, the footer, or the CTA chain, but it would still be crawlable~~ **Deleted.** | Build scaffolding |
| 19 | Glossary terms use the card-title token over supporting-copy definitions, matching how terms and definitions were already styled in the system, rather than the section-heading + body pair. A 40px heading per term would make a ten-entry reference page harder to scan, not easier | Proposed by the build, flagged |
| 16 | Horizontal band padding steps down to 24px below `md`, then returns to the export's 64px. A flat 64px leaves only 247px of content on a 375px phone | Proposed by the build, flagged |
| 20 | Presentation text from the design export — section kickers, the titles over the "ten things in every tub" grid and the five-core-oils carousel, and the `/benefits` stat tiles — was kept apart in `scripts/design-extras.json` while the pages were seeded from the wireframe. It is the only text on the site the client did not write. Since handover to the CMS it lives in `src/content` like everything else, and the seed and that file are gone (deviation 45) | Project owner, this build |
| 21 | The five core oils render as a Carousel, as in the export. The wireframe lists them as five items and says nothing about arrangement, so grid vs. carousel is a layout decision, recorded in the content | Project owner, this build |
| 22 | ~~A section and its own list are one band. The export puts a section's heading on one stripe and the boxes belonging to it on the next, which reads as two unrelated sections — most visibly "Margarine packaging formats" above the formats. The seed folds the heading and intro into the grid; where the wireframe's "Scroll down to…" marker split a heading from its list, the heading is carried down into it~~ **Superseded: deviation 38 — sections are now grouped by sharing a tone, on any block.** | Project owner, this build |
| 23 | ~~Band backgrounds are assigned when the page is assembled (`paintBands`), not when each block is built, so no two touching bands share a colour. `BoxGrid` gained a `tone` for this; the seed throws if two same-coloured bands still end up adjacent~~ **Superseded: deviation 38 — bands take their tone from the content, and neighbours that match are joined.** | Project owner, this build |
| 24 | ~~A BoxGrid item may contain items. "The four types of fat" and "The essential fats" head the boxes that follow them in the copy, and are drawn as titled regions containing them rather than as boxes beside them~~ **Superseded: deviation 37 — boxes no longer nest; a box holds nothing.** | Project owner, this build |
| 25 | The client's bold lead-ins survive. Word carries "**1. Hydrogenation**This process adds…" as two runs; the extractor marks the bold one, and the seed renders it as a sub-heading where the sentence after it starts afresh, or as inline bold where the lead-in is the sentence's own subject ("**Full hydrogenation** converts…") | Project owner, this build |
| 26 | Citations, bare URLs and "For more information visit…" pointers that the client typed into the body of a box are moved: citations and bare URLs to the section's source footnote, pointers into the box above them. The words are unchanged and still on the same section | Project owner, this build |
| 27 | The photo placeholder's position class was written twice (`relative` and `absolute`), and Tailwind emits `.relative` last, so every full-bleed slot collapsed to zero height and the hero showed the page background instead of the export's green gradient. Fixed — not a design decision, a bug | n/a |
| 28 | `Hero` renders an h1 or an h2 by position: the page's first block is its h1, a Hero further down an h2. The wireframe asks for "Margarine in Professional Kitchens" to be treated "like the opening of the site but on the same page" (para 463), so it is a hero band mid-page with an h2 — a page has one h1, and it is already spent. The wordmark and scroll cue stay at the top of the page | Project owner, this build |
| 29 | The Home page's quick-link cards are links to the pages they describe. The export renders them as plain cards, which leaves the page's own navigation inert | Project owner, this build |
| 33 | The `/planet` and `/benefits` tile figures and the Home timeline years are `verdigris`, not the export's `gold-deep`. As text on a pale band `gold-deep` reads 1.78:1 and 2.01:1, against the 3:1 that large text needs — the tile figure is a 44px numeral carrying the tile's whole meaning. `verdigris` reads 5.71:1 and 6.44:1. `gold-deep` keeps every other job it has, all of them on dark grounds or as a background | Project owner, this build |
| 32 | The carousel arrows are `hidden` until the script removes the attribute. The track scroll-snaps natively, so without JavaScript the carousel still works — it has no arrows rather than two dead ones | Proposed by the build, flagged |
| 31 | The pull quote's large decorative quotation mark moved from the template into `site.json`. It is `aria-hidden`, but quotation marks are locale-specific — German sets „ and French « — so it falls under the no-hardcoded-strings rule like any other string | Proposed by the build, flagged |
| 30 | `/llms.txt` lists every glossary term with its own `/glossary#slug` link, rather than linking the glossary page once. The definitions are the part of this site most likely to be quoted, every term already has a stable anchor, and a definition is short enough to be its own note. `/llms-full.txt`, the optional companion carrying every page's complete text, is deliberately not generated: the requirements name `llms.txt`, and the full copy is already on seven crawlable pages | Project owner, this build |
| 15 | The Glossary page has a Hero like every other page, but with no photograph — it was added after the design was handed over and has no photo direction, and inventing one would be putting words in the designer's mouth. A flat band, 52vh rather than 88vh, since there is no photograph to show | Project owner, this build |
| 34 | **The CMS backend is `github`, not `git-gateway`.** The requirements chose Netlify specifically for Git Gateway, which would have let editors sign in with an email address and never touch GitHub. Netlify has since deprecated it — "new Git Gateway configurations are not recommended… we will no longer fix bugs" — and this site would have been a new one. Decap's `github` backend, authenticated through Netlify's OAuth provider service, is supported. **The client has to agree to the consequence: an editor now needs a GitHub account with push access to the repository.** | Project owner, this build — **client sign-off outstanding** |
| 35 | Photographs are served through the Netlify Image CDN rather than `astro:assets`, which couples `PhotoSlot` to the host in exchange for not rebuilding the eleven block schemas around the `image()` helper. Off Netlify the photograph is unoptimised, not missing. See open question 2 | Project owner, this build |
| 36 | **The design round.** The designer’s corrections and the client’s verbal ones (solid bold backgrounds with light type; fewer and calmer boxes; more side-scroll; one left margin; heroes at least a screen tall; a modal for the professionals question; stronger "Did you know?") are implemented as deviations 37–44. The seed was not updated for them: `src/content/` has been the source of truth since the CMS shipped. The seed has since been removed (deviation 45) | Project owner, this build |
| 37 | **Boxes are stacked and limited to three.** A `BoxGrid` is up to three light, full-width boxes, one above the next; the schema rejects a fourth. No grid of mixed widths, no boxes inside boxes, no four-colour cycle. Longer lists are a `Carousel` when every item is short (about 330 characters or fewer — the cutoff that keeps a card from being half a screen tall; the 150 characters first proposed would have made nearly every list bullets) and a new `BulletList` block when any item runs longer. Strong colour is kept for stat tiles only | Project owner, this build |
| 38 | **Bands are bold, and neighbours that match are one section.** Band tones gain `verdigris` and `dandelion` beside the pale neutrals and `dark`; `Carousel`, `MediaText` and `StatsTiles` gain a tone. A band whose tone matches the band above renders joined, with no seam, so a "case study" (the oils, palm oil, margarine versus butter…) is grouped by giving its blocks one tone. Shadow is not a band tone: light type on it is 3:1, short of the 4.5:1 body copy needs | Project owner, this build |
| 39 | **Every block starts at one left edge.** The centred max-width wrappers on box grids, carousels, tiles, tables and the footer are gone; text keeps its reading measure but starts at the 64px band edge, as prose always did. The glossary list is untouched — the glossary is approved as it stands | Project owner, this build |
| 40 | **A full-bleed `Photo` block**, and images on carousel cards. Photo is edge to edge at one fixed 16:9 ratio, no caption. A carousel’s `imageStyle` puts card photographs at the foot of the card or behind its text, chosen per carousel so the designer can compare; background cards carry a heavy scrim that `pnpm qa` cannot check, so each real photograph needs looking at | Project owner, this build |
| 41 | **Photographic heroes are at least a screen tall** (`min-h-svh`), including the mid-page professionals hero, and grow past it where the copy needs room. The flat-colour glossary hero is unchanged. The wordmark links to the home page | Project owner, this build |
| 42 | **The `card` Prose variant is gone**; its three uses are a plain section and a callout. **Callouts** ("Did you know?", the chef’s note) are a full band on a strong ground with a rule down the side and larger type; their title is a serif label, not an Eyebrow, because the eyebrow’s dandelion mark vanishes on a dandelion band | Project owner, this build |
| 43 | **`AudienceChooser` is a modal.** A native `<dialog>` opens when `/professionals` loads, once per browser session, and closes on the X, Escape, a click outside, or choosing a section. Without JavaScript the two links print inline in `<noscript>`. Its second button carried a designer’s note ("section later in this page — i will highlight it…"); that is removed | Project owner, this build |
| 44 | **A `MediaText` may carry a photograph and a timeline together** (the Home history), the photograph under the text stretching to the timeline’s height. The timeline’s type steps down to make the room. | Project owner, this build |
| 45 | **The seed and the wireframe extractor are removed.** Both did their job once: the content has been edited by hand and in the CMS since, and `pnpm seed --force` had fallen behind the schema far enough to write blocks the build rejects. Restoring the handover content is a git operation, not a re-seed — see `docs/cms.md` | Project owner, this build |
| 46 | **The copy is no longer held to the wireframe.** `verify:copy` is out of the build: after handover the client edits copy in the CMS, and a deploy that fails whenever a paragraph differs from the document would block every such edit. `scripts/copy-fixes.mjs` and `scripts/wireframe-content.json` existed only for it and are removed | Project owner, this build |

---

## `components.md` vs. `preview/` discrepancies

The requirements say: where the two disagree, follow `components.md` and flag it.

### 1. Noto Serif weight 400 — followed `preview/`, not `components.md`

`components.md` and `tokens.css` both state Noto Serif is used at **700/900
only**. But `preview/components.css` sets the pull-quote in weight 400:

```css
blockquote{ font:400 26px/1.5 'Noto Serif',serif; }
```

Rendering a 26px pull-quote at 700 instead would be visibly heavier than the
mockup. Read the token line as a summary rather than a per-component contract
and loaded **400/700/900**. Flagging because it contradicts the stated spec.

**Needs:** confirmation that the pull-quote should stay at 400.

---

## Open questions

### 1. Production domain

`astro.config.mjs` currently has a placeholder `site:
'https://margarine.imace.org'`. It feeds canonical URLs and the absolute links
in `/llms.txt`, so it needs confirming before launch.

### 2. Image/media handling — settled

`PhotoSlot` takes `{ label?, src?, alt? }`: the placeholder while `src` is
absent, an `<img>` as soon as it isn't. Blocks carry `photoLabel`, `photoSrc`
and `photoAlt`, and a band counts as photographic if it has either a direction
or a picture.

**Photographs go in `public/images/` and are served through the Netlify Image
CDN.** Decap commits one file per photograph, so without this a 2400px image
would be sent to a 375px phone. `PhotoSlot` emits a `srcset` of
`/.netlify/images?url=…&w=…` URLs; Netlify picks AVIF or WebP from the
browser's `Accept` header and caches the result at the edge. Relative source
paths need no configuration. Decap's own `media_processing` converts and caps
each upload in the browser first, so a camera original never enters git.

**The cost is that optimisation is host-coupled.** `PhotoSlot` reads
`process.env.NETLIFY` and emits the plain `src` everywhere else — in `astro
dev`, in `astro preview`, and on any other host the photograph is unoptimised
rather than missing. It is the only place in the site that knows where it is
hosted. Transformations are metered on Netlify plans. The site now has 35
photograph slots at four to five widths each — about 150–175 unique
transformations — which should be well inside a quota, but check the plan before
launch.

**`astro:assets` was the alternative and was not taken.** It gives the same
formats at build time, hermetically and without the host coupling — the honest
advantage. But `image()` is only available inside `schema: ({ image }) => …`,
so the eleven block schemas in `src/content.config.ts`, which are module-level
consts composed into a discriminated union, would all have had to become
functions taking `image`; and Decap would have had to be configured to write
content-relative media paths, the least well-trodden corner of its config.
That is a structural change to the project's most load-bearing file to serve
nine photographs. If the site ever leaves Netlify, this is the thing to build.

**Alt text is enforced in the Zod schema, not in Decap.** `pnpm qa` fails any
`<img>` without an `alt`, so a photograph saved without alt text has to be
caught somewhere that can name the field. Decap cannot make one field's
requiredness depend on another's value — the same limitation as `MediaText`
below — so the refinement lives in `src/content.config.ts` and the CMS carries
a hint instead.

### 3. Footer legal links

Agreed to point at IMACE's existing legal pages on imace.org rather than build
`/privacy` and `/legal` here. The actual URLs need confirming; seeded as
placeholders.

### 4. Footer copy

Identity line, blurb and legal labels are seeded as placeholders for the client
to fill in via Decap.

### 5. New copy written by this build — needs client sign-off

None of the following comes from the design export. It exists because the
Glossary page was added after the design was handed over, and because the site
gained a footer. All of it is editable in Decap; it is seeded so the pages
render, not because the wording is approved.

| Where | String |
|---|---|
| Nav + page title | "Glossary" |
| Glossary intro | "The words that come up when people talk about margarine — what they mean, in plain language." |
| Mythbusters callout eyebrow | "Terms Worth Knowing" |
| Mythbusters callout body | "The terms that come up throughout this site — from ALA to trans fatty acids — are explained in the [glossary](/glossary)." |
| Mythbusters CTA label | "Glossary" |
| Footer blurb | "IMACE is the European Margarine Association." |
| Footer legal labels | "Privacy statement", "Legal notice" — both pointing at imace.org pending real URLs |
| Footer headings | "Pages", "Legal" |
| `/llms.txt` title | "Margarine — an IMACE site" |
| `/llms.txt` summary | "Plain-language information about margarine: what it is made of, how it is made, what it contributes to a healthy diet, its environmental footprint, and how it is used in professional kitchens. Published by IMACE, the European Margarine Association." |
| `/llms.txt` headings | "Pages", "Glossary" |

Reused from the export rather than invented: the glossary list heading ("Terms
worth knowing") and the outbound CTA ("Stay in the loop" / "Visit IMACE.org"),
which simply moved from Mythbusters to the Glossary page as the sequence's new
final step.

### 6. The `/benefits` stat tiles quote the copy twice — designer to confirm

The design export gives `benefits:12` two tiles: **7–12%** ("LDL
cholesterol reduction at a daily intake of 1.5–3g plant sterols") and
**2–3 wks** ("Time for the clinically proven effect to take hold").

Both figures are lifted out of the middle of one client sentence —

> At this daily intake, plant sterols reduce LDL cholesterol by 7 to 12% within
> 2 to 3 weeks.

— and both labels are the designer's paraphrase, not the client's words. The
sentence itself stays exactly where the client put it, in the box below the
tiles, so nothing is cut: the page states the numbers twice, once as design and
once as copy. That is the deliberate consequence of restoring the tiles without
editing copy. Delete the `StatsTiles` block on `/benefits` to drop them again.

Contrast `/planet`, where the client wrote the stats as standalone sentences
("Less than ⅓ of the carbon footprint.") and a tile can present one whole
without repeating anything.

### 7. Six places where the site does not say what the document says

These were the whole of the difference at handover; everything else was
verbatim. Since then the copy is the client's to edit in the CMS, and nothing
holds it to the document any more (deviation 46).

| | Change |
|---|---|
| Typo | `in:Saturated fatty acid` → `in: Saturated fatty acid` (the WHO citation under the comparison table) |
| Typo | `cardiovascular disease.These fats` → `cardiovascular disease. These fats` (the "Trans fats (TFA)" box) |
| Typography | `--` is set as an em dash. The client uses `--` 24 times and `—` 7 times for the same thing |
| Typography | Runs of spaces collapse to one — "Sustainable Sourcing:  Our Commitment" and 28 others. HTML would collapse them anyway |
| Glyph | `⅓` → `1/3` and `½` → `1/2`, in the two `/planet` tiles — one decision, see below |

The fractions are not a preference. U+2153 (⅓) is in no Noto Serif subset —
not `latin`, not `latin-ext`, not `math`, whose range stops at U+214F — so it
fell back to Georgia directly above a U+00BD (½) rendering in Noto Serif, both
at 44px. Written as digits and set with `font-variant-numeric:
diagonal-fractions`, both compose as true fraction glyphs in Noto Serif: its
`latin` subset carries the `frac`, `numr` and `dnom` features (verified by
inflating the GSUB table out of the packaged `.woff`). Where the feature is
unavailable the tiles read "1/3" and "1/2", still in the right typeface.

Not changed, though they look like candidates: `2.6 % to 6.8 %` keeps its space
before the percent sign, in the table and in the copy. It is consistent
throughout the document and may well be deliberate.

### 8. `shadow` takes no accessible text — resolved by dropping it from text

`pnpm qa` computes every pairing the site renders, opacity included. One used to
fail: `ecru` on `shadow` at 2.98:1, on every fourth box of the old four-colour
cycle, against the 4.5:1 that 14.5px copy needs. No foreground fixes it (`paper`
reaches 3.73:1, `verdigris-ink` 3.47:1). The design round (deviation 37) removed
the cycle, so no text sits on `shadow` any more and `scripts/qa.mjs` carries no
exceptions. With `/specimen` gone nothing used `shadow` at all, so it is out
of the theme too. If it comes back, it is for large type or decoration only.

**Settled, for the record.** Two further failures were `gold-deep` used as text
on a pale ground — the `/planet` and `/benefits` tile figures at 1.78:1, and
the Home timeline years at 2.01:1. `gold-deep` is a dark-ground colour: 6.44:1
on `verdigris-ink`, but 1.70–2.01:1 on every light ground in the system. Both
are now `verdigris`, which reads 5.71:1 and 6.44:1 respectively and stays a
colour rather than going to ink. Deviation 33.

### 9. Glossary anchors are fixed from now on

The ten `/glossary#<slug>` anchors were assigned once, when the content was
seeded, and stored explicitly in each entry's frontmatter.
They are deliberately not derived from the term text. Changing a `slug` after
launch breaks any inbound link using it, so treat them as permanent:

`ala` · `cholesterol` · `emulsifier` · `fractionation` ·
`interesterification` · `ldl-cholesterol` · `nova` ·
`plant-sterols-and-stanols` · `rspo` · `trans-fatty-acids`

---

## The wireframe is the source of copy

`content.json` from the design export is **no longer a content source**. It was
a condensed draft carrying about half the client's copy, and in places it
dropped whole sections — most visibly on /professionals, where two entire page
sections had been folded into panels inside a component.

All seven pages are now built from `requirements/MARGARINE - WIREFRAMES.docx`,
whose text is the final copy. The rule is absolute: **every customer-facing
paragraph appears on the site verbatim — nothing cut, nothing summarised.**
Only the designer's own instructions are dropped: bracketed notes, "Scroll down
to…" markers, page banners and the document preamble.

### How that was enforced

The document was converted into structured content, the pages and glossary
were seeded from it, and `pnpm verify:copy` held every one of the 540
customer-facing paragraphs to the rendered pages through the build. The site
reached 100% of the wireframe's copy, up from 53%.

That was the rule for building the site, not for running it. At handover the
copy becomes the client's to edit, and a gate that fails the deploy when a
paragraph changes would stop them publishing. The check, the converted
document and the tools that produced the content are all removed
(deviations 45 and 46); the handover content stays recoverable from git.

### Consequences worth knowing

- **Pages are much longer.** Mythbusters answers all eighteen questions in full
  (the export had reduced eleven of them to one-line grid entries and dropped
  four questions altogether). The glossary carries all 27 terms, not 10.
- **Markdown smartypants is off.** It rewrote the client's punctuation — `--`
  became an en dash, straight quotes became curly. Typographic polish is the
  client's call to make in their copy, not ours to apply silently.
- **Literal list markers are escaped.** "1. Hydrogenation" must render as
  written rather than becoming a list item that drops the number.
- **Source citations are rendered.** Lines beginning "Sources:" appear as body
  copy beneath their section. They are customer-facing text in the document, so
  they are on the page; if they were meant as internal references, that is a
  content decision to make in the copy.
- **Design intent the export encoded is recovered where the copy allows it.**
  The Planet figures are tiles again: the client set "Less than ⅓" in bold, so
  the split between value and label is the client's own and the sentence still
  reads whole. The `/benefits` tiles are the case where it does not work — see
  open question 7.

### Still open

**`/mythbusters` is nineteen text bands in a row.** The copy is nineteen
questions with full answers, and each one is a full-width band; the colours
alternate but the page is still a wall of prose. The export sidestepped this by
reducing each question to a one-line summary in a box — which is exactly the
summarising that is not allowed here. Worth a design decision: leave it,
or give the page a component that can hold a question and its full answer
(a disclosure list, with the answers open by default so nothing is hidden from
a reader without JavaScript, or from a search engine).

**Four grids hold a single box.** On `/planet` and `/mythbusters` a section's
only sub-section renders as a one-box grid, which is a full-width colour block.
It reads as a deliberate callout rather than as a broken grid, so it is left
alone — but if the design wants those as something else, they are the four to
look at: "It's kinder to animals", "Water: an often-overlooked advantage" and
"No new development on peatland" (twice).

## Decap CMS notes

Confirmed against the Decap docs while modelling the content:

- A `list` widget takes `types` (all object widgets) and a `typeKey`, which
  defaults to `type` and is renameable. `typeKey: component` reproduces the
  `{component, props}` shape the content already uses.
- Collections support `json`, `yaml`, `toml` and four frontmatter variants. The
  editing UI is identical across them, so the choice of JSON is about git
  history and hand-editing, not about the CMS. **Pages stay JSON.**
- **Decap has no conditional field visibility.** A field cannot be shown or
  hidden based on another field's value. This is what drove deviation 14.

### Still exposed to the same limitation: MediaText

`MediaText` has the same disjoint-variant shape as Stats did — `photoLabel` for
the photo column, `timelineItems` for the timeline column — and a Zod refinement
enforcing exactly one of them. Decap will show both fields together, and an
editor filling both or neither gets a failed build rather than an inline error.

Left as-is deliberately: there is exactly one MediaText block in the whole site,
it is the timeline variant, and the photo variant is never used. If a second one
is ever added, split it the same way as Stats.

### Sync between `config.yml` and the content — settled

`public/admin/config.yml` is generated from `scripts/cms-config.mjs`, and
`pnpm verify:cms` (in the build, and in the Netlify command) fails if either
the committed YAML is stale or the content contains a field the model cannot
edit. That second check is the one that matters: Decap drops keys it does not
know about when an editor saves a block, so an undeclared field means copy
disappears from the file with nothing failing.

The opposite direction needs no guard — a field declared in the CMS but absent
from the Zod schema produces a key the schema rejects, and the next build says
so.

Generating the model *from* the Zod schemas was the other option and was not
taken. A Decap field needs a label, a hint, a required flag and a widget choice
that Zod cannot imply — `string` vs `text` vs `markdown` are all `z.string()` —
so those annotations would have had to live somewhere regardless, and half a
generator plus half a table is harder to follow than one table.

### Open: a block type with no fields

**Answered, by the admin refusing to load.** Decap validates `config.yml`
against a JSON schema in the browser, and every `fields` and `types` array in
it carries `minItems: 1`. An object widget with no fields is not rendered
badly — it takes the whole CMS down with "Error loading the CMS configuration".

`GlossaryList` genuinely has no settings: the entries come from the glossary
collection, the heading and intro belong to the Hero above it, and its band is
fixed rather than tunable. So it
declares **no `props` object at all** rather than an empty one — the block type
carries only its `anchor`. Inventing a field to satisfy the validator would
have put a setting on a block that has none.

The page file therefore has no `props` key on that block, and the schema gives
`glossaryList` a `.default({})` so a block saved by Decap without one still
parses.

`pnpm verify:cms` now fails on any empty `fields` or `types` list anywhere in
the config, so this class of breakage cannot reach a deploy again.
