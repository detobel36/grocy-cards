# Grocy Cards

A HACS dashboard plugin that provides Lovelace cards for the
[Grocy integration](https://github.com/custom-components/grocy) in Home Assistant.
A single bundle (`dist/grocy-card.js`) distributes all cards:

- **Stock card** (`custom:grocy-stock-card`): manage stock, shopping lists and
  products.
- **Shopping list card** (`custom:grocy-shopping-list-card`): manage unchecked
  shopping-list items, grouped by store and category.
- **Week planner card** (`custom:grocy-week-planner`): display and edit the Grocy
  meal plan for the coming days.

## Features

### Stock card
- **Shopping List**: Manage items to buy, group by shop and category.
- **Stock List**: Track inventory levels and add items to the shopping list.
- **Shopping list picker**: Choose a Grocy shopping list from the stock card;
  the dialog stays open until Home Assistant confirms the product was added.
- **Product List**: Define products with default properties.
- **Product creation**: Open a reusable form to create a Grocy product.

### Week planner card
- **Upcoming meals**: Displays the configured number of days starting today.
- **Integrated editing**: Search recipes and products, edit meal notes, and
  update the meal plan through the Grocy integration.
- **Responsive updates**: Show the selected meal immediately, with a loading
  indicator while Grocy saves and Home Assistant refreshes the meal plan.
- **Recipe images**: Supports recipe thumbnails (`picture_url`).
- **Home Assistant styling**: Uses native themes (light/dark) and CSS variables.
- **Today highlight**: Visually distinguishes the current day.
- **Recipe link**: Opens the recipe directly in Grocy.
- **Automatic translations**: French, English, Spanish, German, Italian and
  Dutch, based on the Home Assistant language. This covers all three cards,
  configuration editors and their dialogs.

## Installation

### HACS (custom repository)

1. Add this repository to HACS as a custom repository of type **Dashboard**.
2. Install **Grocy cards** from HACS.
3. Add the generated resource to your dashboard:
   - URL: `/hacsfiles/grocy-cards/grocy-card.js`
   - Type: **JavaScript module**

### Manual installation

1. Build the bundle (or download `dist/grocy-card.js` from a release).
2. Copy it to your Home Assistant `www` folder, for example:
   `/config/www/grocy-cards/grocy-card.js`
3. Add the resource in **Settings → Dashboards → Resources**:
   - URL: `/local/grocy-cards/grocy-card.js`
   - Type: **JavaScript module**

All three card elements are registered by the same bundle, so a single resource
entry is enough.

## Configuration

### Stock card

```yaml
type: custom:grocy-stock-card
title: Grocy stock
entities:
  stockEntity: sensor.grocy_stock
  productEntity: sensor.grocy_products
  locationEntity: sensor.grocy_stock
  shoppingLocationEntity: sensor.grocy_shopping_locations
  productGroupEntity: sensor.grocy_product_groups
  shoppingListsEntity: sensor.grocy_shopping_lists
  shoppingListEntity: sensor.grocy_shopping_list
display_options:
  displayPicture: true
organization:
  filterBy: ''
  groupBy: noGroup
  displayGroupNames: true
actions:
  displayAddBtn: true
  displayDecreaseBtn: true
  displayConsumeOneBtn: true
  displayConsumeAllBtn: true
  displayAddToCart: true
  displayTransferBtn: true
  displayAddProduct: true
  positionAddProductBtn: header # header, filters, listTop, or bottom
style:
  addBtnAparance: accent
  addBtnVariant: brand
  decreaseBtnAparance: accent
  decreaseBtnVariant: brand
  consumeOneBtnAparance: plain
  consumeOneBtnVariant: success
  consumeAllBtnAparance: plain
  consumeAllBtnVariant: warning
  shopBtnAparance: plain
  shopBtnVariant: brand
  transferBtnAparance: plain
  transferBtnVariant: brand
  addProductBtnAparance: plain
  addProductBtnVariant: brand
```

The stock card has separate controls for increasing/decreasing the counted
quantity, consuming one unit, consuming all available stock, adding a
product to a shopping list, and transferring a quantity to another storage
location. Each control can be independently hidden and styled.
The transfer button opens a dialog to choose the destination location and the
quantity to move; Grocy does not support transfers for products with tare
weight handling enabled.
The add-product button can be hidden or placed next to the title (`header`),
below the filters (`filters`), or at the top (`listTop`) or bottom (`bottom`)
of the list. The legacy stock position `top` still means `header`.
For existing configurations, `displayConsumeBtn` still controls the `−` button
and `displayDeleteBtn` controls “consume all”; the old `consumeBtn*` and
`deleteBtn*` style keys are also accepted.

### Shopping list card

```yaml
type: custom:grocy-shopping-list-card
title: Liste de course
entities:
  entity: sensor.grocy_shopping_list
  productEntity: sensor.grocy_products
  locationEntity: sensor.grocy_stock
  shoppingLocationEntity: sensor.grocy_shopping_locations
  productGroupEntity: sensor.grocy_product_groups
  shoppingListsEntity: sensor.grocy_shopping_lists
organization:
  filterBy: shop
  groupBy: productGroup
  displayGroupNames: true
display_options:
  displayPictures: false
actions:
  showCheckButton: true
  showEditButton: true
  showDeleteButton: true
  showAddProductButton: true
  positionAddProductBtn: filters # header, filters, top, or bottom
  showHistoryButton: true
style:
  checkBtnAparance: plain
  checkBtnVariant: success
  editBtnAparance: plain
  editBtnVariant: brand
  deleteBtnAparance: plain
  deleteBtnVariant: danger
  addProductBtnAparance: accent
  addProductBtnVariant: brand
  historyBtnAparance: plain
  historyBtnVariant: brand
```

The add-product button can be hidden with `showAddProductButton: false` or
positioned next to the title (`header`), below the filters (`filters`, the
default), or at the top or bottom of the list.

The card displays only unchecked items. It can add products from the configured
catalogue entity, check, edit or remove list items, and restore recently checked
or removed products from the **Tous** history button. Removed-item history is
kept in the browser's local storage. Store tabs use each product's Grocy
shopping location; category headings use product groups.

### Week planner card

```yaml
type: custom:grocy-week-planner
title: Week meals
entities:
  entity: sensor.grocy_meal_plan
  section_entity: sensor.grocy_meal_plan_sections
  recipe_entity: sensor.grocy_recipes
  product_entity: sensor.grocy_products
planning:
  nbr_days: 7
display_options:
  show_portions: true
  show_sections: true
  show_recipes: true
  show_products: true
  show_notes: true
actions:
  show_edit_button: true
  show_note_button: true
  show_recipe_button: true
  edit_button_display: icon_text
  note_button_display: icon
  recipe_button_display: icon_text
style:
  updateBtnAparance: accent
  updateBtnVariant: brand
  recipeBtnAparance: plain
  recipeBtnVariant: brand
```

### Reusable product creation dialog

The stock card exposes the product-creation dialog next to its existing
“Add product” action. Other cards can open the same dialog by importing
`openCreateProductDialog` from `src/dialogs/dialog-create-product`:

```ts
await openCreateProductDialog(this, this.hass, {
  productGroups,
  locations,
  defaultLocationId: selectedLocationId,
  productEntity: 'sensor.grocy_products',
  // Optional Grocy product fields, such as default quantity-unit IDs.
  productDefaults: { qu_id_purchase: 1, qu_id_stock: 1 },
  onCreated: () => refreshCardData(),
});
```

The dialog creates the product through `grocy.add_generic` and refreshes the
optional `productEntity`. In addition to `productGroups` and `locations`, pass
`products`, `quantityUnits` and `shoppingLocations` to populate the parent,
unit and store selectors. `productDefaults` and `onCreated` are optional.

The form follows Grocy's product form for the product properties available via
the generic API: parent product, active state, default storage/consumption
locations, default store, minimum stock, product group, stock/purchase/consume/
price units, due-date and freezing defaults, tare weight, recipe fulfillment,
quick consume/open, labels, and stock display options. The Grocy integration
exposes the lookup lists as additional attributes on `sensor.grocy_products`.
Product pictures, barcodes, and product-specific unit conversions have their
own Grocy workflows and are not part of product creation.

#### Week planner options

| Parameter | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `type` | string | **Yes** | `custom:grocy-week-planner` | Card identifier. |
| `entity` | string | **Yes** | - | Sensor containing the meal plan (for example `sensor.grocy_meal_plan`). |
| `recipe_entity` | string | **Yes** | - | Sensor containing the recipe list (for example `sensor.grocy_recipes`). |
| `product_entity` | string | No | `sensor.grocy_products` | Sensor whose `products_catalog` or `products` attribute contains the selectable products. The default lists all Grocy products; choose `sensor.grocy_stock` (or a template sensor) to restrict the list. |
| `title` | string | No | `Week Meals` | Title displayed at the top of the card. |
| `update_service` | string | No | `grocy.update_generic` | Service called when validating a meal change. |
| `nbr_days` | number | No | `7` | Number of days to display, starting today. |
| `show_portions` | boolean | No | `true` | Display recipe servings. |
| `show_sections` | boolean | No | `true` | Display meal sections (for example lunch/dinner). |
| `display_options` | object | No | All enabled | Controls which meal-plan entries are shown. Contains `show_recipes`, `show_products`, and `show_notes`; at least one must remain enabled. |
| `style` | object | No | - | Button appearance and variant settings. |

#### Expected entities

The meal plan entity must expose a `meals` attribute:

```json
{
  "meals": [
    {
      "id": 101,
      "day": "2026-07-13",
      "recipe_id": 15,
      "recipe_servings": 2,
      "recipe": {
        "id": 15,
        "name": "Four cheese pizza",
        "url": "https://grocy.example.com/recipes?recipe=15"
      },
      "type": "recipe",
      "section": { "name": "Lunch" },
      "note": "Well done",
      "picture_url": "https://grocy.example.com/api/files/recipepictures/pizza.jpg"
    },
    {
      "id": 102,
      "day": "2026-07-14",
      "type": "product",
      "product_id": 25,
      "product_amount": 2,
      "product": { "id": 25, "name": "Dark chocolate" },
      "section": { "name": "Dessert" },
      "picture_url": "https://grocy.example.com/api/files/productpictures/chocolate.jpg"
    },
    {
      "id": 103,
      "day": "2026-07-15",
      "type": "note",
      "note": "Prepare the salad"
    }
  ]
}
```

The recipe entity must expose a `recipes` attribute:

```json
{
  "recipes": [
    { "id": 15, "name": "Pizza" },
    { "id": 16, "name": "Fish sticks" }
  ]
}
```

## Development

```bash
yarn install
yarn build   # writes dist/grocy-card.js
yarn watch   # rebuild on change
```

The project uses esbuild; there is no Vite build step. To preview the week
planner outside Home Assistant, build the bundle and open `test/index.html`
through a static file server (for example `npx serve .`).
