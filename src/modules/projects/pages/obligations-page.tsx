import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useObligationsQuery } from '../api/queries'
import { ObligationStatusChip } from '../components/obligation-status-chip'
import { dmy } from '../model/constants'
import {
  kip,
  type ObligationListItem,
  STAGES,
  type Stage,
} from '../model/obligation-types'

/** ລາຍການພັນທະ — prototype `listV`: search, stage tabs, a four-column list. */
export function ObligationsPage() {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const [stage, setStage] = useState<Stage | 'all'>('all')
  const { data, isLoading, isError, refetch } = useObligationsQuery({
    q: q.trim() || undefined,
    stage: stage === 'all' ? undefined : stage,
    limit: 100,
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('modules.obligations.title')}
        description={t('modules.obligations.description')}
      />

      <Input
        type="search"
        placeholder={t('modules.obligations.search')}
        aria-label={t('modules.obligations.search')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="flex flex-wrap gap-1.5">
        {(['all', ...STAGES] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={stage === s}
            onClick={() => setStage(s)}
            className="rounded-full border bg-background px-3.5 py-1.5 text-muted-foreground text-sm aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {s === 'all'
              ? t('modules.obligations.all')
              : t(`modules.obligations.stage.${s}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState
          title={t('modules.projects.common.loadError')}
          action={
            <Button onClick={() => refetch()}>
              {t('modules.projects.common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <div className="hidden grid-cols-[1.8fr_1fr_1fr_1fr] gap-3 bg-muted/60 px-4 py-2 font-semibold text-muted-foreground text-xs md:grid">
            <div>{t('modules.obligations.col.company')}</div>
            <div>{t('modules.obligations.col.status')}</div>
            <div>{t('modules.obligations.col.due')}</div>
            <div className="text-right">
              {t('modules.obligations.col.amount')}
            </div>
          </div>
          {data?.items.length ? (
            data.items.map((o) => <ObligationRow key={o.id} o={o} />)
          ) : (
            <p className="m-0 p-8 text-center text-muted-foreground">
              {t('modules.obligations.empty')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function ObligationRow({ o }: { o: ObligationListItem }) {
  const { t } = useTranslation()
  return (
    <Link
      to="/obligations/$obligationId"
      params={{ obligationId: o.id }}
      className="grid grid-cols-2 items-center gap-3 border-b bg-background px-4 py-3 text-inherit no-underline last:border-b-0 hover:bg-muted/50 md:grid-cols-[1.8fr_1fr_1fr_1fr]"
    >
      <div className="min-w-0">
        {o.company.name}
        <small className="block text-muted-foreground">
          {o.code} · {o.type.name}
        </small>
      </div>
      <div>
        <ObligationStatusChip status={o.status} />
      </div>
      <div>
        {dmy(o.due_date)}
        {o.overdue && (
          <small className="ml-1 text-red-600">
            {t('modules.obligations.overdue')}
          </small>
        )}
      </div>
      <div className="tabular-nums md:text-right">{kip(o.amount)}</div>
    </Link>
  )
}
