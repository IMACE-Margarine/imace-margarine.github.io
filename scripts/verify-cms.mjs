#!/usr/bin/env node
/**
 * Asserts that the CMS can edit the content the site actually has.
 *
 *   pnpm verify:cms
 *
 * Three checks, each aimed at a failure that is silent:
 *
 * 1. Every component and every field present in src/content/ is declared in
 *    the model. A field Decap does not know about is not shown to the editor
 *    and is dropped from the file the moment they save that block — the copy
 *    disappears and nothing fails. This is the direction that needs a guard.
 *
 *    The opposite direction does not: a field declared here but absent from
 *    the Zod schema produces a key the schema rejects, and the next build says
 *    so out loud.
 *
 * 2. The config has no empty field list, which Decap refuses to load.
 *
 * 3. public/admin/config.yml is what scripts/cms-config.mjs currently produces.
 *    Without this the generated file is just a copy that can be edited in place
 *    and fall behind, which is the drift the generator exists to prevent.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, yaml, OUT } from './cms-config.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const problems = [];

/* ------------------------------------------- 1. what the model can edit */

const collection = (name) => config.collections.find((c) => c.name === name);
const fieldNames = (fields) => new Set((fields ?? []).map((f) => f.name));

const blocks = collection('pages').fields.find((f) => f.name === 'blocks');
const declared = new Map(
  blocks.types.map((type) => {
    /* A block type with no settings has no props object — see cms-config.mjs. */
    const props = type.fields.find((f) => f.name === 'props');
    return [type.name, { block: fieldNames(type.fields), props: fieldNames(props?.fields) }];
  })
);

/** Walks a value against a field list, so nested lists are checked too. */
function checkValue(where, value, fields) {
  if (Array.isArray(value)) {
    for (const entry of value) checkValue(where, entry, fields);
    return;
  }
  if (value === null || typeof value !== 'object') return;
  const names = fieldNames(fields);
  for (const [key, child] of Object.entries(value)) {
    if (!names.has(key)) {
      problems.push(`${where}: no CMS field for "${key}"`);
      continue;
    }
    const field = fields.find((f) => f.name === key);
    if (field.fields) checkValue(`${where}.${key}`, child, field.fields);
  }
}

for (const file of readdirSync(join(root, 'src/content/pages'))) {
  const page = JSON.parse(readFileSync(join(root, 'src/content/pages', file), 'utf8'));
  const pageFields = collection('pages').fields;
  for (const key of Object.keys(page)) {
    if (!fieldNames(pageFields).has(key)) problems.push(`pages/${file}: no CMS field for "${key}"`);
  }

  for (const [index, block] of page.blocks.entries()) {
    const type = declared.get(block.component);
    if (!type) {
      problems.push(`pages/${file} block ${index}: no CMS block type for "${block.component}"`);
      continue;
    }
    const where = `pages/${file} block ${index} (${block.component})`;
    for (const key of Object.keys(block)) {
      if (key !== 'component' && !type.block.has(key)) problems.push(`${where}: no CMS field for "${key}"`);
    }
    const props = blocks.types
      .find((t) => t.name === block.component)
      .fields.find((f) => f.name === 'props');
    if (props) {
      checkValue(`${where} props`, block.props, props.fields);
    } else if (block.props && Object.keys(block.props).length) {
      /* The type declares no settings, so anything stored under props is
         invisible to the editor and dropped on the next save. */
      problems.push(`${where}: has props, but the CMS block type declares none`);
    }
  }
}

const site = JSON.parse(readFileSync(join(root, 'src/content/site.json'), 'utf8'));
checkValue('site.json', site, collection('site').files[0].fields);

for (const file of readdirSync(join(root, 'src/content/glossary'))) {
  const frontmatter = readFileSync(join(root, 'src/content/glossary', file), 'utf8')
    .split('---')[1] ?? '';
  const keys = [...frontmatter.matchAll(/^(\w+):/gm)].map((m) => m[1]);
  const names = fieldNames(collection('glossary').fields);
  for (const key of keys) {
    if (!names.has(key)) problems.push(`glossary/${file}: no CMS field for "${key}"`);
  }
  if (!names.has('body')) problems.push('glossary: no CMS field for the definition body');
}

/* --------------------------------------- 2. what Decap will refuse to load */

/* Decap validates config.yml against a JSON schema in the browser and refuses
   to start if it fails — the editor gets "Error loading the CMS configuration"
   and nothing else. Every `fields` and `types` array in that schema carries
   `minItems: 1`, so one empty list anywhere takes the whole admin down.

   That is exactly the kind of failure this file exists to catch before a
   deploy: it cannot be seen from the generated YAML by reading it, and nothing
   else in the build looks at the config's shape. Checked here rather than
   guessed at — the constraint is in decap-cms-core's constants/configSchema.js. */
const emptyLists = (node, path = 'config') => {
  if (Array.isArray(node)) {
    return node.flatMap((child, i) => emptyLists(child, `${path}[${i}]`));
  }
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, child]) => {
    const where = `${path}.${key}`;
    if ((key === 'fields' || key === 'types') && Array.isArray(child) && child.length === 0) {
      return [`${where} is empty — Decap refuses to load a config with an empty field list`];
    }
    return emptyLists(child, where);
  });
};
problems.push(...emptyLists(config));

/* ------------------------------------------------- 3. the generated file */

if (!existsSync(OUT)) {
  problems.push('public/admin/config.yml is missing — run `pnpm cms:config`');
} else if (readFileSync(OUT, 'utf8') !== yaml()) {
  problems.push('public/admin/config.yml is stale — run `pnpm cms:config`');
}

/* ------------------------------------------------------------------ report */

if (problems.length) {
  console.error(`\n✘ ${problems.length} CMS problem${problems.length > 1 ? 's' : ''}:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nA field the CMS does not declare is dropped from the file when an editor saves that block.\n');
  process.exit(1);
}

const types = blocks.types.length;
console.log(`✓ every field in src/content/ is editable in the CMS (${types} block types), and config.yml is current`);
