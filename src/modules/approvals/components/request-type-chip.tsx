import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'

const TYPE_TONE: Record<string, Tone> = {
  PROJECT_REGISTER: 'info',
  OBLIGATION_ISSUE: 'accent',
  ESCALATION: 'warn',
  OBJECTION: 'violet',
}

export function RequestTypeChip({ type }: { type: string }) {
  const { t } = useTranslation()
  return (
    <Chip tone={TYPE_TONE[type] ?? 'muted'}>
      {t(`modules.approvals.type.${type}`)}
    </Chip>
  )
}
