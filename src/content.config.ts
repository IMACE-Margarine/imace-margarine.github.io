import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { MAX_BOXES, TONES } from './lib/tokens';

/* ---------------------------------------------------------------------------
   Content schemas.

   These mirror the prop contracts in requirements/design-export/components.md.
   Where the export's own data contradicts that document, the data wins and the
   difference is recorded in docs/decisions.md.

   Fields marked "markdown" are rendered through @astrojs/markdown-remark, which
   is what allows body copy to carry links (notably to /glossary#<slug>). Every
   other string is plain text.
--------------------------------------------------------------------------- */

/* Citation lines the wireframe prints under a section ("Sources: …"). They are
   customer-facing text, so they appear on the page — but as a quiet footnote
   under the copy rather than as another paragraph of it. */
const sources = z.array(z.string()).optional();

const timelineItem = z.object({
  year: z.string(),
  text: z.string(),
});

const titleBody = z.object({
  title: z.string(),
  body: z.string(), // markdown
});

/* A photograph, in the three parts the CMS writes. `photoLabel` is the shot
   the placeholder stands in for and `photoSrc` the picture once one exists —
   PhotoSlot swaps one for the other. Both are optional: a block can have a
   direction and no photograph yet, a photograph and no direction, or neither.

   `photoAlt` is optional here and required by `altRequired` below, because
   what it depends on is another field's value. */
const photo = {
  photoLabel: z.string().optional(),
  photoSrc: z.string().optional(),
  photoAlt: z.string().optional(),
};

/* qa.mjs fails any <img> that has no alt, so a photograph set without alt text
   would break the build at the QA gate with a message about markup. Catching
   it here instead names the field the editor left empty.

   It cannot be caught in Decap: a field's requiredness cannot depend on another
   field's value there — the same limitation that shaped MediaText below. */
const altRequired = (v: { photoSrc?: string; photoAlt?: string }) =>
  !v.photoSrc || Boolean(v.photoAlt);
const ALT_REQUIRED = { message: 'A photograph needs alt text: set photoAlt' };

/* The band behind a block: a pale neutral, or one of the bold grounds the client
   asked for. The list lives in src/lib/tokens.ts beside the classes it maps to,
   and scripts/cms-config.mjs repeats it for the editor's dropdown — verify:cms
   fails if the two disagree. */
const tone = z.enum(TONES);

/* 2. Hero — full-bleed page header, at the top of every page and once
   mid-page. Its heading level is not content: the page's first block is its
   h1, and a Hero further down (the Professional Kitchens band the wireframe
   asks for, para 463) is an h2. `photoLabel` is optional — without one the band is a flat colour, which is
   what the Glossary uses. */
const hero = z
  .object({
    eyebrow: z.string().optional(),
    headline: z.string(),
    body: z.string(), // markdown
    ...photo,
    /* A one-word headline at near-wordmark size, as on Home. A setting rather
       than a rule on the headline's length, so an edit to the wording never
       changes the layout by surprise. Deviation 51. */
    oversized: z.boolean().default(false),
  })
  .refine(altRequired, ALT_REQUIRED);

/* 3. Prose — long-form reading block.
   `dark` is part of the tone scale in components.md but unused in the export. */
const prose = z.object({
  variant: z.enum(['section', 'callout']),
  tone,
  accent: tone.optional(),
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  body: z.string(), // markdown
  sources,
});

/* 4. MediaText — text beside a photo, or beside a vertical timeline.
   components.md lists photoLabel and reverse as plain props, but the export's
   single instance carries neither: it is the timeline variant. Both are
   optional here, and the refinement enforces that a block is one thing or the
   other rather than silently rendering an empty column. */
const mediaText = z
  .object({
    eyebrow: z.string().optional(),
    heading: z.string(),
    body: z.string(), // markdown
    ...photo,
    timelineItems: z.array(timelineItem).min(1).optional(),
    reverse: z.boolean().default(false),
    tone: tone.default('paper'),
    sources,
  })
  /* At least one, or the second column is empty. Both is allowed: the photo
     goes under the text and the timeline takes the second column. A photograph
     counts whether it is still a direction or already a picture. */
  .refine((v) => Boolean(v.photoLabel || v.photoSrc || v.timelineItems), {
    message: 'MediaText needs a photograph, timelineItems, or both',
  })
  .refine(altRequired, ALT_REQUIRED);

