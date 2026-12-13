import { css } from 'lit';

export const DialogSelectProductStyles = css`
  ha-dialog {
    --mdc-dialog-min-width: 400px;
    --mdc-dialog-max-width: 600px;
    --mdc-dialog-max-width: min(600px, 95vw);
    --justify-action-buttons: space-between;
    --dialog-container-padding: var(--safe-area-inset-top, 0) var(--safe-area-inset-right, 0)
      var(--safe-area-inset-bottom, 0) var(--safe-area-inset-left, 0);
    --dialog-surface-padding: 0px;
    --dialog-content-padding: 0px;
  }
  /* make dialog fullscreen on small screens */
  @media all and (max-width: 450px), all and (max-height: 500px) {
    ha-dialog {
      --mdc-dialog-min-width: 100vw;
      --mdc-dialog-max-width: 100vw;
      --mdc-dialog-min-height: 100vh;
      --mdc-dialog-min-height: 100svh;
      --mdc-dialog-max-height: 100vh;
      --mdc-dialog-max-height: 100svh;
      --dialog-container-padding: 0px;
      --dialog-surface-padding: var(--safe-area-inset-top, 0) var(--safe-area-inset-right, 0)
        var(--safe-area-inset-bottom, 0) var(--safe-area-inset-left, 0);
      --vertical-align-dialog: flex-end;
      --ha-dialog-border-radius: var(--ha-border-radius-square);
    }
  }

  @media all and (min-width: 600px) and (min-height: 501px) {
    ha-dialog {
      --mdc-dialog-min-width: 580px;
      --mdc-dialog-max-width: 580px;
      --dialog-surface-margin-top: 40px;
      --mdc-dialog-max-height: calc(100% - 72px);
    }
    ha-dialog {
      --vertical-align-dialog: flex-start;
    }
    :host([large]) ha-dialog {
      --mdc-dialog-min-width: 90vw;
      --mdc-dialog-max-width: 90vw;
    }
  }

  .buttons {
    box-sizing: border-box;
    display: flex;
    padding: 16px 24px;
    justify-content: flex-end;
    gap: 12px;
    border-top: 1px solid var(--divider-color);
    position: sticky;
    bottom: 0px;
    background: var(--card-background-color);
  }

  .content {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .search-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--divider-color);
  }

  .search-icon {
    color: var(--secondary-text-color);
    flex: 0 0 auto;
  }

  .search-input {
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    width: 100%;
    padding: 8px 0;
    border: 0;
    outline: none;
    color: var(--primary-text-color);
    background: transparent;
    font: inherit;
  }

  .search-input::placeholder {
    color: var(--secondary-text-color);
  }

  .clear-search {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    border: 0;
    color: var(--secondary-text-color);
    background: transparent;
    cursor: pointer;
  }

  .product-options {
    display: flex;
    flex-direction: column;
    min-height: 100px;
    max-height: min(60vh, 480px);
    overflow-y: auto;
    padding: 6px 0;
  }

  .product-row {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 64px;
    padding: 8px 16px;
    border: 0;
    color: var(--primary-text-color);
    background: transparent;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .product-row:hover,
  .product-row:focus-visible,
  .product-row[aria-selected='true'] {
    background: var(--primary-background-color);
    outline: none;
  }

  .product-row:disabled {
    cursor: default;
    opacity: 0.6;
  }

  .product-image,
  .product-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex: 0 0 40px;
    border-radius: 50%;
    color: var(--secondary-text-color);
    background: var(--secondary-background-color);
  }

  .product-image {
    object-fit: cover;
  }

  .product-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .product-check {
    color: var(--primary-color);
  }

  .no-results {
    padding: 24px 16px;
    color: var(--secondary-text-color);
    text-align: center;
  }

  .create-actions {
    display: flex;
    justify-content: center;
    padding: 0 16px 16px;
  }

  .error {
    padding: 8px 16px;
    color: var(--error-color, #db4437);
  }

  .row {
    display: flex;
    align-items: center;
  }
`;
