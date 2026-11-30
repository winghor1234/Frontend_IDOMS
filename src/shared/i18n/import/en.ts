/**
 * App-wide chrome for the generic Excel import wizard (`import.*`), shared by
 * `@/shared/import` so every module's import wizard reads the same controls. Canonical shape:
 * the `lo` bundle is typed as `ImportChromeI18nBundle`. Merged into the global
 * `translation` namespace by `core/i18n/register-all`.
 */
export const en = {
  import: {
    /**
     * The reference-data picker (`shared/import/reference`), shared by the import and export pages
     * that offer it. Lives here rather than in a module because two pages in different modules
     * render the same component.
     */
    downloadTemplate: 'Download template',
    steps: { upload: 'Upload', result: 'Result' },
    upload: {
      description:
        'Download the template, fill in one row per record, then upload the .xlsx file to preview the changes before importing.',
      drop: 'Drop your .xlsx file here',
      hint: 'Only .xlsx spreadsheets are accepted',
      browse: 'Browse file',
      replace: 'Replace file',
      parsing: 'Reading your spreadsheet…',
    },
    /**
     * The review grid's submit bar. Shared rather than per module because these four sentences were
     * already duplicated word-for-word between menus and products under different names — writing
     * them again for each new importer would be sixty translated strings for zero variation.
     */
    footer: {
      importValid_one: 'Import {{count}} row',
      importValid_other: 'Import {{count}} rows',
      nothingValid: 'Fix at least one row to import',
      skippedNotice_one:
        '{{count}} row will be skipped — fix it, or import the rest without it.',
      skippedNotice_other:
        '{{count}} rows will be skipped — fix them, or import the rest without them.',
      uploadDifferent: 'Upload a different file',
    },
    /**
     * Backend rejection codes whose sentence is genuinely the same in every importer. A module's own
     * `modules.<m>.import.serverErrors.*` wins over these; see `shared/import/review/server-message`.
     *
     * `duplicateInFile` is raised by the shared import runner, so it belongs to no module at all.
     */
    serverErrors: {
      // Raised by every importer that has a `barcode` column: the shape check runs in the dry
      // run so a mistyped check digit names the one bad cell, rather than throwing a 422 from
      // `*.barcode-guard.ts` that would kill the whole chunk at commit.
      barcodeInvalid:
        '“{{value}}” is not a usable scan code — check it for spaces or a mistyped check digit.',
      branchNotFound: 'No branch named “{{value}}” in this organisation',
      barcodeForbidden:
        'Changing the barcode “{{value}}” needs this module’s barcode permission.',
      branchBarcodeNotFound: 'No branch has the barcode “{{value}}”.',
      barcodeConflict:
        '“{{value}}” already belongs to another record — a scan code is unique across your organisation.',
      // Raised by the shared trashed-conflict mapper, so it belongs to every importer at once:
      // a soft-deleted row still owns its barcode / code / email, and the unique index is not
      // partial on `deleted_at`. Only fires on the WRITE, so no dry run can warn about it first.
      conflict_with_trashed:
        '“{{value}}” is still held by “{{trashed_label}}” in the trash. Restore that record, or delete it permanently, before using this value again.',
      duplicateInFile:
        'An earlier row in this file already uses this key — only the first one is imported.',
      NOT_ATTEMPTED: 'Not attempted — the import stopped before this row.',
    },
    preview: {
      rowColumn: 'Row',
    },
    /**
     * A child row a parser could not use and left out — `SkippedRowsAlert`'s two sentences.
     * Moved here from `modules.setupImport.*` so `products/import` — which is not a setup-import
     * consumer — can render the same banner over its own Variants/Packs/ProductStock rows.
     */
    skipped: {
      rows_one:
        '{{count}} row could not be used and was left out. Everything else in your file still imports:',
      rows_other:
        '{{count}} rows could not be used and were left out. Everything else in your file still imports:',
      more: '…and {{count}} more.',
    },
    summary: {
      created: 'Created: {{count}}',
      updated: 'Updated: {{count}}',
      failed: 'Failed: {{count}}',
      notAttempted: 'Not sent: {{count}}',
      sheetCount_one: '{{count}} row on {{sheet}}',
      sheetCount_other: '{{count}} rows on {{sheet}}',
      willCreateLabel: 'will be created',
      willUpdateLabel: 'will be updated',
      needsAttentionLabel: 'need attention',
      description:
        'Check these numbers before you continue — if the template’s example rows are still in your file, they will be imported too.',
      checking: 'Checking your file against your existing data…',
    },
    filters: {
      all: 'All',
      willCreate: 'New',
      willUpdate: 'Updates',
      needsAttention: 'Needs attention',
      search: 'Search by name or email',
      showing: 'Showing {{shown}} of {{total}}',
      nextIssue: 'Next issue',
      noMatches: 'No rows match this filter.',
    },
    progress: {
      importing: 'Importing {{done}} of {{total}}…',
      keepOpen: 'Keep this page open until it finishes.',
      tally: '{{created}} created · {{updated}} updated · {{failed}} failed',
      stop: 'Stop importing',
      stopHint: 'Rows that have already been imported stay imported.',
    },
    result: {
      title: 'Import complete',
      description: 'Your file has been imported.',
      allFailed: 'No rows were imported. Fix the errors below and try again.',
      stoppedTitle: 'Import stopped',
      stoppedDescription_one:
        '{{imported}} rows were imported before it stopped. {{count}} row was never sent — it is listed below and included in the download.',
      stoppedDescription_other:
        '{{imported}} rows were imported before it stopped. {{count}} rows were never sent — they are listed below and included in the download.',
      notAttemptedRows: 'Rows {{from}}–{{to}} were not sent.',
      failedRows: 'Rows that could not be imported',
      warnings: 'Imported with warnings',
      downloadFailed: 'Download the rows that failed',
      downloadFailedHint:
        'Opens a spreadsheet with just those rows, in the same format — fix them and upload it again.',
      fixRemaining: 'Fix the failed rows',
    },
    leaveGuard: {
      title: 'Leave without importing?',
      description:
        "Your edited rows haven't been imported yet. If you leave now, your changes will be discarded.",
      confirm: 'Leave without importing',
      committing: {
        title: 'Leave while importing?',
        description:
          "The import is still running. Rows already imported stay in place, but you won't see the result if you leave now.",
        confirm: 'Leave anyway',
      },
    },
    errors: {
      unreadableFile: 'That file could not be read as an .xlsx spreadsheet.',
      noSheet: 'The sheet “{{sheet}}” was not found in this file.',
      noRows: 'No rows were found in the file.',
      tooManyRows:
        'This file has {{count}} rows — an import is limited to {{max}}. Split it into smaller files.',
      unknownColumns:
        'These columns on “{{sheet}}” were not recognised: {{columns}}. Download a fresh template if you renamed them.',
      missingName: 'Row {{row}} on “{{sheet}}” has no name.',
      badNumber: '“{{value}}” is not a number.',
      groupedNumber:
        '“{{value}}” looks like a grouped number. Write it without separators — 25000, not 25.000.',
      badChoice: '“{{value}}” is not one of the allowed values ({{allowed}}).',
      replaceWithSkippedRows:
        '{{sheet}} had rows that could not be used. Turning this on could delete what those rows were meant to keep — re-upload a clean file first.',
      noHeaderRow:
        'No recognizable header row on the {{sheet}} sheet — expected at least: {{expected}}.',
      badBoolean: '“{{value}}” must be true or false.',
      duplicateKey: 'Another row already uses “{{value}}”.',
    },
    actions: {
      continue: 'Continue',
      import: 'Import',
      back: 'Back',
      done: 'Done',
      importAnother: 'Import another file',
    },
    toast: {
      templateFailed: 'Could not download the template',
    },
  },
}

export type ImportChromeI18nBundle = typeof en
