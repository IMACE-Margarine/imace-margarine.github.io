#!/usr/bin/env node
/**
 * The Decap CMS content model, and the writer for public/admin/config.yml.
 *
 *   pnpm cms:config     # regenerate public/admin/config.yml
 *   pnpm verify:cms     # fail if the file on disk is stale, or drifts from the content
 *
 * This is the content model. The admin page that loads it is public/admin/,
 * and the bundle it runs is copied in by scripts/cms-bundle.mjs.
 *
 * Why this is a module and not a hand-written .yml: the requirement is that the
 * config stay in sync with the Zod schemas, and two hand-maintained copies of a
 * content model drift. As data it can be checked — `scripts/verify-cms.mjs`
 * asserts that every field the content actually uses is editable here, and that
 * the committed YAML is what this file produces.
 *
 * Generating it *from* the Zod schemas was the other option and was not taken:
 * a Decap field needs a label, a widget choice (`string` vs `text` vs
 * `markdown`, which Zod cannot know), a hint and a required flag, so the
 * annotations would have had to live somewhere anyway — and half a generator
 * plus half a table is harder to follow than one honest table.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stringify } from './cms-yaml.mjs';
import { MAX_BOXES, TONES } from '../src/lib/tokens.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

/* ------------------------------------------------------------ field helpers */

const str = (name, label, extra = {}) => ({ label, name, widget: 'string', ...extra });
const text = (name, label, extra = {}) => ({ label, name, widget: 'text', ...extra });
const md = (name, label, extra = {}) => ({ label, name, widget: 'markdown', ...extra });
const bool = (name, label, extra = {}) => ({ label, name, widget: 'boolean', ...extra });
const image = (name, label, extra = {}) => ({ label, name, widget: 'image', ...extra });
const file = (name, label, extra = {}) => ({ label, name, widget: 'file', ...extra });
const select = (name, label, options, extra = {}) => ({
  label, name, widget: 'select', options, ...extra,
});
const object = (name, label, fields, extra = {}) => ({
  label, name, widget: 'object', fields, ...extra,
});
const list = (name, label, fields, extra = {}) => ({
  label, name, widget: 'list', fields, ...extra,
});

/** A list of plain strings, which Decap writes as an array of scalars. */
const stringList = (name, label, itemLabel, extra = {}) => ({
  label, name, widget: 'list', field: str('line', itemLabel), ...extra,
});

const optional = { required: false };

/* Repeated across blocks. Keeping them as one definition each means a widget
   choice is made once, not eleven times. */
/* The heading rule lives in the hints, not in a build check: a check would
   fail editors' deploys over a matter of style. */
const CASE_HINT =
  'Sentence case: capitalise only the first word and proper nouns. No full stop at the end; a question mark is fine.';
const EYEBROW = str('eyebrow', 'Eyebrow', {
  ...optional,
  hint: 'Small label above the heading, with the yellow mark before it. Write it in sentence case; it is shown in capitals.',
});
const HEADING = str('heading', 'Heading', { ...optional, hint: CASE_HINT });
const SOURCES = stringList('sources', 'Sources', 'Citation line', {
  ...optional,
  hint: 'Printed small and muted under the block. One line per citation.',
});
/* The list comes from src/lib/tokens.ts, the one place it is written down, so
   a tone added there appears in the dropdown without a second edit here. */
const TONE_HINT =
  'Neighbouring blocks with the same background read as one section, with no seam between them. Give two blocks the same one to group them. Dandelion is for callouts ("Did you know?"); citrus, the deeper yellow, is for whole sections.';
const TONE = select('tone', 'Background', TONES, { hint: TONE_HINT });
const TONE_OPTIONAL = select('tone', 'Background', TONES, { ...optional, hint: TONE_HINT });

const TITLE_BODY = [str('title', 'Title', { hint: CASE_HINT }), md('body', 'Body')];

