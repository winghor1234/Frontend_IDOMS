import { createFileRoute } from '@tanstack/react-router'

import { ComplaintEditPage } from '../pages/complaint-form-page'

export const Route = createFileRoute('/_app/complaints/$complaintId/edit')({
  component: ComplaintEditPage,
})
