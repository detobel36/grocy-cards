import { css } from 'lit';

export const GrocyStockCardStyles = css`
  .content {
    padding: 0 16px 8px;
  }

  .row {
    display: flex;
    align-items: center;
  }

  .product-item.with-actions-below {
    flex-direction: column;
    align-items: stretch;
  }

  .product-item.with-actions-below > .product-info {
    width: 100%;
  }

  .product-item.with-actions-below > .quantity-editor {
    justify-content: flex-end;
    flex-wrap: wrap;
    margin-top: 6px;
  }

div.product-actions.header {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  gap: 8px;
  margin: var(--ha-space-3) var(--ha-space-4) var(--ha-space-4);
  padding-top: 5px;
}

.product-actions.bottom {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.product-actions.listTop {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0;
}

.product-actions.filters {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin: 8px 0;
}

  .location-tabs {
    display: flex;
    gap: 4px;
    overflow-x: auto;
    margin: 0 -4px 12px;
    border-bottom: 1px solid var(--divider-color);
  }

  .location-tab {
    flex: 0 0 auto;
    padding: 8px 12px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    font: inherit;
  }

  .location-tab[aria-selected='true'] {
    border-bottom-color: var(--primary-color);
    color: var(--primary-color);
    font-weight: 500;
  }

  .stock-group-title {
    margin: 16px 0 8px;
    color: var(--primary-text-color);
    font-size: 1rem;
    font-weight: 500;
  }

  .quantity-editor {
    display: flex;
    align-items: center;
    gap: 4px;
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

  .field-hint {
    color: var(--secondary-text-color);
    font-size: 0.85em;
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
