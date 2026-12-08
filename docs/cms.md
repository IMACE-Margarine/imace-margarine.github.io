# The CMS

The client edits this site through [Decap CMS](https://decapcms.org) at `/admin/`.
Saving commits to `main`, which deploys.

## How the pieces fit

| Thing | Where | Made by |
|---|---|---|
| The admin page | `public/admin/index.html` | Hand-written; a page shell that loads the bundle |
| The Decap bundle | `public/admin/decap/` | `pnpm cms:bundle`, copied out of `node_modules`. Gitignored |
| The content model | `public/admin/config.yml` | `pnpm cms:config`, generated from `scripts/cms-config.mjs` |

**Never edit `config.yml` by hand.** It is generated, and `pnpm verify:cms`
fails the build when the committed copy is not what the generator produces.
Edit `scripts/cms-config.mjs` and regenerate.

`pnpm build` runs `cms:bundle` first, so a deploy always ships the bundle the
lockfile pins. Locally it only needs running once — the files stay put.

## Editing locally, without GitHub or a deploy

`local_backend: true` is set, so Decap will talk to a proxy that reads and
writes the working copy directly. Two terminals:

```sh
pnpm cms:bundle && astro dev --background   # once; see CLAUDE.md
npx decap-server
```

Then open **`http://localhost:4321/admin`**. (`astro dev` on its own serves
files in `public/` only at their exact path; a small dev-server rewrite in
`astro.config.mjs` gives `/admin` and `/admin/` the same page they get on
Netlify.)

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
GitHub account at all. Deviation 34 in `decisions.md` records it; the client's
agreement is open question 1.

## What an editor cannot break

The three gates in the build command (`pnpm check`, and the same line in
`netlify.toml`) run on every save, so a bad edit fails the deploy rather than
shipping:

- `verify:cms` — every field the content uses is still editable. This is the
  one that matters most: Decap silently drops keys it does not know about when
  an editor saves a block, so an undeclared field means copy disappearing from
  a file with nothing failing.
- `qa` — heading structure, accessible names, colour contrast. `/admin` is
  excluded; it is Decap's page, not ours.
- The Zod schemas in `src/content.config.ts`, via the build itself.

Rules the CMS cannot express, and so enforces at build time with a message
naming the field:

- A page starts with a `Hero`. It carries the page's title, its one h1; a
  `Hero` further down the page is a section heading.
- A `MediaText` block needs a photograph, a timeline, or both.
- A `Photo` block needs a photograph (or a photo direction to stand in for one).
- A `BoxGrid` holds at most four boxes; four are laid out two by two. A longer
  list is a `Carousel`.
- A photograph needs alt text.

Headings an editor writes into body copy cannot break the page outline. The
toolbar offers Heading 1 to 6, but the level picked is renumbered to sit under
the block's own heading (`nestHeadings` in `src/lib/markdown.ts`), and every
level looks the same. Only their order counts: a larger heading above a
smaller one.

Decap has no conditional field visibility, so every field is shown and the hint
explains the rule. See `decisions.md`.

## Backgrounds and grouping

Every band block has a **Background**: pale (`cream`, `sage`, `paper`), bold
(`verdigris`, `dark`), `dandelion`, which is for callouts, or `citrus`, a deeper
yellow for whole sections. Two neighbouring
blocks with the **same** background read as one section, with no seam between
them, so that is how a case study is built: give its blocks one background.
Give them different ones and they are separate sections.

## Photographs

The site has three kinds of photo slot: a **hero**'s background, a photograph
**beside the text** in a `MediaText`, and a full-bleed **`Photo`** block between
sections. Carousel cards can carry one too; the carousel's *Card photographs*
setting puts them at the foot of the card or behind its text. So can the boxes
of a `BoxGrid`, where it sits beside the box's text.

**Add a photograph with `pnpm photo`**, not by uploading it in the CMS:

```sh
pnpm photo ~/Downloads/field.jpg hero-home --hero
```

That writes `public/images/hero-home.webp`, with the long edge capped at 2560px,
WebP at quality 80 (85 with `--hero`) and the metadata stripped. Then set the
block's *Photograph* to `/images/hero-home.webp` and write its *Alt text*. The
CMS upload also converts to WebP, but it cannot cap the size, so a camera
original uploaded there lands in git at full resolution, permanently.

To replace a placeholder with the real photograph, run the script with the same
name; nothing else changes.

Photographs should be **landscape** wherever they are a hero or a `Photo` box.
Both are cropped to fill (a hero to the screen, a box to 16:9), and a portrait
file shows only a strip of itself. The designer’s placeholders include some
portrait ones, which crop hard.

## The factsheets

The footer links the two margarine guides, PDFs in `public/files/`. They are
under **Site chrome → Footer → Factsheets**: the line above the links, each
link's text, and the PDF. To replace a guide, upload the new file there. It is
committed as uploaded (the WebP conversion only touches images), and its file
name is what a reader's download is saved as. The size shown beside the link
is read from the file, so there is nothing to update.

## Things that are deliberately not editable

- **Which pages exist.** The `pages` collection is `create: false, delete: false`:
  the nav, the meta descriptions and the "next page" chain are all derived from
  it, so adding or removing a page is a code change.
- **Glossary anchors.** `slug` is set once and never derived from the term, so
  that rewording a term cannot break an inbound `/glossary#…` link.
- **Routes.** Same reasoning: `route` is stored, never derived from `title`.

## When an edit does not reach the site

Decap reports a save as published the moment it is committed. The deploy runs
afterwards, and if a gate fails it, the site keeps the previous version and
nothing in the CMS says so. Every later edit then fails the same way until the
cause is fixed.

So at handover, send Netlify's failure email to the client, not to the
developer: **Project configuration → Notifications → Emails and webhooks →
Deploy notifications → Add notification → Email notification**, event
**Deploy failed**, to the address of the client's editors (or a shared inbox
of theirs). It goes to any address, not only to Netlify team members. Tell
them what it means: their last edit is not live, and whoever looks after the
site needs to see the deploy log.

Most of what an editor can do wrong cannot get that far — see
[What an editor cannot break](#what-an-editor-cannot-break). What is left is
mostly a rule the build enforces with a message naming the field.

## Restoring the handover content

Every save in Decap is a commit, so the content as it was at handover is a
commit too. Tag it on handover day:

```sh
git tag handover && git push origin handover
```

Then any part of it can be put back without touching the rest:

```sh
git diff handover -- src/content                        # what has changed since
git checkout handover -- src/content/pages/planet.json  # one page
git checkout handover -- src/content                    # all copy and glossary
git checkout handover -- public/images                  # photographs
```

Commit the result and push; the deploy that follows publishes it. Restoring a
single page keeps every other edit the client has made.

If the content model has changed since handover, restored files may no longer
match it. The build says so, naming the file and the field.
