import { createFileRoute, redirect } from '@tanstack/react-router'

/**
 * Legacy URL. Organization now lives at `/platform/settings/general`, the first tab of the
 * merged Settings page — `replace` keeps this hop out of history so Back doesn't bounce
 * through it.
 */
export const Route = createFileRoute('/_app/platform/organization/')({
  beforeLoad: () => {
    throw redirect({
      to: '/platform/settings/$section',
      params: { section: 'general' },
      replace: true,
    })
  },
})
