import { useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { routeNoAccess, routePermissions } from '@/app/config/permission-config'
import { useCan } from '@/core/permissions/permission-hooks'
import { NoAccessState } from '@/shared/components/states/no-access-state'

/**
 * The permission a path requires, by longest-prefix match against `routePermissions`. Exported
 * so `nav-permission-parity.test.ts` can hold the sidebar to the SAME resolver the gate runs,
 * not a re-implementation of its matching rule.
 */
function matchedRoute(pathname: string): string | null {
  let best: string | null = null
  for (const routePath of Object.keys(routePermissions)) {
    if (pathname === routePath || pathname.startsWith(`${routePath}/`)) {
      if (!best || routePath.length > best.length) best = routePath
    }
  }
  return best
}

export function getRequiredPermission(pathname: string): string | null {
  const best = matchedRoute(pathname)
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
  // A page may bring its own refusal (e.g. the redesign's "ask the administrator" card).
  const Custom = routeNoAccess[matchedRoute(pathname) ?? '']
  return Custom ? <Custom /> : <NoAccessState />
}
