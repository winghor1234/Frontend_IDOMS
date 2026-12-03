import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { ObligationStatus } from '../model/types'

/** Prototype chip colours: `.c-draft`, `.c-review`, `.c-returned`, `.c-notified` … */
const TONE: Record<ObligationStatus, Tone> = {
  DRAFT: 'muted',
  REVIEW: 'info',
  RETURNED: 'bad',
  NOTIFIED: 'accent',
  COLLECTING: 'warn',
  ESCALATED: 'bad',
  OBJECTION: 'warn',
  VERIFYING: 'info',
  CLOSED: 'ok',
  CANCELLED: 'muted',
}

/** Prototype stage colours (`COL`), one per pipeline stage 0–5. */
export const STAGE_COLOR = [
  '#98a2b3',
  '#175cd3',
  '#0b6e5f',
  '#e08a2e',
  '#7a5af8',
  '#067647',
] as const

export function ObligationStatusChip({ status }: { status: ObligationStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={TONE[status]}>{t(`modules.obligations.status.${status}`)}</Chip>
  )
}
