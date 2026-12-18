import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  type LucideIcon,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { Compliance, ComplianceView, ProjectStatus } from '../model/types'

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

const COMPLIANCE_CHIP: Record<Compliance, { tone: Tone; icon: LucideIcon }> = {
  OK: { tone: 'ok', icon: CheckCircle2 },
  PARTIAL: { tone: 'warn', icon: AlertTriangle },
  NON: { tone: 'bad', icon: XCircle },
  WAIT: { tone: 'muted', icon: Clock },
}

/** ການປະຕິບັດຕາມ — this year's latest audit verdict; "ລໍຖ້າປະເມີນ" until one is submitted. */
export function ComplianceChip({ compliance }: { compliance: ComplianceView }) {
  const { t } = useTranslation()
  const key: Compliance = compliance.verdict ?? 'WAIT'
  const { tone, icon } = COMPLIANCE_CHIP[key]
  return (
    <Chip tone={tone} icon={icon}>
      {t(`modules.projects.compliance.${key.toLowerCase()}`)}
    </Chip>
  )
}
