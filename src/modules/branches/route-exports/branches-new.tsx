import { createFileRoute } from '@tanstack/react-router'

import { BranchCreatePage } from '../pages/branch-form-page'

export const Route = createFileRoute('/_app/branches/new')({
  component: BranchCreatePage,
})
