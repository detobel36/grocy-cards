import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

type CreateRecipeDialogParams = {
  initialName?: string;
  recipeEntity?: string;
  lang?: string;
  products?: any[];
  quantityUnits?: any[];
  onCreated?: (recipeId: number, recipe: any) => void | Promise<void>;
};

type RecipeIngredient = {
  productId: string;
  productSearch: string;
  amount: string;
  quantityUnitId: string;
  note: string;
};

@customElement('grocy-create-recipe')
export class DialogCreateRecipe extends LitElement {
  @property({ attribute: false }) public hass: any;
  @state() private _open = false;
  @state() private _saving = false;
  @state() private _name = '';
  @state() private _description = '';
  @state() private _servings = '1';
  @state() private _ingredients: RecipeIngredient[] = [];
  @state() private _error = '';
  @state() private _activeIngredientIndex: number | null = null;
  @state() private _savedIngredientKeys: string[] = [];
  @state() private _recipeCreated = false;
  private _recipeEntity = 'sensor.grocy_recipes';
  private _lang = 'en';
  private _products: any[] = [];
  private _quantityUnits: any[] = [];
  private _createdRecipeId?: number;
  private _createdRecipe?: any;
  private _knownRecipeIds = new Set<string>();
  private _onCreated?: (recipeId: number, recipe: any) => void | Promise<void>;

  static styles = css`
    ha-dialog {
      --mdc-dialog-min-width: min(720px, 95vw);
      --mdc-dialog-max-width: min(720px, 95vw);
      --dialog-content-padding: 0px;
    }

    .content {
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      max-height: 65vh;
      overflow-y: auto;
      padding: 16px;
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      color: var(--primary-text-color);
    }

    input,
    textarea,
    select {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      padding: 10px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
    }

    textarea {
      min-height: 90px;
      resize: vertical;
    }

    .ingredient-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }

    .ingredient {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(72px, 0.8fr) minmax(0, 1fr) auto;
      align-items: end;
      gap: 8px;
      min-width: 0;
      padding: 12px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
    }

    .ingredient-note {
      grid-column: 1 / -2;
    }

    .product-picker {
      position: relative;
      min-width: 0;
    }

    .product-suggestions {
      position: absolute;
      z-index: 2;
      top: calc(100% + 4px);
      inset-inline: 0;
      max-height: 220px;
      overflow-y: auto;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: var(--card-background-color);
      box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
    }

    .product-suggestion {
      display: block;
      width: 100%;
      padding: 10px 12px;
      border: 0;
      background: transparent;
      color: var(--primary-text-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .product-suggestion:hover,
    .product-suggestion:focus-visible {
      background: var(--secondary-background-color);
      outline: none;
    }

    .no-products {
      padding: 10px 12px;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }

    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-weight: 600;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 12px 16px;
      border-top: 1px solid var(--divider-color);
    }

    .error {
      padding: 0 16px 12px;
      color: var(--error-color, #db4437);
    }

    .saving {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px 12px;
      color: var(--secondary-text-color);
    }

    @media (max-width: 600px) {
      .content {
        width: calc(100vw - 32px);
        padding: 12px;
      }

      .ingredient {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      }

      .ingredient-note {
        grid-column: 1 / -1;
      }

      .ingredient > ha-button {
        justify-self: end;
        grid-column: 1 / -1;
      }
    }
  `;

  public async showDialog(params: CreateRecipeDialogParams = {}): Promise<void> {
    this._recipeEntity = params.recipeEntity || this._recipeEntity;
    this._lang = params.lang || 'en';
    this._products = (params.products || [])
      .map((item: any) => item.product || item)
      .filter((product: any) => product.id >= 0 && product.name);
    this._quantityUnits = params.quantityUnits || [];
    this._onCreated = params.onCreated;
    this._name = params.initialName || '';
    this._description = '';
    this._servings = '1';
    this._ingredients = [];
    this._activeIngredientIndex = null;
    this._savedIngredientKeys = [];
    this._recipeCreated = false;
    this._createdRecipeId = undefined;
    this._createdRecipe = undefined;
    this._knownRecipeIds = new Set(
      (Object.values(this.hass?.states || {}) as any[])
        .reduce<any[]>(
          (recipes, state) => recipes.concat(state.attributes?.recipes || []),
          [],
        )
        .map((recipe) => String(recipe.id)),
    );
    this._error = '';
    this._saving = false;
    this._open = true;
    await this.updateComplete;
    this.shadowRoot?.querySelector<HTMLInputElement>('[name="name"]')?.focus();
  }

