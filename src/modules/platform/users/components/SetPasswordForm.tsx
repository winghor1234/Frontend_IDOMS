import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut, Wand2 } from 'lucide-react'
import * as React from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  duePasswordErrors,
  PasswordFields,
} from '@/modules/platform/auth/components/password-fields'
import { FormCheckbox } from '@/shared/components/form/fields/FormCheckbox'
import { Button } from '@/shared/components/ui/button'
import { DialogFooter } from '@/shared/components/ui/dialog'
import { userLabel } from '@/shared/lib/user-label'

import { setPasswordErrorMessage } from '../api/identity-errors'
import type { PlatformMember, SetPasswordInput } from '../api/types'
import { generatePassword } from '../model/generate-password'
import {
  type SetPasswordValues,
  setPasswordDefaults,
  setPasswordSchema,
} from '../model/set-password-schema'

export type SetPasswordOutcome = { password: string; mustChange: boolean }

/**
 * The Set password dialog's form: password + confirm with the auth pages' checklist, Generate,
 * and the first-sign-in flag. A refusal or a pending invite is explained inline rather than as
 * a toast, because the admin is still looking at this dialog.
 */
export function SetPasswordForm({
  member,
  isPending,
  onConfirm,
  onCancel,
  onDone,
}: {
  member: PlatformMember
  isPending: boolean
  onConfirm: (member: PlatformMember, input: SetPasswordInput) => Promise<void>
  onCancel: () => void
  onDone: (outcome: SetPasswordOutcome) => void
}) {
  const { t } = useTranslation()
  const [error, setError] = React.useState<string | null>(null)
  const methods = useForm<SetPasswordValues>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: setPasswordDefaults,
  })
  const { control, register, setValue, formState } = methods
  const password = useWatch({ control, name: 'password' }) ?? ''
  const confirm = useWatch({ control, name: 'confirm' }) ?? ''

  const generate = () => {
    const next = generatePassword()
    const opts = { shouldDirty: true, shouldValidate: formState.isSubmitted }
    setValue('password', next, opts)
    setValue('confirm', next, opts)
  }

  async function submit(values: SetPasswordValues) {
    setError(null)
    try {
      await onConfirm(member, {
        password: values.password,
        must_change_password: values.must_change_password,
      })
      onDone({
        password: values.password,
        mustChange: values.must_change_password,
      })
    } catch (e) {
      setError(setPasswordErrorMessage(t, e))
    }
  }

  return (
    // RHF's own provider (FormCheckbox reads the context) around a plain form: the shared
    // `FormProvider`'s page-scale spacing would stretch a dialog.
    <FormProvider {...methods}>
      <form
        onSubmit={methods.handleSubmit(submit)}
        noValidate
        className="min-w-0 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">
            {t('users.signIn.method.generateHint')}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leadingIcon={<Wand2 />}
            onClick={generate}
          >
            {t('users.signIn.method.generate')}
          </Button>
        </div>
        <PasswordFields
          passwordField={register('password')}
          confirmField={register('confirm')}
          password={password}
          confirm={confirm}
          {...duePasswordErrors(formState)}
          confirmErrorKey={formState.errors.confirm?.message}
        />
        <FormCheckbox
          name="must_change_password"
          label={t('users.signIn.method.mustChange')}
          hint={t('users.signIn.method.mustChangeHint')}
        />
        <p className="flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-300">
          <LogOut className="mt-px size-3.5 shrink-0" />
          {t('users.signIn.setPassword.signOutNote', {
            name: userLabel(member),
          })}
        </p>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('users.cancel')}
          </Button>
          <Button type="submit" isLoading={isPending}>
            {t('users.signIn.setPassword.confirm')}
          </Button>
        </DialogFooter>
      </form>
    </FormProvider>
  )
}
