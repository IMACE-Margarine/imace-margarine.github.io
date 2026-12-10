# Editing the site

The site is edited at **[www.margarines.org/admin](https://www.margarines.org/admin)**.
Sign in with your GitHub account, change what you need, and click
**Publish → Publish now**. The change is on the live site about two minutes
later.

Every save is checked before it is published. If a save breaks one of the
site's rules, the live site stays as it was and GitHub emails you what to fix:
see [When a save does not go live](#when-a-save-does-not-go-live).

To get access, ask whoever holds the site's admin account to add you
([Running the site](running.md#editors)).

## What is where

The CMS has three sections in its sidebar.

- **Pages**: the seven pages of the site.
- **Glossary terms**: the entries on the Glossary page.
- **Site chrome**: everything that is on every page or on none: the tab
  titles, the menu's labels, the footer and its factsheets, the 404 page, and
  the text of `/llms.txt`.

The pages are fixed. You can change everything on them, but not add or remove
a page: that is a change to the site's code.

| Page | Address |
| --- | --- |
| Home | `/` |
| What's in margarine | `/ingredients` |
| Why choose margarine | `/benefits` |
| Margarine and the planet | `/planet` |
| Margarine for professionals | `/professionals` |
| Margarine myth busters | `/mythbusters` |
| Glossary | `/glossary` |

A page's **Order** sets its place in the menu and in the chain of "next page"
bands at the foot of each page. Its **URL path** is the address: changing it
breaks every link to the page, from inside the site and from outside, so leave
it alone.

## A page is a list of blocks

A page is a list of blocks, shown on the site from top to bottom. Open one to
edit it, drag one to move it, and add one with the **Add** button above the
list.

| Block | What it is for |
| --- | --- |
| **Hero** | The page's opening: headline, a few lines, a full-screen photograph. Every page starts with one. Further down a page, a Hero opens a large part of it, as "Margarine in professional kitchens" does on `/professionals` |
| **Prose** | Reading copy. As a *section*, plain paragraphs; as a *callout*, a fact set apart from them ("Did you know?") on a strong colour |
| **MediaText** | Text beside a photograph, a timeline, or both. With neither, the text is shown on its own |
| **BoxGrid** | Up to four boxes. One to three are stacked; four make a square |
| **Carousel** | A row of cards that scrolls sideways, for any longer list. Long cards are shown fewer and wider |
| **Quote** | A pull quote and who said it |
| **StatsTable** | A two-column comparison table |
| **StatsTiles** | A row of figures, each with its label |
| **PullStat** | One sentence with its figures set large |
| **Photo** | A photograph from edge to edge, between sections |
| **AudienceChooser** | The pop-up on `/professionals` that asks visitors which section is theirs |
| **CTANext** | The band at the foot of a page that leads to the next one. It shows that page's hero photograph by itself |
| **GlossaryList** | The glossary's entries. It has no settings |

Each field in the CMS has a short note under it saying what it does. The rules
that matter most:

- **The first block is a Hero.** Its headline is the page's main heading.
- **The oversized headline is for one word**, as on Home. A longer headline
  breaks across lines word by word.
- **A PullStat marks its figures with two asterisks** on each side:
  `reduce LDL cholesterol by **7 to 12%**`. The CMS will not save it without
  one.
- **A Photo block needs its photograph.** The CMS will not save it without
  one.
- **Any block can have an Anchor**, which makes it the target of a link
  (`/benefits#anchor`). Set it once: changing it breaks the links that use it.

## Backgrounds and sections

Most blocks have a **Background**:

| Background | Use it for |
| --- | --- |
| `cream`, `sage`, `paper` | Pale grounds, for most of the site |
| `verdigris`, `dark` | Bold green grounds with light type |
| `citrus` | A deep yellow, for a whole section |
| `dandelion` | A lighter yellow, for callouts only ("Did you know?") |

**Two neighbouring blocks with the same background read as one section**, with
no line between them. That is how a section of several blocks is built: give
them all one background. Give the next section a different one.

## Writing

**Headings and titles are in sentence case**, with no full stop at the end. A
question mark is fine. Capitalise only the first word, proper nouns and
acronyms (EFSA, RSPO, IMACE). This covers page titles, headlines, section
headings, box and card titles, and glossary terms.

**Eyebrows**, the small labels above headings, are written in sentence case
too. The site shows them in capitals.

**Body text** takes bold, italics, links and lists from the toolbar.
Headings inside body text can be any level: the site works out the right level
from where the text sits. Only their order matters, a larger heading above a
smaller one.

**Punctuation is shown exactly as typed.** The site does not turn straight
quotes into curly ones or `--` into a dash, so type the characters you want.

**Sources** go in a block's *Sources* list, one citation per line. They are
printed small under the block.

**Links** to other pages start with `/`: `/planet`, or `/planet#anchor` for a
section with an anchor. A link to a glossary term uses the term's anchor:
`/glossary#trans-fatty-acids`.

## Photographs

**To add a photograph**, click the block's *Photograph*, upload the file and
pick it, then describe it in *Alt text*. Alt text is what someone who cannot
see the photograph hears instead, and a photograph without it does not go live.

Upload photographs at any size. The CMS converts them to a lighter format
before saving, and the site makes the smaller copies a phone needs.

**Use landscape photographs** for heroes and Photo blocks. Both are cropped to
fill their frame, and a portrait photograph shows only a strip of itself.

A hero photograph also appears in the "next page" band of the page before it,
and on the preview card when someone shares a link to the page. The Glossary,
which has no photograph, uses Home's.

**To replace a photograph**, upload the new one and pick it in the block.
**To take one out**, clear the block's *Photograph*.

**Do not delete photographs from the media library.** The CMS does not check
whether a page still uses one. If one is deleted, the block is shown without
its picture (a Photo block is left out of the page altogether) until you
upload another and pick it. A photograph nobody uses costs nothing, so there
is no need to tidy them away.

A carousel's **Card photographs** setting puts its cards' photographs at the
foot of each card or behind its text. Behind the text, check every card is
still easy to read.

A **Photo direction** describes a photograph still to be taken. A block with a
direction and no photograph shows a striped placeholder with the direction
written on it, on the live site too.

## The glossary

Terms appear in alphabetical order. A new term needs:

- **Term**, in sentence case.
- **Anchor**, in lower case with hyphens (`plant-sterols-and-stanols`). It is
  the address other pages link to, `/glossary#anchor`. Set it once and never
  change it, even if the term is reworded.
- **Definition**.

## The factsheets

The two guides linked in the footer are under **Site chrome → Footer →
Factsheets**. To replace one, upload the new PDF there. The file's name is what
a visitor's download is saved as, so name it before uploading. The picture on
each link is the PDF's first page, and the size under it is read from the file,
so both follow a new upload by themselves. If a guide's PDF is deleted from the
media library, its link is left out of the footer until you upload it again.

## Titles and descriptions

Under **Site chrome → Page titles**, the **Title pattern** sets the title in
the browser tab and in search results: `{page} — Margarine`, where `{page}` is
the page's own title. Home has a title of its own.

Each page's **Meta description** is the summary under its title in search
results and on shared links. Keep it to 120 to 160 characters.

## When a save does not go live

The CMS says "Published" the moment it saves. The site is then rebuilt and
checked, and only a site that passes replaces the live one. If yours does not:

1. GitHub emails you: "Run failed: Deploy". Open the link in it.
2. Open the step with a red cross. Near the end of its log, the error names
   the page and the field.
3. Fix that field in the CMS and publish again.

Until it is fixed, every later save fails the same way, so fix it before
making more edits. The save that fixes it publishes every edit made since.

Two rules can stop a save going live:

| The log says | What to do |
| --- | --- |
| A photograph needs alt text | Fill in the block's *Alt text* |
| A page starts with a Hero | Move the Hero back to the top of the page |

Mistakes that used to stop a save are no longer errors. The CMS refuses a
PullStat without a figure and a Photo block without a photograph before it
saves. A MediaText with neither photograph nor timeline, a photograph deleted
while a block still uses it, and a deleted factsheet all build: what is missing
is simply left out.

If the log says something else, send its link to whoever looks after the
site's code.

## Putting something back

Every save is kept. A page can be put back as it was on any earlier date, or as
it was on handover day, without touching the rest of the site: see
[Running the site](running.md#putting-content-back).

## What takes a developer

- Adding or removing a page
- A new kind of block, or a new field on one
- Colours, typefaces and layout
- The domain
