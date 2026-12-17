import { Ban, CalendarClock, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { STATUS_TONE } from '../model/messaging.rules'
import type { MessageStatus } from '../model/types'

const ICON = {
  SENT: CheckCircle2,
  QUEUED: Clock,
  SENDING: Clock,
  FAILED: XCircle,
  SCHEDULED: CalendarClock,
  CANCELLED: Ban,
} as const

export function MessageStatusChip({ status }: { status: MessageStatus }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.status',
  })
  return (
    <Chip tone={STATUS_TONE[status]} icon={ICON[status]}>
      {k(status)}
    </Chip>
  )
}
