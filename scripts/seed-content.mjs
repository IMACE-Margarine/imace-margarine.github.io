#!/usr/bin/env node
/**
 * Seeds src/content/ from the client's wireframe.
 *
 *   pnpm seed          # writes any files that don't exist yet
 *   pnpm seed --force  # overwrites existing files
 *
 * The wireframe text IS the final copy. Every customer-facing paragraph in
 * requirements/MARGARINE - WIREFRAMES.docx must appear on the site verbatim:
 * nothing cut, nothing summarised. `pnpm verify:copy` asserts exactly that.
 *
 * Content comes from scripts/wireframe-content.json (produced by
 * scripts/extract-wireframe.mjs and checked in, so seeding is reproducible
 * without the 11 MB source document). The design export's content.json is no
 * longer a content source: it was a condensed draft carrying about half the
 * copy, and rebuilding from the wireframe is what this replaces.
 *
 * After the first run src/content/ is the source of truth — this script is not
 * part of the build, and without --force it will not clobber Decap edits.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const force = process.argv.includes('--force');

const wireframe = JSON.parse(readFileSync(join(here, 'wireframe-content.json'), 'utf8'));

/* The designer's section kickers — the only text on the site that is not the
   client's copy. See scripts/design-labels.json. */
const designLabels = JSON.parse(readFileSync(join(here, 'design-labels.json'), 'utf8')).labels;
const section = (pageId, i) => wireframe.pages.find((p) => p.id === pageId).sections[i];

/* --------------------------------------------------------------- the pages */

const PAGES = [
  { id: 'home',          title: 'Home',                        route: '',              next: { label: "What's in Margarine",        href: '/ingredients' } },
  { id: 'ingredients',   title: "What's in Margarine",         route: 'ingredients',   next: { label: 'Why Choose Margarine',       href: '/benefits' } },
  { id: 'benefits',      title: 'Why Choose Margarine',        route: 'benefits',      next: { label: 'Margarine for the Planet',   href: '/planet' } },
  { id: 'planet',        title: 'Margarine for the Planet',    route: 'planet',        next: { label: 'Margarine for Professionals', href: '/professionals' } },
  { id: 'professionals', title: 'Margarine for Professionals', route: 'professionals', next: { label: 'Margarine Mythbusters',      href: '/mythbusters' } },
  { id: 'mythbusters',   title: 'Margarine Mythbusters',       route: 'mythbusters',   next: { label: 'Glossary',                   href: '/glossary' } },
];

/* Sections whose heading is really the first item of a list, not a section
   title — "Plant oils" heading a grid of the other nine ingredients, and so on.
   Listed explicitly: no rule separates these from a genuine heading with an
   intro without getting several of them wrong. */
const FOLD_HEADING_INTO_ITEMS = new Set([
  'ingredients:1',   // the ten things in every tub
  'ingredients:3',   // the five core oils
  'benefits:5',      // vitamins A, D and E
  'planet:5',        // sustainable sourcing certifications
  'planet:9',        // packaging formats
  'planet:10',       // reducing waste
  'professionals:3', // what makes industrial margarine work
  'professionals:9', // margarine in professional kitchens
  'professionals:12',// functional advantages
]);

const ANCHORS = {
  'professionals:1': 'margarine-as-a-food-ingredient',
  'professionals:8': 'margarine-in-professional-kitchens',
};

/* ------------------------------------------------------------- conversion */

/**
 * The wireframe's copy is plain text. Two conversions, both minimal:
 * bullet characters become real list markup, and anything else markdown would
 * read as a list marker is escaped so it renders as the client wrote it —
 * "1. Hydrogenation" must stay "1. Hydrogenation", not become a list item that
 * drops the number from the text.
 */
const md = (lines) =>
  (Array.isArray(lines) ? lines : [lines])
    .join('\n\n')
    .split('\n')
    .map((l) =>
      l.startsWith('• ')
        ? `- ${l.slice(2)}`
        : l.replace(/^(\s*)(\d+)\.(\s)/, '$1$2\\.$3').replace(/^(\s*)([*+-])(\s)/, '$1\\$2$3')
    )
    .join('\n')
    .trim();

const bodyOf = (sec) => md(sec.body);

/** Citations render as a quiet footnote under the section, not as body copy. */
const sourcesOf = (sec) => (sec.sources.length ? { sources: sec.sources } : {});

/**
 * A stat sentence split into the figure and the words around it, so it can be
 * set as a big number without altering it: "Less than ⅓ of the carbon
 * footprint." renders as "Less than ⅓" above "of the carbon footprint." and
 * still reads as the one sentence the client wrote.
 */
