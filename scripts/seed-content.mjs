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
import { deepFix } from './copy-fixes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const force = process.argv.includes('--force');

/* deepFix is the whole of the difference between the client's document and the
   site: two missing spaces and two typographic conventions. See copy-fixes.mjs. */
const wireframe = deepFix(JSON.parse(readFileSync(join(here, 'wireframe-content.json'), 'utf8')));

/* The designer's kickers, list titles and stat tiles — the only text on the
   site that is not the client's copy. See scripts/design-extras.json. */
const design = JSON.parse(readFileSync(join(here, 'design-extras.json'), 'utf8'));
const designLabels = design.labels;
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

/* Folded lists the design export presents as a scroll-snap row rather than a
   grid. A layout choice, not a content one: the items are identical either way,
   and the wireframe says nothing about how they are arranged. */
const AS_CAROUSEL = new Set([
  'ingredients:3',   // the five core oils
]);

/* Sections the wireframe asks to be treated "like the opening of the site but
   on the same page" (para 463) — a full band with a photograph behind it,
   mid-page. The heading is an h2: the page's h1 is its own opening. */
const AS_HERO = new Set([
  'professionals:8', // Margarine in Professional Kitchens
]);

const ANCHORS = {
  'professionals:1': 'margarine-as-a-food-ingredient',
  'professionals:8': 'margarine-in-professional-kitchens',
};

/* Macro-categories: a box whose title heads the boxes that follow it rather
   than standing beside them. The number is how many of the following items
   belong inside it. Listed explicitly — nothing in the text marks them. */
const NESTED = {
  'benefits:2': { 'The four types of fat': 4, 'The essential fats': 2 },
};

/* A citation the client typed into the middle of a box instead of on a
   "Sources:" line. It reads as a footnote and is moved to where the other
   footnotes are — still on the same section, still verbatim. */
const CITATION_IN_BODY = /^Murray Skeaff C\. Ruminant TFA/;

/* An item that is nothing but a link. There is one, under the vitamins: a bare
   URL with no sentence around it, which is a source, not a box. */
const BARE_URL = /^https?:\/\/\S+$/;

/* An item that is a pointer belonging to the box before it — "For more
   information visit www.rspo.org" after the RSPO box. Rendering it as its own
   box leaves a near-empty tile between two full ones. */
const TRAILING_NOTE = /^for more information visit\b/i;

/**
 * Pulls the strays out of a section before it becomes blocks: citations and
 * bare URLs move to the section's sources, pointers fold into the box above
 * them, and macro-categories take their members inside.
 */
function tidy(key, sec) {
  const sources = [...sec.sources];
  const body = sec.body.filter((line) => {
    if (!CITATION_IN_BODY.test(line)) return true;
    sources.push(line);
    return false;
  });

  const list = [];
  for (const item of sec.items) {
    const kept = item.body.filter((line) => {
      if (!CITATION_IN_BODY.test(line)) return true;
      sources.push(line);
      return false;
    });
    if (BARE_URL.test(item.title) && !kept.length) { sources.push(item.title); continue; }
    if (TRAILING_NOTE.test(item.title) && !kept.length && (list.length || body.length)) {
      /* Before the first box, it belongs to the copy that opens the section —
         which, in a folded section, is the box the heading becomes. */
      (list.length ? list[list.length - 1].body : body).push(item.title);
      continue;
    }
    list.push({ ...item, body: kept });
  }

  const nest = NESTED[key];
  const items = [];
  for (let i = 0; i < list.length; i++) {
    const take = nest?.[list[i].title];
    if (!take) { items.push(list[i]); continue; }
    items.push({ ...list[i], items: list.slice(i + 1, i + 1 + take) });
    i += take;
  }

  return { ...sec, body, items, sources };
}

/* ------------------------------------------------------------- conversion */

/**
 * A paragraph that opens with one of the client's bold lead-ins, where the
 * sentence after it starts afresh: "**1. Hydrogenation**This process adds…".
 * The lead-in is a sub-heading and becomes one.
 *
 * The capital is what decides it. "**Full hydrogenation** converts nearly all
 * of the oil's bonds" is the same bold run doing a different job — the subject
 * of the sentence, not a title over it — and promoting that would leave a
 * heading followed by a sentence fragment. It stays bold, inline.
 */
