import { createFileRoute, redirect } from '@tanstack/react-router'

import { DEFAULT_SETTINGS_SECTION } from '@/modules/platform/organizations/settings/sections'

/**
 * `/platform/settings` is a resume link rather than a page of its own: it forwards to the
 * default section. `replace` keeps it out of history — otherwise Back out of a section
 * lands here and is immediately forwarded in again.
 */
export const Route = createFileRoute(
  '/_app/platform/settings/_settings-layout/'
)({
  beforeLoad: () => {
    throw redirect({
      to: '/platform/settings/$section',
      params: { section: DEFAULT_SETTINGS_SECTION },
      replace: true,
    })
  },
})
