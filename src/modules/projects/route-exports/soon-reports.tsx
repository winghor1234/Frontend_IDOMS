import { createFileRoute } from '@tanstack/react-router'

import { ComingSoonPage } from '@/modules/projects/pages/coming-soon-page'

export const Route = createFileRoute('/_app/reports/')({
  component: () => <ComingSoonPage section="reports" />,
})
