import { formatDateISO, isToday } from '@/utils/dates';
import { getTranslation } from '@/utils/i18n';
import { css, html, LitElement, PropertyValues, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { getBtnDisplaySelector, getBtnStyleSelectors } from '@/models/btn-style-config';
import '../../dialogs/dialog-service';
import { openGrocyDialog } from '../../dialogs/dialog-service';
import './components/meal-day';
import './components/recipe-details';
import './components/recipe-picker';

@customElement('grocy-week-planner')
export class GrocyWeekPlanner extends LitElement {
  @property({ attribute: false }) hass: any;
  @state() private config: any;
  @state() private _optimisticMeals: Record<number, any> = {};
  @state() private _pendingMealActions: Record<number, string> = {};
  @state() private _displayStartDate: Date | null = null;

  static styles = css`
    .date-navigation {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 8px 16px 0;
    }

    .date-navigation button {
      min-width: 40px;
      min-height: 40px;
      border: 0;
      border-radius: 20px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
      font: inherit;
    }

    .date-navigation button:disabled {
      cursor: not-allowed;
      opacity: 0.4;
    }

    .date-navigation button:hover {
      background: var(--secondary-background-color);
    }

    .date-navigation button:disabled:hover {
      background: transparent;
    }

    .date-navigation .today-button {
      padding: 0 16px;
      color: var(--primary-color);
      font-weight: 500;
    }

    .days-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
    }
  `;

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    if (!changedProperties.has('hass') || !this.config?.entity) return;

    const meals = this.hass?.states?.[this.config.entity]?.attributes?.meals || [];
    const remaining = { ...this._optimisticMeals };
    let changed = false;
    for (const meal of meals) {
      const optimisticMeal = remaining[meal.id];
      if (!optimisticMeal) continue;

      const mealType = meal.type || (meal.recipe ? 'recipe' : meal.product ? 'product' : meal.note ? 'note' : 'recipe');
      const matches =
        mealType === optimisticMeal.type &&
        (optimisticMeal.done === undefined || Boolean(meal.done) === Boolean(optimisticMeal.done)) &&
        (mealType === 'recipe'
          ? String(meal.recipe_id ?? meal.recipe?.id ?? '') === String(optimisticMeal.recipe_id ?? '')
          : mealType === 'product'
            ? String(meal.product_id ?? meal.product?.id ?? '') === String(optimisticMeal.product_id ?? '')
            : meal.note === optimisticMeal.note);
      if (matches) {
        delete remaining[meal.id];
        changed = true;
      }
    }
    if (changed) this._optimisticMeals = remaining;
  }

  static getConfigElement() {
    return document.createElement('grocy-week-planner-editor');
  }

  static getConfigForm() {
    return {};
  }

  static getStubConfig() {
    return {
      entities: {
        entity: 'sensor.grocy_meal_plan',
        section_entity: 'sensor.grocy_meal_plan_sections',
        recipe_entity: 'sensor.grocy_recipes',
        product_entity: 'sensor.grocy_products',
        meal_plan_todo_entity: 'todo.grocy_meal_plan',
      },
      update_service: 'grocy.update_generic',
      show_portions: true,
      show_sections: true,
      display_options: {
        show_recipes: true,
        show_products: true,
        show_notes: true,
      },
      button_options: {
        click_action: 'none',
        long_press_action: 'none',
        show_edit_button: true,
        show_note_button: true,
        show_recipe_button: true,
        show_delete_button: true,
        show_consume_button: true,
        edit_button_display: 'icon_text',
        note_button_display: 'icon',
        recipe_button_display: 'icon_text',
        delete_button_display: 'icon_text',
        consume_button_display: 'icon_text',
        updateBtnAparance: 'accent',
        updateBtnVariant: 'brand',
        noteBtnAparance: 'plain',
        noteBtnVariant: 'brand',
        recipeBtnAparance: 'plain',
        recipeBtnVariant: 'brand',
        deleteBtnAparance: 'plain',
        deleteBtnVariant: 'danger',
        consumeBtnAparance: 'plain',
        consumeBtnVariant: 'success',
      },
      date_options: {
        nbr_days: 7,
        allow_date_navigation: false,
        first_day: 'today',
      },
    };
  }

  setConfig(config: any) {
    const entities = config.entities || config.entity_options || {};
    const dateOptions = config.planning || config.date_options || {};
    const displayOptions = config.display_options || {};
    const actions = config.actions || config.button_options || {};
    const style = config.style || {};
    const entity = entities.entity || config.entity;
    if (!entity) {
      throw new Error('Please define the "entity" (sensor.grocy_meal_plan) in your config.');
    }
    if (!(entities.recipe_entity || config.recipe_entity)) {
      throw new Error('Please define the "recipe_entity" (sensor.grocy_recipes) in your config.');
    }
    this.config = {
      ...config,
      entity,
      show_portions: displayOptions.show_portions ?? config.show_portions,
      show_sections: displayOptions.show_sections ?? config.show_sections,
      display_options: {
        ...displayOptions,
        show_recipes: displayOptions.show_recipes ?? config.show_recipes,
        show_products: displayOptions.show_products ?? config.show_products,
        show_notes: displayOptions.show_notes ?? config.show_notes,
      },
      button_options: {
        ...actions,
        ...style,
        click_action: actions.click_action ?? actions.clickAction ?? 'none',
        long_press_action: actions.long_press_action ?? actions.longPressAction ?? 'none',
      },
      section_entity: entities.section_entity || config.section_entity,
      recipe_entity: entities.recipe_entity || config.recipe_entity,
      product_entity: entities.product_entity || config.product_entity || 'sensor.grocy_products',
      meal_plan_todo_entity:
        entities.meal_plan_todo_entity || config.meal_plan_todo_entity || 'todo.grocy_meal_plan',
      nbr_days: dateOptions.nbr_days ?? config.nbr_days,
      allow_date_navigation: dateOptions.allow_date_navigation ?? config.allow_date_navigation ?? false,
      first_day: dateOptions.first_day ?? config.first_day ?? 'today',
    };
  }

  getCardSize(): number {
    return 7;
  }

  private async _onEditClick(e: CustomEvent) {
    const meal = e.detail.meal;
    if (!meal) return;

    await this._openMealDialog(meal);
  }

  private async _onEditNoteClick(e: CustomEvent) {
    const meal = e.detail.meal;
    if (!meal) return;

    await this._openMealDialog(meal, true);
  }

  private async _onDeleteClick(e: CustomEvent) {
    const meal = e.detail.meal;
    if (!meal || this._pendingMealActions[meal.id]) return;

    const updateService = this.config.update_service || 'grocy.update_generic';
    const [domain, service] = updateService.split('.');
    const data = {
      type: 'recipe',
      recipe_id: null,
      recipe_servings: meal.recipe_servings || 1,
      product_id: null,
      product_amount: 0,
      product_qu_id: null,
      note: meal.note ?? null,
      day: meal.day,
      section_id: meal.section_id || meal.section?.id || 1,
    };

    this._setPendingMealAction(meal.id, 'delete');
    try {
      await this.hass.callService(domain, service, {
        entity_type: 'meal_plan',
        object_id: meal.id,
        data,
      });
      await this._refreshMealPlan();
    } catch (error) {
      console.error('Unable to remove the meal plan entry.', error);
    } finally {
      this._setPendingMealAction(meal.id);
    }
  }

  private async _onConsumeClick(e: CustomEvent) {
    const meal = e.detail.meal;
    if (!meal || meal.done || this._pendingMealActions[meal.id]) return;

    this._setPendingMealAction(meal.id, 'consume');
    this._setOptimisticMeal(meal.id, { done: true });
    try {
      await this.hass.callService('todo', 'update_item', {
        entity_id: this.config.meal_plan_todo_entity,
        item: String(meal.id),
        status: 'completed',
      });
      await this._refreshMealPlan();
    } catch (error) {
      this._clearOptimisticMeal(meal.id);
      console.error('Unable to consume the meal plan entry.', error);
    } finally {
      this._setPendingMealAction(meal.id);
    }
  }

  private _setPendingMealAction(mealId: number, action?: string): void {
    const pending = { ...this._pendingMealActions };
    if (action) pending[mealId] = action;
    else delete pending[mealId];
    this._pendingMealActions = pending;
  }

  private async _refreshMealPlan(): Promise<void> {
    try {
      await this.hass.callService('homeassistant', 'update_entity', {
        entity_id: this.config.entity,
      });
    } catch (error) {
      console.warn('Unable to refresh the Grocy meal plan entity.', error);
    }
  }

  private async _openMealDialog(meal: any, editNote = false) {
    const updateService = this.config.update_service || 'grocy.update_generic';
    const createService = this.config.create_service || 'grocy.add_generic';

    await openGrocyDialog(this, {
      dialogTag: 'grocy-recipe-picker',
      dialogImport: () => import('./components/recipe-picker'),
      dialogParams: {
        meal_id: meal.id,
        meal_day: meal.day,
        section_id: meal.section_id || meal.section?.id,
        meal_type: meal.type || (meal.product_id ? 'product' : meal.note && !meal.recipe_id ? 'note' : 'recipe'),
        recipe_entity: this.config.recipe_entity,
        product_entity: this.config.product_entity || 'sensor.grocy_products',
        meal_entity: this.config.entity,
        update_service: updateService,
        create_service: createService,
        edit_note: editNote,
        lang: this.hass.language || 'en',
        hass: this.hass,
        onOptimisticUpdate: (mealId: number, mealUpdate: any) => this._setOptimisticMeal(mealId, mealUpdate),
        onOptimisticError: (mealId: number) => this._clearOptimisticMeal(mealId),
      },
      hass: this.hass,
    });
  }

  private _setOptimisticMeal(mealId: number, mealUpdate: any): void {
    const meals = this.hass?.states?.[this.config.entity]?.attributes?.meals || [];
    const currentMeal = meals.find((item: any) => item.id === mealId);
    if (!currentMeal) return;

    this._optimisticMeals = {
      ...this._optimisticMeals,
      [mealId]: {
        ...currentMeal,
        ...mealUpdate,
      },
    };
  }

  private _clearOptimisticMeal(mealId: number): void {
    const { [mealId]: _removed, ...remainingMeals } = this._optimisticMeals;
    this._optimisticMeals = remainingMeals;
  }

  private _onRecipeClick(e: CustomEvent) {
    const meal = e.detail.meal;
    const recipeId = meal?.recipe_id ?? meal?.recipe?.id;
    if (recipeId == null) return;

    const recipes = this.hass?.states?.[this.config.recipe_entity]?.attributes?.recipes || [];
    const catalogRecipe = recipes.find((item: any) => String(item.id) === String(recipeId));
    const recipe = {
      ...catalogRecipe,
      ...meal.recipe,
      url: meal.recipe?.url || catalogRecipe?.url,
    };
    if (!recipe.id) recipe.id = recipeId;

    void openGrocyDialog(this, {
      dialogTag: 'grocy-recipe-details',
      dialogImport: () => import('./components/recipe-details'),
      dialogParams: {
        recipe,
        lang: this.hass.language || 'en',
      },
      hass: this.hass,
    });
  }

  render(): TemplateResult {
    if (!this.hass) {
      return html`<div>${getTranslation().loading}</div>`;
    }

    const t = getTranslation(this.hass.language || 'en');

    if (!this.config || !this.config.entity) {
      return html`
        <ha-card>
          <div class="error-box">
            <div class="error-title">${t.configMissing}</div>
            <div>${t.specifyEntity}</div>
          </div>
        </ha-card>
      `;
    }

    const entityState = this.hass.states[this.config.entity];

    if (!entityState) {
      return html`
        <ha-card>
          <div class="error-box">
            <div class="error-title">${t.configMissing}</div>
            <div>${t.entityNotFound} "${this.config.entity}".</div>
          </div>
        </ha-card>
      `;
    }

    const recipeEntityState = this.hass.states[this.config.recipe_entity];
    if (!recipeEntityState) {
      return html`
        <ha-card>
          <div class="error-box">
            <div class="error-title">${t.recipesEntityNotFound}</div>
            <div>${t.recipeEntityNotFound} "${this.config.recipe_entity}".</div>
          </div>
        </ha-card>
      `;
    }

    const sourceMeals = entityState.attributes?.meals || [];
    const sectionEntityState = this.hass.states[this.config.section_entity || 'sensor.grocy_meal_plan_sections'];
    const sourceSections =
      sectionEntityState?.attributes?.sections ||
      sectionEntityState?.attributes?.meal_plan_sections ||
      entityState.attributes?.sections ||
      [];
    const sectionCandidates =
      sourceSections.length > 0
        ? sourceSections
        : sourceMeals
            .map((meal: any) => meal.section || (meal.section_id ? { id: meal.section_id, name: '' } : null))
            .filter((section: any, index: number, all: any[]) => section && all.findIndex((item) => String(item.id) === String(section.id)) === index);
    const sections = sectionCandidates.filter((section: any) => Number(section.id) !== -1);
    const meals = sourceMeals.map((meal: any) => {
      const optimisticMeal = this._optimisticMeals[meal.id];
      if (!optimisticMeal) return meal;

      return optimisticMeal;
    }).map((meal: any) => {
      const recipeId = meal.recipe_id ?? meal.recipe?.id;
      if (recipeId == null) return meal;

      const catalogRecipe = (recipeEntityState.attributes?.recipes || []).find(
        (recipe: any) => String(recipe.id) === String(recipeId),
      );
      return catalogRecipe
        ? { ...meal, recipe: catalogRecipe, recipe_name: catalogRecipe.name }
        : meal;
    });
    const numberOfDays = this.config.nbr_days || 7;
    // Keep fixed-weekday views aligned to calendar weeks. "Today" views move
    // by the number of days currently displayed instead.
    const navigationStep = this.config.first_day && this.config.first_day !== 'today' ? 7 : numberOfDays;
    const startDate = this._displayStartDate
      ? new Date(this._displayStartDate)
      : this._getInitialDisplayDate(numberOfDays);
    startDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const previousPeriodDisabled = this._isPreviousPeriodInPast(
      startDate,
      numberOfDays,
      navigationStep,
      today,
    );
    const futureDays = Array.from({ length: numberOfDays }, (_, index) => {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + index);
      return date;
    });

    const showPortions = this.config.show_portions !== false;
    const showSections = this.config.show_sections !== false;
    const displayOptions = this.config.display_options || {};
    const showRecipes = (displayOptions.show_recipes ?? this.config.show_recipes) !== false;
    const showProducts = (displayOptions.show_products ?? this.config.show_products) !== false;
    const showNotes = (displayOptions.show_notes ?? this.config.show_notes) !== false;
    const buttonOptions = this.config.button_options || {};
    const showEditButton = buttonOptions.show_edit_button !== false;
    const showNoteButton = buttonOptions.show_note_button !== false;
    const showRecipeButton = buttonOptions.show_recipe_button !== false;
    const showDeleteButton = buttonOptions.show_delete_button !== false;
    const showConsumeButton = buttonOptions.show_consume_button !== false;
    const clickAction = buttonOptions.click_action || 'none';
    const longPressAction = buttonOptions.long_press_action || 'none';
    const editButtonDisplay = buttonOptions.edit_button_display || 'icon_text';
    const noteButtonDisplay = buttonOptions.note_button_display || 'icon';
    const recipeButtonDisplay = buttonOptions.recipe_button_display || 'icon_text';
    const deleteButtonDisplay = buttonOptions.delete_button_display || 'icon_text';
    const consumeButtonDisplay = buttonOptions.consume_button_display || 'icon_text';
    const styleConfig = { ...(this.config.style || {}), ...buttonOptions };
    const updateBtnAparance = styleConfig.updateBtnAparance || 'accent';
    const updateBtnVariant = styleConfig.updateBtnVariant || 'brand';
    const noteBtnAparance = styleConfig.noteBtnAparance || 'plain';
    const noteBtnVariant = styleConfig.noteBtnVariant || 'brand';
    const recipeBtnAparance = styleConfig.recipeBtnAparance || 'plain';
    const recipeBtnVariant = styleConfig.recipeBtnVariant || 'brand';
    const deleteBtnAparance = styleConfig.deleteBtnAparance || 'plain';
    const deleteBtnVariant = styleConfig.deleteBtnVariant || 'danger';
    const consumeBtnAparance = styleConfig.consumeBtnAparance || 'plain';
    const consumeBtnVariant = styleConfig.consumeBtnVariant || 'success';

    return html`
      <ha-card header="${this.config.title || t.defaultTitle}">
        ${this.config.allow_date_navigation
          ? html`
              <div class="date-navigation">
                <button
                  type="button"
                  ?disabled="${previousPeriodDisabled}"
                  aria-label="${t.previousPeriodLabel}"
                  title="${t.previousPeriodLabel}"
                  @click="${() => this._moveDisplayedDate(-navigationStep)}">
                  <ha-icon icon="mdi:chevron-left"></ha-icon>
                </button>
                <button
                  class="today-button"
                  type="button"
                  @click="${this._showToday}">
                  ${t.todayLabel}
                </button>
                <button
                  type="button"
                  aria-label="${t.nextPeriodLabel}"
                  title="${t.nextPeriodLabel}"
                  @click="${() => this._moveDisplayedDate(navigationStep)}">
                  <ha-icon icon="mdi:chevron-right"></ha-icon>
                </button>
              </div>
            `
          : ''}
        <div class="days-list">
          ${futureDays.map((date) => {
            const dateISO = formatDateISO(date);
            const dayMeals = meals.filter((meal: any) => meal.day === dateISO);

            const dayOfWeekIndex = (date.getDay() + 6) % 7;
            const dayName = t.days[dayOfWeekIndex];
            const dateStr = `${date.getDate()} ${t.months[date.getMonth()]}`;
            const activeDay = isToday(date);

            return html`
              <grocy-meal-day
                .dayName="${dayName}"
                .dateStr="${dateStr}"
                .meals="${dayMeals}"
                .sections="${sections}"
                .day="${dateISO}"
                .isToday="${activeDay}"
                .isPast="${date < today}"
                .lang="${this.hass.language || 'en'}"
                .showPortions="${showPortions}"
                .showSections="${showSections}"
                .showRecipes="${showRecipes}"
                .showProducts="${showProducts}"
                .showNotes="${showNotes}"
                .showEditButton="${showEditButton}"
                .showNoteButton="${showNoteButton}"
                .showRecipeButton="${showRecipeButton}"
                .showDeleteButton="${showDeleteButton}"
                .showConsumeButton="${showConsumeButton}"
                .clickAction="${clickAction}"
                .longPressAction="${longPressAction}"
                .pendingMealActions="${this._pendingMealActions}"
                .editButtonDisplay="${editButtonDisplay}"
                .noteButtonDisplay="${noteButtonDisplay}"
                .recipeButtonDisplay="${recipeButtonDisplay}"
                .deleteButtonDisplay="${deleteButtonDisplay}"
                .consumeButtonDisplay="${consumeButtonDisplay}"
                .updateBtnAparance="${updateBtnAparance}"
                .updateBtnVariant="${updateBtnVariant}"
                .noteBtnAparance="${noteBtnAparance}"
                .noteBtnVariant="${noteBtnVariant}"
                .recipeBtnAparance="${recipeBtnAparance}"
                .recipeBtnVariant="${recipeBtnVariant}"
                .deleteBtnAparance="${deleteBtnAparance}"
                .deleteBtnVariant="${deleteBtnVariant}"
                .consumeBtnAparance="${consumeBtnAparance}"
                .consumeBtnVariant="${consumeBtnVariant}"
                @edit-click="${this._onEditClick}"
                @note-click="${this._onEditNoteClick}"
                @recipe-click="${this._onRecipeClick}"
                @delete-click="${this._onDeleteClick}"
                @consume-click="${this._onConsumeClick}"></grocy-meal-day>
            `;
          })}
        </div>
      </ha-card>
    `;
  }

  private _moveDisplayedDate(days: number): void {
    const numberOfDays = this.config.nbr_days || 7;
    const navigationStep = this.config.first_day && this.config.first_day !== 'today' ? 7 : numberOfDays;
    const startDate = this._displayStartDate
      ? new Date(this._displayStartDate)
      : this._getInitialDisplayDate(numberOfDays);
    startDate.setHours(0, 0, 0, 0);
    if (days < 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (this._isPreviousPeriodInPast(startDate, numberOfDays, navigationStep, today)) return;
    }
    startDate.setDate(startDate.getDate() + days);
    this._displayStartDate = startDate;
  }

  private _showToday(): void {
    // Reset the view so its initial date is recalculated from today's date.
    this._displayStartDate = null;
  }

  private _getInitialDisplayDate(numberOfDays = this.config.nbr_days || 7): Date {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    const today = new Date(date);

    const weekdayValues: Record<string, number> = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };
    const targetDay = weekdayValues[this.config.first_day];
    if (targetDay === undefined) return date;

    // Start from the most recent configured weekday, but move forward by
    // weeks when the entire displayed range would otherwise be in the past.
    const daysSinceTarget = (date.getDay() - targetDay + 7) % 7;
    date.setDate(date.getDate() - daysSinceTarget);
    const lastDisplayedDate = new Date(date);
    lastDisplayedDate.setDate(lastDisplayedDate.getDate() + numberOfDays - 1);
    while (lastDisplayedDate < today) {
      date.setDate(date.getDate() + 7);
      lastDisplayedDate.setDate(lastDisplayedDate.getDate() + 7);
    }
    return date;
  }

  private _isPreviousPeriodInPast(
    startDate: Date,
    numberOfDays: number,
    navigationStep: number,
    today: Date,
  ): boolean {
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - navigationStep);
    const previousLastDate = new Date(previousStartDate);
    previousLastDate.setDate(previousLastDate.getDate() + numberOfDays - 1);
    return previousLastDate < today;
  }
}

