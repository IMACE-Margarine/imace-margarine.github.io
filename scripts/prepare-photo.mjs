#!/usr/bin/env node
/**
 * Turns a photograph into the file the site wants, ready to commit.
 *
 *   pnpm photo <source> <name> [--hero]
 *
 * writes public/images/<name>.webp, then you set `photoSrc` to
 * "/images/<name>.webp" (and `photoAlt`) on the block, or pick the file in the
 * CMS. Meant for the supplied photographs, which are committed by hand — the
 * CMS's own upload converts to WebP but cannot cap the size, so a camera
 * original uploaded there lands in git at full resolution, for good.
 *
 *   - long edge capped at 2560px (the widest size PhotoSlot ever asks the
 *     image CDN for) and never enlarged
 *   - WebP, quality 80; 85 with --hero, because a full-bleed sky or a blurred
 *     background shows banding first
 *   - EXIF and colour profiles stripped, orientation applied
 *
 * Uses ImageMagick (`magick`, or `convert` on older installs), not a package:
 * this is run a few dozen times in the life of the site.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_EDGE = 2560;

const args = process.argv.slice(2);
const hero = args.includes('--hero');
const [source, name] = args.filter((a) => !a.startsWith('--'));

if (!source || !name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error('usage: pnpm photo <source> <name> [--hero]\n  <name>: lowercase letters, digits and hyphens, no extension');
  process.exit(1);
}
if (!existsSync(source)) {
  console.error(`photo: no such file: ${source}`);
  process.exit(1);
}

const magick = ['magick', 'convert'].find((bin) => {
  try {
    execFileSync(bin, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
});
if (!magick) {
  console.error('photo: ImageMagick is not installed (looked for `magick` and `convert`)');
  process.exit(1);
}

const out = join(root, 'public/images', `${name}.webp`);
mkdirSync(dirname(out), { recursive: true });

execFileSync(magick, [
  source,
  '-auto-orient',
  '-resize', `${MAX_EDGE}x${MAX_EDGE}>`,
  '-strip',
  '-quality', hero ? '85' : '80',
  out,
]);

const size = execFileSync(magick, [out, '-format', '%wx%h', 'info:']).toString();
const kb = Math.round(statSync(out).size / 1024);
console.log(`photo: public/images/${name}.webp  ${size}  ${kb} KB${kb > 1500 ? '  (large — is the source very detailed?)' : ''}`);
