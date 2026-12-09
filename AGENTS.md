# Margarine

IMACE's margarine site: a static Astro 7 and Tailwind 4 build whose content is
JSON, edited through Decap CMS and deployed on GitHub Pages.

- **pnpm**, not npm.
- **Verify with `pnpm check`**: build, `verify:cms`, `qa`. There are no tests.
- **Dev server in the background**: `astro dev --background`, then
  `astro dev stop`, `astro dev status`, `astro dev logs`.
- **`public/admin/config.yml` is generated.** Edit `scripts/cms-config.mjs`,
  then run `pnpm cms:config`.
- **CMS saves commit to `main` on GitHub.** `git pull` before starting.
- **Astro 7 is recent.** Check https://docs.astro.build rather than memory for
  the Fonts API, the content layer and the dev-server commands.

Read the one that fits the task:

- [`docs/developing.md`](docs/developing.md) — how the parts fit, the content
  model, the CMS and its constraints, photographs, conventions, verifying a
  change, commits.
- [`docs/running.md`](docs/running.md) — accounts, editors, deploys, the
  domain, the sign-in Worker, moving the site, restoring content.
- [`docs/editing.md`](docs/editing.md) — what editors see and are told; keep
  it in step with the CMS hints in `scripts/cms-config.mjs`.
