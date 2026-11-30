import type { DateBounds, FilterValues } from '@/shared/filters'

import type { DateTarget } from './export-sheet'

/**
 * The whole export panel as one form value.
 *
 * Deliberately NOT behind a zod resolver, unlike every other form in this app. A resolver earns
 * its place when input can be invalid; nothing here can be. Every control is a picker over a
 * closed set or a numeric bound, "unset" is a first-class value on all of them, and the only
 * cross-field rule (a reversed min/max) is better answered by returning no rows than by blocking
 * the export behind a validation message. What a resolver would add is a second definition of
 * every filter's shape, kept in step by hand with `shared/filters`.
 */

export interface ExportEntityValues {
  /** Unticked entities are neither fetched nor written. */
  included: boolean
  filters: FilterValues
}

export interface ExportFormValues {
  dateRange: DateBounds | undefined
  dateTarget: DateTarget
  /** Keyed by `ExportSheetId`; RHF paths read `entities.Users.filters.role`. */
  entities: Record<string, ExportEntityValues>
}
