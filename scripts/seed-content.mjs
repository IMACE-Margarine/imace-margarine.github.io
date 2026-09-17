#!/usr/bin/env node
/**
 * Seeds src/content/ from the design export.
 *
 *   pnpm seed          # writes any files that don't exist yet
 *   pnpm seed --force  # overwrites existing files
 *
 * The seed data lives beside this script in ./content.json, a copy of the
 * design export's file, so seeding is reproducible from a clean checkout and
 * doesn't depend on requirements/ (which is gitignored).
 *
 * After the first run, src/content/ is the source of truth — this script is
 * not part of the build, and re-running it without --force will not clobber
 * edits made in Decap.
 *
 * What it does beyond copying:
 *   - drops the Nav block from every page (it is site chrome; deviation 7)
 *   - rewrites *.html hrefs to real routes
 *   - converts body copy from plain text to markdown (bullets become a list)
 *   - lifts the Mythbusters glossary carousel into the glossary collection and
 *     replaces that block with a callout pointing at /glossary (deviation 2)
 *   - repoints the Mythbusters CTA at /glossary and gives the new glossary
 *     page the outbound CTA that used to end the sequence
 *   - extracts chrome strings into site.json, so no UI string is typed into a
 *     component template
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const force = process.argv.includes('--force');

const source = JSON.parse(readFileSync(join(here, 'content.json'), 'utf8'));

/* Content restored from the original wireframes, where the design export's
   content.json lost it. See that file's own _why field. */
const corrections = JSON.parse(readFileSync(join(here, 'wireframe-corrections.json'), 'utf8'));

const ANCHOR_FOOD_INGREDIENT = 'margarine-as-a-food-ingredient';
const ANCHOR_PROFESSIONAL_KITCHENS = 'margarine-in-professional-kitchens';

/** A Prose section plus its BoxGrid, restored from the wireframe. */
const restoredSection = (section, anchor, tone) => [
  {
    anchor,
    component: 'Prose',
    props: { variant: 'section', tone, heading: section.heading, body: toMarkdown(section.body) },
  },
  {
    component: 'BoxGrid',
    props: {
      items: section.items.map((i) => ({ title: i.title, body: toMarkdown(i.body) })),
    },
  },
];

/* ---------------------------------------------------------------------------
   Routes. Shortened from the export's page ids — the whole site is about
   margarine, so repeating the word in every URL earns nothing. Stored
   explicitly on each page so renaming a title never moves a URL.
--------------------------------------------------------------------------- */
const ROUTES = {
  home: '',
  'whats-in-margarine': 'ingredients',
  'why-choose-margarine': 'benefits',
  'margarine-for-the-planet': 'planet',
  'margarine-for-professionals': 'professionals',
  'margarine-mythbusters': 'mythbusters',
};

/** The export's hrefs are filenames; map them onto real routes. */
const HREFS = {
  'Home.html': '/',
  'WhatsInMargarine.html': '/ingredients',
  'WhyChoose.html': '/benefits',
  'Planet.html': '/planet',
  'Professionals.html': '/professionals',
  'Mythbusters.html': '/mythbusters',
};

/* Glossary anchors, assigned once here and then fixed. Deliberately NOT
   derived from the term text: if they were, editing a term's wording in Decap
   would silently break every /glossary#<slug> link pointing at the old one. */
const GLOSSARY_SLUGS = {
  'ALA — Alpha-linolenic acid': 'ala',
  Cholesterol: 'cholesterol',
  Emulsifier: 'emulsifier',
  Fractionation: 'fractionation',
  Interesterification: 'interesterification',
  'LDL cholesterol': 'ldl-cholesterol',
  NOVA: 'nova',
  'Plant sterols & stanols': 'plant-sterols-and-stanols',
  RSPO: 'rspo',
  'Trans fatty acids (TFA)': 'trans-fatty-acids',
};

/* ---------------------------------------------------------------------------
   Text -> markdown.

   The export's copy is plain text held together by \n\n and rendered with
   white-space: pre-line. Blank-line-separated paragraphs are already valid
   markdown, so the only real conversion is the bullet list on the Planet page.
   Checked across all 51 blocks: no other markdown-significant characters
   appear, so nothing needs escaping.
--------------------------------------------------------------------------- */
const toMarkdown = (text) =>
  text
    .split('\n')
    .map((line) => (line.startsWith('• ') ? `- ${line.slice(2)}` : line))
    .join('\n')
    .trim();

