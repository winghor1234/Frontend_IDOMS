import { downloadSheetCsv } from '@/shared/export/sheet/csv'

import type { PlatformMember } from '../api/types'
import { USERS_EXPORT } from '../export/export-sheet'

/**
 * Download the selected members as CSV.
 *
 * `USERS_EXPORT`'s columns, which are the users importer's — so the file re-imports, which the
 * hand-written `Name, Email, Phone, Role, …` header row it replaces never could.
 */
export function exportUsersCsv(items: PlatformMember[]): void {
  downloadSheetCsv('platform-users', USERS_EXPORT, items, {})
}
