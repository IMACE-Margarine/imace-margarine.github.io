import { getCollection } from 'astro:content';

/* The collections in the order the site presents them. Several templates list
   the pages or the glossary, and each one sorting for itself is how two of them
   come to disagree. */

/** Every page, in nav order. */
export const pagesInOrder = async () =>
  (await getCollection('pages')).sort((a, b) => a.data.order - b.data.order);

/** The nav and footer's link list: every page, in nav order. */
export const pageLinks = async () =>
  (await pagesInOrder()).map((page) => ({ label: page.data.title, href: `/${page.data.route}` }));

/** Every glossary entry, alphabetically by term. */
export const glossaryInOrder = async () =>
  (await getCollection('glossary')).sort((a, b) => a.data.term.localeCompare(b.data.term));
