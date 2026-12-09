import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

/* ---------------------------------------------------------------------------
   Photographs at the sizes a page asks for, made by the build.

   A photograph is committed as one full-size file (2560px at most through
   `pnpm photo`, whatever was uploaded through the CMS), so without this a
   phone would download all of it. A page asks for smaller copies by
   URL — /images/w640/<file> — and for its share picture as
   /images/share/<file>.jpg; after the build, scripts/photo-variants.mjs reads
   the built pages for those URLs and writes exactly those files. Nothing is
   listed twice: the URL a page uses is the order for the file.

   GitHub Pages has no image service, so the build does it. Copies are WebP
   only, not AVIF, which would be about a third smaller but takes some 18
   times as long to encode (116 s against 6 s for 36 copies); the cache means
   only a new photograph would pay that, so it remains an option.
--------------------------------------------------------------------------- */

/** Widths offered for a photograph in a frame (half the screen at most) and
    for one that fills the screen. */
export const FRAMED_WIDTHS = [420, 640, 840, 1280];
export const BLEED_WIDTHS = [640, 960, 1280, 1920, 2560];

/** The widest file a page ever serves. A photograph wider than this, such as
    a camera original uploaded through the CMS, is served as a copy at this
    width and never as itself. */
export const MAX_WIDTH = 2560;

/** The shape every link-preview card crops to. */
export const SHARE = { width: 1200, height: 630 };

/** Only the site's own photographs can be resized; a URL elsewhere is used as is. */
export const isLocal = (src: string) => src.startsWith('/images/');

/** `/images/x.webp` at `width` pixels: `/images/w640/x.webp`. */
export const resized = (src: string, width: number) => src.replace(/^\/images\//, `/images/w${width}/`);

/** `/images/x.webp` cropped for a link preview: `/images/share/x.webp.jpg`.
    The source's whole name stays in it, so the build knows which file to crop. */
export const shareCopy = (src: string) => `${src.replace(/^\/images\//, '/images/share/')}.jpg`;

const widths = new Map<string, Promise<number>>();

/** The photograph's own width, so the page never offers a copy wider than the
    file it would be made from. Fails the build, naming the path, when the file
    is not there. */
export const naturalWidth = (src: string) => {
  if (!widths.has(src)) {
    const file = join(process.cwd(), 'public', decodeURI(src));
    if (!existsSync(file)) {
      throw new Error(`Photograph ${src} is not in public/images. Upload it again in the CMS, or fix the path.`);
    }
    widths.set(
      src,
      sharp(file)
        .metadata()
        /* EXIF orientations 5–8 turn the picture on its side: as shown, it is
           as wide as the file is tall. */
        .then(({ width = 0, height = 0, orientation = 1 }) => (orientation >= 5 ? height : width))
    );
  }
  return widths.get(src)!;
};
