#!/usr/bin/env node
/**
 * Converts the client's wireframe document into structured, verbatim content.
 *
 *   node scripts/extract-wireframe.mjs
 *
 * Reads requirements/MARGARINE - WIREFRAMES.docx and writes
 * scripts/wireframe-content.json, which is checked in so the seed stays
 * reproducible without the 11 MB source document.
 *
 * The wireframe text IS the final copy: every customer-facing paragraph must
 * reach the site verbatim, with nothing cut or summarised. Only the designer's
 * own instructions are dropped — bracketed notes, "Scroll down to…" markers,
 * page banners and the document preamble. Those notes are kept alongside each
 * section, because they say which component the section should become.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

/* ------------------------------------------------------------- read docx */

const xml = execSync(`unzip -p "${join(root, 'requirements/MARGARINE - WIREFRAMES.docx')}" word/document.xml`, {
  maxBuffer: 64 * 1024 * 1024,
  encoding: 'utf8',
});

const unescape = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
   .replace(/&quot;/g, '"').replace(/&apos;/g, "'");

/**
 * The text of one run, with a <w:br/> rendered as the line break it is —
 * without it, "1. Hydrogenation" and the sentence beneath it run together.
 */
const runText = (r) =>
  unescape(
    [...r.matchAll(/(<w:br\s*\/>)|<w:t[^>]*>([\s\S]*?)<\/w:t>/g)]
      .map((m) => (m[1] ? '\n' : m[2]))
      .join('')
  ).replace(/<[^>]+>/g, '');

/* <w:b/>, or <w:b w:val="1"/> — but not w:val="0", which switches bold off. */
const isBold = (r) => {
  const props = r.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/);
  return Boolean(props && /<w:b(?:\s+w:val="(?:1|true|on)")?\s*\/>/.test(props[1]));
};

/**
 * The client writes sub-sections as a bold lead-in followed, in the same
 * paragraph, by the prose it introduces: "**1. Hydrogenation**This process adds
 * hydrogen…". Word carries that as two runs, and reading the runs as one string
 * both loses the distinction and glues the two together.
 *
 * A leading bold run is marked with `**`, the one markdown this file emits. It
 * is the client's own formatting, not a presentation decision — what the lead-in
 * then becomes on the page is up to the seed.
 *
 * Only a run at the very start of a paragraph counts, and only when the rest of
 * the paragraph is not bold. Bold elsewhere in the document is incidental: a
 * bold space between two plain runs, a bold opening quotation mark, a heading
 * whose every run is bold.
 */
const paragraphText = (p) => {
  const runs = [...p.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)]
    .map((m) => ({ bold: isBold(m[0]), text: runText(m[0]) }))
    .filter((r) => r.text !== '');

  /* Whitespace-only runs carry no formatting worth reading. */
  const meaningful = runs.filter((r) => r.text.trim() !== '');
  const lead = [];
  while (meaningful.length > lead.length && meaningful[lead.length].bold) lead.push(meaningful[lead.length]);

  const leadText = lead.map((r) => r.text).join('').trim();
  const marks =
    lead.length > 0 &&
    lead.length < meaningful.length &&
    runs[0] === lead[0] &&
    /[\p{L}\p{N}]{2}/u.test(leadText) &&
    !meaningful.slice(lead.length).some((r) => r.bold);

  if (!marks) return runs.map((r) => r.text).join('');
  const rest = runs.slice(runs.indexOf(lead[lead.length - 1]) + 1).map((r) => r.text).join('');
  return `**${leadText}**${rest}`;
};

const paragraphs = [];
for (const p of xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []) {
  const text = paragraphText(p).replace(/[ \t]+$/gm, '').trim();
  /* A paragraph that ends a note's unclosed bracket keeps a stray "]". */
  const cleaned = /^\[/.test(text) ? text : text.replace(/\]\s*$/, '');
  if (cleaned) paragraphs.push(cleaned);
}

/* ------------------------------------------------------------- classify */

const NOTE = /^\[|^scrolls? down to|^page (one|two|three|four|five|six)\b/i;

/* Some of the designer's notes open a bracket and never close it on the same
   line. Where the bracket closes on a later line, that line is usually real
   copy carrying a stray "]" — which is stripped. The one exception is this
   instruction, which is the closing line of the "Are you?" note on the
   professionals page and is not copy at all. */
const UNBRACKETED_INSTRUCTIONS = [
  /^by clicking the button it will lead you to the section relevant to you\]?$/i,
];
const PHOTO = /^photo\s*(background)?\s*:/i;
const SOURCE = /^(\[include source\]\s*)?sources?\s*:/i;
const SCROLL = /^scrolls? down to/i;

/** Where each page's paragraphs begin, by the document's own banners. */
const PAGE_STARTS = paragraphs
  .map((t, i) => [i, t])
  .filter(([, t]) => /^PAGE (ONE|TWO|THREE|FOUR|FIVE|SIX):/i.test(t));

const PAGE_IDS = ['home', 'ingredients', 'benefits', 'planet', 'professionals', 'mythbusters'];

const pages = PAGE_STARTS.map(([start, banner], n) => {
  const end = PAGE_STARTS[n + 1]?.[0] ?? paragraphs.length;
  return { id: PAGE_IDS[n], banner, start, end };
});

/* --------------------------------------------------- segment into sections */

