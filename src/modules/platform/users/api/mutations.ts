import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { invalidateEntitlements } from '@/shared/entitlements/invalidate-entitlements'

import { type MemberBadge, memberBadgeKeys } from './queries'
import type {
  InviteIssuedResponse,
  InviteUserInput,
  MemberProfileInput,
  PasswordResetIssuedResponse,
  PlatformMember,
  PlatformUser,
  SetPasswordInput,
  SettableUserStatus,
  UpdateUserInput,
} from './types'

/**
 * Every write in this file can move a user seat — inviting spends one, removing frees one,
 * and switching a member INACTIVE/SUSPENDED frees one too (only ACTIVE members count).
 * The entitlements refresh lives here rather than at each call site so a new mutation cannot
 * quietly forget it: `usage.max_users` rides on the `/me` payload and nothing else refreshes
 * it.
 */
function invalidate(
  qc: ReturnType<typeof useQueryClient>,
  orgId: string | undefined
) {
  if (orgId) qc.invalidateQueries({ queryKey: queryKeys.users(orgId) })
  invalidateEntitlements(qc)
}

/**
 * Add a member — a setup link or an admin-set password (`credential`). The global error toast
 * is suppressed: the page pins an `identity_conflict` onto the Username / Email field in the
 * viewer's language and hands every other failure to `handleMutationError` itself, so the
 * conflict is not also toasted in the backend's English.
 */
export function useInviteUserMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: (vars: InviteUserInput) =>
      apiClient.post<InviteIssuedResponse>(endpoints.users.invite, vars),
    onSuccess: () => invalidate(qc, orgId),
  })
}

export function useUpdateUserProfileMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; data: MemberProfileInput }) =>
      apiClient.put<PlatformMember>(
        endpoints.users.profile(vars.id),
        vars.data
      ),
    onSuccess: (_, vars) => {
      invalidate(qc, orgId)
      if (orgId)
        qc.invalidateQueries({ queryKey: queryKeys.user(orgId, vars.id) })
    },
  })
}

/**
 * Re-issues the invite and returns the fresh link. `send_email: false` backs "copy invite
 * link" — the token rotates either way (the old link always dies), but the invitee is not
 * mailed again just because an admin wanted the URL to paste into a chat.
 */
export function useResendInviteMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { member_id: string; send_email?: boolean }) =>
      apiClient.post<InviteIssuedResponse>(endpoints.users.resendInvite, vars),
    onSuccess: () => invalidate(qc, orgId),
  })
}

/** PATCH /users/:id. Error toast suppressed for the same reason as the invite mutation. */
export function useUpdateUserMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { id: string; data: UpdateUserInput }) =>
      apiClient.patch<PlatformUser>(endpoints.users.detail(vars.id), vars.data),
    onSuccess: (_, vars) => {
      invalidate(qc, orgId)
      if (orgId)
        qc.invalidateQueries({ queryKey: queryKeys.user(orgId, vars.id) })
    },
  })
}

export function useAssignRoleMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: {
      id: string
      role_id: string
      expires_at?: string | null
    }) =>
      apiClient.post<PlatformMember>(endpoints.users.assignRole(vars.id), {
        role_id: vars.role_id,
        expires_at: vars.expires_at ?? null,
      }),
    onSuccess: (_, vars) => {
      invalidate(qc, orgId)
      if (orgId)
        qc.invalidateQueries({ queryKey: queryKeys.user(orgId, vars.id) })
    },
  })
}

export function useDeactivateUserMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<PlatformUser>(endpoints.users.deactivate(id)),
    onSuccess: () => invalidate(qc, orgId),
  })
}

export function useActivateUserMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<PlatformUser>(endpoints.users.activate(id)),
    onSuccess: () => invalidate(qc, orgId),
  })
}

/**
 * Org-scoped status change (activate / deactivate / suspend, with a reason). Preferred
 * over activate/deactivate: it touches only the membership, never the global User.status.
 */
