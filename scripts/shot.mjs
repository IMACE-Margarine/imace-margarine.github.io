#!/usr/bin/env node
/**
 * Screenshots of the running site, for checking a change by eye.
 *
 *   astro dev --background
 *   pnpm shot /mythbusters /glossary
 *   pnpm shot /benefits --widths=390 --at=.aspect-video --at=2400
 *   pnpm shot /ingredients --query=ideas=1,5 --hover='nav a'
 *
 * Each path is shot at each width (default 1440 and 390). Without --at the
 * shot is the whole page; with it, one viewport-sized shot per position,
 * where a position is a scroll offset in pixels or a CSS selector (scrolled
 * to the middle of the screen, which is where the scroll-driven effects are
 * halfway, or to the top when it is taller than the screen). Shots land in $TMPDIR/shots, or --out, and their paths are
 * printed.
 *
 *   --base=URL       the site (default http://localhost:4321, astro dev)
 *   --query=a=b      appended to every path, e.g. ideas=1,5
 *   --hover=SEL      hover the first match before shooting
 *   --hide=SEL       hide matches (a floating panel, say), repeatable
 *   --motion=reduce  shoot as a visitor who asks for reduced motion
 *
 * Chromium comes from Playwright's cache (~/.cache/ms-playwright), newest
 * build first, so playwright-core never has to download a browser to match
 * its own version. `pnpm dlx playwright install chromium-headless-shell` fills an empty
 * cache.
 */

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.filter((a) => a.startsWith(`--${name}=`)).map((a) => a.slice(name.length + 3));
const paths = args.filter((a) => !a.startsWith('--'));
if (paths.length === 0) paths.push('/');

const base = flag('base')[0] ?? 'http://localhost:4321';
const query = flag('query')[0];
const widths = (flag('widths')[0] ?? '1440,390').split(',').map(Number);
const at = flag('at');
const hover = flag('hover')[0];
/* Astro's dev toolbar is always hidden: it is not part of the site. */
const hide = ['astro-dev-toolbar', ...flag('hide')];
const motion = flag('motion')[0] === 'reduce' ? 'reduce' : 'no-preference';
const out = flag('out')[0] ?? join(process.env.TMPDIR ?? tmpdir(), 'shots');
mkdirSync(out, { recursive: true });

/* The newest cached headless shell, whatever its build number. The shell
   rather than full Chromium: full Chromium's crash reporter will not start
   inside Claude Code's sandbox, and the shell renders the same pages.
   (Inside that sandbox localhost is not this machine's either, so run it
   outside the sandbox to reach the dev server.) */
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache/ms-playwright');
const executablePath = (existsSync(cache) ? readdirSync(cache) : [])
  .filter((dir) => /^chromium_headless_shell-\d+$/.test(dir))
  .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
  .flatMap((dir) =>
    ['linux-arm64', 'linux64', 'linux'].map((arch) => join(cache, dir, `chrome-headless-shell-${arch}`, 'chrome-headless-shell'))
  )
  .find(existsSync);
if (!executablePath) {
  console.error(`No Chromium in ${cache}. Run: pnpm dlx playwright install chromium-headless-shell`);
  process.exit(1);
}

const browser = await chromium.launch({ executablePath });
const slug = (text) => text.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'home';

try {
  for (const path of paths) {
    for (const width of widths) {
      const page = await browser.newPage({
        viewport: { width, height: width < 768 ? 844 : 900 },
        deviceScaleFactor: 1,
        reducedMotion: motion,
      });
      const url = new URL(path, base);
      if (query) url.search = query;
      const response = await page.goto(url.href, { waitUntil: 'networkidle' }).catch((error) => error);
      if (response instanceof Error || !response?.ok()) {
        console.error(`${url.href}: ${response instanceof Error ? response.message : response?.status()} — is the dev server running?`);
        await page.close();
        continue;
      }
      if (hide.length) await page.addStyleTag({ content: `${hide.join(',')} { display: none !important; }` });

      /* Every scroll is instant: the site sets scroll-behavior: smooth, and a
         shot taken mid-glide shows the wrong place.

         Scroll the length of the page so lazy images load, then wait for
         them and the fonts. */
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
        scrollTo({ top: 0, behavior: 'instant' });
        await document.fonts.ready;
        /* Capped: a lazy image the page never brings into view never loads. */
        const loaded = Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)))));
        await Promise.race([loaded, new Promise((r) => setTimeout(r, 5000))]);
      });

      const name = `${slug(path)}${query ? `-${slug(query)}` : ''}-${width}`;
      const shots = at.length ? at : [null];
      for (const [i, position] of shots.entries()) {
        if (position !== null) {
          await page.evaluate((p) => {
            if (/^\d+$/.test(p)) return scrollTo({ top: Number(p), behavior: 'instant' });
            const el = document.querySelector(p);
            if (!el) throw new Error(`--at: nothing matches ${p}`);
            const box = el.getBoundingClientRect();
            /* Its middle at the middle of the screen, or its top at the top
               when it is taller than the screen. */
            const offset = box.height > innerHeight ? 0 : box.height / 2 - innerHeight / 2;
            scrollTo({ top: scrollY + box.top + offset, behavior: 'instant' });
          }, position);
        }
        if (hover) await page.hover(hover);
        await page.waitForTimeout(250);
        const file = join(out, `${name}${position === null ? '' : `-at${i + 1}`}.png`);
        await page.screenshot({ path: file, fullPage: position === null });
        console.log(file);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
