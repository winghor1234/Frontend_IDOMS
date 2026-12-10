import { createFileRoute } from '@tanstack/react-router'

import { parseBizListSearch } from '../model/types'
import { ProjectsPage } from '../pages/projects-page'

export const Route = createFileRoute('/_app/projects/')({
  validateSearch: parseBizListSearch,
  component: ProjectsPage,
})
