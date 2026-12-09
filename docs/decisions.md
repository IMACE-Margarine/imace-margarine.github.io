# Decisions

Everything this build decided that departs from the design export or the
requirements, who approved it, and why — plus the questions that have since
been settled. What is still undecided is in [`open-questions.md`](open-questions.md);
when one of those is answered, the answer is recorded here.

Deviation numbers are stable: code comments cite them ("deviation 16"), so a
reversed or superseded decision keeps its row, struck through.

---

## Deviations from the design export

| # | Deviation | Approved by |
|---|---|---|
| 1 | Glossary built as a dedicated list — not the Carousel the export uses on Mythbusters, which cannot be scanned, searched or read straight through. One column at the reading measure, each entry in its own card | Pre-approved in `requirements/margarine-requirements.md`; boxed on the project owner's call |
| 2 | Glossary added as a 7th nav link; Mythbusters' CTANext → `/glossary`; Glossary's CTANext → imace.org | Project owner, this build |
| 3 | Site-wide footer added — absent from the design export entirely. Its look was never put to the designer as a mock-up; the built footer was accepted in December 2026 | Project owner, this build; accepted December 2026 |
| 4 | Carousel arrows step one card at a time, not ~90% of track width as `components.md` specifies | Project owner, this build |
| 5 | Body copy is markdown-rendered rather than `white-space: pre-line` | Project owner, this build |
| 6 | AudienceChooser is a signpost holding only two labels and the anchors they jump to. The two audience sections are ordinary blocks at their wireframe positions — not panels inside the block. This restores what the wireframe actually specifies. Since made a modal: deviation 43 | Project owner, this build |
| 7 | Nav lifted out of each page's block list into the layout (identical props on all 6 pages; leaving it deletable per-page is a content-modelling hazard) | Proposed by the build, flagged |
| 8 | Skip-to-content link and `<th scope>` on the Stats table added for accessibility | Proposed by the build, flagged |
| 9 | Routes shortened from `content.json` ids: `/ingredients`, `/benefits`, `/planet`, `/professionals`, `/mythbusters` | Project owner, this build |
| 10 | Content config at `src/content.config.ts` (Astro 7 Content Layer API), not `src/content/config.ts` as the requirements state | Forced by the framework version |
| 11 | `GlossaryList` added as an 11th block type, so the Glossary stays a normal ordered-block page composing a Hero and CTANext from data rather than a hand-built template | Follows from deviations 1 and 2 |
| 12 | Site chrome (`src/content/site.json`) is a plain import validated with Zod rather than a content collection — a single nested entry would otherwise need a one-item array or a three-way union every call site has to narrow. Decap edits it as a `file` collection either way | Proposed by the build, flagged |
| 13 | The nav's link list is derived from the pages collection (title/route/order) rather than stored in `site.json`, so there is one source of truth for what pages exist | Proposed by the build, flagged |
| 14 | `Stats` split into two block types, `StatsTable` and `StatsTiles`, instead of one component with a `variant` prop. Each has its own component, `StatsTable.astro` and `StatsTiles.astro` | Project owner, this build |
| 15 | The Glossary page has a Hero like every other page, but with no photograph — it was added after the design was handed over and has no photo direction, and inventing one would be putting words in the designer's mouth. A flat band, 52vh rather than 88vh, since there is no photograph to show | Project owner, this build |
| 16 | Horizontal band padding steps down to 24px below `md`, then returns to the export's 64px. A flat 64px leaves only 247px of content on a 375px phone | Proposed by the build, flagged |
| 17 | ~~Markdown rendering applies smartypants, so straight quotes become typographic ones~~ **Reversed: smartypants is off, so the client's punctuation renders as typed. See [The wireframe is the source of copy](#the-wireframe-is-the-source-of-copy).** | Proposed by the build, flagged |
| 18 | ~~`/specimen` is a temporary type-and-primitive reference page, not part of the site. **Delete before launch** — it is not in the nav, the footer, or the CTA chain, but it would still be crawlable~~ **Deleted.** | Build scaffolding |
| 19 | Glossary terms use the card-title token over supporting-copy definitions, matching how terms and definitions were already styled in the system, rather than the section-heading + body pair. A 40px heading per term would make a 27-entry reference page harder to scan, not easier | Proposed by the build, flagged |
| 20 | Presentation text from the design export — section kickers, the titles over the "ten things in every tub" grid and the five-core-oils carousel, and the `/benefits` stat tiles — was kept apart in `scripts/design-extras.json` while the pages were seeded from the wireframe. It is the only text on the site the client did not write. Since handover to the CMS it lives in `src/content` like everything else, and the seed and that file are gone (deviation 45) | Project owner, this build |
| 21 | The five core oils render as a Carousel, as in the export. The wireframe lists them as five items and says nothing about arrangement, so grid vs. carousel is a layout decision, recorded in the content | Project owner, this build |
| 22 | ~~A section and its own list are one band: the seed folded a heading and intro into the grid below it~~ **Superseded by 38.** | Project owner, this build |
| 23 | ~~Band backgrounds assigned when the page is assembled (`paintBands`), so no two touching bands share a colour~~ **Superseded by 38.** | Project owner, this build |
| 24 | ~~A BoxGrid item may contain items (macro-categories such as "The four types of fat")~~ **Superseded by 37: boxes no longer nest.** | Project owner, this build |
| 25 | The client's bold lead-ins survive. Word carries "**1. Hydrogenation**This process adds…" as two runs; the extractor marks the bold one, and the seed renders it as a sub-heading where the sentence after it starts afresh, or as inline bold where the lead-in is the sentence's own subject ("**Full hydrogenation** converts…") | Project owner, this build |
| 26 | Citations, bare URLs and "For more information visit…" pointers that the client typed into the body of a box are moved: citations and bare URLs to the section's source footnote, pointers into the box above them. The words are unchanged and still on the same section | Project owner, this build |
| 27 | The photo placeholder's position class was written twice (`relative` and `absolute`), and Tailwind emits `.relative` last, so every full-bleed slot collapsed to zero height and the hero showed the page background instead of the export's green gradient. Fixed — not a design decision, a bug | n/a |
| 28 | `Hero` renders an h1 or an h2 by position: the page's first block is its h1, a Hero further down an h2. The wireframe asks for "Margarine in Professional Kitchens" to be treated "like the opening of the site but on the same page" (para 463), so it is a hero band mid-page with an h2 — a page has one h1, and it is already spent. The wordmark and scroll cue stay at the top of the page | Project owner, this build |
| 29 | The Home page's quick-link cards are links to the pages they describe. The export renders them as plain cards, which leaves the page's own navigation inert | Project owner, this build |
| 30 | `/llms.txt` lists every glossary term with its own `/glossary#slug` link, rather than linking the glossary page once. The definitions are the part of this site most likely to be quoted, every term already has a stable anchor, and a definition is short enough to be its own note. `/llms-full.txt`, the optional companion carrying every page's complete text, is deliberately not generated: the requirements name `llms.txt`, and the full copy is already on seven crawlable pages | Project owner, this build |
| 31 | The pull quote's large decorative quotation mark moved from the template into `site.json`. It is `aria-hidden`, but quotation marks are locale-specific — German sets „ and French « — so it falls under the no-hardcoded-strings rule like any other string | Proposed by the build, flagged |
| 32 | The carousel arrows are `hidden` until the script removes the attribute. The track scroll-snaps natively, so without JavaScript the carousel still works — it has no arrows rather than two dead ones | Proposed by the build, flagged |
| 33 | The `/planet` and `/benefits` tile figures and the Home timeline years are `verdigris`, not the export's `gold-deep`. As text on a pale band `gold-deep` reads 1.78:1 and 2.01:1, against the 3:1 that large text needs — the tile figure is a 44px numeral carrying the tile's whole meaning. `verdigris` reads 5.71:1 and 6.44:1. `gold-deep` keeps every other job it has, all of them on dark grounds or as a background | Project owner, this build |
| 34 | **The CMS backend is `github`, not `git-gateway`.** The requirements chose Netlify specifically for Git Gateway, which would have let editors sign in with an email address and never touch GitHub. Netlify has since deprecated it — "new Git Gateway configurations are not recommended… we will no longer fix bugs" — and this site would have been a new one. Decap's `github` backend, authenticated through Netlify's OAuth provider service, is supported. **The client has to agree to the consequence: an editor now needs a GitHub account with push access to the repository.** Sign-in has since moved from Netlify's OAuth service to a Cloudflare Worker (67) | Project owner, this build; agreed by the client, December 2026 |
| 35 | ~~Photographs are served through the Netlify Image CDN rather than `astro:assets`, which couples `PhotoSlot` to the host in exchange for not rebuilding the block schemas around the `image()` helper~~ **Superseded by 67: the build makes the copies. See [Photographs are resized by the build](#photographs-are-resized-by-the-build).** | Project owner, this build |
| 36 | **The design round.** The designer’s corrections and the client’s verbal ones (solid bold backgrounds with light type; fewer and calmer boxes; more side-scroll; one left margin; heroes at least a screen tall; a modal for the professionals question; stronger "Did you know?") are implemented as deviations 37–44. The seed was not updated for them: `src/content/` has been the source of truth since the CMS shipped. The seed has since been removed (deviation 45) | Project owner, this build |
| 37 | **Boxes are stacked and limited to ~~three~~.** A `BoxGrid` is up to ~~three~~ light, full-width boxes, one above the next; ~~the schema rejects a fourth~~. No grid of mixed widths, no boxes inside boxes, no four-colour cycle. Longer lists are a `Carousel` when every item is short (about 330 characters or fewer — the cutoff that keeps a card from being half a screen tall; the 150 characters first proposed would have made nearly every list bullets) ~~and a new `BulletList` block when any item runs longer~~. Strong colour is kept for stat tiles only. **Partly superseded by 55: long lists are carousels too, with wider cards; the 330-character cutoff now decides the card width. And by 56: a grid holds four, laid out two by two.** | Project owner, this build |
| 38 | **Bands are bold, and neighbours that match are one section.** Band tones gain `verdigris` and `dandelion` beside the pale neutrals and `dark`; `Carousel`, `MediaText` and `StatsTiles` gain a tone. A band whose tone matches the band above renders joined, with no seam, so a "case study" (the oils, palm oil, margarine versus butter…) is grouped by giving its blocks one tone. Shadow is not a band tone: light type on it is 3:1, short of the 4.5:1 body copy needs | Project owner, this build |
| 39 | **Every block starts at one left edge.** The centred max-width wrappers on box grids, carousels, tiles, tables and the footer are gone; text keeps its reading measure but starts at the 64px band edge, as prose always did. The glossary list is untouched — the glossary is approved as it stands | Project owner, this build |
| 40 | **A full-bleed `Photo` block**, and images on carousel cards. Photo is edge to edge at one fixed 16:9 ratio, no caption. A carousel’s `imageStyle` puts card photographs at the foot of the card or behind its text, chosen per carousel so the designer can compare; background cards carry a heavy scrim that `pnpm qa` cannot check, so each real photograph needs looking at | Project owner, this build |
| 41 | **Photographic heroes are at least a screen tall** (`min-h-svh`), including the mid-page professionals hero, and grow past it where the copy needs room. The flat-colour glossary hero is unchanged. The wordmark links to the home page | Project owner, this build |
| 42 | **The `card` Prose variant is gone**; its three uses are a plain section and a callout. **Callouts** ("Did you know?", the chef’s note) are a full band on a strong ground with a rule down the side and larger type; their title is a serif label, not an Eyebrow, because the eyebrow’s dandelion mark vanishes on a dandelion band | Project owner, this build |
| 43 | **`AudienceChooser` is a modal.** A native `<dialog>` opens when `/professionals` loads, once per browser session, and closes on the X, Escape, a click outside, or choosing a section. Without JavaScript the two links print inline in `<noscript>`. Its second button carried a designer’s note ("section later in this page — i will highlight it…"); that is removed | Project owner, this build |
| 44 | **A `MediaText` may carry a photograph and a timeline together** (the Home history), the photograph under the text stretching to the timeline’s height. The timeline’s type steps down to make the room. | Project owner, this build |
| 45 | **The seed and the wireframe extractor are removed.** Both did their job once: the content has been edited by hand and in the CMS since, and `pnpm seed --force` had fallen behind the schema far enough to write blocks the build rejects. Restoring the handover content is a git operation, not a re-seed — see `docs/cms.md` | Project owner, this build |
| 46 | **The copy is no longer held to the wireframe.** `verify:copy` is out of the build: after handover the client edits copy in the CMS, and a deploy that fails whenever a paragraph differs from the document would block every such edit. `scripts/copy-fixes.mjs` and `scripts/wireframe-content.json` existed only for it and are removed | Project owner, this build |
| 47 | **The design-preview round.** Eleven ideas were shown to the designer on the `design-preview` branch, each switchable from a panel. Adopted, as plain always-on code with none of the preview's switches: grain on the bold grounds (1, deviation 48), lustre on the dark ones and larger quotes (3, deviation 49), parallax on full-bleed photos (5, deviation 50), the oversized Home headline (9, the type only, deviation 51), the next page as a doorway (10, deviation 52) and a pull-stat in place of the sterol tiles (11, deviation 53). Not adopted: the glossary hero made of its terms (2), green-tinted card photographs (4), the timeline filling as you scroll (6), sources in the margin (7), Mythbusters as a question list (8), and idea 9's automatic split of a long hero into a lead band — the two heroes that needed it were split by hand in the content. The branch is throwaway and was not merged | Designer's feedback, October 2026; interpreted by the project owner |
| 48 | **Grain on the grounds that carry light type**: the `verdigris` and `dark` tones, a verdigris stat tile, the flat Glossary hero, the next-page band and the quote. Fractal noise multiplied into the colour, so it only darkens, which on these grounds only adds contrast. Never on a yellow ground, where the dark type would lose it | Designer's feedback, October 2026 |
| 49 | **Lustre on the dark grounds, ~~and larger quotes~~.** A faint ecru glow from the top-left corner, laid over the grain wherever the ground is `verdigris-ink`: the `dark` tone, the quote, the next-page band and the flat Glossary hero. Fixed at 13% strength and 62% reach; above about 25%, body copy in the bright corner falls below 4.5:1, and on verdigris even 10% does. ~~The pull quote grows from 26px to `clamp(28px, 3.2vw, 44px)` at 1.35~~ **The larger quote is reversed by 58.** | Designer's feedback, October 2026 |
| 50 | **Parallax on full-bleed photos.** A `Photo` block is a window: the photograph holds still on the screen while the frame scrolls over it. Pure CSS, a view timeline with no script, so it costs nothing where it does not run: under `prefers-reduced-motion`, and in browsers without `animation-timeline: view()`, the photograph is still. The one scroll animation on the site; the convention against them otherwise stands | Designer's feedback, October 2026 |
| 51 | **An oversized headline on Home.** "Margarine" is set at `clamp(56px, 15vw, 240px)`, nearly the width of the screen. The preview applied this to any headline of 12 characters or fewer; here it is a Hero setting, `oversized`, turned on for Home alone, so rewording a headline never changes the layout by surprise. The CMS hint says it is for one word | Designer's feedback, October 2026 |
| 52 | **The next-page band is a doorway.** `CTANext` shows the target page's hero photograph behind a large label, read from the target page, so editors add nothing. It falls back to type alone for an external link, for a target whose hero has no photograph, and straight after a `Photo` block, so a page never ends on two photographs in a row; no page currently ends on one (the closing photo on `/ingredients` was removed for this). The photograph has empty alt text: it is decoration inside a link named by its label | Designer's feedback, October 2026 |
| 53 | **`PullStat`, a new block type** (the 14th; component 13 in the code's numbering; ~~the 14th~~ the 13th once `BulletList` went, deviation 61). One sentence in a panel, its figures, marked `**bold**` in the CMS, set large in the tile colours. It replaces the `/benefits` sterol tiles, which paraphrased the sentence (see [the settled question](#the-benefits-stat-tiles-stated-the-figures-twice)). The schema rejects text with no figure marked. A block of its own rather than a `StatsTiles` variant for the reason in deviation 14: Decap cannot show a field for one variant only. `StatsTiles` stays for `/planet` | Designer's feedback, October 2026 |
| 54 | **A second yellow, `citrus` (`#F5BC2F`).** The designer asked for a yellow beyond the "Did you know?" callouts, "to add lightness", meaning the feeling rather than a paler shade. It is a cleaned-up version of the brand guide's "Sun-kissed Citrus" swatch, saturated rather than pale. It takes dark type like dandelion: `verdigris-ink` reads 7.6:1 solid, 6.4:1 as body copy at 92% and 4.9:1 as source notes at 80%. Cards on it are paper, figure tiles verdigris, and it takes no grain. Dandelion stays the callouts' colour; citrus is for whole sections, used on four: Processing for Good, What Science and Dietary Guidelines Say, Margarine versus butter, and What Makes Industrial Margarine Work | Designer's feedback, October 2026; colour chosen by the project owner |
| 55 | **Long lists are carousels too.** The designer asked for every bullet list on the site as scrolling boxes, including items of two paragraphs and 700 characters. A carousel with any card longer than 330 characters (the cutoff from deviation 37) shows fewer, wider cards: one across below `lg`, two at `lg`, three at `wide`, against 2/3/4 for short cards, so a long card stays a readable width rather than a narrow column. ~~`BulletList` remains for the one list that stays a list, the dietary guidelines on `/benefits`~~ **`BulletList` is removed: 61.** | Designer's feedback, October 2026 |
| 56 | **A `BoxGrid` holds up to four boxes, and four are a square.** With exactly four, the boxes are a two-by-two grid of equal height from `md` up, stacked on a phone; one to three stack full width as before. Equal sizes keep to the client's dislike of mixed widths. Asked for "The four types of fat" on `/benefits` ("four boxes (equal size)"). **A box may also carry a photograph**, with the same three fields as a carousel card: beside the text from `md` up in a fixed 4:3 frame, above it on a phone; a box without one is unchanged. Alt text is required by the schema once a photograph is set | Designer's feedback, October 2026 |
| 57 | **A full-height scrim on photographic heroes.** The scrim used to cover the bottom 65% of a hero at up to 82%, so copy that ran higher, as it does on a phone, sat on bare photograph; the designer could not read /planet or the kitchens hero. It now covers the whole photograph, `rgba(20,24,12)` from 88% at the foot through 65% at 45% to 32% at the top, which also keeps the wordmark legible on a bright sky. One setting for every hero, not tuned per photograph, so a new photograph needs no adjustment. Checked by eye on all seven photo heroes at 390 and 1440px | Designer's feedback, October 2026 |
| 58 | **Smaller pull quotes.** The designer asked, on every page that has one, to "make quote box smaller (reduce font size)". The quote returns to the design export's 26px at 1.5 on a desktop, `clamp(20px, 2vw, 26px)`, and steps down on a phone; the opening mark (72px to 56px) and the band's padding shrink with it. `pnpm qa` now holds the quote to the 4.5:1 of body copy, since at this size it is no longer large text | Designer's feedback, November 2026 |
| 59 | **The `/planet` tiles are one sentence at one size.** The designer wrote "keep all of this the same font size and bold colour" beside "Less than 1/3 / of the carbon footprint.". Each tile's value and label are now a single run of serif black type in the figure's colour, `clamp(28px, 3.2vw, 44px)`, with a space between; the fraction feature stays on the value. The label's smaller size and opacity are gone, and so are its `qa` pairs, since the label now takes the figure's. A change to the component, not a variant: `StatsTiles` is used only on `/planet` | Designer's feedback, November 2026 |
| 60 | **A `BoxGrid` box may have no title.** The palm oil section on `/planet` ends in a paragraph that the designer wants back in a box, which has nothing to be titled. The title is optional on a box only, in the schema and in the CMS, and the `<h3>` is not rendered without one. A carousel card keeps its required title | Designer's feedback, November 2026 |
| 61 | **`BulletList` is removed.** The designer asked for the guidelines list on `/benefits` without bullets. It was the block's only use, and a `Prose` section with `###` sub-headings renders the same thing without markers, because `RichText` sets its `h3` in the card type. The list became a `Prose` section and the block type, its component, schema entry and CMS model went with it | Designer's feedback, November 2026 |
| 62 | **The heading rule.** Titles and headings are in sentence case with no punctuation at the end, except a closing `?`: only the first word and proper nouns and acronyms (EFSA, RSPO, IMACE, Europe) are capitalised, and a colon stays where the wireframe has it, with the wireframe's capitalisation after it. It covers page titles, hero headlines, section headings, eyebrows, callout, card, box and table-row titles, `###` sub-headings, next-page labels and glossary terms. Eyebrows are written in sentence case in the content and shown in capitals by CSS (the project owner's call). The rule is carried in the CMS hints (`scripts/cms-config.mjs`), not a build check, because a check would fail the client's own deploys | Designer's feedback, November 2026 |
| 63 | **The footer links the two margarine guides as downloads.** The request was one line, "Download our factsheets for all the information you need on margarine", downloading both PDFs. One link cannot start two downloads without script, and browsers ask before a page may start several, so the line is text and each guide has its own link with `download`, its label and its type and size, e.g. "(PDF, 2.8 MB)". The size is read from the file at build time. The PDFs live in `public/files`, an upload folder of their own on the CMS field, not among the photographs; the build fails, naming the field, if one is missing | Project owner, December 2026 |
| 64 | **Page titles come from `site.json`.** The tab title, which is also a search result's headline, is the pattern "{page} — Margarine", and Home has a title of its own, "Margarine", because "Home — Margarine" says nothing in a search result. Both are under Site chrome → Page titles | Project owner, December 2026 |
| 65 | **A shared link shows the page's hero photograph.** Every page carries Open Graph tags and `twitter:card`; the picture is its hero photograph, cropped to 1200×630 as a JPEG, which every link-preview crawler can read (by the Netlify Image CDN at first, by the build since 67). The Glossary, which has no hero photograph, borrows Home's. This replaced asking the designer for one share image: every page gets its own picture, and a new hero photograph updates it | Project owner, December 2026 |
| 66 | **A 404 page**, built without a mock-up from blocks the site already has: a flat Hero like the Glossary's, and the next-page band pointing home. Its words are under Site chrome → Page not found (404), seeded like the footer's. It is `noindex`, with no canonical URL or share tags | Project owner, December 2026 |
| 67 | **Hosted on GitHub Pages, not Netlify.** Netlify's credit plans charge every production deploy (15 of the free plan's 300 monthly credits), and every save in the CMS is one; when the credits run out the site is paused, not billed. The free plan would also have blocked deploys started by an editor's commit to a private repo. The plan that avoids both is $20 a month. GitHub Pages costs nothing for a public repo, and the editors already need GitHub accounts (34). What changed: the repo is public; `.github/workflows/deploy.yml` runs `pnpm check` and publishes, and GitHub emails a failed run to the author of the commit, the editor for a CMS save; the build makes the photograph copies and share pictures that the Netlify Image CDN made on request, as WebP rather than AVIF; and editors sign in through `cms-auth/worker.js`, a Cloudflare Worker on the free plan, in place of Netlify's OAuth service. The requirements chose Netlify for Git Gateway, which had already gone (34) | Project owner, December 2026 |
| 68 | **The sterols answer on `/mythbusters` keeps its "(IMACE, 2026)" citation.** The November round removed IMACE sources everywhere else, but did not mark this one | Project owner, December 2026 |
| 69 | **"See Pillar 3 (Everyday Healthy)" became a link to "Plant sterols and stanols" on `/benefits`**, in the cholesterol callout on `/mythbusters` and the plant sterols glossary entry. The site has no "Pillar 3"; the guidance the sentence promises is that section, inside "Everyday healthy" | Project owner, December 2026 |
| 70 | **"Margarine myth busters", two words, everywhere**: the page title (nav, tab title, `llms.txt`), the Home card and the professionals next-page label, following the designer's November correction to the page's headline. The route stays `/mythbusters` | Project owner, December 2026 |
| 71 | **The trans fat footnote under the comparison table on `/benefits` starts with "*"**, to match the asterisk the designer added to the butter trans fat cell in November | Project owner, December 2026 |
| 72 | **The copy this build wrote is approved**: the footer's blurb, headings and legal labels; the browser-tab titles and the site name on shared links; "Glossary" in the nav and on the next-page band; the 404 page; the `/llms.txt` title, summary and headings. All of it is under Site chrome in the CMS. Home's title was shortened from "Margarine — an IMACE site" to "Margarine" in the same review | Project owner, December 2026 |