/* 5. BoxGrid — colour-blocked grid; a box spans wide when its body is long.

   `tone` is the band behind the boxes, from the same scale Prose uses. The
   export leaves every grid on `cream`, which puts a seam between a section's
   heading band and its own list, and makes two adjacent grids read as one.
   Carrying the tone means a grid that belongs to the section above it can share
   that section's background.

   At most four boxes and no boxes inside boxes: the client disliked a grid of
   boxes of different sizes, and a box in a box. Up to three stack full width;
   four make an even two-by-two (deviation 56). A longer list is a Carousel. */
const boxGrid = z.object({
  tone: tone.default('cream'),
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  intro: z.string().optional(), // markdown
  /* A box's photograph sits beside its text; see BoxGrid.astro. */
  items: z
    .array(
      /* The title is optional here alone: a box of text with no title
         (deviation 60). A carousel card keeps its required title. */
      titleBody
        .extend({ title: z.string().optional(), ...photo })
        .refine(altRequired, ALT_REQUIRED)
    )
    .min(1)
    .max(MAX_BOXES, {
      message: `A BoxGrid holds at most ${MAX_BOXES} boxes — use a Carousel for a longer list`,
    }),
  sources,
});

/* 12. BulletList — explanatory points as plain text on the band. The same
   fields as a BoxGrid, without its limit: a list of any length reads as a list. */
const bulletList = z.object({
  tone: tone.default('cream'),
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  intro: z.string().optional(), // markdown
  items: z.array(titleBody).min(1),
  sources,
});

/* 6. Carousel — horizontal scroll-snap row of cards.
   An item with an `href` is a link: the Home page's cards are the site's own
   navigation, and a card that describes a page should go to it. */
const carousel = z.object({
  tone: tone.default('sage'),
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  intro: z.string().optional(), // markdown
  /* Where a card's photograph goes: at the foot of a light card, or as the
     card's whole background with the text over it. Chosen per carousel, so the
     designer can compare the two on the live site. */
  imageStyle: z.enum(['bottom', 'background']).default('bottom'),
  items: z
    .array(
      titleBody
        .extend({ href: z.string().optional(), ...photo })
        .refine(altRequired, ALT_REQUIRED)
    )
    .min(1),
  sources,
});

/* 7. Quote — pull-quote band. */
const quote = z.object({
  quote: z.string(),
  attribution: z.string(),
});

/* 8. Stats — a labelled comparison table, or a row of big-number tiles.

   components.md models this as one component with a `variant` prop, but the
   two variants share no fields at all. They are split into two block types
   here so that Decap can offer them as separate entries in its block menu,
   each showing only its own fields.

   Decap has no conditional field visibility: a single Stats type would render
   colA, colB, rows and tiles together, and an editor filling the wrong ones
   would see no error until the next build failed with a Zod message they
   cannot act on. Splitting makes that state impossible to create.

   Each renders through its own component, StatsTable.astro and
   StatsTiles.astro. Deviation 14. */
const statsTable = z.object({
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  colA: z.string(),
  colB: z.string(),
  rows: z.array(z.object({ label: z.string(), a: z.string(), b: z.string() })).min(1),
  /* The table's citation, which has nowhere to live inside the table itself. */
  sources,
});

const statsTiles = z.object({
  tone: tone.default('paper'),
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  tiles: z.array(z.object({ value: z.string(), label: z.string() })).min(1),
  sources,
});

/* 13. PullStat — one sentence with its figures set large. `**bold**` marks
   the figures, so a sentence with none would render as a plain panel of
   serif text and nothing to say why. Its own block type rather than a
   StatsTiles variant, for the reason given above. Deviation 53. */
const pullStat = z.object({
  tone: tone.default('cream'),
  text: z.string().refine((v) => /\*\*.+?\*\*/.test(v), {
    message: 'A PullStat needs at least one figure in its text, marked **like this**',
  }),
});

