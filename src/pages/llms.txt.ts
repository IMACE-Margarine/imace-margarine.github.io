import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../lib/site';

/* ---------------------------------------------------------------------------
   /llms.txt — the site's own map, for a model reading it.

   The llmstxt.org format: an h1, a blockquote summary, then h2 sections of
   `- [name](url): note` links. Prerendered at build time like every other
   route, and built entirely from the content collections, so a page renamed or
   a glossary term added shows up here with no second list to maintain.

   The glossary is included in full rather than as a single link: it is the part
   of this site most likely to be quoted, every term already has a stable
   /glossary#slug anchor, and a definition is short enough to be its own note.

   Not generated: /llms-full.txt, the optional companion holding every page's
   complete text. The requirements ask for llms.txt specifically, and the full
   copy is already on seven crawlable pages.
--------------------------------------------------------------------------- */

/** First sentence, with the markdown a link or emphasis leaves behind removed. */
const summarise = (markdown: string) => {
  const plain = markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links keep their text
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? plain;
};

export const GET: APIRoute = async (context) => {
  /* Absolute, because the file is read away from the site it describes.
     `site` comes from astro.config.mjs — still a placeholder domain there. */
  const base = context.site ?? new URL('http://localhost/');
  const url = (path: string) => new URL(path, base).href;

  const pages = (await getCollection('pages')).sort((a, b) => a.data.order - b.data.order);
  const glossary = (await getCollection('glossary')).sort((a, b) =>
    a.data.term.localeCompare(b.data.term)
  );

  const lines = [
    `# ${site.llms.title}`,
    '',
    `> ${site.llms.summary}`,
    '',
    `## ${site.llms.pagesHeading}`,
    '',
    ...pages.map((page) => {
      const note = page.data.description ? `: ${page.data.description}` : '';
      return `- [${page.data.title}](${url(`/${page.data.route}`)})${note}`;
    }),
    '',
    `## ${site.llms.glossaryHeading}`,
    '',
    ...glossary.map(
      (entry) =>
        `- [${entry.data.term}](${url(`/glossary#${entry.data.slug}`)}): ${summarise(entry.body ?? '')}`
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
