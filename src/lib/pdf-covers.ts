import { readFile, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';

/* ---------------------------------------------------------------------------
   The first page of a factsheet, drawn by the build as the picture on its
   download link.

   Drawn from the PDF itself rather than uploaded beside it, so replacing a
   guide in the CMS replaces its picture too, and there is no second file for
   an editor to keep in step. The footer asks for a cover and shows it;
   src/pages/files/covers/[name].webp.ts serves the same one, so the picture a
   page shows is always one that was made.

   A PDF that cannot be drawn (damaged, or locked with a password) has no
   cover: its link is shown as text, rather than failing the editor's deploy.
--------------------------------------------------------------------------- */

/** Pixel width of a cover: the footer shows it at 136 CSS px, so this
    stays sharp on a screen of twice the density and more. */
const WIDTH = 320;

/* Same quality as the photograph copies. */
const WEBP_QUALITY = 80;

export type Cover = { name: string; url: string; width: number; height: number; webp: Uint8Array };

/** `/files/Your Guide.pdf` → `Your-Guide`: a name that needs no escaping in a URL. */
const coverName = (href: string) => basename(decodeURI(href), '.pdf').replace(/[^A-Za-z0-9_-]+/g, '-');

const draw = async (file: string) => {
  const loading = getDocument({ data: new Uint8Array(await readFile(file)) });
  try {
    const page = await (await loading.promise).getPage(1);
    const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
    const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    /* pdf.js draws on any canvas with the browser's 2D API, which this one has. */
    await page.render({ canvas: canvas as unknown as HTMLCanvasElement, viewport }).promise;
    const webp = await sharp(canvas.toBuffer('image/png')).webp({ quality: WEBP_QUALITY }).toBuffer();
    return { width: canvas.width, height: canvas.height, webp: new Uint8Array(webp) };
  } finally {
    await loading.destroy();
  }
};

const covers = new Map<string, Promise<Cover | undefined>>();

/** The cover of the PDF at `href` (a path under public/), drawn once per build;
    nothing if it cannot be drawn. Keyed by the file's modification time too, so
    the dev server draws a replaced PDF again. */
export const pdfCover = async (href: string) => {
  const file = join(process.cwd(), 'public', decodeURI(href));
  const key = `${file}:${(await stat(file)).mtimeMs}`;
  if (!covers.has(key)) {
    const name = coverName(href);
    covers.set(
      key,
      draw(file).then(
        (drawn) => ({ name, url: `/files/covers/${name}.webp`, ...drawn }),
        (error: Error) => {
          console.warn(`pdf-covers: ${href} could not be drawn, so its link has no picture: ${error.message}`);
          return undefined;
        }
      )
    );
  }
  return covers.get(key)!;
};
