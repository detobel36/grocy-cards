import { getBtnStyleSelectors } from '@/models/btn-style-config';
import { getTranslation } from '@/utils/i18n';

export type ShoppingListFilter = '' | 'location' | 'shop' | 'group' | 'list';
export type ShoppingListGrouping = 'noGroup' | 'location' | 'shop' | 'productGroup' | 'shoppingList';
export type ShoppingListClickAction =
  | 'none'
  | 'check'
  | 'checkAndStock'
  | 'addToStock'
  | 'changeList'
  | 'edit';
export type ShoppingListAddProductPosition = 'header' | 'filters' | 'top' | 'bottom';

export type GrocyShoppingListCardConfig = {
  type?: string;
  title?: string;
  entities?: Partial<Record<'entity' | 'productEntity' | 'locationEntity' | 'shoppingLocationEntity' | 'productGroupEntity' | 'shoppingListsEntity', string>>;
  organization?: {
    filterBy?: ShoppingListFilter;
    groupBy?: ShoppingListGrouping;
    displayGroupNames?: boolean;
    showAllTab?: boolean;
  };
  display_options?: { displayPictures?: boolean; showCompletedItems?: boolean };
  entity: string;
  productEntity: string;
  locationEntity: string;
  shoppingLocationEntity: string;
  productGroupEntity: string;
  shoppingListsEntity: string;
  filterBy: ShoppingListFilter;
  groupBy: ShoppingListGrouping;
  displayGroupNames: boolean;
  showAllTab?: boolean;
  displayPictures: boolean;
  /** @deprecated Use filterBy instead. */
  displayShoppingLocationTabs?: boolean;
  /** @deprecated Use groupBy instead. */
  displayCategories?: boolean;
  actions?: {
    clickAction: ShoppingListClickAction;
    longPressAction: ShoppingListClickAction;
    showCheckButton: boolean;
    showEditButton: boolean;
    showDeleteButton: boolean;
    showAddToStockButton: boolean;
    showChangeListButton: boolean;
    showAddProductButton: boolean;
    positionAddProductBtn?: ShoppingListAddProductPosition;
    showHistoryButton: boolean;
  };
  style: {
    checkBtnAparance: string;
    checkBtnVariant: string;
    editBtnAparance: string;
    editBtnVariant: string;
    deleteBtnAparance: string;
    deleteBtnVariant: string;
    addProductBtnAparance: string;
    addProductBtnVariant: string;
    addToStockBtnAparance: string;
    addToStockBtnVariant: string;
    changeListBtnAparance: string;
    changeListBtnVariant: string;
    historyBtnAparance: string;
    historyBtnVariant: string;
  };
};

