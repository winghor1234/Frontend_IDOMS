import type { PlatformPermission } from '../api/types'
import { moduleOrder, parsePermission } from './permission-catalog'

export type CoverageLevel = 'full' | 'partial' | 'none'

export interface ModuleCoverage {
  module: string
  granted: string[]
  total: number
  level: CoverageLevel
}

/**
 * Buckets a role's granted permission codes against the full catalog, grouped by the same
 * top-level `module` prefix `permission-summary-list.tsx` already groups by (the first
 * `.`-separated segment of the code — e.g. everything under `modules.*` is one bucket). Kept
 * in this shared lib rather than the users module so both the roles and users surfaces read
 * coverage the same way.
 */
export function coverageByModule(
  grantedCodes: string[],
  allPermissions: PlatformPermission[]
): ModuleCoverage[] {
  const totalByModule = new Map<string, number>()
  for (const p of allPermissions) {
    const m = parsePermission(p.code).module
    totalByModule.set(m, (totalByModule.get(m) ?? 0) + 1)
  }

  const grantedByModule = new Map<string, string[]>()
  for (const code of grantedCodes) {
    const m = parsePermission(code).module
    const arr = grantedByModule.get(m)
    if (arr) arr.push(code)
    else grantedByModule.set(m, [code])
  }

  const rows: ModuleCoverage[] = [...grantedByModule.entries()].map(
    ([module, granted]) => {
      const total = totalByModule.get(module) ?? granted.length
      const level: CoverageLevel =
        granted.length >= total && total > 0
          ? 'full'
          : granted.length > 0
            ? 'partial'
            : 'none'
      return { module, granted, total, level }
    }
  )

  return rows.sort((a, b) => moduleOrder(a.module) - moduleOrder(b.module))
}

/** Modules the catalog knows about that this role has zero permissions in. */
export function modulesWithNoAccess(
  grantedCodes: string[],
  allPermissions: PlatformPermission[]
): string[] {
  const grantedModules = new Set(
    grantedCodes.map((c) => parsePermission(c).module)
  )
  const allModules = new Set(
    allPermissions.map((p) => parsePermission(p.code).module)
  )
  return [...allModules]
    .filter((m) => !grantedModules.has(m))
    .sort((a, b) => moduleOrder(a) - moduleOrder(b))
}
