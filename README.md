# Margarine

The IMACE margarine site: seven pages and a glossary, built with Astro and
Tailwind, edited by the client through Decap CMS at `/admin/`, deployed on
GitHub Pages at `www.margarines.org`.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server at `localhost:4321` |
| `pnpm build` | Copies in the Decap bundle, then builds to `dist/` |
| `pnpm check` | Builds, then runs `verify:cms` and `qa`: the same gates as the deploy |
| `pnpm verify:cms` | Fails if a field in the content is not editable in the CMS, or `config.yml` is stale |
| `pnpm qa` | Audits `dist/`: headings, accessible names, colour contrast, hardcoded strings |
| `pnpm cms:config` | Regenerates `public/admin/config.yml` from `scripts/cms-config.mjs` |
| `pnpm photo <file> <name> [--hero]` | Resizes and converts a photograph into `public/images/`, for one committed by hand rather than uploaded in the CMS |

## Where things are

- `src/content/` — every page, the glossary and the site chrome. Pages are an
  ordered list of blocks; adding a page is a content file, not a route.
- `src/content.config.ts` — the content schema, which the build enforces.
- `src/components/blocks/` — one component per block type, mapped by
  `BlockRenderer.astro`.
- `src/styles/global.css` — the design tokens, as a Tailwind theme.
- `scripts/` — the CMS model and its checks, the QA audit, the photo tool, and
  the build step that makes the smaller copies of each photograph.
- `.github/workflows/deploy.yml` — builds and publishes the site on every push
  to `main`, which includes every save in the CMS.
- `cms-auth/worker.js` — the Cloudflare Worker that signs editors in to the
  CMS through GitHub.

## Docs

- [`docs/cms.md`](docs/cms.md) — how the CMS is put together, running it
  locally, authentication, and restoring the handover content.
- [`docs/decisions.md`](docs/decisions.md) — every deviation from the design
  export, who approved it and why, and the questions since settled.
- [`docs/open-questions.md`](docs/open-questions.md) — what is still undecided,
  by who has to decide it, and the steps for handover day.
