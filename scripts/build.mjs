#!/usr/bin/env node
// Packs the plugin into the ZIP that is uploaded in the OpenAI plugin dashboard:
// dist/teleleo-chatgpt-plugin-<version>.zip and its .sha256 checksum.
//
// The ZIP holds only the plugin files, at its root. Entries are sorted and carry a fixed timestamp,
// so the same commit always gives the same bytes.

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = fileURLToPath(new URL('..', import.meta.url));
const FILES = ['plugin.json', 'mcp.json'];
const DIRECTORIES = ['skills', 'assets'];
// DOS timestamps have no timezone; building the date from local fields keeps them equal on every machine.
const MTIME = new Date(1980, 0, 1, 0, 0, 0);

async function walk(relative) {
  const entries = await readdir(path.join(root, relative), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const child = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(child)));
    else if (entry.isFile()) files.push(child);
  }
  return files;
}

const { version } = JSON.parse(await readFile(path.join(root, 'plugin.json'), 'utf8'));
const files = [...FILES];
for (const directory of DIRECTORIES) files.push(...(await walk(directory)));
files.sort();

const entries = {};
for (const file of files) {
  entries[file] = [new Uint8Array(await readFile(path.join(root, file))), { mtime: MTIME }];
}
const zip = zipSync(entries, { level: 9 });

const name = `teleleo-chatgpt-plugin-${version}.zip`;
const dist = path.join(root, 'dist');
await mkdir(dist, { recursive: true });
await writeFile(path.join(dist, name), zip);
const sha256 = createHash('sha256').update(zip).digest('hex');
await writeFile(path.join(dist, `${name}.sha256`), `${sha256}  ${name}\n`);

console.log(`dist/${name} (${zip.length} bytes)`);
for (const file of files) console.log(`  ${file}`);
console.log(`sha256 ${sha256}`);
