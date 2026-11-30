import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiClient } from '@/core/api/api-client'
import { ApiError } from '@/core/api/api-error'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { toQuery } from '@/core/api/query-string'

import { usersApi } from './client'

import type {
  ListMembersParams,
  PlatformMember,
  PlatformMembersPage,
  UsernameAvailability,
  UserStats,
} from './types'

export type { PlatformMember, PlatformUser, RoleSummary } from './types'

/**
 * Server-paginated member list ({ items, total }). Separate from
 * `usePlatformUsersQuery` (a bare array with other callers) so the list page can
 * page/filter server-side without changing that shared hook's shape.
 */
export function usePlatformMembersPageQuery(
  orgId: string | undefined,
  params: ListMembersParams = {}
) {
  return useQuery<PlatformMembersPage>({
    queryKey: [...queryKeys.users(orgId ?? ''), 'page', params],
    queryFn: () => usersApi.list(params),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  })
}

/** Aggregate member counts for the stat cards + tab badges (GET /users/stats). */
export function usePlatformUsersStatsQuery(orgId: string | undefined) {
  return useQuery<UserStats>({
    queryKey: [...queryKeys.users(orgId ?? ''), 'stats'],
    queryFn: () => apiClient.get<UserStats>(endpoints.users.stats),
    enabled: !!orgId,
  })
}

export function usePlatformUsersQuery(
  orgId: string | undefined,
  params: ListMembersParams = {}
) {
  return useQuery<PlatformMember[]>({
    queryKey: [...queryKeys.users(orgId ?? ''), params],
    queryFn: () => {
      const qs = new URLSearchParams()
      if (params.search) qs.set('search', params.search)
      if (params.status) qs.set('status', params.status)
      if (params.role_id) qs.set('role_id', params.role_id)
      const suffix = qs.toString() ? `?${qs.toString()}` : ''
      return apiClient.getList<PlatformMember>(
        `${endpoints.users.list}${suffix}`
      )
    },
    enabled: !!orgId,
  })
}

/**
 * Under the users root on purpose: adding a member invalidates `queryKeys.users(orgId)`, which
 * drops every cached "available" answer along with the list — including the one for the name
 * that was just taken.
 */
export const usernameKeys = {
  availability: (orgId: string, username: string) =>
    [...queryKeys.users(orgId), 'username-available', username] as const,
}

/**
 * The username field's live check. `username` must already be normalized, and the caller only
 * enables this for a locally valid value (debounced) — the reserved list lives server-side, so
 * this is where "reserved" comes from. A 409 `taken` on submit primes this same key with the
 * server's suggestion, which is why a disabled query still renders: it reads that cache.
 */
export function useUsernameAvailabilityQuery(
  orgId: string | undefined,
  username: string,
  enabled: boolean
) {
  return useQuery<UsernameAvailability>({
    queryKey: usernameKeys.availability(orgId ?? '', username),
    queryFn: () =>
      apiClient.get<UsernameAvailability>(
        `${endpoints.users.usernameAvailable}${toQuery({ username })}`
      ),
    enabled: enabled && !!orgId && !!username,
    // Someone else can take a name at any moment; an answer is only good for a short while.
    staleTime: 15_000,
  })
}

export function usePlatformUserQuery(
  orgId: string | undefined,
  userId: string | undefined
) {
  return useQuery<PlatformMember>({
    queryKey: queryKeys.user(orgId ?? '', userId ?? ''),
    queryFn: () =>
      apiClient.get<PlatformMember>(endpoints.users.detail(userId ?? '')),
    enabled: !!orgId && !!userId,
  })
}

/**
 * A staff badge — the barcode + QR scan credential printed for a member. `qr_payload` is an
 * opaque scan string (the badge token), never a URL: a badge must never be resolvable by an
 * unauthenticated scan, so there is nothing here for a guest link to leak.
 */
export interface MemberBadge {
  member_id: string
  barcode: string | null
  qr_payload: string | null
  expiry_mode: 'NONE' | 'EXPIRE_AT'
  expires_at: string | null
  generated_at: string | null
  is_expired: boolean
}

export const memberBadgeKeys = {
  detail: (orgId: string, userId: string) =>
    [...queryKeys.user(orgId, userId), 'badge'] as const,
}

/**
 * GET /users/:id/badge. 404 until a badge has been generated — mirrored as `null` rather than
 * an error state, so a member with no badge yet renders "no badge" with a generate action.
 */
export function useMemberBadgeQuery(
  orgId: string | undefined,
  userId: string | undefined
) {
  return useQuery<MemberBadge | null>({
    queryKey: memberBadgeKeys.detail(orgId ?? '', userId ?? ''),
    queryFn: async () => {
      try {
        return await apiClient.get<MemberBadge>(
          endpoints.users.badge(userId ?? '')
        )
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      }
    },
    enabled: !!orgId && !!userId,
    retry: false,
  })
}
