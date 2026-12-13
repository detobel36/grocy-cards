import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { openCreateProductDialog } from '@/dialogs/dialog-create-product';
import { openGrocyDialog } from '@/dialogs/dialog-service';

export type GrocyRecipePickerDialogParams = {
  meal_id?: number;
  meal_day?: string;
  section_id?: number;
  meal_type?: string;
  recipe_entity?: string;
  product_entity?: string;
  meal_entity?: string;
  update_service?: string;
  create_service?: string;
  edit_note?: boolean;
  lang?: string;
  hass?: unknown;
  onOptimisticUpdate?: (mealId: number, mealUpdate: any) => void;
  onOptimisticError?: (mealId: number) => void;
};

@customElement('grocy-recipe-picker')
export class GrocyRecipePicker extends LitElement {
  @property({ type: Object }) hass: any;
  @property({ type: Number }) meal_id?: number;
  @property({ type: String }) meal_day?: string;
  @property({ type: Number }) section_id?: number;
  @property({ type: String }) meal_type = 'recipe';
  @property({ type: String }) recipe_entity = 'sensor.grocy_recipes';
  @property({ type: String }) product_entity = 'sensor.grocy_products';
  @property({ type: String }) meal_entity = 'sensor.grocy_meal_plan';
  @property({ type: String }) update_service = 'grocy.update_generic';
  @property({ type: String }) create_service = 'grocy.add_generic';
  @property({ type: String }) lang = 'en';

  @state() private _selectedItemId = '';
  @state() private _error?: string;
  @state() private _open = false;
  @state() private _saving = false;
  @state() private _searchTerm = '';
  @state() private _noteValue = '';
  @state() private _editNote = false;
  @state() private _selectedItemType = '';
  private _onOptimisticUpdate?: (mealId: number, recipe: any | null) => void;
  private _onOptimisticError?: (mealId: number) => void;

  static styles = css`
    :host {
      display: block;
      color: var(--primary-text-color, #212121);
    }

    .container {
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 0;
      min-height: 0;
    }

    .search-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--divider-color);
    }

    .note-input {
      display: block;
      width: calc(100% - 32px);
      min-height: 140px;
      margin: 16px;
      padding: 12px;
      box-sizing: border-box;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
      resize: vertical;
    }

    .note-input:focus {
      border-color: var(--primary-color);
      outline: 1px solid var(--primary-color);
    }

    .search-icon {
      color: var(--secondary-text-color);
      flex: 0 0 auto;
    }

    .search-input {
      flex: 1;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
      padding: 8px 0;
      border: 0;
      background: transparent;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 1rem;
      outline: none;
    }

    .search-input::placeholder {
      color: var(--secondary-text-color);
    }

    .clear-search {
      border: 0;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--secondary-text-color);
      background: transparent;
      cursor: pointer;
    }

    .recipe-options {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 100px;
      max-height: min(60vh, 480px);
      overflow-y: auto;
      padding: 6px 0;
    }

    .category-title {
      padding: 12px 16px 6px;
      color: var(--secondary-text-color);
      font-size: 0.8em;
      font-weight: 600;
      text-transform: uppercase;
    }

    .menu-row {
      display: flex;
      align-items: center;
      gap: 14px;
      width: 100%;
      min-height: 64px;
      padding: 8px 16px;
      border: 0;
      color: var(--primary-text-color);
      background: transparent;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .menu-row:hover,
    .menu-row:focus-visible {
      background: var(--secondary-background-color);
      outline: none;
    }

    .menu-row[aria-selected='true'] {
      background: var(--primary-background-color);
    }

    .menu-icon,
    .menu-image {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      flex: 0 0 40px;
      border-radius: 50%;
      color: var(--secondary-text-color);
      background: var(--secondary-background-color);
    }

    .menu-image {
      object-fit: cover;
    }

    .menu-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .menu-check {
      color: var(--primary-color);
    }

    .no-results {
      color: var(--secondary-text-color);
      padding: 24px 16px;
      text-align: center;
    }

    .create-actions {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 0 16px 16px;
    }

    .actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-top: 1px solid var(--divider-color);
    }

    .action-buttons {
      display: flex;
      gap: 12px;
      margin-left: auto;
    }

    .saving {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--secondary-text-color);
    }

    .error {
      color: var(--error-color, #db4437);
      font-size: 0.9em;
      padding: 8px 16px;
    }
  `;

