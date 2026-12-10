import { createFileRoute } from '@tanstack/react-router'

import { parseProfileSearch } from '../model/types'
import { ProjectEditPage } from '../pages/project-edit-page'

export const Route = createFileRoute('/_app/projects/$projectId/edit')({
  validateSearch: parseProfileSearch,
  component: ProjectEditPage,
})
