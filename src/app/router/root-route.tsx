import { createRootRoute, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/app/layouts/app-shell'
import { RouteErrorFallback } from '@/app/router/route-error-fallback'

export const RootRoute = createRootRoute({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  errorComponent: RouteErrorFallback,
})
