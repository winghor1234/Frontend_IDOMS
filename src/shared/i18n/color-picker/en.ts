/**
 * Shared colour-picker strings (`colorPicker.*`), merged into the global `translation`
 * namespace by `core/i18n/register-all`.
 *
 * They live in a shared bundle rather than a module one because `ColorPicker` is a `ui/`
 * primitive reached through `FormColorPicker`, which any module's form can use
 * (platform/organizations today). Its predecessor hardcoded English `aria-label`s in an app
 * that ships in Lao too.
 *
 * Only the picker's own chrome is here. A field's label and hint are passed in by the caller,
 * already translated — see `FormColorPicker`.
 */
export const en = {
  colorPicker: {
    empty: 'No colour',
    area: 'Saturation and brightness',
    areaValue: 'Saturation {{saturation}}%, brightness {{brightness}}%',
    hue: 'Hue',
    hex: 'Hex colour',
    eyeDropper: 'Pick a colour from the screen',
    clear: 'Clear colour',
  },
}

export type ColorPickerI18nBundle = typeof en
