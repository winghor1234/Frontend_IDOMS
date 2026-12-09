import {
  Clock,
  Lock,
  Mail,
  MinusCircle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Chip } from '@/modules/common/components/status-chip'
import type { Member } from '../model/types'
import { type ShownStatus, shownStatus } from '../model/users.rules'

const STATUS = {
  active: { tone: 'ok', icon: undefined },
  invited: { tone: 'info', icon: Mail },
  inviteExpired: { tone: 'warn', icon: Clock },
  inactive: { tone: 'muted', icon: MinusCircle },
  suspended: { tone: 'bad', icon: Lock },
} as const satisfies Record<ShownStatus, unknown>

export function UserStatusChip({ member }: { member: Member }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.status',
  })
  const s = shownStatus(member)
  return (
    <Chip tone={STATUS[s].tone} icon={STATUS[s].icon}>
      {k(s)}
    </Chip>
  )
}

/** 2FA on (green shield) / off (amber warning) — icon and word, never colour alone. */
export function MfaStatus({ on, prefix }: { on: boolean; prefix?: string }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users.mfa' })
  const Icon = on ? ShieldCheck : ShieldAlert
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium text-sm',
        on ? 'text-(--tone-ok)' : 'text-(--tone-warn)'
      )}
    >
      <Icon aria-hidden className="size-4" />
      {prefix}
      {k(on ? 'on' : 'off')}
    </span>
  )
}

export function Avatar({
  initial,
  large,
}: {
  initial: string
  large?: boolean
}) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-muted font-semibold',
        large ? 'size-14 text-xl' : 'size-8 text-sm'
      )}
    >
      {initial}
    </span>
  )
}
