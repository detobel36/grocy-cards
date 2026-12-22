import { GrocyProduct } from '@/models/object-product';
import { GrocyStock } from '@/models/stock';
import { html, TemplateResult } from 'lit';
import { when } from 'lit/directives/when.js';

type LongPressState = {
  timer?: number;
  triggered: boolean;
  startX: number;
  startY: number;
};

const longPressStates = new WeakMap<HTMLElement, LongPressState>();

export function render(
  displayPicture: boolean,
  product: GrocyStock | GrocyProduct,
  clickAction?: (product: GrocyStock | GrocyProduct) => void,
  htmlBefore?: TemplateResult,
  htmlAfter?: TemplateResult,
  htmlDetails?: TemplateResult,
  longPressAction?: (product: GrocyStock | GrocyProduct) => void,
  htmlAfterBelow = false,
) {
  return html`<div
    class="row product-item ${htmlAfterBelow ? 'with-actions-below' : ''}"
    style="padding: 5px 0;justify-content: space-between;border-bottom: 1px solid var(--divider-color);
    cursor: ${clickAction || longPressAction ? 'pointer' : 'default'};"
    @pointerdown=${(event: PointerEvent) => {
      const row = event.currentTarget as HTMLElement;
      const target = event.target;
      if (
        !longPressAction ||
        !event.isPrimary ||
        event.button !== 0 ||
        (target instanceof Element &&
          target.closest('.quantity-editor, ha-button, ha-progress-button, button'))
      ) {
        return;
      }

      const state = longPressStates.get(row) ?? {
        triggered: false,
        startX: event.clientX,
        startY: event.clientY,
      };
      if (state.timer !== undefined) window.clearTimeout(state.timer);
      state.triggered = false;
      state.startX = event.clientX;
      state.startY = event.clientY;
      state.timer = window.setTimeout(() => {
        state.timer = undefined;
        state.triggered = true;
        longPressAction(product);
      }, 500);
      longPressStates.set(row, state);
    }}
    @pointermove=${(event: PointerEvent) => {
      const state = longPressStates.get(event.currentTarget as HTMLElement);
      if (!state || state.timer === undefined) return;
      if (
        Math.abs(event.clientX - state.startX) > 10 ||
        Math.abs(event.clientY - state.startY) > 10
      ) {
        window.clearTimeout(state.timer);
        state.timer = undefined;
      }
    }}
    @pointerup=${(event: PointerEvent) => {
      const state = longPressStates.get(event.currentTarget as HTMLElement);
      if (state?.timer !== undefined) {
        window.clearTimeout(state.timer);
        state.timer = undefined;
      }
    }}
    @pointerleave=${(event: PointerEvent) => {
      const state = longPressStates.get(event.currentTarget as HTMLElement);
      if (state?.timer !== undefined) {
        window.clearTimeout(state.timer);
        state.timer = undefined;
      }
    }}
    @pointercancel=${(event: PointerEvent) => {
      const state = longPressStates.get(event.currentTarget as HTMLElement);
      if (state?.timer !== undefined) {
        window.clearTimeout(state.timer);
        state.timer = undefined;
      }
    }}
    @contextmenu=${(event: Event) => {
      if (longPressAction) event.preventDefault();
    }}
    @click=${(event: MouseEvent) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('.quantity-editor, ha-button, ha-progress-button, button')
      ) {
        return;
      }
      const state = longPressStates.get(event.currentTarget as HTMLElement);
      if (state?.triggered && event.detail !== 0) {
        state.triggered = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      clickAction?.(product);
    }}>
    <div class="row product-info">
      ${htmlBefore}
      <div style="display: flex;flex-direction: column;margin-left: 5px;">
        <div style="display: inline-flex;align-items: center;gap: 5px;">
          ${when(displayPicture && !!product.picture_url, () => _renderPicture(product))}
          <div style="font-weight: 500;">${product.name}</div>
        </div>
        <div style="font-size: 0.9em;color: var(--secondary-text-color);">
          ${htmlDetails} ${product.product_group_id}
        </div>
      </div>
    </div>
    ${htmlAfter}
  </div>`;
}

function _renderPicture(product: GrocyStock | GrocyProduct) {
  if (!product.picture_url) return html``;
  return html` <img
    src="${product.picture_url}"
    alt="${product.name}"
    style="max-height: 40px;max-width: 40px;border-radius: var(--ha-border-radius-md);" />`;
}
