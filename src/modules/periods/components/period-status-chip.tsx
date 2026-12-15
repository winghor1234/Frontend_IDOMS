import { CheckCircle2, Clock, PencilLine, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { PERIOD_TONE } from '../model/period.rules'
import type { PeriodStatus } from '../model/types'

const ICON = {
  open: Clock,
  overdue: TriangleAlert,
  draft: PencilLine,
  closed: CheckCircle2,
}

export function PeriodStatusChip({ status }: { status: PeriodStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={PERIOD_TONE[status]} icon={ICON[status]}>
      {t(`modules.periods.status.${status}`)}
    </Chip>
  )
}
