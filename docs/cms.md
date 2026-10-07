# The CMS

The client edits this site through [Decap CMS](https://decapcms.org) at `/admin/`.
Saving commits to `main`, which deploys.

## How the pieces fit

| Thing | Where | Made by |
|---|---|---|
| The admin page | `public/admin/index.html` | Hand-written; it is four lines of shell |
| The Decap bundle | `public/admin/decap-cms.js` | `pnpm cms:bundle`, copied out of `node_modules`. Gitignored |
| The content model | `public/admin/config.yml` | `pnpm cms:config`, generated from `scripts/cms-config.mjs` |

**Never edit `config.yml` by hand.** It is generated, and `pnpm verify:cms`
fails the build when the committed copy is not what the generator produces.
Edit `scripts/cms-config.mjs` and regenerate.

`pnpm build` runs `cms:bundle` first, so a deploy always ships the bundle the
lockfile pins. Locally it only needs running once — the file stays put.

## Editing locally, without GitHub or a deploy

`local_backend: true` is set, so Decap will talk to a proxy that reads and
writes the working copy directly. Two terminals:

```sh
pnpm cms:bundle && astro dev --background   # once; see CLAUDE.md
npx decap-server
```

Then open **`http://localhost:4321/admin/index.html`** — note the filename.
`astro dev` does not resolve a directory to its `index.html` for files in
`public/`, so `/admin/` alone gives a 404 there. Nothing else does this:
`astro preview` and Netlify both serve `/admin/` correctly, which is the URL
the client will use. A reload part-way through a Decap session can 404 for the
same reason; load the page again from the path above.

Changes land in `src/content/` as ordinary file edits — inspect them with
`git diff`, and run `pnpm check` against them before trusting the model.

This is the only way to exercise the admin without touching the live site, and
it is how any change to `scripts/cms-config.mjs` should be checked.

## Authentication

The backend is `github`, authenticated through Netlify's OAuth provider
service. Decap's github backend defaults its auth endpoint to Netlify's, so
nothing in the repo points at it.

Setting it up is a one-off, off the repo:

1. Register a GitHub OAuth app (Settings → Developer Settings → OAuth Apps).
   The **Authorization callback URL** (GitHub's form may label it **Redirect
   URIs**) must be exactly `https://api.netlify.com/auth/done`, with no trailing
   slash. Leave wildcard matching and device flow off; neither is needed. The
   other fields can say anything.
2. In Netlify, under **Project configuration → Security → OAuth**, install the
   provider with that app's client ID and secret.
3. Give each editor push access to `twlyp/imace-margarine`.

**Every editor needs a GitHub account with push access.** This is a change from
what the requirements promised, and the reason is that Netlify deprecated Git
Gateway — the service that would have let editors use an email address and no
GitHub account at all. Deviation 34 in `open-questions.md` records it; it is
outstanding with the client.

## What an editor cannot break

The four gates in the build command (`pnpm check`, and the same line in
`netlify.toml`) run on every save, so a bad edit fails the deploy rather than
shipping:

- `verify:copy` — every one of the 540 customer-facing wireframe paragraphs
  still appears verbatim.
- `verify:cms` — every field the content uses is still editable. This is the
  one that matters most: Decap silently drops keys it does not know about when
  an editor saves a block, so an undeclared field means copy disappearing from
  a file with nothing failing.
- `qa` — heading structure, accessible names, colour contrast. `/admin` is
  excluded; it is Decap's page, not ours.
- The Zod schemas in `src/content.config.ts`, via the build itself.

Two rules the CMS cannot express, and so enforces at build time with a message
naming the field:

- A `MediaText` block takes a photograph **or** a timeline, never both.
- A photograph needs alt text.

Decap has no conditional field visibility, so both fields are shown in both
cases and the hint explains the rule. See `open-questions.md`.

## Things that are deliberately not editable

- **Which pages exist.** The `pages` collection is `create: false, delete: false`:
  the nav, the meta descriptions and the "next page" chain are all derived from
  it, so adding or removing a page is a code change.
- **Glossary anchors.** `slug` is set once and never derived from the term, so
  that rewording a term cannot break an inbound `/glossary#…` link.
- **Routes.** Same reasoning: `route` is stored, never derived from `title`.