  setConfig(config: any) {
    if (config.meal_id !== undefined) this.meal_id = config.meal_id;
    if (config.meal_day) this.meal_day = config.meal_day;
    if (config.section_id !== undefined) this.section_id = config.section_id;
    if (config.meal_type) this.meal_type = config.meal_type;
    if (config.recipe_entity) this.recipe_entity = config.recipe_entity;
    if (config.product_entity) this.product_entity = config.product_entity;
    if (config.meal_entity) this.meal_entity = config.meal_entity;
    if (config.update_service) this.update_service = config.update_service;
    if (config.create_service) this.create_service = config.create_service;
    if (config.edit_note !== undefined) this._editNote = config.edit_note;
    if (config.lang) this.lang = config.lang;
  }

  public async showDialog(params: GrocyRecipePickerDialogParams = {}): Promise<void> {
    this._open = true;
    this.meal_id = params.meal_id;
    this.meal_day = params.meal_day;
    this.section_id = params.section_id;
    if (params.meal_type) this.meal_type = params.meal_type;
    if (params.recipe_entity) this.recipe_entity = params.recipe_entity;
    if (params.product_entity) this.product_entity = params.product_entity;
    if (params.meal_entity) this.meal_entity = params.meal_entity;
    if (params.update_service) this.update_service = params.update_service;
    if (params.create_service) this.create_service = params.create_service;
    this._editNote = params.edit_note ?? false;
    if (params.lang) this.lang = params.lang;
    if (params.hass) this.hass = params.hass as any;
    this._onOptimisticUpdate = params.onOptimisticUpdate;
    this._onOptimisticError = params.onOptimisticError;
    this._error = undefined;
    this._saving = false;
    this._searchTerm = '';
    const meal = this._getMeal();
    this.meal_type = meal?.type || this.meal_type;
    const itemId =
      this.meal_type === 'product'
        ? meal?.product_id ?? meal?.product?.id
        : meal?.recipe_id ?? meal?.recipe?.id;
    this._selectedItemId = itemId == null ? '' : String(itemId);
    this._selectedItemType = this.meal_type;
    this._noteValue = meal?.note || '';
    await this.updateComplete;
    requestAnimationFrame(() => {
      const input = this.shadowRoot?.querySelector<HTMLInputElement | HTMLTextAreaElement>('.search-input, .note-input');
      input?.focus({ preventScroll: true });
    });
  }

  private _getMeal(): any {
    if (this.meal_id == null) return undefined;
    const meals = this.hass?.states?.[this.meal_entity]?.attributes?.meals || [];
    return meals.find((meal: any) => meal.id === this.meal_id);
  }

  private _getRecipes(): any[] {
    if (!this.hass || !this.recipe_entity) return [];
    const entityState = this.hass.states[this.recipe_entity];
    if (!entityState) return [];
    const listAllRecipes = entityState.attributes?.recipes || [];
    return listAllRecipes.filter((recipe: any) => recipe.id >= 0);
  }

  private _getProducts(): any[] {
    if (!this.hass || !this.product_entity) return [];
    const states = Object.values(this.hass.states) as any[];
    const configuredState = states.find((state) => state.entity_id === this.product_entity);
    let products =
      configuredState?.attributes?.products_catalog ?? configuredState?.attributes?.products;

    // The configured entity is authoritative when it exposes a product array.
    // Otherwise prefer a product catalog, then the stock sensor. Shopping-list
    // sensors also expose a `products` array, but those are list entries, not
    // the available Grocy products.
    if (!Array.isArray(products)) {
      const catalogState = states.find(
        (state) =>
          Array.isArray(state.attributes?.products_catalog) &&
          state.attributes.products_catalog.length > 0,
      );
      if (catalogState) {
        products = catalogState.attributes.products_catalog;
      } else {
        const stockState = states.find((state) => {
          if (!Array.isArray(state.attributes?.products) || state.attributes.products.length === 0) {
            return false;
          }
          const entries = state.attributes.products;
          return (
            state.entity_id === 'sensor.grocy_stock' ||
            entries.some(
              (entry: any) =>
                entry?.available_amount != null ||
                entry?.amount_aggregated != null ||
                entry?.product?.available_amount != null,
            )
          );
        });
        products = stockState?.attributes?.products;
      }
    }
    if (!Array.isArray(products)) return [];
    return products
      .map((entry: any) => {
        const nestedProduct =
          entry?.product && typeof entry.product === 'object' ? entry.product : undefined;
        const product = nestedProduct ?? entry;
        const id = product?.id ?? entry?.product_id;
        const name = product?.name ?? entry?.product_name;
        return { ...entry, ...product, id, name };
      })
      .filter(
        (product: any) =>
          product.id != null &&
          Number(product.id) >= 0 &&
          typeof product.name === 'string' &&
          product.name.length > 0,
      );
  }

