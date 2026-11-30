import { createFileRoute } from '@tanstack/react-router'

import { ProjectDetailPage } from '@/modules/projects/pages/project-detail-page'

export const Route = createFileRoute('/_app/projects/$projectId')({
  component: ProjectDetailPage,
})
