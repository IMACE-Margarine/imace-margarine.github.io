# Conventions

How code is written in this project. The reasons behind particular decisions
are in [`decisions.md`](decisions.md); this is the house style they add up to.

## Styling

- **Tailwind only.** `src/styles/global.css` is `@import "tailwindcss"` plus
  one `@theme` block of design tokens, and no hand-written CSS rules. Reach for
  a `@custom-variant` or an arbitrary variant (`[&_a]:underline`) before a rule.
- **Tokens, not values.** Colours, fonts and the type scale are theme
  variables. Tailwind's default size scale is cleared, so `text-lg` does not
  exist: use a token (`text-body`, `text-note`…). A genuine one-off is written
  as an arbitrary value at its single call site.
- **Class names are literal.** Tailwind finds classes by reading source text,
  so `bg-${tone}` compiles to nothing. Map values to complete class strings
  (`src/lib/tokens.ts` is the model). Tailwind reads only `src/`, but it reads
  comments there too: a word such as "outline" or "static" in a comment emits
  a real, unused rule.
- **Contrast is checked, and the list is by hand.** A new foreground and
  background pairing goes into `PAIRS` in `scripts/qa.mjs`, with the opacity
  it is rendered at.
- **No gratuitous motion.** Interaction transitions (hover, the nav panel) are
  fine, each with `motion-reduce:transition-none`. Scroll or entrance
  animations are not, with one exception the designer asked for: the parallax
  on a full-bleed `Photo` (deviation 50), which is `motion-safe:` and still
  wherever scroll-driven animation is unsupported.

## Content and the CMS

- **Content is JSON**, and the client edits it in Decap. A page is an ordered
  list of `{ component, props }` blocks. Adding a page is a content file;
  adding a block type is four edits: the Zod union in `src/content.config.ts`,
  a component in `src/components/blocks/`, a line in `BlockRenderer.astro`,
  and a `blockType` in `scripts/cms-config.mjs`.
- **Every content field is declared in the CMS model.** Decap silently drops
  keys it does not know when an editor saves, so `pnpm verify:cms` fails on an
  undeclared one. After editing `scripts/cms-config.mjs`, run
  `pnpm cms:config`.
- **No UI strings in templates.** Labels, aria-labels and fixed chrome live in
  `src/content/site.json` (schema in `src/lib/site.ts`, CMS fields in the
  `SITE` collection), so translating the site is a content job. `pnpm qa`
  fails on text between tags in an `.astro` file.
- **The copy is the client's.** Do not reword, summarise or "fix" it in code;
  smartypants is off so their punctuation renders as typed. Changes to copy
  are content edits.
- **Rules the CMS cannot express go in the Zod schema**, with a message that
  names the field, because a schema error is what an editor's failed deploy
  shows. Prefer making a mistake impossible (as with heading levels) to
  failing on it.

## Dependencies

- **As few as possible.** Hand-write small things rather than add a package:
  the carousel is scroll-snap and a few lines of script, the CMS config is
  written by a 60-line YAML writer. Tools needed once are run with
  `pnpm dlx`, not installed.

## Verifying a change

- **`pnpm check`** — the build (which validates every content file), then
  `verify:cms` and `qa`. It is also the Netlify build command. There is no
  test framework, by decision: the site has no application logic, and these
  gates check the real build output.
- **For a refactor, compare the built site.** Copy `dist/` aside, rebuild, and
  diff the HTML and CSS, ignoring hashed asset names. A refactor's diff is
  empty or class-order only; anything else is a behaviour change to explain.
- **Look at a visual change.** With `astro dev` running, `pnpm shot /path`
  saves screenshots at 1440 and 390px wide (`--at=` for scroll positions,
  `--query=`, `--hover=`, `--hide=`; the options are at the top of
  `scripts/shot.mjs`). It drives Playwright's cached headless Chromium
  through `playwright-core`, which downloads nothing. From inside Claude
  Code's sandbox, run it unsandboxed: the sandbox has its own `localhost`.
- **Type-check** with
  `pnpm --package=@astrojs/check --package=typescript@6 dlx astro-check --root .`
  — `astro check` itself tries to install packages into the project, and
  TypeScript 7 lacks the API it needs.

## Comments and docs

- **Comments say why**, at the density the code around them has. They name
  the decision or constraint, and cite a deviation number where there is one.
- **Decisions go in `docs/decisions.md`**, undecided questions in
  `docs/open-questions.md`. Do not leave a decision only in a commit message.

## Git

- **One commit per logical change**, even when changes share a file: a fix, a
  refactor and a copy change are three commits. Each commit builds and passes
  `pnpm check`.
- **Messages** are `type(scope): summary` (`feat`, `fix`, `refactor`, `docs`,
  `build`, `chore`, `content`), with a body that says why.
