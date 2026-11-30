import { createFileRoute } from '@tanstack/react-router'

import { ProjectRegisterPage } from '@/modules/projects/pages/project-register-page'

export const Route = createFileRoute('/_app/projects/register')({
  component: ProjectRegisterPage,
})
