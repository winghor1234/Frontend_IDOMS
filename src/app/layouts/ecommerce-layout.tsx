import type { ReactNode } from 'react'
import { DashboardLayout } from './dashboard-layout'

export function EcommerceLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>
}
