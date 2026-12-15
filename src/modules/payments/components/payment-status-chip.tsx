import {
  CheckCircle2,
  Clock,
  FileQuestion,
  type LucideIcon,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { PaymentStatus } from '../model/types'

const LOOK: Record<PaymentStatus, { tone: Tone; icon: LucideIcon }> = {
  PENDING_VERIFY: { tone: 'violet', icon: Clock },
  NEED_EVIDENCE: { tone: 'warn', icon: FileQuestion },
  VERIFIED: { tone: 'ok', icon: CheckCircle2 },
  REJECTED: { tone: 'bad', icon: XCircle },
}

export function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={LOOK[status].tone} icon={LOOK[status].icon}>
      {t(`modules.finance.paymentStatus.${status}`)}
    </Chip>
  )
}

/** "ໂອນທະນາຄານ · BCEL". */
export const methodLabel = (
  t: (k: string) => string,
  p: { channel: string; bank: string | null }
) =>
  `${t(`modules.finance.channel.${p.channel}`)}${p.bank ? ` · ${p.bank.replace('_', ' ')}` : ''}`
