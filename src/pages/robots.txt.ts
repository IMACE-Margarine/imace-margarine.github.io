import type { APIRoute } from 'astro';

/* /robots.txt — the whole site may be crawled; this only says where the
   sitemap is. An endpoint rather than a file in public/ so the address comes
   from `site` in astro.config.mjs, as every other absolute URL does.

   /admin is not disallowed: it carries a noindex tag, and a crawler barred
   from the page would never read it. */

export const GET: APIRoute = (context) => {
  const sitemap = new URL('/sitemap.xml', context.site ?? 'http://localhost/').href;
  return new Response(['User-agent: *', 'Allow: /', '', `Sitemap: ${sitemap}`, ''].join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
