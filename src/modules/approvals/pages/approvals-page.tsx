import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
import {
  ListToolbar,
  SearchInput,
  SortSelect,
} from '@/modules/common/components/list-toolbar'
import { Chip } from '@/modules/common/components/status-chip'
import {
  filterAndSort,
  useListControls,
} from '@/modules/common/hooks/use-list-controls'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { useApprovalsQuery } from '../api/queries'
import {
  DecideBlockNote,
  DecisionBox,
  useDecideBlock,
} from '../components/decision-box'
import { DecisionChip } from '../components/decision-chip'
import type { ApprovalRequest } from '../model/types'

/** ອະນຸມັດ — the shared queue (prototype `apV0`): pending first, then the decision history. */
export function ApprovalsPage() {
  const { t } = useTranslation()
  const pending = useApprovalsQuery({ status: 'PENDING', limit: 100 })
  const history = useApprovalsQuery({ limit: 30 })
  // The queue reads oldest first (fair order); the history newest first.
  const pendingList = useListControls<ApprovalSortField>('date', 'asc')
  const historyList = useListControls<ApprovalSortField>('date', 'desc')
  const pendingItems = useLocalSort(pending.data?.items ?? [], pendingList)
  const decided = useLocalSort(
    (history.data?.items ?? []).filter((r) => r.status !== 'PENDING'),
    historyList
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('modules.approvals.title')}
        description={t('modules.approvals.description', {
          count: pending.data?.total ?? 0,
        })}
      />

      <ApprovalToolbar list={pendingList} />
      {pending.isLoading ? (
        <LoadingState />
      ) : !pendingItems.length ? (
        <EmptyState
          title={
            pendingList.isFiltered
              ? t('modules.approvals.notFound')
              : t('modules.approvals.empty')
          }
        />
      ) : (
        <div className="space-y-3">
          {pendingItems.map((r) => (
            <PendingCard key={r.id} request={r} />
          ))}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="m-0 font-semibold text-base">
          {t('modules.approvals.history')}
        </h2>
        <ApprovalToolbar list={historyList} />
        {decided.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {historyList.isFiltered
              ? t('modules.approvals.notFound')
              : t('modules.approvals.emptyHistory')}
          </p>
        ) : (
          decided.map((r) => (
            <div
              key={r.id}
              className="mb-2.5 grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border bg-card px-4 py-3"
            >
              <div>
                <b className="block">{r.title ?? r.entity_id}</b>
                <small className="block text-muted-foreground text-sm">
                  {t(`modules.approvals.type.${r.type}`)} · {r.ref} ·{' '}
                  {formatDate(r.completed_at ?? r.submitted_at)}
                  {lastComment(r) ? ` · ${lastComment(r)}` : ''}
                </small>
              </div>
              <DecisionChip status={r.status} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}

const SORT_FIELDS = ['date', 'title', 'type'] as const
type ApprovalSortField = (typeof SORT_FIELDS)[number]
type ApprovalListControls = ReturnType<
  typeof useListControls<ApprovalSortField>
>

/** The approvals API has no search/sort (titles are resolved per row), so it is done here. */
function useLocalSort(items: ApprovalRequest[], list: ApprovalListControls) {
  const { t } = useTranslation()
  const typeLabel = (r: ApprovalRequest) =>
    t(`modules.approvals.type.${r.type}`)
  return filterAndSort(
    items,
    list.query,
    (r) => `${r.title ?? ''} ${r.ref ?? ''} ${typeLabel(r)}`,
    {
      date: (r) => r.completed_at ?? r.submitted_at,
      title: (r) => r.title ?? r.ref ?? '',
      type: typeLabel,
    }
  )
}

function ApprovalToolbar({ list }: { list: ApprovalListControls }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals',
  })
  return (
    <ListToolbar>
      <SearchInput
        value={list.search}
        onChange={list.setSearch}
        placeholder={k('search')}
      />
      <SortSelect
        sort={list.sort}
        order={list.order}
        options={SORT_FIELDS.map((f) => ({ value: f, label: k(`sort.${f}`) }))}
        onSort={list.setSort}
        onOrder={list.setOrder}
      />
    </ListToolbar>
  )
}

function lastComment(r: ApprovalRequest): string | null {
  return [...r.steps].reverse().find((s) => s.comment)?.comment ?? null
}

function PendingCard({ request: r }: { request: ApprovalRequest }) {
  const { t } = useTranslation()
  const block = useDecideBlock(r)
  const canDecide = block === null
  const isProject = r.entity_type === 'project'
  const isObligation = r.entity_type === 'obligation'
  return (
    <Card className={canDecide ? 'border-primary' : undefined}>
      <CardContent className="space-y-2 pt-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="info">{t(`modules.approvals.type.${r.type}`)}</Chip>
            <Chip tone="muted">
              {t('modules.approvals.step', {
                step: r.current_step,
                total: r.steps.length,
              })}{' '}
              ·{' '}
              {t(
                `modules.approvals.role.${r.steps.find((s) => s.step_no === r.current_step)?.role ?? 'REVIEWER'}`
              )}
            </Chip>
          </div>
          <span className="text-muted-foreground text-xs">
            {formatDate(r.submitted_at)}
          </span>
        </div>
        <b className="block">{r.title ?? r.entity_id}</b>
        <p className="m-0 text-muted-foreground text-sm">{r.ref}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {isObligation && <DecideBlockNote block={block} />}
          {canDecide && isObligation && (
            <div className="min-w-0 flex-1">
              <DecisionBox entityId={r.entity_id} />
            </div>
          )}
          {isProject && (
            <Button asChild variant="outline">
              <Link
                to="/projects/$projectId"
                params={{ projectId: r.entity_id }}
              >
                {t('modules.approvals.view')}
              </Link>
            </Button>
          )}
          {isObligation && (
            <Button asChild variant="outline">
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: r.entity_id }}
              >
                {t('modules.obligations.view')}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
