import { Link } from '@tanstack/react-router'
import { ArrowLeft, FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { buildApiUrl } from '@/core/api/build-api-url'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { tokenStorage } from '@/core/auth/token'
import { cn } from '@/core/utils/cn'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  useCollectionDetailQuery,
  useCollectionReportQuery,
} from '../api/queries'
import { ObligationStatusChip } from '../components/obligation-status-chip'
import { Chip } from '../components/status-chip'
import { dmy } from '../model/constants'
import { kip, type ObligationStatus } from '../model/obligation-types'
import {
  type CollectionParams,
  NO_KEY,
  type ReportGroupBy,
  type ReportMoney,
} from '../model/report-types'

/** Bar colours of the prototype: received · waiting for finance · still owed. */
const PAID = 'var(--primary)'
const PENDING = '#175cd3'
const OWED = '#e08a2e'

const card = 'rounded-2xl border bg-card shadow-(--e2)'

/** Name of a group: sector code → its label; province name as is; `-` → "not set". */
function useGroupLabel() {
  const { t } = useTranslation()
  return (by: ReportGroupBy, key: string) =>
    key === NO_KEY
      ? t('modules.reports.notSet')
      : by === 'sector'
        ? t(`modules.projects.sector.${key}`, { defaultValue: key })
        : key
}

