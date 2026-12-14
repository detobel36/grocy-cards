<div align="center">
  <img src="docs/assets/banner.webp" alt="Grocy Cards — stock, shopping list and week planner cards for Home Assistant" width="100%" />
</div>

# Grocy Cards

**Bring your Grocy data to life on your Home Assistant dashboard.**

Grocy Cards is a single dashboard plugin that adds three polished,
native-looking Lovelace cards for the [Grocy integration](https://github.com/custom-components/grocy):
inventory, shopping lists and meal planning. It is packaged the same way as the
plugins used by **HACS** and the **Home Assistant Marketplace**. No YAML
templating, no helper cards, no external frontend dependencies — just install
the bundle and add the cards you need.

[![CI](https://github.com/Detobel36/grocy-cards/actions/workflows/ci.yml/badge.svg)](https://github.com/Detobel36/grocy-cards/actions/workflows/ci.yml)
[![HACS validation](https://github.com/Detobel36/grocy-cards/actions/workflows/validate.yml/badge.svg)](https://github.com/Detobel36/grocy-cards/actions/workflows/validate.yml)
[![Release](https://img.shields.io/github/v/release/Detobel36/grocy-cards?display_name=tag)](https://github.com/Detobel36/grocy-cards/releases)
[![License](https://img.shields.io/github/license/Detobel36/grocy-cards)](LICENSE)

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Detobel36&repository=grocy-cards&category=plugin)

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/card_stock.webp" alt="Grocy stock card" width="31%" />
  <img src="docs/screenshots/card_shopping-list.webp" alt="Grocy shopping list card" width="31%" />
  <img src="docs/screenshots/card_meal.webp" alt="Grocy week planner card" width="31%" />
</p>

<p align="center"><em>Stock, shopping list and week planner cards, rendered with the Home Assistant theme.</em></p>

## Why Grocy Cards?

Grocy is excellent at tracking what is in your kitchen. Getting that data onto
a wall tablet or a phone usually means gluing together several custom cards,
templates and automations. Grocy Cards removes that work:

- **Multiple cards, one resource** — stock, shopping list and week planner share
  a single `grocy-card.js` bundle.
- **Real actions, not just display** — add or consume stock, move products
  between locations, check shopping items, plan meals and open recipes in Grocy.
- **Native Home Assistant design** — uses your theme, typography and button
  styles, with light and dark mode support out of the box.
- **Visual editors** — every option is available in the dashboard card editor,
  with icons, selects and toggles. YAML remains fully supported.
- **Multiple languages** — including French, English, Spanish, German, Italian
  and Dutch, following the Home Assistant language automatically.
- **Safe and predictable** — waits for Home Assistant to confirm Grocy changes
  before closing dialogs or refreshing lists.

## The cards

| Card | Type | What it does |
| :--- | :--- | :--- |
| **Stock** | `custom:grocy-stock-card` | Browse inventory, filter and group by location, shop or product group, adjust quantities, consume products, transfer stock and add items to a shopping list. |
| **Shopping list** | `custom:grocy-shopping-list-card` | Manage unchecked shopping items grouped by shop, category or list; check, edit, remove, restore recent items and move purchased products straight into stock. |
| **Week planner** | `custom:grocy-week-planner` | Display the coming days of your Grocy meal plan, search recipes and products, edit notes and meals, and follow recipe links back to Grocy. |

### Stock card

- One-tap **increase**, **decrease**, **consume one** and **consume all**
  actions, each independently hideable and styleable.
- **Transfer** a quantity between storage locations from a dedicated dialog.
- Add a product to the **shopping list of your choice**; the picker stays open
  until Grocy confirms the change.
- Create a product from the dashboard with a complete Grocy product form
  (locations, units, due dates, freezing, tare weight, labels and more).
- Product pictures, optional click and long-press actions, and configurable
  grouping.

### Shopping list card

- Shows only **unchecked** items, with optional completed items.
- Group and filter by **shop, storage location, product group or shopping list**.
- **Check**, **edit** and **remove** items; **check and add to stock** in one
  gesture.
- **Recent history** of checked or removed products, with restore support.
- Product pictures and a built-in product picker.

### Week planner card

- Displays the configured number of days starting today, with the current day
  highlighted.
- Plan, edit, delete and consume meals directly from the card.
- Search **recipes and products**, edit meal notes and portions.
- Recipe thumbnails (`picture_url`), meal sections and a direct **Open in Grocy**
  link.
- Responsive updates with a loading indicator while Home Assistant refreshes
  the meal plan.

## Requirements

- A working **Home Assistant** installation.
- The [Grocy integration](https://github.com/custom-components/grocy) installed
  and configured.
- The Grocy entities used by the cards, enabled in Home Assistant. Some are
  disabled by default:

  | Card | Entities |
  | :--- | :--- |
  | Stock | `sensor.grocy_stock`, `sensor.grocy_products`, `sensor.grocy_shopping_locations`, `sensor.grocy_product_groups`, `sensor.grocy_shopping_lists`, `sensor.grocy_shopping_list` |
  | Shopping list | `sensor.grocy_shopping_list`, `sensor.grocy_products`, `sensor.grocy_stock`, `sensor.grocy_shopping_locations`, `sensor.grocy_product_groups`, `sensor.grocy_shopping_lists` |
  | Week planner | `sensor.grocy_meal_plan`, `sensor.grocy_recipes`, and optionally `sensor.grocy_meal_plan_sections` and `sensor.grocy_products` |

  To enable hidden entities, open **Settings → Devices & services → Entities**,
  search for `Grocy` and enable the ones you need.

## Installation

### HACS (recommended)

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Detobel36&repository=grocy-cards&category=plugin)

Grocy Cards uses the HACS dashboard format, which is also what the Home
Assistant Marketplace consumes. While the repository is not yet part of the
default HACS list, install it as a custom repository:

1. Make sure [HACS](https://hacs.xyz/) is installed.
2. Open HACS, select **Dashboard** (or **Frontend**) and add this repository as
   a **custom repository**:
   `https://github.com/Detobel36/grocy-cards`
   with the category **Dashboard**.
3. Search for **Grocy Cards** and install it.
4. HACS normally registers the dashboard resource automatically. If the cards
   are not available, open **Settings → Dashboards → Resources** and add:

   | URL | Type |
   | :--- | :--- |
   | `/hacsfiles/grocy-cards/grocy-card.js` | JavaScript module |

5. Reload your dashboards (hard refresh the browser if needed).

> Updates are published as GitHub releases. HACS shows the release version and
> can update the bundle for you.

### Manual installation

1. Download `grocy-card.js` from the
   [latest release](https://github.com/Detobel36/grocy-cards/releases/latest).
2. Copy it to your Home Assistant `www` folder, for example:
   `/config/www/grocy-cards/grocy-card.js`
3. Add the resource in **Settings → Dashboards → Resources**:
   - URL: `/local/grocy-cards/grocy-card.js`
   - Type: **JavaScript module**
4. Hard refresh your browser.

A single resource entry registers all three cards.

## Quick start

The stock and shopping list cards use the standard Grocy entity IDs by default,
so a minimal configuration is enough:

```yaml
type: custom:grocy-stock-card
title: Stock
```

```yaml
type: custom:grocy-shopping-list-card
title: Shopping list
```

The week planner needs the meal plan and recipe entities:

```yaml
type: custom:grocy-week-planner
title: Week meals
entity: sensor.grocy_meal_plan
recipe_entity: sensor.grocy_recipes
nbr_days: 7
```

Prefer the visual editor? Add a card in the dashboard, search for **Grocy**, and
configure it with the form — all options are exposed there.

If your Grocy entity IDs differ (for example because your Home Assistant language
changes the entity names), set them explicitly:

```yaml
type: custom:grocy-stock-card
entities:
  stockEntity: sensor.grocy_stock
  productEntity: sensor.grocy_products
  locationEntity: sensor.grocy_stock
  shoppingLocationEntity: sensor.grocy_shopping_locations
  productGroupEntity: sensor.grocy_product_groups
  shoppingListsEntity: sensor.grocy_shopping_lists
  shoppingListEntity: sensor.grocy_shopping_list
```

## Configuration

Full reference, defaults and examples for every option:

- [Stock card, shopping list card and week planner](docs/configuration.md)
- [Reusable product creation dialog](docs/configuration.md#reusable-product-creation-dialog)
- [Expected entity attributes](docs/configuration.md#expected-entities)

Highlights:

- **Stock:** actions, button positions, filters, grouping, pictures, click and
  long-press behaviour, button appearance and variant.
- **Shopping list:** filters and grouping by shop, location, group or list,
  completed items, history, check/edit/delete/add-to-stock actions.
- **Week planner:** number of days, portions, sections, recipes, products,
  notes, date navigation, button layouts and styles.

## Troubleshooting

**`Custom element doesn't exist: grocy-stock-card`**
The resource is missing or the URL is wrong. Check **Settings → Dashboards →
Resources**, then hard refresh the browser (Ctrl/Cmd + Shift + R).

**A card is empty or shows "entity not found"**
The entity is probably disabled or has a different ID. Open **Settings →
Devices & services → Entities**, enable the Grocy entities you need, and update
the card configuration if the IDs differ.

**Shopping lists are empty**
The Grocy *Shopping lists* entity (`sensor.grocy_shopping_lists`) is disabled by
default. Enable it and reload the card.

**Text is not in my language**
The cards follow the Home Assistant user profile language. Supported languages:
French, English, Spanish, German, Italian and Dutch. Other languages fall back
to English.

**Actions fail with a Grocy error**
Check the Home Assistant logs and make sure the Grocy integration can reach your
Grocy instance. The cards call the same Grocy services as the integration.

## Development

```bash
yarn install
yarn typecheck   # TypeScript, no emit
yarn test        # Vitest unit tests
yarn build       # writes dist/grocy-card.js
yarn verify      # checks the bundle against hacs.json
yarn watch       # rebuild on change
```

The project uses esbuild and TypeScript. `dist/` is **not** committed: the
release workflow builds the bundle and publishes it as a release asset.

To preview the week planner outside Home Assistant, build the bundle and open
`test/index.html` through a static file server, for example:

```bash
npx serve .
```

## Release process

Releases are fully automated by
[`.github/workflows/release.yml`](.github/workflows/release.yml). **The Git tag
is the source of truth**: there is no need to edit `package.json` before a
release.

1. Commit and push your changes to `main`.
2. Create and push a semantic version tag:

   ```bash
   git tag v0.0.1
   git push origin v0.0.1
   ```

3. The workflow derives the `package.json` version from the tag
   (`scripts/set-version.mjs`), typechecks, runs the tests, builds the bundle,
   verifies it against `hacs.json`, publishes `grocy-card.js` and its SHA-256
   checksum, then runs the official **HACS validation** action against the new
   release.

To keep your local working copy in sync with a release, you can run the same
helper manually:

```bash
node scripts/set-version.mjs v0.0.1
```

Pull requests and pushes to `main` also run typechecking, tests and a bundle
check in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). The
[`validate.yml`](.github/workflows/validate.yml) workflow re-runs HACS
validation weekly and on demand.

## Contributing

Issues and pull requests are welcome. Please include:

- the card and its YAML configuration,
- your Home Assistant and Grocy integration versions,
- relevant Home Assistant logs.

For code changes, run `yarn typecheck && yarn test && yarn build && yarn verify`
before opening a pull request.

## License

[GNU General Public License v3.0](LICENSE) (GPL-3.0-or-later).

Grocy Cards is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.
