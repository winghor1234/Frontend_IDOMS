import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { ProjectStatus } from '../model/types'

const STATUS_TONE: Record<ProjectStatus, Tone> = {
  DRAFT: 'muted',
  PENDING_REVIEW: 'info',
  RETURNED: 'bad',
  ACTIVE: 'ok',
  SUSPENDED: 'warn',
  CLOSED: 'muted',
}

export function ProjectStatusChip({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={STATUS_TONE[status]}>
      {t(`modules.projects.status.${status}`)}
    </Chip>
  )
}

/**
 * ການປະຕິບັດຕາມ — no inspection scoring exists yet, so every business is "ລໍຖ້າປະເມີນ"
 * (the design's `wait` state) until the audit module is built.
 */
export function ComplianceChip() {
  const { t } = useTranslation()
  return (
    <Chip tone="muted" icon={Clock}>
      {t('modules.projects.compliance.wait')}
    </Chip>
  )
}
