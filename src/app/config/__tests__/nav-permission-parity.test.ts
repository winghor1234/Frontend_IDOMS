import { describe, expect, it } from 'vitest'

import { getRequiredPermission } from '@/app/router/route-permission-gate'
import { type NavLink, navGroups } from '../sidebar-config'

/**
 * Cross-checks the sidebar against `permission-config.ts`'s `routePermissions` map, using the
 * SAME longest-prefix resolver the router's own `RoutePermissionGate` runs (`getRequiredPermission`,
 * not a re-implementation of its matching rule, so this can never drift from what actually gates
 * navigation).
 *
 * `permission-config.ts`'s own header states the failure mode this guards against: a sidebar
 * link whose target route requires a DIFFERENT permission than the link itself is gated on —
 * previously discoverable only by clicking every link by hand. A route with a stricter
 * longer-prefix entry is exactly what a sidebar link must ALSO declare, or a caller who passes
 * the nav gate hits a wall on the page beneath it.
 */
const allNavLinks = (): NavLink[] => navGroups.flatMap((group) => group.items)

describe('sidebar / route-permission parity', () => {
  it('finds at least one gated nav link to check', () => {
    const gated = allNavLinks().filter((link) => link.permission)
    expect(gated.length).toBeGreaterThan(0)
  })

  for (const link of allNavLinks()) {
    if (!link.permission) continue

    it(`${link.path}: sidebar permission matches the route guard's`, () => {
      expect(getRequiredPermission(link.path)).toBe(link.permission)
    })
  }

  it('gives every sidebar path a unique row', () => {
    const paths = allNavLinks().map((link) => link.path)
    expect(new Set(paths).size).toBe(paths.length)
  })
})