  private _onSearchInput(e: Event) {
    this._searchTerm = (e.target as HTMLInputElement).value;
  }

  private _getReferenceData(attribute: string): any[] {
    const states = Object.values(this.hass?.states || {}) as any[];
    const source = states.find((state) => Array.isArray(state.attributes?.[attribute]));
    return source?.attributes?.[attribute] || [];
  }

  private async _createProduct(): Promise<void> {
    const name = this._searchTerm.trim();
    if (!name || !this.hass) return;

    await openCreateProductDialog(this, this.hass, {
      productGroups: this._getReferenceData('product_groups'),
      locations: this._getReferenceData('locations'),
      products: this._getProducts(),
      quantityUnits: this._getReferenceData('quantity_units'),
      shoppingLocations: this._getReferenceData('shopping_locations'),
      defaultLocationId: this._getReferenceData('locations')[0]?.id,
      productEntity: this.product_entity,
      productDefaults: { name },
      onCreated: async () => {
        let createdProduct: any;
        // The entity refresh can complete before Home Assistant has published
        // its new state. Re-read the states briefly until the product appears.
        for (let attempt = 0; attempt < 8 && !createdProduct; attempt += 1) {
          try {
            const states = await this.hass.callWS({ type: 'get_states' });
            if (Array.isArray(states)) {
              const refreshedStates: Record<string, any> = {};
              states.forEach((state: any) => {
                refreshedStates[state.entity_id] = state;
              });
              this.hass = { ...this.hass, states: refreshedStates };
            }
          } catch (error) {
            console.warn('Unable to refresh Home Assistant states after product creation.', error);
          }

          createdProduct = this._getProducts().find(
            (product) =>
              product.name?.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
          );
          this.requestUpdate();
          if (!createdProduct && attempt < 7) {
            await new Promise((resolve) => window.setTimeout(resolve, 300));
          }
        }

        if (createdProduct?.id != null) {
          await this._selectItem('product', String(createdProduct.id));
        }
      },
    });
  }

  private async _createMeal(): Promise<void> {
    const name = this._searchTerm.trim();
    if (!name || !this.hass) return;

    await openGrocyDialog(this, {
      dialogTag: 'grocy-create-recipe',
      dialogImport: () => import('@/dialogs/dialog-create-recipe'),
      dialogParams: {
        initialName: name,
        recipeEntity: this.recipe_entity,
        lang: this.lang,
        products: this._getProducts(),
        quantityUnits: this._getReferenceData('quantity_units'),
        onCreated: async (recipeId: number, recipeData: any) => {
          let refreshedStates: Record<string, any> = this.hass?.states || {};
          try {
            const states = await this.hass.callWS({ type: 'get_states' });
            if (Array.isArray(states)) {
              refreshedStates = {};
              states.forEach((state: any) => {
                refreshedStates[state.entity_id] = state;
              });
            }
          } catch (error) {
            console.warn('Unable to reload recipes after creating a recipe.', error);
          }

          let recipeState = refreshedStates[this.recipe_entity];
          let recipes = recipeState?.attributes?.recipes || [];
          if (!recipes.some((recipe: any) => String(recipe.id) === String(recipeId)) && recipeData) {
            recipes = [...recipes, recipeData];
            recipeState = {
              ...recipeState,
              entity_id: this.recipe_entity,
              attributes: {
                ...recipeState?.attributes,
                recipes,
              },
            };
            refreshedStates = {
              ...refreshedStates,
              [this.recipe_entity]: recipeState,
            };
          }

          this.hass = { ...this.hass, states: refreshedStates };
          this.requestUpdate();

          const createdRecipe = this._getRecipes().find(
            (recipe) => String(recipe.id) === String(recipeId),
          );
          if (!createdRecipe) {
            throw new Error(getTranslation(this.lang).recipeCreatedUnavailable);
          }
          await this._selectItem('recipe', String(recipeId));
        },
      },
      hass: this.hass,
    });
    this.requestUpdate();
  }