export function useSetUserStatusMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: {
      id: string
      status: SettableUserStatus
      reason?: string | null
    }) =>
      apiClient.post<PlatformMember>(endpoints.users.setStatus(vars.id), {
        status: vars.status,
        reason: vars.reason ?? null,
      }),
    onSuccess: (_, vars) => {
      invalidate(qc, orgId)
      if (orgId)
        qc.invalidateQueries({ queryKey: queryKeys.user(orgId, vars.id) })
    },
  })
}

/** Admin-initiated MFA reset (member re-enrolls from scratch). */
export function useResetMfaMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<PlatformMember>(endpoints.users.resetMfa(id)),
    onSuccess: (_, id) => {
      invalidate(qc, orgId)
      if (orgId) qc.invalidateQueries({ queryKey: queryKeys.user(orgId, id) })
    },
  })
}

/**
 * Admin-initiated password reset. Emailed when the person has an address; the link comes back
 * to copy only for an account this admin manages (`reset_url` is null otherwise).
 */
export function useSendPasswordResetMutation() {
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<PasswordResetIssuedResponse>(
        endpoints.users.sendPasswordReset(id)
      ),
  })
}

/**
 * An admin sets a managed member's password — the way back in for someone with no email. The
 * server signs them out everywhere and, by default, makes them pick their own at the next
 * sign-in. The dialog renders a refusal in place (it names WHY), so no global toast.
 */
export function useSetPasswordMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: ({ id, ...body }: SetPasswordInput & { id: string }) =>
      apiClient.post<PlatformMember>(endpoints.users.setPassword(id), body),
    // `users(orgId)` is the prefix of every list page AND of `user(orgId, id)`, so the
    // detail's "must change password" state refreshes with it. No seat moves: no entitlements.
    onSuccess: () => {
      if (orgId) qc.invalidateQueries({ queryKey: queryKeys.users(orgId) })
    },
  })
}

export function useRemoveUserMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<void>(endpoints.users.detail(id)),
    onSuccess: () => invalidate(qc, orgId),
  })
}

/**
 * POST /users/accept-invite → a token envelope (NOT a user row), plus the username the
 * person signs in with next time — null for an email-only account. The page seats no
 * session from it: it sends them to /login, pre-filled with that username.
 */
export interface AcceptInviteResponse {
  access_token: string
  refresh_token: string
  token_type: 'bearer'
  expires_in: number
  username: string | null
}

export function useAcceptInviteMutation() {
  return useMutation({
    // Same reasoning as the reset-password mutation: the page renders the failure as
    // an "invite expired" card, so the global toast would only duplicate it.
    meta: { suppressErrorToast: true },
    mutationFn: (vars: { token: string; password: string; name?: string }) =>
      apiClient.post<AcceptInviteResponse>(endpoints.users.acceptInvite, vars),
  })
}

export interface GenerateMemberBadgeInput {
  userId: string
  expiry_mode?: 'NONE' | 'EXPIRE_AT'
  expires_at?: string | null
}

/** Mint (or re-mint) a badge — also mints the barcode itself, if the member has none yet. */
export function useGenerateMemberBadgeMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, ...body }: GenerateMemberBadgeInput) =>
      apiClient.post<MemberBadge>(endpoints.users.badge(userId), body),
    onSuccess: (_, { userId }) => {
      if (!orgId) return
      qc.invalidateQueries({ queryKey: memberBadgeKeys.detail(orgId, userId) })
      qc.invalidateQueries({ queryKey: queryKeys.user(orgId, userId) })
    },
  })
}

/**
 * Rotate the token only — the barcode and expiry configuration are preserved. The previously
 * printed card's QR stops working the instant this resolves; there is no grace window.
 */
export function useRegenerateMemberBadgeMutation(orgId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) =>
      apiClient.post<MemberBadge>(endpoints.users.badgeRegenerate(userId)),
    onSuccess: (_, userId) => {
      if (orgId)
        qc.invalidateQueries({
          queryKey: memberBadgeKeys.detail(orgId, userId),
        })
    },
  })
}
