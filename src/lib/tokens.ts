/* Lookup maps from content values to Tailwind classes.

   Every value is a complete, literal class string. Nothing here is assembled
   from fragments at runtime: Tailwind's scanner reads source text, so a
   constructed name like `bg-${tone}` would compile to nothing. */

/** Band tone -> background and foreground pair.

    The client likes solid, bold grounds with light type on them, so `dark`,
    `verdigris` and `dandelion` are the ones the site leans on; the three
    neutrals are the rests between them. Verdigris takes light type at 5.4:1.
    Shadow takes none that passes (3:1), which is why it is not a band tone —
    it stays in the box cycle for large type only. */
export const TONES = ['cream', 'sage', 'paper', 'dark', 'verdigris', 'dandelion'] as const;
export type Tone = (typeof TONES)[number];

export const TONE = {
  cream: 'bg-ecru text-verdigris-ink',
  sage: 'bg-sage-tint text-verdigris-ink',
  paper: 'bg-paper text-verdigris-ink',
  dark: 'bg-verdigris-ink text-ecru',
  verdigris: 'bg-verdigris text-ecru',
  dandelion: 'bg-dandelion text-verdigris-ink',
} satisfies Record<Tone, string>;

/** The surface a card sits on, by the band beneath it. Cards are always light
    with dark type, so they stand off a bold band the way a page stands off a
    desk; on a pale band they take the one pale ground the band is not using. */
export const CARD_SURFACE = {
  cream: 'bg-paper',
  sage: 'bg-paper',
  paper: 'bg-sage-tint',
  dark: 'bg-paper',
  verdigris: 'bg-paper',
  dandelion: 'bg-paper',
} satisfies Record<Tone, string>;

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
  verdigris: 'bg-paper text-verdigris-ink',
  dandelion: 'bg-paper text-verdigris-ink',
} as const;

/** A BoxGrid item spans roughly double width when its body runs long.
    The 150-character threshold is from components.md. */
export const WIDE_BOX_THRESHOLD = 150;