  private _clearSearch() {
    this._searchTerm = '';
    this.updateComplete.then(() => {
      this.shadowRoot?.querySelector<HTMLInputElement>('.search-input')?.focus({ preventScroll: true });
    });
  }

  private async _selectItem(itemType: string, itemId: string) {
    if (this._saving) return;
    this.meal_type = itemType;
    this._selectedItemType = itemType;
    this._selectedItemId = itemId;
    this._error = undefined;
    await this._onValidate();
  }

  private async _refreshPlannerEntities(): Promise<void> {
    const entityIds = [...new Set([this.recipe_entity, this.meal_entity].filter(Boolean))];
    for (const entity_id of entityIds) {
      try {
        await this.hass.callService('homeassistant', 'update_entity', { entity_id });
      } catch (error) {
        console.warn(`Unable to refresh Home Assistant entity ${entity_id}.`, error);
      }
    }

    const states = await this.hass.callWS({ type: 'get_states' });
    if (!Array.isArray(states)) return;

    const refreshedStates: Record<string, any> = {};
    states.forEach((state: any) => {
      refreshedStates[state.entity_id] = state;
    });
    this.hass = { ...this.hass, states: refreshedStates };
  }

  private _onNoteInput(e: Event) {
    this._noteValue = (e.target as HTMLTextAreaElement).value;
  }

  private async _onValidate() {
    const t = getTranslation(this.lang);
    const isExistingMeal = this.meal_id != null;
    if (this._editNote && !isExistingMeal && !this._noteValue.trim()) {
      await this._onCancel();
      return;
    }
    if (!this._editNote && !isExistingMeal && !this._selectedItemId) {
      await this._onCancel();
      return;
    }
    const [domain, service] = (isExistingMeal ? this.update_service : this.create_service).split('.');
    const meal = this._getMeal();
    const currentMealType =
      meal?.type || (meal?.product_id || meal?.product ? 'product' : meal?.note && !meal?.recipe_id ? 'note' : 'recipe');
    const mealType = this._editNote ? (isExistingMeal ? currentMealType : 'note') : this.meal_type;
    const selectedItem = this._editNote
      ? null
      : mealType === 'recipe'
        ? this._selectedItemId
          ? this._getRecipes().find((recipe) => String(recipe.id) === this._selectedItemId) || null
          : null
        : mealType === 'product'
          ? this._selectedItemId
            ? this._getProducts().find((product) => String(product.id) === this._selectedItemId) || null
            : null
          : null;
    if (
      !this._editNote &&
      ((mealType === 'product' && !selectedItem) || (this._selectedItemId && !selectedItem))
    ) {
      this._error = mealType === 'product' ? t.noProductsAvailable : t.noRecipesAvailable;
      return;
    }

    const day = meal?.day || this.meal_day || new Date().toISOString().split('T')[0];
    const section_id = meal?.section_id || meal?.section?.id || this.section_id || 1;
    const recipe_servings = meal ? meal.recipe_servings || 1 : 1;
    const isRecipe = mealType === 'recipe';
    const isProduct = mealType === 'product';
    const selectedRecipe = this._editNote ? meal?.recipe || null : isRecipe ? selectedItem : null;
    const selectedProduct = this._editNote ? meal?.product || null : isProduct ? selectedItem : null;
    const data = {
      type: mealType,
      recipe_id: isRecipe ? selectedRecipe?.id ?? meal?.recipe_id ?? null : null,
      recipe_servings: isRecipe ? recipe_servings : 1,
      product_id: isProduct ? selectedProduct?.id ?? meal?.product_id ?? null : null,
      product_amount: isProduct ? meal?.product_amount ?? 1 : 0,
      product_qu_id: isProduct ? meal?.product_qu_id ?? null : null,
      note: this._editNote ? this._noteValue : meal?.note ?? null,
      day,
      section_id,
    };
    const mealUpdate = {
      ...data,
      recipe: selectedRecipe,
      product: selectedProduct,
      picture_url: selectedRecipe?.picture_url ?? selectedProduct?.picture_url,
    };

    this._saving = true;
    this._error = undefined;
    if (isExistingMeal) this._onOptimisticUpdate?.(this.meal_id!, mealUpdate);

    try {
      const serviceData: Record<string, any> = {
        entity_type: 'meal_plan',
        data,
      };
      if (isExistingMeal) serviceData.object_id = this.meal_id;
      await this.hass.callService(domain, service, serviceData);

      try {
        await this._refreshPlannerEntities();
      } catch (refreshError) {
        console.warn('Grocy meal updated, but refreshing its Home Assistant entities failed.', refreshError);
      }

      this._searchTerm = '';
      this._open = false;
      this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
      this.dispatchEvent(new CustomEvent('success', { bubbles: true, composed: true }));
    } catch (err: any) {
      if (isExistingMeal) this._onOptimisticError?.(this.meal_id!);
      this._error = err.message || String(err);
    } finally {
      this._saving = false;
    }
  }

