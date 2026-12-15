import { useParams } from '@tanstack/react-router'
import { CheckCircle2, Clock, Send, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
import { ApprovalTimeline } from '@/modules/approvals/components/approval-timeline'
import { DecideCard } from '@/modules/approvals/components/decide-card'
import { DecideDialog } from '@/modules/approvals/components/decide-dialog'
import { useDecideBlock } from '@/modules/approvals/components/decision-box'
import { currentStep } from '@/modules/approvals/model/queue.rules'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { dmy } from '@/modules/common/model/constants'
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
import { useExtension, useExtensionWrite } from '../api/queries'
import { ExtensionFacts } from '../components/extension-facts'
import { ExtensionLog } from '../components/extension-log'
import { ExtensionReasonCard } from '../components/extension-reason-card'
import { ExtensionStatusChip } from '../components/extension-status-chip'
import { InstallmentPlanCard } from '../components/installment-plan-card'
import type { ExtensionDetail } from '../model/types'

/** One request (design `Per_ExtensionDetail`): banner, three tiles, reason / plan / log | decision. */
export function ExtensionDetailPage() {
  const { t } = useTranslation()
  const { extensionId } = useParams({ from: '/_app/extensions/$extensionId' })
  const detail = useExtension(extensionId)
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
  return <ExtensionView x={detail.data} onChanged={() => detail.refetch()} />
}

function ExtensionView({
  x,
  onChanged,
}: {
  x: ExtensionDetail
  onChanged: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  const [mode, setMode] = useState<DecisionKind | null>(null)
  const block = useDecideBlock(x.approval)
  const code = x.code ?? k('noCode')

  return (
    <div className="space-y-4">
      <DetailTitle
        listTo="/extensions"
        listLabel={k('title')}
        current={code}
        backLabel={k('title')}
        title={
          <>
            {x.company}
            <ExtensionStatusChip tab={x.tab} />
          </>
        }
        sub={[
          code,
          k(`type.${x.type}`),
          x.submitted_at
            ? k('detail.filed', { date: formatDate(x.submitted_at) })
            : k('detail.notSent'),
        ].join(' · ')}
        actions={x.tab === 'DRAFT' && <SendDraft id={x.id} />}
      />

      <StatusBanner x={x} />
      <ExtensionFacts x={x} />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <ExtensionReasonCard x={x} />
          {x.installments && x.new_due_date && (
            <InstallmentPlanCard
              amount={Number(x.amount)}
              parts={x.installments}
              lastDue={x.new_due_date}
            />
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{k('detail.history')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ExtensionLog x={x} />
            </CardContent>
          </Card>
        </div>
        <aside className="space-y-4">
          {x.approval && (
            <DecideCard request={x.approval} block={block} onDecide={setMode} />
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{k('detail.chain')}</CardTitle>
            </CardHeader>
            <CardContent>
              {x.approval ? (
                <ApprovalTimeline request={x.approval} />
              ) : (
                <p className="m-0 text-muted-foreground text-sm">
                  {k('detail.chainEmpty')}
                </p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      {x.approval && (
        <DecideDialog
          request={x.approval}
          mode={mode}
          onClose={() => setMode(null)}
          onDecided={() => {
            setMode(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

/** Waiting (who decides) / rejected (why) / approved (the new date applies). */
function StatusBanner({ x }: { x: ExtensionDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.detail',
  })
  const step = x.approval && currentStep(x.approval)
  if (x.tab === 'PENDING' && step)
    return (
      <Banner tone="info" icon={Clock}>
        {k('waiting', {
          name: step.name ?? t(`modules.approvals.role.${step.role}`),
        })}
      </Banner>
    )
  if (x.tab === 'REJECTED')
    return (
      <Banner tone="bad" icon={XCircle}>
        {k('rejected', { note: x.decision_note ?? '—' })}
      </Banner>
    )
  if (x.tab === 'APPROVED' && x.new_due_date)
    return (
      <Banner tone="ok" icon={CheckCircle2}>
        {k('approved', { date: dmy(x.new_due_date) })}
      </Banner>
    )
  return null
}

/** "ສົ່ງຄຳຮ້ອງ" on a draft (needs the signed letter; the server checks again). */
function SendDraft({ id }: { id: string }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.detail',
  })
  const canSend = useCan('obligations.manage')
  const write = useExtensionWrite()
  const [open, setOpen] = useState(false)
  if (!canSend) return null

  const send = () =>
    write.mutate(
      { kind: 'submit', id },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success(k('sent'))
        },
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Send className="mr-2 size-4" />
        {k('send')}
      </Button>
      <ConfirmDialog
        open={open}
        title={k('sendTitle')}
        text={k('sendText')}
        confirm={k('send')}
        busy={write.isPending}
        onCancel={() => setOpen(false)}
        onConfirm={send}
      />
    </>
  )
}