async function downloadXlsx(params: CollectionParams) {
  const token = tokenStorage.getAccessToken()
  const r = await fetch(
    buildApiUrl(`${endpoints.reports.collectionXlsx}${toQuery(params)}`),
    {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  )
  if (!r.ok) throw new Error(String(r.status))
  const name =
    /filename="([^"]+)"/.exec(
      r.headers.get('Content-Disposition') ?? ''
    )?.[1] ?? 'report.xlsx'
  const url = URL.createObjectURL(await r.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** ລາຍງານ — prototype `repV1` (groups) and `repV` (one group's companies). */
export function ReportsPage() {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.reports.${s}`, o)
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

  async function exportXlsx() {
    setExporting(true)
    try {
      await downloadXlsx(params)
    } catch {
      toast.error(t('modules.projects.common.loadError'))
    } finally {
      setExporting(false)
    }
  }

  const tools = (
    <div className="flex flex-wrap items-end gap-2 print:hidden">
      <div className="grid gap-1">
        <label htmlFor="rp-from" className="text-muted-foreground text-xs">
          {k('from')}
        </label>
        <Input
          id="rp-from"
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => setFrom(e.target.value)}
        />
      </div>
      <div className="grid gap-1">
        <label htmlFor="rp-to" className="text-muted-foreground text-xs">
          {k('to')}
        </label>
        <Input
          id="rp-to"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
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
  )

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

  const r = report.data
  return (
    <div className="print-area space-y-5 bg-background">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title={k('title')}
          description={k('subtitle', {
            by: k(`by.${group}`),
            date: dmy(r?.as_of ?? new Date().toISOString().slice(0, 10)),
          })}
        />
        {tools}
      </div>

      {report.isLoading ? (
        <LoadingState />
      ) : report.isError || !r ? (
        <EmptyState
          title={t('modules.projects.common.loadError')}
          action={
            <Button onClick={() => report.refetch()}>
              {t('modules.projects.common.retry')}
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

          {/* .kpis */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
            <Kpi
              label={k('kpi.companies')}
              value={k('companiesN', { count: r.totals.companies })}
              note={k('groupsN', {
                count: r.totals.groups,
                by: k(`unit.${group}`),
              })}
              ink
            />
            <Kpi
              label={k('kpi.total')}
              value={kip(r.totals.total)}
              note={k('obligationsN', { count: r.totals.obligations })}
              ink
            />
            <Kpi
              label={k('kpi.paid')}
              value={kip(r.totals.paid)}
              note={k('companiesN', { count: r.totals.paid_companies })}
            />
            <Kpi
              label={k('kpi.chased')}
              value={k('companiesN', { count: r.totals.chased_companies })}
              note={k('ofAll', { count: r.totals.companies })}
              color="text-amber-600"
            />
            <Kpi
              label={k('kpi.outstanding')}
              value={kip(r.totals.outstanding)}
              note={k('excludesPending')}
              color="text-red-700 dark:text-red-400"
            />
          </div>

          {/* .tabs */}
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {(['sector', 'province'] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
                className="rounded-full border bg-background px-3.5 py-1.5 text-muted-foreground text-sm aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
              >
                {k(`tab.${g}`)}
              </button>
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
            (() => {
              const max = Math.max(...r.groups.map((g) => Number(g.total)), 1)
              return r.groups.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setOpen(g.key)}
                  className={cn(
                    card,
                    'block w-full p-4 text-left transition hover:border-primary'
                  )}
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
                  <Bar m={g} width={(Number(g.total) / max) * 100} />
                  <Amounts m={g} />
                </button>
              ))
            })()
          )}
        </>
      )}
    </div>
  )
}

/** One group (prototype `repV`): its companies, each with its obligations. */
function GroupDetail({
  params,
  groupKey,
  title,
  onBack,
}: {
  params: CollectionParams
  groupKey: string
  title: string
  onBack: () => void
}) {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.reports.${s}`, o)
  const label = useGroupLabel()
  const q = useCollectionDetailQuery({ ...params, key: groupKey })
  const other: ReportGroupBy = params.group === 'sector' ? 'province' : 'sector'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 print:hidden"
          onClick={onBack}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> {k('back')}
        </Button>
        <Button
          variant="outline"
          className="print:hidden"
          onClick={() => window.print()}
        >
          <Printer className="mr-2 h-4 w-4" /> {k('print')}
        </Button>
      </div>
      <PageHeader
        title={title}
        description={`${k(`by.${params.group}`)} · ${k('companiesN', { count: q.data?.totals.companies ?? 0 })}`}
      />
      {q.isLoading ? (
        <LoadingState />
      ) : !q.data ? (
        <EmptyState title={t('modules.projects.common.loadError')} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            <Kpi label={k('kpi.paid')} value={kip(q.data.totals.paid)} />
            <Kpi
              label={k('kpi.pending')}
              value={kip(q.data.totals.pending)}
              color="text-blue-700"
            />
            <Kpi
              label={k('kpi.outstanding')}
              value={kip(q.data.totals.outstanding)}
              color="text-red-700 dark:text-red-400"
            />
            <Kpi
              label={k('kpi.chased')}
              value={k('companiesN', { count: q.data.totals.chased_companies })}
              color="text-amber-600"
            />
          </div>
          {(() => {
            const max = Math.max(
              ...q.data.companies.map((c) => Number(c.total)),
              1
            )
            return q.data.companies.map((c) => (
              <div
                key={c.company.id}
                className={cn(card, 'break-inside-avoid p-4')}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <b>{c.company.name}</b>
                    <div className="text-muted-foreground text-sm">
                      {k(`otherLabel.${other}`)}: {label(other, c.other)} · TIN{' '}
                      {c.company.tin} ·{' '}
                      {k('obligationsN', { count: c.obligations.length })}
                    </div>
                  </div>
                  <Chip tone={c.chased ? 'warn' : 'muted'}>
                    {c.chased ? k('chased') : k('notChased')}
                  </Chip>
                </div>
                <Bar m={c} width={(Number(c.total) / max) * 100} />
                <Amounts m={c} />
                {c.obligations.map((o) => (
                  <div
                    key={o.id}
                    className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t pt-2.5"
                  >
                    <div className="text-sm">
                      {o.code} · {o.type}
                      {o.last_action && (
                        <small className="block text-muted-foreground">
                          {k('last')}:{' '}
                          {t(
                            `modules.obligations.historyAction.${o.last_action}`,
                            { defaultValue: o.last_action }
                          )}
                          {o.last_at ? ` · ${dmy(o.last_at.slice(0, 10))}` : ''}
                        </small>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ObligationStatusChip
                        status={o.status as ObligationStatus}
                      />
                      <b className="text-primary">{kip(o.amount)}</b>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="print:hidden"
                      >
                        <Link
                          to="/obligations/$obligationId"
                          params={{ obligationId: o.id }}
                        >
                          {k('viewObligation')}
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ))
          })()}
        </>
      )}
    </>
  )
}

function Kpi({
  label,
  value,
  note,
  color,
  ink,
}: {
  label: string
  value: string
  note?: string
  color?: string
  ink?: boolean
}) {
  return (
    <div className={cn(card, 'flex flex-col px-4 py-3.5')}>
      <small className="font-medium text-muted-foreground">{label}</small>
      <strong
        className={cn(
          'font-bold text-xl tabular-nums',
          ink ? 'text-foreground' : (color ?? 'text-primary')
        )}
      >
        {value}
      </strong>
      {note && <span className="text-muted-foreground text-xs">{note}</span>}
    </div>
  )
}

/** The prototype's `.seg`: received · waiting · owed, sized against the biggest row. */
function Bar({ m, width }: { m: ReportMoney; width: number }) {
  const seg = (v: string, bg: string) =>
    Number(v) > 0 ? <i style={{ flex: Number(v), background: bg }} /> : null
  return (
    <div
      className="my-2.5 flex h-2.5 overflow-hidden rounded-full bg-muted"
      style={{ width: `${Math.max(width, 2)}%` }}
    >
      {seg(m.paid, PAID)}
      {seg(m.pending, PENDING)}
      {seg(m.outstanding, OWED)}
    </div>
  )
}

function Amounts({ m }: { m: ReportMoney }) {
  const { t } = useTranslation()
  const k = (s: string) => t(`modules.reports.${s}`)
  return (
    <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
      <span>
        <b className="text-primary">{kip(m.paid)}</b> {k('paid')}
      </span>
      <span>
        {kip(m.pending)} {k('pending')}
      </span>
      <span>
        {kip(m.outstanding)} {k('outstanding')}
      </span>
    </div>
  )
}

function Legend({ hint }: { hint: string }) {
  const { t } = useTranslation()
  const k = (s: string) => t(`modules.reports.${s}`)
  return (
    <p className="m-0 text-muted-foreground text-sm">
      <span style={{ color: PAID }}>■</span> {k('paid')} &nbsp;
      <span style={{ color: PENDING }}>■</span> {k('pending')} &nbsp;
      <span style={{ color: OWED }}>■</span> {k('outstanding')} · {hint}
    </p>
  )
}
