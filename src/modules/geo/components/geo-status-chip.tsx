import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'

export function GeoStatusChip({ active }: { active: boolean }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.geo.status',
  })
  return (
    <Chip tone={active ? 'ok' : 'muted'}>
      {k(active ? 'active' : 'inactive')}
    </Chip>
  )
}
