/**
 * A declarative filter schema.
 *
 * Roughly thirty list pages in this app hand-roll an `<XListFilters>` component — a bespoke grid
 * of `<Select>`s wired to a bespoke state hook, re-solving the same problem each time with a
 * slightly different idea of what an empty value means. This is the shared alternative: an entity
 * declares WHICH fields it filters on and HOW a row is tested, and one renderer turns that into
 * controls.
 *
 * Two things are deliberately not what a first sketch would reach for:
 *
 * `options` is a FUNCTION OF A CONTEXT, not a static array and not a bare thunk. The real option
 * sets come from two different places and neither is knowable when the config is defined: FK
 * filters (role, branch, department) need the org's lookup data, and free-text columns
 * (a `String` column, not an FK) can only be enumerated from the rows themselves. A thunk cannot reach either, because these configs are
 * module-level constants evaluated at import time, long before any of it is fetched.
 *
 * `label` is an I18N KEY, not display text. This app ships every language in a single `translation`
 * namespace; a literal here would be the one untranslated string on the page.
 */

export interface FilterOption {
  value: string
  label: string
}

/** What an `options` function is handed: this entity's loaded rows, plus shared reference data. */
export interface FilterOptionContext<TRow, TLookups> {
  rows: readonly TRow[]
  lookups: TLookups
  /**
   * The translator, because an option list mixes two kinds of label and only the source knows
   * which is which: a category or brand option is a NAME and must be shown verbatim, while a
   * status or station option is a wire token with a translation already living in some module's
   * bundle. Resolving here keeps the renderer from having to guess.
   */
  t: (key: string) => string
}

export type OptionSource<TRow, TLookups> = (
  ctx: FilterOptionContext<TRow, TLookups>
) => FilterOption[]

/** Inclusive on both ends; either side may be absent. */
export interface NumberRange {
  min?: number
  max?: number
}

export type FilterField<TRow, TLookups> =
  | {
      kind: 'select'
      key: string
      label: string
      options: OptionSource<TRow, TLookups>
      placeholder?: string
    }
  | {
      kind: 'multiselect'
      key: string
      label: string
      options: OptionSource<TRow, TLookups>
      placeholder?: string
    }
  | {
      /**
       * Three-state, not a switch. A switch can only express "on" and "off", and "off" would have
       * to double as "don't filter" — which makes "show me only the INACTIVE units" unaskable.
       * `undefined` is Any; the two labels default to Yes/No but a domain pair reads better
       * (`system` / `custom`).
       */
      kind: 'boolean'
      key: string
      label: string
      trueLabel?: string
      falseLabel?: string
    }
  | {
      kind: 'numberRange'
      key: string
      label: string
      /** `kip` renders the whole-kip hint; LAK has no minor unit, so no decimals are offered. */
      unit?: 'kip' | 'plain'
      step?: number
    }
  | { kind: 'text'; key: string; label: string; placeholder?: string }

/** A filter value as it lives in the form. `undefined` always means "this field is off". */
export type FilterValue = string | string[] | boolean | NumberRange | undefined

export type FilterValues = Record<string, FilterValue>

export interface EntityFilterConfig<TRow, TLookups> {
  fields: FilterField<TRow, TLookups>[]
  /**
   * Does this row survive? Called with the whole value bag rather than one field at a time so a
   * predicate can express a rule spanning two controls. Read values through `values.ts`'s readers,
   * never off the bag directly — that is where "unset means ignored" is decided, once.
   */
  predicate: (row: TRow, values: FilterValues) => boolean
}
