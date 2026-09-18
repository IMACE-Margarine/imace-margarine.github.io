/* Lookup maps from content values to Tailwind classes.

   Every value is a complete, literal class string. Nothing here is assembled
   from fragments at runtime: Tailwind's scanner reads source text, so a
   constructed name like `bg-${tone}` would compile to nothing. */

/** Prose tone -> background and foreground pair.
    `dark` is part of the scale in components.md but unused in the export. */
export const TONE = {
  cream: 'bg-ecru text-verdigris-ink',
  sage: 'bg-sage-tint text-verdigris-ink',
  paper: 'bg-paper text-verdigris-ink',
  dark: 'bg-verdigris-ink text-ecru',
} as const;

/** BoxGrid's four-colour cycle, applied by index % 4.
    Order and foreground pairings taken from the export's rendered output. */
export const BOX_COLOURS = [
  'bg-dandelion text-verdigris-ink',
  'bg-verdigris text-ecru',
  'bg-gold-deep text-verdigris-ink',
  'bg-shadow text-ecru',
] as const;

/** The surface a BoxGrid group sits on, by the tone of the band beneath it.

    The palette has three neutral grounds — paper, ecru and sage-tint — and the
    bands cycle through all three, so a group takes whichever one its own band
    is not using. That is enough: a group only ever has to differ from the band
    it sits on and from the four saturated colours its member boxes take. */
export const GROUP_SURFACE = {
  cream: 'bg-paper',
  sage: 'bg-paper',
  paper: 'bg-ecru',
  dark: 'bg-paper text-verdigris-ink',
} as const;

/** A BoxGrid item spans roughly double width when its body runs long.
    The 150-character threshold is from components.md. */
export const WIDE_BOX_THRESHOLD = 150;
