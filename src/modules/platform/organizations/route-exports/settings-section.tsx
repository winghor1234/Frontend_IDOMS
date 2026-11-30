import { createFileRoute, redirect } from '@tanstack/react-router'

import { SettingsSectionPage } from '@/modules/platform/organizations/pages/settings-section-page'
import { resolveSectionSlug } from '@/modules/platform/organizations/settings/sections'

/**
 * A slug that never existed, or one retired by a later section merge, heals to the default
 * section instead of rendering an empty pane under the Settings chrome.
 */
export const Route = createFileRoute(
  '/_app/platform/settings/_settings-layout/$section'
)({
  beforeLoad: ({ params: { section } }) => {
    const resolved = resolveSectionSlug(section)
    if (resolved !== section) {
      throw redirect({
        to: '/platform/settings/$section',
        params: { section: resolved },
        replace: true,
      })
    }
  },
  component: function SettingsSectionRouteComponent() {
    const { section } = Route.useParams()
    return <SettingsSectionPage section={resolveSectionSlug(section)} />
  },
})
