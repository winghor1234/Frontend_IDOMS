import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { RequestStatus } from '../model/types'

const DECISION_TONE: Record<RequestStatus, Tone> = {
  PENDING: 'info',
  APPROVED: 'ok',
  RETURNED: 'bad',
  REJECTED: 'bad',
  CANCELLED: 'muted',
}

export function DecisionChip({ status }: { status: RequestStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={DECISION_TONE[status]}>
      {t(`modules.approvals.decision.${status}`)}
    </Chip>
  )
}
