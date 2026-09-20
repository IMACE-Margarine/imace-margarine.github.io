#!/usr/bin/env node
/**
 * Puts the Decap CMS bundle where the admin page can load it.
 *
 *   pnpm cms:bundle     # copy node_modules/decap-cms/dist → public/admin/decap/
 *
 * `pnpm build` runs this first, so a deploy always ships the bundle that the
 * lockfile pins. Locally it only needs running once — the files persist in
 * public/admin/decap/, so `astro dev` serves /admin/ without it running again.
 *
 * Why a copy rather than a <script> pointing at a CDN: the fonts in
 * astro.config.mjs are read out of node_modules for the same reason. A build
 * that reaches the network is a build that can change without the repo
 * changing, and here it would also put the client's editing session behind
 * somebody else's uptime. The version lives in package.json and moves when we
 * move it.
 *
 * Why `decap-cms` and not `decap-cms-app`: decap-cms-app's dist externalises
 * React (`require("react")`), so a plain <script> tag cannot load it — it
 * expects a bundler to supply the peer dependencies. `decap-cms` is the
 * self-contained build, and it is the one the CDN instructions serve.
 *
 * **Why all 98 files and not just decap-cms.js.** The bundle is code-split:
 * the entry is one file and the rest of the CMS arrives as chunks fetched on
 * demand, including two .wasm encoders. Copying the entry alone gets a CMS
 * that loads, renders and then fails at whatever it first needs lazily —
 * uploading an image asks for the @jsquash/webp chunk, which 404s, and the
 * upload fails with nothing on screen to say why.
 *
 * Only the `decap-cms` family is copied. dist/ also holds a complete second
 * copy under the `cms` entry name, and a .map for every file; neither is
 * wanted. Webpack resolves chunk URLs from `document.currentScript.src`, so
 * the files work from any directory as long as they sit together — which is
 * why they get a directory of their own, safe to wipe without disturbing the
 * index.html and config.yml beside it.
 *
 * The output is gitignored: a build artifact of a pinned dependency, in the
 * same way dist/ is.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const FROM = join(root, 'node_modules/decap-cms/dist');
const TO = join(root, 'public/admin/decap');

/** The entry, its lazily-fetched chunks, the wasm they load, and the notices. */
const wanted = (name) =>
  !name.endsWith('.map') &&
  (name === 'decap-cms.js' ||
    name.endsWith('.decap-cms.js') ||
    name.endsWith('.wasm') ||
    name === 'decap-cms.js.LICENSE.txt');

if (!existsSync(join(FROM, 'decap-cms.js'))) {
  console.error('✘ cms: node_modules/decap-cms/dist/decap-cms.js is missing.');
  console.error('  Run `pnpm install` — decap-cms is a devDependency, so an');
  console.error('  install made with --prod will not have fetched it.');
  process.exit(1);
}

/* Wiped rather than overwritten: chunk names carry content hashes, so an
   upgrade would otherwise leave the previous version's chunks lying beside the
   new ones for ever. */
rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });

const files = readdirSync(FROM).filter(wanted);
let bytes = 0;
for (const file of files) {
  copyFileSync(join(FROM, file), join(TO, file));
  bytes += statSync(join(TO, file)).size;
}

/* The entry alone is ~5 MB of the total, so a count that has collapsed to a
   handful means the filter has stopped matching the package's layout. */
if (files.length < 50) {
  console.error(`✘ cms: only ${files.length} files matched in ${FROM}.`);
  console.error('  The bundle is code-split into ~98 files; this few means the');
  console.error('  naming changed and the lazily-loaded chunks would 404.');
  process.exit(1);
}

console.log(`cms: wrote ${files.length} files to public/admin/decap/ (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
