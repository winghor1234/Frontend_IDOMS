import { CheckCircle2, Clock, PencilLine, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { TAB_TONE } from '../model/extension.rules'
import type { ExtensionTab } from '../model/types'

const ICON = {
  DRAFT: PencilLine,
  PENDING: Clock,
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
}

export function ExtensionStatusChip({ tab }: { tab: ExtensionTab }) {
  const { t } = useTranslation()
  return (
    <Chip tone={TAB_TONE[tab]} icon={ICON[tab]}>
      {t(`modules.extensions.tab.${tab}`)}
    </Chip>
  )
}
