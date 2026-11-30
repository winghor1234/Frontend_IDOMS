/**
 * Copy for the shared Export Data chrome (`ExportDateSection`, `ExportEntitySection`,
 * `ExportSummaryBar`) and for the member filters the Users export sheet offers, merged into the
 * global `translation` namespace by `core/i18n/register-all` and resolved as `exportData.*`.
 *
 * `fields.*` and `values.*` are referenced from each module's `export/export-sheet.ts` as plain
 * key strings — a filter config carries an i18n KEY, never display text, so the labels for every
 * entity's filters resolve here rather than being scattered across bundles in a language the
 * operator may not read.
 */
export const en = {
  exportData: {
    dates: {
      title: 'Date range',
      description: 'Applies to every entity below.',
      rangeLabel: 'Between',
      placeholder: 'Any date',
      targetLabel: 'Match on',
      targetCreated: 'Date created',
      targetUpdated: 'Last updated',
      openEnded:
        'Leave either side empty for an open-ended range — everything after a start date, or everything before an end date.',
      noDates: 'No date on {{entities}} — exported in full.',
    },
    presets: {
      today: 'Today',
      last7: 'Last 7 days',
      last30: 'Last 30 days',
      thisMonth: 'This month',
      lastMonth: 'Last month',
      last90: 'Last 90 days',
      clear: 'Any date',
    },
    section: {
      include: 'Include {{name}}',
      matched: '{{matched}} of {{total}}',
      loading: 'Loading {{loaded}}…',
      failed: 'Could not load',
      retry: 'Retry',
      filterCount_one: '{{count}} filter',
      filterCount_other: '{{count}} filters',
      noPermission: 'You do not have access to this module.',
      excluded: 'Not included in the export',
      noDateField:
        'This entity has no date — the range above does not apply to it.',
      truncated:
        'Only the first {{limit}} rows were loaded. Narrow the filters to be sure of what you are exporting.',
      empty:
        'No rows match these filters. The sheet is still written, with just its headers.',
    },
    summary: {
      rows_one: '{{count}} row',
      rows_other: '{{count}} rows',
      across_one: 'across {{count}} sheet',
      across_other: 'across {{count}} sheets',
      heavy: 'This is a large export — it may take a few seconds to build.',
      writing: 'Writing {{sheet}} — {{index}} of {{total}}',
      noReimport:
        'Too many rows in {{sheets}} to upload back — the import reads {{max}} rows per sheet. Narrow the filters if you need to re-import.',
      nothing: 'Nothing selected',
      export: 'Export workbook',
      exporting: 'Building…',
      reset: 'Reset filters',
      activeFilters_one: '{{count}} filter',
      activeFilters_other: '{{count}} filters',
    },
    fields: {
      role: 'Role',
      status: 'Status',
      branch: 'Branch',
      owner: 'Owner',
      mfa: 'Two-factor',
    },
    values: {
      owner: 'Owner',
      member: 'Member',
      mfaOn: 'On',
      mfaOff: 'Off',
    },
  },
}

export type ExportDataI18nBundle = typeof en
