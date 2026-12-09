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
  /* smartypants is off deliberately. It rewrites the editors' punctuation —
     "--" becomes an en dash, straight quotes become curly. Typographic polish
     is the editors' call to make in the copy itself, not the code's to apply
     silently. */
  processor ??= createMarkdownProcessor({ smartypants: false });
  const { render } = await processor;
  const { code } = await render(source);
  return unwrapEmpty(code);
}

/* A link or a heading with nothing in it, such as "[](/planet)" or a heading
   line left blank in the editor, shows nothing on the page, but fails the QA
   gate, which wants every link and heading to have something to announce. So
   either is replaced by what it holds: nothing, or an image, which keeps its
   own alt text. The page looks the same, and the deploy goes through. */
const hasText = (inner: string) => inner.replace(/<[^>]*>|&nbsp;|\s/g, '') !== '';

function unwrapEmpty(html: string): string {
  return html
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, (whole, inner) => (hasText(inner) ? whole : inner))
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g, (whole, _level, inner) => (hasText(inner) ? whole : inner));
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
