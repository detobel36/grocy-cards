import { GrocyObjectLocation } from '@/models/object-location';
import { GrocyObjectProductGroup } from '@/models/object-product-group';
import { GrocyProduct } from '@/models/object-product';
import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

type SelectOption = { id: number; name: string; active?: number };
type ProductFormParams = {
  productGroups?: GrocyObjectProductGroup[];
  locations?: GrocyObjectLocation[];
  products?: GrocyProduct[];
  quantityUnits?: SelectOption[];
  shoppingLocations?: SelectOption[];
  defaultLocationId?: number;
  productDefaults?: Record<string, unknown>;
};

const checkboxFields = [
  'active',
  'move_on_open',
  'cumulate_min_stock_amount_of_sub_products',
  'treat_opened_as_out_of_stock',
  'should_not_be_frozen',
  'enable_tare_weight_handling',
  'not_check_stock_fulfillment_for_recipes',
  'auto_reprint_stock_label',
  'disable_open',
  'hide_on_stock_overview',
  'no_own_stock',
];

const numberFields = [
  'min_stock_amount',
  'default_best_before_days',
  'default_best_before_days_after_open',
  'default_best_before_days_after_freezing',
  'default_best_before_days_after_thawing',
  'due_type',
  'qu_id_stock',
  'qu_id_purchase',
  'qu_id_consume',
  'qu_id_price',
  'tare_weight',
  'calories',
  'quick_consume_amount',
  'quick_open_amount',
  'default_stock_label_type',
  'default_purchase_price_type',
];

const activeOptions = <T extends SelectOption>(items: T[] | undefined): T[] =>
  (items ?? []).filter((item) => Number(item.active ?? 1) !== 0);

let infoTipId = 0;

@customElement('grocy-product-create-form')
export class GrocyProductCreateForm extends LitElement {
  @property({ attribute: false }) public params: ProductFormParams = {};
  @property({ type: String }) public language = 'en';
  @property({ type: Boolean }) public saving = false;
  @state() private _values: Record<string, string | boolean> = {};

  protected willUpdate(changedProperties: Map<string, unknown>): void {
    if (changedProperties.has('params')) this._setInitialValues();
  }

  private _setInitialValues(): void {
    const defaults = this.params.productDefaults ?? {};
    const example = this.params.products?.[0];
    const locations = activeOptions(this.params.locations);
    const units = activeOptions(this.params.quantityUnits);
    const firstUnit = units[0]?.id;
    const requestedLocation =
      this.params.defaultLocationId ?? defaults.location_id ?? locations[0]?.id;
    const locationId = locations.some(
      (location) => Number(location.id) === Number(requestedLocation),
    )
      ? requestedLocation
      : locations[0]?.id;
    const unitValue = (field: string): string => {
      const requested =
        defaults[field] ?? example?.[field as keyof GrocyProduct] ?? firstUnit;
      return String(
        units.some((unit) => Number(unit.id) === Number(requested))
          ? requested
          : firstUnit ?? '',
      );
    };

    this._values = {
      name: '',
      active: true,
      parent_product_id: '',
      description: '',
      location_id: String(locationId ?? ''),
      default_consume_location_id: '',
      move_on_open: false,
      shopping_location_id: '',
      min_stock_amount: '0',
      cumulate_min_stock_amount_of_sub_products: false,
      treat_opened_as_out_of_stock: false,
      due_type: '1',
      default_best_before_days: '0',
      default_best_before_days_after_open: '0',
      default_best_before_days_after_freezing: '0',
      default_best_before_days_after_thawing: '0',
      should_not_be_frozen: false,
      product_group_id: '',
      qu_id_stock: unitValue('qu_id_stock'),
      qu_id_purchase: unitValue('qu_id_purchase'),
      qu_id_consume: unitValue('qu_id_consume'),
      qu_id_price: unitValue('qu_id_price'),
      enable_tare_weight_handling: false,
      tare_weight: '0',
      not_check_stock_fulfillment_for_recipes: false,
      calories: '0',
      quick_consume_amount: '1',
      quick_open_amount: '1',
      default_stock_label_type: '0',
      auto_reprint_stock_label: false,
      default_purchase_price_type: '1',
      disable_open: false,
      hide_on_stock_overview: false,
      no_own_stock: false,
    };

    for (const [field, value] of Object.entries(defaults)) {
      if (field in this._values && value !== undefined && value !== null) {
        this._values[field] = checkboxFields.includes(field)
          ? Number(value) !== 0
          : String(value);
      }
    }
  }

