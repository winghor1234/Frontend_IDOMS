import { createFileRoute } from '@tanstack/react-router'

import { ComplaintCreatePage } from '../pages/complaint-form-page'

export const Route = createFileRoute('/_app/complaints/new')({
  component: ComplaintCreatePage,
})
