import { downloadRowsCsv, fromColumns } from '@/shared/utils/to-csv'

import type { ExportLookups, ExportSheetHandle } from './export-sheet'

/**
 * A list page's CSV download: the module's Excel export, minus the workbook.
 *
 * One column list, one set of cell mappers, two file formats. Before this, a module's list page
 * and its export page disagreed about what a row even contains — the CSV carried Title Case
 * headers and prose values (`Main outlet: Yes`) that the module's own importer could not read
 * back, while the `.xlsx` two clicks away carried the importable ones.
 *
 * Deliberately NOT filtered or paged: it writes exactly the `items` the caller hands it, which is
 * the page the operator is looking at. The Export Data page is where you go for the whole entity
 * with filters — this is "give me what is on screen, in a spreadsheet".
 */
export function downloadSheetCsv<T>(
  filenamePrefix: string,
  sheet: ExportSheetHandle,
  items: readonly T[],
  lookups: ExportLookups
): void {
  // `materialize` takes the erased `MatchResult` the export page builds; the counts are only read
  // by the workbook writer's progress reporting, so a CSV can hand it the rows and zeroes.
  const cells = sheet.materialize(
    { rows: items, matched: items.length, childRows: 0, childCells: 0 },
    lookups
  ).rows
  const byItem = new Map<T, Record<string, unknown>>(
    items.map((item, index) => [item, cells[index] ?? {}])
  )
  downloadRowsCsv(
    filenamePrefix,
    [...items],
    fromColumns<T>(sheet.columns, (item) => byItem.get(item) ?? {})
  )
}
