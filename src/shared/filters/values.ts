import type {
  FilterField,
  FilterValue,
  FilterValues,
  NumberRange,
} from './types'

/**
 * Reading filter values, and the single definition of "this field is off".
 *
 * Every reader collapses its own flavour of empty to `undefined`: an unticked multiselect is `[]`,
 * a cleared select is `''` (the `FormSelect` clear sentinel resolves to that), a cleared number
 * input is `NaN` — RHF yields `NaN`, not `undefined`, for an emptied numeric field, which is the
 * bug that makes a hand-rolled `if (values.min)` silently drop every row. Deciding it here means a
 * predicate never has to, and never gets it wrong.
 */

export function readMulti(values: FilterValues, key: string): string[] {
  const value = values[key]
  if (!Array.isArray(value)) return []
  return value.filter((v) => typeof v === 'string' && v !== '')
}

export function readSelect(
  values: FilterValues,
  key: string
): string | undefined {
  const value = values[key]
  return typeof value === 'string' && value !== '' ? value : undefined
}

export function readText(
  values: FilterValues,
  key: string
): string | undefined {
  const value = values[key]
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** `undefined` = Any. Only an explicit `true`/`false` filters. */
export function readBool(
  values: FilterValues,
  key: string
): boolean | undefined {
  const value = values[key]
  return typeof value === 'boolean' ? value : undefined
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** `undefined` when neither bound is a usable number — an all-empty range must not filter. */
export function readRange(
  values: FilterValues,
  key: string
): NumberRange | undefined {
  const value = values[key]
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return undefined
  const min = finite((value as NumberRange).min)
  const max = finite((value as NumberRange).max)
  if (min === undefined && max === undefined) return undefined
  return { min, max }
}

/** Is this one field contributing anything? Drives the active-filter counts. */
export function isFieldActive(
  field: Pick<FilterField<never, never>, 'kind' | 'key'>,
  values: FilterValues
): boolean {
  switch (field.kind) {
    case 'multiselect':
      return readMulti(values, field.key).length > 0
    case 'select':
      return readSelect(values, field.key) !== undefined
    case 'text':
      return readText(values, field.key) !== undefined
    case 'boolean':
      return readBool(values, field.key) !== undefined
    case 'numberRange':
      return readRange(values, field.key) !== undefined
    default:
      return false
  }
}

export function countActiveFields(
  fields: readonly Pick<FilterField<never, never>, 'kind' | 'key'>[],
  values: FilterValues
): number {
  return fields.reduce(
    (total, field) => total + (isFieldActive(field, values) ? 1 : 0),
    0
  )
}

/** Every field back to "off" — what Reset writes, per entity. */
export function emptyValues(
  fields: readonly Pick<FilterField<never, never>, 'kind' | 'key'>[]
): FilterValues {
  const out: FilterValues = {}
  for (const field of fields) {
    const blank: FilterValue =
      field.kind === 'multiselect'
        ? []
        : field.kind === 'numberRange'
          ? {}
          : field.kind === 'text' || field.kind === 'select'
            ? ''
            : undefined
    out[field.key] = blank
  }
  return out
}
