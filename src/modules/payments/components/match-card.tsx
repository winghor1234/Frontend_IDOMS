import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { kip } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { matchOf } from '../model/finance.rules'
import type { Payment, PaymentObligation } from '../model/types'

/** "ກວດຍອດກັບພັນທະ": what the obligation owes, paid before, this payment, and what is left. */
export function MatchCard({ p, o }: { p: Payment; o: PaymentObligation }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const m = matchOf(p, o)
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">{k('detail.match')}</CardTitle>
        <Chip
          tone={m.kind === 'FULL' ? 'ok' : m.kind === 'OVER' ? 'bad' : 'warn'}
        >
          {k(`match.${m.kind}`)}
        </Chip>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <SummaryStrip
          cells={[
            { label: k('detail.due', { code: o.code }), value: kip(m.due) },
            { label: k('detail.paidBefore'), value: kip(m.paidBefore) },
            { label: k('detail.thisPayment'), value: kip(p.amount) },
            { label: k('detail.remain'), value: kip(m.remain) },
          ]}
        />
        <p className="m-0 text-muted-foreground">
          <Link
            to="/obligations/$obligationId"
            params={{ obligationId: o.id }}
            className="font-medium text-primary"
          >
            {o.code}
          </Link>{' '}
          · {o.type} · {o.project.name} · {k(`matchNote.${m.kind}`)}
        </p>
      </CardContent>
    </Card>
  )
}