  private _setValue(field: string, value: string | boolean): void {
    this._values = { ...this._values, [field]: value };
  }

  private _value(field: string): string {
    return String(this._values[field] ?? '');
  }

  private _infoTip(text: string): TemplateResult {
    const targetId = `grocy-product-info-${++infoTipId}`;
    return html`
      <span class="info-tip">
        <ha-icon
          id=${targetId}
          tabindex="0"
          icon="mdi:information-outline"
          aria-label=${text}
        ></ha-icon>
        <ha-tooltip for=${targetId}>${text}</ha-tooltip>
      </span>
    `;
  }

  private _select(
    label: string,
    field: string,
    options: SelectOption[],
    required = false,
    hint = '',
  ): TemplateResult {
    return html`
      <label class="field">
        <span class="field-label">
          ${label}${required ? html` <span class="required">*</span>` : ''}
          ${hint ? this._infoTip(hint) : ''}
        </span>
        <select
          data-field=${field}
          .value=${this._value(field)}
          ?required=${required}
          @change=${(event: Event) =>
            this._setValue(field, (event.target as HTMLSelectElement).value)}
        >
          <option value="" ?selected=${!this._value(field)}></option>
          ${options.map(
            (option) =>
              html`<option
                value=${option.id}
                ?selected=${String(option.id) === this._value(field)}
              >
                ${option.name}
              </option>`,
          )}
        </select>
      </label>
    `;
  }

  private _number(
    label: string,
    field: string,
    min = 0,
    hint = '',
    required = true,
  ): TemplateResult {
    return html`
      <label class="field">
        <span class="field-label">
          ${label}
          ${hint ? this._infoTip(hint) : ''}
        </span>
        <input
          type="number"
          min=${min}
          step="any"
          ?required=${required}
          .value=${this._value(field)}
          @input=${(event: InputEvent) =>
            this._setValue(field, (event.target as HTMLInputElement).value)}
        />
      </label>
    `;
  }

  private _checkbox(label: string, field: string, hint = ''): TemplateResult {
    return html`
      <label class="checkbox-field">
        <input
          type="checkbox"
          .checked=${Boolean(this._values[field])}
          @change=${(event: Event) =>
            this._setValue(field, (event.target as HTMLInputElement).checked)}
        />
        <span>
          ${label}
          ${hint ? this._infoTip(hint) : ''}
        </span>
      </label>
    `;
  }

  private _submit = (event: Event): void => {
    const t = getTranslation(this.language);
    event.preventDefault();
    const form = this.renderRoot.querySelector('form');
    if (!form) return;
    const nameInput = form.querySelector<HTMLInputElement>('[name="name"]');
    if (!this._value('name').trim()) {
      nameInput?.setCustomValidity(t.productNameRequired);
      form.reportValidity();
      nameInput?.setCustomValidity('');
      return;
    }
    if (!form.reportValidity()) return;

    const data: Record<string, unknown> = {
      ...this.params.productDefaults,
      name: this._value('name').trim(),
      description: this._value('description').trim(),
    };
    for (const field of numberFields) {
      const value = this._value(field);
      if (value !== '') data[field] = Number(value);
    }
    for (const field of checkboxFields) {
      data[field] = this._values[field] ? 1 : 0;
    }
    for (const field of ['parent_product_id', 'default_consume_location_id']) {
      const value = this._value(field);
      data[field] = value ? Number(value) : null;
    }
    for (const field of [
      'location_id',
      'shopping_location_id',
      'product_group_id',
    ]) {
      const value = this._value(field);
      if (value) data[field] = Number(value);
    }

    this.dispatchEvent(
      new CustomEvent('product-form-submit', {
        detail: { data },
        bubbles: true,
        composed: true,
      }),
    );
  };

