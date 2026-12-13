import { GrocyProduct } from '@/models/object-product';
import { GrocyObjectLocation } from '@/models/object-location';
import { GrocyObjectProductGroup } from '@/models/object-product-group';
import { getTranslation } from '@/utils/i18n';
import { HomeAssistant } from 'custom-card-helpers';
import { html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { when } from 'lit/directives/when.js';
import { openCreateProductDialog } from '../../dialogs/dialog-create-product';
import { openGrocyDialog } from '../../dialogs/dialog-service';
import {
  getConfigFormSchema,
  GrocyShoppingListCardConfig,
  ShoppingListClickAction,
  ShoppingListFilter,
  ShoppingListGrouping,
  stubConfig,
} from './grocy-shopping-list-config';
import { GrocyShoppingListCardStyles } from './grocy-shopping-list-card.style';

declare global {
  interface Window {
    customCards: Array<object>;
  }
}

window.customCards = window.customCards || [];
window.customCards.push({
  description: 'Manage the Grocy shopping list',
  name: 'Shopping list',
  preview: true,
  type: 'grocy-shopping-list-card',
});

type ShoppingListItem = {
  id: number;
  product_id?: number | null;
  shopping_list_id?: number | null;
  location_id?: number | null;
  shopping_location_id?: number | null;
  product_group_id?: number | null;
  amount?: number | null;
  note?: string | null;
  done?: boolean | number;
  product?: GrocyProduct & { product_group?: GrocyObjectProductGroup };
};

type RecentItem = {
  item: ShoppingListItem;
  action: 'removed';
  timestamp: number;
};

type ShoppingListOption = { id: number; name: string; active?: number };
type ShoppingListEntityConfig = Partial<GrocyShoppingListCardConfig>;

@customElement('grocy-shopping-list-card')
export class GrocyShoppingListCard extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private config: GrocyShoppingListCardConfig = stubConfig;
  @state() private _items: ShoppingListItem[] = [];
  @state() private _products: GrocyProduct[] = [];
  @state() private _locations: ShoppingListOption[] = [];
  @state() private _stores: ShoppingListOption[] = [];
  @state() private _groups: GrocyObjectProductGroup[] = [];
  @state() private _shoppingLists: ShoppingListOption[] = [];
  @state() private _activeFilterId = '';
  @state() private _recentItems: RecentItem[] = [];
  @state() private _showHistory = false;
  @state() private _editingItem: ShoppingListItem | null = null;
  @state() private _stockItem: ShoppingListItem | null = null;
  @state() private _movingItem: ShoppingListItem | null = null;
  @state() private _targetListId = '';
  @state() private _editAmount = '';
  @state() private _editNote = '';
  @state() private _stockAmount = '';
  @state() private _stockPrice = '';
  @state() private _stockDate = '';
  @state() private _busyIds: number[] = [];
  @state() private _error = '';
  private _loadedRecentKey = '';
  private _longPressTimer?: number;
  private _longPressTriggered = false;
  private _longPressStart?: { x: number; y: number };

  static getConfigElement() {
    return document.createElement('grocy-shopping-list-card-editor');
  }

  static getStubConfig(): GrocyShoppingListCardConfig {
    return stubConfig;
  }

  setConfig(config: Partial<GrocyShoppingListCardConfig>) {
    const structured = config as ShoppingListEntityConfig & {
      entities?: Partial<GrocyShoppingListCardConfig>;
      filter_options?: { filterBy?: ShoppingListFilter };
      group_options?: { groupBy?: ShoppingListGrouping; displayGroupNames?: boolean };
      display_options?: { displayPictures?: boolean; showCompletedItems?: boolean };
      organization?: {
        filterBy?: ShoppingListFilter;
        groupBy?: ShoppingListGrouping;
        displayGroupNames?: boolean;
        showAllTab?: boolean;
      };
    };
    const entities = structured.entities ?? {};
    const filterBy =
      structured.organization?.filterBy ??
      structured.filter_options?.filterBy ??
      config.filterBy ??
      (config.displayShoppingLocationTabs === false ? '' : stubConfig.filterBy);
    const groupBy =
      structured.organization?.groupBy ??
      structured.group_options?.groupBy ??
      config.groupBy ??
      (config.displayCategories === false ? 'noGroup' : stubConfig.groupBy);
    if (this.config && this.config.filterBy !== filterBy) {
      this._activeFilterId = '';
    }
    this.config = {
      ...stubConfig,
      ...config,
      entity: entities.entity ?? config.entity ?? stubConfig.entity,
      productEntity: entities.productEntity ?? config.productEntity ?? stubConfig.productEntity,
      locationEntity: entities.locationEntity ?? config.locationEntity ?? stubConfig.locationEntity,
      shoppingLocationEntity:
        entities.shoppingLocationEntity ??
        config.shoppingLocationEntity ??
        stubConfig.shoppingLocationEntity,
      productGroupEntity:
        entities.productGroupEntity ?? config.productGroupEntity ?? stubConfig.productGroupEntity,
      shoppingListsEntity:
        entities.shoppingListsEntity ?? config.shoppingListsEntity ?? stubConfig.shoppingListsEntity,
      filterBy,
      groupBy,
      displayGroupNames:
        structured.organization?.displayGroupNames ??
        structured.group_options?.displayGroupNames ??
        config.displayGroupNames ??
        stubConfig.displayGroupNames,
      showAllTab:
        structured.organization?.showAllTab ?? config.showAllTab ?? stubConfig.showAllTab,
      displayPictures:
        structured.display_options?.displayPictures ??
        config.displayPictures ??
        stubConfig.displayPictures,
      display_options: {
        ...stubConfig.display_options,
        ...structured.display_options,
        showCompletedItems:
          structured.display_options?.showCompletedItems ??
          stubConfig.display_options?.showCompletedItems ??
          false,
      },
      actions: {
        clickAction:
          structured.actions?.clickAction ?? stubConfig.actions?.clickAction ?? 'check',
        longPressAction:
          structured.actions?.longPressAction ?? stubConfig.actions?.longPressAction ?? 'edit',
        showCheckButton: structured.actions?.showCheckButton ?? stubConfig.actions?.showCheckButton ?? true,
        showEditButton: structured.actions?.showEditButton ?? stubConfig.actions?.showEditButton ?? true,
        showDeleteButton: structured.actions?.showDeleteButton ?? stubConfig.actions?.showDeleteButton ?? true,
        showAddToStockButton:
          structured.actions?.showAddToStockButton ??
          stubConfig.actions?.showAddToStockButton ??
          true,
        showChangeListButton:
          structured.actions?.showChangeListButton ??
          stubConfig.actions?.showChangeListButton ??
          true,
        showAddProductButton: structured.actions?.showAddProductButton ?? stubConfig.actions?.showAddProductButton ?? true,
        positionAddProductBtn:
          structured.actions?.positionAddProductBtn ??
          stubConfig.actions?.positionAddProductBtn ??
          'filters',
        showHistoryButton: structured.actions?.showHistoryButton ?? stubConfig.actions?.showHistoryButton ?? true,
      },
      style: { ...stubConfig.style, ...(config.style ?? {}) },
    };
    this._syncActiveFilter();
    this._loadRecentItems();
    this._syncData();
  }

  protected willUpdate() {
    this._syncData();
  }

  private _syncData(): void {
    if (!this.hass || !this.config) return;
    if (this._loadedRecentKey !== this._storageKey()) this._loadRecentItems();
    const listAttributes = this.hass.states[this.config.entity]?.attributes ?? {};
    this._items = Array.isArray(listAttributes.products)
      ? (listAttributes.products as ShoppingListItem[])
      : [];

    const productAttributes = this.hass.states[this.config.productEntity]?.attributes ?? {};
    this._products = Array.isArray(productAttributes.products_catalog)
      ? (productAttributes.products_catalog as GrocyProduct[])
      : Array.isArray(productAttributes.products)
        ? (productAttributes.products as GrocyProduct[])
        : [];
    this._stores = this._findArrayAttribute(
      'shopping_locations',
      this.config.shoppingLocationEntity,
    );
    this._groups = this._findArrayAttribute('product_groups', this.config.productGroupEntity);
    // The stock sensor exposes storage locations as an attribute. If the selected
    // source does not expose it, fall back to discovery by attribute name.
    this._locations = this._findArrayAttribute('locations', this.config.locationEntity);
    this._shoppingLists = this._findArrayAttribute<ShoppingListOption>(
      'shopping_lists',
      this.config.shoppingListsEntity,
    ).filter((list) => Number(list.active ?? 1) !== 0);

    this._syncActiveFilter();
  }

  private _syncActiveFilter(): void {
    const options = this._getFilterOptions();
    if (
      this._activeFilterId !== '' &&
      !options.some((option) => String(option.id) === this._activeFilterId)
    ) {
      this._activeFilterId = '';
    }
    if (this.config.showAllTab === false && this._activeFilterId === '' && options.length > 0) {
      this._activeFilterId = String(options[0].id);
    }
  }

  private _findArrayAttribute<T>(attribute: string, entityId?: string): T[] {
    const configuredEntity = entityId ? this.hass?.states?.[entityId] : undefined;
    const configuredValue = configuredEntity?.attributes?.[attribute];
    if (Array.isArray(configuredValue)) return configuredValue as T[];

    const entity = Object.values(this.hass?.states ?? {}).find((state) =>
      Array.isArray(state.attributes?.[attribute]),
    );
    return (entity?.attributes?.[attribute] as T[] | undefined) ?? [];
  }

  private _isDone(item: ShoppingListItem): boolean {
    return item.done === true || Number(item.done) === 1;
  }

  private _itemProduct(
    item: ShoppingListItem,
  ): (GrocyProduct & { product_group?: GrocyObjectProductGroup }) | undefined {
    const catalogProduct = this._products.find(
      (product) => Number(product.id) === Number(item.product_id),
    );
    if (!catalogProduct && !item.product) return undefined;
    return {
      ...(catalogProduct ?? item.product),
      ...(item.product ?? {}),
      // Shopping-list payloads can contain a null picture_url even when the
      // product catalog has a usable picture URL or filename.
      picture_url: item.product?.picture_url ?? catalogProduct?.picture_url ?? null,
      picture_file_name:
        item.product?.picture_file_name ?? catalogProduct?.picture_file_name ?? null,
    } as GrocyProduct & { product_group?: GrocyObjectProductGroup };
  }

  private _itemPictureUrl(item: ShoppingListItem): string | undefined {
    const product = this._itemProduct(item);
    if (product?.picture_url) return product.picture_url;
    const fileName = product?.picture_file_name;
    if (!fileName) return undefined;

    // Match the Home Assistant Grocy integration's product picture proxy URL.
    const bytes = new TextEncoder().encode(fileName);
    const base64 = btoa(String.fromCharCode(...bytes));
    if (base64.includes('/')) return undefined;
    return `/api/grocy/productpictures/${base64}`;
  }

  private _itemName(item: ShoppingListItem): string {
    return this._itemProduct(item)?.name ?? item.note ?? getTranslation(this.hass?.language).defaultProductName;
  }

  private _dimensionValue(
    item: ShoppingListItem,
    dimension: Exclude<ShoppingListFilter, ''> | ShoppingListGrouping,
  ): number {
    const product = this._itemProduct(item);
    switch (dimension) {
      case 'location':
        return Number(item.location_id ?? product?.location_id ?? 0);
      case 'shop':
        return Number(item.shopping_location_id ?? product?.shopping_location_id ?? 0);
      case 'group':
      case 'productGroup':
        return Number(item.product_group_id ?? product?.product_group_id ?? 0);
      case 'list':
      case 'shoppingList':
        return Number(item.shopping_list_id ?? 0);
      default:
        return 0;
    }
  }

  private _dimensionName(
    id: number,
    dimension: Exclude<ShoppingListFilter, ''> | ShoppingListGrouping,
  ): string {
    const t = getTranslation(this.hass?.language);
    if (id === 0) {
      switch (dimension) {
        case 'location':
          return t.noLocationLabel;
        case 'shop':
          return t.noShopLabel;
        case 'group':
        case 'productGroup':
          return t.noGroupLabel;
        default:
          return t.noListLabel;
      }
    }
    const options =
      dimension === 'location'
        ? this._locations
        : dimension === 'shop'
          ? this._stores
          : dimension === 'group' || dimension === 'productGroup'
            ? this._groups
            : this._shoppingLists;
    const label = options.find((option) => Number(option.id) === id)?.name;
    if (label) return label;
      switch (dimension) {
      case 'location':
        return `${t.unknownLocationLabel} ${id}`;
      case 'shop':
        return `${t.unknownShopLabel} ${id}`;
      case 'group':
      case 'productGroup':
        return `${t.unknownGroupLabel} ${id}`;
      default:
        return `${t.unknownListLabel} ${id}`;
    }
  }

  private _getFilterOptions(): ShoppingListOption[] {
    const filterBy = this.config.filterBy;
    if (!filterBy) return [];
    let options: ShoppingListOption[];
    switch (filterBy) {
      case 'location':
        options = this._locations;
        break;
      case 'shop':
        options = this._stores;
        break;
      case 'group':
        options = this._groups;
        break;
      case 'list':
        options = this._shoppingLists;
        break;
      default:
        return [];
    }

    const knownIds = new Set(options.map((option) => Number(option.id)));
    for (const item of this._items) {
      const id = this._dimensionValue(item, filterBy);
      if (!knownIds.has(id)) {
        options = [...options, { id, name: this._dimensionName(id, filterBy) }];
        knownIds.add(id);
      }
    }
    return options;
  }

  private _visibleItems(): ShoppingListItem[] {
    const activeItems = this._items.filter(
      (item) => this.config.display_options?.showCompletedItems || !this._isDone(item),
    );
    const filterBy = this.config.filterBy;
    if (!filterBy || this._activeFilterId === '') return activeItems;
    return activeItems.filter(
      (item) => String(this._dimensionValue(item, filterBy)) === this._activeFilterId,
    );
  }

  private _matchesActiveFilter(item: ShoppingListItem): boolean {
    const filterBy = this.config.filterBy;
    return (
      !filterBy ||
      this._activeFilterId === '' ||
      String(this._dimensionValue(item, filterBy)) === this._activeFilterId
    );
  }

  private _itemsByGroup(): [string, ShoppingListItem[]][] {
    const items = this._visibleItems();
    const groupBy = this.config.groupBy;
    if (groupBy === 'noGroup') return [['', items]];

    const grouped = new Map<number, ShoppingListItem[]>();
    for (const item of items) {
      const id = this._dimensionValue(item, groupBy);
      grouped.set(id, [...(grouped.get(id) ?? []), item]);
    }
    return [...grouped.entries()]
      .sort(([a], [b]) => this._dimensionName(a, groupBy).localeCompare(this._dimensionName(b, groupBy)))
      .map(([id, groupedItems]) => [this._dimensionName(id, groupBy), groupedItems]);
  }

  private _storageKey(): string {
    const userId =
      (this.hass as (HomeAssistant & { user?: { id?: string } }) | undefined)?.user?.id ??
      'default';
    return `grocy-shopping-list:${userId}:${this.config.entity}`;
  }

  private _loadRecentItems(): void {
    const key = this._storageKey();
    try {
      const data = localStorage.getItem(key);
      const parsed = data ? (JSON.parse(data) as RecentItem[]) : [];
      this._recentItems = Array.isArray(parsed) ? parsed.slice(0, 30) : [];
    } catch {
      this._recentItems = [];
    }
    this._loadedRecentKey = key;
  }

  private _saveRecentItems(items: RecentItem[]): void {
    this._recentItems = items.slice(0, 30);
    try {
      localStorage.setItem(this._storageKey(), JSON.stringify(this._recentItems));
      this._loadedRecentKey = this._storageKey();
    } catch {
      // The card still works when browser storage is disabled.
    }
  }

  private async _refreshList(): Promise<void> {
    await this.hass.callService('homeassistant', 'update_entity', {
      entity_id: this.config.entity,
    });
  }

  private async _runItemAction(item: ShoppingListItem, action: () => Promise<void>): Promise<void> {
    this._busyIds = [...this._busyIds, Number(item.id)];
    this._error = '';
    try {
      await action();
      await this._refreshList();
    } catch (error) {
      console.error('Unable to update Grocy shopping list', error);
      this._error = getTranslation(this.hass?.language).shoppingListUpdateFailed;
    } finally {
      this._busyIds = this._busyIds.filter((id) => id !== Number(item.id));
    }
  }

  private _isBusy(item: ShoppingListItem): boolean {
    return this._busyIds.includes(Number(item.id));
  }

  private _runFromButton(event: Event, action: () => void): void {
    event.stopPropagation();
    action();
  }

  private _toggleDone(item: ShoppingListItem): void {
    if (this._isBusy(item)) return;
    const done = !this._isDone(item);
    void this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
        data: { done: done ? 1 : 0 },
      });
      if (done) {
        const checked = { ...item, done: true };
        this._saveRecentItems([
          { item: checked, action: 'removed', timestamp: Date.now() },
          ...this._recentItems.filter((recent) => recent.item.id !== item.id),
        ]);
      } else {
        this._removeFromRecent(item.id);
      }
    });
  }

  private _handleItemClick(item: ShoppingListItem, isLongPress = false): void {
    const action: ShoppingListClickAction = isLongPress
      ? this.config.actions?.longPressAction ?? 'edit'
      : this.config.actions?.clickAction ?? 'check';
    switch (action) {
      case 'none':
        break;
      case 'edit':
        this._editItem(item);
        break;
      case 'checkAndStock':
        if (this._isDone(item)) {
          this._toggleDone(item);
        } else {
          this._checkAndAddToStock(item);
        }
        break;
      case 'addToStock':
        this._openAddToStockDialog(item);
        break;
      case 'changeList':
        this._openChangeListDialog(item);
        break;
      default:
        this._toggleDone(item);
    }
  }

  private _startLongPress(item: ShoppingListItem, event: PointerEvent): void {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target instanceof Element && event.target.closest('.item-actions'))
    ) {
      return;
    }

    this._cancelLongPress();
    this._longPressTriggered = false;
    this._longPressStart = { x: event.clientX, y: event.clientY };
    this._longPressTimer = window.setTimeout(() => {
      this._longPressTimer = undefined;
      this._longPressTriggered = true;
      this._handleItemClick(item, true);
    }, 500);
  }

  private _moveLongPress(event: PointerEvent): void {
    if (this._longPressTimer === undefined || !this._longPressStart) return;
    const movedX = Math.abs(event.clientX - this._longPressStart.x);
    const movedY = Math.abs(event.clientY - this._longPressStart.y);
    if (movedX > 10 || movedY > 10) this._cancelLongPress();
  }

  private _cancelLongPress(): void {
    if (this._longPressTimer !== undefined) {
      window.clearTimeout(this._longPressTimer);
      this._longPressTimer = undefined;
    }
    this._longPressStart = undefined;
  }

  private _handleItemClickEvent(item: ShoppingListItem, event: MouseEvent): void {
    if (this._longPressTriggered && event.detail !== 0) {
      this._longPressTriggered = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this._handleItemClick(item);
  }

  private _checkAndAddToStock(item: ShoppingListItem): void {
    if (this._isBusy(item)) return;
    if (!item.product_id) {
      this._error = getTranslation(this.hass?.language).itemCannotAddToStock;
      return;
    }
    const amount = Number(item.amount ?? 1);
    if (!Number.isFinite(amount) || amount <= 0) {
      this._error = getTranslation(this.hass?.language).amountMustBePositive;
      return;
    }

    void this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'add_product_to_stock', {
        product_id: item.product_id,
        amount,
      });
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
        data: { done: 1 },
      });
      this._saveRecentItems([
        { item: { ...item, done: true }, action: 'removed', timestamp: Date.now() },
        ...this._recentItems.filter((recent) => recent.item.id !== item.id),
      ]);
      try {
        await this.hass.callService('homeassistant', 'update_entity', {
          entity_id: this.config.locationEntity,
        });
      } catch (error) {
        console.warn('Unable to refresh Grocy stock after adding a shopping-list item.', error);
      }
    });
  }

  private _openAddToStockDialog(item: ShoppingListItem): void {
    if (this._isBusy(item)) return;
    if (!item.product_id) {
      this._error = getTranslation(this.hass?.language).itemCannotAddToStock;
      return;
    }
    this._stockItem = item;
    this._stockAmount = String(item.amount ?? 1);
    this._stockPrice = '';
    // An empty date is converted to Grocy's "never overdue" date on submit.
    this._stockDate = '';
    this._error = '';
  }

  private async _confirmAddToStock(): Promise<void> {
    const item = this._stockItem;
    const amount = Number(this._stockAmount);
    const price = this._stockPrice.trim();
    if (!item?.product_id) return;
    if (!Number.isFinite(amount) || amount <= 0) {
      this._error = getTranslation(this.hass?.language).amountMustBePositive;
      return;
    }
    if (price !== '' && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      this._error = getTranslation(this.hass?.language).priceMustBeNonNegative;
      return;
    }

    await this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'add_product_to_stock', {
        product_id: item.product_id,
        amount,
        ...(price !== '' ? { price } : {}),
        // Grocy uses 2999-12-31 to represent a product that never expires.
        best_before_date: this._stockDate || '2999-12-31',
      });
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
        data: { done: 1 },
      });
      this._saveRecentItems([
        { item: { ...item, done: true }, action: 'removed', timestamp: Date.now() },
        ...this._recentItems.filter((recent) => recent.item.id !== item.id),
      ]);
      try {
        await this.hass.callService('homeassistant', 'update_entity', {
          entity_id: this.config.locationEntity,
        });
      } catch (error) {
        console.warn('Unable to refresh Grocy stock after adding a shopping-list item.', error);
      }
    });
    if (!this._error) this._stockItem = null;
  }

  private _availableTargetLists(item: ShoppingListItem): ShoppingListOption[] {
    const currentListId = Number(item.shopping_list_id ?? 1);
    return this._shoppingLists.filter((list) => Number(list.id) !== currentListId);
  }

  private _openChangeListDialog(item: ShoppingListItem): void {
    if (this._isBusy(item)) return;
    const targets = this._availableTargetLists(item);
    if (targets.length === 0) {
      this._error = getTranslation(this.hass?.language).noOtherShoppingLists;
      return;
    }
    this._movingItem = item;
    this._targetListId = String(targets[0].id);
    this._error = '';
  }

  private async _confirmChangeList(): Promise<void> {
    const item = this._movingItem;
    const targetListId = Number(this._targetListId);
    if (!item || !Number.isFinite(targetListId)) return;
    if (targetListId === Number(item.shopping_list_id ?? 1)) return;
    if (!this._availableTargetLists(item).some((list) => Number(list.id) === targetListId)) return;

    await this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
        data: { shopping_list_id: targetListId },
      });
    });
    if (!this._error) this._movingItem = null;
  }

  private _removeItem(item: ShoppingListItem): void {
    if (this._isBusy(item)) return;
    void this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'delete_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
      });
      this._saveRecentItems([
        { item: { ...item }, action: 'removed', timestamp: Date.now() },
        ...this._recentItems.filter((recent) => recent.item.id !== item.id),
      ]);
    });
  }

  private _removeFromRecent(itemId: number): void {
    this._saveRecentItems(this._recentItems.filter((entry) => entry.item.id !== itemId));
  }

  private _editItem(item: ShoppingListItem): void {
    this._editingItem = item;
    this._editAmount = String(item.amount ?? 1);
    this._editNote = item.note ?? '';
  }

  private async _saveEdit(): Promise<void> {
    const item = this._editingItem;
    const amount = Number(this._editAmount);
    if (!item || !Number.isFinite(amount) || amount <= 0) {
      this._error = getTranslation(this.hass?.language).amountMustBePositive;
      return;
    }
    this._editingItem = null;
    await this._runItemAction(item, async () => {
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: item.id,
        data: { amount, note: this._editNote.trim() },
      });
    });
  }

  private async _openAddDialog(): Promise<void> {
    await openGrocyDialog(this, {
      dialogTag: 'dialog-select-product',
      dialogImport: () => import('../../dialogs/dialog-select-product'),
      dialogParams: {
        products: this._products,
        onConfirm: async (product: GrocyProduct) => {
          await this._addProductToList(product.id);
          await this._refreshList();
        },
        onCreateProduct: (
          name: string,
          onCreated: (product: GrocyProduct) => void | Promise<void>,
        ) =>
          this._openCreateProductDialog(name, onCreated),
      },
      hass: this.hass,
    });
  }

  private async _openCreateProductDialog(
    name: string,
    onCreated: (product: GrocyProduct) => void | Promise<void>,
  ): Promise<void> {
    const locations = this._findArrayAttribute<GrocyObjectLocation>(
      'locations',
      this.config.locationEntity,
    );
    const quantityUnits = this._findArrayAttribute<{
      id: number;
      name: string;
      name_plural?: string;
    }>('quantity_units');

    await openCreateProductDialog(this, this.hass, {
      productGroups: this._groups,
      locations,
      products: this._products,
      quantityUnits,
      shoppingLocations: this._stores,
      defaultLocationId: locations[0]?.id,
      productEntity: this.config.productEntity,
      productDefaults: { name },
      onCreated: async () => {
        let createdProduct: GrocyProduct | undefined;
        for (let attempt = 0; attempt < 8 && !createdProduct; attempt += 1) {
          try {
            const states = await this.hass.callWS({ type: 'get_states' });
            if (Array.isArray(states)) {
              const refreshedStates: Record<string, (typeof states)[number]> = {};
              states.forEach((state) => {
                refreshedStates[state.entity_id] = state;
              });
              this.hass = { ...this.hass, states: refreshedStates };
              this._syncData();
            }
          } catch (error) {
            console.warn('Unable to refresh Home Assistant states after product creation.', error);
          }

          createdProduct = this._products.find(
            (product) => product.name?.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
          );
          if (!createdProduct && attempt < 7) {
            await new Promise((resolve) => window.setTimeout(resolve, 300));
          }
        }

        if (createdProduct) await onCreated(createdProduct);
      },
    });
  }

  private async _addProductToList(
    productId: number,
    amount = 1,
    note = '',
    shoppingListId = this._targetShoppingListId(),
  ): Promise<void> {
    const existing = this._items.find(
      (item) =>
        Number(item.product_id) === Number(productId) &&
        Number(item.shopping_list_id ?? 1) === shoppingListId,
    );
    if (existing) {
      await this.hass.callService('grocy', 'update_generic', {
        entity_type: 'shopping_list',
        object_id: existing.id,
        data: {
          amount: Number(existing.amount ?? 0) + amount,
          done: 0,
          note: existing.note ?? note,
        },
      });
    } else {
      await this.hass.callService('grocy', 'add_generic', {
        entity_type: 'shopping_list',
        data: {
          shopping_list_id: shoppingListId,
          product_id: productId,
          amount,
          note,
          done: 0,
        },
      });
    }
  }

  private _targetShoppingListId(): number {
    if (this.config.filterBy === 'list' && this._activeFilterId !== '') {
      return Number(this._activeFilterId);
    }
    return this._shoppingLists.some((list) => Number(list.id) === 1)
      ? 1
      : Number(this._shoppingLists[0]?.id ?? 1);
  }

  private _getHistoryItems(): { item: ShoppingListItem; action: 'checked' | 'removed' }[] {
    const checked = this._items
      .filter((item) => this._isDone(item) && this._matchesActiveFilter(item))
      .map((item) => ({ item, action: 'checked' as const }));
    const removed = this._recentItems
      .filter(
        (entry) =>
          !this._items.some((item) => item.id === entry.item.id) &&
          this._matchesActiveFilter(entry.item),
      )
      .map((entry) => ({ item: entry.item, action: 'removed' as const }));
    return [...checked, ...removed].slice(0, 30);
  }

  private _restoreItem(item: ShoppingListItem, action: 'checked' | 'removed'): void {
    if (action === 'checked') {
      this._toggleDone(item);
      return;
    }
    if (!item.product_id) {
      this._error = getTranslation(this.hass?.language).removedProductCannotRestore;
      return;
    }
    void this._runItemAction(item, async () => {
      await this._addProductToList(
        Number(item.product_id),
        Number(item.amount ?? 1),
        item.note ?? '',
        Number(item.shopping_list_id ?? 1),
      );
      this._removeFromRecent(item.id);
    });
  }

  private _renderItem(item: ShoppingListItem, historyAction?: 'checked' | 'removed'): TemplateResult {
    const t = getTranslation(this.hass?.language);
    const busy = this._isBusy(item);
    const pictureUrl = this._itemPictureUrl(item);
    const isHistory = historyAction !== undefined;
    return html`
      <div
        class="item ${isHistory ? 'history-item' : ''} ${!isHistory && this._isDone(item) ? 'completed-item' : ''} ${!isHistory && this.config.actions?.clickAction === 'none' && this.config.actions?.longPressAction === 'none' ? 'item-no-action' : ''}"
        @pointerdown=${(event: PointerEvent) => !isHistory && this._startLongPress(item, event)}
        @pointermove=${(event: PointerEvent) => this._moveLongPress(event)}
        @pointerup=${() => this._cancelLongPress()}
        @pointerleave=${() => this._cancelLongPress()}
        @pointercancel=${() => this._cancelLongPress()}
        @contextmenu=${(event: Event) => event.preventDefault()}
        @click=${(event: MouseEvent) => {
          if (!isHistory) this._handleItemClickEvent(item, event);
        }}>
        ${when(
          this.config.displayPictures && pictureUrl,
          () => html`<img class="item-picture" src="${pictureUrl}" alt="${this._itemName(item)}" />`,
        )}
        <div class="item-info">
          <div class="item-name">${this._itemName(item)}</div>
          <div class="item-note">
            ${historyAction === 'checked'
              ? t.checkedLabel
              : historyAction === 'removed'
                ? t.removedLabel
                : `${item.amount ?? 1}${item.note ? ` · ${item.note}` : ''}`}
          </div>
        </div>
        <div class="item-actions">
          ${isHistory
            ? html`
                ${when(
                  this.config.actions?.showCheckButton,
                  () => html`
                    <ha-progress-button
                      .disabled=${busy}
                      appearance="${this.config.style.checkBtnAparance}"
                      variant="${this.config.style.checkBtnVariant}"
                      size="small"
                      title=${t.restoreLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._restoreItem(item, historyAction))}>
                      <ha-icon icon="mdi:restore"></ha-icon>
                    </ha-progress-button>
                  `,
                )}
              `
            : html`
                ${when(
                  this.config.actions?.showCheckButton,
                  () => html`
                    <ha-progress-button
                      .progress=${busy}
                      .disabled=${busy}
                      appearance="${this.config.style.checkBtnAparance}"
                      variant="${this.config.style.checkBtnVariant}"
                      size="small"
                      title=${this._isDone(item) ? t.uncheckProductLabel : t.checkProductLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._toggleDone(item))}>
                      <ha-icon icon="${this._isDone(item) ? 'mdi:undo' : 'mdi:check'}"></ha-icon>
                    </ha-progress-button>
                  `,
                )}
                ${when(
                  this.config.actions?.showEditButton,
                  () => html`
                    <ha-button
                      .disabled=${busy}
                      appearance="${this.config.style.editBtnAparance}"
                      variant="${this.config.style.editBtnVariant}"
                      size="small"
                      title=${t.editProductLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._editItem(item))}>
                      <ha-icon icon="mdi:pencil-outline"></ha-icon>
                    </ha-button>
                  `,
                )}
                ${when(
                  this.config.actions?.showAddToStockButton,
                  () => html`
                    <ha-progress-button
                      .progress=${busy}
                      .disabled=${busy || !item.product_id}
                      appearance="${this.config.style.addToStockBtnAparance}"
                      variant="${this.config.style.addToStockBtnVariant}"
                      size="small"
                      title=${t.addToStockLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._openAddToStockDialog(item))}>
                      <ha-icon icon="mdi:archive-arrow-down-outline"></ha-icon>
                    </ha-progress-button>
                  `,
                )}
                ${when(
                  this.config.actions?.showChangeListButton,
                  () => html`
                    <ha-button
                      .disabled=${busy || this._availableTargetLists(item).length === 0}
                      appearance="${this.config.style.changeListBtnAparance}"
                      variant="${this.config.style.changeListBtnVariant}"
                      size="small"
                      title=${t.changeListLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._openChangeListDialog(item))}>
                      <ha-icon icon="mdi:swap-horizontal"></ha-icon>
                    </ha-button>
                  `,
                )}
                ${when(
                  this.config.actions?.showDeleteButton,
                  () => html`
                    <ha-progress-button
                      .disabled=${busy}
                      appearance="${this.config.style.deleteBtnAparance}"
                      variant="${this.config.style.deleteBtnVariant}"
                      size="small"
                      title=${t.removeFromListLabel}
                      @click=${(event: Event) =>
                        this._runFromButton(event, () => this._removeItem(item))}>
                      <ha-icon icon="mdi:delete-outline"></ha-icon>
                    </ha-progress-button>
                  `,
                )}
              `}
        </div>
      </div>
    `;
  }

  private _renderFilterTabs(): TemplateResult {
    const t = getTranslation(this.hass?.language);
    const options = this._getFilterOptions();
    if (!this.config.filterBy || options.length === 0) return html``;
    return html`
      <div class="store-tabs" role="tablist" aria-label=${t.filterShoppingListLabel}>
        ${when(
          this.config.showAllTab !== false,
          () => html`
            <button
              class="store-tab"
              role="tab"
              aria-selected="${this._activeFilterId === ''}"
              @click=${() => (this._activeFilterId = '')}>
              ${t.allItemsLabel}
            </button>
          `,
        )}
        ${repeat(
          options,
          (option) => option.id,
          (option) => html`
            <button
              class="store-tab"
              role="tab"
              aria-selected="${this._activeFilterId === String(option.id)}"
              @click=${() => (this._activeFilterId = String(option.id))}>
              ${option.name}
            </button>
          `,
        )}
      </div>
    `;
  }

  private _renderAddProductButton(position: 'header' | 'filters' | 'top' | 'bottom'): TemplateResult {
    return html`
      <div class="product-actions ${position}">
        <ha-button
          appearance="${this.config.style.addProductBtnAparance}"
          variant="${this.config.style.addProductBtnVariant}"
          @click=${this._openAddDialog}>
          <ha-icon icon="mdi:plus-box"></ha-icon> ${getTranslation(this.hass?.language).addProductLabel}
        </ha-button>
      </div>
    `;
  }

  render() {
    const t = getTranslation(this.hass?.language);
    if (!this.hass) return html`<ha-card><div class="content">${t.loading}</div></ha-card>`;
    const groups = this._itemsByGroup();
    const history = this._getHistoryItems();

    return html`
      <ha-card header="${this.config.title || t.shoppingListTitle}">
        ${when(
          this.config.actions?.showAddProductButton &&
            this.config.actions.positionAddProductBtn === 'header',
          () => this._renderAddProductButton('header'),
        )}
        <div class="content">
          ${this._renderFilterTabs()}
          ${when(
            this.config.actions?.showAddProductButton &&
              this.config.actions.positionAddProductBtn === 'filters',
            () => this._renderAddProductButton('filters'),
          )}
          ${when(this._error !== '', () => html`<div class="message" role="alert">${this._error}</div>`)}
          ${when(
            this._visibleItems().length === 0,
            () => html`<div class="message">${t.noShoppingItems}</div>`,
          )}
          ${when(
            this.config.actions?.showAddProductButton &&
              this.config.actions.positionAddProductBtn === 'top',
            () => this._renderAddProductButton('top'),
          )}
          ${repeat(
            groups,
            ([groupName]) => groupName,
            ([groupName, items]) => html`
              ${when(
                groupName !== '' && this.config.displayGroupNames,
                () => html`<div class="category">${groupName}</div>`,
              )}
              ${repeat(items, (item) => item.id, (item) => this._renderItem(item))}
            `,
          )}
          ${when(
            this.config.actions?.showAddProductButton &&
              this.config.actions.positionAddProductBtn === 'bottom',
            () => this._renderAddProductButton('bottom'),
          )}
          ${when(
            this.config.actions?.showHistoryButton,
            () => html`
              <div class="history-toggle">
                <ha-button
                  appearance="${this.config.style.historyBtnAparance}"
                  variant="${this.config.style.historyBtnVariant}"
                  @click=${() => (this._showHistory = !this._showHistory)}>
                  <ha-icon icon="mdi:history"></ha-icon>
                  ${this._showHistory ? t.hideLabel : t.allLabel} (${history.length})
                </ha-button>
              </div>
              ${when(
                this._showHistory,
                () => html`
                  <div class="history-title">${t.recentItemsTitle}</div>
                  ${history.length === 0
                    ? html`<div class="message">${t.noRecentItems}</div>`
                    : repeat(
                        history,
                        ({ item, action }) => `${action}:${item.id}`,
                        ({ item, action }) => this._renderItem(item, action),
                      )}
                `,
              )}
            `,
          )}
        </div>
        ${when(
          this._editingItem !== null,
          () => html`
            <ha-dialog .hass=${this.hass} .open=${true} @closed=${() => (this._editingItem = null)}>
              <ha-dialog-header slot="heading">
                <span slot="title">${t.editProductLabel}</span>
              </ha-dialog-header>
              <div class="edit-form">
                <strong>${t.edit} ${this._editingItem ? this._itemName(this._editingItem) : ''}</strong>
                <label>
                  ${t.ingredientAmount}
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    .value=${this._editAmount}
                    @input=${(event: Event) =>
                      (this._editAmount = (event.target as HTMLInputElement).value)}
                  />
                </label>
                <label>
                  ${t.recipeDescription}
                  <textarea
                    rows="3"
                    .value=${this._editNote}
                    @input=${(event: Event) =>
                      (this._editNote = (event.target as HTMLTextAreaElement).value)}
                  ></textarea>
                </label>
                <div class="dialog-actions">
                  <ha-button appearance="plain" @click=${() => (this._editingItem = null)}>
                    ${t.cancel}
                  </ha-button>
                  <ha-button appearance="accent" @click=${this._saveEdit}>${t.saveLabel}</ha-button>
                </div>
              </div>
            </ha-dialog>
          `,
        )}
        ${when(
          this._stockItem !== null,
          () => html`
            <ha-dialog
              .hass=${this.hass}
              .open=${true}
              @closed=${() => (this._stockItem = null)}>
              <ha-dialog-header slot="heading">
                <span slot="title">${t.addToStockLabel}</span>
              </ha-dialog-header>
              <div class="edit-form">
                <strong>${this._stockItem ? this._itemName(this._stockItem) : ''}</strong>
                <small>${t.stockUsesProductDefaults}</small>
                ${when(this._error !== '', () => html`<div class="message" role="alert">${this._error}</div>`)}
                <label>
                  ${t.ingredientAmount}
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    .value=${this._stockAmount}
                    @input=${(event: Event) =>
                      (this._stockAmount = (event.target as HTMLInputElement).value)}
                  />
                </label>
                <label>
                  ${t.purchasePriceLabel}
                  <input
                    type="number"
                    min="0"
                    step="any"
                    .value=${this._stockPrice}
                    @input=${(event: Event) =>
                      (this._stockPrice = (event.target as HTMLInputElement).value)}
                  />
                </label>
                <label>
                  ${t.expirationDateOption}
                  <input
                    type="date"
                    .value=${this._stockDate}
                    @input=${(event: Event) =>
                      (this._stockDate = (event.target as HTMLInputElement).value)}
                  />
                  <small>${t.noExpirationDateHint}</small>
                </label>
                <div class="dialog-actions">
                  <ha-button
                    appearance="plain"
                    .disabled=${this._stockItem ? this._isBusy(this._stockItem) : false}
                    @click=${() => (this._stockItem = null)}>
                    ${t.cancel}
                  </ha-button>
                  <ha-progress-button
                    appearance="accent"
                    .progress=${this._stockItem ? this._isBusy(this._stockItem) : false}
                    .disabled=${this._stockItem ? this._isBusy(this._stockItem) : true}
                    @click=${this._confirmAddToStock}>
                    ${t.addLabel}
                  </ha-progress-button>
                </div>
              </div>
            </ha-dialog>
          `,
        )}
        ${when(
          this._movingItem !== null,
          () => html`
            <ha-dialog
              .hass=${this.hass}
              .open=${true}
              @closed=${() => (this._movingItem = null)}>
              <ha-dialog-header slot="heading">
                <span slot="title">${t.changeListLabel}</span>
              </ha-dialog-header>
              <div class="edit-form">
                <strong>${this._movingItem ? this._itemName(this._movingItem) : ''}</strong>
                <label>
                  ${t.chooseDestinationList}
                  <select
                    .value=${this._targetListId}
                    @change=${(event: Event) =>
                      (this._targetListId = (event.target as HTMLSelectElement).value)}>
                    ${this._movingItem
                      ? this._availableTargetLists(this._movingItem).map(
                          (list) => html`<option value="${list.id}">${list.name}</option>`,
                        )
                      : ''}
                  </select>
                </label>
                ${when(this._error !== '', () => html`<div class="message" role="alert">${this._error}</div>`)}
                <div class="dialog-actions">
                  <ha-button
                    appearance="plain"
                    .disabled=${this._movingItem ? this._isBusy(this._movingItem) : false}
                    @click=${() => (this._movingItem = null)}>
                    ${t.cancel}
                  </ha-button>
                  <ha-progress-button
                    appearance="accent"
                    .progress=${this._movingItem ? this._isBusy(this._movingItem) : false}
                    .disabled=${this._movingItem ? this._isBusy(this._movingItem) : true}
                    @click=${this._confirmChangeList}>
                    ${t.changeListLabel}
                  </ha-progress-button>
                </div>
              </div>
            </ha-dialog>
          `,
        )}
      </ha-card>
    `;
  }

  static styles = GrocyShoppingListCardStyles;
}

