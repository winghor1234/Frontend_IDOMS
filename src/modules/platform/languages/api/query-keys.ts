import { moduleKey } from '@/core/api/query-keys'

/**
 * Derived from `moduleKey`, never retyped as a literal — see the rules at the top of
 * `core/api/query-keys.ts`. TanStack reports no error when an invalidation matches zero
 * queries, so a hand-written key that drifts fails silently and forever.
 */
export const languagesKeys = {
  all: moduleKey('languages'),
  /** This org's rows, including disabled ones. */
  list: () => [...languagesKeys.all, 'list'] as const,
  /** The platform catalog, flagged with what the org already has. */
  catalog: () => [...languagesKeys.all, 'catalog'] as const,
}
