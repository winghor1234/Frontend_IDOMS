import { Link } from '@tanstack/react-router'
import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { NoResults } from '@/modules/common/components/no-results'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { coveredLabel, matchOf } from '../model/finance.rules'
import type { Payment } from '../model/types'
import { methodLabel } from './payment-status-chip'

/** "ຄິວຢືນຢັນການຊຳລະ": oldest first, with whether the amount covers the balance. */
export function VerifyQueue({ items }: { items: Payment[] }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  if (!items.length)
    return (
      <NoResults
        icon={CheckCircle2}
        title={k('queueDone')}
        text={k('queueEmpty')}
      />
    )
  return (
    <ul className="m-0 list-none divide-y p-0">
      {items.map((p) => {
        const o = p.obligations[0]
        const match = o ? matchOf(p, o).kind : null
        return (
          <li
            key={p.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3"
          >
            <div className="min-w-48 flex-1">
              <strong className="block">{p.company.name}</strong>
              <small className="text-muted-foreground">
                {[
                  p.code,
                  p.obligations.length &&
                    coveredLabel(p.obligations.map((x) => x.code)),
                  methodLabel(t, p),
                  k('recordedOn', { date: dmy(p.created_at) }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </div>
            {match && (
              <Chip tone={match === 'FULL' ? 'ok' : 'warn'}>
                {k(`match.${match}`)}
              </Chip>
            )}
            <strong className="tabular-nums">{kip(p.amount)}</strong>
            <Button asChild size="sm" variant="outline">
              <Link
                to="/finance/payments/$paymentId"
                params={{ paymentId: p.id }}
              >
                {k('table.check')}
              </Link>
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
