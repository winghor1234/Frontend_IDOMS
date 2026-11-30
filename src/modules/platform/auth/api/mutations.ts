import { useMutation, useQueryClient } from '@tanstack/react-query'

import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { authService } from '@/core/auth/auth-service'
import type { MeResponse } from '@/core/types/auth'
import { postSensitive } from '@/modules/platform/me/api/me-request'
import type { ChangePasswordResult } from '@/modules/platform/me/api/types'

/**
 * POST /auth/reset-password — redeem a single-use reset grant.
 *
 * Public: no auth header is needed, and the endpoint answers 400 for an invalid,
 * expired or already-used token (never 401), so the fetcher's refresh-and-bounce
 * path never triggers here.
 */
export function useResetPasswordMutation() {
  return useMutation({
    // The page turns a failure into a status card; a global red toast on top of it
    // would just repeat the same news in worse words.
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { token: string; newPassword: string }) =>
      authService.resetPassword(vars.token, vars.newPassword),
  })
}

/**
 * POST /auth/forgot-password — ask for a reset link, by username or email.
 *
 * Public, and non-enumerating: the server answers the same for a known and an unknown
 * account, and for one with no email to send to. Errors are suppressed from the global
 * toast because the page renders its own confirmation, and a red toast here would tell a
 * visitor something the endpoint is deliberately built not to reveal.
 */
export function useForgotPasswordMutation() {
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { identifier: string }) =>
      authService.forgotPassword(vars.identifier),
  })
}

/**
 * POST /me/change-password from the first-sign-in gate: trade the password an admin set
 * for one only this person knows.
 *
 * Through `postSensitive`, like My Account's password form: a wrong CURRENT password is a
 * 401 here, a domain answer, and the shared fetcher reads any 401 as a stale token — it
 * would rotate the refresh token and retry before surfacing it. Other sessions are signed
 * out, because whoever set the password may be using it.
 *
 * The flag is dropped from the cached `/me` at once — the gate reads it there, and the
 * refetch that confirms it takes a round trip the person would otherwise sit through.
 */
export function useFirstPasswordChangeMutation() {
  const qc = useQueryClient()
  return useMutation({
    // The gate renders the failure inline, beside the fields.
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { current_password: string; new_password: string }) =>
      postSensitive<ChangePasswordResult>(endpoints.me.changePassword, {
        ...vars,
        revoke_other_sessions: true,
      }),
    onSuccess: () => {
      qc.setQueryData<MeResponse>(queryKeys.me(), (me) =>
        me ? { ...me, user: { ...me.user, must_change_password: false } } : me
      )
      void qc.invalidateQueries({ queryKey: queryKeys.me(), exact: true })
    },
  })
}
