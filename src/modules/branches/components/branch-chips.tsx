import { Award, MinusCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'

export function BranchStatusChip({ active }: { active: boolean }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.status',
  })
  return (
    <Chip
      tone={active ? 'ok' : 'muted'}
      icon={active ? undefined : MinusCircle}
    >
      {k(active ? 'active' : 'inactive')}
    </Chip>
  )
}

export function MainChip() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  return (
    <Chip tone="accent" icon={Award}>
      {k('main')}
    </Chip>
  )
}
