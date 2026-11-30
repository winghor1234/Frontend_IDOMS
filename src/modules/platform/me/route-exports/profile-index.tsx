import { createFileRoute } from '@tanstack/react-router'

import { ProfilePage } from '@/modules/platform/me/pages/profile-page'

export const Route = createFileRoute('/_app/platform/me/')({
  // Optional `?tab=` lets the topbar dropdown deep-link straight to a section.
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    tab: typeof search.tab === 'string' ? search.tab : undefined,
  }),
  component: ProfilePage,
})
