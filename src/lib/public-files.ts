import { existsSync } from 'node:fs';
import { join } from 'node:path';

/* Whether a file the content points at is in public/. An editor can delete a
   photograph or a PDF from the CMS's media library while a page still uses it,
   and the CMS cannot tell them. The content schemas use this to leave the
   missing file out, so the page is built as if its field had been cleared,
   rather than failing the editor's deploy. */
export const publicFileExists = (path: string) => existsSync(join(process.cwd(), 'public', decodeURI(path)));
