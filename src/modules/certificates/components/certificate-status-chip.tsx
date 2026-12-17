import { Ban, CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import type { CertificateStatus } from '../model/types'

/** "ໃຊ້ໄດ້" / "ຖອນແລ້ວ". */
export function CertificateStatusChip({
  status,
}: {
  status: CertificateStatus
}) {
  const { t } = useTranslation()
  return status === 'REVOKED' ? (
    <Chip tone="bad" icon={Ban}>
      {t('modules.certificates.status.REVOKED')}
    </Chip>
  ) : (
    <Chip tone="ok" icon={CheckCircle2}>
      {t('modules.certificates.status.ISSUED')}
    </Chip>
  )
}
