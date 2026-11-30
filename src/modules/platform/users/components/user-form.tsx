import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { type UseFormReturn, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import type { PlatformMember } from '@/modules/platform/users/api/types'
import {
  buildUserFormSchema,
  type UserFormValues,
  userFormDefaults,
} from '@/modules/platform/users/model/user-form-schema'
import { FormProvider } from '@/shared/components/form'
import { Button } from '@/shared/components/ui/button'

import { MemberIdentitySection } from './form/MemberIdentitySection'
import type { RoleOption } from './form/options'
import { RoleAccessSection } from './form/RoleAccessSection'
import { SignInMethodSection } from './form/SignInMethodSection'
import { StaffInfoSection } from './form/StaffInfoSection'

export type { RoleOption, UserFormValues }

type UserFormProps = {
  mode: 'create' | 'edit'
  /** Existing member when editing; seeds defaults. */
  member?: PlatformMember | null
  roles: RoleOption[]
  /**
   * `form` comes along so the page can pin a server rejection (a taken username, an email
   * that already has an account) onto the field that caused it.
   */
  onSubmit: (
    values: UserFormValues,
    form: UseFormReturn<UserFormValues>
  ) => void | Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

/**
 * Shared member editor used by the create and edit pages: member details and sign-in IDs,
 * the create-only "How will they sign in?" block, the role, a collapsible staff
 * identity block, and a sticky action bar.
 *
 * Username / Email are editable on create, and on edit only when this admin manages the
 * account (`can_manage_credentials` — the server's managed-account rule); otherwise the form
 * shows them read-only and the edit page leaves them out of the PATCH.
 */
export function UserForm({
  mode,
  member,
  roles,
  onSubmit,
  onCancel,
  isLoading,
}: UserFormProps) {
  const { t } = useTranslation()
  const identityEditable = mode === 'create' || !!member?.can_manage_credentials
  const schema = useMemo(
    () => buildUserFormSchema(mode, { identityEditable, t }),
    [mode, identityEditable, t]
  )

  const methods = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: userFormDefaults(member),
  })

  return (
    <FormProvider
      methods={methods}
      onSubmit={(values) => onSubmit(values, methods)}
    >
      <MemberIdentitySection
        mode={mode}
        member={member}
        identityEditable={identityEditable}
      />
      {mode === 'create' ? <SignInMethodSection /> : null}
      <RoleAccessSection roles={roles} />
      <StaffInfoSection />

      {/* Sticky action bar — pinned within the scroll container */}
      <div className="-mx-6 sticky bottom-0 z-10 mt-2 border-t bg-background/85 px-6 py-3 backdrop-blur">
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('users.form.cancel')}
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading
              ? t('users.form.saving')
              : mode === 'edit'
                ? t('users.form.saveChanges')
                : t('users.form.sendInvite')}
          </Button>
        </div>
      </div>
    </FormProvider>
  )
}
