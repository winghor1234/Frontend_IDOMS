import { createFileRoute } from '@tanstack/react-router'

import { ObligationEditPage } from '../pages/obligation-form-page'

export const Route = createFileRoute('/_app/obligations/$obligationId/edit')({
  component: ObligationEditPage,
})
