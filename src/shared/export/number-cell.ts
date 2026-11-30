/**
 * Numbers as spreadsheet cells.
 *
 * The rule this file exists for: **no trailing `.00`**. An integer must land in the cell as an
 * integer, a decimal must keep only the digits it really has, and nothing may acquire a fixed
 * two-place format on the way out.
 *
 * The way to get that is not to format anything. A number written as a JS `number` under the
 * `General` format renders as `25000` and `2.5` — Excel prints exactly the digits the value
 * carries. Writing the same values as pre-formatted STRINGS is what produces `250.00`, and it
 * also costs the file its numeric sort and its SUM. So: real numbers, `General`, no `toFixed`.
 *
 * `NUMBER_FORMAT` is pinned onto numeric columns rather than left to inherit, because exceljs
 * carries a column style forward and a single styled cell upstream would re-format the column.
 */

/** The one number format any exported numeric column gets. */
export const NUMBER_FORMAT = 'General'

/**
 * Binary floats do not round-trip: `0.1 + 0.2` is `0.30000000000000004`, and a currency
 * conversion factor divided out in JS lands on values like `2.9999999999999996`. Nine places is
 * past every real precision in this data (the widest is `conversion_factor`, `Decimal(18, 9)`)
 * and short enough to erase the noise.
 */
const MAX_DECIMALS = 9

/**
 * A numeric value as a cell: a real `number`, or `null` for "leave the cell empty".
 *
 * `null` rather than `0` for absent values on purpose — a blank `cost_per_unit` and a genuine
 * zero cost are different facts, and collapsing them silently rewrites data on the round-trip
 * back through the importer.
 */
export function toNumberCell(
  value: number | string | null | undefined
): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return null
  if (Number.isInteger(n)) return n
  // Strip float noise, then drop the trailing zeros `toFixed` just added.
  return Number.parseFloat(n.toFixed(MAX_DECIMALS))
}

/**
 * A number rendered as text, for the rare cell that must not be numeric (an id, a code that
 * happens to be digits). Same no-trailing-zeros rule, applied to the string form.
 */
export function toNumberText(
  value: number | string | null | undefined
): string {
  const n = toNumberCell(value)
  return n === null ? '' : String(n)
}
