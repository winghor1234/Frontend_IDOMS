import { createFileRoute } from '@tanstack/react-router'

import { parseRegisterSearch } from '../model/types'
import { ProjectRegisterPage } from '../pages/project-register-page'

export const Route = createFileRoute('/_app/projects/register')({
  validateSearch: parseRegisterSearch,
  component: ProjectRegisterPage,
})
