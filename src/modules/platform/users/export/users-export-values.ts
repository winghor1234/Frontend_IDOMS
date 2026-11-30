import type { ExportSheetId } from '@/shared/export/sheet/export-sheet'
import type {
  ExportEntityValues,
  ExportFormValues,
} from '@/shared/export/sheet/values'
import { countActiveFields, emptyValues } from '@/shared/filters'

import { USERS_EXPORT_SHEETS } from './users-export-sheets'

/**
 * The Users Export Data page's filter-values helpers, scoped to `USERS_EXPORT_SHEETS`.
 *
 * `ExportFormValues`/`ExportEntityValues` are generic over which sheets exist; these functions are
 * the registry-bound half.
 */

export function defaultUsersExportValues(
  allowed: ReadonlySet<ExportSheetId>
): ExportFormValues {
  const entities: Record<string, ExportEntityValues> = {}
  for (const sheet of USERS_EXPORT_SHEETS) {
    entities[sheet.id] = {
      // Everything the operator is allowed to read starts ticked: the common case is "give me
      // the roster", and unticking a sheet is less work than ticking one.
      included: allowed.has(sheet.id),
      filters: emptyValues(sheet.fields),
    }
  }
  return { dateRange: undefined, dateTarget: 'created_at', entities }
}

export function usersEntityValues(
  values: ExportFormValues,
  id: ExportSheetId
): ExportEntityValues {
  return values.entities[id] ?? { included: false, filters: {} }
}

/** How many filters this one entity is applying. Drives the per-section badge. */
export function usersActiveCountFor(
  values: ExportFormValues,
  id: ExportSheetId
): number {
  const sheet = USERS_EXPORT_SHEETS.find((s) => s.id === id)
  if (!sheet) return 0
  return countActiveFields(sheet.fields, usersEntityValues(values, id).filters)
}

/**
 * The number on the header badge: every set field across every INCLUDED sheet, plus one for the
 * date range.
 */
export function usersTotalActiveCount(values: ExportFormValues): number {
  const dates = values.dateRange?.from || values.dateRange?.to ? 1 : 0
  return USERS_EXPORT_SHEETS.reduce(
    (total, sheet) =>
      total +
      (usersEntityValues(values, sheet.id).included
        ? countActiveFields(
            sheet.fields,
            usersEntityValues(values, sheet.id).filters
          )
        : 0),
    dates
  )
}

export function usersIncludedIds(values: ExportFormValues): Set<ExportSheetId> {
  const ids = new Set<ExportSheetId>()
  for (const sheet of USERS_EXPORT_SHEETS) {
    if (usersEntityValues(values, sheet.id).included) ids.add(sheet.id)
  }
  return ids
}
