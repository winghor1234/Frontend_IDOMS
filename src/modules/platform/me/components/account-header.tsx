import { formatDistanceToNow } from 'date-fns'
import {
  CheckCircle2,
  Clock,
  Mail,
  ShieldCheck,
  ShieldOff,
  UserRound,
} from 'lucide-react'

import { authStore } from '@/core/auth/auth-store'
import { useMfaStatusQuery } from '@/modules/platform/me/api/queries'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import { Badge } from '@/shared/components/ui/badge'
import {
  userInitials,
  userLabel,
  usernameHandle,
} from '@/shared/lib/user-label'

/** "3 days ago" with a graceful fallback for a missing/invalid timestamp. */
function relativeTime(value: string | null | undefined): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? null
    : formatDistanceToNow(d, { addSuffix: true })
}

/**
 * Identity banner for the account page: avatar, name, `@username` and email (with a
 * verified badge) — either may be missing, a username-only account has no email — org +
 * status chips, and a security/last-sign-in meta cluster. Uses the shared `surface-hero`
 * treatment so it reads warmer than a plain card.
 */
export function AccountHeader() {
  const user = authStore((s) => s.user)
  const org = authStore((s) => s.organization)
  const { data: mfa } = useMfaStatusQuery()

  if (!user) return null

  const initials = userInitials(user)
  const verified = Boolean(user.email_verified_at)
  const lastLogin = relativeTime(user.last_login_at)
  const twoFactorOn = mfa?.enabled ?? user.mfa_enabled ?? false

  return (
    <section className="surface-hero p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-16 shrink-0 ring-4 ring-background sm:size-20">
            <AvatarImage src={user.avatar_url ?? undefined} />
            <AvatarFallback className="text-lg font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1.5">
            <p className="text-eyebrow">My account</p>
            <h1 className="truncate font-semibold text-2xl/tight tracking-tight">
              {userLabel(user)}
            </h1>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
              {user.username ? (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <UserRound className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {usernameHandle(user.username)}
                  </span>
                </span>
              ) : null}
              {user.email ? (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Mail className="size-3.5 shrink-0" />
                  <span className="truncate">{user.email}</span>
                  {verified ? (
                    <Badge variant="success" size="sm" className="ml-0.5 gap-1">
                      <CheckCircle2 className="size-3" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="warning" size="sm" className="ml-0.5">
                      Unverified
                    </Badge>
                  )}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {org?.name && <Badge variant="outline">{org.name}</Badge>}
              <Badge variant="outline" className="capitalize">
                {user.status.toLowerCase()}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:items-end">
          <span
            className={
              twoFactorOn
                ? 'inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 font-medium text-success text-xs'
                : 'inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 font-medium text-warning text-xs'
            }
          >
            {twoFactorOn ? (
              <ShieldCheck className="size-3.5" />
            ) : (
              <ShieldOff className="size-3.5" />
            )}
            {twoFactorOn ? '2FA on' : '2FA off'}
          </span>
          {lastLogin && (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
              <Clock className="size-3.5" />
              Last sign-in {lastLogin}
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