/* 9. AudienceChooser — a signpost to two audience sections.

   The wireframe (MARGARINE - WIREFRAMES.docx, paras 395-398) specifies this as
   a question and two buttons that jump to "the section relevant to you", the
   second being "a section later in this page". The design export instead
   collapsed both sections' copy into panels inside this block, which is why the
   two audiences read alike and neither button went anywhere meaningful.

   It carries no body copy at all now — only the two labels and the anchors they
   point at. The sections themselves are ordinary blocks in the page, at their
   wireframe positions. Deviation 6. */
const audienceChooser = z.object({
  intro: z.string().optional(), // markdown
  labelA: z.string(),
  anchorA: z.string(),
  labelB: z.string(),
  anchorB: z.string(),
});

/* 10. CTANext — footer band linking to the next page in the sequence. `sub`
   has no default: a default here would be UI text outside site.json, and the
   CMS asks for it anyway. */
const ctaNext = z.object({
  sub: z.string(),
  label: z.string(),
  href: z.string(),
});

/* GlossaryList — not in the design export.
   The Glossary is a required page with a bespoke layout (see deviations 1 and 2
   in docs/decisions.md). Modelling it as a block keeps the glossary page a
   normal ordered-block page rather than a hand-built template, so it still
   composes a Hero and a CTANext from data.

   It has no props at all: the entries come from the `glossary` collection
   below, and the page's heading and intro belong to its Hero. The CMS declares
   no props object for it either, so one may be absent from the file. */
const glossaryList = z.object({}).default({});

/* 11. Photo — a full-bleed photograph between sections. It exists to be a
   photograph, so a direction or a picture is required; alt text follows the
   picture, as everywhere else. */
const photoBox = z
  .object({ ...photo })
  .refine((v) => Boolean(v.photoLabel || v.photoSrc), {
    message: 'A Photo block needs a photograph, or a photo direction to stand in for one',
  })
  .refine(altRequired, ALT_REQUIRED);

/* Nav is deliberately absent. In the export it is blocks[0] on every page with
   identical props; here it is site chrome, driven by src/content/site.json.
   See deviation 7. */
/* Any block may be given an anchor, making it the target of an in-page link.
   Stored beside `props` rather than inside them, so it works for every block
   type and can never collide with a component's own prop names.

   Like the glossary slugs, anchors are set explicitly and never derived from a
   heading: editing the wording of a heading must not silently break a link. */
const blockOf = <C extends string, P extends z.ZodType>(component: C, props: P) =>
  z.object({ anchor: z.string().optional(), component: z.literal(component), props });

const block = z.discriminatedUnion('component', [
  blockOf('Hero', hero),
  blockOf('Prose', prose),
  blockOf('MediaText', mediaText),
  blockOf('BoxGrid', boxGrid),
  blockOf('Carousel', carousel),
  blockOf('Quote', quote),
  blockOf('StatsTable', statsTable),
  blockOf('StatsTiles', statsTiles),
  blockOf('AudienceChooser', audienceChooser),
  blockOf('CTANext', ctaNext),
  blockOf('GlossaryList', glossaryList),
  blockOf('Photo', photoBox),
  blockOf('BulletList', bulletList),
  blockOf('PullStat', pullStat),
]);

const pages = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    /* The URL path, without slashes. Empty string is the home page.
       Set once and stored explicitly — never derived from `title`, so renaming
       a page in Decap cannot silently change its URL and break inbound links.
       Named `route` rather than `slug` because the glob loader treats a `slug`
       field as an override for the entry id. */
    route: z.string(),
    /* Position in the nav and in the CTANext chain. */
    order: z.number().int(),
    /* Meta description. Seeded from the hero's opening sentence; editable. */
    description: z.string().optional(),
    /* The opening Hero carries the page's one h1, so a page without one at the
       top would have none. */
    blocks: z.array(block).refine((blocks) => blocks[0]?.component === 'Hero', {
      message: 'A page starts with a Hero: it carries the page title',
    }),
  }),
});

const glossary = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/glossary' }),
  schema: z.object({
    term: z.string(),
    /* The anchor target, as /glossary#<slug>. Set once and then
       fixed: deriving it from `term` would mean that editing a term's wording
       silently breaks every link pointing at the old anchor. */
    slug: z.string(),
  }),
});

export const collections = { pages, glossary };
