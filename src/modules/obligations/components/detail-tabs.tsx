import { Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { kip } from '@/modules/common/model/constants'
import { ObligationMessagesCard } from '@/modules/messaging/components/obligation-messages-card'
import { Card, CardContent } from '@/shared/components/ui/card'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'
import type { ObligationDetail } from '../model/types'
import { DetailsCard } from './details-card'
import { EvidenceCard } from './evidence-card'
import { FollowUpsCard } from './follow-ups-card'
import { HistoryCard, ObjectionsCard, PaymentsCard } from './obligation-cards'

/** Redesign detail tabs: details · payments · evidence · follow-ups · reminders · history (with counts). */
export function DetailTabs({ o }: { o: ObligationDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail.tab',
  })
  return (
    <Tabs defaultValue="details" className="min-w-0">
      <TabsList className="flex-wrap">
        <TabsTrigger value="details">{k('details')}</TabsTrigger>
        <TabsTrigger value="payments">
          {k('payments')} <Count n={o.payments.length} />
        </TabsTrigger>
        <TabsTrigger value="evidence">
          {k('evidence')} <Count n={o.documents.length} />
        </TabsTrigger>
        <TabsTrigger value="followUps">
          {k('followUps')} <Count n={o.follow_ups.length} />
        </TabsTrigger>
        <TabsTrigger value="reminders">{k('reminders')}</TabsTrigger>
        <TabsTrigger value="history">
          {k('history')} <Count n={o.history.length} />
        </TabsTrigger>
      </TabsList>
      <TabsContent value="details" className="space-y-4">
        <DetailsCard o={o} />
        {o.objections.length > 0 && <ObjectionsCard o={o} />}
      </TabsContent>
      <TabsContent value="payments" className="space-y-4">
        <PaymentProgress o={o} />
        {o.payments.length > 0 && <PaymentsCard o={o} />}
      </TabsContent>
      <TabsContent value="evidence">
        <EvidenceCard o={o} />
      </TabsContent>
      <TabsContent value="followUps">
        <FollowUpsCard o={o} />
      </TabsContent>
      <TabsContent value="reminders">
        <ObligationMessagesCard o={o} />
      </TabsContent>
      <TabsContent value="history">
        <HistoryCard o={o} />
      </TabsContent>
    </Tabs>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="ml-1 rounded-full bg-muted px-1.5 text-muted-foreground text-xs tabular-nums">
      {n}
    </span>
  )
}

/** Paid / amount with a bar; an empty-state hint while nothing has been paid. */
function PaymentProgress({ o }: { o: ObligationDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail',
  })
  const amount = Number(o.amount)
  const pct =
    amount > 0 ? Math.min(100, (Number(o.paid_total) / amount) * 100) : 0
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{k('payProgress')}</span>
          <b className="tabular-nums">
            {kip(o.paid_total)} / {kip(o.amount)}
          </b>
        </div>
        <div
          role="progressbar"
          aria-label={k('payProgress')}
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        {o.payments.length === 0 && (
          <div className="flex flex-col items-center gap-1 py-4 text-center">
            <Wallet aria-hidden className="size-6 text-muted-foreground" />
            <b>{k('noPayment')}</b>
            <p className="m-0 text-muted-foreground text-sm">
              {k('noPaymentHint')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
