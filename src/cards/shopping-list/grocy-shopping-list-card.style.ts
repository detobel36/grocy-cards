import { css } from 'lit';

export const GrocyShoppingListCardStyles = css`
  .content {
    padding: 0 16px 12px;
  }

  .store-tabs {
    display: flex;
    gap: 4px;
    overflow-x: auto;
    margin: 0 -4px 12px;
    border-bottom: 1px solid var(--divider-color);
  }

  .store-tab {
    flex: 0 0 auto;
    padding: 8px 12px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    font: inherit;
  }

  .store-tab[aria-selected='true'] {
    border-bottom-color: var(--primary-color);
    color: var(--primary-color);
    font-weight: 500;
  }

  .category {
    margin: 12px 0 4px;
    color: var(--secondary-text-color);
    font-size: 0.9em;
    font-weight: 500;
  }

  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    border-bottom: 1px solid var(--divider-color);
    cursor: pointer;
  }

  .item-no-action {
    cursor: default;
  }

  .item-picture {
    width: 40px;
    height: 40px;
    flex: 0 0 40px;
    object-fit: cover;
    border-radius: 4px;
  }

  .item-info {
    flex: 1;
    min-width: 0;
    padding: 8px 0;
  }

  .item-name {
    overflow-wrap: anywhere;
  }

  .completed-item .item-name {
    color: var(--secondary-text-color);
    text-decoration: line-through;
  }

  .item-note {
    margin-top: 2px;
    color: var(--secondary-text-color);
    font-size: 0.88em;
    overflow-wrap: anywhere;
  }

  .item-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .product-actions {
    display: flex;
    justify-content: flex-end;
    margin: 8px 0;
  }

  .product-actions.top,
  .product-actions.bottom {
    justify-content: center;
  }

  .product-actions.header {
    position: absolute;
    top: 0;
    right: 0;
    margin: var(--ha-space-3) var(--ha-space-4) var(--ha-space-4);
    padding-top: 5px;
  }

  .history-toggle {
    display: flex;
    justify-content: center;
    margin-top: 12px;
  }

  .history-title {
    margin: 16px 0 4px;
    font-weight: 500;
  }

  .history-item .item-name {
    color: var(--secondary-text-color);
  }

  .message {
    padding: 12px 0;
    color: var(--secondary-text-color);
  }

  .edit-form {
    display: grid;
    gap: 12px;
    min-width: min(320px, 75vw);
    padding: 12px 0;
  }

  .edit-form label {
    display: grid;
    gap: 4px;
  }

  .edit-form input,
  .edit-form select,
  .edit-form textarea {
    box-sizing: border-box;
    width: 100%;
    padding: 10px;
    border: 1px solid var(--outline-color, var(--divider-color));
    border-radius: 4px;
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font: inherit;
  }

  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding-top: 12px;
  }
`;
