import { toast } from 'sonner'
import { ApiError, parseApiError } from '@/core/api/api-error'
import i18n from '@/core/i18n'

export function toErrorMessage(error: unknown): string {
  if (ApiError.isApiError(error)) return error.errorDetail
  if (error instanceof Error) return error.message
  return i18n.t('errors.unexpected')
}

/**
 * `MutationCache` passes the mutation as the 4th argument. A mutation whose failure is
 * already rendered as page content — the reset / invite links, where a 400 IS the
 * "this link is spent" screen — opts out with `meta: { suppressErrorToast: true }`
 * rather than showing a red toast on top of its own explanation.
 */
export function handleMutationError(
  error: unknown,
  _variables?: unknown,
  _context?: unknown,
  mutation?: { meta?: Record<string, unknown> }
): void {
  if (mutation?.meta?.suppressErrorToast) return
  const apiError = parseApiError(error)

  if (apiError.isValidationError) {
    // `errorDetail` only ever carried the FIRST issue's message — a 422 with 3 bad
    // fields showed 1 and silently dropped the other 2. When there's more than one,
    // list every field so the toast matches what the form actually rejected.
    const issues = apiError.issues ?? []
    const description =
      issues.length > 1
        ? issues
            .map((issue) =>
              issue.loc.length
                ? `${issue.loc.join('.')}: ${issue.msg}`
                : issue.msg
            )
            .join('\n')
        : apiError.errorDetail.trim() || i18n.t('errors.validationFallback')
    toast.error(i18n.t('errors.validationTitle'), { description })
    return
  }
  if (apiError.isConflict) {
    // Prefer the backend's specific reason (e.g. "Role 'Editor' is assigned to 3
    // member(s)…", "code already exists") — 409 here is a business conflict,
    // not only optimistic-concurrency. Fall back to the generic stale-record hint.
    toast.error(i18n.t('errors.conflictTitle'), {
      description:
        apiError.errorDetail.trim() || i18n.t('errors.conflictFallback'),
    })
    return
  }
  if (apiError.isForbidden) {
    // The backend emits several distinct 403 codes through this one path
    // (feature_not_entitled, organization_suspended, organization_archived,
    // membership_inactive, …) — show the specific reason and only fall back to the
    // generic sentence when errorDetail is empty.
    toast.error(i18n.t('errors.forbiddenTitle'), {
      description:
        apiError.errorDetail.trim() || i18n.t('errors.forbiddenFallback'),
    })
    return
  }

  const title = i18n.t(
    apiError.status >= 500 ? 'errors.serverTitle' : 'errors.requestTitle'
  )
  toast.error(title, {
    description: apiError.errorDetail,
  })
}