const getSchema = (config: any, lang = 'en') => {
  const actions = config.actions || config.button_options || {};
  const t = getTranslation(lang);
  const actionRow = (toggleName: string, displayName: string) => ({
    type: 'grid',
    name: '',
    schema: [
      { name: toggleName, selector: { boolean: {} } },
      ...(actions[toggleName] !== false
        ? [{ name: displayName, selector: getBtnDisplaySelector(lang) }]
        : []),
    ],
  });

  return [
    { name: 'title', selector: { text: {} } },
    {
      type: 'expandable',
      name: 'entities',
      icon: 'mdi:database',
      label: t.configEntitiesCategoryLabel,
      schema: [
        { name: 'entity', selector: { entity: { domain: 'sensor' } } },
        { name: 'section_entity', selector: { entity: { domain: 'sensor' } } },
        { name: 'recipe_entity', selector: { entity: { domain: 'sensor' } } },
        {
          name: 'product_entity',
          default: 'sensor.grocy_products',
          selector: { entity: { domain: 'sensor' } },
        },
        {
          name: 'meal_plan_todo_entity',
          default: 'todo.grocy_meal_plan',
          selector: { entity: { domain: 'todo' } },
        },
      ],
    },
    {
      type: 'expandable',
      name: 'planning',
      icon: 'mdi:calendar-clock',
      label: t.dateOptionsLabel,
      schema: [
        { name: 'nbr_days', selector: { number: { min: 1, max: 31, step: 1 } } },
        {
          name: 'first_day',
          default: 'today',
          selector: {
            select: {
              options: [
                { value: 'today', label: t.todayLabel },
                { value: 'monday', label: t.days[0] },
                { value: 'tuesday', label: t.days[1] },
                { value: 'wednesday', label: t.days[2] },
                { value: 'thursday', label: t.days[3] },
                { value: 'friday', label: t.days[4] },
                { value: 'saturday', label: t.days[5] },
                { value: 'sunday', label: t.days[6] },
              ],
              mode: 'dropdown',
            },
          },
        },
        { name: 'allow_date_navigation', selector: { boolean: {} } },
      ],
    },
    {
      type: 'expandable',
      name: 'display_options',
      icon: 'mdi:eye',
      label: t.configDisplayCategoryLabel,
      schema: [
        {
          type: 'grid',
          name: '',
          schema: [
            { name: 'show_portions', selector: { boolean: {} } },
            { name: 'show_sections', selector: { boolean: {} } },
          ],
        },
        {
          type: 'grid',
          name: '',
          schema: [
            { name: 'show_recipes', selector: { boolean: {} } },
            { name: 'show_products', selector: { boolean: {} } },
          ],
        },
        { name: 'show_notes', selector: { boolean: {} } },
      ],
    },
    {
      type: 'expandable',
      name: 'actions',
      icon: 'mdi:gesture-tap-button',
      label: t.configActionsCategoryLabel,
      schema: [
        {
          name: 'click_action',
          default: 'none',
          selector: {
            select: {
              options: [
                { value: 'none', label: t.noActionOption },
                { value: 'edit', label: t.edit },
                { value: 'note', label: t.noteButton },
                { value: 'delete', label: t.deleteMeal },
                { value: 'consume', label: t.consumeMeal },
              ],
              mode: 'dropdown',
            },
          },
        },
        {
          name: 'long_press_action',
          default: 'none',
          selector: {
            select: {
              options: [
                { value: 'none', label: t.noActionOption },
                { value: 'edit', label: t.edit },
                { value: 'note', label: t.noteButton },
                { value: 'delete', label: t.deleteMeal },
                { value: 'consume', label: t.consumeMeal },
              ],
              mode: 'dropdown',
            },
          },
        },
        actionRow('show_edit_button', 'edit_button_display'),
        actionRow('show_note_button', 'note_button_display'),
        actionRow('show_recipe_button', 'recipe_button_display'),
        actionRow('show_delete_button', 'delete_button_display'),
        actionRow('show_consume_button', 'consume_button_display'),
      ],
    },
    {
      type: 'expandable',
      name: 'style',
      icon: 'mdi:format-size',
      label: t.configStyleCategoryLabel,
      schema: [
        ...(actions.show_edit_button !== false ? [getBtnStyleSelectors('updateBtn', lang)] : []),
        ...(actions.show_note_button !== false ? [getBtnStyleSelectors('noteBtn', lang)] : []),
        ...(actions.show_recipe_button !== false ? [getBtnStyleSelectors('recipeBtn', lang)] : []),
        ...(actions.show_delete_button !== false ? [getBtnStyleSelectors('deleteBtn', lang)] : []),
        ...(actions.show_consume_button !== false ? [getBtnStyleSelectors('consumeBtn', lang)] : []),
      ],
    },
  ];
};

