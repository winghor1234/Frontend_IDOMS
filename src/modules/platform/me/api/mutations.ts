import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { authStore } from '@/core/auth/auth-store'
import { rememberedIdentifier } from '@/core/auth/remembered-identifier'
import type { User } from '@/core/types/auth'
import {
  type BiometricDevice,
  registerBiometric,
  removeBiometricDevice,
} from '@/core/webauthn'

import { postSensitive, putSensitive } from './me-request'
import { meKeys } from './queries'
import type {
  ApiKeyCreated,
  MeUser,
  MfaEnrollPayload,
  MfaStatus,
} from './types'

/**
 * Every profile/avatar/email write returns the fresh `MeUser`; fold it straight into the
 * store so the header and profile page update instantly, without waiting on the `/me`
 * refetch that the accompanying invalidation kicks off.
 *
 * (AuthProvider now mounts `useMe`, so invalidating `['me']` does refetch and re-mirror on
 * its own — it used to hand-roll the fetch, which left the query with no observer and made
 * that invalidation a no-op. This fold is the fast path, no longer the only path.)
 */
function applyMeUserToStore(user: MeUser): void {
  const s = authStore.getState()
  if (!s.user || !s.organization) return
  const merged: User = { ...s.user, ...user }
  s.setAuth(merged, s.organization, s.role, s.permissions, s.entitlements)
}

export function useUpdateMeProfileMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: {
      name?: string | null
      bio?: string | null
      phone?: string | null
    }) => apiClient.patch<MeUser>(endpoints.me.profile, vars),
    onSuccess: (user) => {
      applyMeUserToStore(user)
      qc.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

export function useUploadAvatarMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return apiClient.postForm<MeUser>(endpoints.me.avatar, form)
    },
    onSuccess: (user) => {
      applyMeUserToStore(user)
      qc.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

export function useDeleteAvatarMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.delete<MeUser>(endpoints.me.avatar),
    onSuccess: (user) => {
      applyMeUserToStore(user)
      qc.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

// Password-change and email-change (which return 401 as a DOMAIN "wrong current
// password" signal) are handled with `postSensitive` directly in their sections
// so the shared fetcher's 401 → redirect-to-login path never fires; see
// `me-request.ts`, `password-section.tsx`, `email-section.tsx`.

/**
 * PUT /me/username — add or change your own username (current password re-verified).
 * Same 401-as-domain-signal rule as above, so `me-request.ts` rather than `apiClient`; the
 * dialog renders failures inline, so no global toast either.
 *
 * `onMutate` snapshots the username BEFORE the write: a device whose login box remembers
 * the old one is moved to the new one, or tomorrow's pre-fill would be a name that no longer
 * signs in. A device that remembers nobody, or somebody else, is left alone.
 */
export function useChangeUsernameMutation() {
  const qc = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { username: string; current_password: string }) =>
      putSensitive<MeUser>(endpoints.me.username, vars),
    onMutate: () => ({ before: authStore.getState().user?.username }),
    onSuccess: (user, _vars, ctx) => {
      rememberedIdentifier.replace(ctx?.before, user.username ?? user.email)
      applyMeUserToStore(user)
      qc.invalidateQueries({ queryKey: queryKeys.me(), exact: true })
    },
  })
}

/**
 * POST /me/email/remove — take the email off your account. The server refuses it unless a
 * username is left to sign in with; afterwards "Forgot password" can't reach this person.
 * Same shape as the username write above, including moving a remembered sign-in ID.
 */
export function useRemoveEmailMutation() {
  const qc = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: (currentPassword: string) =>
      postSensitive<MeUser>(endpoints.me.emailRemove, {
        current_password: currentPassword,
      }),
    onMutate: () => ({ before: authStore.getState().user?.email }),
    onSuccess: (user, _vars, ctx) => {
      rememberedIdentifier.replace(ctx?.before, user.username)
      applyMeUserToStore(user)
      qc.invalidateQueries({ queryKey: queryKeys.me(), exact: true })
    },
  })
}

export function useMfaEnrollMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiClient.post<MfaEnrollPayload>(endpoints.me.security.mfaEnroll),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.mfa() }),
  })
}

// verify / disable / regenerate re-verify a code or password and answer 400/401 as a
// DOMAIN signal — so they go through `postSensitive`, never the shared fetcher whose 401
// path would bounce the user to login.

export function useMfaVerifyMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (code: string) =>
      postSensitive<MfaStatus>(endpoints.me.security.mfaVerify, { code }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: meKeys.mfa() })
      qc.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

export function useMfaDisableMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (password: string) =>
      postSensitive<{ ok: boolean }>(endpoints.me.security.mfaDisable, {
        password,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: meKeys.mfa() })
      qc.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

export function useMfaRegenerateRecoveryCodesMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (password: string) =>
      postSensitive<{ recovery_codes: string[] }>(
        endpoints.me.security.mfaRecoveryCodesRegenerate,
        { password }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.mfa() }),
  })
}

export function useCreateApiKeyMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: {
      name: string
      scopes: string[]
      expires_at?: string | null
    }) => apiClient.post<ApiKeyCreated>(endpoints.me.security.apiKeys, vars),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.apiKeys() }),
  })
}

export function useRevokeApiKeyMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<void>(endpoints.me.security.apiKey(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.apiKeys() }),
  })
}

export function useRevokeSessionMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<void>(endpoints.me.security.session(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.sessions() }),
  })
}

export function useRevokeOtherSessionsMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiClient.post<{ revoked_sessions: number }>(
        endpoints.me.security.revokeOtherSessions
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.sessions() }),
  })
}

/**
 * Enrol a passkey on this device.
 *
 * The whole ceremony — options, the OS prompt, verification — runs inside
 * `registerBiometric`, so what surfaces here is either the created device or a
 * `BiometricError` the card can classify. No `postSensitive`: unlike the MFA and password
 * routes, a 401 from enrolment really does mean the session is dead, since the ceremony
 * itself never authenticates anybody.
 */
export function useRegisterPasskeyMutation() {
  const qc = useQueryClient()
  return useMutation({
    // The card renders cancellation and failure inline, next to the button that caused it.
    meta: { suppressErrorToast: true },
    mutationFn: (deviceName?: string): Promise<BiometricDevice> =>
      registerBiometric(deviceName),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.passkeys() }),
  })
}

export function useRemovePasskeyMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removeBiometricDevice(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKeys.passkeys() }),
  })
}
