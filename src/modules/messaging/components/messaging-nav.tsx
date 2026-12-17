import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useMessagingSummary } from '../api/queries'

const LINKS = [
  { to: '/messaging', key: 'dashboard', exact: true },
  { to: '/messaging/history', key: 'history', exact: true },
  { to: '/messaging/history/failed', key: 'failed', exact: true },
  { to: '/messaging/templates', key: 'templates', exact: true },
  { to: '/messaging/settings', key: 'rules', exact: true },
  { to: '/messaging/settings/channels', key: 'channels', exact: true },
] as const

/** The design's sub-navigation of ການແຈ້ງເຕືອນ (ພາບລວມ · ປະຫວັດ · ບໍ່ສຳເລັດ · ແມ່ແບບ · ກຳນົດການ · ຊ່ອງທາງ). */
export function MessagingNav() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.nav',
  })
  const failed = useMessagingSummary().data?.failed ?? 0
  return (
    <nav
      aria-label={k('dashboard')}
      className="flex flex-wrap gap-1 rounded-lg border bg-card p-1"
    >
      {LINKS.map((l) => (
        <Link
          key={l.key}
          to={l.to}
          activeOptions={{ exact: l.exact }}
          className="rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm hover:text-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground"
        >
          {l.key === 'failed' ? k('failed', { count: failed }) : k(l.key)}
        </Link>
      ))}
    </nav>
  )
}
