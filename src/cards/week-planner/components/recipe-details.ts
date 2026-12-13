import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

type RecipeDetailsDialogParams = {
  recipe?: any;
  lang?: string;
};

@customElement('grocy-recipe-details')
export class GrocyRecipeDetails extends LitElement {
  @state() private _open = false;
  @state() private _recipe: any;
  @state() private _lang = 'en';

  static styles = css`
    :host {
      display: block;
      color: var(--primary-text-color, #212121);
    }

    .content {
      min-width: min(480px, calc(100vw - 64px));
      max-width: min(720px, calc(100vw - 64px));
      max-height: 65vh;
      overflow: auto;
      padding: 8px 24px 16px;
    }

    .description {
      overflow-wrap: anywhere;
      line-height: 1.55;
    }

    .description.plain {
      white-space: pre-wrap;
    }

    .description h1,
    .description h2,
    .description h3,
    .description h4,
    .description h5,
    .description h6 {
      line-height: 1.25;
    }

    .empty {
      color: var(--secondary-text-color);
      font-style: italic;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      border-top: 1px solid var(--divider-color);
    }
  `;

  public async showDialog(params: RecipeDetailsDialogParams = {}): Promise<void> {
    this._recipe = params.recipe || {};
    this._lang = params.lang || 'en';
    this._open = true;
    await this.updateComplete;
  }

  private _close() {
    this._open = false;
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true }));
  }

  private _openInGrocy() {
    const url = this._recipe?.url;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  }

  private _sanitizeDescription(source: string): { html: string; plain: boolean } {
    const parsed = new DOMParser().parseFromString(source, 'text/html');
    const allowedTags = new Set([
      'a',
      'b',
      'blockquote',
      'br',
      'code',
      'div',
      'em',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'hr',
      'i',
      'li',
      'ol',
      'p',
      'pre',
      's',
      'small',
      'span',
      'strong',
      'sub',
      'sup',
      'table',
      'tbody',
      'td',
      'th',
      'thead',
      'tr',
      'u',
      'ul',
    ]);
    const blockedTags = new Set([
      'audio',
      'button',
      'canvas',
      'embed',
      'form',
      'iframe',
      'input',
      'math',
      'meta',
      'noscript',
      'object',
      'script',
      'select',
      'style',
      'svg',
      'textarea',
      'video',
    ]);

    const sanitizeChildren = (sourceNode: Node, targetNode: Node) => {
      for (const child of Array.from(sourceNode.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          targetNode.appendChild(parsed.createTextNode(child.textContent || ''));
          continue;
        }
        if (!(child instanceof Element)) continue;

        const tag = child.tagName.toLowerCase();
        if (blockedTags.has(tag)) continue;
        if (!allowedTags.has(tag)) {
          sanitizeChildren(child, targetNode);
          continue;
        }

        const safeElement = parsed.createElement(tag);
        if (tag === 'a') {
          const href = child.getAttribute('href')?.trim();
          if (href) {
            try {
              const url = new URL(href, window.location.href);
              if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
                safeElement.setAttribute('href', url.href);
                safeElement.setAttribute('target', '_blank');
                safeElement.setAttribute('rel', 'noopener noreferrer');
              }
            } catch {
              // Ignore malformed links while preserving their text.
            }
          }
        }
        sanitizeChildren(child, safeElement);
        targetNode.appendChild(safeElement);
      }
    };

    const safeBody = parsed.createElement('div');
    sanitizeChildren(parsed.body, safeBody);
    return {
      html: safeBody.innerHTML,
      plain: !Array.from(safeBody.childNodes).some((node) => node.nodeType === Node.ELEMENT_NODE),
    };
  }

  render(): TemplateResult {
    if (!this._open) return html``;

    const t = getTranslation(this._lang);
    const description = typeof this._recipe?.description === 'string' ? this._recipe.description.trim() : '';
    const safeDescription = description ? this._sanitizeDescription(description) : undefined;

    return html`
      <ha-dialog .hass=${(this as any).hass} .open=${this._open} @closed=${this._close} hideActions .heading=${true}>
        <ha-dialog-header slot="heading">
          <ha-icon-button slot="navigationIcon" label=${t.close} @click=${this._close}>
            <ha-icon icon="mdi:close"></ha-icon>
          </ha-icon-button>
          <span slot="title">${this._recipe?.name || t.recipe}</span>
        </ha-dialog-header>

        <div class="content">
          ${safeDescription
            ? html`<div class="description ${safeDescription.plain ? 'plain' : ''}">${unsafeHTML(safeDescription.html)}</div>`
            : html`<div class="empty">${t.noRecipeDescription}</div>`}
        </div>

        <div class="actions">
          <ha-button appearance="plain" @click=${this._close}>${t.close}</ha-button>
          <ha-button
            appearance="accent"
            ?disabled=${!this._recipe?.url}
            @click=${this._openInGrocy}>
            <ha-icon icon="mdi:open-in-new" slot="start"></ha-icon>
            ${t.openInGrocy}
          </ha-button>
        </div>
      </ha-dialog>
    `;
  }
}
