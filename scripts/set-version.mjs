#!/usr/bin/env node
/**
 * Set the package.json version from a release tag.
 *
 * The Git tag is the single source of truth for releases: CI runs this script
 * before building, so maintainers do not need to edit package.json for every
 * release. Run it locally the same way to keep the working copy in sync:
 *
 *   node scripts/set-version.mjs v1.2.3
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_PATH = path.join(ROOT, 'package.json');
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const raw = process.argv[2];

if (!raw) {
  console.error('Usage: node scripts/set-version.mjs <tag>');
  process.exit(1);
}

const version = raw.replace(/^v/, '');

if (!SEMVER.test(version)) {
  console.error(
    `Invalid release tag "${raw}". Expected vX.Y.Z (for example v1.2.3).`,
  );
  process.exit(1);
}

const packageJson = JSON.parse(await readFile(PACKAGE_PATH, 'utf8'));
packageJson.version = version;
await writeFile(PACKAGE_PATH, `${JSON.stringify(packageJson, null, 2)}\n`);

console.log(`package.json version set to ${version}.`);
