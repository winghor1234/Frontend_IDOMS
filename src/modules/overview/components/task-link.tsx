import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import type { DashboardTask } from '../model/types'

/** The page a task's action button opens. */
export function TaskLink({
  t,
  className,
  children,
}: {
  t: DashboardTask
  className?: string
  children: ReactNode
}) {
  const id = t.ref_id
  const p = { className, children }
  switch (t.kind) {
    case 'APPROVAL':
      return (
        <Link to="/approvals/$requestId" params={{ requestId: id }} {...p} />
      )
    case 'COLLECT':
      return (
        <Link
          to="/obligations/$obligationId"
          params={{ obligationId: id }}
          {...p}
        />
      )
    case 'FIX_OBLIGATION':
      return (
        <Link
          to="/obligations/$obligationId/edit"
          params={{ obligationId: id }}
          {...p}
        />
      )
    case 'FIX_PROJECT':
      return (
        <Link
          to="/projects/$projectId/edit"
          params={{ projectId: id }}
          {...p}
        />
      )
    case 'VERIFY_PAYMENT':
    case 'RESUBMIT_PAYMENT':
      return (
        <Link
          to="/finance/payments/$paymentId"
          params={{ paymentId: id }}
          {...p}
        />
      )
    case 'CERTIFICATE':
      return (
        <Link
          to="/certificates"
          search={{ tab: 'ready', q: t.code ?? undefined }}
          {...p}
        />
      )
    case 'AUDIT':
      return (
        <Link to="/audits/$auditId/assess" params={{ auditId: id }} {...p} />
      )
    case 'COMPLAINT':
      return (
        <Link
          to="/complaints/$complaintId"
          params={{ complaintId: id }}
          {...p}
        />
      )
    case 'FAILED_MESSAGES':
      return <Link to="/messaging/history/failed" {...p} />
  }
}
