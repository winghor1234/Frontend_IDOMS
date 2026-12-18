import { createFileRoute } from '@tanstack/react-router'

import { CriterionCreatePage } from '../pages/criterion-form-page'

export const Route = createFileRoute('/_app/audits/criteria/new')({
  component: CriterionCreatePage,
})
