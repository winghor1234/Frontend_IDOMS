import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { IdCard, Pencil, ShieldCheck, UserCheck, UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { queryKeys } from '@/core/api/query-keys'
import {
  useActivateUserMutation,
  useDeactivateUserMutation,
} from '@/modules/platform/users/api/mutations'
import type { PlatformMember } from '@/modules/platform/users/api/types'
import {
  memberDisplayStatus,
  STATUS_VARIANT,
  statusLabel,
} from '@/modules/platform/users/model/status-meta'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { userInitials, userLabel } from '@/shared/lib/user-label'

import type { UserRowActionsHandlers } from '../table/UserRowActions'
import { UserRowActions } from '../table/UserRowActions'
import { MemberSignInIds } from './MemberSignInIds'

export function MemberProfileHero({
  member,
  orgId,
  isSelf,
  canManage,
  statusPendingId,
  handlers,
}: {
  member: PlatformMember
  orgId: string | undefined
  isSelf: boolean
  canManage: boolean
  statusPendingId: string | null
  handlers: UserRowActionsHandlers
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const deactivate = useDeactivateUserMutation(orgId)
  const activate = useActivateUserMutation(orgId)

  // Deactivate/Reactivate only invalidate the org-wide list; without this the
  // hero itself would keep showing the old status badge until something else
  // happens to refetch this member.
  const invalidateThisMember = () => {
    if (orgId)
      qc.invalidateQueries({ queryKey: queryKeys.user(orgId, member.id) })
  }

  const isPending = !member.accepted_at
  const display = memberDisplayStatus(member)
  // These two set the PLATFORM-WIDE account status, which would lock the person out of every
  // shop — so the server allows them only for someone this admin manages; hide them otherwise.
  const canSetAccountStatus = member.can_manage_credentials

  return (
    <section className="surface-hero p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <Avatar className="size-20 shrink-0 ring-4 ring-background">
            <AvatarImage src={member.avatar_url ?? undefined} />
            <AvatarFallback className="text-lg font-semibold">
              {userInitials(member)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1.5">
            <h2 className="truncate font-semibold text-2xl/tight tracking-tight">
              {userLabel(member)}
            </h2>
            <MemberSignInIds username={member.username} email={member.email} />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <Badge variant="outline">{member.role.name}</Badge>
              {member.is_owner && (
                <Badge variant="secondary">{t('users.detail.owner')}</Badge>
              )}
              <Badge variant={STATUS_VARIANT[display]}>
                {statusLabel(t, display)}
              </Badge>
              {member.mfa_enabled ? (
                <Badge variant="success">
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  {t('users.detail.mfaOn')}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  {t('users.detail.noMfa')}
                </Badge>
              )}
            </div>
            {member.staff_id && (
              <div className="flex items-center gap-1.5 pt-0.5 text-muted-foreground text-xs">
                <IdCard className="size-3.5" />
                {t('users.detail.hero.staffCode', { code: member.staff_id })}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link
              to="/platform/users/$userId/edit"
              params={{ userId: member.id }}
            >
              <Pencil className="mr-2 h-4 w-4" />
              {t('users.detail.edit')}
            </Link>
          </Button>
          {!canSetAccountStatus ? null : display === 'ACTIVE' ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isSelf}
              onClick={() =>
                deactivate.mutate(member.id, {
                  onSuccess: invalidateThisMember,
                })
              }
              className="text-red-600"
            >
              <UserX className="mr-2 h-4 w-4" />
              {t('users.detail.deactivate')}
            </Button>
          ) : (
            !isPending && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  activate.mutate(member.id, {
                    onSuccess: invalidateThisMember,
                  })
                }
                className="text-emerald-700"
              >
                <UserCheck className="mr-2 h-4 w-4" />
                {t('users.detail.reactivate')}
              </Button>
            )
          )}
          {canManage && (
            <UserRowActions
              member={member}
              canManage={canManage}
              isSelf={isSelf}
              statusPending={statusPendingId === member.id}
              hideOpenProfile
              {...handlers}
            />
          )}
        </div>
      </div>
    </section>
  )
}
