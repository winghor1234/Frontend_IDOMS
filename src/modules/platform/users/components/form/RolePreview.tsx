import { KeyRound, ShieldCheck, Users } from 'lucide-react'
import { useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/shared/components/ui/badge'

import type { UserFormValues } from '../../model/user-form-schema'
import type { RoleOption } from './options'

/**
 * Live, read-only summary of the role selected above — its description plus the
 * permission and member counts — so an admin knows what they are granting
 * before sending the invite.
 */
export function RolePreview({ roles }: { roles: RoleOption[] }) {
  const { t } = useTranslation()
  const roleId = useWatch<UserFormValues>({ name: 'role_id' })
  const role = roles.find((r) => r.id === roleId)

  if (!role) {
    return (
      <p className="text-muted-foreground text-xs">
        {t('users.form.rolePreviewEmpty')}
      </p>
    )
  }

  const permissionCount = role.permissionCount ?? 0
  const memberCount = role.memberCount ?? 0

  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <div className="flex items-start gap-2.5">
        <span className="icon-tile size-7 shrink-0">
          <ShieldCheck className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-sm">{role.name}</span>
            {role.isSystem ? (
              <Badge variant="secondary" className="font-normal">
                {t('users.form.system')}
              </Badge>
            ) : null}
          </div>
          <p className="text-pretty text-muted-foreground text-xs">
            {role.description?.trim() || t('users.form.roleNoDescription')}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-muted-foreground text-xs">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="size-3.5" />
              {t('users.form.permissionCount', { count: permissionCount })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" />
              {t('users.form.memberCount', { count: memberCount })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
