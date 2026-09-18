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
