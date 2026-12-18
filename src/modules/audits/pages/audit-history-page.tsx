import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, History } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { Card } from '@/modules/common/components/panel'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { auditsApi } from '../api/client'
import { useAuditHistory } from '../api/queries'
import { VerdictChip } from '../components/verdict-chip'
import type { AuditHistory } from '../model/types'

/** ປະຫວັດ ແລະການປຽບທຽບ (design `Aud_History`): average per year and 3 years per business. */
export function AuditHistoryPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.history',
  })
  const search = useSearch({ from: '/_app/audits/history' })
  const navigate = useNavigate({ from: '/audits/history' })
  const year = search.year ?? new Date().getFullYear()
  const q = useDebounce(search.q ?? '', 300)
  const history = useAuditHistory(year, q)
  const h = history.data
  const exportRows = () =>
    auditsApi
      .historyXlsx(year, q || undefined)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description', { n: h?.years.length ?? 3 })}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/audits">{k('back')}</Link>
            </Button>
            <Button variant="outline" onClick={exportRows}>
              <Download className="mr-2 size-4" />
              {t('modules.audits.export')}
            </Button>
          </>
        }
      />
      {!h ? (
        <LoadingState />
      ) : (
        <>
          <YearBars h={h} />
          <section className="overflow-hidden rounded-lg border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b p-3">
              <div className="min-w-48 flex-1">
                <SearchInput
                  value={search.q ?? ''}
                  onChange={(v) =>
                    navigate({
                      search: (s) => ({ ...s, q: v || undefined }),
                      replace: true,
                    })
                  }
                  placeholder={k('search')}
                />
              </div>
              <span className="text-muted-foreground text-sm">
                {k('count', { n: h.rows.length })}
              </span>
            </div>
            {h.rows.length === 0 ? (
              <NoResults
                icon={History}
                title={search.q ? k('noMatch') : k('empty')}
                text={k('emptyHint')}
                onClear={
                  search.q
                    ? () =>
                        navigate({
                          search: (s) => ({ ...s, q: undefined }),
                          replace: true,
                        })
                    : undefined
                }
              />
            ) : (
              <HistoryTable h={h} />
            )}
          </section>
        </>
      )}
    </div>
  )
}

/** ຄະແນນສະເລ່ຍຕໍ່ປີ */
function YearBars({ h }: { h: AuditHistory }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.history',
  })
  return (
    <Card title={k('averages')} side={k('averagesNote')}>
      <div
        role="img"
        aria-label={h.years
          .map((y, i) => `${y}: ${h.averages[i] ?? '—'}%`)
          .join(', ')}
        className="flex h-40 items-end justify-around gap-6"
      >
        {h.years.map((y, i) => (
          <div
            key={y}
            className="flex h-full w-20 flex-col items-center justify-end gap-1"
          >
            <span className="font-semibold text-sm tabular-nums">
              {h.averages[i] === null ? '—' : `${h.averages[i]}%`}
            </span>
            <div
              className="w-full rounded-t bg-primary"
              style={{ height: `${(h.averages[i] ?? 0) * 0.85}%` }}
            />
            <span className="text-muted-foreground text-xs">{y}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function HistoryTable({ h }: { h: AuditHistory }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.history',
  })
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('business')}</th>
            {h.years.map((y) => (
              <th key={y} className="px-4 py-2 text-right font-medium">
                {y}
              </th>
            ))}
            <th className="px-4 py-2 font-medium">{k('trend')}</th>
            <th className="px-4 py-2 font-medium">{k('latest')}</th>
          </tr>
        </thead>
        <tbody>
          {h.rows.map((r) => (
            <tr key={r.project_id} className="border-b last:border-b-0">
              <td className="px-4 py-3">
                <Link
                  to="/audits/$auditId"
                  params={{ auditId: r.latest.audit_id }}
                  search={{ tab: 'cmp' }}
                  className="font-medium text-primary"
                >
                  {r.name}
                </Link>
                <small className="block text-muted-foreground">
                  {[r.company, r.province].filter(Boolean).join(' · ')}
                </small>
              </td>
              {r.scores.map((s, i) => (
                <td
                  key={h.years[i]}
                  className="px-4 py-3 text-right tabular-nums"
                >
                  {s ?? '—'}
                </td>
              ))}
              <td
                className={`px-4 py-3 ${r.trend === null || r.trend === 0 ? 'text-muted-foreground' : r.trend > 0 ? 'text-(--tone-ok)' : 'text-(--tone-bad)'}`}
              >
                {r.trend === null
                  ? '—'
                  : r.trend > 0
                    ? `▲ +${r.trend}`
                    : r.trend < 0
                      ? `▼ ${r.trend}`
                      : k('same')}
              </td>
              <td className="px-4 py-3">
                <VerdictChip tab={r.latest.tab} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
