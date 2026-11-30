import { useId } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  PasswordInput,
  PasswordInputAdornmentToggle,
  PasswordInputInput,
} from '@/shared/components/ui/password-input'

/**
 * The first-sign-in gate's "Current password" — the one an admin handed out. Focused on
 * mount, since it is the first thing the gate asks for.
 */
export function CurrentPasswordField({
  field,
  errorKey,
}: {
  /** `register('current')` from the gate's form. */
  field: UseFormRegisterReturn
  /** i18n key of the field's zod message, passed only once the error is due. */
  errorKey?: string
}) {
  const { t } = useTranslation()
  const id = useId()

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor={id}>
        {t('passwordGate.current')}
      </label>
      <PasswordInput error={Boolean(errorKey)} className="min-h-11 px-3 py-2">
        <PasswordInputInput
          id={id}
          autoFocus
          autoComplete="current-password"
          placeholder={t('passwordGate.currentPlaceholder')}
          {...field}
        />
        <PasswordInputAdornmentToggle
          aria-label={t('authShared.togglePasswordVisibility')}
        />
      </PasswordInput>
      {errorKey ? (
        <p className="text-xs text-destructive">{t(errorKey)}</p>
      ) : null}
    </div>
  )
}
