import { getBtnStyleSelectors } from '@/models/btn-style-config';
import { getTranslation } from '@/utils/i18n';

export type StockCardEntities = {
  stockEntity: string;
  productEntity: string;
  locationEntity: string;
  shoppingLocationEntity: string;
  productGroupEntity: string;
  shoppingListsEntity: string;
  shoppingListEntity: string;
};

export type StockAddProductPosition = 'header' | 'filters' | 'listTop' | 'bottom';
export type StockItemAction = 'none' | 'add' | 'remove' | 'consumeOne' | 'consumeAll' | 'addToCart';

export type GrocyStockCardConfig = {
  type?: string;
  title?: string;
  entities?: StockCardEntities;
  display_options?: { displayPicture?: boolean };
  actions?: {
    clickAction?: StockItemAction;
    longPressAction?: StockItemAction;
    buttonsOnSecondLine?: boolean;
    displayAddBtn?: boolean;
    displayDecreaseBtn?: boolean;
    displayConsumeOneBtn?: boolean;
    displayConsumeAllBtn?: boolean;
    displayAddToCart?: boolean;
    displayTransferBtn?: boolean;
    displayAddProduct?: boolean;
    positionAddProductBtn?: StockAddProductPosition | 'top';
    /** @deprecated Use displayDecreaseBtn instead. */
    displayConsumeBtn?: boolean;
    /** @deprecated Use displayConsumeAllBtn instead. */
    displayDeleteBtn?: boolean;
  };
  organization?: {
    filterBy?: '' | 'group' | 'location' | 'shop';
    groupBy?: 'noGroup' | 'location' | 'shop' | 'productGroup';
    displayGroupNames?: boolean;
    showAllTab?: boolean;
  };
  /** Legacy root-level options remain accepted for existing dashboards. */
  displayPicture?: boolean;
  displayAddBtn?: boolean;
  displayDecreaseBtn?: boolean;
  displayConsumeOneBtn?: boolean;
  displayConsumeAllBtn?: boolean;
  displayAddToCart?: boolean;
  displayTransferBtn?: boolean;
  displayAddProduct?: boolean;
  buttonsOnSecondLine?: boolean;
  positionAddProductBtn?: StockAddProductPosition | 'top';
  /** @deprecated Use displayDecreaseBtn instead. */
  displayConsumeBtn?: boolean;
  /** @deprecated Use displayConsumeAllBtn instead. */
  displayDeleteBtn?: boolean;
  filterBy?: '' | 'group' | 'location' | 'shop';
  /** @deprecated Use filterBy instead. Kept for existing card configurations. */
  groupFilterType?: '' | 'group' | 'location' | 'shop';
  groupBy: 'noGroup' | 'location' | 'shop' | 'productGroup';
  displayGroupNames: boolean;
  showAllTab?: boolean;
  style: {
    addBtnAparance: string;
    addBtnVariant: string;
    decreaseBtnAparance: string;
    decreaseBtnVariant: string;
    consumeOneBtnAparance: string;
    consumeOneBtnVariant: string;
    consumeAllBtnAparance: string;
    consumeAllBtnVariant: string;
    shopBtnAparance: string;
    shopBtnVariant: string;
    transferBtnAparance: string;
    transferBtnVariant: string;
    addProductBtnAparance: string;
    addProductBtnVariant: string;
    /** @deprecated Use decreaseBtnAparance instead. */
    consumeBtnAparance?: string;
    /** @deprecated Use decreaseBtnVariant instead. */
    consumeBtnVariant?: string;
    /** @deprecated Use consumeAllBtnAparance instead. */
    deleteBtnAparance?: string;
    /** @deprecated Use consumeAllBtnVariant instead. */
    deleteBtnVariant?: string;
  };
};

