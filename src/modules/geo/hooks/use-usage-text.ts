import { useTranslation } from 'react-i18next'
import { usageParts } from '../model/geo.rules'
import type { GeoUsage } from '../model/types'

/** "ຖືກອ້າງອີງໂດຍ 2 ທຸລະກິດ, 5 ພື້ນທີ່ຍ່ອຍ" — why an area cannot be deleted. */
export function useUsageText() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  return (u: GeoUsage) =>
    k('usedBy', {
      list: usageParts(u)
        .map((p) => k(`usage.${p.key}`, { n: p.n }))
        .join(', '),
    })
}
