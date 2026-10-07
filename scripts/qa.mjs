#!/usr/bin/env node
/**
 * Build-output QA: the checks a person would otherwise have to remember.
 *
 *   pnpm qa      # after a build
 *
 * Everything here reads dist/, so it tests what a visitor is actually served
 * rather than what the source looks like it will produce. Three groups:
 *
 *   structure  — one h1 per page, no skipped heading levels
 *   names      — every link, button and image can be announced
 *   contrast   — every colour pair in the design system against WCAG AA
 *
 * The contrast group is the one that needs a table rather than a scan: the
 * pairings live in the components as utility classes, and opacity is part of
 * them ("text-ecru/50"), so what reaches the eye is a blend that no stylesheet
 * states outright. Listed below, computed here.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');

const problems = [];
const notes = [];

/* ------------------------------------------------------------------ colour */

const PALETTE = {
  verdigris: '#576238',
  'verdigris-ink': '#2c331d',
  shadow: '#8d844d',
  dandelion: '#ffd95e',
  'gold-deep': '#e8ab2e',
  ecru: '#f0eadc',
  'sage-tint': '#eef1e2',
  paper: '#fffdf8',
  white: '#ffffff',
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** sRGB relative luminance, per WCAG 2.1. */
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Text at less than full opacity is really its blend with the background. */
const blend = (fg, bg, alpha) => {
  const [fr, fg_, fb] = rgb(fg);
  const [br, bg_, bb] = rgb(bg);
  const mix = (f, b) => Math.round(f * alpha + b * (1 - alpha));
  return `#${[mix(fr, br), mix(fg_, bg_), mix(fb, bb)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Every foreground/background pair the site actually renders, with what decides
 * its threshold: `large` is WCAG's ≥24px or ≥18.66px bold and needs 3:1, `ui`
 * is a control or icon under 1.4.11 and needs 3:1, everything else is text and
 * needs 4.5:1.
 *
 * Hand-maintained, and that is the honest limitation here: a new pairing does
 * not add itself. Adding one is the price of a colour choice.
 */
const PAIRS = [
  // Body copy on the three band grounds, at the opacities the components use.
  ['body copy', 'verdigris-ink', 'paper', 0.92],
  ['body copy', 'verdigris-ink', 'sage-tint', 0.92],
  ['body copy', 'verdigris-ink', 'ecru', 0.92],
  ['supporting copy', 'verdigris-ink', 'ecru', 0.9],
  ['glossary definition', 'verdigris-ink', 'paper', 0.9],
  ['source footnote', 'verdigris-ink', 'paper', 0.7],
  ['source footnote', 'verdigris-ink', 'sage-tint', 0.7],
  ['source footnote', 'verdigris-ink', 'ecru', 0.7],
  ['timeline text', 'verdigris-ink', 'paper', 0.9],
  // Dark bands.
  ['footer blurb', 'ecru', 'verdigris-ink', 0.7],
  ['footer link', 'ecru', 'verdigris-ink', 0.8],
  ['footer heading', 'ecru', 'verdigris-ink', 0.6],
  ['footer copyright', 'ecru', 'verdigris-ink', 0.6],
  ['nav footline', 'verdigris-ink', 'sage-tint', 0.7],
  ['carousel arrow', 'verdigris-ink', 'sage-tint', 0.7, 'ui'],
  // The bold grounds: verdigris and dandelion bands, and the cards that sit on them.
  ['body copy', 'ecru', 'verdigris', 0.92],
  ['body copy', 'ecru', 'verdigris-ink', 0.92],
  ['body copy', 'verdigris-ink', 'dandelion', 0.92],
  ['eyebrow', 'ecru', 'verdigris', 1],
  ['audience button', 'verdigris-ink', 'dandelion', 1],
  ['card copy', 'verdigris-ink', 'paper', 0.9],
  ['card copy', 'verdigris-ink', 'sage-tint', 0.9],
  ['source footnote', 'ecru', 'verdigris', 0.9],
  ['source footnote', 'ecru', 'verdigris-ink', 0.7],
  ['source footnote', 'verdigris-ink', 'dandelion', 0.8],
  ['box copy', 'verdigris-ink', 'paper', 0.9],
  ['box copy', 'verdigris-ink', 'sage-tint', 0.9],
  ['tile label', 'ecru', 'verdigris', 0.92],
  ['tile label', 'verdigris-ink', 'dandelion', 0.92],
  ['carousel arrow', 'ecru', 'verdigris', 0.7, 'ui'],
  ['carousel arrow', 'ecru', 'verdigris-ink', 0.7, 'ui'],
  ['heading', 'ecru', 'verdigris', 1, 'large'],
  ['heading', 'ecru', 'verdigris-ink', 1, 'large'],
  ['heading', 'verdigris-ink', 'dandelion', 1, 'large'],
  ['tile figure', 'dandelion', 'verdigris', 1, 'large'],
  ['tile figure', 'verdigris-ink', 'dandelion', 1, 'large'],
  // Large text: headings and figures.
  ['timeline year', 'verdigris', 'paper', 1, 'large'],
  ['heading', 'verdigris-ink', 'paper', 1, 'large'],
  ['heading', 'verdigris-ink', 'sage-tint', 1, 'large'],
  ['heading', 'verdigris-ink', 'ecru', 1, 'large'],
  ['quote', 'ecru', 'verdigris-ink', 1, 'large'],
];

/**
 * Failures that are the design system's to resolve, not this build's.
 *
 * A colour pairing is a brand decision: repainting one here would be redrawing
 * the design rather than implementing it. They are listed so the build stays
 * green while the question is open, and so that anything NOT listed fails
 * loudly. Each is written up in docs/open-questions.md with its numbers and
 * the options.
 */
const ACCEPTED = new Map([
  // Empty since the box colour cycle went: shadow, the one pairing that failed,
  // is no longer used for text anywhere.
]);

const accepted = new Set();

for (const [what, fg, bg, alpha, kind] of PAIRS) {
  const effective = alpha === 1 ? PALETTE[fg] : blend(PALETTE[fg], PALETTE[bg], alpha);
  const value = ratio(effective, PALETTE[bg]);
  const needed = kind === 'large' || kind === 'ui' ? 3 : 4.5;
  const pair = `${what}: ${fg}${alpha === 1 ? '' : `/${Math.round(alpha * 100)}`} on ${bg}`;
  const line = `${pair} — ${value.toFixed(2)}:1, needs ${needed}:1`;

  if (value >= needed) {
    if (value < needed * 1.15) notes.push(`contrast  ${line} (passes, with little room)`);
  } else if (ACCEPTED.has(pair)) {
    accepted.add(pair);
    notes.push(`contrast  ${line} — known: ${ACCEPTED.get(pair)}`);
  } else {
    problems.push(`contrast  ${line}`);
  }
}

/* An entry that no longer describes a real failure is stale, and a stale
   exception is how a fixed problem quietly comes back. */
for (const pair of ACCEPTED.keys()) {
  if (!accepted.has(pair)) problems.push(`contrast  "${pair}" is in ACCEPTED but now passes or no longer exists — remove it`);
}

/* ------------------------------------------------------------------- pages */

if (!existsSync(dist)) {
  console.error('No dist/ — run `pnpm build` first.');
  process.exit(1);
}

/* /admin is Decap's page, not one of ours. It has no h1, none of the site's
   copy and none of its tokens, and every check below would report on markup
   we do not write and cannot change. Excluded once here rather than exempted
   check by check — the same treatment /specimen gets further down. */
const pages = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.html') && !f.startsWith('admin/'));

const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];

for (const file of pages) {
  const html = readFileSync(join(dist, file), 'utf8');
  const where = `/${file.replace(/index\.html$/, '')}`;

  if (!/<html[^>]+lang="/.test(html)) problems.push(`${where}  <html> has no lang`);

  /* Headings: exactly one h1, and no level skipped on the way down. */
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({
    level: Number(m[1]),
    text: strip(m[2]),
  }));
  const h1s = headings.filter((h) => h.level === 1);
  if (h1s.length !== 1) problems.push(`${where}  ${h1s.length} <h1> (expected exactly 1)`);

  let previous = 0;
  for (const heading of headings) {
    if (previous && heading.level > previous + 1) {
      problems.push(`${where}  heading jumps h${previous} → h${heading.level} at "${heading.text.slice(0, 40)}"`);
    }
    previous = heading.level;
  }
  for (const heading of headings) {
    if (!heading.text) problems.push(`${where}  empty <h${heading.level}>`);
  }

  /* Anything interactive needs a name, and anything pictorial needs alt. */
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    if (attr(tag, 'alt') === undefined) problems.push(`${where}  <img> without alt: ${tag.slice(0, 70)}`);
  }

  for (const match of html.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const [, element, attrs, inner] = match;
    const named = strip(inner) || attr(`<x${attrs}>`, 'aria-label') || attr(`<x${attrs}>`, 'title');
    if (!named) problems.push(`${where}  <${element}> with no accessible name: ${attrs.trim().slice(0, 70)}`);
    if (element === 'a' && attr(`<x${attrs}>`, 'href') === undefined) {
      problems.push(`${where}  <a> without href: ${strip(inner).slice(0, 40)}`);
    }
  }
}

/* ------------------------------------------------- the mark, and only there */

/* "A small dandelion-yellow rounded rectangle placed BEFORE an eyebrow label or
   nav link is the system's one recurring graphic device… Do not introduce a
   trailing-dot variant anywhere. Treat as a hard design-QA constraint."
   — requirements. A comment in Mark.astro says so; this makes it true. */
for (const file of pages) {
  const html = readFileSync(join(dist, file), 'utf8');
  const where = `/${file.replace(/index\.html$/, '')}`;
  for (const match of html.matchAll(/<span[^>]*\bbg-dandelion\b[^>]*><\/span>/g)) {
    const before = html.slice(0, match.index).trimEnd();
    if (!before.endsWith('>')) {
      problems.push(`${where}  the mark follows text instead of preceding it: …${before.slice(-40)}`);
    }
  }
}

/* ------------------------------------------------ strings in the templates */

/* "Hard rule: no hardcoded UI strings in component templates… Required to keep
   future i18n a routing change, not a content audit." — requirements. Text
   between tags in an .astro file is a string a translator will never find.

   /specimen is excluded: it is build scaffolding, deleted before launch. */
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]
  );

const src = join(here, '..', 'src');
for (const file of walk(src).filter((f) => f.endsWith('.astro') && !f.endsWith('specimen.astro'))) {
  const body = readFileSync(file, 'utf8')
    .replace(/^---[\s\S]*?^---/m, '')          // frontmatter is code, not output
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')      // comments
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '');

  for (const match of body.matchAll(/>([^<>{}]+)</g)) {
    const t = match[1].trim();
    /* Fragments of a multi-line expression also sit between a ">" and a "<".
       They carry code punctuation; a label does not. */
    if (!/[A-Za-z]{2}/.test(t) || /[(){}?]|=>|&&/.test(t)) continue;
    problems.push(`${file.slice(src.length + 1)}  hardcoded string: ${JSON.stringify(t.slice(0, 50))}`);
  }
}

/* ------------------------------------------------------------------ report */

for (const note of notes) console.log(`  · ${note}`);

if (problems.length) {
  console.error(`\n✘ ${problems.length} QA problem${problems.length > 1 ? 's' : ''}:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('');
  process.exit(1);
}

console.log(`✓ ${pages.length} pages: headings, names and ${PAIRS.length} colour pairs all pass`);
