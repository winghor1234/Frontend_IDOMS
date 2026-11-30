import type { CellValue } from '@/shared/export'
import type {
  DateBounds,
  EntityFilterConfig,
  FilterField,
  FilterOption,
  FilterValues,
} from '@/shared/filters'
import { matchesDateRange } from '@/shared/filters'
import type { TemplateColumn } from '@/shared/import'

/**
 * One entity's contribution to an export workbook.
 *
 * Each module publishes its own sheet from `export/export-sheet.ts`. Reusing the importer's
 * `columns` by reference is what makes a downloaded file re-importable — it is the same column
 * list on both sides, so it cannot drift.
 */

/**
 * Every sheet an export workbook can write. Widen this union when a module adds an export sheet:
 * `defineExportSheet` only accepts ids named here, which keeps the query keys, the filter form
 * and the workbook plan agreeing about which sheets exist.
 */
export type ExportSheetId = 'Users'

/**
 * Reference data every sheet's option lists and cell mappers can draw on, as id → label maps.
 * None is needed today (branches were removed); add a map here when a new sheet needs a lookup.
 */
export type ExportLookups = Readonly<
  Record<string, ReadonlyMap<string, string>>
>

export type ExportField<TRow> = FilterField<TRow, ExportLookups>

/** Which timestamp the global date range tests against. */
export type DateTarget = 'created_at' | 'updated_at'

export interface ExportFetchContext {
  signal?: AbortSignal
  onProgress?: (loaded: number, total: number) => void
}

export interface ExportLoadResult {
  rows: readonly unknown[]
  /** Server-reported total, which exceeds `rows.length` only when the row cap bit. */
  total: number
  truncated: boolean
}

export interface ChildExportSheet<TRow> {
  sheetName: string
  columns: TemplateColumn[]
  /** One parent row → its child rows. Emitted only for parents that survived filtering. */
  toRows: (row: TRow, lookups: ExportLookups) => Record<string, CellValue>[]
  /**
   * How many child rows a parent contributes, without building them.
   *
   * The footer's row count includes child sheets, and it recomputes on every keystroke — calling
   * `toRows` for it would allocate tens of thousands of cell objects per character typed just to
   * read `.length` off the result. Most are a one-liner. Defaults to `toRows(row).length` for a
   * child that has no cheaper answer.
   */
  countRows?: (row: TRow) => number
}

export interface ExportSheet<TRow> {
  id: ExportSheetId
  /** The module code gating this sheet. Same code the import sheet uses. */
  permission: string
  columns: TemplateColumn[]
  fetchAll: (ctx: ExportFetchContext) => Promise<ExportLoadResult>
  toCells: (row: TRow, lookups: ExportLookups) => Record<string, CellValue>
  /**
   * The row's timestamp for a given target, or `null` when this entity has none — in which case
   * the date range does not apply to it and the UI says so rather than silently exporting
   * everything.
   */
  dateOf: ((row: TRow, target: DateTarget) => string | null) | null
  filters: EntityFilterConfig<TRow, ExportLookups>
  /**
   * Sheets emitted alongside this one, each built from the parents that survived filtering.
   *
   * A LIST rather than a single child: an entity may fan out to several, and a workbook missing
   * any of them cannot be re-imported without losing that part of the tree.
   */
  children?: ChildExportSheet<TRow>[]
}

export interface SelectParams {
  values: FilterValues
  dateBounds: DateBounds | undefined
  dateTarget: DateTarget
  lookups: ExportLookups
}

export interface ChildSelection {
  sheetName: string
  columns: TemplateColumn[]
  rows: Record<string, CellValue>[]
}

export interface ExportSelection {
  rows: Record<string, CellValue>[]
  /** Empty when the sheet has no children. Never undefined, so callers need no guard. */
  children: ChildSelection[]
  matched: number
}

/**
 * What survived the filters, before any of it is turned into cells.
 *
 * The page needs the counts on every keystroke; the workbook needs the cells once, when Export is
 * pressed. Keeping those apart is why `match` hands back opaque row references rather than a
 * finished selection — at 2 000 rows per entity, materialising to count would allocate ~18 000
 * cell objects per character typed and throw all of them away.
 */
