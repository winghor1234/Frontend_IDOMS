/**
 * Strings for the shared config-driven filter engine (`shared/filters`), merged into the global
 * `translation` namespace by `core/i18n/register-all` and resolved as `filters.*`.
 *
 * These are the words the RENDERER needs — the neutral state of a tri-state, the ends of a range,
 * the placeholder on a picker. Each entity's own field labels stay with that module's bundle; this
 * one only covers the chrome that every filter control shares, whatever it is filtering.
 */
export const en = {
  filters: {
    all: 'All',
    any: 'Any',
    min: 'Min',
    max: 'Max',
    contains: 'Contains…',
    wholeKip: 'Whole kip',
    selectAll: 'Select all',
    clearSelection: 'Clear',
  },
}

/**
 * No `as const`: the four translations are typed `FiltersI18nBundle`, and literal value types
 * would force every locale to repeat the ENGLISH string. Widened, this enforces key parity —
 * which is the only thing it is here to enforce.
 */
export type FiltersI18nBundle = typeof en
