import { createFileRoute } from '@tanstack/react-router'

import { TemplateEditPage } from '../pages/template-form-page'

export const Route = createFileRoute('/_app/messaging/templates/$templateId')({
  component: TemplateEditPage,
})
