import { Check, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  passwordStrength,
  STRENGTH_STEPS,
} from '@/modules/platform/auth/lib/password-rules'

/**
 * Advisory feedback for a new password: a 3-segment meter plus the live rule
 * checklist. Both update on every keystroke — that is the whole point of the
 * field, and neither ever blocks submit (the zod schema does that).
 */
export function PasswordStrengthMeter({
  value,
  rulesId,
}: {
  value: string
  rulesId: string
}) {
  const { t } = useTranslation()
  const strength = passwordStrength(value)
  const filled = STRENGTH_STEPS[strength]

  return (
    <>
      <div
        aria-hidden="true"
        className="flex gap-1.5 pt-0.5"
        data-testid="password-strength"
      >
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors',
              step > filled
                ? 'bg-muted'
                : strength === 'weak'
                  ? 'bg-destructive'
                  : strength === 'fair'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
            )}
          />
        ))}
      </div>
      {strength !== 'empty' ? (
        <p className="text-xs text-muted-foreground">
          {t('authShared.strengthLabel')}{' '}
          <span
            className={cn(
              'font-medium',
              strength === 'weak'
                ? 'text-destructive'
                : strength === 'fair'
                  ? 'text-amber-600 dark:text-amber-500'
                  : 'text-emerald-600 dark:text-emerald-500'
            )}
          >
            {t(`authShared.strength.${strength}`)}
          </span>
        </p>
      ) : null}

      <ul id={rulesId} className="space-y-1 pt-0.5">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(value)
          return (
            <li
              key={rule.id}
              className={cn(
                'flex items-center gap-2 text-xs transition-colors',
                met
                  ? 'text-emerald-600 dark:text-emerald-500'
                  : 'text-muted-foreground'
              )}
            >
              <span
                className={cn(
                  'flex size-4 shrink-0 items-center justify-center rounded-full',
                  met
                    ? 'bg-emerald-500/15'
                    : 'bg-muted-foreground/10 text-muted-foreground'
                )}
              >
                {met ? (
                  <Check className="size-2.5" />
                ) : (
                  <X className="size-2.5" />
                )}
              </span>
              {t(`authShared.rules.${rule.id}`, { min: PASSWORD_MIN_LENGTH })}
            </li>
          )
        })}
      </ul>
    </>
  )
}
