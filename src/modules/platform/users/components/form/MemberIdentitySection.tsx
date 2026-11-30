import { Lock, Mail } from 'lucide-react'
import { useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormInput } from '@/shared/components/form'
import { Label } from '@/shared/components/ui/label'
import { usernameHandle } from '@/shared/lib/user-label'

import type { PlatformMember } from '../../api/types'
import type { UserFormValues } from '../../model/user-form-schema'
import { Optional } from './Optional'
import { UsernameField } from './UsernameField'

/**
 * Member details: who they are (Name, plus Phone on edit) and how they sign in (Username and
 * Email — either one will do, and Username is required only while Email is empty).
 *
 * The sign-in pair is editable on create, and on edit only for an account this admin manages.
 * Otherwise it is plain text pointing at where the person changes it — never an RHF-disabled
 * input: `register(name, { disabled })` silently drops the value at submit, and the edit page
 * must not send these fields at all when it may not change them.
 */
export function MemberIdentitySection({
  mode,
  member,
  identityEditable,
}: {
  mode: 'create' | 'edit'
  member?: PlatformMember | null
  identityEditable: boolean
}) {
  const { t } = useTranslation()
  const nameLabel = (
    <>
      {t('users.form.name')} <Optional />
    </>
  )

  return (
    <div className="surface-hero space-y-4 p-5">
      <div className="space-y-1">
        <p className="text-eyebrow">{t('users.form.identityEyebrow')}</p>
        <p className="text-muted-foreground text-sm">
          {mode === 'create'
            ? t('users.form.identityCreateDesc')
            : t('users.form.identityEditDesc')}
        </p>
      </div>

      {mode === 'edit' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            name="name"
            label={nameLabel}
            placeholder={t('users.form.namePlaceholder')}
          />
          <FormInput
            name="phone"
            label={
              <>
                {t('users.form.phone')} <Optional />
              </>
            }
            placeholder={t('users.form.phonePlaceholder')}
          />
        </div>
      ) : (
        <FormInput
          name="name"
          label={nameLabel}
          placeholder={t('users.form.namePlaceholder')}
          className="max-w-md"
        />
      )}

      {identityEditable ? (
        <SignInIdFields currentUsername={member?.username ?? null} />
      ) : (
        <ReadOnlySignInIds member={member} />
      )}
    </div>
  )
}

function SignInIdFields({
  currentUsername,
}: {
  currentUsername: string | null
}) {
  const { t } = useTranslation()
  const email = useWatch<UserFormValues, 'email'>({ name: 'email' }) ?? ''
  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
      <UsernameField
        currentUsername={currentUsername}
        required={!email.trim()}
      />
      <FormInput
        name="email"
        type="email"
        label={
          <>
            {t('users.form.email')} <Optional />
          </>
        }
        icon={<Mail />}
        placeholder={t('users.form.emailPlaceholder')}
        hint={t('users.signIn.emailHint')}
        autoComplete="off"
      />
    </div>
  )
}

function ReadOnlySignInIds({ member }: { member?: PlatformMember | null }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t('users.signIn.username')}</Label>
          <p className="text-muted-foreground text-sm">
            {usernameHandle(member?.username) ?? '—'}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>{t('users.form.email')}</Label>
          <p className="break-all text-muted-foreground text-sm">
            {member?.email ?? '—'}
          </p>
        </div>
      </div>
      <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Lock className="size-3.5 shrink-0" />
        {t('users.signIn.managedByPerson')}
      </p>
    </div>
  )
}
