import { GrocyProduct } from '@/models/object-product';
import { getTranslation } from '@/utils/i18n';
import { HomeAssistant } from 'custom-card-helpers';
import { html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { DialogSelectProductStyles } from './dialog-select-product.style';

type SelectProductParams = {
  products?: GrocyProduct[];
  onConfirm?: (product: GrocyProduct) => Promise<void>;
  onCreateProduct?: (
    name: string,
    onCreated: (product: GrocyProduct) => void | Promise<void>,
  ) => Promise<void>;
};

@customElement('dialog-select-product')
export class DialogSelectProduct extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ type: Boolean }) public _open = false;
  @state() private _products: GrocyProduct[] = [];
  @state() private _loading = false;
  @state() private _selectedProduct: GrocyProduct | null = null;
  @state() private _adding = false;
  @state() private _error = '';
  @state() private _searchTerm = '';
  @state() private _creating = false;

  private _onConfirm?: (product: GrocyProduct) => Promise<void>;
  private _onCreateProduct?: SelectProductParams['onCreateProduct'];

  public async showDialog(
    params: SelectProductParams = {},
  ): Promise<void> {
    this._open = true;
    this._onConfirm = params.onConfirm;
    this._onCreateProduct = params.onCreateProduct;
    this._products = params.products ?? [];
    this._selectedProduct = null;
    this._loading = false;
    this._error = '';
    this._searchTerm = '';
    this._creating = false;
    await this.updateComplete;
    requestAnimationFrame(() => {
      this.shadowRoot?.querySelector<HTMLInputElement>('.search-input')?.focus({ preventScroll: true });
    });
  }

  _getProducts(): GrocyProduct[] {
    const searchTerm = this._searchTerm.trim().toLocaleLowerCase();
    return this._products.filter((product) =>
      product.name?.toLocaleLowerCase().includes(searchTerm),
    );
  }

  render() {
    if (!this._open) return html``;
    const t = getTranslation(this.hass?.language ?? 'en');
    const products = this._getProducts();
    const searchTerm = this._searchTerm.trim();

    return html`
      <ha-dialog .hass=${this.hass} .open=${this._open} @closed=${this._close} hideActions .heading=${true}>
        <ha-dialog-header slot="heading">
          <ha-icon-button slot="navigationIcon" .label=${t.close} @click=${this._close}>
            <ha-icon icon="mdi:arrow-left"></ha-icon>
          </ha-icon-button>
          <span slot="title">${t.addProduct}</span>
        </ha-dialog-header>

        <div class="content">
          <div class="search-header">
            <ha-icon class="search-icon" icon="mdi:magnify"></ha-icon>
            <input
              class="search-input"
              type="search"
              autocomplete="off"
              .value=${this._searchTerm}
              placeholder=${t.searchProduct}
              aria-label=${t.searchProduct}
              ?disabled=${this._adding || this._creating}
              @input=${(event: Event) => {
                this._searchTerm = (event.target as HTMLInputElement).value;
                this._selectedProduct = null;
              }}
            />
            ${this._searchTerm
              ? html`
                  <button
                    class="clear-search"
                    type="button"
                    aria-label=${t.clearSearch}
                    ?disabled=${this._adding || this._creating}
                    @click=${() => {
                      this._searchTerm = '';
                      this._selectedProduct = null;
                    }}>
                    <ha-icon icon="mdi:close"></ha-icon>
                  </button>
                `
              : ''}
          </div>

          <div class="product-options" role="listbox" aria-label=${t.searchProduct}>
            ${this._loading
              ? html`<div class="no-results">${t.loading}</div>`
              : products.length > 0
                ? repeat(
                    products,
                    (product) => product.id,
                    (product) => html`
                      <button
                        class="product-row"
                        type="button"
                        role="option"
                        aria-selected=${this._selectedProduct?.id === product.id}
                        ?disabled=${this._adding || this._creating}
                        @click=${() => this._selectProduct(product)}>
                        ${product.picture_url
                          ? html`<img class="product-image" src=${product.picture_url} alt="" />`
                          : html`<span class="product-icon">
                              <ha-icon icon="mdi:package-variant-closed"></ha-icon>
                            </span>`}
                        <span class="product-name">${product.name}</span>
                        ${this._selectedProduct?.id === product.id
                          ? html`<ha-icon class="product-check" icon="mdi:check"></ha-icon>`
                          : ''}
                      </button>
                    `,
                  )
                : html`
                    <div class="no-results">
                      ${searchTerm ? t.noMatchingProducts : t.noProductsAvailable}
                    </div>
                    ${searchTerm && this._onCreateProduct
                      ? html`
                          <div class="create-actions">
                            <ha-button
                              appearance="accent"
                              variant="brand"
                              .disabled=${this._adding || this._creating}
                              @click=${this._createProduct}>
                              ${this._creating ? t.loading : `${t.createProduct} « ${searchTerm} »`}
                            </ha-button>
                          </div>
                        `
                      : ''}
                  `}
          </div>
          ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : ''}
        </div>

        <div class="buttons">
          <ha-button appearance="plain" .disabled=${this._adding || this._creating} @click=${this._close}>
            ${t.cancel}
          </ha-button>
          <ha-button
            appearance="accent"
            variant="brand"
            .disabled=${!this._selectedProduct || this._adding || this._creating}
            @click=${this._confirmSelection}>
            ${this._adding ? t.loading : t.addProduct}
          </ha-button>
        </div>
      </ha-dialog>
    `;
  }

  private _selectProduct = (product: GrocyProduct) => {
    this._selectedProduct = product;
  };

  private _createProduct = async (): Promise<void> => {
    const t = getTranslation(this.hass?.language);
    const name = this._searchTerm.trim();
    if (!name || !this._onCreateProduct || this._creating) return;

    this._creating = true;
    this._error = '';
    try {
      await this._onCreateProduct(name, async (product) => {
        this._products = [...this._products.filter((item) => item.id !== product.id), product];
        this._selectedProduct = product;
        await this._confirmSelection();
      });
    } catch (error) {
      console.error('Unable to create Grocy product', error);
      this._error = error instanceof Error ? error.message : t.productCreateFailed;
    } finally {
      this._creating = false;
    }
  };

  private _confirmSelection = async () => {
    const t = getTranslation(this.hass?.language);
    if (!this._selectedProduct || !this._onConfirm) {
      return;
    }

    this._adding = true;
    this._error = '';
    try {
      await this._onConfirm(this._selectedProduct);
      this._close();
    } catch (error) {
      console.error('Unable to add Grocy product to stock', error);
      this._error = t.stockActionFailed;
    } finally {
      this._adding = false;
    }
  };

  private _close = () => {
    if (!this._open) {
      return;
    }

    this._open = false;
    this._onCreateProduct = undefined;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
  };

  static styles = DialogSelectProductStyles;
}
