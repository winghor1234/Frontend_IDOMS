import { createFileRoute } from '@tanstack/react-router'

import { ProjectsPage } from '@/modules/projects/pages/projects-page'

export const Route = createFileRoute('/_app/projects/')({
  component: ProjectsPage,
})
