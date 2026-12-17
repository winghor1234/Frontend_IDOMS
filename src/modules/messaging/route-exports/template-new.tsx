import { createFileRoute } from '@tanstack/react-router'

import { TemplateNewPage } from '../pages/template-form-page'

export const Route = createFileRoute('/_app/messaging/templates/new')({
  component: TemplateNewPage,
})
