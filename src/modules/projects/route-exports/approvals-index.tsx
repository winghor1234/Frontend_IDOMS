import { createFileRoute } from '@tanstack/react-router'

import { ApprovalsPage } from '@/modules/projects/pages/approvals-page'

export const Route = createFileRoute('/_app/approvals/')({
  component: ApprovalsPage,
})
