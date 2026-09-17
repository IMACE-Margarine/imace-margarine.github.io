# Open questions & deviations

Running record for this build. Two categories: **deviations** (things that
depart from the design export, and who signed them off) and **open questions**
(things that need a decision from the client or the project owner).

---

## Deviations from the design export

| # | Deviation | Approved by |
|---|---|---|
| 1 | Glossary built as a dedicated, unboxed linear list — not the Carousel the export uses on Mythbusters | Pre-approved in `requirements/margarine-requirements.md` |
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
| 14 | `Stats` split into two block types, `StatsTable` and `StatsTiles`, instead of one component with a `variant` prop. Both render through a single `Stats.astro` — it is a content-modelling split, not a second component | Project owner, this build |
| 18 | `/specimen` is a temporary type-and-primitive reference page, not part of the site. **Delete before launch** — it is not in the nav, the footer, or the CTA chain, but it would still be crawlable | Build scaffolding |
| 19 | Glossary terms use the card-title token over supporting-copy definitions, matching how terms and definitions were already styled in the system, rather than the section-heading + body pair. A 40px heading per term would make a ten-entry reference page harder to scan, not easier | Proposed by the build, flagged |
| 16 | Horizontal band padding steps down to 24px below `md`, then returns to the export's 64px. A flat 64px leaves only 247px of content on a 375px phone | Proposed by the build, flagged |
| 17 | Markdown rendering applies smartypants, so straight apostrophes and quotes become typographic ones ("it's" → "it's"). The export renders copy as plain text, so they stayed straight. Better typography, but it does change rendered glyphs | Proposed by the build, flagged |
| 15 | The Glossary page has no Hero. Every other page opens with a full-bleed 88vh photo band; a reference page reached from `/glossary#<slug>` links should not put a screen-height header in front of the list. `GlossaryList` carries the heading and intro | Project owner, this build |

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

### 1. `⅓` does not exist in Noto Serif — blocking for the Planet stat tiles

The Planet page's `Stats` tiles read:

| value | label |
|---|---|
| `⅓` | of the carbon footprint of butter, or less |
| `½` | the land use of butter, roughly |
| `12–47%` | less water than dairy butter production |

`½` (U+00BD) is in the `latin` subset and renders correctly in Noto Serif.
**`⅓` (U+2153) is in no Noto Serif subset at all** — not `latin`, not `math`.
It will fall back to Georgia, so the first two tiles render in visibly
different typefaces at 44px, side by side. This cannot be fixed by
configuration.

Options:

- **a.** Set the tiles in OpenType fractions: author the copy as `1/2` and
  `1/3` and enable the `frac` feature on the tile value. Renders entirely in
  Noto Serif, keeps true fraction glyphs. *Needs verifying that Noto Serif
  ships `frac`; will test when building Stats in step 5.*
- **b.** Change the copy to plain `1/3` and `1/2`. Safe, slightly less elegant.
- **c.** Accept the Georgia fallback for `⅓` only.

**Recommendation:** (a), falling back to (b). Either changes published copy, so
it needs client sign-off.

### 2. Production domain

`astro.config.mjs` currently has a placeholder `site:
'https://margarine.imace.org'`. It feeds canonical URLs and the absolute links
in `/llms.txt`, so it needs confirming before launch.

### 3. Image/media handling

Flagged in the requirements as needing confirmation before the photo-slot
component shape is finalised. `PhotoSlot` will take `{ label, src?, alt? }` —
placeholder while `src` is absent, `<img>` as soon as it isn't. Whether `src`
resolves as a local asset through `astro:assets` (recommended — gives
responsive/AVIF for free) or as a remote URL changes only that component.

### 4. Footer legal links

Agreed to point at IMACE's existing legal pages on imace.org rather than build
`/privacy` and `/legal` here. The actual URLs need confirming; seeded as
placeholders.

### 5. Footer copy

Identity line, blurb and legal labels are seeded as placeholders for the client
to fill in via Decap.

### 6. New copy written by this build — needs client sign-off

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

Reused from the export rather than invented: the glossary list heading ("Terms
worth knowing") and the outbound CTA ("Stay in the loop" / "Visit IMACE.org"),
which simply moved from Mythbusters to the Glossary page as the sequence's new
final step.

### 7. Glossary anchors are fixed from now on

The ten `/glossary#<slug>` anchors were assigned once in
`scripts/seed-content.mjs` and stored explicitly in each entry's frontmatter.
They are deliberately not derived from the term text. Changing a `slug` after
launch breaks any inbound link using it, so treat them as permanent:

`ala` · `cholesterol` · `emulsifier` · `fractionation` ·
`interesterification` · `ldl-cholesterol` · `nova` ·
`plant-sterols-and-stanols` · `rspo` · `trans-fatty-acids`

---

## URGENT — `content.json` is a lossy conversion of the wireframes

### 8. What went wrong on /professionals

The original wireframe (`requirements/MARGARINE - WIREFRAMES.docx`, paras
395-398) specifies the page opening with "Are you?" and two buttons:

> A food manufacturer, product developer or R&D specialist
> A foodservice professional, HoReCa operator, catering manager or culinary team
> member **(section later in this page)**
> By clicking the button it will lead you to the section relevant to you

And at para 463, before "Margarine in Professional Kitchens":

> [Highlighting section to link to. Can we make this like the opening of the site
> but on the same page?]

The design export's `content.json` collapsed **both whole page sections** —
"Margarine as a Food Ingredient" with its five sub-sections, and "Margarine in
Professional Kitchens" with its three — into `bodyA`/`bodyB` panels inside the
AudienceChooser block. Eight sub-sections of copy were lost, and the second
button pointed at a panel sitting immediately beside the first rather than at a
section further down the page.

**Fixed.** Both sections are restored from the wireframe at their specified
positions, and the buttons are jump links. The restored copy is checked in at
`scripts/wireframe-corrections.json` with its provenance.

**Still outstanding:** the wireframe asks for the Professional Kitchens section
to be treated "like the opening of the site but on the same page" — i.e. a
hero-like full-bleed band with a photo (para 468, "cooks in professional
kitchen"), mid-page. It currently renders as a standard Prose section. Building
that needs a Hero variant with a non-h1 heading level, which is a design
decision rather than a conversion fix.

### 9. The same conversion loss affects other pages

Comparing the wireframe against the seeded content turns up ~107 wireframe
headings with no counterpart. Many are noise — photo directions, source URLs,
and items merely reworded ("Natural does not mean safe" became "Natural ≠
safe"). But at least one other case is real content loss:

**Home — the five-step journey is missing entirely.** The wireframe has "The
Journey" introducing farm-to-fork, then five steps: **The Field · The Press ·
The Blend · The Magic · The Table**, each with body copy (paras 33-42).
`content.json` keeps the introduction and drops all five steps, so the page
currently promises a journey it never shows. The wireframe notes "[I propose
designed icons to guide through the journey]", so this may have been deferred
as bespoke artwork — but nothing in the export's scope notes says so, and the
copy itself is simply gone.

**Decision needed:** whether to audit all six pages against the wireframe and
restore what was lost, or treat `content.json` as the agreed scope and accept
the export as-is. The requirements name `content.json` as the content source of
truth, so this is a scope change either way.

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

### Sync between `config.yml` and the Zod schemas

Nothing enforces this automatically — the schemas validate content at build
time, and Decap validates its own required fields in the browser, but the two
definitions are written by hand and can drift. Worth revisiting in step 8:
generating `config.yml` from the schemas would remove the class of bug entirely.
