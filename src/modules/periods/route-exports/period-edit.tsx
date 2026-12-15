import { createFileRoute } from '@tanstack/react-router'

import { PlanEditPage } from '../pages/plan-form-page'

export const Route = createFileRoute('/_app/periods/$periodId/edit')({
  component: PlanEditPage,
})