---

## `components.md` vs. `preview/` discrepancies

The requirements say: where the two disagree, follow `components.md` and flag it.

### Noto Serif weight 400 — followed `preview/`, not `components.md`

`components.md` and `tokens.css` both state Noto Serif is used at **700/900
only**. But `preview/components.css` sets the pull-quote in weight 400:

```css
blockquote{ font:400 26px/1.5 'Noto Serif',serif; }
```

Rendering a 26px pull-quote at 700 instead would be visibly heavier than the
mockup. Read the token line as a summary rather than a per-component contract
and loaded **400/700/900**. Flagging because it contradicts the stated spec.

**Kept at 400.** Taken off the open questions by the project owner in
November 2026 without being put to the designer.

---

## Settled questions

### Photographs are resized by the build

`PhotoSlot` takes `{ label?, src?, alt? }`: the placeholder while `src` is
absent, an `<img>` as soon as it isn't. Blocks carry `photoLabel`, `photoSrc`
and `photoAlt`, and a band counts as photographic if it has either a direction
or a picture.

**Photographs go in `public/images/`, one full-size file each, and the build
makes the smaller copies.** `PhotoSlot` emits a `srcset` of
`/images/w<width>/<file>` URLs, only for widths narrower than the photograph,
then the photograph itself; the layout names a share picture,
`/images/share/<file>.jpg`. After the pages are built,
`scripts/photo-variants.mjs` reads them for those URLs and makes exactly those
files with sharp, cached by the source's contents. `astro dev` serves the
full-size files, since the copies exist only in `dist/`.

