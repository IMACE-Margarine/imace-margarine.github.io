# Margarine

[www.margarines.org](https://www.margarines.org), IMACE's site about
margarine: what is in it, its place in a healthy diet and on the planet, its
use in professional kitchens, the myths about it, and a glossary.

The site is edited in the browser at `/admin` and rebuilt on every save. Each
save is checked before it goes live, and a save that fails the checks changes
nothing.

```mermaid
flowchart LR
  editor(["Editor"]) -->|edits and publishes| cms["CMS<br/>margarines.org/admin"]
  cms <-->|sign in| worker["Sign-in Worker<br/>Cloudflare"]
  cms -->|a save is a commit| repo[("Repository<br/>GitHub")]
  repo --> build["Build and checks<br/>GitHub Actions"]
  build -->|passes| pages["Live site<br/>GitHub Pages"]
  build -.->|"fails: email to the editor,<br/>site unchanged"| editor
  visitors(["Visitors"]) --> pages
```

## Guides

| Guide | For |
| --- | --- |
| [Editing the site](docs/editing.md) | Editors: the blocks, backgrounds, photographs, the glossary, and what to do when a save does not go live |
| [Running the site](docs/running.md) | Whoever holds the accounts: editors' access, deploys, the domain, the sign-in service, moving the site, restoring content |
| [Developing the site](docs/developing.md) | Developers: setup, how the parts fit, the CMS model, conventions, checking a change |

## Built with

[Astro](https://astro.build), [Tailwind CSS](https://tailwindcss.com) and
[Decap CMS](https://decapcms.org), hosted on GitHub Pages, with sign-in through
a [Cloudflare Worker](cms-auth/worker.js).

Built by [Leo Bonato](https://github.com/twlyp).
