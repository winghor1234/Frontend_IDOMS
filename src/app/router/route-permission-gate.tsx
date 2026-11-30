import { useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { routePermissions } from '@/app/config/permission-config'
import { useCan } from '@/core/permissions/permission-hooks'
import { NoAccessState } from '@/shared/components/states/no-access-state'

/**
 * The permission a path requires, by longest-prefix match against `routePermissions`. Exported
 * so `nav-permission-parity.test.ts` can hold the sidebar to the SAME resolver the gate runs,
 * not a re-implementation of its matching rule.
 */
export function getRequiredPermission(pathname: string): string | null {
  let best: string | null = null
  for (const routePath of Object.keys(routePermissions)) {
    if (pathname === routePath || pathname.startsWith(`${routePath}/`)) {
      if (!best || routePath.length > best.length) best = routePath
    }
  }
  return best ? (routePermissions[best] ?? null) : null
}

export function RoutePermissionGate({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  })

  const required = getRequiredPermission(pathname)
  const allowed = useCan(required ?? '')

  if (!required) return <>{children}</>
  if (allowed) return <>{children}</>
  return <NoAccessState />
}
