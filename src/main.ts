import * as GrocyStockCard from './cards/stock/grocy-stock-card';
import * as GrocyShoppingListCard from './cards/shopping-list/grocy-shopping-list-card';
import * as GrocyWeekPlanner from './cards/week-planner/grocy-week-planner';
import * as DialogSelectProduct from './dialogs/dialog-select-product';
import * as DialogCreateProduct from './dialogs/dialog-create-product';

const customCards = ((window as any).customCards = (window as any).customCards || []) as Array<{
  type?: string;
  [key: string]: any;
}>;
if (!customCards.some((card) => card.type === 'grocy-shopping-list-card')) {
  customCards.push({
    description: 'Manage the Grocy shopping list',
    name: 'Shopping list',
    preview: true,
    type: 'grocy-shopping-list-card',
  });
}

export {
  GrocyStockCard,
  GrocyShoppingListCard,
  GrocyWeekPlanner,
  DialogSelectProduct,
  DialogCreateProduct,
};