const asTile = (sentence) => {
  const m = sentence.match(/^(.*?(?:[¼½⅓⅔¾]|\d[\d.,–—-]*\s?%?))\s+(.*)$/);
  return m ? { value: m[1].trim(), label: m[2].trim() } : { value: sentence, label: '' };
};

const items = (list) => list.map((i) => ({ title: i.title, body: md(i.body) }));

let toneFlip = 0;
const nextTone = () => (toneFlip++ % 2 === 0 ? 'paper' : 'sage');

function sectionToBlocks(pageId, index, sec) {
  const key = `${pageId}:${index}`;
  const anchor = ANCHORS[key];

  /* A designer's kicker above the heading. Where it repeats the section's own
     heading, promote the first body sentence to the heading rather than
     printing the same words twice — which is what the design export did. */
  let label = designLabels[key];
  let { heading, body } = { heading: sec.heading, body: sec.body };
  if (label && heading && label.toLowerCase() === heading.toLowerCase() && body.length > 1) {
    /* Use the client's wording for the kicker, not the designer's recapitalised
       copy of it: the heading has to survive verbatim, and it now lives here. */
    label = heading;
    heading = body[0];
    body = body.slice(1);
  }
  sec = { ...sec, heading, body };
  const eyebrow = label ? { eyebrow: label } : {};
  const withAnchor = (block) => (anchor ? { anchor, ...block } : block);
  const grid = (extra = {}) => ({
    component: 'BoxGrid',
    props: { ...extra, items: items(sec.items), ...sourcesOf(sec) },
  });

  /* A photo direction wins over the prose layouts: it reaches the page as the
     caption naming the shot the placeholder stands in for, which only the
     text-beside-photo component renders. */
  if (sec.photo && (sec.render === 'section' || sec.render === 'card')) {
    const blocks = [withAnchor({
      component: 'MediaText',
      props: { ...eyebrow, heading: sec.heading ?? '', body: bodyOf(sec), photoLabel: sec.photo, ...sourcesOf(sec) },
    })];
    if (sec.items.length) blocks.push(grid());
    return blocks;
  }

  switch (sec.render) {
    /* A testimonial the client has not yet cleared for publication. */
    case 'quote-pending':
      return [{
        component: 'Quote',
        props: { quote: sec.heading, attribution: 'Quote to be confirmed', pending: true },
      }];

    /* Pull quotes: the quote itself, then its attribution. */
    case 'quote': {
      const lines = [...sec.body, ...sec.items.map((i) => i.title)];
      return [{ component: 'Quote', props: { quote: lines[0], attribution: lines[1] ?? '' } }];
    }

    case 'callout':
      return [{
        component: 'Prose',
        props: { variant: 'callout', tone: 'cream', eyebrow: sec.calloutTitle, body: bodyOf(sec), ...sourcesOf(sec) },
      }];

    /* The home page's history timeline. */
    case 'timeline':
      return [{
        component: 'MediaText',
        props: {
          ...eyebrow,
          heading: sec.heading,
          body: md(sec.body),
          timelineItems: sec.items.map((i) => ({ year: i.title, text: md(i.body) })),
          ...sourcesOf(sec),
        },
      }];

    /* The home page's quick links to the other pages. */
    case 'carousel':
      return [{
        component: 'Carousel',
        props: { ...eyebrow, items: items([{ title: sec.heading, body: sec.body }, ...sec.items]) },
      }];

    case 'card': {
      const blocks = [withAnchor({
        component: 'Prose',
        props: {
          variant: 'card',
          tone: nextTone(),
          ...eyebrow,
          ...(sec.heading ? { heading: sec.heading } : {}),
          body: bodyOf(sec),
          ...sourcesOf(sec),
        },
      })];
      if (sec.items.length) blocks.push(grid());
      return blocks;
    }

    /* "[I will use design elements to make these stats stand out]" — the short
       comparison sentences become big-number tiles. */
    case 'stats': {
      const isStat = (line) => line.length < 60 && /[¼½⅓⅔¾]|\d\s?%/.test(line);
      const stats = sec.body.filter(isStat);
      const prose = sec.body.filter((l) => !isStat(l));
      const blocks = [];
      if (sec.heading || prose.length) {
        blocks.push(withAnchor({
          component: 'Prose',
          props: {
            variant: 'section',
            tone: nextTone(),
            ...eyebrow,
            ...(sec.heading ? { heading: sec.heading } : {}),
            body: md(prose),
          },
        }));
      }
      if (stats.length) blocks.push({ component: 'StatsTiles', props: { tiles: stats.map(asTile), ...sourcesOf(sec) } });
      if (sec.items.length) blocks.push(grid());
      return blocks;
    }

    default:
      break;
  }

  /* Everything else: a prose section, plus a grid when it has sub-sections. */
  const folded = FOLD_HEADING_INTO_ITEMS.has(key);
  const list = folded ? [{ title: sec.heading, body: sec.body }, ...sec.items] : sec.items;

  const blocks = [];
  if (!folded && (sec.heading || sec.body.length)) {
    blocks.push(withAnchor({
      component: 'Prose',
      props: {
        variant: 'section',
        tone: nextTone(),
        ...eyebrow,
        ...(sec.heading ? { heading: sec.heading } : {}),
        body: bodyOf(sec),
        ...(list.length ? {} : sourcesOf(sec)),
      },
    }));
  }
  if (list.length) {
    const g = grid(folded ? eyebrow : {});
    g.props.items = items(list);
    blocks.push(blocks.length ? g : withAnchor(g));
  }
  return blocks;
}