export function normalizeStockCardStyle(
  style: Partial<GrocyStockCardConfig['style']> = {},
): GrocyStockCardConfig['style'] {
  const {
    consumeBtnAparance: legacyDecreaseAparance,
    consumeBtnVariant: legacyDecreaseVariant,
    deleteBtnAparance: legacyConsumeAllAparance,
    deleteBtnVariant: legacyConsumeAllVariant,
    ...currentStyle
  } = style;
  return {
    ...stubConfig.style,
    ...currentStyle,
    decreaseBtnAparance:
      currentStyle.decreaseBtnAparance ??
      legacyDecreaseAparance ??
      stubConfig.style.decreaseBtnAparance,
    decreaseBtnVariant:
      currentStyle.decreaseBtnVariant ??
      legacyDecreaseVariant ??
      stubConfig.style.decreaseBtnVariant,
    consumeAllBtnAparance:
      currentStyle.consumeAllBtnAparance ??
      legacyConsumeAllAparance ??
      stubConfig.style.consumeAllBtnAparance,
    consumeAllBtnVariant:
      currentStyle.consumeAllBtnVariant ??
      legacyConsumeAllVariant ??
      stubConfig.style.consumeAllBtnVariant,
  };
}

export const getStockConfigFormSchema = (
  config: GrocyStockCardConfig = {} as GrocyStockCardConfig,
  lang = 'en',
) => {
  const t = getTranslation(lang);
  const actions = config.actions ?? {};
  const organization = config.organization ?? {};
  const filterBy = organization.filterBy ?? config.filterBy ?? config.groupFilterType ?? '';
  const groupBy = organization.groupBy ?? config.groupBy ?? 'noGroup';
  const displayDecreaseBtn =
    actions.displayDecreaseBtn ??
    config.displayDecreaseBtn ??
    actions.displayConsumeBtn ??
    config.displayConsumeBtn ??
    true;
  const displayConsumeOneBtn =
    actions.displayConsumeOneBtn ?? config.displayConsumeOneBtn ?? true;
  const displayConsumeAllBtn =
    actions.displayConsumeAllBtn ??
    config.displayConsumeAllBtn ??
    actions.displayDeleteBtn ??
    config.displayDeleteBtn ??
    true;
  const displayAddBtn = actions.displayAddBtn ?? config.displayAddBtn ?? true;
  const displayAddToCart = actions.displayAddToCart ?? config.displayAddToCart ?? true;
  const displayTransferBtn =
    actions.displayTransferBtn ?? config.displayTransferBtn ?? true;
  const displayAddProduct = actions.displayAddProduct ?? config.displayAddProduct ?? true;
  const styleSchema = [
    ...(displayAddBtn ? [getBtnStyleSelectors('addBtn', lang)] : []),
    ...(displayDecreaseBtn ? [getBtnStyleSelectors('decreaseBtn', lang)] : []),
    ...(displayConsumeOneBtn ? [getBtnStyleSelectors('consumeOneBtn', lang)] : []),
    ...(displayConsumeAllBtn ? [getBtnStyleSelectors('consumeAllBtn', lang)] : []),
    ...(displayAddToCart ? [getBtnStyleSelectors('shopBtn', lang)] : []),
    ...(displayTransferBtn ? [getBtnStyleSelectors('transferBtn', lang)] : []),
    ...(displayAddProduct ? [getBtnStyleSelectors('addProductBtn', lang)] : []),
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
        { name: 'stockEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'productEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'locationEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'shoppingLocationEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'productGroupEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'shoppingListsEntity', selector: { entity: { domain: 'sensor' } } },
        { name: 'shoppingListEntity', selector: { entity: { domain: 'sensor' } } },
      ],
    },
    {
      type: 'expandable',
      name: 'display_options',
      icon: 'mdi:eye',
      label: t.configDisplayCategoryLabel,
      schema: [
        { name: 'displayPicture', default: true, selector: { boolean: {} } },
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
          default: '',
          selector: { select: { options: [
            { value: '', label: t.filterNoneOption },
            { value: 'location', label: t.locationOption },
            { value: 'shop', label: t.shopOption },
            { value: 'group', label: t.productGroupOption },
          ], mode: 'dropdown' } },
        },
        ...(filterBy !== ''
          ? [{ name: 'showAllTab', default: true, selector: { boolean: {} } }]
          : []),
        {
          name: 'groupBy',
          default: 'noGroup',
          selector: { select: { options: [
            { value: 'noGroup', label: t.groupNoneOption },
            { value: 'location', label: t.locationOption },
            { value: 'shop', label: t.shopOption },
            { value: 'productGroup', label: t.productGroupOption },
          ], mode: 'dropdown' } },
        },
        ...(groupBy !== 'noGroup'
          ? [{ name: 'displayGroupNames', default: true, selector: { boolean: {} } }]
          : []),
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
          default: 'none',
          selector: {
            select: {
              options: [
                { value: 'none', label: t.noActionOption },
                { value: 'add', label: t.increaseAmountLabel },
                { value: 'remove', label: t.decreaseAmountLabel },
                { value: 'consumeOne', label: t.consumeOneLabel },
                { value: 'consumeAll', label: t.consumeAllLabel },
                { value: 'addToCart', label: t.addToShoppingListLabel },
              ],
              mode: 'dropdown',
            },
          },
        },
        {
          name: 'longPressAction',
          default: 'none',
          selector: {
            select: {
              options: [
                { value: 'none', label: t.noActionOption },
                { value: 'add', label: t.increaseAmountLabel },
                { value: 'remove', label: t.decreaseAmountLabel },
                { value: 'consumeOne', label: t.consumeOneLabel },
                { value: 'consumeAll', label: t.consumeAllLabel },
                { value: 'addToCart', label: t.addToShoppingListLabel },
              ],
              mode: 'dropdown',
            },
          },
        },
        { name: 'buttonsOnSecondLine', default: false, selector: { boolean: {} } },
        { name: 'displayAddBtn', default: true, selector: { boolean: {} } },
        { name: 'displayDecreaseBtn', default: true, selector: { boolean: {} } },
        { name: 'displayConsumeOneBtn', default: true, selector: { boolean: {} } },
        { name: 'displayConsumeAllBtn', default: true, selector: { boolean: {} } },
        { name: 'displayAddToCart', default: true, selector: { boolean: {} } },
        { name: 'displayTransferBtn', default: true, selector: { boolean: {} } },
        { name: 'displayAddProduct', default: true, selector: { boolean: {} } },
        { name: 'positionAddProductBtn', default: 'header', selector: { select: { options: [
          { value: 'header', label: t.addProductTitlePositionOption },
          { value: 'filters', label: t.addProductFiltersPositionOption },
          { value: 'listTop', label: t.addProductListTopPositionOption },
          { value: 'bottom', label: t.addProductListBottomPositionOption },
        ], mode: 'dropdown' } } },
      ],
    },
    {
      type: 'expandable',
      name: 'style',
      icon: 'mdi:format-size',
      label: t.configStyleCategoryLabel,
      schema: styleSchema,
    },
  ],
  computeLabel: (schema: { name: string }) => {
    const labels: Record<string, string> = {
      title: t.cardTitleLabel,
      entities: t.configEntitiesCategoryLabel,
      display_options: t.configDisplayCategoryLabel,
      organization: t.configOrganizationCategoryLabel,
      actions: t.configActionsCategoryLabel,
      stockEntity: t.stockEntityLabel,
      productEntity: t.productEntityLabel,
      locationEntity: t.locationEntityLabel,
      shoppingLocationEntity: t.shoppingLocationEntityLabel,
      productGroupEntity: t.productGroupEntityLabel,
      shoppingListsEntity: t.shoppingListsEntityLabel,
      shoppingListEntity: t.shoppingListEntityLabel,
      displayPicture: t.displayPicturesLabel,
      displayAddBtn: t.showAddButtonLabel,
      displayDecreaseBtn: t.showDecreaseButtonLabel,
      displayConsumeOneBtn: t.showConsumeOneButtonLabel,
      displayConsumeAllBtn: t.showConsumeAllButtonLabel,
      displayAddToCart: t.showAddToListButtonLabel,
      displayTransferBtn: t.showTransferButtonLabel,
      displayAddProduct: t.showAddProductButtonLabel,
      positionAddProductBtn: t.addProductButtonPositionLabel,
      filterBy: t.filterByLabel,
      groupBy: t.groupByLabel,
      displayGroupNames: t.displayGroupNamesLabel,
      showAllTab: t.showAllTabLabel,
      style: t.configStyleCategoryLabel,
      clickAction: t.clickActionLabel,
      longPressAction: t.longPressActionLabel,
      buttonsOnSecondLine: t.buttonsOnSecondLineLabel,
      addBtnAparance: `${t.showAddButtonLabel.replace(/^.*?\s/, '')} — ${t.buttonAppearanceLabel}`,
      addBtnVariant: `${t.showAddButtonLabel.replace(/^.*?\s/, '')} — ${t.buttonVariantLabel}`,
      decreaseBtnAparance: `${t.showDecreaseButtonLabel.replace(/^.*?\s/, '')} — ${t.buttonAppearanceLabel}`,
      decreaseBtnVariant: `${t.showDecreaseButtonLabel.replace(/^.*?\s/, '')} — ${t.buttonVariantLabel}`,
      consumeOneBtnAparance: `${t.consumeOneLabel} — ${t.buttonAppearanceLabel}`,
      consumeOneBtnVariant: `${t.consumeOneLabel} — ${t.buttonVariantLabel}`,
      consumeAllBtnAparance: `${t.consumeAllLabel} — ${t.buttonAppearanceLabel}`,
      consumeAllBtnVariant: `${t.consumeAllLabel} — ${t.buttonVariantLabel}`,
      shopBtnAparance: `${t.addToShoppingListLabel} — ${t.buttonAppearanceLabel}`,
      shopBtnVariant: `${t.addToShoppingListLabel} — ${t.buttonVariantLabel}`,
      transferBtnAparance: `${t.transferStockLabel} — ${t.buttonAppearanceLabel}`,
      transferBtnVariant: `${t.transferStockLabel} — ${t.buttonVariantLabel}`,
      addProductBtnAparance: `${t.addProductLabel} — ${t.buttonAppearanceLabel}`,
      addProductBtnVariant: `${t.addProductLabel} — ${t.buttonVariantLabel}`,
    };
    const name = schema.name.replace(/^style\./, '');
    return labels[name];
  },
  };
};