  private _close = (): void => {
    if (!this._open || this._saving) return;
    this._open = false;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
  };

  private _addIngredient = (): void => {
    this._ingredients = [
      ...this._ingredients,
      {
        productId: '',
        productSearch: '',
        amount: '1',
        quantityUnitId: '',
        note: '',
      },
    ];
  };

  private _removeIngredient = (index: number): void => {
    this._ingredients = this._ingredients.filter((_, ingredientIndex) => ingredientIndex !== index);
    if (this._activeIngredientIndex === index) {
      this._activeIngredientIndex = null;
    } else if (this._activeIngredientIndex != null && this._activeIngredientIndex > index) {
      this._activeIngredientIndex -= 1;
    }
  };

  private _searchProducts(index: number, value: string): void {
    this._activeIngredientIndex = index;
    this._ingredients = this._ingredients.map((ingredient, ingredientIndex) =>
      ingredientIndex === index
        ? { ...ingredient, productId: '', productSearch: value }
        : ingredient,
    );
  }

  private _selectIngredientProduct(index: number, product: any): void {
    this._ingredients = this._ingredients.map((ingredient, ingredientIndex) =>
      ingredientIndex === index
        ? {
            ...ingredient,
            productId: String(product.id),
            productSearch: product.name,
            quantityUnitId:
              product.qu_id_stock != null
                ? String(product.qu_id_stock)
                : String(this._quantityUnits[0]?.id ?? ''),
          }
        : ingredient,
    );
    this._activeIngredientIndex = null;
  }

  private _updateIngredient(
    index: number,
    field: keyof RecipeIngredient,
    value: string,
  ): void {
    this._ingredients = this._ingredients.map((ingredient, ingredientIndex) => {
      if (ingredientIndex !== index) return ingredient;
      const updated = { ...ingredient, [field]: value };
      return updated;
    });
  }

  private _filteredProducts(query: string): any[] {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return this._products.filter((product) =>
      product.name?.toLocaleLowerCase().includes(normalizedQuery),
    );
  }

  private async _getCreatedRecipeId(name: string): Promise<number | undefined> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let states: any[] | undefined;
      try {
        if (attempt === 0 || attempt % 10 === 0) {
          await this.hass.callService('homeassistant', 'update_entity', {
            entity_id: this._recipeEntity,
          });
        }
      } catch (error) {
        console.warn('Unable to refresh the recipe entity before loading its ID.', error);
      }

      try {
        const latestStates = await this.hass.callWS({ type: 'get_states' });
        states = Array.isArray(latestStates)
          ? latestStates
          : (Object.values(this.hass.states || {}) as any[]);
      } catch (error) {
        console.warn('Unable to read Home Assistant states while loading the recipe ID.', error);
        states = Object.values(this.hass.states || {}) as any[];
      }

      const recipes = states.reduce<any[]>(
        (allRecipes, state) => allRecipes.concat(state.attributes?.recipes || []),
        [],
      );
      const newRecipes = recipes.filter(
        (recipe) => recipe.id >= 0 && !this._knownRecipeIds.has(String(recipe.id)),
      );
      const exactNameMatch = newRecipes
        .filter((recipe) => recipe.name?.trim().toLocaleLowerCase() === name.toLocaleLowerCase())
        .sort((a, b) => Number(b.id) - Number(a.id))[0];
      const recipe =
        exactNameMatch ||
        newRecipes.sort((a, b) => Number(b.id) - Number(a.id))[0];
      if (recipe?.id != null) {
        this._createdRecipe = recipe;
        return Number(recipe.id);
      }

