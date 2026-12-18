import { createFileRoute } from '@tanstack/react-router'

import { CriterionEditPage } from '../pages/criterion-form-page'

export const Route = createFileRoute('/_app/audits/criteria/$criterionId')({
  component: CriterionEditPage,
})
