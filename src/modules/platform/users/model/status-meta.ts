import type { TFunction } from 'i18next'

import type { MemberStatus, PlatformMember } from '../api/types'

/** Display state, incl. the derived "invite expired" that isn't a stored status. */
export type DisplayStatus = MemberStatus | 'EXPIRED'

type BadgeVariant =
  | 'success'
  | 'secondary'
  | 'destructive'
  | 'warning'
  | 'outline'

export const STATUS_VARIANT: Record<DisplayStatus, BadgeVariant> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  SUSPENDED: 'destructive',
  PENDING: 'warning',
  EXPIRED: 'destructive',
}

export function statusLabel(t: TFunction, status: DisplayStatus): string {
  switch (status) {
    case 'ACTIVE':
      return t('users.status.active')
    case 'INACTIVE':
      return t('users.status.inactive')
    case 'SUSPENDED':
      return t('users.status.suspended')
    case 'EXPIRED':
      return t('users.status.inviteExpired')
    default:
      return t('users.status.pending')
  }
}

/**
 * Resolve what a member's status chip should show. The server already derives
 * ACTIVE/INACTIVE/SUSPENDED/PENDING; we only add the EXPIRED refinement for a
 * pending invite whose token has lapsed.
 */
export function memberDisplayStatus(m: PlatformMember): DisplayStatus {
  if (!m.accepted_at) {
    if (
      m.invitation_expires_at &&
      new Date(m.invitation_expires_at) < new Date()
    )
      return 'EXPIRED'
    return 'PENDING'
  }
  return m.status as MemberStatus
}

/** A member whose org-scoped status can be toggled from the row. */
export function canChangeStatus(m: PlatformMember, isSelf: boolean): boolean {
  return !!m.accepted_at && !m.is_owner && !isSelf
}