  private async _onCancel() {
    this._open = false;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
    this.dispatchEvent(new CustomEvent('cancel', { bubbles: true, composed: true }));
  }

  render(): TemplateResult {
    if (!this._open) return html``;
    const t = getTranslation(this.lang);
    const isNote = this._editNote;
    const recipes = this._getRecipes();
    const products = this._getProducts();
    const searchTerm = this._searchTerm.trim().toLocaleLowerCase();
    const filteredRecipes = recipes.filter((item) => item.name?.toLocaleLowerCase().includes(searchTerm));
    const filteredProducts = products.filter((item) => item.name?.toLocaleLowerCase().includes(searchTerm));
    const showNoMenu = !searchTerm || t.noMenu.toLocaleLowerCase().includes(searchTerm);
    const hasProductEntity =
      Boolean(this.hass?.states?.[this.product_entity]) ||
      Object.values(this.hass?.states || {}).some((state: any) => Array.isArray(state.attributes?.products_catalog));
    const hasRecipeEntity = Boolean(this.hass?.states?.[this.recipe_entity]);
    const searchPlaceholder = t.searchMeals;
    const selectedItemId = this._selectedItemId;

    return html`
      <ha-dialog .hass=${this.hass} .open=${this._open} @closed=${this._onCancel} hideActions .heading=${true}>
        <ha-dialog-header slot="heading">
          <ha-icon-button slot="navigationIcon" .label=${t.close} @click=${this._onCancel}>
            <ha-icon icon="mdi:arrow-left"></ha-icon>
          </ha-icon-button>
          <span slot="title"
          >${isNote ? t.addOrEditNote : this.meal_id == null ? t.planMeal : t.editMeal}</span
        >
        </ha-dialog-header>

        <div class="container">
          ${isNote
            ? html`
                  <textarea
                    class="note-input"
                    aria-label="${t.addOrEditNote}"
                    placeholder="${t.notePlaceholder}"
                    .value=${this._noteValue}
                    ?disabled=${this._saving}
                    @input=${this._onNoteInput}>
                  </textarea>
                  ${this._error ? html`<div class="error">${this._error}</div>` : ''}
                  <div class="actions">
                    ${this._saving
                      ? html`
                          <div class="saving" role="status">
                            <ha-circular-progress indeterminate active></ha-circular-progress>
                            <span>${t.loading}</span>
                          </div>
                        `
                      : html`<span></span>`}
                    <div class="action-buttons">
                      <ha-button appearance="plain" ?disabled=${this._saving} @click=${this._onCancel}>${t.close}</ha-button>
                      <ha-button variant="success" raised ?disabled=${this._saving} @click=${this._onValidate}>
                        ${t.validate}
                      </ha-button>
                    </div>
                  </div>
                `
            : html`
                <div class="search-header">
                  <ha-icon class="search-icon" icon="mdi:magnify"></ha-icon>
                  <input
                    class="search-input"
                    type="search"
                    aria-label=${searchPlaceholder}
                    placeholder=${searchPlaceholder}
                    autocomplete="off"
                    ?disabled=${this._saving}
                    .value=${this._searchTerm}
                    @input=${this._onSearchInput} />
                  ${this._searchTerm
                    ? html`
                        <button class="clear-search" type="button" aria-label="${t.clearSearch}" ?disabled=${this._saving} @click=${this._clearSearch}>
                          <ha-icon icon="mdi:close"></ha-icon>
                        </button>
                      `
                  : ''}
                </div>

                <div class="recipe-options" role="listbox" aria-label=${searchPlaceholder}>
                  ${showNoMenu
                    ? html`
                        <button
                          class="menu-row"
                          type="button"
                          role="option"
                          aria-selected=${this.meal_id != null && this._selectedItemType === 'recipe' && selectedItemId === ''}
                          ?disabled=${this._saving}
                          @click=${() => this._selectItem('recipe', '')}>
                          <span class="menu-icon"><ha-icon icon="mdi:minus-circle-outline"></ha-icon></span>
                          <span class="menu-name">${t.noMenu}</span>
                          ${this.meal_id != null && this._selectedItemType === 'recipe' && selectedItemId === ''
                            ? html`<ha-icon class="menu-check" icon="mdi:check"></ha-icon>`
                            : ''}
                        </button>
                      `
                    : ''}

                  ${!searchTerm || filteredProducts.length > 0
                    ? html`
                        <div class="category-title">${t.productsCategory}</div>
                        ${!hasProductEntity || products.length === 0
                          ? html`<div class="no-results">${t.noProductsAvailable}</div>`
                          : filteredProducts.map(
                              (item) => html`
                                <button
                                  class="menu-row"
                                  type="button"
                                  role="option"
                                  aria-selected=${this._selectedItemType === 'product' && selectedItemId === String(item.id)}
                                  ?disabled=${this._saving}
                                  @click=${() => this._selectItem('product', String(item.id))}>
                                  ${item.picture_url || item.image_url || item.image
                                    ? html`<img class="menu-image" src=${item.picture_url || item.image_url || item.image} alt="" />`
                                    : html`<span class="menu-icon"><ha-icon icon="mdi:package-variant-closed"></ha-icon></span>`}
                                  <span class="menu-name">${item.name}</span>
                                  ${this._selectedItemType === 'product' && selectedItemId === String(item.id)
                                    ? html`<ha-icon class="menu-check" icon="mdi:check"></ha-icon>`
                                    : ''}
                                </button>
                              `,
                            )}
                      `
                    : ''}

                  ${!searchTerm || filteredRecipes.length > 0
                    ? html`
                        <div class="category-title">${t.menusCategory}</div>
                        ${!hasRecipeEntity || recipes.length === 0
                          ? html`<div class="no-results">${t.noRecipesAvailable}</div>`
                          : filteredRecipes.map(
                              (item) => html`
                                <button
                                  class="menu-row"
                                  type="button"
                                  role="option"
                                  aria-selected=${this._selectedItemType === 'recipe' && selectedItemId === String(item.id)}
                                  ?disabled=${this._saving}
                                  @click=${() => this._selectItem('recipe', String(item.id))}>
                                  ${item.picture_url || item.image_url || item.image
                                    ? html`<img class="menu-image" src=${item.picture_url || item.image_url || item.image} alt="" />`
                                    : html`
                                        <span class="menu-icon">
                                          <ha-icon icon="mdi:silverware-fork-knife"></ha-icon>
                                        </span>
                                      `}
                                  <span class="menu-name">${item.name}</span>
                                  ${this._selectedItemType === 'recipe' && selectedItemId === String(item.id)
                                    ? html`<ha-icon class="menu-check" icon="mdi:check"></ha-icon>`
                                    : ''}
                                </button>
                              `,
                            )}
                      `
                    : ''}

                  ${searchTerm && filteredProducts.length === 0 && filteredRecipes.length === 0 && !showNoMenu
                    ? html`
                        <div class="no-results">${t.noMatchingItems}</div>
                        <div class="create-actions">
                          <ha-button
                            appearance="accent"
                            variant="brand"
                            ?disabled=${this._saving}
                            @click=${this._createProduct}>
                            ${t.createProduct} ${this._searchTerm.trim()}
                          </ha-button>
                          <ha-button
                            appearance="accent"
                            variant="brand"
                            ?disabled=${this._saving}
                            @click=${this._createMeal}>
                            ${t.createMeal} ${this._searchTerm.trim()}
                          </ha-button>
                        </div>
                      `
                    : ''}
                </div>

                ${this._error ? html`<div class="error">${this._error}</div>` : ''}

                <div class="actions">
                  ${this._saving
                    ? html`
                        <div class="saving" role="status">
                          <ha-circular-progress indeterminate active></ha-circular-progress>
                          <span>${t.loading}</span>
                        </div>
                      `
                    : html`<span></span>`}
                  <ha-button appearance="plain" ?disabled=${this._saving} @click=${this._onCancel}>${t.close}</ha-button>
                </div>
              `}
        </div>
      </ha-dialog>
    `;
  }
}
