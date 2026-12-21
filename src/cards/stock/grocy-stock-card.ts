import { GrocyObjectLocation } from '@/models/object-location';
import { GrocyObjectProductGroup } from '@/models/object-product-group';
import { GrocyProduct } from '@/models/object-product';
import { type HomeAssistant } from 'custom-card-helpers';
import { html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { when } from 'lit/directives/when.js';
import { render as renderStockItem } from '../../components/stock-item/stock-item';
import { openCreateProductDialog } from '../../dialogs/dialog-create-product';
import { openGrocyDialog } from '../../dialogs/dialog-service';
import { GrocyStock } from '../../models/stock';
import { getTranslation } from '@/utils/i18n';
import { GrocyStockCardStyles } from './grocy-stock-card.style';
import {
  defaultEntities,
  getStockConfigFormSchema,
  GrocyStockCardConfig,
  normalizeStockCardStyle,
  StockCardEntities,
  StockItemAction,
  stubConfig,
} from './grocy-stock-config';

declare global {
  interface Window {
    customCards: Array<object>;
  }
}

// Register in HA card list
window.customCards = window.customCards || [];
window.customCards.push({
  description: 'Stock card for Grocy integration',
  name: 'Stock card',
  preview: true,
  type: 'grocy-stock-card',
});

type LoadingAction =
  | 'stock-increase'
  | 'stock-decrease'
  | 'stock-consume-one'
  | 'stock-consume-all'
  | 'stock-transfer';
type StockGrouping = 'location' | 'shop' | 'productGroup';
type StockOption = { id: number; name: string };
type StockRefreshWaiter = {
  previousRevision: string;
  resolve: () => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};
type ShoppingListOption = StockOption & { active?: number };
type ShoppingListRefreshWaiter = {
  matches: () => boolean;
  resolve: () => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};

@customElement('grocy-stock-card')
export class GrocyStockCard extends LitElement {
  @property({ attribute: false }) public _hass!: HomeAssistant;
  @state() config?: GrocyStockCardConfig;

  @state() private _textFilter = '';
  @state() private _groupFilterId: string = '';
  @state() private _productStateLoading: { id: number; action: LoadingAction }[] = [];
  @state() private _productGroups: GrocyObjectProductGroup[] = [];
  @state() private _productCatalog: GrocyProduct[] = [];
  @state() private _locations: GrocyObjectLocation[] = [];
  @state() private _shoppingLocations: StockOption[] = [];
  @state() private _shoppingLists: ShoppingListOption[] = [];
  @state() private _shoppingListsEntityAvailable = false;
  @state() private _locationStock: Record<number, GrocyStock[]> = {};
  @state() private _activeLocationId: number | null = null;
  @state() private _activeFilterId = '';
  @state() private _stockError = '';
  @state() private _transferringProduct: GrocyStock | null = null;
  @state() private _transferSourceLocationId: number | null = null;
  @state() private _transferLocationId = '';
  @state() private _transferAmount = '';
  @state() private _transferError = '';

  private _stockRefreshWaiters = new Set<StockRefreshWaiter>();
  private _shoppingListRefreshWaiters = new Set<ShoppingListRefreshWaiter>();
  private _hasStockByLocation = false;

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    this._syncGrocyData();
  }

  setConfig(config: GrocyStockCardConfig) {
    const rawConfig = config as GrocyStockCardConfig & {
      entities?: Partial<StockCardEntities>;
      stockEntity?: string;
      productEntity?: string;
      locationEntity?: string;
      shoppingLocationEntity?: string;
      productGroupEntity?: string;
      shoppingListsEntity?: string;
      shoppingListEntity?: string;
    };
    const entities: Partial<StockCardEntities> = rawConfig.entities ?? {};
    const displayOptions = config.display_options ?? {};
    const organization = config.organization ?? {};
    const actions = config.actions ?? {};
    const displayDecreaseBtn =
      actions.displayDecreaseBtn ??
      config.displayDecreaseBtn ??
      actions.displayConsumeBtn ??
      config.displayConsumeBtn ??
      stubConfig.displayDecreaseBtn;
    const displayConsumeOneBtn =
      actions.displayConsumeOneBtn ??
      config.displayConsumeOneBtn ??
      stubConfig.displayConsumeOneBtn;
    const displayConsumeAllBtn =
      actions.displayConsumeAllBtn ??
      config.displayConsumeAllBtn ??
      actions.displayDeleteBtn ??
      config.displayDeleteBtn ??
      stubConfig.displayConsumeAllBtn;
    const rawAddProductPosition =
      actions.positionAddProductBtn ??
      config.positionAddProductBtn ??
      stubConfig.positionAddProductBtn;
    // Older stock-card configurations used `top` for the title/header position.
    const positionAddProductBtn =
      rawAddProductPosition === 'top' ? 'header' : rawAddProductPosition;
    if (
      config.organization?.filterBy !== undefined ||
      config.filterBy !== undefined ||
      config.groupFilterType !== undefined
    ) {
      const nextFilterBy = config.organization?.filterBy ?? config.filterBy ?? config.groupFilterType ?? '';
      if (nextFilterBy !== this._filterBy) {
        this._activeFilterId = '';
      }
    }
    this.config = {
      ...stubConfig,
      ...config,
      entities: {
        stockEntity:
          entities.stockEntity ?? rawConfig.stockEntity ?? defaultEntities.stockEntity,
        productEntity:
          entities.productEntity ?? rawConfig.productEntity ?? defaultEntities.productEntity,
        locationEntity:
          entities.locationEntity ?? rawConfig.locationEntity ?? defaultEntities.locationEntity,
        shoppingLocationEntity:
          entities.shoppingLocationEntity ??
          rawConfig.shoppingLocationEntity ??
          defaultEntities.shoppingLocationEntity,
        productGroupEntity:
          entities.productGroupEntity ??
          rawConfig.productGroupEntity ??
          defaultEntities.productGroupEntity,
        shoppingListsEntity:
          entities.shoppingListsEntity ??
          rawConfig.shoppingListsEntity ??
          defaultEntities.shoppingListsEntity,
        shoppingListEntity:
          entities.shoppingListEntity ??
          rawConfig.shoppingListEntity ??
          defaultEntities.shoppingListEntity,
      },
      displayPicture: displayOptions.displayPicture ?? config.displayPicture ?? stubConfig.displayPicture,
      displayAddBtn: actions.displayAddBtn ?? config.displayAddBtn ?? stubConfig.displayAddBtn,
      displayDecreaseBtn,
      displayConsumeOneBtn,
      displayConsumeAllBtn,
      displayAddToCart: actions.displayAddToCart ?? config.displayAddToCart ?? stubConfig.displayAddToCart,
      displayTransferBtn:
        actions.displayTransferBtn ?? config.displayTransferBtn ?? stubConfig.displayTransferBtn,
      displayAddProduct: actions.displayAddProduct ?? config.displayAddProduct ?? stubConfig.displayAddProduct,
      positionAddProductBtn,
      filterBy: organization.filterBy ?? config.filterBy ?? config.groupFilterType ?? stubConfig.filterBy,
      groupBy: organization.groupBy ?? config.groupBy ?? stubConfig.groupBy,
      displayGroupNames: organization.displayGroupNames ?? config.displayGroupNames ?? stubConfig.displayGroupNames,
      showAllTab: organization.showAllTab ?? config.showAllTab ?? stubConfig.showAllTab,
      actions: {
        ...stubConfig.actions,
        ...actions,
        clickAction: actions.clickAction ?? stubConfig.actions?.clickAction ?? 'none',
        longPressAction: actions.longPressAction ?? stubConfig.actions?.longPressAction ?? 'none',
        buttonsOnSecondLine:
          actions.buttonsOnSecondLine ?? config.buttonsOnSecondLine ?? false,
      },
      style: normalizeStockCardStyle(config.style),
    };
    if (this._hass) {
      this._syncGrocyData();
    }
  }

  static getConfigElement() {
    return document.createElement('grocy-stock-card-editor');
  }

  static getStubConfig(): GrocyStockCardConfig {
    return stubConfig;
  }

  get stock(): GrocyStock[] {
    const entity = this._hass.states[this._getStockEntityId()];
    const products = entity?.attributes?.products;
    return Array.isArray(products) ? (products as GrocyStock[]) : [];
  }

  private _getStockEntityId(): string {
    return this.config?.entities?.stockEntity ?? defaultEntities.stockEntity;
  }

  private _getEntityId(entity: keyof StockCardEntities): string {
    return this.config?.entities?.[entity] ?? defaultEntities[entity];
  }

  private _getArrayAttribute<T>(attribute: string, entityId: string): T[] {
    const configuredValue = this._hass.states[entityId]?.attributes?.[attribute];
    if (Array.isArray(configuredValue)) return configuredValue as T[];

    const discoveredEntity = Object.values(this._hass.states).find((state) =>
      Array.isArray(state.attributes?.[attribute]),
    );
    const discoveredValue = discoveredEntity?.attributes?.[attribute];
    return Array.isArray(discoveredValue) ? (discoveredValue as T[]) : [];
  }

  private _syncGrocyData(): void {
    const stockEntity = this._hass.states[this._getStockEntityId()];
    const attributes = stockEntity?.attributes ?? {};
    this._locations = this._getArrayAttribute<GrocyObjectLocation>(
      'locations',
      this._getEntityId('locationEntity'),
    ).filter((location) => Number(location.active ?? 1) !== 0);
    this._productGroups = this._getArrayAttribute<GrocyObjectProductGroup>(
      'product_groups',
      this._getEntityId('productGroupEntity'),
    );
    const productAttributes =
      this._hass.states[this._getEntityId('productEntity')]?.attributes ?? {};
    const productCatalog = Array.isArray(productAttributes.products_catalog)
      ? productAttributes.products_catalog
      : Array.isArray(productAttributes.products)
        ? productAttributes.products
        : this._getArrayAttribute<GrocyProduct>(
            'products_catalog',
            this._getEntityId('productEntity'),
          );
    this._productCatalog = Array.isArray(productCatalog)
      ? (productCatalog as GrocyProduct[])
      : Array.isArray(attributes.products_catalog)
        ? (attributes.products_catalog as GrocyProduct[])
        : [];
    this._shoppingLocations = this._getArrayAttribute<StockOption>(
      'shopping_locations',
      this._getEntityId('shoppingLocationEntity'),
    );
    this._shoppingListsEntityAvailable = Object.values(this._hass.states).some((state) =>
      Array.isArray(state.attributes?.shopping_lists),
    );
    this._shoppingLists = this._getArrayAttribute<ShoppingListOption>(
      'shopping_lists',
      this._getEntityId('shoppingListsEntity'),
    ).filter((list) => Number(list.active ?? 1) !== 0);

    const stockByLocationAttribute =
      attributes.stock_by_location !== null &&
      typeof attributes.stock_by_location === 'object' &&
      !Array.isArray(attributes.stock_by_location);
    const stockByLocation = stockByLocationAttribute
      ? (attributes.stock_by_location as Record<string, { product_id: number; amount: number }[]>)
      : {};
    const hasStockByLocation =
      stockByLocationAttribute && Object.keys(stockByLocation).length > 0;
    this._hasStockByLocation = hasStockByLocation;
    const productsById = new Map<number, GrocyStock | GrocyProduct>(
      [...this._productCatalog, ...this.stock].map((product) => [product.id, product]),
    );
    const locationStock: Record<number, GrocyStock[]> = {};

    for (const location of this._locations) {
      const locationId = Number(location.id);
      const amounts = new Map<number, number>();
      const entries = stockByLocation[String(locationId)];

      if (Array.isArray(entries)) {
        for (const entry of entries) {
          const productId = Number(entry.product_id);
          amounts.set(productId, (amounts.get(productId) ?? 0) + Number(entry.amount ?? 0));
        }
      } else if (!hasStockByLocation) {
        for (const product of this.stock) {
          if (Number(product.location_id) === locationId) {
            amounts.set(product.id, Number(product.available_amount ?? 0));
          }
        }
      }

      locationStock[locationId] = [...amounts.entries()]
        .map(([productId, amount]) => {
          const source = productsById.get(productId);
          if (!source) return null;
          return {
            ...source,
            id: productId,
            name: source.name ?? `${getTranslation(this._hass?.language).defaultProductName} ${productId}`,
            product_group_id: Number(source.product_group_id ?? 0),
            location_id: locationId,
            available_amount: amount,
            amount_aggregated: amount,
            amount_opened: Number((source as GrocyStock).amount_opened ?? 0),
            amount_opened_aggregated: Number(
              (source as GrocyStock).amount_opened_aggregated ?? 0,
            ),
            is_aggregated_amount: Boolean(
              (source as GrocyStock).is_aggregated_amount ?? false,
            ),
            best_before_date: (source as GrocyStock).best_before_date ?? '',
            barcodes: (source as GrocyStock).barcodes ?? [],
            product_barcodes: (source as GrocyStock).product_barcodes ?? [],
            amount_missing: (source as GrocyStock).amount_missing ?? null,
            is_partly_in_stock: (source as GrocyStock).is_partly_in_stock ?? null,
            default_quantity_unit_purchase:
              (source as GrocyStock).default_quantity_unit_purchase ?? null,
            picture_url: source.picture_url ?? null,
          } as GrocyStock;
        })
        .filter((product): product is GrocyStock => product !== null)
        .sort((a, b) => a.name.localeCompare(b.name));
    }

    this._locationStock = locationStock;
    this._resolveStockRefreshWaiters();
    this._resolveShoppingListRefreshWaiters();
    this._syncActiveFilter();
    if (
      this._locations.length > 0 &&
      (this._activeLocationId === null ||
        !this._locations.some((location) => Number(location.id) === this._activeLocationId))
    ) {
      this._activeLocationId = Number(this._locations[0].id);
    } else if (this._locations.length === 0) {
      this._activeLocationId = null;
    }
    this._stockError = '';
  }

  stockToDisplay(): GrocyStock[] {
    const filterBy = this._filterBy;
    let stockToDisplay =
      filterBy === 'location' && this._activeFilterId !== ''
        ? this._locationStock[Number(this._activeFilterId)] ??
          this.stock.filter(
            (product) => Number(product.location_id) === Number(this._activeFilterId),
          )
        : this.stock;
    if (this._textFilter !== '') {
      stockToDisplay = stockToDisplay.filter((product) =>
        product.name?.toLowerCase().includes(this._textFilter.toLowerCase()),
      );
    }
    if (this._activeFilterId !== '' && filterBy !== 'location') {
      stockToDisplay = stockToDisplay.filter((product) => {
        switch (filterBy) {
          case 'group':
            return Number(product.product_group_id).toString() === this._activeFilterId;
          case 'shop':
            return Number(product.shopping_location_id ?? 0).toString() === this._activeFilterId;
          default:
            return true;
        }
      });
    }
    return this._sortStock(stockToDisplay);
  }

  private get _filterBy(): '' | 'group' | 'location' | 'shop' {
    return this.config?.filterBy ?? this.config?.groupFilterType ?? '';
  }

  private _getGroupValue(product: GrocyStock, groupBy: StockGrouping): number {
    switch (groupBy) {
      case 'location':
        return Number(product.location_id ?? 0);
      case 'shop':
        return Number(product.shopping_location_id ?? 0);
      case 'productGroup':
        return Number(product.product_group_id ?? 0);
    }
  }

  private _getGroupName(id: number, groupBy: StockGrouping): string {
    const t = getTranslation(this._hass?.language);
    if (id === 0) {
      return groupBy === 'location'
        ? t.noLocationLabel
        : groupBy === 'shop'
          ? t.noShopLabel
          : t.noGroupLabel;
    }
    switch (groupBy) {
      case 'location':
        return this._locations.find((item) => Number(item.id) === id)?.name ?? `${t.unknownLocationLabel} ${id}`;
      case 'shop':
        return this._shoppingLocations.find((item) => Number(item.id) === id)?.name ?? `${t.unknownShopLabel} ${id}`;
      case 'productGroup':
        return this._productGroups.find((item) => Number(item.id) === id)?.name ?? `${t.unknownGroupLabel} ${id}`;
    }
  }

  private _sortStock(stock: GrocyStock[]): GrocyStock[] {
    const groupBy = this.config?.groupBy;
    if (!groupBy || groupBy === 'noGroup') {
      return stock;
    }
    return [...stock].sort((a, b) => {
      const aName = this._getGroupName(this._getGroupValue(a, groupBy), groupBy);
      const bName = this._getGroupName(this._getGroupValue(b, groupBy), groupBy);
      return aName.localeCompare(bName) || a.name.localeCompare(b.name);
    });
  }

  isButtonLoading(productId: number, action: LoadingAction): boolean {
    return this._productStateLoading.some((item) => item.id === productId && item.action === action);
  }

  private _isProductUpdating(productId: number): boolean {
    return this._productStateLoading.some((item) => item.id === productId);
  }

  private async _refreshStockEntity(): Promise<void> {
    await this._hass.callService('homeassistant', 'update_entity', {
      entity_id: this._getStockEntityId(),
    });
  }

  private _getStockEntityRevision(): string {
    const entity = this._hass.states[this._getStockEntityId()];
    if (!entity) return '';
    return `${entity.last_updated ?? ''}:${JSON.stringify({
      products: entity.attributes?.products ?? null,
      stock_by_location: entity.attributes?.stock_by_location ?? null,
    })}`;
  }

  private _waitForStockRefresh(previousRevision: string): Promise<void> {
    if (this._getStockEntityRevision() !== previousRevision) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const waiter: StockRefreshWaiter = {
        previousRevision,
        resolve,
        reject,
        timeout: setTimeout(() => {
          this._stockRefreshWaiters.delete(waiter);
          reject(new Error('Stock refresh timed out'));
        }, 15000),
      };
      this._stockRefreshWaiters.add(waiter);
      this._resolveStockRefreshWaiters();
    });
  }

  private _resolveStockRefreshWaiters(): void {
    for (const waiter of this._stockRefreshWaiters) {
      if (this._getStockEntityRevision() !== waiter.previousRevision) {
        clearTimeout(waiter.timeout);
        this._stockRefreshWaiters.delete(waiter);
        waiter.resolve();
      }
    }
  }

  private _getShoppingListItems(): Record<string, unknown>[] {
    const items =
      this._hass.states[this._getEntityId('shoppingListEntity')]?.attributes?.products;
    return Array.isArray(items) ? (items as Record<string, unknown>[]) : [];
  }

  private _resolveShoppingListRefreshWaiters(): void {
    for (const waiter of this._shoppingListRefreshWaiters) {
      if (waiter.matches()) {
        clearTimeout(waiter.timeout);
        this._shoppingListRefreshWaiters.delete(waiter);
        waiter.resolve();
      }
    }
  }

  private _waitForShoppingListItem(matches: () => boolean): Promise<void> {
    if (matches()) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const waiter: ShoppingListRefreshWaiter = {
        matches,
        resolve,
        reject,
        timeout: setTimeout(() => {
          this._shoppingListRefreshWaiters.delete(waiter);
          reject(new Error(getTranslation(this._hass?.language).shoppingItemNotRefreshed));
        }, 15000),
      };
      this._shoppingListRefreshWaiters.add(waiter);
      this._resolveShoppingListRefreshWaiters();
    });
  }

  private async _addProductToShoppingList(
    productId: number,
    shoppingListId: number,
  ): Promise<void> {
    const existing = this._getShoppingListItems().find(
      (item) =>
        Number(item.product_id) === productId &&
        Number(item.shopping_list_id) === shoppingListId,
    );
    const expectedAmount = existing ? Number(existing.amount ?? 0) + 1 : 1;

    if (existing) {
      await this._hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: Number(existing.id),
        data: { amount: expectedAmount, done: 0 },
      });
    } else {
      await this._hass.callService('grocy', 'add_generic', {
        entity_type: 'shopping_list',
        data: {
          shopping_list_id: shoppingListId,
          product_id: productId,
          amount: expectedAmount,
          note: '',
          done: 0,
        },
      });
    }

    await this._hass.callService('homeassistant', 'update_entity', {
      entity_id: this._getEntityId('shoppingListEntity'),
    });
    await this._waitForShoppingListItem(() =>
      this._getShoppingListItems().some(
        (item) =>
          Number(item.product_id) === productId &&
          Number(item.shopping_list_id) === shoppingListId &&
          Number(item.amount ?? 0) >= expectedAmount &&
          item.done !== true &&
          Number(item.done) !== 1,
      ),
    );
  }

  private async _runStockAction(
    productId: number,
    action: LoadingAction,
    runAction: () => Promise<void>,
  ): Promise<boolean> {
    this._productStateLoading = [...this._productStateLoading, { id: productId, action }];
    const previousRevision = this._getStockEntityRevision();
    try {
      await runAction();
      await this._refreshStockEntity();
      await this._waitForStockRefresh(previousRevision);
      this._stockError = '';
      return true;
    } catch (error) {
      console.error('Unable to perform Grocy stock action', error);
      const t = getTranslation(this._hass?.language);
      this._stockError =
        error instanceof Error && error.message === 'Stock refresh timed out'
          ? t.stockRefreshTimedOut
          : t.stockActionFailed;
      return false;
    } finally {
      this._productStateLoading = this._productStateLoading.filter(
        (item) => item.id !== productId || item.action !== action,
      );
    }
  }

  private _setLocationAmount(
    productId: number,
    locationId: number,
    amount: number,
    action: LoadingAction = 'stock-increase',
  ): Promise<boolean> {
    return this._runStockAction(productId, action, () =>
      this._hass.callService('grocy', 'inventory_product', {
        product_id: productId,
        new_amount: amount,
        location_id: locationId,
      }),
    );
  }

  private _consumeProduct(
    productId: number,
    amount: number,
    action: 'stock-consume-one' | 'stock-consume-all',
  ): Promise<boolean> {
    if (!Number.isFinite(amount) || amount <= 0) return Promise.resolve(false);
    return this._runStockAction(productId, action, () =>
      this._hass.callService('grocy', 'consume_product_from_stock', {
        product_id: productId,
        amount,
      }),
    );
  }

  private _adjustLocationAmount(
    productId: number,
    locationId: number,
    currentAmount: number,
    delta: number,
  ): Promise<boolean> {
    const action = delta < 0 ? 'stock-decrease' : 'stock-increase';
    return this._setLocationAmount(
      productId,
      locationId,
      Math.max(0, currentAmount + delta),
      action,
    );
  }

  private _runItemAction(
    stockElem: GrocyStock,
    locationId: number | null,
    amount: number,
    action: StockItemAction,
  ): void {
    if (action === 'none' || this._isProductUpdating(stockElem.id)) return;

    switch (action) {
      case 'add':
      case 'remove':
        if (locationId === null || !Number.isFinite(locationId)) {
          this._stockError = getTranslation(this._hass?.language).noStorageLocationAvailable;
          return;
        }
        if (action === 'remove' && amount <= 0) return;
        void this._adjustLocationAmount(
          stockElem.id,
          locationId,
          amount,
          action === 'add' ? 1 : -1,
        );
        return;
      case 'consumeOne':
        if (amount < 1) return;
        void this._consumeProduct(stockElem.id, 1, 'stock-consume-one');
        return;
      case 'consumeAll':
        if (amount <= 0) return;
        void this._consumeProduct(stockElem.id, amount, 'stock-consume-all');
        return;
      case 'addToCart':
        void this._openDialogAddToCart(stockElem);
        return;
    }
  }

  private _getFilterOptions(): StockOption[] {
    let options: StockOption[];
    let stockIds: number[];
    switch (this._filterBy) {
      case 'location':
        options = this._locations;
        stockIds = this.stock.map((product) => Number(product.location_id ?? 0));
        break;
      case 'group':
        options = this._productGroups;
        stockIds = this.stock.map((product) => Number(product.product_group_id ?? 0));
        break;
      case 'shop':
        options = this._shoppingLocations;
        stockIds = this.stock.map((product) => Number(product.shopping_location_id ?? 0));
        break;
      default:
        return [];
    }
    const knownIds = new Set(options.map((option) => Number(option.id)));
    for (const id of stockIds) {
      if (id > 0 && !knownIds.has(id)) {
        options = [...options, { id, name: this._getGroupName(id, this._filterBy === 'group'
          ? 'productGroup'
          : this._filterBy) }];
        knownIds.add(id);
      }
    }
    return options;
  }

  private _syncActiveFilter(): void {
    const options = this._getFilterOptions();
    if (
      this._activeFilterId !== '' &&
      !options.some((option) => String(option.id) === this._activeFilterId)
    ) {
      this._activeFilterId = '';
    }
    if (this.config?.showAllTab === false && this._activeFilterId === '' && options.length > 0) {
      this._selectFilter(String(options[0].id));
    }
  }

  private async _filterChanged(ev: { detail: { value: string } }) {
    this._textFilter = ev.detail.value;
  }

  private _selectFilter(id: string): void {
    this._activeFilterId = id;
    if (this._filterBy === 'location') {
      this._activeLocationId = id === '' ? null : Number(id);
    }
  }

  private _renderFilterTabs() {
    const t = getTranslation(this._hass?.language);
    const options = this._getFilterOptions();
    if (this._filterBy === '' || options.length === 0) {
      return html``;
    }
    return html`
      <div class="location-tabs" role="tablist" aria-label=${t.filterStockLabel}>
        ${when(
          this.config?.showAllTab !== false,
          () => html`
            <button
              class="location-tab"
              role="tab"
              aria-selected="${this._activeFilterId === ''}"
              @click=${() => this._selectFilter('')}>
              ${t.allItemsLabel}
            </button>
          `,
        )}
        ${repeat(
          options,
          (option) => option.id,
          (option) => html`
            <button
              class="location-tab"
              role="tab"
              aria-selected="${this._activeFilterId === String(option.id)}"
              @click=${() => this._selectFilter(String(option.id))}>
              ${option.name}
            </button>
          `,
        )}
      </div>
    `;
  }

  private _renderStockItem(stockElem: GrocyStock, fallbackLocationId: number | null): TemplateResult {
    const amount = stockElem.available_amount ?? 0;
    const locationId =
      stockElem.location_id !== null && stockElem.location_id !== undefined
        ? Number(stockElem.location_id)
        : fallbackLocationId;
    const htmlAfter = html`
      <div class="quantity-editor">
        ${when(
          locationId !== null && Number.isFinite(locationId),
          () => html`
            ${when(this.config?.displayAddBtn, () =>
              this._renderIncreaseBtn(stockElem, locationId as number, amount),
            )}
            ${when(this.config?.displayDecreaseBtn, () =>
              this._renderDecreaseBtn(stockElem, locationId as number, amount),
            )}
            ${when(this.config?.displayTransferBtn, () =>
              this._renderTransferBtn(stockElem, locationId as number),
            )}
          `,
        )}
        ${when(this.config?.displayConsumeOneBtn, () =>
          this._renderConsumeOneBtn(stockElem, amount),
        )}
        ${when(this.config?.displayConsumeAllBtn, () =>
          this._renderConsumeAllBtn(stockElem, amount),
        )}
        ${when(this.config?.displayAddToCart, () => this._renderAddToCartBtn(stockElem))}
      </div>
    `;
    return renderStockItem(
      this._hass,
      this.config?.displayPicture ?? false,
      stockElem,
      undefined,
      htmlAfter,
      amount,
      this.config?.actions?.clickAction && this.config.actions.clickAction !== 'none'
        ? () =>
            this._runItemAction(
              stockElem,
              locationId,
              amount,
              this.config?.actions?.clickAction ?? 'none',
            )
        : undefined,
      this.config?.actions?.longPressAction &&
        this.config.actions.longPressAction !== 'none'
        ? () =>
            this._runItemAction(
              stockElem,
              locationId,
              amount,
              this.config?.actions?.longPressAction ?? 'none',
            )
        : undefined,
      this.config?.actions?.buttonsOnSecondLine ?? false,
    );
  }

  private _renderStockList(stock: GrocyStock[], fallbackLocationId: number | null) {
    const groupBy = this.config?.groupBy;
    if (!groupBy || groupBy === 'noGroup') {
      return repeat(
        stock,
        (product) => product.id,
        (product) => this._renderStockItem(product, fallbackLocationId),
      );
    }

    const groups = new Map<number, GrocyStock[]>();
    for (const product of stock) {
      const id = this._getGroupValue(product, groupBy);
      groups.set(id, [...(groups.get(id) ?? []), product]);
    }

    return [...groups.entries()].map(
      ([id, products]) => html`
        ${when(
          this.config?.displayGroupNames,
          () => html`<h3 class="stock-group-title">${this._getGroupName(id, groupBy)}</h3>`,
        )}
        ${repeat(
          products,
          (product) => product.id,
          (product) => this._renderStockItem(product, fallbackLocationId),
        )}
      `,
    );
  }

  render() {
    const t = getTranslation(this._hass?.language);
    if (!this._hass) {
      return html`${t.noHassLabel}`;
    }

    const activeLocationId =
      (this._filterBy === 'location' && this._activeFilterId !== ''
        ? Number(this._activeFilterId)
        : this._activeLocationId) ??
      this._locations[0]?.id ??
      null;
    const displayedStock = this.stockToDisplay();

    return html`
      <ha-card header="${this.config?.title || t.stockCardTitle}">
        ${when(
          this.config?.displayAddProduct && this.config?.positionAddProductBtn === 'header',
          () => this._renderTopAddProductBtn(),
        )}
        <div class="content">
          ${this._renderFilterTabs()}
          <search-input-outlined
            @value-changed=${this._filterChanged}
            .hass=${this._hass}
            style="width: 100%;flex-direction: column;"></search-input-outlined>
          ${when(
            this.config?.displayAddProduct && this.config?.positionAddProductBtn === 'filters',
            () => this._renderListAddProductBtn('filters'),
          )}
          ${when(this._stockError !== '', () => html`<div class="message">${this._stockError}</div>`)}
          ${when(
            displayedStock.length === 0,
            () =>
              html`<div class="message">
                ${this._filterBy !== ''
                  ? t.noStockMatches
                  : t.noStockItems}
              </div>`,
          )}
          ${when(
            this.config?.displayAddProduct && this.config?.positionAddProductBtn === 'listTop',
            () => this._renderListAddProductBtn('listTop'),
          )}
          ${this._renderStockList(displayedStock, activeLocationId)}
          ${when(
            this.config?.displayAddProduct && this.config?.positionAddProductBtn === 'bottom',
            () => this._renderListAddProductBtn('bottom'),
          )}
        </div>
        ${this._renderTransferDialog()}
      </ha-card>
    `;
  }

  _renderDecreaseBtn(stockElem: GrocyStock, locationId: number, amount: number): TemplateResult {
    return html`<ha-progress-button
      .progress=${this.isButtonLoading(stockElem.id, 'stock-decrease')}
      .disabled=${this._isProductUpdating(stockElem.id) || amount <= 0}
      appearance="${this.config?.style.decreaseBtnAparance}"
      variant="${this.config?.style.decreaseBtnVariant}"
      size="small"
      title=${getTranslation(this._hass?.language).decreaseAmountLabel}
      @click=${() => this._adjustLocationAmount(stockElem.id, locationId, amount, -1)}>
      <ha-icon icon="mdi:minus"></ha-icon>
    </ha-progress-button>`;
  }

  _renderIncreaseBtn(stockElem: GrocyStock, locationId: number, amount: number): TemplateResult {
    return html`<ha-progress-button
      .progress=${this.isButtonLoading(stockElem.id, 'stock-increase')}
      .disabled=${this._isProductUpdating(stockElem.id)}
      appearance="${this.config?.style.addBtnAparance}"
      variant="${this.config?.style.addBtnVariant}"
      size="small"
      title=${getTranslation(this._hass?.language).increaseAmountLabel}
      @click=${() => this._adjustLocationAmount(stockElem.id, locationId, amount, 1)}>
      <ha-icon icon="mdi:plus"></ha-icon>
    </ha-progress-button>`;
  }

  _renderConsumeOneBtn(stockElem: GrocyStock, amount: number): TemplateResult {
    return html`<ha-progress-button
      .progress=${this.isButtonLoading(stockElem.id, 'stock-consume-one')}
      .disabled=${this._isProductUpdating(stockElem.id) || amount < 1}
      appearance="${this.config?.style.consumeOneBtnAparance}"
      variant="${this.config?.style.consumeOneBtnVariant}"
      size="small"
      title=${getTranslation(this._hass?.language).consumeOneLabel}
      @click=${() => this._consumeProduct(stockElem.id, 1, 'stock-consume-one')}>
      <ha-icon icon="mdi:food-apple-outline"></ha-icon>
    </ha-progress-button>`;
  }

  _renderConsumeAllBtn(stockElem: GrocyStock, amount: number): TemplateResult {
    return html`<ha-progress-button
      .progress=${this.isButtonLoading(stockElem.id, 'stock-consume-all')}
      .disabled=${this._isProductUpdating(stockElem.id) || amount <= 0}
      appearance="${this.config?.style.consumeAllBtnAparance}"
      variant="${this.config?.style.consumeAllBtnVariant}"
      size="small"
      title=${getTranslation(this._hass?.language).consumeAllLabel}
      @click=${() => this._consumeProduct(stockElem.id, amount, 'stock-consume-all')}>
      <ha-icon icon="mdi:food-off"></ha-icon>
    </ha-progress-button>`;
  }

  _renderAddToCartBtn(stockElem: GrocyStock) {
    return html` <ha-button
      appearance="${this.config?.style.shopBtnAparance}"
      variant="${this.config?.style.shopBtnVariant}"
      size="small"
      title=${getTranslation(this._hass?.language).addToShoppingListLabel}
      @click=${() => this._openDialogAddToCart(stockElem)}>
      <ha-icon icon="mdi:cart-plus"></ha-icon>
    </ha-button>`;
  }

  private _getTransferLocations(sourceLocationId: number): GrocyObjectLocation[] {
    return this._locations.filter((location) => Number(location.id) !== sourceLocationId);
  }

  private _getLocationAmount(productId: number, locationId: number): number {
    if (this._hasStockByLocation) {
      const entry = this._locationStock[locationId]?.find((item) => item.id === productId);
      return Math.max(0, Number(entry?.available_amount ?? 0));
    }
    const product = this.stock.find((item) => item.id === productId);
    return Math.max(0, Number(product?.available_amount ?? 0));
  }

  _renderTransferBtn(stockElem: GrocyStock, sourceLocationId: number): TemplateResult {
    const t = getTranslation(this._hass?.language);
    return html`<ha-button
      .disabled=${this._isProductUpdating(stockElem.id) ||
      this._getLocationAmount(stockElem.id, sourceLocationId) <= 0 ||
      this._getTransferLocations(sourceLocationId).length === 0}
      appearance="${this.config?.style.transferBtnAparance}"
      variant="${this.config?.style.transferBtnVariant}"
      size="small"
      title=${t.transferStockLabel}
      @click=${() => this._openTransferDialog(stockElem, sourceLocationId)}>
      <ha-icon icon="mdi:swap-horizontal"></ha-icon>
    </ha-button>`;
  }

  private _openTransferDialog(stockElem: GrocyStock, sourceLocationId: number): void {
    if (this._isProductUpdating(stockElem.id)) return;
    const targets = this._getTransferLocations(sourceLocationId);
    if (targets.length === 0) {
      this._stockError = getTranslation(this._hass?.language).noOtherStorageLocations;
      return;
    }
    this._transferringProduct = stockElem;
    this._transferSourceLocationId = sourceLocationId;
    this._transferLocationId = String(targets[0].id);
    this._transferAmount = String(this._getLocationAmount(stockElem.id, sourceLocationId));
    this._transferError = '';
  }

  private _closeTransferDialog(): void {
    if (this._transferringProduct && this._isProductUpdating(this._transferringProduct.id)) {
      return;
    }
    this._transferringProduct = null;
    this._transferSourceLocationId = null;
    this._transferAmount = '';
    this._transferError = '';
  }

  private _getTransferMaxAmount(): number {
    const product = this._transferringProduct;
    const sourceLocationId = this._transferSourceLocationId;
    if (!product || sourceLocationId === null) return 0;
    return this._getLocationAmount(product.id, sourceLocationId);
  }

  private _setTransferAmount(value: string): void {
    this._transferError = '';
    if (value === '') {
      this._transferAmount = '';
      return;
    }
    const amount = Number(value.replace(',', '.'));
    const maxAmount = this._getTransferMaxAmount();
    if (Number.isFinite(amount) && amount > maxAmount) {
      this._transferAmount = String(maxAmount);
      return;
    }
    this._transferAmount = value;
  }

  private async _confirmTransfer(): Promise<void> {
    const product = this._transferringProduct;
    const sourceLocationId = this._transferSourceLocationId;
    const t = getTranslation(this._hass?.language);
    if (!product || sourceLocationId === null) return;

    const destinationLocationId = Number(this._transferLocationId);
    const amount = Number(this._transferAmount.replace(',', '.'));
    const destinationExists = this._getTransferLocations(sourceLocationId).some(
      (location) => Number(location.id) === destinationLocationId,
    );
    if (!destinationExists) return;
    if (!Number.isFinite(amount) || amount <= 0) {
      this._transferError = t.amountMustBePositive;
      return;
    }
    if (amount > this._getTransferMaxAmount()) {
      this._transferError = t.transferAmountExceedsStock;
      return;
    }

    this._transferError = '';
    this._productStateLoading = [
      ...this._productStateLoading,
      { id: product.id, action: 'stock-transfer' },
    ];
    const previousRevision = this._getStockEntityRevision();
    try {
      await this._hass.callService('grocy', 'transfer_product_between_locations', {
        product_id: product.id,
        amount,
        location_id_from: sourceLocationId,
        location_id_to: destinationLocationId,
      });
      await this._refreshStockEntity();
      await this._waitForStockRefresh(previousRevision);
      this._stockError = '';
      this._transferringProduct = null;
      this._transferSourceLocationId = null;
    } catch (error) {
      console.error('Unable to transfer Grocy stock between locations', error);
      this._transferError =
        error instanceof Error && error.message === 'Stock refresh timed out'
          ? t.stockRefreshTimedOut
          : t.stockActionFailed;
    } finally {
      this._productStateLoading = this._productStateLoading.filter(
        (item) => item.id !== product.id || item.action !== 'stock-transfer',
      );
    }
  }

  private _renderTransferDialog(): TemplateResult {
    const product = this._transferringProduct;
    if (!product) return html``;
    const t = getTranslation(this._hass?.language);
    const sourceLocationId = this._transferSourceLocationId;
    const targets =
      sourceLocationId === null ? [] : this._getTransferLocations(sourceLocationId);
    const busy = this._isProductUpdating(product.id);
    const maxAmount = this._getTransferMaxAmount();
    const amount = Number(this._transferAmount.replace(',', '.'));
    const amountValid = Number.isFinite(amount) && amount > 0 && amount <= maxAmount;
    return html`
      <ha-dialog
        .hass=${this._hass}
        .open=${true}
        @closed=${() => this._closeTransferDialog()}>
        <ha-dialog-header slot="heading">
          <span slot="title">${t.transferStockLabel}</span>
        </ha-dialog-header>
        <div class="edit-form">
          <strong>${product.name}</strong>
          <label>
            ${t.chooseDestinationLocation}
            <select
              .value=${this._transferLocationId}
              @change=${(event: Event) => {
                this._transferLocationId = (event.target as HTMLSelectElement).value;
                this._transferError = '';
              }}>
              ${targets.map(
                (location) => html`<option value="${location.id}">${location.name}</option>`,
              )}
            </select>
          </label>
          <label>
            ${t.transferAmountLabel}
            <input
              type="number"
              min="0"
              max=${maxAmount}
              step="any"
              .value=${this._transferAmount}
              @input=${(event: Event) =>
                this._setTransferAmount((event.target as HTMLInputElement).value)}>
            <span class="field-hint">${t.availableStockLabel}: ${maxAmount}</span>
          </label>
          ${when(
            this._transferError !== '',
            () => html`<div class="message" role="alert">${this._transferError}</div>`,
          )}
          <div class="dialog-actions">
            <ha-button appearance="plain" .disabled=${busy} @click=${() => this._closeTransferDialog()}>
              ${t.cancel}
            </ha-button>
            <ha-progress-button
              appearance="accent"
              .progress=${busy}
              .disabled=${busy || targets.length === 0 || !amountValid}
              @click=${this._confirmTransfer}>
              ${t.transferStockLabel}
            </ha-progress-button>
          </div>
        </div>
      </ha-dialog>
    `;
  }

  private async _openDialogAddToCart(stockElem: GrocyStock): Promise<void> {
    const t = getTranslation(this._hass?.language);
    if (this._shoppingLists.length === 0) {
      this._stockError = this._shoppingListsEntityAvailable
        ? t.noActiveShoppingLists
        : t.shoppingListsEntityDisabled;
      return;
    }

    await openGrocyDialog(this, {
      dialogTag: 'dialog-add-to-shopping-list',
      dialogImport: () => import('../../dialogs/dialog-add-to-shopping-list'),
      dialogParams: {
        lists: this._shoppingLists,
        productName: stockElem.name,
        onConfirm: (shoppingListId: number) =>
          this._addProductToShoppingList(stockElem.id, shoppingListId),
      },
      hass: this._hass,
    });
  }

  private _renderTopAddProductBtn() {
    return html`<div class="product-actions header">
      ${this._renderAddProductBtn()}
    </div>`;
  }

  private _renderListAddProductBtn(position: 'filters' | 'listTop' | 'bottom') {
    return html`<div class="product-actions ${position}">
      ${this._renderAddProductBtn()}
    </div>`;
  }

  _renderAddProductBtn() {
    return html` <ha-button
      appearance="${this.config?.style.addProductBtnAparance}"
      variant="${this.config?.style.addProductBtnVariant}"
      @click=${this._openDialogAddProduct}>
      <ha-icon icon="mdi:plus-box"></ha-icon> ${getTranslation(this._hass?.language).addProductLabel}
    </ha-button>`;
  }

  private async _openDialogCreateProduct(
    name: string,
    onCreated: (product: GrocyProduct) => void | Promise<void>,
  ): Promise<void> {
    const stateWithArrayAttribute = (attribute: string, entityId?: string) => {
      const configuredState = entityId ? this._hass.states[entityId] : undefined;
      if (Array.isArray(configuredState?.attributes?.[attribute])) return configuredState;
      return Object.values(this._hass.states).find((entity) =>
        Array.isArray(entity.attributes?.[attribute]),
      );
    };
    const productEntity =
      this._hass.states[this._getEntityId('productEntity')] ??
      stateWithArrayAttribute('products_catalog', this._getEntityId('productEntity'));
    const productAttributes = productEntity?.attributes ?? {};
    const productCatalog =
      (productAttributes.products_catalog as GrocyProduct[] | undefined) ??
      (productAttributes.products as GrocyProduct[] | undefined) ??
      this._productCatalog;
    const locations =
      (stateWithArrayAttribute('locations', this._getEntityId('locationEntity'))?.attributes
        .locations as
        | GrocyObjectLocation[]
        | undefined) ??
      [];
    const productGroups =
      (stateWithArrayAttribute('product_groups', this._getEntityId('productGroupEntity'))?.attributes
        .product_groups as
        | GrocyObjectProductGroup[]
        | undefined) ?? [];
    const quantityUnits =
      (stateWithArrayAttribute('quantity_units')?.attributes.quantity_units as
        | { id: number; name: string; name_plural?: string }[]
        | undefined) ?? [];
    const shoppingLocations =
      (stateWithArrayAttribute(
        'shopping_locations',
        this._getEntityId('shoppingLocationEntity'),
      )?.attributes.shopping_locations as
        | { id: number; name: string }[]
        | undefined) ?? [];
    const defaultLocationId =
      locations.find((location) => Number(location.id) === this._activeLocationId)?.id ??
      locations[0]?.id;

    await openCreateProductDialog(this, this._hass, {
      productGroups,
      locations,
      products: productCatalog,
      quantityUnits,
      shoppingLocations,
      defaultLocationId,
      productEntity: this._getEntityId('productEntity'),
      productDefaults: { name },
      onCreated: async () => {
        let createdProduct: GrocyProduct | undefined;
        for (let attempt = 0; attempt < 8 && !createdProduct; attempt += 1) {
          try {
            const states = await this._hass.callWS({ type: 'get_states' });
            if (Array.isArray(states)) {
              const refreshedStates: Record<string, (typeof states)[number]> = {};
              states.forEach((state) => {
                refreshedStates[state.entity_id] = state;
              });
              this._hass = { ...this._hass, states: refreshedStates };
              this._syncGrocyData();
              const catalogState =
                refreshedStates[this._getEntityId('productEntity')] ??
                Object.values(refreshedStates).find(
                  (state) =>
                    Array.isArray(state.attributes?.products_catalog) ||
                    Array.isArray(state.attributes?.products),
                );
              const refreshedCatalog = catalogState?.attributes
                ?.products_catalog as GrocyProduct[] | undefined;
              const refreshedProducts = catalogState?.attributes?.products as
                | GrocyProduct[]
                | undefined;
              const availableProducts = refreshedCatalog ?? refreshedProducts;
              if (availableProducts) this._productCatalog = availableProducts;
            }
          } catch (error) {
            console.warn('Unable to refresh Home Assistant states after product creation.', error);
          }

          createdProduct = this._productCatalog.find(
            (product) => product.name?.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
          );
          if (!createdProduct && attempt < 7) {
            await new Promise((resolve) => window.setTimeout(resolve, 300));
          }
        }

        if (createdProduct) await onCreated(createdProduct);
        try {
          await this._refreshStockEntity();
        } catch (error) {
          console.warn('Product created, but refreshing the stock entity failed.', error);
        }
      },
    });
  }

  async _openDialogAddProduct() {
    const locationId = this._activeLocationId ?? this._locations[0]?.id;
    if (locationId === undefined) {
      this._stockError = getTranslation(this._hass?.language).noStorageLocationAvailable;
      return;
    }

    await openGrocyDialog(this, {
      dialogTag: 'dialog-select-product',
      dialogImport: () => import('../../dialogs/dialog-select-product'),
      dialogParams: {
        products: this._productCatalog,
        onConfirm: async (product: { id: number }) => {
          const currentAmount =
            this._locationStock[locationId]?.find((item) => item.id === product.id)?.available_amount ?? 0;
          const added = await this._setLocationAmount(product.id, locationId, currentAmount + 1);
          if (!added) {
            throw new Error(getTranslation(this._hass?.language).stockActionFailed);
          }
        },
        onCreateProduct: (name: string, onCreated: (product: GrocyProduct) => void) =>
          this._openDialogCreateProduct(name, onCreated),
      },
      hass: this._hass,
    });
  }

  static styles = GrocyStockCardStyles;
}

