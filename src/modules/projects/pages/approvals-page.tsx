import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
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
import { Chip, DecisionChip } from '../components/status-chip'
import type { ApprovalRequest } from '../model/types'

/** ອະນຸມັດ — the shared queue (prototype `apV0`): pending first, then the decision history. */
export function ApprovalsPage() {
  const { t } = useTranslation()
  const pending = useApprovalsQuery({ status: 'PENDING', limit: 100 })
  const history = useApprovalsQuery({ limit: 30 })
  const decided = (history.data?.items ?? []).filter(
    (r) => r.status !== 'PENDING'
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('modules.projects.approvals.title')}
        description={t('modules.projects.approvals.description', {
          count: pending.data?.total ?? 0,
        })}
      />

      {pending.isLoading ? (
        <LoadingState />
      ) : !pending.data?.items.length ? (
        <EmptyState title={t('modules.projects.approvals.empty')} />
      ) : (
        <div className="space-y-3">
          {pending.data.items.map((r) => (
            <PendingCard key={r.id} request={r} />
          ))}
        </div>
      )}

      <div>
        <h2 className="mb-3 font-semibold text-base">
          {t('modules.projects.approvals.history')}
        </h2>
        {decided.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t('modules.projects.approvals.emptyHistory')}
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
                  {t(`modules.projects.approval.type.${r.type}`)} · {r.ref} ·{' '}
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

function lastComment(r: ApprovalRequest): string | null {
  return [...r.steps].reverse().find((s) => s.comment)?.comment ?? null
}

function PendingCard({ request: r }: { request: ApprovalRequest }) {
  const { t } = useTranslation()
  const block = useDecideBlock(r)
  const canDecide = block === null
  const isProject = r.entity_type === 'project'
  const isObligation = r.entity_type === 'obligation'
  const decidable = isProject || isObligation
  return (
    <Card className={canDecide ? 'border-primary' : undefined}>
      <CardContent className="space-y-2 pt-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="info">
              {t(`modules.projects.approval.type.${r.type}`)}
            </Chip>
            <Chip tone="muted">
              {t('modules.projects.approvals.step', {
                step: r.current_step,
                total: r.steps.length,
              })}{' '}
              ·{' '}
              {t(
                `modules.projects.approval.role.${r.steps.find((s) => s.step_no === r.current_step)?.role ?? 'REVIEWER'}`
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
          {decidable && <DecideBlockNote block={block} />}
          {canDecide && decidable && (
            <div className="min-w-0 flex-1">
              <DecisionBox entityType={r.entity_type} entityId={r.entity_id} />
            </div>
          )}
          {isProject && (
            <Button asChild variant="outline">
              <Link
                to="/projects/$projectId"
                params={{ projectId: r.entity_id }}
              >
                {t('modules.projects.approvals.view')}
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
