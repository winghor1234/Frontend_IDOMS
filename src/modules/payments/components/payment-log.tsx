import {
  CheckCircle2,
  type Circle,
  FileQuestion,
  Send,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { formatDateTime } from '@/core/utils/date'
import type { PaymentDetail, PaymentEvent } from '../model/types'

const ICON: Record<PaymentEvent, typeof Circle> = {
  RECORDED: Send,
  PENDING_VERIFY: Send,
  NEED_EVIDENCE: FileQuestion,
  VERIFIED: CheckCircle2,
  REJECTED: XCircle,
}

/** "ປະຫວັດ": recorded → (asked for evidence → resent) → verified / rejected. */
export function PaymentLog({ log }: { log: PaymentDetail['log'] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.log',
  })
  if (!log.length)
    return <p className="m-0 text-muted-foreground text-sm">{k('empty')}</p>
  return (
    <ol className="m-0 list-none space-y-3 p-0 text-sm">
      {log.map((l) => {
        const Icon = ICON[l.event]
        return (
          <li key={`${l.at}-${l.event}`} className="flex gap-2">
            <Icon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <div>
              <strong className="block">{k(l.event)}</strong>
              <small className="text-muted-foreground">
                {[l.actor, formatDateTime(l.at)].filter(Boolean).join(' · ')}
              </small>
              {l.reason && (
                <p className="m-0 text-muted-foreground">{l.reason}</p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