/* The butter-vs-margarine comparison is a Word table, which flattens into a run
   of cells when the document is read as paragraphs. Transcribed here. */
const COMPARISON_TABLE = {
  component: 'StatsTable',
  props: {
    colA: 'Butter',
    colB: 'Margarine',
    rows: [
      { label: 'Saturated Fat', a: '~63% of total fat', b: '30% and less in modern soft tub margarine.' },
      { label: 'Cholesterol', a: 'present in butter', b: 'absent in margarine (plant-based)' },
      { label: 'Trans Fat', a: 'between 2.6 % to 6.8 % of total fatty acids in butter, varying with season and country of origin.', b: 'effectively zero in modern European margarine' },
      { label: 'Vitamin A & D', a: 'present in butter naturally but at more variable levels.', b: 'rich in margarines due to fortification' },
    ],
  },
};

/* ------------------------------------------------------------------ build */

const firstSentence = (t) => (t.trim().match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? '').trim();

const pages = [];
const glossaryEntries = [];

for (const page of PAGES) {
  const secs = wireframe.pages.find((p) => p.id === page.id).sections;
  const blocks = [];
  toneFlip = 0;

  /* Hero. Professionals opens with the "Are you?" buttons, so its hero copy
     sits after them in the same section. */
  const hero = secs[0];
  if (page.id === 'professionals') {
    blocks.push({
      component: 'Hero',
      props: { headline: hero.items[0].title, body: md(hero.items[0].body), photoLabel: hero.photo },
    });
    blocks.push({
      component: 'AudienceChooser',
      props: {
        labelA: hero.heading,
        anchorA: ANCHORS['professionals:1'],
        labelB: hero.body[0],
        anchorB: ANCHORS['professionals:8'],
      },
    });
  } else {
    blocks.push({
      component: 'Hero',
      props: { headline: hero.heading, body: md(hero.body), photoLabel: hero.photo },
    });
  }

  for (let i = 1; i < secs.length; i++) {
    const key = `${page.id}:${i}`;
    if (key === 'benefits:8') {
      blocks.push(COMPARISON_TABLE);
      /* The table's own source line, which has nowhere to live inside a table. */
      const src = secs[i].items.flatMap((it) => it.body).find((b) => b.startsWith('Murray Skeaff'));
      if (src) blocks.push({ component: 'Prose', props: { variant: 'section', tone: nextTone(), body: md(src) } });
      continue;
    }
    if (key === 'mythbusters:19') {
      for (const item of secs[i].items) {
        glossaryEntries.push({ term: item.title, definition: md(item.body) });
      }
      continue;
    }
    blocks.push(...sectionToBlocks(page.id, i, secs[i]));
  }

  blocks.push({ component: 'CTANext', props: { sub: 'Next page', ...page.next } });

  pages.push({
    file: page.route === '' ? 'home' : page.route,
    data: {
      title: page.title,
      route: page.route,
      order: PAGES.indexOf(page),
      description: firstSentence(blocks[0].props.body ?? ''),
      blocks,
    },
  });
}

/* ------------------------------------------------------------- glossary */

/* Slugs are assigned once and then fixed: deriving them from term text would
   mean editing a term in Decap silently breaks every /glossary#<slug> link
   aimed at the old one. The first ten shipped already. */
