/**
 * The complete list of places where the site does not say exactly what the
 * wireframe document says.
 *
 * The wireframe text is the final copy, so this file is deliberately tiny and
 * deliberately central: `scripts/seed-content.mjs` applies it on the way in and
 * `scripts/verify-copy.mjs` applies it before checking, which means a change
 * here is the only way a word can differ from the client's document without the
 * verifier failing. Anything not listed below reaches the page verbatim.
 */

/** Typing corrected on the client's behalf. Each one is a missing space, bar
    the last, which is a designer's note left inside a button label. */
export const CORRECTIONS = [
  {
    from: 'in:Saturated fatty acid',
    to: 'in: Saturated fatty acid',
    where: 'the WHO citation captioning the butter/margarine table, /benefits',
  },
  {
    from: 'cardiovascular disease.These fats',
    to: 'cardiovascular disease. These fats',
    where: 'the "Trans fats (TFA)" box, /benefits',
  },
  /* Not a typo — a font limitation, and the only fix that does not leave two
     typefaces side by side. U+2153 (⅓) is in no Noto Serif subset: not latin,
     not latin-ext, not math, whose range stops at U+214F. It falls back to
     Georgia, directly above a U+00BD (½) that renders in Noto Serif, both at
     44px on /planet. Written as digits and set with the font's own `frac`
     feature, both tiles render as true fractions in Noto Serif. */
  { from: '⅓', to: '1/3', where: 'the carbon-footprint tile, /planet' },
  { from: '½', to: '1/2', where: 'the land-use tile, /planet' },
  /* An instruction to the document's own reader, typed into the label of the
     second audience button — "i will highlight it later on in this document".
     It is not copy, and printed on a button it reads as a mistake. */
  {
    from: ' (section later in this page - i will highlight it later on in this document)',
    to: '',
    where: 'the second audience button, /professionals',
  },
];

/**
 * Typography. The document was typed in Word with dashes and spacing as they
 * came out of the keyboard; these are the two conventions a typeset page
 * applies to any manuscript, and neither changes a word:
 *
 *   --   a double hyphen is an em dash. The client uses both, 24 times and 7.
 *   "  " runs of spaces — usually after a full stop — collapse to one. HTML
 *        would collapse them anyway; doing it here keeps headings such as
 *        "Sustainable Sourcing:  Our Commitment" from rendering with the gap.
 */
const typography = (s) => s.replace(/--/g, '—').replace(/ {2,}/g, ' ');

/** Applies every correction above to one string. */
export const applyCopyFixes = (s) =>
  typography(CORRECTIONS.reduce((t, { from, to }) => t.split(from).join(to), s));

/** Applies them to every string in a nested structure, in place of the original. */
export const deepFix = (value) =>
  typeof value === 'string'
    ? applyCopyFixes(value)
    : Array.isArray(value)
      ? value.map(deepFix)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepFix(v)]))
        : value;
