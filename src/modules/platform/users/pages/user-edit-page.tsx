import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, PencilLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import { usePlatformUserQuery } from '@/modules/platform/users/api/queries'
import { UserForm } from '@/modules/platform/users/components/user-form'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { userLabel, usernameHandle } from '@/shared/lib/user-label'

import { useUserEditSubmit } from './useUserEditSubmit'

export interface UserEditPageProps {
  userId: string
}

export function UserEditPage({ userId }: UserEditPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const org = authStore((s) => s.organization)
  const { data: member, isLoading } = usePlatformUserQuery(org?.id, userId)
  const save = useUserEditSubmit(org?.id, userId)
  const { data: roles = [] } = usePlatformRolesQuery()

  const roleOptions = roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.is_system,
    memberCount: r.member_count,
    permissionCount: r.permission_codes.length,
  }))

  if (isLoading) {
    return (
      <div className="w-full space-y-6">
        <Skeleton className="h-4 w-40" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-[420px] rounded-lg" />
      </div>
    )
  }

  if (!member) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center space-y-4 py-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <AlertTriangle
            className="h-6 w-6 text-muted-foreground"
            aria-hidden
          />
        </div>
        <h2 className="text-lg font-semibold">
          {t('users.edit.notFoundTitle')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('users.edit.notFoundDescription')}
        </p>
        <Button variant="outline" asChild>
          <Link to="/platform/users">{t('users.edit.backToUsers')}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6">
      <FormPageHeader
        crumbs={[
          { label: t('users.edit.breadcrumb'), to: '/platform/users' },
          { label: userLabel(member) },
        ]}
        icon={<PencilLine />}
        title={t('users.edit.title')}
        description={
          member.email ?? usernameHandle(member.username) ?? undefined
        }
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/platform/users/$userId" params={{ userId }}>
              {t('users.edit.viewProfile')}
            </Link>
          </Button>
        }
      />

      <UserForm
        mode="edit"
        member={member}
        roles={roleOptions}
        onSubmit={(values, form) => save.submit(member, values, form)}
        onCancel={() =>
          void navigate({ to: '/platform/users/$userId', params: { userId } })
        }
        isLoading={save.isPending}
      />
    </div>
  )
}
