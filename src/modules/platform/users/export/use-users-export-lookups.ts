import type { ExportLookups } from '@/shared/export/sheet/export-sheet'

/**
 * Reference data the Users Export Data page's sheets read. None today: the role filter derives
 * its options from the loaded rows (see the sheet's own file), and branches were removed.
 */
export interface UsersExportLookupsState {
  lookups: ExportLookups
  isLoading: boolean
}

const NO_LOOKUPS: ExportLookups = {}

export function useUsersExportLookups(): UsersExportLookupsState {
  return { lookups: NO_LOOKUPS, isLoading: false }
}