@customElement('grocy-week-planner-editor')
export class GrocyWeekPlannerEditor extends LitElement {
  @property({ attribute: false }) hass: any;
  @state() private _config: any;

  setConfig(config: any) {
    const displayOptions = config.display_options || {};
    const buttonOptions = config.actions || config.button_options || {};
    const style = config.style || {};
    this._config = {
      product_entity: 'sensor.grocy_products',
      section_entity: 'sensor.grocy_meal_plan_sections',
      ...config,
      entities: {
        entity: config.entities?.entity ?? config.entity,
        section_entity: config.entities?.section_entity ?? config.section_entity ?? 'sensor.grocy_meal_plan_sections',
        recipe_entity: config.entities?.recipe_entity ?? config.recipe_entity,
        product_entity: config.entities?.product_entity ?? config.product_entity ?? 'sensor.grocy_products',
        meal_plan_todo_entity:
          config.entities?.meal_plan_todo_entity ??
          config.meal_plan_todo_entity ??
          'todo.grocy_meal_plan',
      },
      planning: {
        nbr_days: config.planning?.nbr_days ?? config.date_options?.nbr_days ?? config.nbr_days ?? 7,
        first_day:
          config.planning?.first_day ?? config.date_options?.first_day ?? config.first_day ?? 'today',
        allow_date_navigation:
          config.planning?.allow_date_navigation ?? config.date_options?.allow_date_navigation ?? config.allow_date_navigation ?? false,
      },
      display_options: {
        show_portions: config.display_options?.show_portions ?? config.show_portions ?? true,
        show_sections: config.display_options?.show_sections ?? config.show_sections ?? true,
        show_recipes: displayOptions.show_recipes ?? config.show_recipes ?? true,
        show_products: displayOptions.show_products ?? config.show_products ?? true,
        show_notes: displayOptions.show_notes ?? config.show_notes ?? true,
      },
      actions: {
        click_action: buttonOptions.click_action ?? buttonOptions.clickAction ?? 'none',
        long_press_action:
          buttonOptions.long_press_action ?? buttonOptions.longPressAction ?? 'none',
        show_edit_button: buttonOptions.show_edit_button ?? true,
        show_note_button: buttonOptions.show_note_button ?? true,
        show_recipe_button: buttonOptions.show_recipe_button ?? true,
        show_delete_button: buttonOptions.show_delete_button ?? true,
        show_consume_button: buttonOptions.show_consume_button ?? true,
        edit_button_display: buttonOptions.edit_button_display ?? 'icon_text',
        note_button_display: buttonOptions.note_button_display ?? 'icon',
        recipe_button_display: buttonOptions.recipe_button_display ?? 'icon_text',
        delete_button_display: buttonOptions.delete_button_display ?? 'icon_text',
        consume_button_display: buttonOptions.consume_button_display ?? 'icon_text',
      },
      style: {
        updateBtnAparance: style.updateBtnAparance ?? buttonOptions.updateBtnAparance ?? 'accent',
        updateBtnVariant: style.updateBtnVariant ?? buttonOptions.updateBtnVariant ?? 'brand',
        noteBtnAparance: style.noteBtnAparance ?? buttonOptions.noteBtnAparance ?? 'plain',
        noteBtnVariant: style.noteBtnVariant ?? buttonOptions.noteBtnVariant ?? 'brand',
        recipeBtnAparance: style.recipeBtnAparance ?? buttonOptions.recipeBtnAparance ?? 'plain',
        recipeBtnVariant: style.recipeBtnVariant ?? buttonOptions.recipeBtnVariant ?? 'brand',
        deleteBtnAparance: style.deleteBtnAparance ?? buttonOptions.deleteBtnAparance ?? 'plain',
        deleteBtnVariant: style.deleteBtnVariant ?? buttonOptions.deleteBtnVariant ?? 'danger',
        consumeBtnAparance: style.consumeBtnAparance ?? buttonOptions.consumeBtnAparance ?? 'plain',
        consumeBtnVariant: style.consumeBtnVariant ?? buttonOptions.consumeBtnVariant ?? 'success',
      },
    };
  }