export interface MatchResult {
  /** Opaque to callers: only this sheet's own `materialize` knows what they are. */
  rows: readonly unknown[]
  matched: number
  /** Child rows these parents would contribute, across every child sheet. Counted, not built. */
  childRows: number
  /**
   * Cells those child rows would occupy.
   *
   * Summed per child rather than left as `childRows × someWidth`: with four children of different
   * widths there is no single width to multiply by, and the heavy-export warning would be wrong in
   * whichever direction the widest sheet happened to sit.
   */
  childCells: number
}

/**
 * A sheet with its row type sealed inside.
 *
 * A registry holds several sheets over unrelated row types; without this the array would have to
 * be typed `ExportSheet<any>[]` and every predicate and cell mapper would inherit that `any` the
 * moment it was read back out. The existential wrapper keeps the configs fully typed at the
 * point they are WRITTEN — which is the only place the row type is knowable, or useful — and hands
 * the registry an interface that no longer mentions it.
 */
export interface ExportSheetHandle {
  id: ExportSheetId
  permission: string
  columns: TemplateColumn[]
  fields: FilterField<never, never>[]
  /** False for an entity with no timestamp; the date range skips it. */
  hasDates: boolean
  /** The sheets emitted alongside this one, with their widths. Empty when it has none. */
  childSheets: { sheetName: string; columnCount: number }[]
  load: (ctx: ExportFetchContext) => Promise<ExportLoadResult>
  optionsFor: (
    key: string,
    rows: readonly unknown[],
    lookups: ExportLookups,
    t: (key: string) => string
  ) => FilterOption[]
  /** Filters only. Cheap enough to run on every keystroke across every entity. */
  match: (rows: readonly unknown[], params: SelectParams) => MatchResult
  /** Turns a `match` result into cells. Run once, when the workbook is built. */
  materialize: (matched: MatchResult, lookups: ExportLookups) => ExportSelection
}

export function defineExportSheet<TRow>(
  sheet: ExportSheet<TRow>
): ExportSheetHandle {
  // THE cast. It is sound because `rows` only ever reaches here from `sheet.fetchAll`, which
  // returns this sheet's own rows, and the page keeps rows keyed by sheet id. Confining it to one
  // function is the whole point: nothing downstream has to weaken a type to read the registry.
  const typed = (rows: readonly unknown[]): readonly TRow[] =>
    rows as readonly TRow[]

  return {
    id: sheet.id,
    permission: sheet.permission,
    columns: sheet.columns,
    fields: sheet.filters.fields as FilterField<never, never>[],
    hasDates: sheet.dateOf !== null,
    childSheets: (sheet.children ?? []).map((child) => ({
      sheetName: child.sheetName,
      columnCount: child.columns.length,
    })),

    load: sheet.fetchAll,

    optionsFor(key, rows, lookups, t) {
      const field = sheet.filters.fields.find((f) => f.key === key)
      if (!field || (field.kind !== 'select' && field.kind !== 'multiselect')) {
        return []
      }
      return field.options({ rows: typed(rows), lookups, t })
    },

    match(rows, { values, dateBounds, dateTarget, lookups }) {
      const { dateOf } = sheet
      const kept = typed(rows).filter(
        (row) =>
          (dateOf === null ||
            matchesDateRange(dateBounds, dateOf(row, dateTarget))) &&
          sheet.filters.predicate(row, values)
      )

      let childRows = 0
      let childCells = 0
      for (const child of sheet.children ?? []) {
        const count =
          child.countRows ?? ((row: TRow) => child.toRows(row, lookups).length)
        let rowsHere = 0
        for (const row of kept) rowsHere += count(row)
        childRows += rowsHere
        childCells += rowsHere * child.columns.length
      }

      return { rows: kept, matched: kept.length, childRows, childCells }
    },

    materialize(matched, lookups) {
      const kept = typed(matched.rows)
      return {
        rows: kept.map((row) => sheet.toCells(row, lookups)),
        matched: kept.length,
        // Only the surviving parents contribute children — a child sheet listing rows for parents
        // that are not in the workbook cannot be re-imported.
        children: (sheet.children ?? []).map((child) => ({
          sheetName: child.sheetName,
          columns: child.columns,
          rows: kept.flatMap((row) => child.toRows(row, lookups)),
        })),
      }
    },
  }
}
