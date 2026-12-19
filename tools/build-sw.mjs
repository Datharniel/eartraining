// Rewrites the precache list and cache version in sw.js. Run after changing files: npm run sw
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const include = ['index.html', 'styles.css', 'manifest.webmanifest', 'src', 'icons', 'sounds'];
const files = [];
const walk = (p) => {
  if (statSync(p).isDirectory()) readdirSync(p).sort().forEach((f) => walk(join(p, f)));
  else files.push(relative(root, p));
};
include.forEach((p) => walk(join(root, p)));

const hash = createHash('sha256');
files.forEach((f) => hash.update(f).update(readFileSync(join(root, f))));
const version = hash.digest('hex').slice(0, 10);

const list = ['./', ...files.map((f) => './' + f)];
let sw = readFileSync(join(root, 'sw.js'), 'utf8');
sw = sw.replace(/const CACHE = '[^']*';/, `const CACHE = 'earmap-${version}';`);
sw = sw.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(list, null, 2)};`);
writeFileSync(join(root, 'sw.js'), sw);
console.log(`sw.js: ${list.length} files, cache earmap-${version}`);
