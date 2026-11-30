import { KeyRound, Link2, Wand2 } from 'lucide-react'
import type React from 'react'
import {
  Controller,
  useFormContext,
  useFormState,
  useWatch,
} from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { PasswordFields } from '@/modules/platform/auth/components/password-fields'
import { FormCheckbox } from '@/shared/components/form/fields/FormCheckbox'
import { Button } from '@/shared/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'

import { generatePassword } from '../../model/generate-password'
import type { UserFormValues } from '../../model/user-form-schema'

/**
 * "How will they sign in?" — create only.
 *
 * A setup link the person redeems within 7 days (the admin pastes it into WhatsApp or LINE;
 * "also email it" is offered only when there is an address to send it to), or a password the
 * admin sets now: the account is active at once, the password is shown once on the success
 * panel, and by default the person must replace it at their first sign-in.
 */
export function SignInMethodSection() {
  const { t } = useTranslation()
  const { control } = useFormContext<UserFormValues>()
  const credential = useWatch({ control, name: 'credential' })
  const email = useWatch({ control, name: 'email' }) ?? ''

  return (
    <div className="surface space-y-4 p-5">
      <div className="space-y-1">
        <p className="text-eyebrow">{t('users.signIn.method.eyebrow')}</p>
        <p className="text-muted-foreground text-sm">
          {t('users.signIn.method.title')}
        </p>
      </div>

      <Controller
        control={control}
        name="credential"
        render={({ field }) => (
          <RadioGroup
            value={field.value}
            onValueChange={field.onChange}
            className="grid gap-3 sm:grid-cols-2"
          >
            <MethodCard
              value="invite"
              selected={field.value === 'invite'}
              icon={<Link2 />}
              title={t('users.signIn.method.invite')}
              description={t('users.signIn.method.inviteDesc')}
            />
            <MethodCard
              value="password"
              selected={field.value === 'password'}
              icon={<KeyRound />}
              title={t('users.signIn.method.password')}
              description={t('users.signIn.method.passwordDesc')}
            />
          </RadioGroup>
        )}
      />

      {credential === 'password' ? (
        <PasswordMethodFields />
      ) : email.trim() ? (
        <FormCheckbox
          name="send_email"
          label={t('users.signIn.method.alsoEmail')}
        />
      ) : null}
    </div>
  )
}

/** One selectable card of the radio pair — the console's `CredentialCard`, in portal idiom. */
function MethodCard({
  value,
  selected,
  icon,
  title,
  description,
}: {
  value: UserFormValues['credential']
  selected: boolean
  icon: React.ReactNode
  title: string
  description: string
}) {
  const id = `credential-${value}`
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
        selected
          ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
          : 'hover:bg-muted/40'
      )}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <span
        className={cn(
          'mt-0.5 shrink-0 [&_svg]:size-4',
          selected ? 'text-primary' : 'text-muted-foreground'
        )}
      >
        {icon}
      </span>
      <span className="text-sm">
        <span className="font-medium">{title}</span>
        <span className="block text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

/**
 * Password + confirm (the auth pages' own field group, so the rule checklist matches the policy
 * the server enforces), a Generate button that fills both, and the first-sign-in flag.
 */
function PasswordMethodFields() {
  const { t } = useTranslation()
  const { control, register, setValue } = useFormContext<UserFormValues>()
  const { errors, touchedFields, isSubmitted } = useFormState({
    control,
    name: ['password', 'confirm'],
  })
  const password = useWatch({ control, name: 'password' }) ?? ''
  const confirm = useWatch({ control, name: 'confirm' }) ?? ''

  const generate = () => {
    const next = generatePassword()
    const opts = { shouldDirty: true, shouldValidate: isSubmitted }
    setValue('password', next, opts)
    setValue('confirm', next, opts)
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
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
        showPasswordError={
          !!errors.password && (!!touchedFields.password || isSubmitted)
        }
        showConfirmError={
          !!errors.confirm && (!!touchedFields.confirm || isSubmitted)
        }
        confirmErrorKey={errors.confirm?.message}
      />
      <FormCheckbox
        name="must_change_password"
        label={t('users.signIn.method.mustChange')}
        hint={t('users.signIn.method.mustChangeHint')}
      />
    </div>
  )
}