/* A photograph. Every block or item that takes one takes all three fields, so
   the widget choices are made once.

   Alt text is `required: false` here and required by the content schema the
   moment a photograph is set — Decap cannot make one field's requiredness
   depend on another's value, the same limitation noted on MediaText below. The
   hint is what an editor sees instead of an inline error. */
const PHOTO = [
  str('photoLabel', 'Photo direction', {
    ...optional,
    hint: 'Describes the photograph this slot stands in for, until there is one. Leave empty for a flat colour band.',
  }),
  image('photoSrc', 'Photograph', {
    ...optional,
    hint: 'Replaces the placeholder. Upload any size of photograph; the site makes the smaller copies. Do not delete a photograph from the media library while a block still uses it: the block then shows without its picture until you upload another.',
  }),
  str('photoAlt', 'Alt text', {
    ...optional,
    hint: 'What the photograph shows, for someone who cannot see it. Required once a photograph is set: leaving it empty fails the build.',
  }),
];

/* ------------------------------------------------------------- block types */

/* Each entry becomes one option in the "add block" menu. `name` is written to
   the block's `component` key, so it matches the component file exactly.
   `anchor` sits beside `props`, which is why every type declares both. */
const ANCHOR = str('anchor', 'Anchor', {
  ...optional,
  hint: 'Makes this block the target of an in-page link, as /page#anchor. Set once — changing it breaks any link already pointing at it.',
});

const blockType = (name, summary, fields, note) => ({
  ...(note ? { $comment: note } : {}),
  label: name,
  name,
  widget: 'object',
  summary,
  /* A block with no settings declares no props object at all. Decap rejects an
     object widget whose field list is empty, so there is nothing to wrap. */
  fields: fields.length ? [ANCHOR, object('props', name, fields)] : [ANCHOR],
});

