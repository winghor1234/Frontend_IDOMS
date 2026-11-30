import { USERS_EXPORT } from './export-sheet'

/**
 * The Platform Users module's Export Data workbook. A registry rather than a bare constant so the
 * page, the row loader and the filter helpers all iterate one list: adding a second sheet is one
 * entry here (plus its id in `ExportSheetId`), and every consumer picks it up.
 */
export const USERS_EXPORT_SHEETS = [USERS_EXPORT] as const
