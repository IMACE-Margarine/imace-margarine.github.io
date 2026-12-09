// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { photoVariants } from './scripts/photo-variants.mjs';

/* ---------------------------------------------------------------------------
   Fonts — self-hosted and fully hermetic.

   Files come from the @fontsource/* packages in node_modules, so they are
   pinned by the lockfile and the build never touches the network.

   We use the `local` provider rather than `npm`/`fontsource` deliberately:
   those resolve a package's index.css, which carries weight 400 in every
   subset. The configured `weights`/`subsets` are then silently ignored —
   headlines render faux-bold and Cyrillic/Greek/Vietnamese files ship on an
   English-only site. Listing variants explicitly gives exact weights, exact
   subsets, and correct unicode-range gating.

   Ranges are copied verbatim from the fontsource packages.
--------------------------------------------------------------------------- */
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

// Carries U+2260 (≠), used in two BoxGrid titles on /ingredients. unicode-range
// gates the download, so it only loads on pages containing such a glyph.
const MATH =
  'U+0302-0303,U+0305,U+0307-0308,U+0310,U+0312,U+0315,U+031A,U+0326-0327,U+032C,U+032F-0330,U+0332-0333,U+0338,U+033A,U+0346,U+034D,U+0391-03A1,U+03A3-03A9,U+03B1-03C9,U+03D1,U+03D5-03D6,U+03F0-03F1,U+03F4-03F5,U+2016-2017,U+2034-2038,U+203C,U+2040,U+2043,U+2047,U+2050,U+2057,U+205F,U+2070-2071,U+2074-208E,U+2090-209C,U+20D0-20DC,U+20E1,U+20E5-20EF,U+2100-2112,U+2114-2115,U+2117-2121,U+2123-214F,U+2190,U+2192,U+2194-21AE,U+21B0-21E5,U+21F1-21F2,U+21F4-2211,U+2213-2214,U+2216-22FF,U+2308-230B,U+2310,U+2319,U+231C-2321,U+2336-237A,U+237C,U+2395,U+239B-23B7,U+23D0,U+23DC-23E1,U+2474-2475,U+25AF,U+25B3,U+25B7,U+25BD,U+25C1,U+25CA,U+25CC,U+25FB,U+266D-266F,U+27C0-27FF,U+2900-2AFF,U+2B0E-2B11,U+2B30-2B4C,U+2BFE,U+3030,U+FF5B,U+FF5D,U+1D400-1D7FF,U+1EE00-1EEFF';

/**
 * One @font-face per weight, pointing straight at the packaged woff2.
 *
 * Astro types a family's variants as a non-empty list; `map` cannot say that,
 * so the first weight is mapped on its own.
 * @param {string} family  fontsource package name, e.g. 'noto-serif'
 * @param {[number, ...number[]]} weights
 * @param {string} subset  'latin' | 'math'
 * @param {string} range   matching unicode-range
 */
const variants = (family, [first, ...rest], subset, range) => {
  /** @param {number} weight */
  const variant = (weight) => ({
    src: /** @type {[string]} */ ([
      `./node_modules/@fontsource/${family}/files/${family}-${subset}-${weight}-normal.woff2`,
    ]),
    weight,
    style: /** @type {const} */ ('normal'),
    unicodeRange: /** @type {[string]} */ ([range]),
  });
  /** @type {[ReturnType<typeof variant>, ...ReturnType<typeof variant>[]]} */
  const list = [variant(first), ...rest.map(variant)];
  return list;
};

const local = fontProviders.local();

/* `astro dev` serves a file in public/ only at its exact path, so the CMS at
   public/admin/index.html answered /admin/index.html and 404'd on /admin and
   /admin/. GitHub Pages and `astro preview` resolve the directory themselves;
   this gives the dev server the same URLs. Dev only: a build never sees it. */
/** @type {import('vite').Plugin} */
const adminIndex = {
  name: 'admin-index',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query] = (req.url ?? '').split('?');
      if (path === '/admin' || path === '/admin/') {
        req.url = `/admin/index.html${query ? `?${query}` : ''}`;
      }
      next();
    });
  },
};

// https://astro.build/config
export default defineConfig({
  // Used for canonical URLs, the sitemap and the absolute links in /llms.txt.
  // www is the primary domain: GitHub Pages redirects the bare domain to it,
  // so this must match the Pages custom domain or every canonical URL points
  // at a redirect (docs/running.md, "The domain").
  site: 'https://www.margarines.org',

  fonts: [
    {
      name: 'Inter',
      cssVariable: '--font-inter',
      provider: local,
      fallbacks: ['system-ui', 'sans-serif'],
      options: { variants: variants('inter', [400, 500, 600, 700], 'latin', LATIN) },
    },
    {
      name: 'Noto Serif',
      cssVariable: '--font-noto-serif',
      provider: local,
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          // 700/900 for headings, plus 400 for the pull quote: set at 700 it
          // would be far heavier than the design.
          ...variants('noto-serif', [400, 700, 900], 'latin', LATIN),
          ...variants('noto-serif', [400, 700, 900], 'math', MATH),
        ],
      },
    },
  ],

  /* Writes the photograph copies the built pages ask for; see src/lib/photos.ts. */
  integrations: [photoVariants()],

  vite: {
    plugins: [tailwindcss(), adminIndex],
  },
});
