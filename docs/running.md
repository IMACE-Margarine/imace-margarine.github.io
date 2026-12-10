# Running the site

What the site runs on, who owns each part, and how to look after it: adding
editors, deploys, the domain, the sign-in service, moving the site and putting
old content back. Editing the pages themselves is in [editing.md](editing.md).

## What it runs on

| Part | Where | What it does |
| --- | --- | --- |
| The repository | GitHub, [`IMACE-Margarine/imace-margarine.github.io`](https://github.com/IMACE-Margarine/imace-margarine.github.io) | Holds the pages, the photographs and the code. A save in the CMS is a commit to its `main` branch |
| The deploy | GitHub Actions, [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) | On every commit to `main`, builds the site, checks it, and publishes it if it passes |
| The hosting | GitHub Pages | Serves the published site |
| The CMS | Decap CMS, at `/admin` on the site itself | The editing screens. It runs in the editor's browser and saves through GitHub |
| The sign-in service | A Cloudflare Worker, [`cms-auth/worker.js`](../cms-auth/worker.js) | Signs editors in to the CMS with their GitHub account |
| The OAuth app | GitHub, on the organisation | GitHub's record of the CMS, whose secret the Worker holds |
| The domain | Combell, `margarines.org` | Its DNS points the address at GitHub Pages |

Every part is on a free plan. The only bill is the domain's yearly renewal.

## Who owns what

```mermaid
flowchart TB
  subgraph combell["Combell"]
    dns["margarines.org<br/>DNS"]
  end
  editors["Each editor's own<br/>GitHub account"]
  subgraph cloudflare["Cloudflare account"]
    worker["Worker<br/>margarine-cms-auth"]
  end
  subgraph github["GitHub organisation IMACE-Margarine"]
    pages["Actions and Pages<br/>build, check, publish"]
    repo[("Repository<br/>imace-margarine.github.io")]
    admin["Admin account<br/>adds and removes editors"]
    app["OAuth app<br/>the CMS sign-in"]
  end
  dns -->|points at| pages
  editors -->|write access| repo
  worker -->|holds its secret| app
  repo -->|every commit| pages
```

The organisation's admin account has an email address, which receives GitHub's
sign-in and security codes, and the Cloudflare account signs in through that
GitHub account. Whoever controls that mailbox controls the site, so keep its
password and recovery details current.

The repository is public, which is what makes GitHub Pages free. Anyone can
read the site's content and code; only the people added to it can change it.
Keep anything private, such as contacts and invoices, out of it.

## Editors

An editor is a GitHub account with **Write** access to the repository: enough
to save in the CMS, and nothing administrative.

**To add one**, sign in as the organisation's admin and open the repository's
**Settings → Collaborators and teams → Add people**. Enter their GitHub
username or email address and choose the role **Write**. They accept the
invitation from their email within 7 days, then sign in at
[www.margarines.org/admin](https://www.margarines.org/admin). The first time,
GitHub asks them to authorise the OAuth app.

If signing in stops at "Your GitHub user account does not have access to this
repo", the invitation has not been accepted, or went to a different account.

**To remove one**, find them on the same page and click **Remove**. They lose
access at once; their past edits stay.

Editors need no other account. The admin account is for managing people: edit
from your own GitHub account, like everyone else, so each change in the
history carries the name of the person who made it.

## Deploys

Every commit to `main` starts the **Deploy** workflow. It installs the
dependencies the lockfile pins, runs `pnpm check`, and publishes `dist/` to
GitHub Pages. A deploy takes about a minute. One deploy runs at a time; a
newer one replaces any still waiting, since it carries their changes too.

`pnpm check` is the gate: it builds every page, which validates all the
content, then checks the CMS model and audits the built pages for
accessibility (headings, accessible names, colour contrast). If any of it
fails, nothing is published and the site stays as it was.

**A failed deploy emails the person whose commit started it**, which for a
save in the CMS is the editor who saved. That is GitHub's default, under each
person's **Settings → Notifications → Actions**, and needs no setting up.
Nobody else is told. The run's log, under the repository's **Actions** tab,
names the problem; the common ones and their fixes are in
[editing.md](editing.md#when-a-save-does-not-go-live).

To run a deploy without a commit, for example after a GitHub outage, open
**Actions → Deploy → Run workflow**.

## The domain

The site is at `www.margarines.org`, and the bare `margarines.org` redirects
to it. The DNS is at Combell, with these records:

| Name | Type | Value |
| --- | --- | --- |
| `margarines.org` | A | `185.199.108.153` |
| `margarines.org` | A | `185.199.109.153` |
| `margarines.org` | A | `185.199.110.153` |
| `margarines.org` | A | `185.199.111.153` |
| `www` | CNAME | `imace-margarine.github.io` |
| `_github-pages-challenge-…` | TXT | the name and code GitHub shows under the organisation's **Settings → Pages → Verified domains** |

The TXT record proves to GitHub that the organisation owns the domain, so no
other GitHub account can serve a site on it. Keep it.

On GitHub, the repository's **Settings → Pages** has the source **GitHub
Actions**, the custom domain `www.margarines.org`, and **Enforce HTTPS**
ticked. Set the custom domain only once the DNS records are in place: until
the address points at GitHub, a custom domain makes the
`imace-margarine.github.io` address redirect to a site that does not answer.

If the client has other domains, they cannot also serve the site: a repository
has one custom domain. Set them up at Combell as a redirect (web forwarding)
to `https://www.margarines.org`. Visitors and editors then always end up on
the one address, so nothing else changes, and `ALLOWED_ORIGINS` stays as it is.

The address is also written into the site: `site` in
[`astro.config.mjs`](../astro.config.mjs) is used for every page's canonical
URL, the sitemap and `/llms.txt`. A new domain means changing it there, in the
Pages settings, and in the Worker's `ALLOWED_ORIGINS` (below).

## The repository's name

Keep it named `imace-margarine.github.io`: a repository named
`<organisation>.github.io` is served at the root, and every link on the site
assumes that. Renaming it also means changing `repo` in
[`scripts/cms-config.mjs`](../scripts/cms-config.mjs).

## Sign-in: the Worker and the OAuth app

Signing in to the CMS needs a server for one step: swapping the one-time code
GitHub gives for a token, using the OAuth app's secret, which cannot be in a
web page. GitHub Pages runs no code, so the Cloudflare Worker does that step.
It is the file [`cms-auth/worker.js`](../cms-auth/worker.js), pasted into
Cloudflare.

They are set up once. To set them up again, on a new account or after losing
one:

1. **The Worker.** In Cloudflare, **Workers & Pages → Create → Start with
   Hello World**. Name it; its address becomes
   `https://<name>.<account>.workers.dev`. Then **Edit code**, paste in
   `cms-auth/worker.js`, and **Deploy**.
2. **The OAuth app.** On GitHub, the organisation's **Settings → Developer
   settings → OAuth Apps → New OAuth App**. The **Authorization callback
   URL** is the Worker's address followed by `/callback`; the other fields can
   say anything. Generate a client secret.
3. **The Worker's settings**, under **Settings → Variables and secrets**:
   - `GITHUB_CLIENT_ID`, as text: the OAuth app's client ID.
   - `GITHUB_CLIENT_SECRET`, as a secret: its client secret.
   - `ALLOWED_ORIGINS`, as text: the addresses the CMS runs at,
     comma-separated: `https://www.margarines.org,https://imace-margarine.github.io`.
     Only a CMS at one of these receives a token, so another website cannot
     use the Worker to obtain an editor's.
4. **The CMS.** Set `base_url` in
   [`scripts/cms-config.mjs`](../scripts/cms-config.mjs) to the Worker's
   address, with no trailing slash. Then run `pnpm cms:config` and commit.

To replace a leaked secret, generate a new one on the OAuth app, put it in
`GITHUB_CLIENT_SECRET`, and delete the old one. Nothing else changes.

## Moving the site to other accounts

The same steps in a new place:

1. Transfer the repository to the new organisation. It must keep the name
   `<organisation>.github.io`, so the name changes with the organisation; then
   check **Settings → Pages**: the source and the custom domain.
2. Transfer the OAuth app, or create a new one.
3. Create the Worker again on the new Cloudflare account. Its address changes
   with the account, so update the OAuth app's callback URL.
4. In [`scripts/cms-config.mjs`](../scripts/cms-config.mjs), change `repo`
   and `base_url`. Run `pnpm cms:config` and commit.
5. Verify the domain on the new organisation, which means a new TXT record,
   and point the `www` CNAME at the new `<organisation>.github.io`.
6. Add the editors again on the new repository.

## Putting content back

Every save is a commit, so every earlier version of every page is kept.
The content as it stood on handover day is tagged `handover`.

**On GitHub, without git:**

- *Publish an earlier version of the site quickly.* Under the repository's
  **Actions** tab, open the last good **Deploy** run and choose **Re-run all
  jobs**. The site is rebuilt from that commit. This does not change `main`,
  so the next save in the CMS publishes the current content again.
- *Put one page back.* Open the page's file under `src/content/pages`, choose
  **History**, open the good commit, and use **⋯ → View file** then the pencil
  to paste the old text over the current one and commit. GitHub has no revert
  button for a plain commit; only a merged pull request gets one.
- *Revert a whole commit.* In GitHub Desktop, **History**, right-click the
  commit, **Revert Changes in Commit**, then push.

With git, any part can be put back without touching the rest:

```sh
git diff handover -- src/content                        # what has changed since
git checkout handover -- src/content/pages/planet.json  # one page
git checkout handover -- src/content                    # every page and the glossary
git checkout handover -- public/images                  # the photographs
```

Any commit works in place of `handover`: `git log -- src/content/pages/planet.json`
lists every save of a page, with its date and author. Commit the result and
push; the deploy that follows publishes it.

If the content model has changed since that version, a restored file may no
longer fit it. The build says so, naming the file and the field.
