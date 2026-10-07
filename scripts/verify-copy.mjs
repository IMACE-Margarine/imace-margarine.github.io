#!/usr/bin/env node
/**
 * Asserts that every customer-facing paragraph in the client's wireframe
 * appears on the site verbatim.
 *
 *   pnpm verify:copy
 *
 * The wireframe text is the final copy: nothing may be cut or summarised. This
 * is the check that keeps that true — run it after any edit to the seed, the
 * extractor, or src/content/.
 *
 * The four deliberate departures — two missing spaces, two typographic
 * conventions — live in scripts/copy-fixes.mjs and are applied to both sides
 * here, so editing that file is the only way to change a word of the copy
 * without this check failing.
 *
 * Designer instructions are not copy and are excluded by the extractor: the
 * bracketed notes, "Scroll down to…" markers, page banners and the document
 * preamble. Photo directions are checked too, against the content files: they
 * reach the page as the caption naming the shot a placeholder stands in for,
 * and leave it when the photograph arrives, so the rendered page is not held to
 * them.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyCopyFixes } from './copy-fixes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const wireframe = JSON.parse(readFileSync(join(here, 'wireframe-content.json'), 'utf8'));

/* Everything the site renders: page block props plus glossary entries. */
const haystack = [
  ...readdirSync(join(root, 'src/content/pages')).map((f) =>
    readFileSync(join(root, 'src/content/pages', f), 'utf8')),
  ...readdirSync(join(root, 'src/content/glossary')).map((f) =>
    readFileSync(join(root, 'src/content/glossary', f), 'utf8')),
].join('\n');

/* The content files are JSON and markdown, so compare on text alone: strip
   punctuation that differs between an escaped JSON string and the source, and
   collapse whitespace. This still catches a dropped or shortened paragraph — it
   only tolerates encoding differences. */
const flatten = (s) =>
  s.replace(/\\n/g, ' ').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
   /* Markdown escapes the seed adds so a literal "1." is not read as a list
      marker. They are invisible once rendered. */
   .replace(/\\([.*+-])/g, '$1')
   /* The client's own bold lead-ins, which the extractor marks and the seed
      renders as a sub-heading or as bold — either way the words are the same,
      and the marker itself is a boundary, so it becomes a space. */
   .replace(/\*\*/g, ' ')
   .replace(/[\s ]+/g, ' ')
   .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
   .trim();

const hay = flatten(haystack);

/* When a build is present, check the rendered pages too. The content files
   being right does not prove the copy reached a page: a block type that no
   component renders would pass the first check and vanish from the site. */
const distDir = join(root, 'dist');
const rendered = existsSync(distDir)
  ? flatten(
      readdirSync(distDir, { recursive: true })
        .filter((f) => String(f).endsWith('.html'))
        .map((f) => readFileSync(join(distDir, String(f)), 'utf8'))
        .join('\n')
        /* Compare on text, not markup. Attribute values go first: a value may
           hold a ">" — RichText's Tailwind classes do ("[&>*+*]:mt-4") — and
           stripping tags up to the first ">" would leave class-name debris
           between two adjacent elements, breaking a paragraph that a layout
           splits across them (a callout's label and its body). */
        .replace(/\s[\w:-]+="[^"]*"/g, '')
        .replace(/<[^>]+>/g, ' ')
        /* Decode entities generally: the renderer emits numeric forms such as
           &#x26; as well as named ones, and a partial decoder silently turns a
           present paragraph into a reported-missing one. */
        .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    )
  : null;

/* The butter-vs-margarine comparison is a Word table. One of its cells holds
   both a row label and its value — "Vitamin A & D: present in butter naturally
   but at more variable levels." — and reaches the page split across the two
   table columns, which is the only way a table can render it. Both halves are
   checked; the joined original is not. */
const SPLIT_TABLE_CELLS = new Map([
  ['Vitamin A & D: present in butter naturally but at more variable levels.',
   ['Vitamin A & D', 'present in butter naturally but at more variable levels.']],
]);

const missing = [];
let checked = 0;

for (const page of wireframe.pages) {
  for (const [index, sec] of page.sections.entries()) {
    const strings = [
      sec.heading,
      ...sec.body,
      ...sec.sources,
      ...sec.items.flatMap((i) => [i.title, ...i.body]),
    ].filter(Boolean);

    /* A photo direction is the designer's brief for a photograph, not copy: it
       reaches the page only as a placeholder's caption, and goes the moment the
       photograph arrives. So it is held to the content files, where it stays as
       the record of what the slot is for, and not to the rendered page. */
    if (sec.photo) {
      checked++;
      if (!hay.includes(flatten(applyCopyFixes(sec.photo)))) {
        missing.push({ page: page.id, index, text: sec.photo, where: 'content (photo direction)' });
      }
    }

    for (const raw of strings) {
      checked++;
      /* Bullet lists are the one transformation the seed applies. */
      const split = SPLIT_TABLE_CELLS.get(raw);
      const needles = (split ?? [raw]).map((n) => flatten(applyCopyFixes(n)).replace(/• /g, '- '));

      /* The rendered page is the real test: what a reader sees. A content file
         may legitimately split a sentence across two fields — a stat tile holds
         the figure and the words around it separately — and it still reaches
         the page whole. Without a build, fall back to the content files. */
      if (rendered) {
        if (!needles.every((n) => rendered.includes(n))) {
          missing.push({ page: page.id, index, text: raw, where: 'rendered page' });
        }
      } else if (!needles.every((n) => hay.includes(n))) {
        missing.push({ page: page.id, index, text: raw, where: 'content' });
      }
    }
  }
}

const words = (list) => list.reduce((n, m) => n + m.text.split(/\s+/).length, 0);

if (missing.length) {
  console.error(`\n✘ ${missing.length} of ${checked} wireframe paragraphs are missing from the site (${words(missing)} words):\n`);
  for (const m of missing) {
    console.error(`  [${m.where}] ${m.page}:${m.index}  ${m.text.slice(0, 104)}${m.text.length > 104 ? '…' : ''}`);
  }
  console.error('\nThe wireframe text is the final copy — nothing may be cut or summarised.\n');
  process.exit(1);
}

console.log(
  `✓ all ${checked} customer-facing wireframe paragraphs appear verbatim in src/content/` +
    (rendered ? ' and in the rendered pages' : ' (no build found — run `pnpm build` to check rendered pages too)')
);
