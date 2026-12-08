# Margarine

IMACE's margarine information site: a static Astro 7 and Tailwind 4 build whose
content is JSON, edited by the client through Decap CMS and deployed on GitHub
Pages.

- **pnpm**, not npm.
- **Verify with `pnpm check`**: build, `verify:cms`, `qa`. There are no tests.
- **Dev server in the background**: `astro dev --background`, then
  `astro dev stop`, `astro dev status`, `astro dev logs`.
- **`public/admin/config.yml` is generated.** Edit `scripts/cms-config.mjs`,
  then run `pnpm cms:config`.
- **`requirements/`** is gitignored and may be absent: the client's wireframe,
  the requirements and the design export.
- **Astro 7 is recent.** Check https://docs.astro.build rather than memory for
  the Fonts API, the content layer and the dev-server commands.

Read the one that fits the task:

- [`docs/conventions.md`](docs/conventions.md) — styling, content and CMS
  rules, dependencies, verifying a change, type-checking, commits.
- [`docs/cms.md`](docs/cms.md) — how the CMS is assembled, running it
  locally, authentication, photographs, restoring content.
- [`docs/decisions.md`](docs/decisions.md) — why something is the way it is.
- [`docs/open-questions.md`](docs/open-questions.md) — what is undecided.
