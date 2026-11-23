#!/usr/bin/env node
// Prints the CHANGELOG.md section of a version, for the GitHub release.
//
// Usage: node scripts/release-notes.mjs [version]   (defaults to the version in plugin.json)

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const version =
  process.argv[2]?.replace(/^v/, '') ??
  JSON.parse(await readFile(path.join(root, 'plugin.json'), 'utf8')).version;

const lines = (await readFile(path.join(root, 'CHANGELOG.md'), 'utf8')).split('\n');
const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
if (start === -1) {
  console.error(`CHANGELOG.md has no section for ${version}`);
  process.exit(1);
}
let end = lines.findIndex((line, i) => i > start && (line.startsWith('## ') || /^\[[^\]]+\]: /.test(line)));
if (end === -1) end = lines.length;

console.log(
  lines
    .slice(start + 1, end)
    .join('\n')
    .trim(),
);