export const getConfigFormSchema = (
  config?: Partial<GrocyShoppingListCardConfig>,
  lang = 'en',
) => {
  const t = getTranslation(lang);
  const filterBy =
    config?.organization?.filterBy ??
    config?.filterBy ??
    (config?.displayShoppingLocationTabs === false ? '' : 'shop');
  const groupBy =
    config?.organization?.groupBy ??
    config?.groupBy ??
    (config?.displayCategories === false ? 'noGroup' : 'productGroup');
  const style = (config?.style ?? {}) as Record<string, unknown>;
  const actions = (config?.actions ?? {}) as Record<string, unknown>;
  const buttonStyleSchema = (toggleName: string, buttonName: string) => [
    ...(actions[toggleName] !== false && style[toggleName] !== false
      ? [getBtnStyleSelectors(buttonName, lang)]
      : []),
  ];

  return {
    schema: [
      { name: 'title', selector: { text: {} } },
      {
        type: 'expandable',
        name: 'entities',
        icon: 'mdi:database',
        label: t.configEntitiesCategoryLabel,
        schema: [
          { name: 'entity', selector: { entity: { domain: 'sensor' } } },
          { name: 'productEntity', selector: { entity: { domain: 'sensor' } } },
          {
            name: 'locationEntity',
            default: 'sensor.grocy_stock',
            selector: { entity: { domain: 'sensor' } },
          },
          { name: 'shoppingLocationEntity', selector: { entity: { domain: 'sensor' } } },
          { name: 'productGroupEntity', selector: { entity: { domain: 'sensor' } } },
          { name: 'shoppingListsEntity', selector: { entity: { domain: 'sensor' } } },
        ],
      },
      {
        type: 'expandable',
        name: 'organization',
        icon: 'mdi:filter',
        label: t.configOrganizationCategoryLabel,
        schema: [
          {
            name: 'filterBy',
            default: 'shop',
            selector: {
              select: {
                options: [
                  { value: '', label: t.filterNoneOption },
                  { value: 'location', label: t.locationOption },
                  { value: 'shop', label: t.shopOption },
                  { value: 'group', label: t.productGroupOption },
                  { value: 'list', label: t.shoppingListOption },
                ],
                mode: 'dropdown',
              },
            },
          },
          ...(filterBy !== '' ? [{ name: 'showAllTab', default: true, selector: { boolean: {} } }] : []),
          {
            name: 'groupBy',
            default: 'productGroup',
            selector: {
              select: {
                options: [
                  { value: 'noGroup', label: t.groupNoneOption },
                  { value: 'location', label: t.locationOption },
                  { value: 'shop', label: t.shopOption },
                  { value: 'productGroup', label: t.productGroupOption },
                  { value: 'shoppingList', label: t.shoppingListOption },
                ],
                mode: 'dropdown',
              },
            },
          },
          ...(groupBy !== 'noGroup'
            ? [{ name: 'displayGroupNames', selector: { boolean: {} } }]
            : []),
        ],
      },
      {
        type: 'expandable',
        name: 'display_options',
        icon: 'mdi:eye',
        label: t.configDisplayCategoryLabel,
        schema: [
          { name: 'displayPictures', default: false, selector: { boolean: {} } },
          { name: 'showCompletedItems', default: false, selector: { boolean: {} } },
        ],
      },
      {
        type: 'expandable',
        name: 'actions',
        icon: 'mdi:gesture-tap-button',
        label: t.configActionsCategoryLabel,
        schema: [
          {
            name: 'clickAction',
            default: 'check',
            selector: {
              select: {
                options: [
                  { value: 'none', label: t.noActionOption },
                  { value: 'check', label: t.checkActionOption },
                  { value: 'checkAndStock', label: t.checkAndStockActionOption },
                  { value: 'addToStock', label: t.addToStockActionOption },
                  { value: 'changeList', label: t.changeListActionOption },
                  { value: 'edit', label: t.editActionOption },
                ],
                mode: 'dropdown',
              },
            },
          },
          {
            name: 'longPressAction',
            default: 'edit',
            selector: {
              select: {
                options: [
                  { value: 'none', label: t.noActionOption },
                  { value: 'check', label: t.checkActionOption },
                  { value: 'checkAndStock', label: t.checkAndStockActionOption },
                  { value: 'addToStock', label: t.addToStockActionOption },
                  { value: 'changeList', label: t.changeListActionOption },
                  { value: 'edit', label: t.editActionOption },
                ],
                mode: 'dropdown',
              },
            },
          },
          {
            type: 'grid',
            name: '',
            schema: [
              { name: 'showCheckButton', default: true, selector: { boolean: {} } },
              { name: 'showEditButton', default: true, selector: { boolean: {} } },
            ],
          },
          {
            type: 'grid',
            name: '',
            schema: [
              { name: 'showDeleteButton', default: true, selector: { boolean: {} } },
              { name: 'showAddToStockButton', default: true, selector: { boolean: {} } },
            ],
          },
          {
            type: 'grid',
            name: '',
            schema: [
              { name: 'showChangeListButton', default: true, selector: { boolean: {} } },
              { name: 'showHistoryButton', default: true, selector: { boolean: {} } },
            ],
          },
          { name: 'showAddProductButton', default: true, selector: { boolean: {} } },
          {
            name: 'positionAddProductBtn',
            default: 'filters',
            selector: {
              select: {
                options: [
                  { value: 'header', label: t.addProductTitlePositionOption },
                  { value: 'filters', label: t.addProductFiltersPositionOption },
                  { value: 'top', label: t.addProductListTopPositionOption },
                  { value: 'bottom', label: t.addProductListBottomPositionOption },
                ],
                mode: 'dropdown',
              },
            },
          },
        ],
      },
      {
        type: 'expandable',
        name: 'style',
        icon: 'mdi:format-size',
        label: t.configStyleCategoryLabel,
        schema: [
          ...buttonStyleSchema('showCheckButton', 'checkBtn'),
          ...buttonStyleSchema('showEditButton', 'editBtn'),
          ...buttonStyleSchema('showDeleteButton', 'deleteBtn'),
          ...buttonStyleSchema('showAddToStockButton', 'addToStockBtn'),
          ...buttonStyleSchema('showChangeListButton', 'changeListBtn'),
          ...buttonStyleSchema('showAddProductButton', 'addProductBtn'),
          ...buttonStyleSchema('showHistoryButton', 'historyBtn'),
        ],
      },
    ],
    computeLabel: (schema: { name: string }) => {
      const labels: Record<string, string> = {
        title: t.cardTitleLabel,
        entities: t.configEntitiesCategoryLabel,
        entity: t.shoppingListEntityLabel,
        productEntity: t.productEntityLabel,
        locationEntity: t.locationEntityLabel,
        shoppingLocationEntity: t.shoppingLocationEntityLabel,
        productGroupEntity: t.productGroupEntityLabel,
        shoppingListsEntity: t.shoppingListsEntityLabel,
        organization: t.configOrganizationCategoryLabel,
        filterBy: t.filterByLabel,
        groupBy: t.groupByLabel,
        displayGroupNames: t.displayGroupNamesLabel,
        showAllTab: t.showAllTabLabel,
        display_options: t.configDisplayCategoryLabel,
        displayPictures: t.displayPicturesLabel,
        showCompletedItems: t.showCompletedItemsLabel,
        actions: t.configActionsCategoryLabel,
        style: t.configStyleCategoryLabel,
        clickAction: t.clickActionLabel,
        longPressAction: t.longPressActionLabel,
        showCheckButton: t.showCheckButtonLabel,
        showEditButton: t.showEditButtonLabel,
        showDeleteButton: t.showRemoveButtonLabel,
        showAddToStockButton: t.showAddToStockButtonLabel,
        showChangeListButton: t.showChangeListButtonLabel,
        showAddProductButton: t.showAddProductButtonLabel,
        positionAddProductBtn: t.addProductButtonPositionLabel,
        showHistoryButton: t.showHistoryButtonLabel,
        checkBtnAparance: `${t.checkActionOption} — ${t.buttonAppearanceLabel}`,
        checkBtnVariant: `${t.checkActionOption} — ${t.buttonVariantLabel}`,
        editBtnAparance: `${t.editActionOption} — ${t.buttonAppearanceLabel}`,
        editBtnVariant: `${t.editActionOption} — ${t.buttonVariantLabel}`,
        deleteBtnAparance: `${t.showRemoveButtonLabel} — ${t.buttonAppearanceLabel}`,
        deleteBtnVariant: `${t.showRemoveButtonLabel} — ${t.buttonVariantLabel}`,
        addProductBtnAparance: `${t.addProductLabel} — ${t.buttonAppearanceLabel}`,
        addProductBtnVariant: `${t.addProductLabel} — ${t.buttonVariantLabel}`,
        addToStockBtnAparance: `${t.addToStockLabel} — ${t.buttonAppearanceLabel}`,
        addToStockBtnVariant: `${t.addToStockLabel} — ${t.buttonVariantLabel}`,
        changeListBtnAparance: `${t.changeListLabel} — ${t.buttonAppearanceLabel}`,
        changeListBtnVariant: `${t.changeListLabel} — ${t.buttonVariantLabel}`,
        historyBtnAparance: `${t.showHistoryButtonLabel} — ${t.buttonAppearanceLabel}`,
        historyBtnVariant: `${t.showHistoryButtonLabel} — ${t.buttonVariantLabel}`,
      };
      return labels[schema.name.replace(/^style\./, '')] ?? schema.name;
    },
  };
};

