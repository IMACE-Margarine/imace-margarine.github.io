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
  processor ??= createMarkdownProcessor({});
  const { render } = await processor;
  const { code } = await render(source);
  return code;
}
