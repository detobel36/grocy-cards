# Contributing

Thanks for helping improve Grocy Cards! This guide covers the local setup and
the checks that run in CI.

## Development setup

Requirements: Node.js 24 or newer (see `.nvmrc`) and Yarn 1.

```bash
yarn install
yarn typecheck
yarn test
yarn build
yarn verify
```

- `yarn watch` rebuilds `dist/grocy-card.js` on change.
- `test/index.html` is a standalone preview of the week planner. Build the
  bundle, then serve the repository root (`npx serve .`) and open
  `/test/index.html`.

`dist/` is intentionally not committed. The release workflow builds it and
publishes it as a release asset, which is what HACS downloads.

## Project layout

```
src/
  cards/                 Lovelace cards and their configuration schemas
    stock/
    shopping-list/
    week-planner/
  components/            Shared Lit components
  dialogs/               Dialogs (product, recipe, shopping list, transfer)
  models/                TypeScript models
  utils/                 Helpers, date formatting and translations
  main.ts                Bundle entry point
scripts/verify-bundle.mjs
test/index.html
```

## Pull requests

Before opening a pull request:

1. Run `yarn typecheck && yarn test && yarn build && yarn verify`.
2. Describe the change and, for UI changes, include a screenshot or a short
   recording.
3. Update `README.md` and `docs/configuration.md` when you add or change an
   option.

CI runs the same commands, plus the HACS validation workflow on releases. A
pull request cannot be merged while a required check is failing.

> Dashboard plugins do not have an integration `manifest.json`, so the
> Home Assistant **Hassfest** action does not apply. The official
> [HACS action](https://github.com/hacs/action) is the relevant validator for
> this repository.

## Translations

All translations live in `src/utils/i18n.ts`. When you add a string, add it to
the `TranslationStrings` interface and to the English (`en`) and French (`fr`)
objects at minimum. Other languages fall back to English for missing keys.
The unit tests verify that every language exposes the same keys as English.

## Releases

Releases are created from Git tags. **The tag is the version**: you do not need
to edit `package.json` before tagging. The release workflow derives it from the
tag with `scripts/set-version.mjs`.

```bash
# 1. Commit and push your changes
git commit -am "feat: ..."
git push origin main

# 2. Create and push a semantic version tag
git tag v1.0.0
git push origin v1.0.0
```

The `Release` workflow then:

1. sets the `package.json` version from the tag;
2. typechecks, tests and builds the bundle;
3. verifies `hacs.json#filename` against the build output;
4. publishes `grocy-card.js` and `grocy-card.js.sha256` on the GitHub release;
5. runs the official HACS validation against the published release.

Tags must follow `vX.Y.Z` (for example `v1.0.0`); invalid tags fail early with a
clear error. To sync your local `package.json` with a tag, run:

```bash
node scripts/set-version.mjs v1.0.0
```
