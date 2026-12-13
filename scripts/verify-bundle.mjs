#!/usr/bin/env node
/**
 * Sanity checks the built bundle against the HACS manifest.
 *
 * HACS looks for `hacs.json#filename` inside `dist/` (or in the release
 * assets). Running this after `yarn build` catches a broken build or a
 * filename drift before a release is published.
 */
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIN_BUNDLE_SIZE = 50 * 1024;
const REQUIRED_ELEMENTS = [
  'grocy-stock-card',
  'grocy-shopping-list-card',
  'grocy-week-planner',
];

function fail(message) {
  console.error(`\u2716 ${message}`);
  process.exit(1);
}

let hacsManifest;

try {
  hacsManifest = JSON.parse(await readFile(path.join(ROOT, 'hacs.json'), 'utf8'));
} catch (error) {
  fail(`Unable to read hacs.json: ${error.message}`);
}

if (!hacsManifest.name || typeof hacsManifest.name !== 'string') {
  fail('hacs.json must define a non-empty "name".');
}

const filename = hacsManifest.filename;

if (typeof filename !== 'string' || !filename.endsWith('.js')) {
  fail('hacs.json "filename" must be a JavaScript file (for example "grocy-card.js").');
}

if (filename.includes('/') || filename.includes('\\')) {
  fail('hacs.json "filename" must not contain a path, only the file name.');
}

const bundlePath = path.join(ROOT, 'dist', filename);
let bundle;
let bundleStat;

try {
  [bundle, bundleStat] = await Promise.all([
    readFile(bundlePath, 'utf8'),
    stat(bundlePath),
  ]);
} catch {
  fail(`Missing bundle at dist/${filename}. Run "yarn build" first.`);
}

if (bundleStat.size < MIN_BUNDLE_SIZE) {
  fail(
    `dist/${filename} is only ${bundleStat.size} bytes. ` +
      `Expected at least ${MIN_BUNDLE_SIZE} bytes.`,
  );
}

const missingElements = REQUIRED_ELEMENTS.filter((element) => !bundle.includes(element));

if (missingElements.length > 0) {
  fail(
    `dist/${filename} does not register: ${missingElements.join(', ')}. ` +
      'Check src/main.ts exports.',
  );
}

const sizeKb = (bundleStat.size / 1024).toFixed(1);
console.log(`\u2714 dist/${filename} is valid (${sizeKb} kB).`);
console.log(`\u2714 Registered cards: ${REQUIRED_ELEMENTS.join(', ')}.`);
