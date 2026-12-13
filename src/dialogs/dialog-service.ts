import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';

export type GrocyDialogRequest = {
  dialogTag: string;
  dialogImport: () => Promise<unknown>;
  dialogParams?: Record<string, unknown>;
  hass?: unknown;
};

type DialogElement = HTMLElement & {
  showDialog?: (params?: Record<string, unknown>) => Promise<void>;
  updateComplete?: Promise<unknown>;
  hass?: unknown;
};

type DialogEntry = {
  element: DialogElement;
};

@customElement('grocy-dialog-host')
export class GrocyDialogHost extends LitElement {
  static styles = css`
    :host {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 1000;
      pointer-events: none;
    }

    .dialog-stack {
      position: relative;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .dialog-stack > * {
      pointer-events: auto;
    }
  `;

  @state() private _entries: DialogEntry[] = [];

  public async open(request: GrocyDialogRequest): Promise<void> {
    await request.dialogImport();
    await customElements.whenDefined(request.dialogTag);

    const element = document.createElement(request.dialogTag) as DialogElement;

    if (request.hass !== undefined) {
      element.hass = request.hass;
    }

    element.addEventListener('dialog-closed', () => this._closeElement(element), { once: true });
    this._entries = [...this._entries, { element }];
    await this.updateComplete;

    const stack = this.renderRoot.querySelector('.dialog-stack') as HTMLElement | null;
    if (stack) {
      stack.appendChild(element);
    } else {
      this.renderRoot.appendChild(element);
    }

    await (element.updateComplete ?? Promise.resolve());
    await element.showDialog?.(request.dialogParams ?? {});
  }

  private _closeElement(element: DialogElement): void {
    element.remove();
    this._entries = this._entries.filter((entry) => entry.element !== element);
  }

  render() {
    return html`<div class="dialog-stack"></div>`;
  }
}

let globalDialogHost: GrocyDialogHost | null = null;

export async function openGrocyDialog(_host: HTMLElement | null, request: GrocyDialogRequest): Promise<void> {
  const dialogHost = globalDialogHost ?? (document.querySelector('grocy-dialog-host') as GrocyDialogHost | null);

  if (dialogHost) {
    globalDialogHost = dialogHost;
    await dialogHost.open(request);
    return;
  }

  const createdHost = document.createElement('grocy-dialog-host') as GrocyDialogHost;
  document.body.appendChild(createdHost);
  await createdHost.updateComplete;
  globalDialogHost = createdHost;
  await createdHost.open(request);
}
