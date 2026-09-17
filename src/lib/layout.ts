/* Shared layout constants.

   The export pads every band with a flat 64px horizontally, which leaves only
   247px of content on a 375px phone. These add a mobile step down to 24px and
   restore 64px from `md` up. Recorded as deviation 16. */

/** Horizontal padding for every full-width band. */
export const BAND_X = 'px-6 md:px-16';

/** Vertical rhythm for a standard content band (the export's 88px). */
export const BAND_Y = 'py-14 md:py-22';
