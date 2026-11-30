import { useNavigate } from '@tanstack/react-router'
import type { UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { handleMutationError } from '@/shared/lib/http/error'

import {
  useAssignRoleMutation,
  useUpdateUserMutation,
  useUpdateUserProfileMutation,
} from '../api/mutations'
import type { PlatformMember } from '../api/types'
import { useIdentityErrorHandler } from '../model/use-identity-errors'
import type { UserFormValues } from '../model/user-form-schema'
import { identityChanges } from '../model/user-payloads'

/**
 * The edit page's save: the account (name, phone and — only when this admin manages the
 * account and they actually changed — username / email), then the role, then the membership
 * profile. The first step stops the save on failure: a taken username or email lands on its
 * field rather than as a toast behind a form the admin is still looking at.
 */
export function useUserEditSubmit(orgId: string | undefined, userId: string) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const update = useUpdateUserMutation(orgId)
  const assignRole = useAssignRoleMutation(orgId)
  const updateProfile = useUpdateUserProfileMutation(orgId)
  const placeIdentityError = useIdentityErrorHandler(orgId)

  async function saveAccess(member: PlatformMember, values: UserFormValues) {
    const currentExpiry = member.role_expires_at?.slice(0, 10) ?? ''
    const nextExpiry = values.role_expires_at ?? ''
    if (values.role_id !== member.role.id || nextExpiry !== currentExpiry) {
      await assignRole.mutateAsync({
        id: member.id,
        role_id: values.role_id,
        expires_at: nextExpiry ? new Date(nextExpiry).toISOString() : null,
      })
    }
    await updateProfile.mutateAsync({
      id: member.id,
      data: {
        staff_id: values.staff_id?.trim() || null,
        staff_title: values.staff_title?.trim() || null,
        staff_note: values.staff_note?.trim() || null,
      },
    })
  }

  async function submit(
    member: PlatformMember,
    values: UserFormValues,
    form: UseFormReturn<UserFormValues>
  ) {
    try {
      await update.mutateAsync({
        id: member.id,
        data: {
          name: values.name?.trim() || undefined,
          phone: values.phone?.trim() || null,
          ...identityChanges(member, values),
        },
      })
    } catch (e) {
      if (!placeIdentityError(e, form.setError, values.username))
        handleMutationError(e)
      return
    }

    try {
      await saveAccess(member, values)
      toast.success(t('users.edit.updatedToast'))
      void navigate({ to: '/platform/users/$userId', params: { userId } })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('users.edit.failedToast'))
    }
  }

  return {
    submit,
    isPending:
      update.isPending || assignRole.isPending || updateProfile.isPending,
  }
}
