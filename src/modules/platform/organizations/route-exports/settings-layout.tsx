import { createFileRoute } from '@tanstack/react-router'

import { SettingsLayoutPage } from '@/modules/platform/organizations/pages/settings-layout-page'

export const Route = createFileRoute(
  '/_app/platform/settings/_settings-layout'
)({
  component: SettingsLayoutPage,
})