**A photograph is added by uploading it in the CMS.** Decap's
`media_processing` converts each upload to WebP in the browser, but it cannot
cap the size, so a camera original is committed at full resolution. This
used to send photographs through `pnpm photo`, a command-line step the client
cannot take. Instead, `PhotoSlot` never serves a file wider than `MAX_WIDTH`
(2560px): a wider photograph ends its `srcset` with a 2560px copy, which is
its `src` too. An oversized upload then costs git a few megabytes and costs
visitors nothing, with no check to fail or warning for anyone to read.
`pnpm photo` remains for files committed by hand.

Until the move to GitHub Pages (deviation 67) the Netlify Image CDN made the
copies on request, which tied `PhotoSlot` to the host. The copies are now WebP,
not the AVIF the CDN negotiated. Measured on 36 copies, AVIF was 37% smaller
and took 18 times as long to encode (116 s against 6 s); the cache means only
a cold build or a new photograph pays that, so it remains an option.

**`astro:assets` was the alternative and was not taken.** It makes the same
copies at build time, with AVIF. But `image()` is only available inside
`schema: ({ image }) => …`, so the block schemas in `src/content.config.ts`,
which are module-level consts composed into a discriminated union, would all
have had to become functions taking `image`; and Decap would have had to be
configured to write content-relative media paths, the least well-trodden
corner of its config. That is a structural change to the project's most
load-bearing file, for what a 111-line build step does.

