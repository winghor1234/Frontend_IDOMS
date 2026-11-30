import { Link, useNavigate } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import {
  useAssignRoleMutation,
  useInviteUserMutation,
} from '@/modules/platform/users/api/mutations'
import type { InviteIssuedResponse } from '@/modules/platform/users/api/types'
import { CredentialSuccessPanel } from '@/modules/platform/users/components/CredentialSuccessPanel'
import {
  UserForm,
  type UserFormValues,
} from '@/modules/platform/users/components/user-form'
import {
  type IssuedMember,
  toIssuedMember,
} from '@/modules/platform/users/model/sign-in-details'
import { useIdentityErrorHandler } from '@/modules/platform/users/model/use-identity-errors'
import { buildInvitePayload } from '@/modules/platform/users/model/user-payloads'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import { Button } from '@/shared/components/ui/button'
import { handleMutationError } from '@/shared/lib/http/error'

export function UserCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const org = authStore((s) => s.organization)
  const invite = useInviteUserMutation(org?.id)
  const assignRole = useAssignRoleMutation(org?.id)
  const placeIdentityError = useIdentityErrorHandler(org?.id)
  const { data: roles = [] } = usePlatformRolesQuery()

  // Holds the one copy of an admin-set password (the server never echoes it) until the admin
  // leaves the panel. `inviteUrl` inside it is server-built from WEB_BASE_URL — recomposing
  // it from window.location.origin would diverge from the link that was actually emailed.
  const [issued, setIssued] = useState<IssuedMember | null>(null)

  const roleOptions = roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.is_system,
    memberCount: r.member_count,
    permissionCount: r.permission_codes.length,
  }))

  async function handleSubmit(
    values: UserFormValues,
    form: UseFormReturn<UserFormValues>
  ) {
    let res: InviteIssuedResponse
    try {
      res = await invite.mutateAsync(buildInvitePayload(values))
    } catch (e) {
      if (!placeIdentityError(e, form.setError, values.username))
        handleMutationError(e)
      return
    }
    // The member exists from here on, so the panel shows even if the expiry call fails (that
    // failure has its own toast) — a password set just now is never shown anywhere else.
    if (values.role_expires_at) {
      await assignRole
        .mutateAsync({
          id: res.user.id,
          role_id: values.role_id,
          expires_at: new Date(values.role_expires_at).toISOString(),
        })
        .catch(() => undefined)
    }
    setIssued(toIssuedMember(res, values.password))
    toast.success(t('users.create.createdToast'))
  }

  return (
    <div className="w-full space-y-6">
      <FormPageHeader
        crumbs={[
          { label: t('users.create.breadcrumb'), to: '/platform/users' },
          { label: t('users.create.title') },
        ]}
        icon={<UserPlus />}
        title={t('users.create.title')}
        description={t('users.create.description')}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/platform/users">{t('users.create.allUsers')}</Link>
          </Button>
        }
      />

      {issued ? (
        <CredentialSuccessPanel
          issued={issued}
          onAddAnother={() => setIssued(null)}
          onDone={() => void navigate({ to: '/platform/users' })}
        />
      ) : (
        <UserForm
          mode="create"
          roles={roleOptions}
          onSubmit={handleSubmit}
          onCancel={() => void navigate({ to: '/platform/users' })}
          isLoading={invite.isPending || assignRole.isPending}
        />
      )}
    </div>
  )
}
