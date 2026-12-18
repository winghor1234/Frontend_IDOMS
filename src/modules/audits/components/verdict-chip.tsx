import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { MARK_TONE, TAB_TONE } from '../model/audit.rules'
import type { AuditMark, AuditTab } from '../model/types'

/** ປະຕິບັດຕາມ / ບາງສ່ວນ / ບໍ່ປະຕິບັດຕາມ / ລໍຖ້າປະເມີນ */
export function VerdictChip({ tab }: { tab: AuditTab }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  return <Chip tone={TAB_TONE[tab]}>{k(`verdict.${tab}`)}</Chip>
}

/** ຜ່ານ / ບາງສ່ວນ / ບໍ່ຜ່ານ / ລໍປະເມີນ for one criterion. */
export function MarkChip({ mark }: { mark: AuditMark | null }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  return (
    <Chip tone={mark ? MARK_TONE[mark] : 'muted'}>
      {k(`mark.${mark ?? 'NONE'}`)}
    </Chip>
  )
}
