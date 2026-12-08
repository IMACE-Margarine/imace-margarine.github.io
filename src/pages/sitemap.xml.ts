import type { APIRoute } from 'astro';
import { pagesInOrder } from '../lib/collections';

/* ---------------------------------------------------------------------------
   /sitemap.xml — every page, for search engines. Built from the pages
   collection like the nav, so it cannot list a page the site does not have.

   Each URL is the page's canonical one, with the trailing slash: pages are
   built as directories, and the bare path redirects to it.

   No <lastmod>. The build cannot tell when a page's copy last changed (a
   deploy rebuilds every page), and a date that moves on every deploy teaches
   a search engine to ignore it.
--------------------------------------------------------------------------- */

export const GET: APIRoute = async (context) => {
  const base = context.site ?? new URL('http://localhost/');
  const urls = (await pagesInOrder()).map(
    (page) => new URL(page.data.route ? `/${page.data.route}/` : '/', base).href
  );

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
