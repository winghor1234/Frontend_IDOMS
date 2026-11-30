import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { DashboardLayout } from '@/app/layouts/dashboard-layout'
import { RouteErrorFallback } from '@/app/router/route-error-fallback'
import { RoutePermissionGate } from '@/app/router/route-permission-gate'
import { tokenStorage } from '@/core/auth/token'
import { PasswordChangeGate } from '@/modules/platform/auth/components/password-change-gate'

export const Route = createFileRoute('/_app')({
  beforeLoad: () => {
    if (!tokenStorage.getAccessToken()) {
      throw redirect({ to: '/login' })
    }
  },
  errorComponent: RouteErrorFallback,
  // The gate sits OUTSIDE the layout: until an admin-set password is replaced there is no
  // app to show, not even its chrome.
  component: () => (
    <PasswordChangeGate>
      <DashboardLayout>
        <RoutePermissionGate>
          <Outlet />
        </RoutePermissionGate>
      </DashboardLayout>
    </PasswordChangeGate>
  ),
})
