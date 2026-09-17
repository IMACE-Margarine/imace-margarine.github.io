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
| 6 | AudienceChooser implemented with CSS-only radio inputs, not the scripted toggle `components.md` describes | Project owner, this build |
| 7 | Nav lifted out of each page's block list into the layout (identical props on all 6 pages; leaving it deletable per-page is a content-modelling hazard) | Proposed by the build, flagged |
| 8 | Skip-to-content link and `<th scope>` on the Stats table added for accessibility | Proposed by the build, flagged |
| 9 | Routes shortened from `content.json` ids: `/ingredients`, `/benefits`, `/planet`, `/professionals`, `/mythbusters` | Project owner, this build |
| 10 | Content config at `src/content.config.ts` (Astro 7 Content Layer API), not `src/content/config.ts` as the requirements state | Forced by the framework version |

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