export const configFormSchema = getStockConfigFormSchema();

export const defaultEntities: StockCardEntities = {
  stockEntity: 'sensor.grocy_stock',
  productEntity: 'sensor.grocy_products',
  locationEntity: 'sensor.grocy_stock',
  shoppingLocationEntity: 'sensor.grocy_shopping_locations',
  productGroupEntity: 'sensor.grocy_product_groups',
  shoppingListsEntity: 'sensor.grocy_shopping_lists',
  shoppingListEntity: 'sensor.grocy_shopping_list',
};

export const stubConfig: GrocyStockCardConfig = {
  title: '',
  displayPicture: true,
  displayAddBtn: true,
  displayDecreaseBtn: true,
  displayConsumeOneBtn: true,
  displayConsumeAllBtn: true,
  displayAddToCart: true,
  displayTransferBtn: true,
  displayAddProduct: true,
  positionAddProductBtn: 'header',
  actions: {
    clickAction: 'none',
    longPressAction: 'none',
    buttonsOnSecondLine: false,
  },
  entities: defaultEntities,
  filterBy: '',
  groupBy: 'noGroup',
  displayGroupNames: true,
  showAllTab: true,
  style: {
    addBtnAparance: 'accent',
    addBtnVariant: 'brand',
    decreaseBtnAparance: 'accent',
    decreaseBtnVariant: 'brand',
    consumeOneBtnAparance: 'plain',
    consumeOneBtnVariant: 'success',
    consumeAllBtnAparance: 'plain',
    consumeAllBtnVariant: 'warning',
    shopBtnAparance: 'plain',
    shopBtnVariant: 'brand',
    transferBtnAparance: 'plain',
    transferBtnVariant: 'brand',
    addProductBtnAparance: 'plain',
    addProductBtnVariant: 'brand',
  },
};
