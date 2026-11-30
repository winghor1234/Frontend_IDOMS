import { Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCreateRoleMutation } from '@/modules/platform/roles/api/mutations'
import {
  RoleForm,
  type RoleFormValues,
} from '@/modules/platform/roles/components/role-form'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import { Button } from '@/shared/components/ui/button'

export function RoleCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const create = useCreateRoleMutation()

  async function handleSubmit(values: RoleFormValues) {
    try {
      const role = await create.mutateAsync({
        name: values.name,
        // Optional: omit when empty. The create endpoint accepts a string or
        // absence, but rejects null — so send undefined, not null.
        description: values.description?.trim() || undefined,
        permission_codes: values.permission_codes,
      })
      toast.success(t('roles.form.createdToast'))
      void navigate({
        to: '/platform/roles/$roleId',
        params: { roleId: role.id },
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('roles.form.createFailed'))
    }
  }

  return (
    <div className="w-full space-y-6">
      <FormPageHeader
        crumbs={[
          { label: t('roles.form.breadcrumb'), to: '/platform/roles' },
          { label: t('roles.form.createBreadcrumb') },
        ]}
        icon={<Plus />}
        title={t('roles.form.createTitle')}
        description={t('roles.form.createDescription')}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/platform/roles">{t('roles.form.allRoles')}</Link>
          </Button>
        }
      />

      <RoleForm
        mode="create"
        onSubmit={handleSubmit}
        onCancel={() => void navigate({ to: '/platform/roles' })}
        isLoading={create.isPending}
      />
    </div>
  )
}
