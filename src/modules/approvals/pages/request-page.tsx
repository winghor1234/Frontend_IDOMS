import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '@/core/utils/date'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import type { DecisionKind } from '@/modules/obligations/api/queries'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { useApprovalDetail } from '../api/queries'
import { ApprovalTimeline } from '../components/approval-timeline'
import { CommentsCard } from '../components/comments-card'
import { DecideCard } from '../components/decide-card'
import { DecideDialog } from '../components/decide-dialog'
import { useDecideBlock } from '../components/decision-box'
import { DecisionChip } from '../components/decision-chip'
import { RequestSummaryCard } from '../components/request-summary-card'
import { useSlaText } from '../components/sla-bar'
import { useNextRequest } from '../hooks/use-next-request'
import { requestSla } from '../model/queue.rules'
import type { ApprovalDetail } from '../model/types'

/** One request (design `Apv` detail): summary + comments | decision + approval order. */
export function RequestPage() {
  const { t } = useTranslation()
  const { requestId } = useParams({ from: '/_app/approvals/$requestId' })
  const detail = useApprovalDetail(requestId)
  if (detail.isLoading) return <LoadingState />
  if (!detail.data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => detail.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  // Keyed so "just decided" resets when moving to the next request.
  return <RequestView key={requestId} detail={detail.data} />
}

function RequestView({ detail }: { detail: ApprovalDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.detail',
  })
  const r = detail.request
  const block = useDecideBlock(r)
  const next = useNextRequest(r.id)
  const navigate = useNavigate()
  const slaText = useSlaText()
  const [mode, setMode] = useState<DecisionKind | null>(null)
  const [done, setDone] = useState<DecisionKind | null>(null)
  const sla = r.status === 'PENDING' ? requestSla(r, new Date()) : null
  const code = r.code ?? r.id
  const typeName = t(`modules.approvals.type.${r.type}`)

  return (
    <div className="space-y-4">
      <DetailTitle
        listTo="/approvals"
        listLabel={k('queue')}
        current={code}
        backLabel={k('back')}
        title={
          <>
            {[r.subject ?? typeName, r.company].filter(Boolean).join(' — ')}
            <DecisionChip status={r.status} />
          </>
        }
        sub={k('sub', {
          code,
          type: typeName,
          name: r.submitted_by_name ?? '—',
          date: formatDate(r.submitted_at),
        })}
        actions={<RecordLink detail={detail} />}
      />

      {sla?.bucket === 'late' && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('late', { text: slaText(sla), days: sla.days })}
        </Banner>
      )}
      {done && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1">
            <Banner
              tone={done === 'approve' ? 'ok' : 'warn'}
              icon={CheckCircle2}
            >
              {k(`done.${done}`, { name: r.submitted_by_name ?? '—' })}
            </Banner>
          </div>
          {next && (
            <Button
              onClick={() =>
                navigate({
                  to: '/approvals/$requestId',
                  params: { requestId: next.id },
                })
              }
            >
              {k('next')}
            </Button>
          )}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <RequestSummaryCard detail={detail} />
          <CommentsCard requestId={r.id} comments={detail.comments} />
        </div>
        <aside className="space-y-4">
          <DecideCard request={r} block={block} onDecide={setMode} />
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{k('order')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ApprovalTimeline request={r} />
            </CardContent>
          </Card>
        </aside>
      </div>

      <DecideDialog
        request={r}
        mode={mode}
        onClose={() => setMode(null)}
        onDecided={(m) => {
          setMode(null)
          setDone(m)
        }}
      />
    </div>
  )
}

/** "ເບິ່ງ…" — opens the record the request decides. */
function RecordLink({ detail }: { detail: ApprovalDetail }) {
  const { t } = useTranslation()
  const r = detail.request
  if (r.entity_type === 'project')
    return (
      <Button asChild variant="outline">
        <Link to="/projects/$projectId" params={{ projectId: r.entity_id }}>
          {t('modules.approvals.viewProject')}
        </Link>
      </Button>
    )
  if (r.entity_type !== 'obligation') return null
  return (
    <Button asChild variant="outline">
      <Link
        to="/obligations/$obligationId"
        params={{ obligationId: r.entity_id }}
      >
        {t('modules.obligations.view')}
      </Link>
    </Button>
  )
}
