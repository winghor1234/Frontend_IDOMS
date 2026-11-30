import { useQueryClient } from '@tanstack/react-query'
import * as React from 'react'
import type { UseFormSetError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { normalizeUsername } from '@/shared/lib/username'

import {
  credentialsRefusalMessage,
  credentialsRefusalOf,
  identityConflictMessage,
  identityConflictOf,
  signInValidationIssues,
} from '../api/identity-errors'
import { usernameKeys } from '../api/queries'
import type { UsernameAvailability } from '../api/types'
import type { UserFormValues } from './user-form-schema'

/**
 * Put a failed create / edit where the admin will look for it, instead of a toast about a
 * field that is off-screen:
 *
 *  - `identity_conflict` → onto the Username or Email field, translated. A TAKEN username also
 *    primes the availability cache with the server's suggestion, so the field's own "Try …" chip
 *    offers it — one place renders suggestions, whether they came from the live check or from
 *    the submit (which is how a race between the two is caught).
 *  - `credentials_not_managed` → a toast naming why (the form only unlocks these fields for a
 *    managed account, so this means the rule changed under an open form).
 *  - a 422 on a sign-in field → onto that field.
 *
 * Returns false for everything else; the caller passes it on to `handleMutationError`.
 */
export function useIdentityErrorHandler(orgId: string | undefined) {
  const { t } = useTranslation()
  const qc = useQueryClient()

  return React.useCallback(
    (
      error: unknown,
      setError: UseFormSetError<UserFormValues>,
      typedUsername: string | undefined
    ): boolean => {
      const conflict = identityConflictOf(error)
      if (conflict) {
        setError(
          conflict.field,
          { type: 'server', message: identityConflictMessage(t, conflict) },
          { shouldFocus: true }
        )
        if (
          orgId &&
          typedUsername?.trim() &&
          conflict.field === 'username' &&
          conflict.reason === 'taken'
        ) {
          const username = normalizeUsername(typedUsername)
          qc.setQueryData<UsernameAvailability>(
            usernameKeys.availability(orgId, username),
            {
              username,
              available: false,
              reason: 'taken',
              suggestion: conflict.suggestion,
            }
          )
        }
        return true
      }

      const refusal = credentialsRefusalOf(error)
      if (refusal) {
        toast.error(credentialsRefusalMessage(t, refusal))
        return true
      }

      const issues = signInValidationIssues(error)
      for (const { field, message } of issues)
        setError(field, { type: 'server', message })
      return issues.length > 0
    },
    [orgId, qc, t]
  )
}
