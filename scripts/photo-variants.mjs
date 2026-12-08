/**
 * Writes the photograph copies the built pages ask for: an Astro integration,
 * run once the pages are built.
 *
 * PhotoSlot and the layout put URLs in the pages (see src/lib/photos.ts):
 *
 *   /images/w640/<file>         <file> resized to 640px wide, same format
 *   /images/share/<file>.jpg    <file> cropped to 1200×630, as a JPEG
 *
 * This reads every built page for those URLs and makes each one from
 * public/images/<file>. Reading the pages, rather than resizing every
 * photograph to every width, means a copy exists exactly when a page uses it.
 *
 * Copies are cached in node_modules/.cache/photo-variants, keyed by the
 * source's contents, so a rebuild only encodes what changed. The cache is a
 * speed-up and nothing else: delete it and the next build makes everything.
 */

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SHARE } from '../src/lib/photos.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, 'node_modules/.cache/photo-variants');

/* Same quality as `pnpm photo` and the CMS upload. */
const WEBP_QUALITY = 80;
const JPEG_QUALITY = 82;

const WANTED = /\/images\/(w\d+|share)\/([^"'\s,?#]+)/g;

/** What one URL asks for, or nothing if it is not a copy. */
const parse = (kind, file) => {
  if (kind === 'share') {
    return file.endsWith('.jpg') ? { kind, source: file.slice(0, -'.jpg'.length) } : undefined;
  }
  return { kind, width: Number(kind.slice(1)), source: file };
};

/* A share copy is cropped from the centre to the shape every link-preview card
   uses; any other copy is scaled, never enlarged. */
const encode = (input, wanted) => {
  /* rotate() with no angle applies the EXIF orientation, so a copy is upright
     however the original was saved. */
  const image = sharp(input).rotate();
  return wanted.kind === 'share'
    ? image.resize({ ...SHARE, fit: 'cover' }).jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    : image.resize({ width: wanted.width, withoutEnlargement: true }).webp({ quality: WEBP_QUALITY });
};

/** Runs `tasks` a few at a time: each one holds a decoded photograph. */
const pool = async (tasks, size) => {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await queue.shift()();
  }));
};

/** @returns {import('astro').AstroIntegration} */
export const photoVariants = () => ({
  name: 'photo-variants',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const dist = fileURLToPath(dir);
      const pages = (await readdir(dist, { recursive: true })).filter(
        (file) => file.endsWith('.html') && !file.startsWith('admin/')
      );

      /** @type {Map<string, ReturnType<typeof parse>>} output path → what it is */
      const wanted = new Map();
      for (const page of pages) {
        const html = await readFile(join(dist, page), 'utf8');
        for (const [, kind, file] of html.matchAll(WANTED)) {
          const name = decodeURI(file);
          const item = parse(kind, name);
          if (item) wanted.set(`${kind}/${name}`, item);
        }
      }

      let made = 0;
      let reused = 0;
      const tasks = [...wanted].map(([path, item]) => async () => {
        const source = join(root, 'public/images', item.source);
        if (!existsSync(source)) {
          throw new Error(`photo-variants: a page uses /images/${path}, but public/images/${item.source} does not exist`);
        }
        const input = await readFile(source);
        const key = createHash('sha1').update(input).update(path).digest('hex');
        const cached = join(cache, `${key}${path.slice(path.lastIndexOf('.'))}`);
        if (existsSync(cached)) {
          reused++;
        } else {
          await mkdir(cache, { recursive: true });
          await writeFile(cached, await encode(input, item).toBuffer());
          made++;
        }
        const out = join(dist, 'images', path);
        await mkdir(dirname(out), { recursive: true });
        await copyFile(cached, out);
      });

      await pool(tasks, Math.min(4, availableParallelism()));
      logger.info(`${wanted.size} photograph copies (${made} made, ${reused} from the cache)`);
    },
  },
});