**Alt text is enforced in the Zod schema, not in Decap.** `pnpm qa` fails any
`<img>` without an `alt`, so a photograph saved without alt text has to be
caught somewhere that can name the field. Decap cannot make one field's
requiredness depend on another's value — the same limitation as `MediaText`
below — so the refinement lives in `src/content.config.ts` and the CMS carries
a hint instead.

### Where the site departed from the document's wording

These were the whole of the difference at handover; everything else was
verbatim. Since then the copy is the client's to edit in the CMS, and nothing
holds it to the document any more (deviation 46).

| | Change |
|---|---|
| Typo | ~~`in:Saturated fatty acid` → `in: Saturated fatty acid` (the WHO citation under the comparison table)~~ That citation was shortened in the November 2026 round, so the row no longer applies |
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

### Contrast: `shadow` and `gold-deep`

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

### The `/benefits` stat tiles stated the figures twice

The design export gave Plant Sterols and Stanols two tiles, **7–12%** and
**2–3 wks**, each with a label that paraphrased one client sentence: "At this
daily intake, plant sterols reduce LDL cholesterol by 7 to 12% within 2 to 3
weeks." The sentence stayed in the copy below, so the page stated the figures
twice, once as design and once as copy.

**Answered by the designer, October 2026:** the tiles are replaced by a
`PullStat` that sets that sentence whole, figures at figure size (deviation
53). It also settles "change 'wks' to 'weeks'": the sentence says weeks.