const LEAD_IN = /^\*\*([^*]+)\*\*\s*(?=[A-Z“"(])/;

/**
 * The wireframe's copy is plain text. Two conversions, both minimal:
 * bullet characters become real list markup, and anything else markdown would
 * read as a list marker is escaped so it renders as the client wrote it —
 * "1. Hydrogenation" must stay "1. Hydrogenation", not become a list item that
 * drops the number from the text.
 *
 * `level` is the heading depth a promoted lead-in takes, so a sub-heading
 * inside a box sits below the box's own title rather than beside it.
 */
const md = (lines, level = 3) =>
  (Array.isArray(lines) ? lines : [lines])
    .map((line) => line.replace(LEAD_IN, (_, lead) => `${'#'.repeat(level)} ${lead}\n\n`))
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

/** The designer's title over a grid or carousel of the client's items. */
const headingOf = (key) => (design.headings[key] ? { heading: design.headings[key] } : {});

/**
 * A stat sentence split into the figure and the words around it, so it can be
 * set as a big number without altering it: "Less than ⅓ of the carbon
 * footprint." renders as "Less than ⅓" above "of the carbon footprint." and
 * still reads as the one sentence the client wrote.
 */
const asTile = (sentence) => {
  /* The client set the figure in bold, which says exactly where to split. */
  const bold = sentence.match(/^\*\*([^*]+)\*\*\s*(.*)$/s);
  if (bold) return { value: bold[1].trim(), label: bold[2].trim() };
  const m = sentence.match(/^(.*?(?:[¼½⅓⅔¾]|\d+\/\d+|\d[\d.,–—-]*\s?%?))\s+(.*)$/);
  return m ? { value: m[1].trim(), label: m[2].trim() } : { value: sentence, label: '' };
};

const items = (list, level = 4) =>
  list.map((i) => ({
    title: i.title,
    body: md(i.body, level),
    ...(i.items ? { items: items(i.items, level + 1) } : {}),
  }));

/* Prose cards are a panel on an ecru band, not a band themselves, so they keep
   their own two-colour alternation. Every full-width band is coloured later, by
   paintBands. */
let cardFlip = 0;
const nextCardTone = () => (cardFlip++ % 2 === 0 ? 'paper' : 'sage');

function sectionToBlocks(pageId, index, raw, carried = null) {
  const key = `${pageId}:${index}`;
  const anchor = ANCHORS[key];
  let sec = tidy(key, raw);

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
  /* Where it cannot be promoted, a kicker that the heading already contains is
     dropped rather than printed twice — "Our Commitment" above "Sustainable
     Sourcing: Our Commitment to the Planet". The heading is the client's copy
     and stays; the kicker is the designer's and can go. */
  if (label && heading && heading.toLowerCase().includes(label.toLowerCase())) label = null;
  sec = { ...sec, heading, body };
  const eyebrow = label ? { eyebrow: label } : {};
  const withAnchor = (block) => (anchor ? { anchor, ...block } : block);
  const grid = (extra = {}) => ({
    component: 'BoxGrid',
    props: { ...extra, items: items(sec.items), ...sourcesOf(sec) },
  });

  /* A band of its own, like the top of a page. */
  if (AS_HERO.has(key)) {
    return [withAnchor({
      component: 'Hero',
      props: {
        level: 2,
        ...eyebrow,
        headline: sec.heading ?? '',
        body: bodyOf(sec),
        ...(sec.photo ? { photoLabel: sec.photo } : {}),
      },
    })];
  }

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

    /* The home page's quick links to the other pages. Each card describes a
       page, so each card goes to it — in document order, which is the order the
       client wrote them and the order of the pages themselves. */
    case 'carousel': {
      const cards = items([{ title: sec.heading, body: sec.body }, ...sec.items]);
      const routes = PAGES.slice(1).map((page) => `/${page.route}`);
      if (cards.length !== routes.length) {
        throw new Error(`${key}: ${cards.length} quick links for ${routes.length} pages`);
      }
      return [{
        component: 'Carousel',
        props: {
          ...eyebrow,
          ...headingOf(key),
          items: cards.map((card, n) => ({ ...card, href: routes[n] })),
        },
      }];
    }

    case 'card': {
      const blocks = [withAnchor({
        component: 'Prose',
        props: {
          variant: 'card',
          tone: nextCardTone(),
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
      /* A short line carrying a figure: a fraction (written as digits, see
         copy-fixes.mjs) or a percentage. */
      const isStat = (line) => line.length < 60 && /[¼½⅓⅔¾]|\d\s?%|\d\/\d/.test(line);
      const stats = sec.body.filter(isStat);
      const prose = sec.body.filter((l) => !isStat(l));
      const blocks = [];
      if (sec.heading || prose.length) {
        blocks.push(withAnchor({
          component: 'Prose',
          props: {
            variant: 'section',
            tone: 'paper',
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

  /* Everything else: a prose section, and a grid when it has sub-sections.

     A section that has both is one band, not two. Its heading and intro are the
     grid's own heading and intro, so the words and the boxes they introduce
     share a background — rather than the heading sitting on one stripe while
     its own list starts another, which is what the export does and what makes
     "Margarine packaging formats" look unrelated to the formats beneath it.

     The exception is a section carrying the designer's stat tiles, which go
     between the copy and the boxes and split the band anyway. */
  const folded = FOLD_HEADING_INTO_ITEMS.has(key);
  const list = folded ? [{ title: sec.heading, body: sec.body }, ...sec.items] : sec.items;
  const tiles = design.tiles[key];
  const merged = list.length > 0 && !folded && !tiles && !AS_CAROUSEL.has(key);

  const blocks = [];
  if ((sec.heading || sec.body.length) && !folded && !merged) {
    blocks.push(withAnchor({
      component: 'Prose',
      props: {
        variant: 'section',
        tone: 'paper',
        ...eyebrow,
        ...(sec.heading ? { heading: sec.heading } : {}),
        body: bodyOf(sec),
        ...(list.length ? {} : sourcesOf(sec)),
      },
    }));
  }

  /* The designer's big-number tiles sit beside the copy, never instead of it:
     the figures are quoted out of a sentence that stays exactly where the
     client put it, in the section above or in the list below. */
  if (tiles) blocks.push({ component: 'StatsTiles', props: { tiles } });

  if (list.length) {
    const head = merged
      ? { ...eyebrow, ...(sec.heading ? { heading: sec.heading } : {}), ...(sec.body.length ? { intro: bodyOf(sec) } : {}) }
      : { ...(folded ? eyebrow : {}), ...headingOf(key), ...carried };
    let g;
    if (AS_CAROUSEL.has(key)) {
      /* Carousel has no room for a citation footnote. Nothing routed here has
         one, and this is what stops a future re-route from dropping it. */
      if (sec.sources.length) throw new Error(`${key} has sources and cannot be a Carousel`);
      g = { component: 'Carousel', props: { ...head, items: items(list) } };
    } else {
      g = grid(head);
      g.props.items = items(list);
    }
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

/* ---------------------------------------------------------------- banding */

/* The background each block paints, for the blocks that do not choose one. */
const FIXED_BAND = {
  Hero: 'dark', /* only without a photograph — see bandOf */
  MediaText: 'paper', Carousel: 'sage', Quote: 'dark',
  StatsTable: 'paper', StatsTiles: 'paper', AudienceChooser: 'sage',
  CTANext: 'dark', GlossaryList: 'paper',
};

const tunable = (b) =>
  b.component === 'BoxGrid' || (b.component === 'Prose' && b.props.variant === 'section');

const bandOf = (b) =>
  b.component === 'Prose'
    ? (b.props.variant === 'section' ? b.props.tone : 'cream') /* card and callout sit on ecru */
    : b.component === 'BoxGrid'
      ? b.props.tone
      : /* A photograph is its own kind of ground: it never seams against a flat
           band, however dark the scrim over it is. */
        b.component === 'Hero' && (b.props.photoLabel || b.props.photoSrc)
        ? 'photo'
        : FIXED_BAND[b.component];

/**
 * Colours the bands that carry a tone, walking the page top to bottom and
 * never repeating the band above or running into the fixed band below. Doing it
 * here rather than as each block is built is what makes it reliable: a block
 * cannot know what ends up next to it until the page is assembled.
 */
function paintBands(blocks) {
  const CYCLE = ['paper', 'sage', 'cream'];
  let cursor = 0;
  blocks.forEach((block, i) => {
    if (!tunable(block)) return;
    const above = i > 0 ? bandOf(blocks[i - 1]) : null;
    const below = blocks[i + 1] && !tunable(blocks[i + 1]) ? bandOf(blocks[i + 1]) : null;
    for (let k = 0; k < CYCLE.length; k++) {
      const tone = CYCLE[(cursor + k) % CYCLE.length];
      if (tone !== above && tone !== below) {
        block.props.tone = tone;
        cursor = (cursor + k + 1) % CYCLE.length;
        return;
      }
    }
  });

  /* The point of the exercise: two bands of the same colour in a row read as
     one band with a gap in it, which is what made /planet's packaging formats
     look like a layout accident. */
  blocks.forEach((block, i) => {
    if (i > 0 && bandOf(block) && bandOf(block) === bandOf(blocks[i - 1])) {
      throw new Error(`Two ${bandOf(block)} bands in a row: ${blocks[i - 1].component} then ${block.component}`);
    }
  });
}

/* ------------------------------------------------------------------ build */

const firstSentence = (t) => (t.trim().match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? '').trim();

const pages = [];
const glossaryEntries = [];

for (const page of PAGES) {
  const secs = wireframe.pages.find((p) => p.id === page.id).sections;
  const blocks = [];
  cardFlip = 0;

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

  /* A section that is only a heading and an intro, standing immediately before
     a folded list, is that list's heading — the designer's "Scroll down to…"
     marker put a break between them, but "Margarine packaging formats" and the
     formats themselves are one section, and rendering them as two bands shows a
     seam between a title and its own contents. */
  let carried = null;

  for (let i = 1; i < secs.length; i++) {
    const key = `${page.id}:${i}`;
    if (key === 'benefits:8') {
      /* The table's own citation, which the wireframe prints directly beneath
         it. It captions the table rather than starting a paragraph of its own. */
      const src = secs[i].items.flatMap((it) => it.body).filter((b) => CITATION_IN_BODY.test(b));
      blocks.push({ ...COMPARISON_TABLE, props: { ...COMPARISON_TABLE.props, ...(src.length ? { sources: src } : {}) } });
      continue;
    }
    if (key === 'mythbusters:19') {
      for (const item of secs[i].items) {
        glossaryEntries.push({ term: item.title, definition: md(item.body) });
      }
      continue;
    }
    const sec = secs[i];
    if (
      !carried &&
      sec.render === 'section' &&
      sec.heading &&
      !sec.items.length &&
      !sec.photo &&
      FOLD_HEADING_INTO_ITEMS.has(`${page.id}:${i + 1}`)
    ) {
      carried = {
        ...(designLabels[key] ? { eyebrow: designLabels[key] } : {}),
        heading: sec.heading,
        ...(sec.body.length ? { intro: md(sec.body) } : {}),
      };
      continue;
    }

    blocks.push(...sectionToBlocks(page.id, i, sec, carried));
    carried = null;
  }

  blocks.push({ component: 'CTANext', props: { sub: 'Next page', ...page.next } });
  paintBands(blocks);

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
      /* A title band, with no photograph: the Glossary was added after the
         design was handed over and has no photo direction of its own. */
      { component: 'Hero', props: { headline: glossarySection.heading, body: md(glossarySection.body) } },
      { component: 'GlossaryList' },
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
  quote: { openingMark: '“' },
  a11y: { skipToContent: 'Skip to content' },
  llms: {
    title: 'Margarine — an IMACE site',
    summary:
      'Plain-language information about margarine: what it is made of, how it is made, ' +
      'what it contributes to a healthy diet, its environmental footprint, and how it is ' +
      'used in professional kitchens. Published by IMACE, the European Margarine Association.',
    pagesHeading: 'Pages',
    glossaryHeading: 'Glossary',
  },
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
