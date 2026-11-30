import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect } from 'react'
import { queryKeys } from '@/core/api/query-keys'
import { branchStore } from '@/core/organization/branch-store'
import type { MeBranch, MeResponse } from '@/core/types/auth'
import { authService } from './auth-service'
import { authStore } from './auth-store'
import { tokenStorage } from './token'

/**
 * Keep the persisted active-branch selection consistent with the branches the
 * member may actually operate. Seeds the member's preferred (default) branch
 * when nothing is selected, and clears/repairs a stale selection (e.g. after an
 * org switch or a branch reassignment) so list filters never point at a branch
 * outside the member's scope.
 */
function syncBranchSelection(me: MeResponse) {
  const allowed = me.branches ?? []
  const current = branchStore.getState().branchId
  const isCurrentValid =
    current != null && allowed.some((b) => b.id === current)
  if (isCurrentValid) return
  const fallback =
    me.default_branch_id ?? (allowed.length === 1 ? allowed[0].id : null)
  if (fallback !== current) branchStore.getState().setBranchId(fallback)
}

/**
 * Fetch ``/me`` and mirror the result into the in-memory ``authStore``
 * so legacy ``authStore.getState().user`` consumers keep working.
 * TanStack Query is the source of truth — the store is a thin
 * read-mirror. Refetches on window focus pick up server-side permission
 * changes within ~30 s.
 */
export function useMe() {
  const query = useQuery({
    queryKey: queryKeys.me(),
    queryFn: authService.fetchMe,
    enabled: !!tokenStorage.getAccessToken(),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    const me = query.data
    if (!me) return
    authStore
      .getState()
      .setAuth(
        me.user,
        me.organization,
        me.role,
        me.permissions,
        me.entitlements
      )
    syncBranchSelection(me)
  }, [query.data])

  return query
}

const NO_BRANCHES: ReadonlySet<string> = new Set()

function selectBranchIds(me: MeResponse): ReadonlySet<string> {
  return new Set((me.branches ?? []).map((b) => b.id))
}

/**
 * Ids of the branches the member may operate, from `/me`: every ACTIVE org branch for an
 * owner, only the assigned ones otherwise. `/me` sends no owner flag, so a deactivated branch
 * reads as out of scope even for an owner, whom the server never scopes. Empty until `/me`
 * lands — the same moment `authStore.permissions` does.
 *
 * A passive read of the query `useMe` fetches: that one is mounted once, by `AuthProvider`,
 * and owns fetching and freshness. This one sends no request of its own and skips `useMe`'s
 * store mirroring, so a table can call it once per row.
 */
export function useOperableBranchIds(): ReadonlySet<string> {
  const { data } = useQuery({
    queryKey: queryKeys.me(),
    queryFn: authService.fetchMe,
    enabled: false,
    select: selectBranchIds,
  })
  return data ?? NO_BRANCHES
}

const NO_ME_BRANCHES: readonly MeBranch[] = []

function selectBranches(me: MeResponse): readonly MeBranch[] {
  return me.branches ?? []
}

/**
 * The member's operable branches, name and id, from `/me` — same passive `enabled: false` read
 * as `useOperableBranchIds`, for filter bars that need a name to render, not just a scope check.
 */
export function useMeBranches(): readonly MeBranch[] {
  const { data } = useQuery({
    queryKey: queryKeys.me(),
    queryFn: authService.fetchMe,
    enabled: false,
    select: selectBranches,
  })
  return data ?? NO_ME_BRANCHES
}

const selectMustChangePassword = (me: MeResponse): boolean =>
  me.user.must_change_password === true

/**
 * Whether an admin-set password is still waiting to be replaced — what
 * `PasswordChangeGate` holds the app on. Passive, like `useOperableBranchIds`: `/me` is
 * fetched by `AuthProvider`, and seeded by the sign-in itself (`hydrateSession`), so the
 * flag is there before the first app screen renders.
 */
export function useMustChangePassword(): boolean {
  const { data } = useQuery({
    queryKey: queryKeys.me(),
    queryFn: authService.fetchMe,
    enabled: false,
    select: selectMustChangePassword,
  })
  return data ?? false
}

/** Fetch `/me` and seat the session everywhere (store + branch selection + query
 *  cache). Shared by the one-step login and the second (MFA) step. */
async function hydrateSession(queryClient: QueryClient): Promise<void> {
  const me = await authService.fetchMe()
  authStore
    .getState()
    .setAuth(me.user, me.organization, me.role, me.permissions, me.entitlements)
  syncBranchSelection(me)
  queryClient.setQueryData(queryKeys.me(), me)
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    // The login card renders the failure inline and localized; the global toast would
    // stack an untranslated "Request Error / Invalid username/email or password" on top of it.
    meta: { suppressErrorToast: true },
    mutationFn: authService.login,
    onSuccess: async (result) => {
      // A 2FA-enabled account is handed a challenge, not tokens — the page collects a
      // code and calls useLoginMfa. There's no session to hydrate yet.
      if (result.mfaRequired) return
      await hydrateSession(queryClient)
    },
  })
}

/** Second step of a 2FA sign-in — completes the challenge and hydrates the session. */
export function useLoginMfa() {
  const queryClient = useQueryClient()
  return useMutation({
    // Same as useLogin — the code step shows its own inline error.
    meta: { suppressErrorToast: true },
    // `remember` defaults to true: the tokens are issued at THIS step, so it is here that
    // the client decides which store seats them.
    mutationFn: ({
      mfaToken,
      code,
      remember = true,
    }: {
      mfaToken: string
      code: string
      remember?: boolean
    }) => authService.loginMfa(mfaToken, code, remember),
    onSuccess: () => hydrateSession(queryClient),
  })
}

/**
 * Biometric sign-in. Mirrors `useLoginMfa`: same session hydration, same suppressed toast
 * so the login card renders the failure inline instead of a floating one — and cancelling
 * an OS prompt must never look like an error at all.
 */
export function useLoginWebauthn() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: ({
      identifier,
      remember = true,
    }: {
      identifier?: string
      remember?: boolean
    }) => authService.loginWithBiometric(identifier, remember),
    onSuccess: () => hydrateSession(queryClient),
  })
}
