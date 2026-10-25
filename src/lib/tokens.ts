/* Lookup maps from content values to Tailwind classes.

   Every value is a complete, literal class string. Nothing here is assembled
   from fragments at runtime: Tailwind's scanner reads source text, so a
   constructed name like `bg-${tone}` would compile to nothing. */

/** Texture for a ground that carries light type: the grain (deviation 48),
    multiplied into the colour beneath it so it only ever darkens. */
export const BOLD_GROUND = 'bg-(image:--grain) bg-blend-multiply';
/** The darkest ground: verdigris-ink, under the dark bands, the quote, the
    next-page band and the flat hero. It takes the lustre as well, laid over
    the grain (deviation 49). */
export const DARK_GROUND = 'bg-[image:var(--lustre),var(--grain)] [background-blend-mode:normal,multiply]';

/** Band tone -> background and foreground pair.

    The client likes solid, bold grounds with light type on them, so `dark`,
    `verdigris` and `dandelion` are the ones the site leans on; the three
    neutrals are the rests between them. `citrus` is a second, saturated yellow
    for whole sections (deviation 54): dandelion stays the callouts' own. Both
    yellows take dark type. Verdigris takes light type at 5.4:1.
    The palette's other primary, shadow, takes none that passes (3:1), which is
    why it is not a band tone, nor in the theme at all. */
export const TONES = ['cream', 'sage', 'paper', 'dark', 'verdigris', 'dandelion', 'citrus'] as const;
export type Tone = (typeof TONES)[number];

export const TONE = {
  cream: 'bg-ecru text-verdigris-ink',
  sage: 'bg-sage-tint text-verdigris-ink',
  paper: 'bg-paper text-verdigris-ink',
  dark: `bg-verdigris-ink text-ecru ${DARK_GROUND}`,
  verdigris: `bg-verdigris text-ecru ${BOLD_GROUND}`,
  dandelion: 'bg-dandelion text-verdigris-ink',
  citrus: 'bg-citrus text-verdigris-ink',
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
  citrus: 'bg-paper',
} satisfies Record<Tone, string>;

/** A key-figure tile: the one place a strong colour block is still used, so
    the figures that matter stand out. Light-on-verdigris on any pale band and on
    the dark one; flipped to dark-on-dandelion on a verdigris band so it does
    not vanish into its own ground. */
export const TILE = {
  cream: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
  sage: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
  paper: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
  dark: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
  verdigris: { surface: 'bg-dandelion text-verdigris-ink', figure: 'text-verdigris-ink' },
  dandelion: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
  citrus: { surface: 'bg-verdigris text-ecru', figure: 'text-dandelion' },
} satisfies Record<Tone, { surface: string; figure: string }>;

/** The most boxes a BoxGrid holds. Boxes are for short lists; anything longer
    is a Carousel (short, parallel items) or a BulletList (explanatory ones). */
export const MAX_BOXES = 3;
