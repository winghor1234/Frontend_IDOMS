import { Check, CircleAlert } from 'lucide-react'
import { useId, useState } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { PasswordStrengthMeter } from '@/modules/platform/auth/components/password-strength-meter'
import {
  PasswordInput,
  PasswordInputAdornmentToggle,
  PasswordInputInput,
} from '@/shared/components/ui/password-input'

export interface PasswordFieldsProps {
  /** `register('password')` / `register('confirm')` from the owning form. */
  passwordField: UseFormRegisterReturn
  confirmField: UseFormRegisterReturn
  /** Watched values — the meter and the match hint need them on every keystroke. */
  password: string
  confirm: string
  showPasswordError: boolean
  showConfirmError: boolean
  /** i18n key of the confirm field's zod message, shown only once the error is due. */
  confirmErrorKey?: string
  /** Label of the first field; defaults to "Password". The first-sign-in gate says "New
   *  password", because it sits under a current-password field. */
  passwordLabel?: string
}

/**
 * When the red rings are due. The checklist updates on every keystroke, but a ring waits
 * until the field is left (or submit is attempted) — otherwise every password looks
 * invalid halfway through being typed.
 */
export function duePasswordErrors(formState: {
  errors: { password?: unknown; confirm?: unknown }
  touchedFields: { password?: boolean; confirm?: boolean }
  isSubmitted: boolean
}) {
  const due = (field: 'password' | 'confirm') =>
    Boolean(formState.errors[field]) &&
    (formState.touchedFields[field] === true || formState.isSubmitted)
  return {
    showPasswordError: due('password'),
    showConfirmError: due('confirm'),
  }
}

/**
 * "Choose a new password" + confirm, with the strength meter, live rule checklist,
 * Caps Lock warning and match hint. Form-library-agnostic on purpose: it takes the
 * register bindings and the watched values, so accept-invite and reset-password can
 * share one field group instead of maintaining two copies of this UI.
 */
export function PasswordFields({
  passwordField,
  confirmField,
  password,
  confirm,
  showPasswordError,
  showConfirmError,
  confirmErrorKey,
  passwordLabel,
}: PasswordFieldsProps) {
  const { t } = useTranslation()
  const [capsLock, setCapsLock] = useState(false)
  const passwordId = useId()
  const confirmId = useId()
  const rulesId = useId()
  const confirmMatches = confirm.length > 0 && confirm === password

  return (
    <>
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor={passwordId}>
          {passwordLabel ?? t('authShared.password')}
        </label>
        <PasswordInput error={showPasswordError} className="min-h-11 px-3 py-2">
          <PasswordInputInput
            id={passwordId}
            autoComplete="new-password"
            aria-describedby={rulesId}
            placeholder={t('authShared.passwordPlaceholder')}
            onKeyUp={(e) =>
              setCapsLock(e.getModifierState?.('CapsLock') ?? false)
            }
            {...passwordField}
          />
          <PasswordInputAdornmentToggle
            aria-label={t('authShared.togglePasswordVisibility')}
          />
        </PasswordInput>

        <PasswordStrengthMeter value={password} rulesId={rulesId} />

        {capsLock ? (
          <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-500">
            <CircleAlert className="size-3.5" />
            {t('authShared.capsLockOn')}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor={confirmId}>
          {t('authShared.confirmPassword')}
        </label>
        <PasswordInput error={showConfirmError} className="min-h-11 px-3 py-2">
          <PasswordInputInput
            id={confirmId}
            autoComplete="new-password"
            placeholder={t('authShared.confirmPlaceholder')}
            {...confirmField}
          />
          <PasswordInputAdornmentToggle
            aria-label={t('authShared.togglePasswordVisibility')}
          />
        </PasswordInput>
        {showConfirmError ? (
          <p className="text-xs text-destructive">{t(confirmErrorKey ?? '')}</p>
        ) : confirmMatches ? (
          <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-500">
            <Check className="size-3.5" />
            {t('authShared.passwordsMatch')}
          </p>
        ) : null}
      </div>
    </>
  )
}