const BLOCK_TYPES = [
  blockType('Hero', '{{fields.props.headline}}', [
    EYEBROW,
    str('headline', 'Headline', { hint: CASE_HINT }),
    bool('oversized', 'Oversized headline', {
      ...optional,
      hint: 'For a one-word headline, like the Home page\'s "Margarine": sets it near the width of the screen. A longer headline would break across lines word by word.',
    }),
    md('body', 'Body'),
    ...PHOTO,
  ]),

  blockType('Prose', '{{fields.props.heading}}', [
    select('variant', 'Variant', ['section', 'callout'], {
      hint: 'Section is reading copy. Callout sets a fact apart from it ("Did you know?", a chef\'s note): a strong background, larger type, a rule down the side.',
    }),
    TONE,
    select('accent', 'Panel colour', TONES, {
      ...optional,
      hint: 'Callout only. Shows it as a panel of this colour inside its Background, instead of a band of its own. Give it the same Background as the blocks around it and it becomes part of their section.',
    }),
    EYEBROW,
    HEADING,
    md('body', 'Body'),
    SOURCES,
  ]),

  blockType(
    'MediaText',
    '{{fields.props.heading}}',
    [
      TONE_OPTIONAL,
      EYEBROW,
      str('heading', 'Heading', { hint: CASE_HINT }),
      md('body', 'Body'),
      ...PHOTO,
      list('timelineItems', 'Timeline', [str('year', 'Year'), text('text', 'Text')], optional),
      bool('reverse', 'Photo on the left', optional),
      SOURCES,
    ],
    [
      'Fill in a photograph, a Timeline, or both. With a photograph, the block is',
      'text beside it; with a Timeline, text beside that; with both, the',
      'photograph goes under the text and the Timeline takes the second column.',
      'A photo direction counts as a photograph. Filling neither is allowed:',
      'the text is then shown on its own.',
    ]
  ),

  blockType('BoxGrid', '{{fields.props.heading}}', [
    TONE_OPTIONAL,
    EYEBROW,
    HEADING,
    md('intro', 'Intro', optional),
    list(
      'items',
      'Boxes',
      [
        str('title', 'Title', { ...optional, hint: `Optional. Leave empty for a box of text alone. ${CASE_HINT}` }),
        md('body', 'Body'),
        ...PHOTO,
      ],
      {
        summary: '{{fields.title}}',
        max: MAX_BOXES,
        hint: 'Four at most: up to three are stacked, four are laid out two by two. For a longer list use a Carousel.',
      }
    ),
    SOURCES,
  ]),

  blockType('Carousel', '{{fields.props.heading}}', [
    TONE_OPTIONAL,
    EYEBROW,
    HEADING,
    md('intro', 'Intro', optional),
    select(
      'imageStyle',
      'Card photographs',
      [
        { label: 'At the bottom of the card', value: 'bottom' },
        { label: 'As the card background', value: 'background' },
      ],
      {
        ...optional,
        default: 'bottom',
        hint: 'Applies to every card in this carousel that has a photograph. Background cards put the text over the picture, so check each one is readable.',
      }
    ),
    list('items', 'Cards', [...TITLE_BODY, str('href', 'Links to', optional), ...PHOTO], {
      summary: '{{fields.title}}',
    }),
    SOURCES,
  ]),

  blockType('Quote', '{{fields.props.quote}}', [
    text('quote', 'Quote'),
    str('attribution', 'Attribution'),
  ]),

  blockType('StatsTable', 'Comparison table', [
    EYEBROW,
    HEADING,
    str('colA', 'First column'),
    str('colB', 'Second column'),
    list('rows', 'Rows', [str('label', 'Row label'), text('a', 'First column'), text('b', 'Second column')], {
      summary: '{{fields.label}}',
    }),
    SOURCES,
  ]),

  blockType('StatsTiles', 'Figure tiles', [
    TONE_OPTIONAL,
    EYEBROW,
    HEADING,
    list('tiles', 'Tiles', [str('value', 'Figure'), text('label', 'Label')], {
      summary: '{{fields.value}}',
    }),
    SOURCES,
  ]),

  blockType('PullStat', '{{fields.props.text}}', [
    TONE_OPTIONAL,
    text('text', 'Text', {
      hint: 'One sentence, with each figure between two asterisks on each side: "reduce LDL cholesterol by **7 to 12%**". The figures are set large and bold.',
      pattern: ['\\*\\*[^*]+\\*\\*', 'Mark at least one figure between two asterisks on each side, like **7 to 12%**.'],
    }),
  ]),

  blockType('AudienceChooser', 'Audience pop-up', [
    md('intro', 'Intro', optional),
    str('labelA', 'First button'),
    str('anchorA', 'First button jumps to'),
    str('labelB', 'Second button'),
    str('anchorB', 'Second button jumps to'),
  ]),

  blockType('Photo', '{{fields.props.photoAlt}}{{fields.props.photoLabel}}', [
    PHOTO[0],
    image('photoSrc', 'Photograph', {
      hint: 'Upload any size of photograph; the site makes the smaller copies. Required: this block is only a photograph. Do not delete it from the media library while the block uses it, or the block disappears from the page.',
    }),
    str('photoAlt', 'Alt text', {
      hint: 'What the photograph shows, for someone who cannot see it. Required.',
    }),
  ], [
    'A full-bleed photograph between sections: edge to edge, one fixed ratio,',
    'no caption. Whatever is uploaded is cropped to the ratio, so any photograph',
    'fits any box. The photograph is required.',
  ]),

  blockType('CTANext', '{{fields.props.label}}', [
    str('sub', 'Small label above'),
    str('label', 'Link text'),
    str('href', 'Links to'),
  ]),

  blockType(
    'GlossaryList',
    'Glossary entries',
    [],
    [
      'Takes no settings: the entries come from the Glossary collection, and',
      'the page heading belongs to the Hero above it. It therefore has no props',
      'object — Decap refuses to load a config with an empty object widget, and',
      'inventing a field to satisfy it would put a setting on a block that has',
      'none.',
    ]
  ),
];

/* ------------------------------------------------------------- collections */

