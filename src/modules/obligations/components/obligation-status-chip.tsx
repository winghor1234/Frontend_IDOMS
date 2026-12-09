import { useTranslation } from 'react-i18next'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { ObligationStatus } from '../model/types'

/** Redesign rule: a chip takes its stage's tone, except the exceptions (returned,
 *  escalated) which are red. */
const TONE: Record<ObligationStatus, Tone> = {
  DRAFT: 'muted',
  REVIEW: 'info',
  RETURNED: 'bad',
  NOTIFIED: 'accent',
  COLLECTING: 'warn',
  ESCALATED: 'bad',
  OBJECTION: 'warn',
  VERIFYING: 'violet',
  CLOSED: 'ok',
  CANCELLED: 'muted',
}

/** Redesign stage colours, one per pipeline stage 0–5 (neutral, info, brand, warning,
 *  violet, success) — for the pipeline bar and charts only. */
export const STAGE_COLOR = [
  '#868f9f',
  '#0f5c9e',
  '#0b6e5f',
  '#92400e',
  '#4b2ea8',
  '#166534',
] as const

export function ObligationStatusChip({ status }: { status: ObligationStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={TONE[status]}>{t(`modules.obligations.status.${status}`)}</Chip>
  )
}
