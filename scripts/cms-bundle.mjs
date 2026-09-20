#!/usr/bin/env node
/**
 * Puts the Decap CMS bundle where the admin page can load it.
 *
 *   pnpm cms:bundle     # copy node_modules/decap-cms/dist → public/admin/
 *
 * `pnpm build` runs this first, so a deploy always ships the bundle that the
 * lockfile pins. Locally it only needs running once — the file persists in
 * public/admin/, so `astro dev` serves /admin/ without it running again.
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
 * The output is gitignored: it is a build artifact of a pinned dependency, in
 * the same way dist/ is, and 5 MB of minified JavaScript is not something to
 * keep versions of in git history.
 */

import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const FROM = join(root, 'node_modules/decap-cms/dist/decap-cms.js');
const TO = join(root, 'public/admin/decap-cms.js');

if (!existsSync(FROM)) {
  console.error('✘ cms: node_modules/decap-cms/dist/decap-cms.js is missing.');
  console.error('  Run `pnpm install` — decap-cms is a devDependency, so an');
  console.error('  install made with --prod will not have fetched it.');
  process.exit(1);
}

mkdirSync(dirname(TO), { recursive: true });
copyFileSync(FROM, TO);

const mb = (statSync(TO).size / 1024 / 1024).toFixed(1);
console.log(`cms: wrote public/admin/decap-cms.js (${mb} MB)`);