/** Fields that hold prose, per component. Everything else stays plain text. */
const MARKDOWN_FIELDS = {
  Hero: ['body'],
  Prose: ['body'],
  MediaText: ['body'],
  BoxGrid: ['intro'],
  AudienceChooser: ['intro', 'bodyA', 'bodyB'],
};
/** Components whose `items` array carries a markdown `body` per item. */
const MARKDOWN_ITEM_FIELDS = ['BoxGrid', 'Carousel'];

function convertBlock(block) {
  const props = { ...block.props };
  for (const field of MARKDOWN_FIELDS[block.component] ?? []) {
    if (typeof props[field] === 'string') props[field] = toMarkdown(props[field]);
  }
  if (MARKDOWN_ITEM_FIELDS.includes(block.component) && Array.isArray(props.items)) {
    props.items = props.items.map((i) => ({ ...i, body: toMarkdown(i.body) }));
  }
  /* AudienceChooser keeps only its labels and the anchors they jump to. The
     export folded both audience sections' copy into bodyA/bodyB; those sections
     are restored to their wireframe positions below instead. */
  if (block.component === 'AudienceChooser') {
    return {
      component: 'AudienceChooser',
      props: {
        intro: toMarkdown(props.intro),
        labelA: props.labelA,
        anchorA: ANCHOR_FOOD_INGREDIENT,
        labelB: props.labelB,
        anchorB: ANCHOR_PROFESSIONAL_KITCHENS,
      },
    };
  }

  if (block.component === 'CTANext' && HREFS[props.href]) {
    props.href = HREFS[props.href];
  }

  /* Stats splits into two block types so Decap can show each variant's fields
     on their own; `variant` is then redundant with the component name.
     See deviation 14. */
  if (block.component === 'Stats') {
    const { variant, ...rest } = props;
    return { component: variant === 'table' ? 'StatsTable' : 'StatsTiles', props: rest };
  }

  return { component: block.component, props };
}

/** First sentence of the hero copy, as a starting meta description. */
const firstSentence = (text) => (text.trim().match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? '').trim();

/* ---------------------------------------------------------------------------
   New copy introduced by this build.

   None of it comes from the export. It exists because the Glossary page was
   added after the design was handed over. Flagged in docs/open-questions.md
   as needing client sign-off.
--------------------------------------------------------------------------- */
const NEW_COPY = {
  glossaryNavLabel: 'Glossary',
  glossaryTitle: 'Glossary',
  glossaryIntro:
    'The words that come up when people talk about margarine — what they mean, in plain language.',
  mythbustersCalloutEyebrow: 'Terms Worth Knowing',
  mythbustersCalloutBody:
    'The terms that come up throughout this site — from ALA to trans fatty acids — are explained in the [glossary](/glossary).',
  mythbustersCtaLabel: 'Glossary',
  footerBlurb: 'IMACE is the European Margarine Association.',
  footerLegal: [
    { label: 'Privacy statement', href: 'https://www.imace.org/' },
    { label: 'Legal notice', href: 'https://www.imace.org/' },
  ],
};

/* ------------------------------------------------------------------ build */

const pages = [];
const glossaryEntries = [];
let outboundCta = null; // the "Visit IMACE.org" band, moved to the glossary page