const PAGES = {
  $comment: [
    'The seven pages are fixed: the nav, the meta description and the',
    '"next page" chain are all derived from this collection, so adding or',
    'deleting one here is a code change, not a content edit.',
  ],
  name: 'pages',
  label: 'Pages',
  folder: 'src/content/pages',
  extension: 'json',
  format: 'json',
  create: false,
  delete: false,
  identifier_field: 'title',
  fields: [
    str('title', 'Title', { hint: `Shown in the nav and in the browser tab. ${CASE_HINT}` }),
    str('route', 'URL path', {
      hint: 'Without slashes; empty for the home page. Changing it breaks every link to this page, inbound and internal.',
    }),
    { label: 'Order', name: 'order', widget: 'number', value_type: 'int', hint: 'Position in the nav and in the "next page" chain.' },
    text('description', 'Meta description', {
      ...optional,
      hint: 'The summary under the title in search results and in a shared link’s preview. About 120 to 160 characters.',
    }),
    {
      label: 'Blocks',
      name: 'blocks',
      widget: 'list',
      typeKey: 'component',
      types: BLOCK_TYPES,
    },
  ],
};

/* "Glossary terms", not "Glossary": the Glossary page, its heading and intro,
   is under Pages, and two sidebar entries with one name send an editor to the
   wrong one. */
const GLOSSARY = {
  name: 'glossary',
  label: 'Glossary terms',
  label_singular: 'Glossary term',
  folder: 'src/content/glossary',
  extension: 'md',
  create: true,
  identifier_field: 'term',
  slug: '{{fields.slug}}',
  fields: [
    str('term', 'Term'),
    str('slug', 'Anchor', {
      hint: 'Set once and never changed: it is the /glossary#anchor that other pages link to. Deliberately not derived from the term, so rewording a term cannot break a link.',
    }),
    md('body', 'Definition'),
  ],
};

