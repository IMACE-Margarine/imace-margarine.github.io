import { createMarkdownProcessor } from '@astrojs/markdown-remark';

/* ---------------------------------------------------------------------------
   Renders the markdown strings held in content fields.

   Content-collection `render()` only works on .md entries; page copy lives in
   JSON block props, so it goes through the processor directly. The processor is
   expensive to construct, so it is built once and shared across every block on
   every page of the build.
--------------------------------------------------------------------------- */

let processor: ReturnType<typeof createMarkdownProcessor> | undefined;

export async function renderMarkdown(source: string): Promise<string> {
  /* smartypants is off deliberately. It rewrites the client's punctuation —
     "--" becomes an en dash, straight quotes become curly — and the wireframe
     text is the final copy, to appear verbatim. Typographic polish is the
     client's call to make in the copy itself, not ours to apply silently. */
  processor ??= createMarkdownProcessor({ smartypants: false });
  const { render } = await processor;
  const { code } = await render(source);
  return code;
}

/* ---------------------------------------------------------------------------
   Puts the headings an editor writes into body copy under the heading the copy
   belongs to.

   Decap's toolbar offers Heading 1 to 6 in every body field, and the level an
   editor picks is a guess about looks, not structure. Left as written, a
   Heading 1 is a second h1 on the page and a Heading 4 under an h2 skips a
   level: both fail the QA gate, and with it the deploy, with nothing in the
   CMS to say why. So the levels are renumbered here, keeping only their order:
   the largest heading in the copy sits one level below `under`, each smaller
   one a level further down, and none is ever more than one level below the
   heading before it.
--------------------------------------------------------------------------- */

export function nestHeadings(html: string, under: number): string {
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
  const ranks = [...new Set(levels)].sort((a, b) => a - b);
  let previous = under;
  return html.replace(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/g, (_, level, attrs, inner) => {
    const nested = Math.min(under + 1 + ranks.indexOf(Number(level)), previous + 1, 6);
    previous = nested;
    return `<h${nested}${attrs}>${inner}</h${nested}>`;
  });
}
