import { FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { KpiCard } from '@/modules/common/components/kpi-card'
import { PillButton } from '@/modules/common/components/pills'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { reportsApi } from '../api/client'
import { useCollectionReportQuery } from '../api/queries'
import { GroupDetail } from '../components/group-detail'
import {
  Amounts,
  Legend,
  MoneyBar,
  maxTotal,
  useGroupLabel,
  widthOf,
} from '../components/money-bar'
import type { CollectionParams, ReportGroupBy } from '../model/types'

/** ລາຍງານ — prototype `repV1` (groups); a group opens `GroupDetail`. */
export function ReportsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const label = useGroupLabel()
  const [group, setGroup] = useState<ReportGroupBy>('sector')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const params: CollectionParams = {
    group,
    from: from || undefined,
    to: to || undefined,
  }
  const report = useCollectionReportQuery(params)
  const r = report.data

  async function exportXlsx() {
    setExporting(true)
    try {
      await reportsApi.downloadXlsx(params)
    } catch {
      toast.error(t('modules.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  if (open !== null)
    return (
      <div className="print-area space-y-5 bg-background">
        <GroupDetail
          params={params}
          groupKey={open}
          title={label(group, open)}
          onBack={() => setOpen(null)}
        />
      </div>
    )

  return (
    <div className="print-area space-y-5 bg-background">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title={k('title')}
          description={k('subtitle', {
            by: k(`by.${group}`),
            date: dmy(r?.as_of ?? todayIso()),
          })}
        />
        <div className="flex flex-wrap items-end gap-2 print:hidden">
          <DateField
            id="rp-from"
            label={k('from')}
            value={from}
            max={to}
            onChange={setFrom}
          />
          <DateField
            id="rp-to"
            label={k('to')}
            value={to}
            min={from}
            onChange={setTo}
          />
          <Button variant="outline" onClick={exportXlsx} disabled={exporting}>
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="mr-2 h-4 w-4" />
            )}
            {k('excel')}
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> {k('print')}
          </Button>
        </div>
      </div>

      {report.isLoading ? (
        <LoadingState />
      ) : report.isError || !r ? (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => report.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      ) : (
        <>
          {(r.from || r.to) && (
            <p className="m-0 text-muted-foreground text-sm">
              {k('range', {
                from: r.from ? dmy(r.from) : '…',
                to: r.to ? dmy(r.to) : '…',
              })}
            </p>
          )}

          <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
            <KpiCard
              tone="ink"
              label={k('kpi.companies')}
              value={k('companiesN', { count: r.totals.companies })}
              note={k('groupsN', {
                count: r.totals.groups,
                by: k(`unit.${group}`),
              })}
            />
            <KpiCard
              tone="ink"
              label={k('kpi.total')}
              value={kip(r.totals.total)}
              note={k('obligationsN', { count: r.totals.obligations })}
            />
            <KpiCard
              label={k('kpi.paid')}
              value={kip(r.totals.paid)}
              note={k('companiesN', { count: r.totals.paid_companies })}
            />
            <KpiCard
              tone="warn"
              label={k('kpi.chased')}
              value={k('companiesN', { count: r.totals.chased_companies })}
              note={k('ofAll', { count: r.totals.companies })}
            />
            <KpiCard
              tone="bad"
              label={k('kpi.outstanding')}
              value={kip(r.totals.outstanding)}
              note={k('excludesPending')}
            />
          </div>

          <div className="flex flex-wrap gap-1.5 print:hidden">
            {(['sector', 'province'] as const).map((g) => (
              <PillButton
                key={g}
                pressed={group === g}
                onClick={() => setGroup(g)}
              >
                {k(`tab.${g}`)}
              </PillButton>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {r.groups.map((g) => (
              <Chip key={g.key} tone="accent">
                {label(group, g.key)} · <b className="ml-1">{g.companies}</b>
                &nbsp;{k('companies')}
              </Chip>
            ))}
          </div>

          <Legend hint={k('clickHint')} />

          {r.groups.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              {k('empty')}
            </div>
          ) : (
            r.groups.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => setOpen(g.key)}
                className="block w-full rounded-2xl border bg-card p-4 text-left shadow-(--e2) transition hover:border-primary"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <b>{label(group, g.key)}</b>
                  <span className="flex items-baseline gap-1.5">
                    <b className="text-2xl">{g.companies}</b>
                    <span className="text-muted-foreground text-sm">
                      {k('companiesChased', { count: g.chased_companies })}
                    </span>
                  </span>
                </div>
                <MoneyBar m={g} width={widthOf(g.total, maxTotal(r.groups))} />
                <Amounts m={g} />
              </button>
            ))
          )}
        </>
      )}
    </div>
  )
}

function DateField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: string
  min?: string
  max?: string
  onChange: (v: string) => void
}) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </label>
      <Input
        id={id}
        type="date"
        value={value}
        min={min || undefined}
        max={max || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
