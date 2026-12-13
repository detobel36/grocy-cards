import { GrocyObjectLocation } from '@/models/object-location';
import { GrocyObjectProductGroup } from '@/models/object-product-group';
import { GrocyProduct } from '@/models/object-product';
import { getTranslation } from '@/utils/i18n';
import { HomeAssistant } from 'custom-card-helpers';
import { css, html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { openGrocyDialog } from './dialog-service';
import './product-create-form';

export type CreateProductDialogParams = {
  productGroups?: GrocyObjectProductGroup[];
  locations?: GrocyObjectLocation[];
  products?: GrocyProduct[];
  quantityUnits?: { id: number; name: string; name_plural?: string }[];
  shoppingLocations?: { id: number; name: string }[];
  defaultLocationId?: number;
  productEntity?: string;
  productDefaults?: Record<string, unknown>;
  onCreated?: () => void | Promise<void>;
};

export function openCreateProductDialog(
  host: HTMLElement,
  hass: HomeAssistant,
  params: CreateProductDialogParams = {},
): Promise<void> {
  return openGrocyDialog(host, {
    dialogTag: 'dialog-create-product',
    dialogImport: () => import('./dialog-create-product'),
    dialogParams: params as unknown as Record<string, unknown>,
    hass,
  });
}

@customElement('dialog-create-product')
export class DialogCreateProduct extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _open = false;
  @state() private _saving = false;
  @state() private _error = '';

  private _params: CreateProductDialogParams = {};

  public async showDialog(params: CreateProductDialogParams = {}): Promise<void> {
    this._params = params;
    this._open = true;
    this._saving = false;
    this._error = '';
    await this.updateComplete;
  }

  render() {
    if (!this._open) return html``;
    const t = getTranslation(this.hass?.language);

    return html`
      <ha-dialog .hass=${this.hass} .open=${this._open} @closed=${this._close} hideActions .heading=${true}>
        <ha-dialog-header slot="heading">
          <ha-icon-button slot="navigationIcon" .label=${t.close} @click=${this._close}>
            <ha-icon icon="mdi:arrow-left"></ha-icon>
          </ha-icon-button>
          <span slot="title">${t.createProduct}</span>
        </ha-dialog-header>

        <grocy-product-create-form
          .params=${this._params}
          .language=${this.hass?.language ?? 'en'}
          .saving=${this._saving}
          @product-form-submit=${this._submit}
          @product-form-cancel=${this._close}
        ></grocy-product-create-form>
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : ''}
      </ha-dialog>
    `;
  }

  private _submit = async (
    event: CustomEvent<{ data: Record<string, unknown> }>,
  ): Promise<void> => {
    if (this._saving) return;
    const data = event.detail.data;

    this._saving = true;
    this._error = '';
    try {
      await this.hass.callService('grocy', 'add_generic', {
        entity_type: 'products',
        data,
      });

      if (this._params.productEntity) {
        try {
          await this.hass.callService('homeassistant', 'update_entity', {
            entity_id: this._params.productEntity,
          });
        } catch (error) {
          console.warn('Product created, but refreshing the product entity failed.', error);
        }
      }

      try {
        await this._params.onCreated?.();
      } catch (error) {
        console.warn('Product created, but the after-create callback failed.', error);
      }
      this._close();
    } catch (error) {
      console.error('Unable to create Grocy product', error);
      this._error =
        error instanceof Error ? error.message : getTranslation(this.hass?.language).productCreateFailed;
    } finally {
      this._saving = false;
    }
  };

  private _close = (): void => {
    if (!this._open) return;
    this._open = false;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
  };

  static styles = css`
    .error {
      color: var(--error-color, var(--error-state-color));
    }
  `;
}
