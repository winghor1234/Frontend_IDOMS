import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { RESULT_TONE } from '../model/imports.rules'
import type { ImportResult } from '../model/types'

/** ສຳເລັດ / ສຳເລັດບາງສ່ວນ / ບໍ່ສຳເລັດ / ຍົກເລີກ — or "ກຳລັງດຳເນີນ" while the job is open. */
export function ResultChip({ result }: { result: ImportResult | null }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.imports.result',
  })
  const key = result ?? 'OPEN'
  return <Chip tone={RESULT_TONE[key]}>{k(key)}</Chip>
}
