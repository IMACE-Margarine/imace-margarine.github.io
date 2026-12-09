/* Shared layout constants.

   Bands are padded 64px horizontally from `md` up, and 24px below it: a flat
   64px would leave only 247px of content on a 375px phone. */

/** Horizontal padding for every full-width band. */
export const BAND_X = 'px-6 md:px-16';

/** Vertical padding of a band: 88px, stepped down on a phone.

    A band that shares its tone with the one above is part of the same section:
    it drops its top padding so the two read as one continuous ground, not as
    two sections that happen to match. And a band that the next one joins gives
    up most of its bottom padding, so the parts of a section sit a paragraph
    apart, not a whole section apart. */
export const bandY = (joined = false, joinedNext = false) =>
  `${joined ? 'pt-0' : 'pt-14 md:pt-22'} ${joinedNext ? 'pb-10 md:pb-14' : 'pb-14 md:pb-22'}`;

/** The shape of a full-bleed photo box. One ratio for every box on the site, so
    a photograph can be dropped into any of them without re-cropping the page
    around it; `object-cover` does the cropping. */
export const PHOTO_BOX_RATIO = 'aspect-video';
