import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import { dmy, todayIso } from '@/modules/common/model/constants'
import type { Sector } from '@/modules/projects/model/types'
import { useReportData } from '../api/queries'
import { fileNameOf, rowsFor, sortRows } from '../model/report.rules'
import type {
  Compliance,
  GroupBy,
  ReportFilters,
  ReportFormat,
  ReportKind,
  ReportSearch,
} from '../model/types'
import { useFilterWords } from './use-report-filters'
import { useRunExport } from './use-run-export'

const filtersOf = (s: ReportSearch): ReportFilters => ({
  year: s.year,
  quarter: s.quarter,
  province_id: s.province_id,
  district_id: s.district_id,
  sector: s.sector,
  compliance: s.compliance,
  q: s.q,
})

/** The reports screen's state: filters in the URL, the data, the rows of the open report, exports. */
export function useReportPage(
  search: ReportSearch,
  kind: ReportKind | undefined
) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const navigate = useNavigate()
  const filters = filtersOf(search)
  const q = useDebounce(filters.q ?? '', 300) || undefined
  const words = useFilterWords(filters)
  const data = useReportData({ ...filters, q })
  const [exporting, setExporting] = useState<ReportFormat | null>(null)
  const runner = useRunExport()

  const go = (to: '/reports' | '/reports/view', patch: Partial<ReportSearch>) =>
    void navigate({
      to,
      search: (s: ReportSearch) => ({ ...s, page: undefined, ...patch }),
      replace: to === '/reports/view' && !!kind,
    })
  const setFilters = (patch: Partial<ReportFilters>) =>
    go(kind ? '/reports/view' : '/reports', patch)
  const open = (next: ReportKind | undefined, compliance?: Compliance) =>
    go(next ? '/reports/view' : '/reports', {
      kind: next,
      ...(compliance ? { compliance } : {}),
      group: undefined,
      sort: undefined,
    })

  const group: GroupBy = search.group ?? 'sector'
  const rows = kind
    ? sortRows(rowsFor(kind, data.data?.rows ?? []), search.sort)
    : (data.data?.rows ?? [])
  const isThisYear = words.year === new Date().getFullYear() && !filters.quarter
  const context = k('filter.context', {
    year: words.year,
    period: isThisYear
      ? `${words.period} ${k('filter.untilToday', { date: dmy(todayIso()) })}`
      : words.period,
    count: data.data?.rows.length ?? 0,
    at: data.data
      ? new Date(data.data.as_of).toLocaleString('en-GB', {
          dateStyle: 'short',
          timeStyle: 'short',
        })
      : '—',
  })

  /** A drilled sector also regroups by province; a drilled province regroups by sector. */
  const drill = (key: string) => {
    if (group === 'sector')
      return go('/reports/view', { sector: key as Sector, group: 'province' })
    const province = words.provinces.find((p) => p.name_lo === key)
    if (province)
      go('/reports/view', {
        province_id: province.id,
        district_id: undefined,
        group: 'sector',
      })
  }

  const exportKind = kind ?? 'OBLIGATION'
  return {
    filters,
    words,
    data,
    rows,
    group,
    context,
    setFilters,
    open,
    drill,
    setGroup: (g: GroupBy) => go('/reports/view', { group: g }),
    setPage: (page: number) =>
      void navigate({
        to: '/reports/view',
        search: (s: ReportSearch) => ({ ...s, page }),
        replace: true,
      }),
    toggleSort: () =>
      go('/reports/view', { sort: search.sort === 'asc' ? 'desc' : 'asc' }),
    preview: () =>
      void navigate({
        to: '/reports/preview',
        search: { ...filters, kind: exportKind },
      }),
    exportDialog: {
      format: exporting,
      setFormat: setExporting,
      kind: exportKind,
      fileName: fileNameOf(
        exportKind,
        exporting ?? 'XLSX',
        words.year,
        filters.quarter
      ),
      busy: runner.busy,
      create: (o: { summary: boolean; chart: boolean }) =>
        exporting &&
        runner.run(
          {
            kind: exportKind,
            format: exporting,
            filters,
            filter_label: words.label,
            ...o,
          },
          () => setExporting(null)
        ),
    },
  }
}
