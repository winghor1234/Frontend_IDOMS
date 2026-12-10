import { Link } from '@tanstack/react-router'
import { BellRing, Check, Lock, RotateCcw, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { formatDate } from '@/core/utils/date'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import type { DecisionKind } from '@/modules/obligations/api/queries'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { useRemindApprovers } from '../api/queries'
import { currentStep } from '../model/queue.rules'
import type { ApprovalRequest } from '../model/types'
import type { DecideBlock } from './decision-box'
import { DecisionChip } from './decision-chip'

/** Aside "ຂັ້ນຕອນຕໍ່ໄປ": the three decisions, or why not + "ເຕືອນຜູ້ອະນຸມັດ". */
export function DecideCard({
  request: r,
  block,
  onDecide,
}: {
  request: ApprovalRequest
  block: DecideBlock | null
  onDecide: (mode: DecisionKind) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.decideCard',
  })
  const step = currentStep(r)
  const pending = r.status === 'PENDING' && step

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!pending ? (
          <div className="space-y-1 text-sm">
            <DecisionChip status={r.status} />
            {r.completed_at && (
              <p className="m-0 text-muted-foreground">
                {formatDate(r.completed_at)}
              </p>
            )}
          </div>
        ) : block === null ? (
          <>
            <p className="m-0 text-muted-foreground text-sm">{k('hint')}</p>
            <div className="grid gap-2">
              <Button onClick={() => onDecide('approve')}>
                <Check className="mr-2 size-4" />
                {step.kind === 'ACKNOWLEDGE'
                  ? t('modules.approvals.acknowledge')
                  : t('modules.approvals.approve')}
              </Button>
              {step.allow_return && (
                <Button variant="outline" onClick={() => onDecide('return')}>
                  <RotateCcw className="mr-2 size-4" />
                  {t('modules.approvals.return')}
                </Button>
              )}
              <Button
                variant="outline"
                className="text-(--tone-bad)"
                onClick={() => onDecide('reject')}
              >
                <X className="mr-2 size-4" />
                {k('reject')}
              </Button>
            </div>
          </>
        ) : (
          <Blocked request={r} block={block} />
        )}
        <Button asChild variant="ghost" className="w-full">
          <Link to="/approvals">{k('backToQueue')}</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

function Blocked({
  request: r,
  block,
}: {
  request: ApprovalRequest
  block: DecideBlock
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.decideCard',
  })
  const remind = useRemindApprovers()
  const names = currentStep(r)?.assignee_names ?? []

  async function send() {
    try {
      const { notified } = await remind.mutateAsync(r.id)
      toast.success(k('reminded', { count: notified }))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <Banner tone="info" icon={Lock}>
        {t(`modules.approvals.blocked.${block}`)}
        {names.length > 0 && ` ${k('deciders', { names: names.join(', ') })}`}
      </Banner>
      <Button
        variant="outline"
        className="w-full"
        disabled={remind.isPending}
        onClick={send}
      >
        <BellRing className="mr-2 size-4" />
        {k('remind')}
      </Button>
    </>
  )
}
