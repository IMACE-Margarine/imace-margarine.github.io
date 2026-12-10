# Developing the site

How the site is built and how to change it. It is a static
[Astro](https://docs.astro.build) site styled with
[Tailwind](https://tailwindcss.com), whose content is JSON and Markdown edited
through [Decap CMS](https://decapcms.org). For what it runs on and who owns
it, see [running.md](running.md).

## Setting up

Node 22.12 or later, and [pnpm](https://pnpm.io) (the version is pinned in
`package.json`; npm will not do).

```sh
pnpm install
pnpm dev          # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | The dev server, at `localhost:4321` |
| `pnpm build` | Copies in the Decap bundle, then builds to `dist/` |
| `pnpm check` | Builds, then runs `verify:cms` and `qa`: the same gates as the deploy |
| `pnpm verify:cms` | Fails if the content uses a field the CMS cannot edit, or `config.yml` is stale |
| `pnpm qa` | Audits `dist/`: headings, accessible names, colour contrast, hardcoded strings |
| `pnpm cms:config` | Regenerates `public/admin/config.yml` from `scripts/cms-config.mjs` |

## How it fits together

- **`src/content/pages/*.json`**: one file per page, each an ordered list of
  blocks, `{ component, props, anchor? }`. `BlockRenderer.astro` maps each
  `component` to its file in `src/components/blocks/`.
- **`src/content/glossary/*.md`**: one term per file, with `term` and `slug`
  in the frontmatter.
- **`src/content/site.json`**: every string that is not page content, such as
  labels, aria-labels, the footer and the 404 page. Its schema is in
  `src/lib/site.ts`; it is a plain import validated with Zod rather than a
  collection, since it is one nested entry.
- **`src/content.config.ts`**: the schemas for pages and the glossary. The
  build fails on any content that does not fit them.
- **`src/styles/global.css`**: the design tokens, as one Tailwind `@theme`.
  `src/lib/tokens.ts` maps content values (a block's background) to complete
  class strings.
- **`scripts/`**: the CMS model and its check, the accessibility audit, the
  photograph tools, and the copy of the Decap bundle.

The nav, the "next page" chain, the sitemap and `/llms.txt` are all derived
from the pages collection's `title`, `route` and `order`, so there is one
list of pages.

## The content model

- **A new page** is a new file in `src/content/pages/`. The CMS cannot create
  or delete pages (`create: false, delete: false`), since the nav and the
  "next page" chain hang on them.
- **A new block type** is four edits: a schema in the union in
  `src/content.config.ts`, a component in `src/components/blocks/`, a line in
  `BlockRenderer.astro`, and a `blockType` in `scripts/cms-config.mjs`.
- **Addresses are stored, never derived.** A page's `route`, a glossary
  term's `slug` and a block's `anchor` are set once. Deriving them from a
  title would mean rewording a title breaks inbound links.
- **A page starts with a `Hero`**, which carries its one `h1`. A `Hero`
  further down renders an `h2`; the level comes from the block's position,
  not from the content.
- **Headings in body copy are renumbered** to sit under their block's own
  heading (`nestHeadings` in `src/lib/markdown.ts`), so whatever level an
  editor picks, the outline stays valid.

## The CMS

| Piece | Where | Made by |
| --- | --- | --- |
| The admin page | `public/admin/index.html` | Hand-written: a shell that loads the bundle |
| The Decap bundle | `public/admin/decap/` | `pnpm cms:bundle`, copied out of `node_modules`. Gitignored |
| The content model | `public/admin/config.yml` | `pnpm cms:config`, from `scripts/cms-config.mjs` |

**Never edit `config.yml` by hand.** `pnpm verify:cms` fails when it is not
what the generator writes. The model is a module rather than YAML so that it
can be checked against the content. It is not generated from the Zod schemas,
because each Decap field needs a label, a widget, a hint and a required flag
that Zod cannot express.

Decap shapes the model in three ways:

- **It drops keys it does not know** when an editor saves. A field in the
  content but not in the model would disappear on the next save, with nothing
  failing. `verify:cms` fails on any such field.
- **It has no conditional fields.** A field cannot be shown, hidden or
  required depending on another. So variants that share no fields are
  separate block types (`StatsTable` and `StatsTiles`; `PullStat`), and rules
  across fields are Zod refinements whose message names the field (alt text
  once a photograph is set). The CMS hint says what the build will enforce.
  Prefer a rule Decap can check on one field, which stops the save with a
  message, such as `required` or a `pattern` (the `PullStat` figure, the
  `Photo` photograph).
- **It refuses to load a config with an empty `fields` or `types` list.** The
  whole admin fails with "Error loading the CMS configuration". `GlossaryList`
  has no settings, so it declares no `props` at all, and `verify:cms` fails
  on any empty list.

The backend is `github` with `auth_scope: public_repo`, the narrowest scope
that can commit to a public repository. Sign-in goes through the Worker
described in [running.md](running.md#sign-in-the-worker-and-the-oauth-app).

### Trying the CMS locally

`local_backend: true` lets Decap read and write the working copy through a
local proxy, without GitHub and without a deploy. In two terminals:

```sh
pnpm cms:bundle && pnpm dev
npx decap-server
```

Then open `http://localhost:4321/admin`. Saves land in `src/content/` as
ordinary file edits: check them with `git diff` and `pnpm check`. This is how
to test any change to `scripts/cms-config.mjs`.

Without `decap-server` running, the same address uses the real backend: it
signs in through GitHub, and a save is a commit to `main` that deploys. That
works only while `http://localhost:4321` is in the Worker's
`ALLOWED_ORIGINS`; take it out afterwards. Run `git pull` after, since the
commit was made on GitHub.

## Photographs

A photograph is one full-size file in `public/images/`, and the build makes
the smaller copies. `PhotoSlot` writes a `srcset` of `/images/w<width>/<file>`
URLs and the layout a share picture, `/images/share/<file>.jpg`; after the
pages are built, `scripts/photo-variants.mjs` reads them for those URLs and
makes exactly those files with sharp, cached by the source's contents. The dev
server serves the full-size files, since the copies exist only in `dist/`.

Uploads through the CMS are converted to WebP in the browser, but Decap cannot
cap their size. So no page ever serves a file wider than `MAX_WIDTH` (2560px)
in `src/lib/photos.ts`: a wider photograph is served as a copy at that width.
An oversized upload costs room in git and nothing else.

The copies are WebP. AVIF would be about a third smaller and takes some 18
times as long to encode; since the cache means only new photographs pay that,
it remains an option. `astro:assets` would make the same copies, but only for
images declared through the `image()` schema helper, which would mean
reshaping every block schema and Decap's media paths.

The factsheets' pictures in the footer are drawn from the PDFs, not uploaded:
`src/lib/pdf-covers.ts` renders each one's first page with pdf.js on
`@napi-rs/canvas` and encodes it with sharp, and
`src/pages/files/covers/[name].webp.ts` serves it. Both run in the build and
the dev server alike, so a replaced PDF has its new cover on the next deploy.

## Conventions

### Styling

- **Tailwind only.** `global.css` is `@import "tailwindcss"` plus one
  `@theme` of tokens, and no hand-written rules. Reach for a `@custom-variant`
  or an arbitrary variant (`[&_a]:underline`) before a rule.
- **Tokens, not values.** Colours, fonts and the type scale are theme
  variables, and Tailwind's default size scale is cleared, so `text-lg` does
  not exist: use a token (`text-body`, `text-note`). A real one-off is an
  arbitrary value at its one call site.
- **Class names are literal.** Tailwind finds classes by reading source text,
  so `bg-${tone}` compiles to nothing: map values to complete strings, as
  `src/lib/tokens.ts` does. It reads only `src/`, comments included, so a word
  such as "outline" in a comment there emits a real, unused rule.
- **Contrast is checked, from a list kept by hand.** A new foreground and
  background pairing goes into `PAIRS` in `scripts/qa.mjs`, at the opacity it
  is rendered at.
- **Hover styles use plain `:hover`.** Tailwind 4 wraps them in
  `(hover: hover)`, but some touchscreen laptops report no hover even with a
  mouse in hand, and every hover effect vanishes on them. Keep the
  `@custom-variant hover` in `global.css`.
- **No gratuitous motion.** Interaction transitions are fine, each with
  `motion-reduce:transition-none`. The one scroll effect is the parallax on a
  full-bleed `Photo`, which is `motion-safe:` and still wherever scroll-driven
  animation is unsupported.

### Content

- **Every content field is declared in the CMS model** (see above). After
  editing `scripts/cms-config.mjs`, run `pnpm cms:config`.
- **No UI strings in templates.** Labels, aria-labels and fixed text live in
  `site.json`, with their CMS fields in the `SITE` collection, so translating
  the site is a content job. `pnpm qa` fails on text between tags in an
  `.astro` file.
- **The copy belongs to the editors.** Do not reword, summarise or "fix" it in
  code. Smartypants is off, so punctuation renders as typed. A change to copy
  is a content edit.
- **Rules the CMS cannot express go in the Zod schema**, with a message that
  names the field, because that message is what an editor's failed deploy
  shows. Better still, make the mistake impossible, as with heading levels,
  or build what is there and leave out what is missing.
- **Content that points at a deleted file is built without it.** The CMS
  cannot tell an editor that a photograph or PDF is still in use. The `photo`
  schema drops a `photoSrc` whose file is gone, a `Photo` block left with
  neither photograph nor direction is dropped from the page, and the footer
  leaves out a missing factsheet (`src/lib/public-files.ts`) and shows one whose
  first page cannot be drawn as a link without a picture. Astro's content
  cache hides this locally: delete `node_modules/.astro/data-store.json` to
  see it.
- **The checks must never block a legitimate edit.** A rule that only some
  content should follow, such as sentence-case headings, goes in a CMS hint,
  not in a check.

### Dependencies

As few as possible. Hand-write small things rather than add a package: the
carousel is scroll-snap and a few lines of script, and the CMS config has a
60-line YAML writer. Run one-off tools with `pnpm dlx` rather than installing
them. The fonts and the Decap bundle are copied from `node_modules`, so the
build never reaches the network.

### Comments

Comments say why, at the density of the code around them: the constraint or
the reason a simpler version does not work.

## Verifying a change

- **`pnpm check`**: the build, which validates every content file, then
  `verify:cms` and `qa`. It is what the deploy runs. There is no test suite:
  the site has no application logic, and these gates check the real output.
- **For a refactor, compare the built site.** Copy `dist/` aside, rebuild, and
  diff the HTML and CSS, ignoring hashed asset names. A refactor's diff is
  empty or class order only.
- **Look at a visual change in a browser**, at a desktop and a phone width
  (1440 and 390px). The gates check structure and contrast, not layout.
- **Type-check** with
  `pnpm --package=@astrojs/check --package=typescript@6 dlx astro-check --root .`.
  `astro check` itself tries to install packages into the project, and
  TypeScript 7 lacks the API it needs.

## Commits

One commit per logical change, even when changes share a file: a fix, a
refactor and a copy change are three commits. Each one builds and passes
`pnpm check`. Messages are `type(scope): summary` (`feat`, `fix`, `refactor`,
`docs`, `build`, `chore`, `content`), with a body that says why.

Saves in the CMS are commits to `main` too, so `git pull` before starting.