const SITE = {
  $comment: [
    'Every fixed string on the site that is not page content: button labels,',
    'aria-labels, the footer. Nothing is typed into a template, so translating',
    'the site later is a content job rather than a code audit.',
  ],
  name: 'site',
  label: 'Site chrome',
  files: [
    {
      name: 'site',
      label: 'Site chrome',
      file: 'src/content/site.json',
      fields: [
        object('meta', 'Page titles', [
          str('siteName', 'Site name', { hint: 'Shown beside the page’s title when a link to the site is shared.' }),
          str('title', 'Title pattern', {
            hint: 'The title in the browser tab and in search results. Use {page} for the page’s own title.',
          }),
          str('homeTitle', 'Home page title', {
            hint: 'Used for the home page instead of the pattern, since “Home” says nothing in a search result.',
          }),
        ]),
        object('nav', 'Navigation', [
          str('openLabel', 'Open menu label'),
          str('closeLabel', 'Close menu label'),
          str('footline', 'Line under the menu'),
        ]),
        object('hero', 'Hero', [
          str('wordmark', 'Wordmark'),
          str('scrollCue', 'Scroll cue'),
          str('photoPrefix', 'Photo caption prefix'),
        ]),
        object('carousel', 'Carousel', [
          str('previousLabel', 'Previous button label'),
          str('nextLabel', 'Next button label'),
        ]),
        object('audienceChooser', 'Audience chooser', [
          str('question', 'Question'),
          str('closeLabel', 'Close button label'),
        ]),
        object('quote', 'Pull quote', [
          str('openingMark', 'Opening mark', { hint: 'The large decorative quotation mark. Locale-specific — German sets „ and French «.' }),
        ]),
        object('a11y', 'Accessibility', [str('skipToContent', 'Skip link')]),
        object('notFound', 'Page not found (404)', [
          str('title', 'Title', { hint: 'In the browser tab, through the title pattern.' }),
          str('headline', 'Headline', { hint: CASE_HINT }),
          md('body', 'Body'),
          str('linkSub', 'Line above the link home'),
          str('linkLabel', 'Link home'),
        ], { hint: 'The page a visitor sees at an address the site does not have.' }),
        object('llms', '/llms.txt', [
          str('title', 'Title'),
          text('summary', 'Summary'),
          str('pagesHeading', 'Pages section heading'),
          str('glossaryHeading', 'Glossary section heading'),
        ], { hint: 'The prose of /llms.txt. Its links and their descriptions come from the pages and the glossary.' }),
        object('footer', 'Footer', [
          str('identity', 'Name'),
          text('blurb', 'Blurb'),
          str('pagesHeading', 'Pages column heading'),
          str('legalHeading', 'Legal column heading'),
          list('legal', 'Legal links', [str('label', 'Label'), str('href', 'URL')], {
            summary: '{{fields.label}}',
          }),
          object('factsheets', 'Factsheets', [
            text('intro', 'Line above the links'),
            str('meta', 'File type and size', { hint: 'Shown after each link. Use {size} for the file size in MB; it is read from the file.' }),
            list('files', 'Files', [
              str('label', 'Link text'),
              /* Its own folder, so PDFs do not land among the photographs.
                 Decap converts only image uploads (media_processing checks the
                 MIME type), so a PDF is committed as uploaded. No URL entry:
                 the build checks the file exists, which it cannot for a link
                 elsewhere. */
              file('href', 'PDF', {
                media_folder: '/public/files',
                public_folder: '/files',
                choose_url: false,
                hint: 'To replace a guide, upload the new PDF here. The file name is what a reader’s download is saved as. The picture on the link is the PDF’s first page.',
              }),
            ], { summary: '{{fields.label}}' }),
          ]),
          str('copyright', 'Copyright', { hint: 'Use {year} for the current year.' }),
        ]),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ config */

export const config = {
  $comment: [
    'Generated by scripts/cms-config.mjs — edit that file, then run',
    '`pnpm cms:config`. `pnpm verify:cms` fails the build if this copy is stale.',
  ],

  /* The github backend: an editor needs a GitHub account with write access
     to the repo below, and each save is a commit in their name.

     Signing in goes through cms-auth/worker.js, a Cloudflare Worker, since
     GitHub Pages runs no server. base_url is its address:
     Decap opens <base_url>/auth in the sign-in popup, and accepts the token
     only from that origin. `public_repo` is the narrowest scope that can
     commit to a public repo; Decap's default, `repo`, would also give the
     CMS every private repo the editor can reach. Moving the site to another
     account changes repo and base_url (docs/running.md). */
  backend: {
    name: 'github',
    repo: 'IMACE-Margarine/imace-margarine.github.io',
    branch: 'main',
    base_url: 'https://margarine-cms-auth.imace-margarine-webmaster.workers.dev',
    auth_scope: 'public_repo',
  },

  /* Lets `npx decap-server` stand in for the backend, so the model can be
     opened and saved against the working copy without GitHub and without a
     deploy. Ignored in production — Decap only looks for the proxy on
     localhost. */
  local_backend: true,

  media_folder: 'public/images',
  public_folder: '/images',

  /* Transforms an upload in the browser, before it is committed. Without this
     the first thing an editor does is put a 6 MB camera original in git, where
     it stays for good.

     No `width`. It reads as a cap but is not one: Decap's getTargetDimensions
     applies it unconditionally, so a 900px photograph would be drawn onto a
     2400px canvas — larger in git and blurrier on the page than the original.
     Format and quality do the useful work, and the build makes the smaller
     copies a page offers from whatever is committed (src/lib/photos.ts). */
  media_processing: {
    enabled: true,
    format: { enabled: true, default: 'webp' },
    quality: 80,
    strip_metadata: true,
  },

  collections: [PAGES, GLOSSARY, SITE],
};

export const OUT = join(root, 'public/admin/config.yml');
export const yaml = () => stringify(config);

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, yaml());
  console.log(`cms: wrote public/admin/config.yml (${BLOCK_TYPES.length} block types)`);
}
