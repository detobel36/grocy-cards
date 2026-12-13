import { getTranslation } from '@/utils/i18n';

export type StyleAparanceOptions = 'accent' | 'plain' | 'filled';
export const styleAparanceOptions: StyleAparanceOptions[] = ['accent', 'plain', 'filled'];

export type StyleVariantOptions = 'brand' | 'danger' | 'neutral' | 'warning' | 'success';
export const styleVariantOptions: StyleVariantOptions[] = ['brand', 'danger', 'neutral', 'warning', 'success'];

export const getBtnAppearanceSelector = (lang = 'en') => {
  const t = getTranslation(lang);
  const labels: Record<StyleAparanceOptions, string> = {
    accent: t.appearanceAccentLabel,
    plain: t.appearancePlainLabel,
    filled: t.appearanceFilledLabel,
  };
  return {
    select: {
      options: styleAparanceOptions.map((value) => ({ value, label: labels[value] })),
      mode: 'dropdown',
      custom_value: true,
    },
  };
};

export const getBtnVariantSelector = (lang = 'en') => {
  const t = getTranslation(lang);
  const labels: Record<StyleVariantOptions, string> = {
    brand: t.variantBrandLabel,
    danger: t.variantDangerLabel,
    neutral: t.variantNeutralLabel,
    warning: t.variantWarningLabel,
    success: t.variantSuccessLabel,
  };
  return {
    select: {
      options: styleVariantOptions.map((value) => ({ value, label: labels[value] })),
      mode: 'dropdown',
      custom_value: true,
    },
  };
};

export const btnAparanceSelector = getBtnAppearanceSelector();
export const btnVariantSelector = getBtnVariantSelector();

export const getBtnDisplaySelector = (lang = 'en') => {
  const t = getTranslation(lang);
  return {
    select: {
      options: [
        { value: 'icon', label: t.iconOnlyLabel },
        { value: 'icon_text', label: t.iconAndTextLabel },
        { value: 'text', label: t.textOnlyLabel },
      ],
      mode: 'dropdown',
    },
  };
};
export const btnDisplaySelector = getBtnDisplaySelector();

export function getBtnStyleSelectors(name: string, lang = 'en') {
  return {
    type: 'grid',
    name: '',
      schema: [
        {
          name: name + 'Aparance',
          default: 'plain',
          selector: getBtnAppearanceSelector(lang),
        },
        {
          name: name + 'Variant',
          default: 'brand',
          selector: getBtnVariantSelector(lang),
      },
    ],
  };
}
