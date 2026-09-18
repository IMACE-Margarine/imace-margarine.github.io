/**
 * The smallest YAML writer that covers this project's one YAML file.
 *
 * Decap reads `public/admin/config.yml`, but that file is generated from
 * `scripts/cms-config.mjs` so that a second, hand-maintained copy of the
 * content model cannot drift from the first. Nothing here parses YAML — only
 * writes it — which keeps the whole thing to a few lines and removes the usual
 * reason to reach for a parser dependency.
 *
 * Supported: nested objects, arrays, strings, numbers, booleans, and a
 * `$comment` key (a string or an array of lines) that becomes `#` lines above
 * its entry instead of a mapping key. That is the entire feature set the config
 * uses; anything else throws rather than emitting something subtly wrong.
 */

/* Bare where it is unambiguous, single-quoted where it is not. YAML reads
   `yes`, `no`, `on`, `off`, `y` and `n` as booleans, so those are quoted too. */
const BARE = /^[A-Za-z][\w .\/-]*$/;
const RESERVED = /^(y|n|yes|no|on|off|true|false|null|~)$/i;

const scalar = (value) => {
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value !== 'string') throw new TypeError(`Cannot write ${typeof value} as YAML`);
  if (value === '' || !BARE.test(value) || RESERVED.test(value)) {
    return `'${value.replaceAll("'", "''")}'`;
  }
  return value;
};

const comments = (value, pad) =>
  (Array.isArray(value) ? value : [value]).map((line) => `${pad}# ${line}`);

const isBranch = (value) => value !== null && typeof value === 'object';

/**
 * @param {unknown} node
 * @param {number} depth  indentation level, two spaces each
 * @returns {string[]}    lines
 */
export function toYaml(node, depth = 0) {
  const pad = '  '.repeat(depth);

  if (Array.isArray(node)) {
    return node.flatMap((item) => {
      if (!isBranch(item)) return [`${pad}- ${scalar(item)}`];
      const lines = toYaml(item, depth + 1);
      /* Hoist the item's first line onto the dash. Leading comments come out
         one level too deep, so they are re-indented to sit above the dash. */
      const first = lines.findIndex((line) => !line.trimStart().startsWith('#'));
      const head = lines.slice(0, first).map((line) => pad + line.trimStart());
      const rest = lines.slice(first);
      return [...head, `${pad}- ${rest[0].trimStart()}`, ...rest.slice(1)];
    });
  }

  return Object.entries(node).flatMap(([key, value]) => {
    if (key === '$comment') return comments(value, pad);
    if (!isBranch(value)) return [`${pad}${key}: ${scalar(value)}`];
    if (Array.isArray(value) && value.length === 0) return [`${pad}${key}: []`];
    return [`${pad}${key}:`, ...toYaml(value, depth + 1)];
  });
}

export const stringify = (node) => toYaml(node).join('\n') + '\n';
