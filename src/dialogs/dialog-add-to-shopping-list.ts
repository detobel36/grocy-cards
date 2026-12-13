import { HomeAssistant } from 'custom-card-helpers';
import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

type ShoppingListOption = { id: number; name: string };

@customElement('dialog-add-to-shopping-list')
export class DialogAddToShoppingList extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _open = false;
  @state() private _lists: ShoppingListOption[] = [];
  @state() private _productName = '';
  @state() private _selectedListId: number | null = null;
  @state() private _adding = false;
  @state() private _error = '';

  private _onConfirm?: (listId: number) => Promise<void>;

  public async showDialog(params: {
    lists?: ShoppingListOption[];
    productName?: string;
    onConfirm?: (listId: number) => Promise<void>;
  } = {}): Promise<void> {
    this._lists = params.lists ?? [];
    this._productName = params.productName ?? '';
    this._selectedListId = this._lists[0]?.id ?? null;
    this._onConfirm = params.onConfirm;
    this._adding = false;
    this._error = '';
    this._open = true;
    await this.updateComplete;
  }

  render() {
    if (!this._open) return html``;
    const t = getTranslation(this.hass?.language);

    return html`
      <ha-dialog
        .hass=${this.hass}
        .open=${this._open}
        @closed=${this._handleClosed}
        hideActions
        .heading=${true}>
        <ha-dialog-header slot="heading">
          <span slot="title">${t.addToShoppingListTitle}</span>
        </ha-dialog-header>

        <div class="content">
          <p>
            ${t.chooseShoppingList}
            ${this._productName ? html`<strong>${this._productName}</strong>` : t.thisProductLabel}.
          </p>
          ${this._lists.map(
            (list) => html`
              <label class="list-option">
                <input
                  type="radio"
                  name="shopping-list"
                  .value=${String(list.id)}
                  .checked=${this._selectedListId === Number(list.id)}
                  .disabled=${this._adding}
                  @change=${() => (this._selectedListId = Number(list.id))}
                />
                <span>${list.name}</span>
              </label>
            `,
          )}
          ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : ''}
        </div>

        <div class="buttons">
          <ha-button
            appearance="plain"
            .disabled=${this._adding}
            @click=${this._close}>
            ${t.cancel}
          </ha-button>
          <ha-progress-button
            appearance="accent"
            .progress=${this._adding}
            .disabled=${this._selectedListId === null || this._adding}
            @click=${this._confirm}>
            ${this._adding ? t.loading : t.addLabel}
          </ha-progress-button>
        </div>
      </ha-dialog>
    `;
  }

  private _confirm = async (): Promise<void> => {
    const t = getTranslation(this.hass?.language);
    if (this._selectedListId === null || !this._onConfirm || this._adding) return;

    this._adding = true;
    this._error = '';
    try {
      await this._onConfirm(this._selectedListId);
      this._adding = false;
      this._close();
    } catch (error) {
      console.error('Unable to add product to Grocy shopping list', error);
      this._error =
        error instanceof Error ? error.message : t.shoppingListUpdateFailed;
    } finally {
      this._adding = false;
    }
  };

  private _handleClosed = (): void => {
    if (this._adding) {
      this._open = true;
      return;
    }
    this._close();
  };

  private _close = (): void => {
    if (!this._open || this._adding) return;
    this._open = false;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
  };

  static styles = css`
    .content {
      min-width: min(360px, 80vw);
      padding: 8px 0;
    }

    .list-option {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0;
      cursor: pointer;
    }

    .list-option input {
      accent-color: var(--primary-color);
    }

    .error {
      padding-top: 12px;
      color: var(--error-color, var(--error-text-color));
    }

    .buttons {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 0 0;
    }
  `;
}
