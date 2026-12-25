import { createFileRoute } from '@tanstack/react-router'

import { BranchDetailPage } from '../pages/branch-detail-page'

export const Route = createFileRoute('/_app/branches/$branchId/')({
  component: BranchDetailPage,
})
