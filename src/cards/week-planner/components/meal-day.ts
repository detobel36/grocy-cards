import { css, html, LitElement, nothing, TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { getTranslation } from '@/utils/i18n';

type MealLongPressState = {
  timer?: number;
  triggered: boolean;
  startX: number;
  startY: number;
};

const mealLongPressStates = new WeakMap<HTMLElement, MealLongPressState>();

@customElement('grocy-meal-day')
export class GrocyMealDay extends LitElement {
  @property({ type: String }) dayName = '';
  @property({ type: String }) dateStr = '';
  @property({ type: Array }) meals: any[] = [];
  @property({ type: Array }) sections: any[] = [];
  @property({ type: String }) day = '';
  @property({ type: Boolean }) isToday = false;
  @property({ type: Boolean }) isPast = false;
  @property({ type: String }) lang = 'en';
  @property({ type: Boolean }) showPortions = true;
  @property({ type: Boolean }) showSections = true;
  @property({ type: Boolean }) showRecipes = true;
  @property({ type: Boolean }) showProducts = true;
  @property({ type: Boolean }) showNotes = true;
  @property({ type: String }) clickAction = 'none';
  @property({ type: String }) longPressAction = 'none';
  @property({ type: Boolean }) showEditButton = true;
  @property({ type: Boolean }) showNoteButton = true;
  @property({ type: Boolean }) showRecipeButton = true;
  @property({ type: Boolean }) showDeleteButton = true;
  @property({ type: Boolean }) showConsumeButton = true;
  @property({ type: Object }) pendingMealActions: Record<number, string> = {};
  @property({ type: String }) editButtonDisplay = 'icon_text';
  @property({ type: String }) noteButtonDisplay = 'icon';
  @property({ type: String }) recipeButtonDisplay = 'icon_text';
  @property({ type: String }) deleteButtonDisplay = 'icon_text';
  @property({ type: String }) consumeButtonDisplay = 'icon_text';
  @property({ type: String }) updateBtnAparance = 'accent';
  @property({ type: String }) updateBtnVariant = 'brand';
  @property({ type: String }) noteBtnAparance = 'plain';
  @property({ type: String }) noteBtnVariant = 'brand';
  @property({ type: String }) recipeBtnAparance = 'plain';
  @property({ type: String }) recipeBtnVariant = 'brand';
  @property({ type: String }) deleteBtnAparance = 'plain';
  @property({ type: String }) deleteBtnVariant = 'danger';
  @property({ type: String }) consumeBtnAparance = 'plain';
  @property({ type: String }) consumeBtnVariant = 'success';

  static styles = css`
    :host {
      display: block;
    }

    .day-row {
      background: var(--card-background-color, #ffffff);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition:
        transform 0.2s ease,
        box-shadow 0.2s ease;
    }

    .day-row:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 8px var(--divider-color, rgba(0, 0, 0, 0.05));
    }

    .day-row.today {
      border: 2px solid var(--primary-color, #03a9f4);
      background: var(--primary-background-color, rgba(3, 169, 244, 0.05));
    }

    .day-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px dashed var(--divider-color, rgba(0, 0, 0, 0.12));
      padding-bottom: 6px;
    }

    .day-name {
      font-size: 1.1em;
      font-weight: bold;
      color: var(--primary-text-color);
    }

    .day-date {
      font-size: 0.9em;
      color: var(--secondary-text-color, #727272);
    }

    .meals-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meal-item {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.05));
    }

    .meal-item.has-item-action {
      cursor: pointer;
    }

    .meal-item:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .meal-image {
      width: 70px;
      height: 70px;
      border-radius: 6px;
      object-fit: cover;
      background: var(--divider-color, rgba(0, 0, 0, 0.05));
      flex-shrink: 0;
    }

    .meal-details {
      flex-grow: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .meal-section {
      font-size: 0.8em;
      font-weight: bold;
      text-transform: uppercase;
      color: var(--primary-color);
    }

    .meal-name {
      font-size: 1.05em;
      font-weight: 500;
      color: var(--primary-text-color);
    }

    .meal-name.meal-note-entry {
      color: var(--secondary-text-color);
      font-style: italic;
    }

    .meal-name.done {
      text-decoration: line-through;
      color: var(--secondary-text-color);
    }

    .meal-servings {
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }

    .meal-note {
      font-size: 0.85em;
      color: var(--secondary-text-color);
      font-style: italic;
      background: var(--divider-color, rgba(0, 0, 0, 0.03));
      padding: 4px 8px;
      border-radius: 4px;
      margin-top: 4px;
    }

    .no-meal {
      font-size: 0.95em;
      color: var(--secondary-text-color);
      font-style: italic;
      padding: 8px 0;
    }

    .actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      margin-top: 8px;
      flex-wrap: wrap;
      align-items: center;
    }

    ha-button {
      --mdc-theme-primary: var(--primary-color);
    }

    ha-button.icon-only::part(button) {
      width: 40px;
      min-width: 40px;
      padding-inline: 0;
      justify-content: center;
    }

    ha-button.icon-only::part(label) {
      display: none;
    }

    ha-button.icon-only ha-icon[slot='start'] {
      margin: 0 !important;
    }

    ha-button.icon-only::part(start) {
      margin-inline: 0;
    }

  `;

  private _onEdit(meal: any) {
    this.dispatchEvent(
      new CustomEvent('edit-click', {
        detail: { meal },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onViewRecipe(meal: any) {
    this.dispatchEvent(
      new CustomEvent('recipe-click', {
        detail: { meal },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onEditNote(meal: any) {
    this.dispatchEvent(
      new CustomEvent('note-click', {
        detail: { meal },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onDelete(meal: any) {
    this.dispatchEvent(
      new CustomEvent('delete-click', {
        detail: { meal },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onConsume(meal: any) {
    this.dispatchEvent(
      new CustomEvent('consume-click', {
        detail: { meal },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _isMealActionTarget(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      !!target.closest('.actions, ha-button, button')
    );
  }

  private _startMealLongPress(meal: any, event: PointerEvent): void {
    const action = this.longPressAction;
    if (
      !this._canRunMealItemAction(meal, action) ||
      !event.isPrimary ||
      event.button !== 0 ||
      this._isMealActionTarget(event.target)
    ) {
      return;
    }

    const row = event.currentTarget as HTMLElement;
    const state = mealLongPressStates.get(row) ?? {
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
      this._runMealItemAction(meal, action);
    }, 500);
    mealLongPressStates.set(row, state);
  }

  private _moveMealLongPress(event: PointerEvent): void {
    const state = mealLongPressStates.get(event.currentTarget as HTMLElement);
    if (!state || state.timer === undefined) return;
    if (
      Math.abs(event.clientX - state.startX) > 10 ||
      Math.abs(event.clientY - state.startY) > 10
    ) {
      window.clearTimeout(state.timer);
      state.timer = undefined;
    }
  }

  private _cancelMealLongPress(event: PointerEvent): void {
    const state = mealLongPressStates.get(event.currentTarget as HTMLElement);
    if (state?.timer !== undefined) {
      window.clearTimeout(state.timer);
      state.timer = undefined;
    }
  }

  private _handleMealItemClick(meal: any, event: MouseEvent): void {
    if (this._isMealActionTarget(event.target)) return;
    const state = mealLongPressStates.get(event.currentTarget as HTMLElement);
    if (state?.triggered && event.detail !== 0) {
      state.triggered = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this._runMealItemAction(meal, this.clickAction);
  }

  private _runMealItemAction(meal: any, action: string): void {
    if (!this._canRunMealItemAction(meal, action)) return;
    switch (action) {
      case 'edit':
        this._onEdit(meal);
        break;
      case 'note':
        this._onEditNote(meal);
        break;
      case 'delete':
        this._onDelete(meal);
        break;
      case 'consume':
        if (this._getMealType(meal) !== 'note') this._onConsume(meal);
        break;
    }
  }

  private _canRunMealItemAction(meal: any, action: string): boolean {
    if (action === 'none' || (this.isPast && (action === 'edit' || action === 'note'))) {
      return false;
    }
    if (meal.id == null) return action === 'edit' || action === 'note';
    if (action === 'consume' && this._getMealType(meal) === 'note') return false;
    return action === 'edit' || action === 'note' || action === 'delete' || action === 'consume';
  }

  private _renderButtonContent(display: string, icon: string, text: string): TemplateResult {
    return html`
      ${display !== 'text' ? html`<ha-icon icon="${icon}" slot="start"></ha-icon>` : ''}
      ${display !== 'icon' ? text : nothing}
    `;
  }

  private _getMealType(meal: any): string {
    if (meal.type) return meal.type;
    if (meal.recipe) return 'recipe';
    if (meal.product) return 'product';
    if (meal.note) return 'note';
    return 'recipe';
  }

  private _getMealName(meal: any, mealType: string, unknownRecipe: string, unknownProduct: string): string {
    if (mealType === 'product') {
      return meal.product?.name || meal.product_name || (meal.product_id ? `${unknownProduct} (#${meal.product_id})` : unknownProduct);
    }
    if (mealType === 'note') return meal.note || '';
    return meal.recipe?.name || meal.recipe_name || unknownRecipe;
  }

  render(): TemplateResult {
    const t = getTranslation(this.lang);
    const visibleMeals = this.meals.filter((meal) => {
      const mealType = this._getMealType(meal);
      if (mealType === 'product') return this.showProducts;
      if (mealType === 'note') return this.showNotes;
      return this.showRecipes;
    });
    const sections =
      this.sections.length > 0
        ? this.sections
        : this.meals.length > 0
          ? this.meals.map((meal) => meal.section || { id: meal.section_id || 1, name: '' })
          : [{ id: 1, name: '' }];
    const mealSlots = sections.map((section) => ({
      section,
      meal: visibleMeals.find(
        (meal) => String(meal.section_id ?? meal.section?.id ?? 1) === String(section.id),
      ),
    }));

    return html`
      <div class="day-row ${this.isToday ? 'today' : ''}">
        <div class="day-header">
          <span class="day-name">${this.dayName}</span>
          <span class="day-date">${this.dateStr}</span>
        </div>

        <div class="meals-container">
          ${mealSlots.length === 0
            ? html`<div class="no-meal">${t.noMeal}</div>`
            : mealSlots.map(
                ({ section, meal }) => {
                  const slotMeal = meal || {
                    day: this.day,
                    section_id: section.id,
                    section,
                  };
                   if (!meal) {
                    return html`
                      <div
                        class="meal-item ${this._canRunMealItemAction(slotMeal, this.clickAction) || this._canRunMealItemAction(slotMeal, this.longPressAction) ? 'has-item-action' : ''}"
                        @pointerdown="${(event: PointerEvent) => this._startMealLongPress(slotMeal, event)}"
                        @pointermove="${this._moveMealLongPress}"
                        @pointerup="${this._cancelMealLongPress}"
                        @pointerleave="${this._cancelMealLongPress}"
                        @pointercancel="${this._cancelMealLongPress}"
                        @contextmenu="${(event: Event) => {
                          if (this._canRunMealItemAction(slotMeal, this.longPressAction)) {
                            event.preventDefault();
                          }
                        }}"
                        @click="${(event: MouseEvent) => this._handleMealItemClick(slotMeal, event)}">
                        <div class="meal-details">
                          ${this.showSections && section.name
                            ? html`<span class="meal-section">${section.name}</span>`
                            : ''}
                          <span class="no-meal">${t.noMeal}</span>
                          ${this.showEditButton || this.showNoteButton
                            ? html`
                                <div class="actions">
                                  ${this.showEditButton
                                    ? html`
                                        <ha-button
                                          class="${this.editButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          raised
                                          appearance="${this.updateBtnAparance}"
                                          variant="${this.updateBtnVariant}"
                                          ?disabled="${this.isPast}"
                                          aria-label="${t.edit}"
                                          @click="${() => this._onEdit(slotMeal)}">
                                          ${this._renderButtonContent(this.editButtonDisplay, 'mdi:pencil', t.edit)}
                                        </ha-button>
                                      `
                                    : ''}
                                  ${this.showNoteButton
                                    ? html`
                                        <ha-button
                                          class="note-action ${this.noteButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          appearance="${this.noteBtnAparance}"
                                          variant="${this.noteBtnVariant}"
                                          ?disabled="${this.isPast}"
                                          aria-label="${t.addOrEditNote}"
                                          title="${t.addOrEditNote}"
                                          @click="${() => this._onEditNote(slotMeal)}">
                                          ${this._renderButtonContent(this.noteButtonDisplay, 'mdi:note-edit-outline', t.noteButton)}
                                        </ha-button>
                                      `
                                    : ''}
                                </div>
                              `
                            : ''}
                        </div>
                      </div>
                    `;
                  }
                  return html`
                  ${(() => {
                    const mealType = this._getMealType(meal);
                    const mealName = this._getMealName(meal, mealType, t.unknownRecipe, t.unknownProduct);
                    const isRecipe = mealType === 'recipe';
                    const isConsumable = mealType === 'recipe' || mealType === 'product';
                    const pendingAction = this.pendingMealActions[meal.id];
                    const productAmount = meal.product_amount;
                    const productUnit =
                      typeof meal.product_qu === 'string'
                        ? meal.product_qu
                        : meal.product_qu?.name || meal.product_qu?.name_plural || meal.product_quantity_unit?.name || '';
                    return html`
                      <div
                        class="meal-item ${this._canRunMealItemAction(meal, this.clickAction) || this._canRunMealItemAction(meal, this.longPressAction) ? 'has-item-action' : ''}"
                        @pointerdown="${(event: PointerEvent) => this._startMealLongPress(meal, event)}"
                        @pointermove="${this._moveMealLongPress}"
                        @pointerup="${this._cancelMealLongPress}"
                        @pointerleave="${this._cancelMealLongPress}"
                        @pointercancel="${this._cancelMealLongPress}"
                        @contextmenu="${(event: Event) => {
                          if (this._canRunMealItemAction(meal, this.longPressAction)) {
                            event.preventDefault();
                          }
                        }}"
                        @click="${(event: MouseEvent) => this._handleMealItemClick(meal, event)}">
                        ${meal.picture_url
                          ? html`<img class="meal-image" src="${meal.picture_url}" alt="${mealName || t.noMeal}" />`
                          : ''}
                        <div class="meal-details">
                          ${this.showSections && (meal.section?.name || section.name)
                            ? html`<span class="meal-section">${meal.section?.name || section.name}</span>`
                            : ''}
                          <span class="meal-name ${mealType === 'note' ? 'meal-note-entry' : ''} ${meal.done ? 'done' : ''}">${mealName}</span>
                          ${isRecipe && this.showPortions && meal.recipe_servings
                            ? html`<span class="meal-servings">${meal.recipe_servings} ${t.portions}</span>`
                            : ''}
                          ${mealType === 'product' && productAmount != null && Number(productAmount) > 0
                            ? html`<span class="meal-servings">${productAmount} ${productUnit}</span>`
                            : ''}
                          ${this.showNotes && mealType !== 'note' && meal.note
                            ? html`<div class="meal-note">${meal.note}</div>`
                            : ''}
                          ${this.showEditButton ||
                          this.showNoteButton ||
                          this.showDeleteButton ||
                          (this.showConsumeButton && isConsumable) ||
                          (this.showRecipeButton && isRecipe && meal.recipe?.id)
                            ? html`
                                <div class="actions">
                                  ${this.showEditButton
                                    ? html`
                                        <ha-button
                                          class="${this.editButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          raised
                                          appearance="${this.updateBtnAparance}"
                                          variant="${this.updateBtnVariant}"
                                          ?disabled="${this.isPast}"
                                          aria-label="${t.edit}"
                                          @click="${() => this._onEdit(meal)}">
                                          ${this._renderButtonContent(this.editButtonDisplay, 'mdi:pencil', t.edit)}
                                        </ha-button>
                                      `
                                    : ''}
                                  ${this.showNoteButton
                                    ? html`
                                        <ha-button
                                          class="note-action ${this.noteButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          appearance="${this.noteBtnAparance}"
                                          variant="${this.noteBtnVariant}"
                                          ?disabled="${this.isPast}"
                                          aria-label="${t.addOrEditNote}"
                                          title="${t.addOrEditNote}"
                                          @click="${() => this._onEditNote(meal)}">
                                          ${this._renderButtonContent(this.noteButtonDisplay, 'mdi:note-edit-outline', t.noteButton)}
                                        </ha-button>
                                      `
                                    : ''}
                                  ${this.showRecipeButton && isRecipe && meal.recipe?.id
                                    ? html`
                                        <ha-button
                                          class="${this.recipeButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          appearance="${this.recipeBtnAparance}"
                                          variant="${this.recipeBtnVariant}"
                                          aria-label="${t.recipe}"
                                          @click="${() => this._onViewRecipe(meal)}">
                                          ${this._renderButtonContent(this.recipeButtonDisplay, 'mdi:book-open-variant', t.recipe)}
                                        </ha-button>
                                      `
                                    : ''}
                                  ${this.showDeleteButton
                                    ? html`
                                        <ha-button
                                          class="${this.deleteButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          appearance="${this.deleteBtnAparance}"
                                          variant="${this.deleteBtnVariant}"
                                          ?disabled="${Boolean(pendingAction)}"
                                          .progress="${pendingAction === 'delete'}"
                                          aria-label="${t.deleteMeal}"
                                          title="${t.deleteMeal}"
                                          @click="${() => this._onDelete(meal)}">
                                          ${this._renderButtonContent(this.deleteButtonDisplay, 'mdi:delete-outline', t.deleteMeal)}
                                        </ha-button>
                                      `
                                    : ''}
                                  ${this.showConsumeButton && isConsumable
                                    ? html`
                                        <ha-button
                                          class="${this.consumeButtonDisplay === 'icon' ? 'icon-only' : ''}"
                                          appearance="${this.consumeBtnAparance}"
                                          variant="${this.consumeBtnVariant}"
                                          ?disabled="${Boolean(meal.done || pendingAction)}"
                                          .progress="${pendingAction === 'consume'}"
                                          aria-label="${t.consumeMeal}"
                                          title="${t.consumeMeal}"
                                          @click="${() => this._onConsume(meal)}">
                                          ${this._renderButtonContent(this.consumeButtonDisplay, 'mdi:food-apple-outline', t.consumeMeal)}
                                        </ha-button>
                                      `
                                    : ''}
                                </div>
                              `
                            : ''}
                        </div>
                      </div>
                    `;
                  })()}
                `;
                },
              )}
        </div>
      </div>
    `;
  }
}
