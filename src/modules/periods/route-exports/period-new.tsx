import { createFileRoute } from '@tanstack/react-router'

import { PlanCreatePage } from '../pages/plan-form-page'

export const Route = createFileRoute('/_app/periods/new')({
  component: PlanCreatePage,
})