      if (attempt < 19) await new Promise((resolve) => window.setTimeout(resolve, 500));
    }
    return undefined;
  }

  private _ingredientPayloads(): Array<{ key: string; data: Record<string, unknown> }> {
    return this._ingredients.reduce<Array<{ key: string; data: Record<string, unknown> }>>(
      (payloads, ingredient) => {
        if (!ingredient.productId && !ingredient.amount.trim()) return payloads;
        const productId = Number(ingredient.productId);
        const amount = Number(ingredient.amount);
        if (!productId || !Number.isFinite(amount) || amount <= 0) return payloads;

        const data: Record<string, unknown> = {
          product_id: productId,
          amount,
          note: ingredient.note.trim(),
        };
        if (ingredient.quantityUnitId) data.qu_id = Number(ingredient.quantityUnitId);
        payloads.push({ key: JSON.stringify(data), data });
        return payloads;
      },
      [],
    );
  }

  private _hasIncompleteIngredient(): boolean {
    return this._ingredients.some((ingredient) => {
      const hasAnyValue =
        Boolean(ingredient.productId) ||
        Boolean(ingredient.amount.trim()) ||
        Boolean(ingredient.note.trim());
      const amount = Number(ingredient.amount);
      return hasAnyValue &&
        (!ingredient.productId || !Number.isFinite(amount) || amount <= 0);
    });
  }

  private _submit = async (event: Event): Promise<void> => {
    event.preventDefault();
    const name = this._name.trim();
    const servings = Number(this._servings);
    if (!name || !Number.isFinite(servings) || servings <= 0 || this._saving) return;
    if (this._hasIncompleteIngredient()) {
      this._error = getTranslation(this._lang).ingredientIncomplete;
      return;
    }

    this._saving = true;
    this._error = '';
    try {
      if (!this._recipeCreated) {
        await this.hass.callService('grocy', 'add_generic', {
          entity_type: 'recipes',
          data: {
            name,
            description: this._description.trim(),
            picture_file_name: '',
            base_servings: servings,
            desired_servings: servings,
            not_check_shoppinglist: 0,
            type: 'normal',
          },
        });
        this._recipeCreated = true;
      }

      if (this._createdRecipeId == null) {
        this._createdRecipeId = await this._getCreatedRecipeId(name);
        if (this._createdRecipeId == null) {
          throw new Error(getTranslation(this._lang).recipeCreatedUnavailable);
        }
      }

      for (const ingredient of this._ingredientPayloads()) {
        if (this._savedIngredientKeys.includes(ingredient.key)) continue;
        await this.hass.callService('grocy', 'add_generic', {
          entity_type: 'recipes_pos',
          data: {
            ...ingredient.data,
            recipe_id: this._createdRecipeId,
          },
        });
        this._savedIngredientKeys = [...this._savedIngredientKeys, ingredient.key];
      }

      try {
        await this.hass.callService('homeassistant', 'update_entity', {
          entity_id: this._recipeEntity,
        });
      } catch (error) {
        console.warn('Recipe created, but refreshing the recipe entity failed.', error);
      }
      if (this._createdRecipeId != null) {
        await this._onCreated?.(this._createdRecipeId, this._createdRecipe);
      }
      this._saving = false;
      this._close();
    } catch (error) {
      this._error = error instanceof Error ? error.message : String(error);
    } finally {
      this._saving = false;
    }
  };

  render() {
    if (!this._open) return html``;
    const t = getTranslation(this._lang);

    return html`
      <ha-dialog .hass=${this.hass} .open=${this._open} @closed=${this._close} hideActions .heading=${true}>
        <ha-dialog-header slot="heading">
          <ha-icon-button slot="navigationIcon" label=${t.close} @click=${this._close}>
            <ha-icon icon="mdi:arrow-left"></ha-icon>
          </ha-icon-button>
          <span slot="title">${t.createRecipe}</span>
        </ha-dialog-header>
        <form class="content" @submit=${this._submit}>
          <label>
            ${t.recipeName}
            <input
              name="name"
              required
              .value=${this._name}
              ?disabled=${this._saving || this._recipeCreated}
              @input=${(event: Event) => (this._name = (event.target as HTMLInputElement).value)}
            />
          </label>
          <label>
            ${t.recipeDescription}
            <textarea
              .value=${this._description}
              ?disabled=${this._saving || this._recipeCreated}
              @input=${(event: Event) => (this._description = (event.target as HTMLTextAreaElement).value)}
            ></textarea>
          </label>
          <label>
            ${t.recipeServings}
            <input
              type="number"
              min="0.01"
              step="any"
              required
              .value=${this._servings}
              ?disabled=${this._saving || this._recipeCreated}
              @input=${(event: Event) => (this._servings = (event.target as HTMLInputElement).value)}
            />
          </label>

          <div class="section-heading">
            <span>${t.recipeIngredients}</span>
            <ha-button
              type="button"
              appearance="plain"
              ?disabled=${this._saving || this._recipeCreated}
              @click=${this._addIngredient}>
              <ha-icon icon="mdi:plus" slot="start"></ha-icon>
              ${t.addIngredient}
            </ha-button>
          </div>
          <div class="ingredient-list">
            ${this._ingredients.map(
              (ingredient, index) => html`
                <div class="ingredient">
                  <label>
                    ${t.ingredientProduct}
                    <div class="product-picker">
                      <input
                        type="search"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-haspopup="listbox"
                        aria-expanded=${this._activeIngredientIndex === index}
                        placeholder=${t.selectIngredientProduct}
                        autocomplete="off"
                        .value=${ingredient.productSearch}
                        ?disabled=${this._saving || this._recipeCreated}
                        @focus=${() => (this._activeIngredientIndex = index)}
                        @blur=${() => (this._activeIngredientIndex = null)}
                        @input=${(event: Event) =>
                          this._searchProducts(index, (event.target as HTMLInputElement).value)}
                      />
                      ${this._activeIngredientIndex === index
                        ? html`
                            <div class="product-suggestions" role="listbox">
                              ${this._filteredProducts(ingredient.productSearch).length
                                ? this._filteredProducts(ingredient.productSearch).map(
                                    (product) => html`
                                      <button
                                        class="product-suggestion"
                                        type="button"
                                        role="option"
                                        @mousedown=${(event: Event) => event.preventDefault()}
                                        @click=${() => this._selectIngredientProduct(index, product)}>
                                        ${product.name}
                                      </button>
                                    `,
                                  )
                                : html`
                                    <div class="no-products">
                                      ${this._products.length ? t.noMatchingProducts : t.noProductsAvailable}
                                    </div>
                                  `}
                            </div>
                          `
                        : ''}
                    </div>
                  </label>
                  <label>
                    ${t.ingredientAmount}
                    <input
                      type="number"
                      min="0.0001"
                      step="any"
                      .value=${ingredient.amount}
                      ?disabled=${this._saving || this._recipeCreated}
                      @input=${(event: Event) =>
                        this._updateIngredient(index, 'amount', (event.target as HTMLInputElement).value)}
                    />
                  </label>
                  <label>
                    ${t.ingredientUnit}
                    <select
                      .value=${ingredient.quantityUnitId}
                      ?disabled=${this._saving || this._recipeCreated}
                      @change=${(event: Event) =>
                        this._updateIngredient(index, 'quantityUnitId', (event.target as HTMLSelectElement).value)}>
                      ${this._quantityUnits.map(
                        (unit) => html`<option value=${unit.id}>${unit.name}</option>`,
                      )}
                    </select>
                  </label>
                  <ha-button
                    type="button"
                    appearance="plain"
                    aria-label=${t.removeIngredient}
                    title=${t.removeIngredient}
                    ?disabled=${this._saving || this._recipeCreated}
                    @click=${() => this._removeIngredient(index)}>
                    <ha-icon icon="mdi:delete-outline"></ha-icon>
                  </ha-button>
                  <label class="ingredient-note">
                    ${t.ingredientNote}
                    <input
                      .value=${ingredient.note}
                      ?disabled=${this._saving || this._recipeCreated}
                      @input=${(event: Event) =>
                        this._updateIngredient(index, 'note', (event.target as HTMLInputElement).value)}
                    />
                  </label>
                </div>
              `,
            )}
          </div>
        </form>
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : ''}
        ${this._saving
          ? html`
              <div class="saving" role="status">
                <ha-circular-progress indeterminate active></ha-circular-progress>
                <span>${t.loading}</span>
              </div>
            `
          : ''}
        <div class="actions">
          <ha-button appearance="plain" ?disabled=${this._saving} @click=${this._close}>${t.cancel}</ha-button>
          <ha-button
            type="submit"
            variant="success"
            raised
            ?disabled=${this._saving || !this._name.trim()}
            @click=${this._submit}>
            ${t.createRecipe}
          </ha-button>
        </div>
      </ha-dialog>
    `;
  }
}