  private _valueChanged(ev: CustomEvent) {
    if (!this._config || !this.hass) return;
    const newConfig = {
      ...this._config,
      ...(ev.detail.value ?? {}),
      entities: { ...this._config.entities, ...(ev.detail.value?.entities ?? {}) },
      planning: { ...this._config.planning, ...(ev.detail.value?.planning ?? {}) },
      display_options: { ...this._config.display_options, ...(ev.detail.value?.display_options ?? {}) },
      actions: { ...this._config.actions, ...(ev.detail.value?.actions ?? {}) },
      style: { ...this._config.style, ...(ev.detail.value?.style ?? {}) },
    };
    const newDisplayOptions = { ...newConfig.display_options };
    const displayOptions = ['show_recipes', 'show_products', 'show_notes'];
    if (displayOptions.every((option) => newDisplayOptions[option] === false)) {
      const lastDisabled = displayOptions.find(
        (option) => this._config.display_options[option] !== false && newDisplayOptions[option] === false,
      );
      newDisplayOptions[lastDisabled || 'show_recipes'] = true;
    }
    newConfig.display_options = newDisplayOptions;
    newConfig.actions = { ...this._config.actions, ...(newConfig.actions || {}) };
    newConfig.style = { ...this._config.style, ...(newConfig.style || {}) };
    const styleFields: Record<string, string[]> = {
      show_edit_button: ['updateBtnAparance', 'updateBtnVariant'],
      show_note_button: ['noteBtnAparance', 'noteBtnVariant'],
      show_recipe_button: ['recipeBtnAparance', 'recipeBtnVariant'],
      show_delete_button: ['deleteBtnAparance', 'deleteBtnVariant'],
      show_consume_button: ['consumeBtnAparance', 'consumeBtnVariant'],
    };
    for (const [action, fields] of Object.entries(styleFields)) {
      if (newConfig.actions[action] === false) fields.forEach((field) => delete newConfig.style[field]);
    }
    this._config = newConfig;

    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: newConfig },
      }),
    );
  }

  private _computeLabel = (schema: any) => {
    const t = getTranslation(this.hass?.language || 'en');
    switch (schema.name) {
      case 'entity':
        return t.mealPlanLabel;
      case 'entities':
        return t.configEntitiesCategoryLabel;
      case 'section_entity':
        return t.mealSectionsLabel;
      case 'recipe_entity':
        return t.recipesLabel;
      case 'product_entity':
        return t.productsLabel;
      case 'meal_plan_todo_entity':
        return t.mealPlanTodoEntityLabel;
      case 'title':
        return t.cardTitleLabel;
      case 'update_service':
        return t.updateLabel;
      case 'nbr_days':
        return t.daysToDisplayLabel;
      case 'first_day':
        return t.firstDayLabel;
      case 'allow_date_navigation':
        return t.allowDateNavigationLabel;
      case 'planning':
        return t.dateOptionsLabel;
      case 'display_options':
        return t.configDisplayCategoryLabel;
      case 'show_portions':
        return t.portionsLabel;
      case 'show_sections':
        return t.sectionsLabel;
      case 'show_recipes':
        return t.showRecipesLabel;
      case 'show_products':
        return t.showProductsLabel;
      case 'show_notes':
        return t.showNotesLabel;
      case 'actions':
        return t.configActionsCategoryLabel;
      case 'style':
        return t.configStyleCategoryLabel;
      case 'show_edit_button':
        return t.showEditButtonLabel;
      case 'show_note_button':
        return t.showNoteButtonLabel;
      case 'show_recipe_button':
        return t.showRecipeButtonLabel;
      case 'show_delete_button':
        return t.showDeleteMealButtonLabel;
      case 'show_consume_button':
        return t.showConsumeMealButtonLabel;
      case 'click_action':
        return t.clickActionLabel;
      case 'long_press_action':
        return t.longPressActionLabel;
      case 'delete_button_display':
        return t.deleteButtonDisplayLabel;
      case 'consume_button_display':
        return t.consumeButtonDisplayLabel;
      case 'edit_button_display':
        return t.editButtonDisplayLabel;
      case 'note_button_display':
        return t.noteButtonDisplayLabel;
      case 'recipe_button_display':
        return t.recipeButtonDisplayLabel;
      case 'updateBtnAparance':
        return t.editButtonAppearanceLabel;
      case 'updateBtnVariant':
        return t.editButtonVariantLabel;
      case 'noteBtnAparance':
        return t.noteButtonAppearanceLabel;
      case 'noteBtnVariant':
        return t.noteButtonVariantLabel;
      case 'recipeBtnAparance':
        return t.recipeButtonAppearanceLabel;
      case 'recipeBtnVariant':
        return t.recipeButtonVariantLabel;
      case 'deleteBtnAparance':
        return `${t.deleteMeal} — ${t.buttonAppearanceLabel}`;
      case 'deleteBtnVariant':
        return `${t.deleteMeal} — ${t.buttonVariantLabel}`;
      case 'consumeBtnAparance':
        return `${t.consumeMeal} — ${t.buttonAppearanceLabel}`;
      case 'consumeBtnVariant':
        return `${t.consumeMeal} — ${t.buttonVariantLabel}`;
      default:
        return schema.name;
    }
  };

  render() {
    if (!this.hass || !this._config) return html``;

    return html`
      <ha-form
        .hass="${this.hass}"
        .data="${this._config}"
        .schema="${getSchema(this._config, this.hass.language)}"
        .computeLabel="${this._computeLabel}"
      @value-changed="${this._valueChanged}"></ha-form>
    `;
  }
}

(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: 'grocy-week-planner',
  name: 'Grocy Week Planner',
  preview: true,
  description: 'Display and manage your Grocy meal plans for the current week.',
});
