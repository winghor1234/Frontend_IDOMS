/**
 * Root of a module-scoped key namespace: `moduleKey('orders')` → `['orders', 'modules']`.
 *
 * Every `src/modules/<name>/api/query-keys.ts` derives its `all` from this, so the shape
 * of a key is decided in one place instead of 38. Two rules follow from that:
 *
 * 1. **Never retype a key as a literal.** To invalidate another module, import its key
 *    factory. Hand-written literals drifted from the factories they were copying and the
 *    invalidations silently stopped matching anything — `['modules-orders']` never hit
 *    `ordersKeys.all` (`['orders', 'modules']`), so the realtime provider had been
 *    refetching nothing at all. TanStack matches by prefix and reports no error when a
 *    key matches zero queries, so this class of bug is invisible until someone notices a
 *    stale list.
 * 2. **Name first, `'modules'` second.** The prefix is what `invalidateQueries` matches
 *    on, so `['orders', 'modules']` lets one call clear a module's whole subtree.
 */
export const moduleKey = <const T extends string>(name: T) =>
  [name, 'modules'] as const

const branchesRoot = ['branches'] as const

export const queryKeys = {
  me: () => ['me'] as const,
  organizations: () => ['organizations'] as const,
  organization: (id: string) => ['organizations', id] as const,
  users: (orgId: string) => ['users', orgId] as const,
  user: (orgId: string, id: string) => ['users', orgId, id] as const,
  roles: () => ['roles'] as const,
  role: (id: string) => ['roles', id] as const,
  permissions: () => ['roles', 'permissions'] as const,
  /** The whole branches subtree, for every org — what a Trash restore invalidates. */
  branchesAll: () => branchesRoot,
  branches: (orgId: string) => [...branchesRoot, orgId] as const,
  branch: (orgId: string, id: string) => [...branchesRoot, orgId, id] as const,
  settings: (orgId: string) => ['settings', orgId] as const,
  files: (orgId: string) => ['files', orgId] as const,
  notifications: (userId: string) => ['notifications', userId] as const,
  auditLogs: (orgId: string) => ['auditLogs', orgId] as const,
  // No `entitlements` key: `limits`/`usage` ride on the `/me` payload, so they are refreshed
  // through `queryKeys.me()` (see `shared/entitlements/invalidate-entitlements`). There WAS an
  // `entitlements: (orgId) => ['entitlements', orgId]` here, invalidated in four places and
  // queried in none — four silent no-ops, and the reason a changed cap kept its old value
  // until a full reload. Rule 1 above, in its purest form.
} as const
