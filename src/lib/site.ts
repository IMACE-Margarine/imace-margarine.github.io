import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import raw from '../content/site.json';

/* ---------------------------------------------------------------------------
   Site chrome — every UI string a component would otherwise hardcode.

   Labels, button text, aria-labels and fixed chrome ("Scroll", "Next") all live
   in src/content/site.json so that adding a language later is a routing change
   rather than an audit of every template.

   This is a plain import validated with Zod rather than a content collection:
   it is a single entry with a nested shape, and modelling it as a collection
   would mean either a one-item array or a union of three unrelated shapes that
   every call site has to narrow. Decap edits it as a `file` collection either
   way. Deviation 12 in docs/decisions.md.

   The nav's link list is deliberately NOT here — it is derived from the pages
   collection's title/route/order, so there is one source of truth for what
   pages exist and what they are called.
--------------------------------------------------------------------------- */

const linkSchema = z.object({
  label: z.string(),
  href: z.string(),
});

const siteSchema = z.object({
  /* The browser-tab title, which is also the headline of a search result.
     "{page}" is the page's own title. Home is called "Home" in the nav, which
     says nothing in a tab or a search result, so it has a title of its own.
     The site name is what a shared link shows beside the page's title. */
  meta: z.object({
    siteName: z.string(),
    title: z.string(),
    homeTitle: z.string(),
  }),
  nav: z.object({
    openLabel: z.string(),
    closeLabel: z.string(),
    footline: z.string(),
  }),
  hero: z.object({
    wordmark: z.string(),
    scrollCue: z.string(),
    /* Prefixes the photo placeholder caption, e.g. "Photo — field of sunflowers". */
    photoPrefix: z.string(),
  }),
  carousel: z.object({
    previousLabel: z.string(),
    nextLabel: z.string(),
  }),
  audienceChooser: z.object({
    question: z.string(),
    closeLabel: z.string(),
  }),
  quote: z.object({
    /* Decorative, and locale-specific: German sets „ and French « . In here
       rather than in the template so a second language is a content job. */
    openingMark: z.string(),
  }),
  a11y: z.object({
    skipToContent: z.string(),
  }),
  /* The 404 page: a flat hero and the next-page band pointing home. */
  notFound: z.object({
    title: z.string(),
    headline: z.string(),
    body: z.string(),
    linkSub: z.string(),
    linkLabel: z.string(),
  }),
  /* The prose of /llms.txt, which is generated from the content collections.
     Here rather than in the endpoint for the same reason as everything else in
     this file: it is copy, and a second language would need its own. */
  llms: z.object({
    title: z.string(),
    summary: z.string(),
    pagesHeading: z.string(),
    glossaryHeading: z.string(),
  }),
  footer: z.object({
    identity: z.string(),
    blurb: z.string(),
    pagesHeading: z.string(),
    legalHeading: z.string(),
    legal: z.array(linkSchema),
    factsheets: z.object({
      intro: z.string(),
      /* "{size}" is the file's size in MB, read at build time so it stays
         right when an editor replaces a PDF. */
      meta: z.string(),
      files: z.array(
        z.object({
          label: z.string(),
          /* The footer reads the file's size from disk, so a path that is not
             there would fail the build with a bare ENOENT. This says which
             field it was instead. */
          href: z.string().refine((href) => existsSync(join(process.cwd(), 'public', href)), {
            message: 'Footer → Factsheets: this file is not in public/files. Upload it again in the CMS.',
          }),
        })
      ),
    }),
    /* "{year}" is replaced at build time. Kept as a pattern rather than
       assembled in the template so the whole string stays translatable. */
    copyright: z.string(),
  }),
});

/** Throws at build time if site.json drifts from the schema. */
export const site = siteSchema.parse(raw);