@customElement('grocy-stock-card-editor')
export class GrocyStockCardEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config: any = {};

  setConfig(config: GrocyStockCardConfig) {
    const entities = config.entities ?? defaultEntities;
    const actions = config.actions ?? {};
    this._config = {
      ...config,
      type: config.type ?? 'custom:grocy-stock-card',
      title: config.title ?? stubConfig.title,
      entities: { ...defaultEntities, ...entities },
      display_options: {
        displayPicture: config.display_options?.displayPicture ?? config.displayPicture ?? true,
      },
      organization: {
        filterBy: config.organization?.filterBy ?? config.filterBy ?? config.groupFilterType ?? '',
        groupBy: config.organization?.groupBy ?? config.groupBy ?? 'noGroup',
        displayGroupNames: config.organization?.displayGroupNames ?? config.displayGroupNames ?? true,
        showAllTab: config.organization?.showAllTab ?? config.showAllTab ?? true,
      },
      actions: {
        clickAction: actions.clickAction ?? 'none',
        longPressAction: actions.longPressAction ?? 'none',
        displayAddBtn: actions.displayAddBtn ?? config.displayAddBtn ?? true,
        displayDecreaseBtn:
          actions.displayDecreaseBtn ??
          config.displayDecreaseBtn ??
          actions.displayConsumeBtn ??
          config.displayConsumeBtn ??
          true,
        displayConsumeOneBtn:
          actions.displayConsumeOneBtn ?? config.displayConsumeOneBtn ?? true,
        displayConsumeAllBtn:
          actions.displayConsumeAllBtn ??
          config.displayConsumeAllBtn ??
          actions.displayDeleteBtn ??
          config.displayDeleteBtn ??
          true,
        displayAddToCart: actions.displayAddToCart ?? config.displayAddToCart ?? true,
        displayTransferBtn: actions.displayTransferBtn ?? config.displayTransferBtn ?? true,
        displayAddProduct: actions.displayAddProduct ?? config.displayAddProduct ?? true,
        positionAddProductBtn: (() => {
          const position =
            actions.positionAddProductBtn ?? config.positionAddProductBtn ?? 'header';
          return position === 'top' ? 'header' : position;
        })(),
      },
      style: normalizeStockCardStyle(config.style),
    };
  }

  private _valueChanged(event: CustomEvent): void {
    const next = event.detail.value;
    const actionToStyle: Record<string, string[]> = {
      displayAddBtn: ['addBtnAparance', 'addBtnVariant'],
      displayDecreaseBtn: ['decreaseBtnAparance', 'decreaseBtnVariant'],
      displayConsumeOneBtn: ['consumeOneBtnAparance', 'consumeOneBtnVariant'],
      displayConsumeAllBtn: ['consumeAllBtnAparance', 'consumeAllBtnVariant'],
      displayAddToCart: ['shopBtnAparance', 'shopBtnVariant'],
      displayTransferBtn: ['transferBtnAparance', 'transferBtnVariant'],
      displayAddProduct: ['addProductBtnAparance', 'addProductBtnVariant'],
    };
    const style = { ...this._config.style, ...(next.style ?? {}) };
    for (const [action, fields] of Object.entries(actionToStyle)) {
      if (next.actions?.[action] === false) fields.forEach((field) => delete style[field]);
      else if (this._config.actions[action] === false && next.actions?.[action] === true) {
        fields.forEach((field) => delete style[field]);
      }
    }
    this._config = {
      ...this._config,
      ...next,
      entities: { ...this._config.entities, ...(next.entities ?? {}) },
      display_options: { ...this._config.display_options, ...(next.display_options ?? {}) },
      organization: { ...this._config.organization, ...(next.organization ?? {}) },
      actions: { ...this._config.actions, ...(next.actions ?? {}) },
      style,
    };
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: this._config },
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    if (!this.hass || !this._config) return html``;
    const form = getStockConfigFormSchema(this._config, this.hass.language);
    return html`<ha-form .hass=${this.hass} .data=${this._config} .schema=${form.schema}
      .computeLabel=${form.computeLabel} @value-changed=${this._valueChanged}></ha-form>`;
  }
}
