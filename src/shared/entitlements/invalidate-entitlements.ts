import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/core/api/query-keys'

/**
 * Refetch the org's entitlements — call it after anything that changes what is metered (a
 * user seat, a branch) or what is allowed.
 *
 * `limits` and `usage` ride on the `/me` payload and are mirrored into `authStore`, which is
 * what `useLimitUsage` reads. Nothing else refreshes them: without this, a delete leaves any
 * "N of M used" reading frozen at the numbers the page loaded with, and a changed cap stays at
 * the OLD value — both until a full reload.
 *
 * It goes through `queryKeys.me()` rather than a key of its own on purpose. `['entitlements',
 * orgId]` used to exist for exactly this and was invalidated in four places, but nothing ever
 * *queried* it — and TanStack reports no error when a key matches zero queries, so those calls
 * were silent no-ops for as long as they existed. `['me']` has a real observer (AuthProvider).
 */
export function invalidateEntitlements(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: queryKeys.me() })
}
