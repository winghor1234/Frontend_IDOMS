import { createFileRoute, redirect } from '@tanstack/react-router'

/**
 * Legacy URL. Language now lives at `/platform/settings/language`, the 7th tab of the
 * merged Settings page — `replace` keeps this hop out of history so Back doesn't bounce
 * through it.
 */
export const Route = createFileRoute('/_app/platform/languages/')({
  beforeLoad: () => {
    throw redirect({
      to: '/platform/settings/$section',
      params: { section: 'language' },
      replace: true,
    })
  },
})
