import { downloadBlob } from '@/core/utils/download'

import { buildTemplateWorkbook, type TemplateSpec } from './template'

/**
 * Re-emit a subset of an import as a fresh `.xlsx` in the SAME template shape.
 *
 * Without this, a partial import ends with a list of row numbers on screen and the operator hand-
 * hunting them in their own file — the most tedious part of any bulk import, and the point where
 * people give up and go back to typing products in one at a time. With it, "download the failures,
 * fix them, re-upload" is the loop.
 *
 * Lives beside `template.ts` deliberately: this is that file's inverse and must be built from the
 * same {@link TemplateSpec}, or the export drifts out of shape from the template it claims to match
 * and the re-upload fails on unknown headers.
 */

/** Rows to write, keyed by sheet name. Sheets absent from the spec are ignored. */
export type FailedRowsBySheet = Record<
  string,
  Record<string, string | number | null>[]
>

/**
 * Build a workbook with the spec's sheets and headers, carrying `rowsBySheet` as the data.
 *
 * Example rows are dropped — re-exporting the template's "Espresso / Iced Latte" samples alongside
 * the operator's real failures would be actively confusing. Dropdowns and the Instructions sheet
 * are kept, because the file exists to be edited and re-uploaded.
 */
export function buildFailedRowsSpec(
  spec: TemplateSpec,
  rowsBySheet: FailedRowsBySheet,
  fileName: string
): TemplateSpec {
  /**
   * The single-sheet form has to be handled explicitly. Mapping over an absent `spec.sheets` yields
   * `[]`, and `normalizeSheets` treats an empty array as "not multi-sheet" — so it would fall back
   * to the spec's own `exampleRows` and hand the operator a file of the TEMPLATE's samples, labelled
   * as their failures.
   */
  if (!spec.sheets?.length) {
    return {
      ...spec,
      exampleRows: spec.sheetName ? (rowsBySheet[spec.sheetName] ?? []) : [],
      fileName,
    }
  }

  const sheets = spec.sheets.map((sheet) =>
    // A `Ref*` sheet is passed through untouched: its rows are the org's real values, which the
    // other sheets' dropdowns point AT. Blanking them like a data sheet's samples is what turns a
    // "fix your failures" download into one with eight empty dropdown ranges.
    sheet.referenceData
      ? sheet
      : { ...sheet, exampleRows: rowsBySheet[sheet.sheetName] ?? [] }
  )
  return { ...spec, sheets, fileName }
}

/** Build the workbook and trigger the download. */
export async function downloadFailedRows(
  spec: TemplateSpec,
  rowsBySheet: FailedRowsBySheet,
  fileName: string
): Promise<void> {
  const blob = await buildTemplateWorkbook(
    buildFailedRowsSpec(spec, rowsBySheet, fileName)
  )
  downloadBlob(fileName, blob)
}
