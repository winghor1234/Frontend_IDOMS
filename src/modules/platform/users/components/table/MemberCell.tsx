import { Link } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import { signInIdsLine, userInitials, userLabel } from '@/shared/lib/user-label'

import type { PlatformMember } from '../../api/types'

/**
 * The Member column: avatar, the person's label linking to their profile, then the sign-in IDs
 * they have (`@username · email` — a username-only member has no email, and older members no
 * username) and their staff code.
 */
export function MemberCell({ member }: { member: PlatformMember }) {
  const { t } = useTranslation()
  const ids = signInIdsLine(member)
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9">
        <AvatarImage src={member.avatar_url ?? undefined} />
        <AvatarFallback className="text-xs">
          {userInitials(member)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <Link
            to="/platform/users/$userId"
            params={{ userId: member.id }}
            className="truncate font-medium hover:underline"
          >
            {userLabel(member)}
          </Link>
          {member.mfa_enabled && (
            <span title={t('users.member.mfaOn')} className="shrink-0">
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            </span>
          )}
        </div>
        {ids ? (
          <p className="truncate text-muted-foreground text-xs">{ids}</p>
        ) : null}
        {member.staff_id && (
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {member.staff_id}
          </p>
        )}
      </div>
    </div>
  )
}
