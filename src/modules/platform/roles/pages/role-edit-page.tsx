import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, PencilLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useUpdateRoleMutation } from '@/modules/platform/roles/api/mutations'
import { usePlatformRoleQuery } from '@/modules/platform/roles/api/queries'
import {
  RoleForm,
  type RoleFormValues,
} from '@/modules/platform/roles/components/role-form'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'

export interface RoleEditPageProps {
  roleId: string
}

export function RoleEditPage({ roleId }: RoleEditPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: role, isLoading } = usePlatformRoleQuery(roleId)
  const update = useUpdateRoleMutation()

  async function handleSubmit(values: RoleFormValues) {
    try {
      await update.mutateAsync({
        id: roleId,
        data: {
          name: values.name,
          // Optional: send null when empty so an existing description can be
          // cleared. The update endpoint accepts a string or null.
          description: values.description?.trim() || null,
          permission_codes: values.permission_codes,
        },
      })
      toast.success(t('roles.form.updatedToast'))
      void navigate({ to: '/platform/roles/$roleId', params: { roleId } })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('roles.form.updateFailed'))
    }
  }

  if (isLoading) {
    return (
      <div className="w-full space-y-6">
        <Skeleton className="h-4 w-40" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
        <Skeleton className="h-[420px] rounded-xl" />
      </div>
    )
  }

  if (!role) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center space-y-4 py-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <AlertTriangle
            className="h-6 w-6 text-muted-foreground"
            aria-hidden
          />
        </div>
        <h2 className="font-semibold text-lg">
          {t('roles.form.notFoundTitle')}
        </h2>
        <p className="text-muted-foreground text-sm">
          {t('roles.form.notFoundDescription')}
        </p>
        <Button variant="outline" asChild>
          <Link to="/platform/roles">{t('roles.form.backToRoles')}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6">
      <FormPageHeader
        crumbs={[
          { label: t('roles.form.breadcrumb'), to: '/platform/roles' },
          { label: role.name },
        ]}
        icon={<PencilLine />}
        title={t('roles.form.editTitle')}
        description={role.name}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/platform/roles/$roleId" params={{ roleId }}>
              {t('roles.form.viewRole')}
            </Link>
          </Button>
        }
      />

      <RoleForm
        mode="edit"
        role={role}
        onSubmit={handleSubmit}
        onCancel={() =>
          void navigate({ to: '/platform/roles/$roleId', params: { roleId } })
        }
        isLoading={update.isPending}
      />
    </div>
  )
}
