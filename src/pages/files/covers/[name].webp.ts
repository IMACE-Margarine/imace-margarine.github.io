import type { APIRoute, GetStaticPaths } from 'astro';
import { type Cover, pdfCover } from '../../../lib/pdf-covers';
import { site } from '../../../lib/site';

/* /files/covers/<name>.webp — the first page of each factsheet, as shown on its
   download link in the footer (see src/lib/pdf-covers.ts). One file per
   factsheet whose cover could be drawn, the same ones the footer shows. */

export const getStaticPaths = (async () => {
  const covers = await Promise.all(site.footer.factsheets.files.map((sheet) => pdfCover(sheet.href)));
  return covers
    .filter((cover): cover is Cover => cover !== undefined)
    .map((cover) => ({ params: { name: cover.name }, props: { cover } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ cover: Cover }> = ({ props }) =>
  new Response(props.cover.webp, { headers: { 'content-type': 'image/webp' } });