const GLOSSARY_SLUGS = {
  'Alpha-linolenic acid (ALA)': 'ala', Cholesterol: 'cholesterol', Emulsifier: 'emulsifier',
  'Essential fatty acids': 'essential-fatty-acids', 'Fat rearrangement (interesterification)': 'interesterification',
  'Fat-soluble vitamins': 'fat-soluble-vitamins', Fractionation: 'fractionation',
  "HDL cholesterol ('good' cholesterol)": 'hdl-cholesterol', Hydrogenation: 'hydrogenation',
  "LDL cholesterol ('bad' cholesterol)": 'ldl-cholesterol', Lecithin: 'lecithin',
  'Linoleic acid (LA)': 'linoleic-acid', Margarine: 'margarine',
  'MUFA (Monounsaturated fatty acids)': 'mufa', NOVA: 'nova',
  'Plant sterols and stanols (phytosterols)': 'plant-sterols-and-stanols',
  'PUFA (Polyunsaturated fatty acids)': 'pufa', 'RSPO (Round Table on Sustainable Palm Oil)': 'rspo',
  'RTRS (Round Table on Responsible Soy)': 'rtrs', 'Saturated fat (SFA)': 'saturated-fat',
  'Seed oils': 'seed-oils', 'Spread / fat spread': 'fat-spread',
  'Trans fatty acids (TFA)': 'trans-fatty-acids', 'Unsaturated fat': 'unsaturated-fat',
  'Vitamin A': 'vitamin-a', 'Vitamin D': 'vitamin-d', 'Vitamin E': 'vitamin-e',
};
const PUBLISHED_SLUGS = ['ala','cholesterol','emulsifier','fractionation','interesterification',
  'ldl-cholesterol','nova','plant-sterols-and-stanols','rspo','trans-fatty-acids'];

for (const entry of glossaryEntries) {
  entry.slug = GLOSSARY_SLUGS[entry.term];
  if (!entry.slug) throw new Error(`No slug mapped for glossary term "${entry.term}"`);
}
for (const slug of PUBLISHED_SLUGS) {
  if (!glossaryEntries.some((e) => e.slug === slug)) {
    throw new Error(`Published anchor "${slug}" is gone — /glossary#${slug} would 404`);
  }
}

const glossarySection = section('mythbusters', 19);
pages.push({
  file: 'glossary',
  data: {
    title: 'Glossary',
    route: 'glossary',
    order: PAGES.length,
    description: glossarySection.body[0] ?? '',
    blocks: [
      { component: 'GlossaryList', props: { heading: glossarySection.heading, intro: md(glossarySection.body) } },
      { component: 'CTANext', props: { sub: 'Stay in the loop', label: 'Visit IMACE.org', href: 'https://www.imace.org' } },
    ],
  },
});

/* --------------------------------------------------------------- site chrome */

const site = {
  nav: { openLabel: 'Open site menu', closeLabel: 'Close menu', footline: 'Margarine — an IMACE site' },
  hero: { wordmark: 'Margarine', scrollCue: 'Scroll', photoPrefix: 'Photo —' },
  carousel: { previousLabel: 'Previous', nextLabel: 'Next' },
  audienceChooser: { question: 'Are you…?' },
  a11y: { skipToContent: 'Skip to content' },
  footer: {
    identity: 'IMACE', blurb: 'IMACE is the European Margarine Association.',
    pagesHeading: 'Pages', legalHeading: 'Legal',
    legal: [
      { label: 'Privacy statement', href: 'https://www.imace.org/' },
      { label: 'Legal notice', href: 'https://www.imace.org/' },
    ],
    copyright: '© {year} IMACE',
  },
};

/* ------------------------------------------------------------------ write */

let written = 0, skipped = 0;
const write = (path, contents) => {
  const full = join(root, path);
  if (existsSync(full) && !force) { skipped++; return; }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents);
  written++;
};

if (force) rmSync(join(root, 'src/content/glossary'), { recursive: true, force: true });

for (const page of pages) write(`src/content/pages/${page.file}.json`, JSON.stringify(page.data, null, 2) + '\n');
for (const e of glossaryEntries) {
  write(`src/content/glossary/${e.slug}.md`,
    ['---', `term: ${JSON.stringify(e.term)}`, `slug: ${JSON.stringify(e.slug)}`, '---', '', e.definition, ''].join('\n'));
}
write('src/content/site.json', JSON.stringify(site, null, 2) + '\n');

console.log(`seed: ${written} written, ${skipped} skipped${force ? '' : ' (use --force to overwrite)'}`);
console.log(`      ${pages.length} pages, ${pages.reduce((n, p) => n + p.data.blocks.length, 0)} blocks, ${glossaryEntries.length} glossary entries`);