/* The document opens page one by listing the nav: "Menu icon in right hand
   corner.", "Drop down to navigate to:" and the five page names. That is an
   instruction, not page copy — and the same five names appear again further
   down as the home page's quick links, so it has to be skipped by position
   rather than by text. */
const navInstructionRange = (() => {
  const start = paragraphs.findIndex((t) => /^menu icon in right hand corner/i.test(t));
  if (start < 0) return () => false;
  const end = paragraphs.findIndex((t, i) => i > start && /^\[/.test(t));
  return (i) => i >= start && i < end;
})();

/**
 * A heading is short and does not end in a full stop. Body copy is written in
 * sentences; headings are not — which separates "The Journey" from "This is the
 * story of how margarine travels from farm to fork." far more reliably than
 * length alone. Question marks and colons are kept: the mythbusters page is
 * built out of questions, and several headings read "Act one: ...".
 */
const isHeading = (list, i) => {
  const t = list[i];
  if (!t || t.length > 80) return false;
  /* "Act three:  The problem solved, and then regulated." is a heading despite
     its full stop — the only such case in the document. */
  if (/^(act|step|phase)\s+\w+\s*:/i.test(t)) return true;
  return !/\.\s*$/.test(t);
};

function segment(page) {
  const sections = [];
  let current = null;
  const push = () => { if (current && (current.heading || current.body.length || current.items.length)) sections.push(current); };

  for (let i = page.start + 1; i < page.end; i++) {
    const t = paragraphs[i];

    /* Section breaks. The designer marks them with "Scroll down to…" — which
       sometimes appears inside a bracketed note that also says what the next
       section should look like, so keep that note on the section it opens. */
    if (SCROLL.test(t)) { push(); current = null; continue; }
    if (NOTE.test(t) && /scrolls? down to/i.test(t)) {
      push();
      current = { notes: [t], heading: null, body: [], items: [], photo: null, sources: [] };
      continue;
    }
    if (!current) current = { notes: [], heading: null, body: [], items: [], photo: null, sources: [] };

    if (navInstructionRange(i)) continue;
    if (UNBRACKETED_INSTRUCTIONS.some((re) => re.test(t))) continue;
    if (NOTE.test(t)) { current.notes.push(t); continue; }
    if (PHOTO.test(t)) { current.photo = t.replace(PHOTO, '').trim(); continue; }
    if (SOURCE.test(t)) { current.sources.push(t.replace(/^\[include source\]\s*/i, '').trim()); continue; }

    if (isHeading(paragraphs, i)) {
      // First heading of a section is the section heading; later ones start items.
      if (!current.heading && !current.items.length && !current.body.length) current.heading = t;
      else current.items.push({ title: t, body: [] });
    } else if (current.items.length) {
      current.items[current.items.length - 1].body.push(t);
    } else {
      current.body.push(t);
    }
  }
  push();
  return sections;
}

/* ------------------------------------------------- resolve designer notes */

/**
 * The designer's bracketed notes say how a section should be presented — "Box
 * out this testimonial", "Timeline on the right hand side". Resolve them here
 * into a single hint so the extracted content carries the decision rather than
 * the raw instruction, and the seed never has to parse prose.
 */
function resolveRender(sec) {
  const note = sec.notes.join(' ').toLowerCase();
  const titled = sec.notes.join(' ').match(/entitled[:\s]+[‘'"]?([^’'"\]]+)/i);
  const title = titled ? titled[1].trim() : null;

  if (/quote tbc/i.test(sec.heading ?? '')) return { render: 'quote-pending' };
  if (note.includes('testimonial')) return { render: 'quote' };
  if (note.includes('did you know') || note.includes('what the science tells us')) {
    return { render: 'callout', calloutTitle: title ?? 'Did you know?' };
  }
  if (note.includes('stats stand out')) return { render: 'stats' };
  if (note.includes('timeline')) return { render: 'timeline' };
  if (note.includes('quick links')) return { render: 'carousel' };
  if (note.includes('box out')) return { render: 'card' };
  return { render: 'section' };
}

const out = {
  _source: 'requirements/MARGARINE - WIREFRAMES.docx',
  _note:
    'The wireframe text is the final copy. Every string here is verbatim. The designer\'s ' +
    'bracketed instructions are not content and are not kept — each one is resolved into ' +
    'the section\'s `render` hint, which is how it should be presented.',
  _generated: 'node scripts/extract-wireframe.mjs',
  pages: pages.map((p) => ({
    id: p.id,
    sections: segment(p).map(({ notes, ...sec }) => ({ ...resolveRender({ ...sec, notes }), ...sec })),
  })),
};

writeFileSync(join(here, 'wireframe-content.json'), JSON.stringify(out, null, 2) + '\n');

const copyWords = out.pages.flatMap((p) => p.sections).reduce(
  (n, s) => n + [s.heading ?? '', ...s.body, ...s.items.flatMap((i) => [i.title, ...i.body])]
    .join(' ').split(/\s+/).filter(Boolean).length, 0);
console.log(`${out.pages.length} pages, ${out.pages.reduce((n,p)=>n+p.sections.length,0)} sections, ${copyWords} words of copy`);
for (const p of out.pages) {
  console.log(`  ${p.id.padEnd(14)} ${String(p.sections.length).padStart(2)} sections, ` +
    `${p.sections.reduce((n,s)=>n+s.items.length,0)} items`);
}
