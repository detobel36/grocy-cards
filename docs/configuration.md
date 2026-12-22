# Configuration reference

All three cards are provided by the same `grocy-card.js` bundle. Every option
can be set in YAML or through the visual card editor. Options omitted from a
card configuration use the defaults shown below.

> Entity IDs in the examples are the defaults created by the Grocy integration.
> If your Home Assistant language changes those IDs, replace them with the ones
> shown in **Settings → Devices & services → Entities**.

## Stock card

<img src="screenshots/config_stock.webp" alt="Stock card configuration editor with the live card preview" width="720" />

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
  buttonsOnSecondLine: false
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

### Actions

| Option | Default | Description |
| :--- | :--- | :--- |
| `clickAction` | `none` | Action when tapping a product: `none`, `add`, `remove`, `consumeOne`, `consumeAll` or `addToCart`. |
| `longPressAction` | `none` | Action when long-pressing a product; same values as `clickAction`. |
| `buttonsOnSecondLine` | `false` | Show each product’s action buttons on a second line below its details. |
| `displayAddBtn` | `true` | Show the increase (`+`) button. |
| `displayDecreaseBtn` | `true` | Show the decrease (`−`) button. |
| `displayConsumeOneBtn` | `true` | Show the consume-one button. |
| `displayConsumeAllBtn` | `true` | Show the consume-all button. |
| `displayAddToCart` | `true` | Show the add-to-shopping-list button. |
| `displayTransferBtn` | `true` | Show the transfer button. |
| `displayAddProduct` | `true` | Show the add-product button. |
| `positionAddProductBtn` | `header` | Where to place the add-product button: `header`, `filters`, `listTop` or `bottom`. |

The transfer button opens a dialog to choose the destination location and the
quantity to move. Grocy does not support transfers for products with tare
weight handling enabled.

For existing configurations, `displayConsumeBtn` still controls the `−` button
and `displayDeleteBtn` controls "consume all". The old `consumeBtn*` and
`deleteBtn*` style keys are also accepted.

### Organization

| Option | Default | Description |
| :--- | :--- | :--- |
| `filterBy` | `''` | Show tabs for: no filter (`''`), `location`, `shop` or `group` (product group). |
| `showAllTab` | `true` | Show an "All" tab when a filter is active. |
| `groupBy` | `noGroup` | Group items by `noGroup`, `location`, `shop` or `productGroup`. |
| `displayGroupNames` | `true` | Display group headings. |

## Shopping list card

<img src="screenshots/config_shopping-list.webp" alt="Shopping list card configuration editor with the live card preview" width="720" />

```yaml
type: custom:grocy-shopping-list-card
title: Shopping list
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
  showCompletedItems: false
actions:
  clickAction: check
  longPressAction: edit
  showCheckButton: true
  showEditButton: true
  showDeleteButton: true
  showAddToStockButton: true
  showChangeListButton: true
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
  addToStockBtnAparance: plain
  addToStockBtnVariant: success
  changeListBtnAparance: plain
  changeListBtnVariant: brand
  historyBtnAparance: plain
  historyBtnVariant: brand
```

### Organization and display

| Option | Default | Description |
| :--- | :--- | :--- |
| `filterBy` | `shop` | Show tabs for: no filter (`''`), `location`, `shop`, `group` or `list`. |
| `showAllTab` | `true` | Show an "All" tab when a filter is active. |
| `groupBy` | `productGroup` | Group items by `noGroup`, `location`, `shop`, `productGroup` or `shoppingList`. |
| `displayGroupNames` | `true` | Display group headings. |
| `displayPictures` | `false` | Show product pictures. |
| `showCompletedItems` | `false` | Also display checked items. |

### Actions

| Option | Default | Description |
| :--- | :--- | :--- |
| `clickAction` | `check` | Action when tapping an item: `none`, `check`, `checkAndStock`, `addToStock`, `changeList` or `edit`. |
| `longPressAction` | `edit` | Action when long-pressing an item; same values as `clickAction`. |
| `showCheckButton` | `true` | Show the check button. |
| `showEditButton` | `true` | Show the edit button. |
| `showDeleteButton` | `true` | Show the remove button. |
| `showAddToStockButton` | `true` | Show the add-to-stock button. |
| `showChangeListButton` | `true` | Show the change-list button. |
| `showAddProductButton` | `true` | Show the add-product button. |
| `positionAddProductBtn` | `filters` | Position of the add-product button: `header`, `filters`, `top` or `bottom`. |
| `showHistoryButton` | `true` | Show the history button. |

The card displays only unchecked items by default. It can add products from the
configured catalogue entity, check, edit or remove list items, and restore
recently checked or removed products from the **All** history button. Removed
item history is kept in the browser's local storage. Store tabs use each
product's Grocy shopping location; category headings use product groups.

## Week planner card

<img src="screenshots/config_meal.webp" alt="Week planner card configuration editor with the live card preview" width="720" />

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
  show_delete_button: true
  show_consume_button: true
  edit_button_display: icon_text
  note_button_display: icon
  recipe_button_display: icon_text
style:
  updateBtnAparance: accent
  updateBtnVariant: brand
  recipeBtnAparance: plain
  recipeBtnVariant: brand
```

### Options

| Parameter | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `type` | string | **Yes** | `custom:grocy-week-planner` | Card identifier. |
| `entity` | string | **Yes** | - | Sensor containing the meal plan (for example `sensor.grocy_meal_plan`). |
| `recipe_entity` | string | **Yes** | - | Sensor containing the recipe list (for example `sensor.grocy_recipes`). |
| `section_entity` | string | No | - | Sensor containing meal-plan sections. |
| `product_entity` | string | No | `sensor.grocy_products` | Sensor whose `products_catalog` or `products` attribute contains the selectable products. The default lists all Grocy products; choose `sensor.grocy_stock` (or a template sensor) to restrict the list. |
| `meal_plan_todo_entity` | string | No | `todo.grocy_meal_plan` | To-do entity used for meal-plan notes. |
| `title` | string | No | `Week Meals` | Title displayed at the top of the card. |
| `update_service` | string | No | `grocy.update_generic` | Service called when validating a meal change. |
| `nbr_days` | number | No | `7` | Number of days to display, starting today. |
| `show_portions` | boolean | No | `true` | Display recipe servings. |
| `show_sections` | boolean | No | `true` | Display meal sections (for example lunch/dinner). |
| `display_options` | object | No | All enabled | Controls which meal-plan entries are shown. Contains `show_recipes`, `show_products` and `show_notes`; at least one must remain enabled. |
| `actions` | object | No | - | Button visibility, layout (`icon`, `icon_text`, `text`) and styles. |
| `style` | object | No | - | Button appearance and variant settings. |
| `allow_date_navigation` | boolean | No | `false` | Show previous/next period controls. |
| `first_day` | string | No | `today` | First day displayed. |

### Expected entities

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

## Reusable product creation dialog

The stock card exposes the product-creation dialog next to its existing
"Add product" action. Other cards can open the same dialog by importing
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
