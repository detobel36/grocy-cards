import { GrocyStock } from '@/models/stock';
import { isNoExpirationDate } from '@/utils/dates';
import { HomeAssistant } from 'custom-card-helpers';
import { html, TemplateResult } from 'lit';
import { render as renderProductItem } from '../product-item/product-item';

export function render(
  hass: HomeAssistant,
  displayPicture: boolean,
  stockElem: GrocyStock,
  htmlBefore?: TemplateResult,
  htmlAfter?: TemplateResult,
  amountOverride?: number,
  clickAction?: (stockElem: GrocyStock) => void,
  longPressAction?: (stockElem: GrocyStock) => void,
  buttonsOnSecondLine = false,
) {
  const amount = amountOverride ?? stockElem.available_amount;
  const bestBeforeDate =
    stockElem.best_before_date && !isNoExpirationDate(stockElem.best_before_date)
      ? renderDate(hass.locale.language, stockElem.best_before_date)
      : '';
  const htmlDetails = html`${amount}${bestBeforeDate ? html` - ${bestBeforeDate}` : ''}`;

  return renderProductItem(
    displayPicture,
    stockElem,
    clickAction ? (product) => clickAction(product as GrocyStock) : undefined,
    htmlBefore,
    htmlAfter,
    htmlDetails,
    longPressAction ? (product) => longPressAction(product as GrocyStock) : undefined,
    buttonsOnSecondLine,
  );
}

function renderDate(lang: string, strDate: string) {
  const date = new Date(strDate);
  return date.toLocaleDateString(lang, {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  });
}
