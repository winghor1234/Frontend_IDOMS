import { Check, ChevronDown, CircleSlash, Power, PowerOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { userLabel } from '@/shared/lib/user-label'

import type { PlatformMember } from '../../api/types'
import {
  canChangeStatus,
  type DisplayStatus,
  memberDisplayStatus,
  STATUS_VARIANT,
  statusLabel,
} from '../../model/status-meta'

export type UserStatusControlProps = {
  member: PlatformMember
  canManage: boolean
  isSelf: boolean
  /** True while a status request for this row is in flight (disables the control). */
  pending: boolean
  onSetStatus: (member: PlatformMember, status: 'ACTIVE' | 'INACTIVE') => void
  onSuspend: (member: PlatformMember) => void
}

function StatusBadge({
  status,
  label,
}: {
  status: DisplayStatus
  label: string
}) {
  return <Badge variant={STATUS_VARIANT[status]}>{label}</Badge>
}

/**
 * Inline 3-state status control. Accepted, manageable members (not self, not the
 * owner) get a dropdown to switch Active / Inactive / Suspend; everyone else — read-only
 * viewers, the owner, yourself, and pending/expired invites — see a static chip.
 */
export function UserStatusControl({
  member,
  canManage,
  isSelf,
  pending,
  onSetStatus,
  onSuspend,
}: UserStatusControlProps) {
  const { t } = useTranslation()
  const display = memberDisplayStatus(member)
  const label = statusLabel(t, display)

  if (!canManage || !canChangeStatus(member, isSelf)) {
    return <StatusBadge status={display} label={label} />
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={pending}>
        <button
          type="button"
          disabled={pending}
          aria-label={t('users.status.changeAria', {
            name: userLabel(member),
          })}
          className={cn(
            'inline-flex items-center gap-1 rounded-md outline-none transition-opacity',
            'focus-visible:ring-2 focus-visible:ring-ring',
            pending ? 'opacity-50' : 'hover:opacity-80'
          )}
        >
          <StatusBadge status={display} label={label} />
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        <DropdownMenuItem onClick={() => onSetStatus(member, 'ACTIVE')}>
          <Power className="mr-2 size-3.5" />
          {t('users.status.active')}
          {display === 'ACTIVE' && <Check className="ml-auto size-3.5" />}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onSetStatus(member, 'INACTIVE')}>
          <PowerOff className="mr-2 size-3.5" />
          {t('users.status.inactive')}
          {display === 'INACTIVE' && <Check className="ml-auto size-3.5" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onSuspend(member)}
          className="text-destructive focus:text-destructive"
        >
          <CircleSlash className="mr-2 size-3.5" />
          {t('users.status.suspended')}
          {display === 'SUSPENDED' && <Check className="ml-auto size-3.5" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
