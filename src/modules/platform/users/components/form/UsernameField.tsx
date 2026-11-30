import type { TFunction } from 'i18next'
import { AtSign, Check, Loader2, X } from 'lucide-react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { PERMISSIONS } from '@/core/constants/permissions'
import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { FormInput } from '@/shared/components/form'
import { Button } from '@/shared/components/ui/button'
import { isValidUsername, normalizeUsername } from '@/shared/lib/username'

import { useUsernameAvailabilityQuery } from '../../api/queries'
import type { UsernameAvailability } from '../../api/types'
import type { UserFormValues } from '../../model/user-form-schema'

/**
 * The username input plus its live "is it free?" line.
 *
 * Checked only once the value is locally valid, debounced 300 ms, and only for someone who may
 * add members (the endpoint is invite-gated; an editor holding `manage` alone gets the
 * submit-time answer instead). On edit, the person's own current username is never checked —
 * it would come back "taken", by them. The line also renders an answer a 409 on submit primed
 * into the same cache (`useIdentityErrorHandler`), which is how a race still ends in a
 * one-click suggestion.
 */
export function UsernameField({
  currentUsername,
  required,
}: {
  currentUsername: string | null
  required: boolean
}) {
  const { t } = useTranslation()
  const orgId = authStore((s) => s.organization?.id)
  const canCheck = useCan(PERMISSIONS.USERS_INVITE)
  const { control, setValue } = useFormContext<UserFormValues>()
  const { errors } = useFormState({ control, name: 'username' })
  const raw = useWatch({ control, name: 'username' }) ?? ''
  const normalized = normalizeUsername(raw)
  const debounced = useDebounce(normalized, 300)
  const checkable =
    isValidUsername(debounced) && debounced !== (currentUsername ?? '')
  const { data, isFetching } = useUsernameAvailabilityQuery(
    orgId,
    debounced,
    canCheck && checkable
  )
  // Mid-typing, the debounced answer is about an older value — say nothing rather than
  // something about a name that is no longer in the box.
  const settled = checkable && debounced === normalized

  return (
    <div className="space-y-1.5">
      <FormInput
        name="username"
        label={t('users.signIn.username')}
        requiredMark={required}
        icon={<AtSign />}
        placeholder={t('users.signIn.usernamePlaceholder')}
        hint={t('users.signIn.usernameHint')}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <div aria-live="polite">
        {settled ? (
          <AvailabilityLine
            answer={data}
            checking={isFetching && !data}
            // The field already shows the error in red; repeating it here would say it twice.
            errorShown={!!errors.username}
            onUse={(suggestion) =>
              setValue('username', suggestion, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
        ) : null}
      </div>
    </div>
  )
}

function AvailabilityLine({
  answer,
  checking,
  errorShown,
  onUse,
}: {
  answer: UsernameAvailability | undefined
  checking: boolean
  errorShown: boolean
  onUse: (suggestion: string) => void
}) {
  const { t } = useTranslation()
  if (checking) {
    return (
      <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Loader2 className="size-3.5 animate-spin" />
        {t('users.signIn.check.checking')}
      </p>
    )
  }
  if (!answer) return null
  if (answer.available) {
    return (
      <p className="flex items-center gap-1.5 text-emerald-600 text-xs dark:text-emerald-400">
        <Check className="size-3.5" />
        {t('users.signIn.check.available', { username: answer.username })}
      </p>
    )
  }
  const { suggestion } = answer
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-destructive text-xs">
      {errorShown ? null : (
        <span className="flex items-center gap-1.5">
          <X className="size-3.5" />
          {unavailableLabel(t, answer)}
        </span>
      )}
      {suggestion ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-6 rounded-full px-2.5 font-normal text-xs"
          onClick={() => onUse(suggestion)}
        >
          {t('users.signIn.check.try', { suggestion })}
        </Button>
      ) : null}
    </div>
  )
}

function unavailableLabel(t: TFunction, answer: UsernameAvailability): string {
  switch (answer.reason) {
    case 'reserved':
      return t('users.signIn.check.reserved', { username: answer.username })
    case 'invalid':
      return t('users.signIn.check.invalid', { username: answer.username })
    default:
      return t('users.signIn.check.taken', { username: answer.username })
  }
}
