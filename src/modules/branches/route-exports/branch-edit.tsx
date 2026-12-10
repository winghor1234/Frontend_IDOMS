import { createFileRoute } from '@tanstack/react-router'

import { BranchEditPage } from '../pages/branch-form-page'

export const Route = createFileRoute('/_app/branches/$branchId/edit')({
  component: BranchEditPage,
})