@customElement('grocy-shopping-list-card-editor')
export class GrocyShoppingListCardEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config: any = {};

  setConfig(config: Partial<GrocyShoppingListCardConfig>) {
    this._config = this._normalizeConfig(config as any);
  }

  private _normalizeConfig(config: any): any {
    const entities = config.entities ?? {};
    const organization = config.organization ?? {};
    const filterOptions = config.filter_options ?? {};
    const groupOptions = config.group_options ?? {};
    const displayOptions = config.display_options ?? {};
    return {
      ...config,
      type: config.type ?? 'custom:grocy-shopping-list-card',
      title: config.title ?? stubConfig.title,
      entities: {
        entity: entities.entity ?? config.entity ?? stubConfig.entity,
        productEntity: entities.productEntity ?? config.productEntity ?? stubConfig.productEntity,
        locationEntity:
          entities.locationEntity ?? config.locationEntity ?? stubConfig.locationEntity,
        shoppingLocationEntity:
          entities.shoppingLocationEntity ??
          config.shoppingLocationEntity ??
          stubConfig.shoppingLocationEntity,
        productGroupEntity:
          entities.productGroupEntity ?? config.productGroupEntity ?? stubConfig.productGroupEntity,
        shoppingListsEntity:
          entities.shoppingListsEntity ?? config.shoppingListsEntity ?? stubConfig.shoppingListsEntity,
      },
      organization: {
        filterBy:
          organization.filterBy ??
          filterOptions.filterBy ??
          config.filterBy ??
          (config.displayShoppingLocationTabs === false ? '' : stubConfig.filterBy),
        groupBy:
          organization.groupBy ??
          groupOptions.groupBy ??
          config.groupBy ??
          (config.displayCategories === false ? 'noGroup' : stubConfig.groupBy),
        displayGroupNames:
          organization.displayGroupNames ??
          groupOptions.displayGroupNames ??
          config.displayGroupNames ??
          stubConfig.displayGroupNames,
        showAllTab:
          organization.showAllTab ?? config.showAllTab ?? stubConfig.showAllTab,
      },
      display_options: {
        displayPictures:
          displayOptions.displayPictures ?? config.displayPictures ?? stubConfig.displayPictures,
        showCompletedItems:
          displayOptions.showCompletedItems ??
          config.display_options?.showCompletedItems ??
          stubConfig.display_options?.showCompletedItems ??
          false,
      },
      actions: {
        clickAction: config.actions?.clickAction ?? stubConfig.actions?.clickAction ?? 'check',
        longPressAction:
          config.actions?.longPressAction ?? stubConfig.actions?.longPressAction ?? 'edit',
        showCheckButton: config.actions?.showCheckButton ?? true,
        showEditButton: config.actions?.showEditButton ?? true,
        showDeleteButton: config.actions?.showDeleteButton ?? true,
        showAddToStockButton: config.actions?.showAddToStockButton ?? true,
        showChangeListButton: config.actions?.showChangeListButton ?? true,
        showAddProductButton: config.actions?.showAddProductButton ?? true,
        positionAddProductBtn: config.actions?.positionAddProductBtn ?? 'filters',
        showHistoryButton: config.actions?.showHistoryButton ?? true,
      },
      style: { ...stubConfig.style, ...(config.style ?? {}) },
    };
  }

  private _valueChanged(event: CustomEvent): void {
    if (!this._config || !this.hass) return;
    const changedConfig = event.detail.value ?? {};
    const newConfig = this._normalizeConfig({
      ...this._config,
      ...changedConfig,
      entities: { ...this._config.entities, ...changedConfig.entities },
      organization: { ...this._config.organization, ...changedConfig.organization },
      display_options: { ...this._config.display_options, ...changedConfig.display_options },
      actions: { ...this._config.actions, ...changedConfig.actions },
      style: { ...this._config.style, ...changedConfig.style },
    });
    const styleFields: Record<string, string[]> = {
      showCheckButton: ['checkBtnAparance', 'checkBtnVariant'],
      showEditButton: ['editBtnAparance', 'editBtnVariant'],
      showDeleteButton: ['deleteBtnAparance', 'deleteBtnVariant'],
      showAddToStockButton: ['addToStockBtnAparance', 'addToStockBtnVariant'],
      showChangeListButton: ['changeListBtnAparance', 'changeListBtnVariant'],
      showAddProductButton: ['addProductBtnAparance', 'addProductBtnVariant'],
      showHistoryButton: ['historyBtnAparance', 'historyBtnVariant'],
    };
    for (const [action, fields] of Object.entries(styleFields)) {
      if (newConfig.actions[action] === false) fields.forEach((field) => delete newConfig.style[field]);
    }
    this._config = newConfig;
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: newConfig },
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    if (!this.hass || !this._config) return html``;
    const formSchema = getConfigFormSchema(this._config, this.hass.language);
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._config}
        .schema=${formSchema.schema}
        .computeLabel=${formSchema.computeLabel}
        @value-changed=${this._valueChanged}></ha-form>
    `;
  }
}
