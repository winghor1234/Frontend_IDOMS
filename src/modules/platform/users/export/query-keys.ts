import { moduleKey } from '@/core/api/query-keys'
import type { ExportSheetId } from '@/shared/export/sheet/export-sheet'

/**
 * Query keys for the Users Export Data page's bulk row loads.
 */
const root = moduleKey('platform-users-export')

export const usersExportKeys = {
  all: root,
  rows: () => [...root, 'rows'] as const,
  sheetRows: (id: ExportSheetId) => [...root, 'rows', id] as const,
}