### The "Nordic countries" guideline had no text

Under What Science and Dietary Guidelines Say on `/benefits`, "Nordic
countries" had a title and nothing under it. **Answered by the designer,
October 2026: the quotes were mis-paired.** A title, "International and
European authorities", had been added above the first quote, which pushed
every quote under the authority before its own. That title is gone and each
quote is back under its source, which is how the wireframe sets them, each
quote followed by its source; the Nordic recommendations quote the last one.
The quotation marks are as the client typed them, straight on the first four
and curly on the last.

### Glossary anchors are permanent

Every `/glossary#<slug>` anchor was assigned once, when the content was
seeded, and is stored explicitly in its entry's frontmatter — deliberately not
derived from the term text. Changing a `slug` after launch breaks any inbound
link using it, so treat all 27 as permanent. These ten were already published
before the glossary was complete:

`ala` · `cholesterol` · `emulsifier` · `fractionation` ·
`interesterification` · `ldl-cholesterol` · `nova` ·
`plant-sterols-and-stanols` · `rspo` · `trans-fatty-acids`

### Hover styles apply on `:hover` alone

Tailwind 4 only applies `hover:` styles inside `@media (hover: hover)`, so a
tapped button does not stay lit on a phone. A Surface Pro in Brave reports
`(hover: hover)` and even `(any-hover: hover)` as false with its trackpad in
use, so every hover effect on the site was invisible on it. `global.css`
redefines the `hover` variant as plain `:hover`, as Tailwind 3 had it: a
hover state left behind by a tap is the lesser problem. Do not restore the
default.