source.pages.forEach((page, index) => {
  const route = ROUTES[page.id];
  if (route === undefined) throw new Error(`No route mapped for page id "${page.id}"`);

  const blocks = [];
  for (const block of page.blocks) {
    // Nav is site chrome, not page content.
    if (block.component === 'Nav') continue;

    // The Mythbusters glossary carousel becomes the glossary collection.
    if (page.id === 'margarine-mythbusters' && block.component === 'Carousel'
        && block.props.eyebrow === 'Glossary') {
      for (const item of block.props.items) {
        const slug = GLOSSARY_SLUGS[item.title];
        if (!slug) throw new Error(`No glossary slug mapped for term "${item.title}"`);
        glossaryEntries.push({ term: item.title, slug, definition: toMarkdown(item.body) });
      }
      blocks.push({
        component: 'Prose',
        props: {
          variant: 'callout',
          tone: 'cream',
          eyebrow: NEW_COPY.mythbustersCalloutEyebrow,
          body: NEW_COPY.mythbustersCalloutBody,
        },
      });
      continue;
    }

    // Mythbusters' outbound CTA moves to the glossary page, which now ends
    // the sequence; Mythbusters points at the glossary instead.
    if (page.id === 'margarine-mythbusters' && block.component === 'CTANext') {
      outboundCta = convertBlock(block).props;
      blocks.push({
        component: 'CTANext',
        props: { sub: 'Next page', label: NEW_COPY.mythbustersCtaLabel, href: '/glossary' },
      });
      continue;
    }

    blocks.push(convertBlock(block));

    /* Restore the two sections the export collapsed into AudienceChooser
       panels, at the positions the wireframe puts them: the food-ingredient
       section immediately after the chooser, and the professional-kitchens
       section further down, after "Want to Work With Us?" and before the
       Chef's Note quote. */
    if (page.id === 'margarine-for-professionals') {
      if (block.component === 'AudienceChooser') {
        blocks.push(
          ...restoredSection(corrections.foodIngredient, ANCHOR_FOOD_INGREDIENT, 'paper')
        );
      }
      if (block.component === 'Prose' && block.props.eyebrow === 'Want to Work With Us?') {
        blocks.push(
          ...restoredSection(
            corrections.professionalKitchens,
            ANCHOR_PROFESSIONAL_KITCHENS,
            'sage'
          )
        );
      }
    }
  }

  const heroBody = page.blocks.find((b) => b.component === 'Hero')?.props.body ?? '';
  pages.push({
    file: route === '' ? 'home' : route,
    data: {
      title: page.title,
      route,
      order: index,
      description: firstSentence(heroBody),
      blocks,
    },
  });
});

/* The glossary page: a normal ordered-block page, with GlossaryList standing in
   for the entries so the layout stays data-driven like every other page.

   Deliberately has NO Hero. Every other page opens with a full-bleed 88vh photo
   band, but the glossary is a reference page — you arrive at it from a
   /glossary#<slug> link wanting one definition, and a screen-height header
   before the list is exactly what makes a glossary unscannable. GlossaryList
   carries the page heading and intro instead. */
pages.push({
  file: 'glossary',
  data: {
    title: NEW_COPY.glossaryTitle,
    route: 'glossary',
    order: source.pages.length,
    description: NEW_COPY.glossaryIntro,
    blocks: [
      {
        component: 'GlossaryList',
        props: { heading: NEW_COPY.glossaryTitle, intro: NEW_COPY.glossaryIntro },
      },
      { component: 'CTANext', props: outboundCta },
    ],
  },
});

/* Site chrome. Every string a component would otherwise hardcode lives here, so
   adding a language later is a routing change rather than a content audit.
   The nav's link list is NOT stored here — it is derived from the pages
   collection's title/route/order, so there is one source of truth. */
const site = {
  nav: {
    openLabel: 'Open site menu',
    closeLabel: 'Close menu',
    footline: 'Margarine — an IMACE site',
  },
  hero: {
    wordmark: 'Margarine',
    scrollCue: 'Scroll',
    photoPrefix: 'Photo —',
  },
  carousel: {
    previousLabel: 'Previous',
    nextLabel: 'Next',
  },
  audienceChooser: {
    question: 'Are you…?',
  },
  a11y: {
    skipToContent: 'Skip to content',
  },
  footer: {
    identity: 'IMACE',
    blurb: NEW_COPY.footerBlurb,
    pagesHeading: 'Pages',
    legalHeading: 'Legal',
    legal: NEW_COPY.footerLegal,
    copyright: '© {year} IMACE',
  },
};

/* ------------------------------------------------------------------ write */

let written = 0;
let skipped = 0;

function write(path, contents) {
  const full = join(root, path);
  if (existsSync(full) && !force) {
    skipped++;
    return;
  }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents);
  written++;
}

for (const page of pages) {
  write(`src/content/pages/${page.file}.json`, JSON.stringify(page.data, null, 2) + '\n');
}

for (const entry of glossaryEntries) {
  const frontmatter = [
    '---',
    `term: ${JSON.stringify(entry.term)}`,
    `slug: ${JSON.stringify(entry.slug)}`,
    '---',
    '',
    entry.definition,
    '',
  ].join('\n');
  write(`src/content/glossary/${entry.slug}.md`, frontmatter);
}

write('src/content/site.json', JSON.stringify(site, null, 2) + '\n');

console.log(
  `seed: ${written} written, ${skipped} skipped${force ? '' : ' (use --force to overwrite)'}\n` +
    `      ${pages.length} pages, ${glossaryEntries.length} glossary entries`
);
