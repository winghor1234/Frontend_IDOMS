import type { ReactNode } from 'react'

import { LeaveGuardProvider } from '@/shared/components/feedback/leave-guard-provider'

// Modal portal root - global dialogs rendered here
export function ModalProvider({ children }: { children: ReactNode }) {
  return <LeaveGuardProvider>{children}</LeaveGuardProvider>
}