  render() {
    const t = getTranslation(this.language);
    const parentProducts = (this.params.products ?? []).filter(
      (product) =>
        Number(product.active ?? 1) !== 0 &&
        (product.parent_product_id ?? null) === null,
    );
    const locations = activeOptions(this.params.locations);
    const groups = activeOptions(this.params.productGroups);
    const stores = activeOptions(this.params.shoppingLocations);
    const units = activeOptions(this.params.quantityUnits);
    const missingOptions = [
      { available: locations.length > 0, label: t.locationEntityLabel },
      { available: stores.length > 0, label: t.shoppingLocationEntityLabel },
      { available: groups.length > 0, label: t.productGroupEntityLabel },
      { available: units.length > 0, label: t.ingredientUnit },
    ].filter((option) => !option.available);
    const canSubmit =
      this._value('name').trim().length > 0 &&
      locations.some((location) => String(location.id) === this._value('location_id')) &&
      ['qu_id_stock', 'qu_id_purchase', 'qu_id_consume', 'qu_id_price'].every((field) =>
        units.some((unit) => String(unit.id) === this._value(field)),
      ) &&
      numberFields
        .filter((field) => field !== 'calories')
        .every((field) => this._value(field) !== '');

    return html`
      <form class="content" @submit=${this._submit}>
        <div class="fields">
          ${missingOptions.length
            ? html`
              <aside class="setup-notice" role="status">
                <strong>${t.missingReferenceListsTitle}</strong>
                <p>
                  ${t.missingReferenceListsDescription}
                </p>
                <ul>
                  ${missingOptions.map((option) => html`<li>${option.label}</li>`)}
                </ul>
                <ol>
                  <li>${t.openEntitySettings}</li>
                  <li>${t.findGrocyEntities}</li>
                  <li>${t.enableReferenceLists}</li>
                </ol>
                <small>
                  ${t.entityNamesMayVary}
                  <code>locations</code>, <code>shopping_locations</code>,
                  <code>product_groups</code>, <code>quantity_units</code>.
                </small>
              </aside>
            `
            : ''}

        <fieldset>
          <legend>${t.generalInformationLabel}</legend>
          <label class="field">
            <span>${t.productNameLabel} <span class="required">*</span></span>
            <input
              name="name"
              type="text"
              required
              maxlength="255"
              autocomplete="off"
              .value=${this._value('name')}
              @input=${(event: InputEvent) =>
                this._setValue('name', (event.target as HTMLInputElement).value)}
            />
          </label>
          ${this._checkbox(t.activeLabel, 'active')}
          ${this._select(
            t.parentProductLabel,
            'parent_product_id',
            parentProducts,
            false,
            t.parentProductHint,
          )}
          <label class="field">
            <span>${t.recipeDescription}</span>
            <textarea
              rows="3"
              .value=${this._value('description')}
              @input=${(event: InputEvent) =>
                this._setValue('description', (event.target as HTMLTextAreaElement).value)}
            ></textarea>
          </label>
          ${this._select(t.productGroupEntityLabel, 'product_group_id', groups)}
        </fieldset>

        <fieldset>
          <legend>${t.locationsAndStockLabel}</legend>
          ${this._select(
            t.defaultStockLocationLabel,
            'location_id',
            locations,
            true,
            t.defaultStockLocationHint,
          )}
          ${this._select(
            t.defaultConsumeLocationLabel,
            'default_consume_location_id',
            locations,
            false,
            t.defaultConsumeLocationHint,
          )}
          ${this._select(
            t.defaultStoreLabel,
            'shopping_location_id',
            stores,
            false,
            t.defaultStoreHint,
          )}
          ${this._number(
            t.minimumStockLabel,
            'min_stock_amount',
            0,
            t.minimumStockHint,
          )}
          ${this._checkbox(
            t.cumulateSubproductStockLabel,
            'cumulate_min_stock_amount_of_sub_products',
            t.cumulateSubproductStockHint,
          )}
          ${this._checkbox(
            t.openedOutOfStockLabel,
            'treat_opened_as_out_of_stock',
            t.openedOutOfStockHint,
          )}
          ${this._checkbox(
            t.moveOnOpenLabel,
            'move_on_open',
            t.moveOnOpenHint,
          )}
          ${this._checkbox(
            t.disableOwnStockLabel,
            'no_own_stock',
            t.disableOwnStockHint,
          )}
          ${this._checkbox(
            t.hideFromStockLabel,
            'hide_on_stock_overview',
            t.hideFromStockHint,
          )}
        </fieldset>

        <fieldset>
          <legend>${t.unitsAndTareLabel}</legend>
          ${this._select(
            t.stockUnitLabel,
            'qu_id_stock',
            units,
            true,
            t.stockUnitHint,
          )}
          ${this._select(
            t.purchaseUnitLabel,
            'qu_id_purchase',
            units,
            true,
            t.purchaseUnitHint,
          )}
          ${this._select(
            t.consumeUnitLabel,
            'qu_id_consume',
            units,
            true,
            t.consumeUnitHint,
          )}
          ${this._select(
            t.priceUnitLabel,
            'qu_id_price',
            units,
            true,
            t.priceUnitHint,
          )}
          ${this._checkbox(
            t.tareWeightHandlingLabel,
            'enable_tare_weight_handling',
            t.tareWeightHandlingHint,
          )}
          ${this._number(t.tareWeightLabel, 'tare_weight')}
        </fieldset>

        <fieldset>
          <legend>${t.datesAndFreezingLabel}</legend>
          <label class="field">
            <span class="field-label">
              ${t.dueTypeLabel}
              ${this._infoTip(t.dueTypeHint)}
            </span>
            <select
              data-field="due_type"
              .value=${this._value('due_type')}
              @change=${(event: Event) =>
                this._setValue('due_type', (event.target as HTMLSelectElement).value)}
            >
              <option value="1" ?selected=${this._value('due_type') === '1'}>
                ${t.bestBeforeDateOption}
              </option>
              <option value="2" ?selected=${this._value('due_type') === '2'}>
                ${t.expirationDateOption}
              </option>
            </select>
          </label>
          ${this._number(
            t.defaultBestBeforeDaysLabel,
            'default_best_before_days',
            -1,
            t.neverExpiresHint,
          )}
          ${this._number(
            t.daysAfterOpeningLabel,
            'default_best_before_days_after_open',
            0,
            t.openingDisablesDateHint,
          )}
          ${this._number(
            t.daysAfterFreezingLabel,
            'default_best_before_days_after_freezing',
            -1,
            t.neverExpiresHint,
          )}
          ${this._number(t.daysAfterThawingLabel, 'default_best_before_days_after_thawing')}
          ${this._checkbox(
            t.shouldNotBeFrozenLabel,
            'should_not_be_frozen',
            t.shouldNotBeFrozenHint,
          )}
        </fieldset>

        <fieldset>
          <legend>${t.consumptionAndRecipesLabel}</legend>
          ${this._checkbox(
            t.skipRecipeStockCheckLabel,
            'not_check_stock_fulfillment_for_recipes',
            t.skipRecipeStockCheckHint,
          )}
          ${this._number(
            t.energyPerStockUnitLabel,
            'calories',
            0,
            t.energyPerStockUnitHint,
            false,
          )}
          ${this._number(
            t.quickConsumeAmountLabel,
            'quick_consume_amount',
            0.00001,
            t.quickConsumeAmountHint,
          )}
          ${this._number(
            t.quickOpenAmountLabel,
            'quick_open_amount',
            0.00001,
            t.quickOpenAmountHint,
          )}
          ${this._checkbox(t.cannotBeOpenedLabel, 'disable_open')}
        </fieldset>

        <fieldset>
          <legend>${t.labelsAndPurchasesLabel}</legend>
          <label class="field">
            <span class="field-label">
              ${t.defaultStockLabelLabel}
              ${this._infoTip(t.defaultStockLabelHint)}
            </span>
            <select
              data-field="default_stock_label_type"
              .value=${this._value('default_stock_label_type')}
              @change=${(event: Event) =>
                this._setValue('default_stock_label_type', (event.target as HTMLSelectElement).value)}
            >
              <option value="0" ?selected=${this._value('default_stock_label_type') === '0'}>${t.noLabelOption}</option>
              <option value="1" ?selected=${this._value('default_stock_label_type') === '1'}>${t.oneLabelOption}</option>
              <option value="2" ?selected=${this._value('default_stock_label_type') === '2'}>
                ${t.labelPerUnitOption}
              </option>
            </select>
          </label>
          ${this._checkbox(t.autoReprintLabel, 'auto_reprint_stock_label')}
          <label class="field">
            <span class="field-label">
              ${t.purchasePriceTypeLabel}
              ${this._infoTip(t.purchasePriceTypeHint)}
            </span>
            <select
              data-field="default_purchase_price_type"
              .value=${this._value('default_purchase_price_type')}
              @change=${(event: Event) =>
                this._setValue('default_purchase_price_type', (event.target as HTMLSelectElement).value)}
            >
              <option value="1" ?selected=${this._value('default_purchase_price_type') === '1'}>
                ${t.unspecifiedOption}
              </option>
              <option value="2" ?selected=${this._value('default_purchase_price_type') === '2'}>
                ${t.unitPriceOption}
              </option>
              <option value="3" ?selected=${this._value('default_purchase_price_type') === '3'}>
                ${t.totalPriceOption}
              </option>
            </select>
          </label>
        </fieldset>
        </div>

        <div class="form-actions">
          <ha-button appearance="plain" variant="danger" .disabled=${this.saving} @click=${this._cancel}>
            ${t.cancel}
          </ha-button>
          <ha-button
            appearance="plain"
            .disabled=${!canSubmit || this.saving}
            @click=${this._submit}
          >
            ${this.saving ? t.loading : t.createProduct}
          </ha-button>
        </div>
      </form>
    `;
  }

