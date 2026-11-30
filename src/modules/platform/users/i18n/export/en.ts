/**
 * Copy for the Platform Users module's own Export Data page (`/platform/users/export`).
 *
 * A THIRD bundle on the same `users.*` key path as `../en.ts` and `../import/en.ts` — i18next
 * deep-merges them. Split out for the same reason the import wizard was: keeps each bundle
 * small and reviewable on its own.
 *
 * The page reuses the shared `ExportEntitySection`/`ExportDateSection`/`ExportSummaryBar`
 * components, which read their own copy from `exportData.*` (`@/shared/i18n/export-data`) — only
 * the page-level strings live here.
 *
 * Deliberately NOT `as const` — that narrows every value to a literal and breaks the `lo`
 * bundle's `typeof en` annotation.
 */
export const en = {
  users: {
    export: {
      stepFilters: 'Filters',
      stepResult: 'Result',
      title: 'Export user data',
      description:
        'Pick what you need and download it as one Excel workbook — a sheet of your team members.',
      summary: {
        activeFilters_one: '{{count}} filter',
        activeFilters_other: '{{count}} filters',
      },
      entities: {
        Users: 'Users',
      },
      dates: {
        targetCreated: 'Date created',
        targetUpdated: 'Last updated',
      },
      provenance: {
        heading: 'Exported {{at}} from NAFRI.',
        dateRange: 'Date range ({{target}}): {{from}} to {{to}}',
        dateOpenStart: 'Date range ({{target}}): up to {{to}}',
        dateOpenEnd: 'Date range ({{target}}): from {{from}}',
        noDateRange: 'Date range: none',
        sheetLine: '{{sheet}}: {{matched}} of {{total}} rows{{filters}}',
        withFilters: ' — {{count}} filter(s) applied',
      },
      toast: {
        done: 'Workbook downloaded.',
        failed: 'Could not build the workbook.',
      },
      result: {
        title: 'Export complete',
        description: '{{rows}} rows across {{sheets}} sheets.',
        exportAgain: 'Export again',
        done: 'Done',
      },
    },
  },
}

export type UsersExportI18nBundle = typeof en
