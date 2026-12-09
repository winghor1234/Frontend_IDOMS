import { Lock, MinusCircle, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'
import type { Role } from '../model/types'

/** ລະບົບ (locked) or ກຳນົດເອງ. */
export function RoleTypeChip({ role }: { role: Role }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.type',
  })
  return role.is_system ? (
    <Chip tone="muted" icon={Lock}>
      {k('system')}
    </Chip>
  ) : (
    <Chip tone="violet" icon={Pencil}>
      {k('custom')}
    </Chip>
  )
}

export function RoleStatusChip({ role }: { role: Role }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.status',
  })
  return role.is_active ? (
    <Chip tone="ok">{k('active')}</Chip>
  ) : (
    <Chip tone="muted" icon={MinusCircle}>
      {k('inactive')}
    </Chip>
  )
}