### The production domain is `www.margarines.org`

The client chose margarines.org (December 2026). It is registered at Combell
and its DNS stays there. Six records point it at GitHub Pages: four A records
on the bare domain, `185.199.108.153`, `185.199.109.153`, `185.199.110.153`
and `185.199.111.153`, and a `www` CNAME to `imace-margarine.github.io`. A TXT
record verifies the domain on the `IMACE-Margarine` organisation, so no other
Pages site can claim it.

**`www` is the primary domain and the bare domain redirects to it.** The
Pages custom domain is `www.margarines.org`; GitHub then redirects the bare
domain to it. `site` in `astro.config.mjs` is `https://www.margarines.org`, so
changing the custom domain without changing `site` would make every canonical
URL point at a redirect.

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
  reads whole. The `/benefits` tiles were the case where it did not work, and
  are now a pull-stat — see [The `/benefits` stat tiles](#the-benefits-stat-tiles-stated-the-figures-twice).

---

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

### MediaText meets the same limitation

`MediaText` takes a photograph, a timeline, or both (deviation 44), and a Zod
refinement requires at least one. Decap shows every field together, so an
editor who fills neither gets a failed build, naming the block, rather than an
inline error; the block's hint in the CMS says so.

Not split the way Stats was: the three uses are two photographs and one
photograph-plus-timeline, so the variants overlap rather than being disjoint,
and splitting would mean two block types for one layout.

### Sync between `config.yml` and the content

`public/admin/config.yml` is generated from `scripts/cms-config.mjs`, and
`pnpm verify:cms` (in `pnpm check`, which every deploy runs) fails if either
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

### A block type with no fields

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