export const configFormSchema = getConfigFormSchema();

export const stubConfig: GrocyShoppingListCardConfig = {
  title: '',
  entity: 'sensor.grocy_shopping_list',
  productEntity: 'sensor.grocy_products',
  locationEntity: 'sensor.grocy_stock',
  shoppingLocationEntity: 'sensor.grocy_shopping_locations',
  productGroupEntity: 'sensor.grocy_product_groups',
  shoppingListsEntity: 'sensor.grocy_shopping_lists',
  filterBy: 'shop',
  groupBy: 'productGroup',
  displayGroupNames: true,
  showAllTab: true,
  displayPictures: false,
  display_options: { displayPictures: false, showCompletedItems: false },
  displayShoppingLocationTabs: true,
  displayCategories: true,
  actions: {
    clickAction: 'check',
    longPressAction: 'edit',
    showCheckButton: true,
    showEditButton: true,
    showDeleteButton: true,
    showAddToStockButton: true,
    showChangeListButton: true,
    showAddProductButton: true,
    positionAddProductBtn: 'filters',
    showHistoryButton: true,
  },
  style: {
    checkBtnAparance: 'plain',
    checkBtnVariant: 'success',
    editBtnAparance: 'plain',
    editBtnVariant: 'brand',
    deleteBtnAparance: 'plain',
    deleteBtnVariant: 'danger',
    addProductBtnAparance: 'accent',
    addProductBtnVariant: 'brand',
    addToStockBtnAparance: 'plain',
    addToStockBtnVariant: 'success',
    changeListBtnAparance: 'plain',
    changeListBtnVariant: 'brand',
    historyBtnAparance: 'plain',
    historyBtnVariant: 'brand',
  },
};
