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
GitHub Pages.)

Changes land in `src/content/` as ordinary file edits — inspect them with
`git diff`, and run `pnpm check` against them before trusting the model.

This is the only way to exercise the admin without touching the live site, and
it is how any change to `scripts/cms-config.mjs` should be checked.

## Signing in for real from the dev server

Without `npx decap-server` running, the admin at
`http://localhost:4321/admin` uses the real backend: it signs in through
GitHub and a save is a commit to `main` on GitHub, which deploys. That tests
sign-in and the deploy without the live site, as long as
`http://localhost:4321` is among the Worker's `ALLOWED_ORIGINS` (below).
`git pull` afterwards: the commit was made on GitHub, not in the working copy.

## Authentication

The backend is `github`. Signing in needs one step done by a server, swapping
GitHub's one-time code for a token with the OAuth app's secret, and GitHub
Pages runs no code, so a Cloudflare Worker does it: `cms-auth/worker.js`,
on Cloudflare's free plan. Its address is `base_url` in
`scripts/cms-config.mjs`.

Setting it up is a one-off:

1. **The Worker.** In Cloudflare, Workers & Pages → Create → Start with Hello
   World. Name it (its address becomes `https://<name>.<account>.workers.dev`),
   then Edit code, paste `cms-auth/worker.js`, and Deploy.
2. **The OAuth app.** On GitHub, Settings → Developer settings → OAuth Apps →
   New. The **Authorization callback URL** is the Worker's address followed by
   `/callback`. The other fields can say anything. Generate a client secret.
3. **The Worker's settings**, under Settings → Variables and secrets:
   `GITHUB_CLIENT_ID` (text), `GITHUB_CLIENT_SECRET` (secret), and
   `ALLOWED_ORIGINS`, the site's addresses, comma-separated:
   `https://imace-margarine.github.io,https://www.margarines.org`. Add
   `http://localhost:4321` to sign in from the dev server; take it out when
   that is no longer needed. Only a CMS on one of these addresses receives a
   token.
4. **The CMS.** Set `base_url` in `scripts/cms-config.mjs` to the Worker's
   address, with no trailing slash, then `pnpm cms:config` and commit.
5. **The editors.** Each one needs a GitHub account, added under the repo's
   Settings → Collaborators. They get push access, which is what a save needs,
   and nothing else.

**Every editor needs a GitHub account.** This is a change from what the
requirements promised: Netlify deprecated Git Gateway, the service that would
have let editors use an email address and no GitHub account at all.
Deviation 34 in `decisions.md` records it; the client's agreement is open
question 1.

## Who owns what

Everything lives in accounts opened on an address meant for the client, and
the credentials pass to them on handover day (below):

| What | Where |
| --- | --- |
| The repo | `IMACE-Margarine/imace-margarine.github.io`, on the GitHub organisation `IMACE-Margarine` |
| The OAuth app | the same organisation |
| The Worker | `margarine-cms-auth.imace-margarine-webmaster.workers.dev`, on the client's Cloudflare account |
| The DNS | Combell, the client's account |

**The repo's name must stay `imace-margarine.github.io`.** A repo named
`<organisation>.github.io` is the organisation's own Pages site, served at the
root of `https://imace-margarine.github.io`. Every link on the site starts with
`/`, so under any other name (served at `/<repo>/`) the pages load without
their styles and images, and the site cannot be previewed before the custom
domain exists. Renaming the repo means changing `repo` in
`scripts/cms-config.mjs` as well.

The DNS records are in the guide for the client, "Connecting your domain to
the new site": four A records on the bare domain
(`185.199.108.153`, `.109.153`, `.110.153`, `.111.153`), a `www` CNAME to
`imace-margarine.github.io`, and a TXT record that verifies the domain on the
organisation. In Settings → Pages the source is **GitHub Actions** and the
custom domain `www.margarines.org`. Set the custom domain only once the DNS
guide has been followed: until the DNS points at GitHub, a custom domain makes
the `github.io` address redirect to a site that does not answer.

## Handing the accounts over

The GitHub account, the organisation and the Cloudflare account were opened on
the client's address. On handover day the client takes them over:

1. **Passwords.** The client changes the password of the email account, of
   GitHub and of Cloudflare.
2. **Two-factor.** The client sets up their own on GitHub and Cloudflare. The
   handing-over side removes theirs and discards any recovery codes they saved.
3. **Recovery details.** The client replaces the recovery email and phone on
   the email account.
4. **Leftovers.** Sign out the other sessions, and revoke any SSH keys and
   personal access tokens that were added to the GitHub account.
5. **Editors.** Add them as collaborators on the repo (Authentication, step 5).

Moving to a different organisation later is the same job: transfer the repo
(then check Pages: source, custom domain), the OAuth app, and create the Worker
again on the new Cloudflare account. The Worker's address changes with its
account, so the OAuth app's callback URL, `base_url` and `repo` in
`scripts/cms-config.mjs` change too (`pnpm cms:config`, commit), and the
`www` CNAME and the TXT record become the new owner's.

## What an editor cannot break

The three gates in `pnpm check` run on every save, in the deploy workflow
(`.github/workflows/deploy.yml`), so a bad edit fails the deploy rather than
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

**Add a photograph by uploading it in the CMS**: click the block's
*Photograph*, upload, pick it, and write its *Alt text*. The upload is
converted to WebP at quality 80 with the metadata stripped, in the browser,
before it is committed to `public/images/`. Decap cannot cap its size, so a
camera original is committed at full resolution. That costs room in git
(roughly 1–3 MB for a 6000px photograph) and nothing else: the build serves
copies at the widths a page needs, never wider than 2560px, and never the
original itself (`src/lib/photos.ts`).

To replace a photograph, upload the new one and pick it in the block. The old
file stays in `public/images/`, unused; the build ignores it.

`pnpm photo` is still there for a photograph you have on disk and are
committing by hand. It caps the long edge at 2560px, which keeps git smaller,
and takes `--hero` for quality 85, which shows less banding in a large sky:

```sh
pnpm photo ~/Downloads/field.jpg hero-home --hero
```

That writes `public/images/hero-home.webp`; run it again with the same name to
replace the file in place.

### Deleting a photograph

**Take a photograph out of a block** by clearing the block's *Photograph*.
That changes the page and nothing else; the file stays in `public/images/`.

**Deleting the file** in the CMS media library removes it from the repository,
and Decap does not check whether a block still uses it. If one does, the deploy
fails, naming the missing path (`Photograph /images/… is not in
public/images`), and the live site stays as it was. GitHub emails the
failure to whoever saved. To recover, upload a photograph and pick it in that
block, or clear the field. A page's hero photograph is also shown in the
next-page band of the page before it, and Home's is the share picture for the
Glossary, so deleting a hero affects those too, through the same error.

So delete a file only once no block uses it. There is no need to: an unused
file costs nothing but its room in git, and deleting it does not get that
room back, because git keeps it in the history.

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

GitHub says so instead: when the workflow fails, it emails the person whose
commit started it, which for a save in the CMS is the editor who made it.
Nothing needs setting up; it is GitHub's default, under each person's
Settings → Notifications → Actions. The email means their last edit is not
live, and the log under the repo's **Actions** tab names the problem.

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