  private _cancel = (): void => {
    this.dispatchEvent(new CustomEvent('product-form-cancel', { bubbles: true, composed: true }));
  };

  static styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      min-width: 0;
    }

    .content {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      width: min(660px, calc(100vw - 48px));
      max-width: 100%;
      min-width: 0;
      max-height: min(70vh, 760px);
      overflow: hidden;
      padding: 8px 4px 0 0;
    }

    .fields {
      display: grid;
      flex: 1 1 auto;
      gap: 12px;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 0 8px 12px 0;
    }

    fieldset {
      display: grid;
      gap: 12px;
      min-width: 0;
      margin: 0;
      padding: 12px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
    }

    legend {
      padding: 0 6px;
      color: var(--primary-text-color);
      font-weight: 600;
    }

    .field {
      display: grid;
      gap: 5px;
      color: var(--primary-text-color);
      font-size: 14px;
    }

    .field-label {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .info-tip {
      display: inline-flex;
      flex: 0 0 auto;
      color: var(--secondary-text-color);
      cursor: help;
      vertical-align: middle;
    }

    .info-tip ha-icon {
      --mdc-icon-size: 16px;
    }

    .info-tip ha-icon:focus-visible {
      border-radius: 50%;
      outline: 2px solid var(--primary-color);
    }

    input[type='text'],
    input[type='number'],
    textarea,
    select {
      box-sizing: border-box;
      width: 100%;
      min-height: 40px;
      padding: 8px 10px;
      border: 1px solid var(--outline-color, var(--divider-color));
      border-radius: 4px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
    }

    input:focus,
    textarea:focus,
    select:focus {
      border-color: var(--primary-color);
      outline: 1px solid var(--primary-color);
    }

    .checkbox-field {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      color: var(--primary-text-color);
    }

    .checkbox-field input {
      margin-top: 3px;
      accent-color: var(--primary-color);
    }

    small {
      color: var(--secondary-text-color);
      font-size: 12px;
    }

    .required {
      color: var(--error-color, var(--error-state-color));
    }

    .setup-notice {
      padding: 12px 14px;
      border-inline-start: 4px solid var(--warning-color, #ff9800);
      border-radius: 4px;
      background: color-mix(in srgb, var(--warning-color, #ff9800) 12%, var(--card-background-color));
      color: var(--primary-text-color);
      font-size: 14px;
    }

    .setup-notice p {
      margin: 8px 0;
    }

    .setup-notice ul,
    .setup-notice ol {
      margin: 6px 0;
      padding-inline-start: 22px;
    }

    .setup-notice small {
      display: block;
      margin-top: 8px;
    }

    .setup-notice code {
      color: var(--primary-text-color);
    }

    .form-actions {
      display: flex;
      flex: 0 0 auto;
      justify-content: flex-end;
      gap: 8px;
      padding: 10px 8px 8px 0;
      border-top: 1px solid var(--divider-color);
      background: var(--card-background-color);
    }

    @media (max-width: 600px) {
      .content {
        max-height: 65vh;
      }
    }
  `;
}
