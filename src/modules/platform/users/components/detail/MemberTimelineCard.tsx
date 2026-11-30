import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { formatDate, formatRelative } from '@/core/utils/date'
import type { PlatformMember } from '@/modules/platform/users/api/types'
import { Timeline } from '@/shared/components/data-display/timeline'
import { SectionCard } from '@/shared/components/layout/section-card'

/**
 * Every entry here comes straight off `PlatformMember` — no fabricated events.
 *
 * `invited_at` is when the membership was created, however that happened: an invitation, "Set
 * a password now", an import, the owner signing up. So it claims no more than it knows:
 * - pending → "Invited". Only an invitation leaves a member pending; but a username-only
 *   member's setup link is handed over by hand, and an import can skip the email, so this
 *   never says the invitation was SENT.
 * - accepted → "Added to the team". Accepting clears the invitation, so an invited member and
 *   one given a password look identical afterwards — and the password one was never invited.
 */
export function MemberTimelineCard({ member }: { member: PlatformMember }) {
  const { t } = useTranslation()
  const isPending = !member.accepted_at
  const now = new Date()

  const items = [
    member.last_login_at
      ? {
          id: 'last-login',
          title: t('users.detail.timeline.lastLoginEvent'),
          timestamp: formatRelative(member.last_login_at),
          tone: 'success' as const,
        }
      : null,
    member.role_expires_at && new Date(member.role_expires_at) > now
      ? {
          id: 'role-expires',
          title: t('users.detail.timeline.roleExpiresEvent'),
          timestamp: formatDate(member.role_expires_at),
          tone: 'warning' as const,
        }
      : null,
    isPending && member.invitation_expires_at
      ? {
          id: 'invite-expires',
          title: t('users.detail.timeline.inviteExpiresEvent'),
          timestamp: formatDate(member.invitation_expires_at),
          tone:
            new Date(member.invitation_expires_at) < now
              ? ('danger' as const)
              : ('warning' as const),
        }
      : null,
    member.accepted_at
      ? {
          id: 'joined',
          title: t('users.detail.timeline.joinedEvent'),
          timestamp: formatDate(member.accepted_at),
          tone: 'neutral' as const,
        }
      : null,
    {
      id: isPending ? 'invited' : 'added',
      title: isPending
        ? t('users.detail.timeline.invitedEvent')
        : t('users.detail.timeline.addedEvent'),
      timestamp: formatDate(member.invited_at),
      tone: 'neutral' as const,
    },
  ].filter((x): x is NonNullable<typeof x> => x !== null)

  return (
    <SectionCard
      icon={<CalendarClock className="size-4" />}
      title={t('users.detail.timeline.title')}
    >
      <Timeline items={items} />
    </SectionCard>
  )
}
