import { Clock, Globe, Hourglass, LogIn, MapPin, Network } from 'lucide-react'
import type { ReactNode } from 'react'

import { tokenStorage } from '@/core/auth/token'
import { formatDateTime, formatRelative } from '@/core/utils/date'
import type { Session } from '@/modules/platform/me/api/types'
import {
  deviceIcon,
  loginMethodLabel,
} from '@/modules/platform/me/lib/session-format'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'

function Stat({
  icon,
  label,
  value,
  title,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
  title?: string
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-background/70 text-muted-foreground [&>svg]:size-3.5"
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-eyebrow">{label}</p>
        <p className="truncate font-medium text-sm" title={title}>
          {value}
        </p>
      </div>
    </div>
  )
}

/**
 * The session the user is looking at the page from, given its own panel above the
 * list. It is the reference point for judging every other row — "this is me, here is
 * what my own device looks like" — so it gets the facts spelled out rather than
 * compressed into a one-line summary.
 */
export function CurrentSessionPanel({
  session,
  onDetails,
}: {
  session: Session
  onDetails: () => void
}) {
  const Icon = deviceIcon(session.device.type)
  const method = loginMethodLabel(session.login_method)
  /**
   * Only THIS browser can know its own session is tab-scoped — it is a fact about local
   * storage, not something the server records. So it is stated here, on the current-device
   * panel, and nowhere else: inferring it for another row would be a guess printed as fact
   * on a security screen.
   *
   * The server's own deadline still applies and is the outer bound, so it rides along in the
   * tooltip rather than being replaced.
   */
  const tabScoped = tokenStorage.getScope() === 'session'
  const expiresAt = session.expires_at
  // Kept short because this sits in a narrow stat column that truncates — the full sentence,
  // and the server's own outer deadline, live in the tooltip.
  const endsValue = tabScoped
    ? 'On browser close'
    : expiresAt
      ? formatRelative(expiresAt)
      : 'Not set'
  const endsTitle = tabScoped
    ? [
        'Ends when you close this browser.',
        expiresAt ? `At the latest: ${formatDateTime(expiresAt)}` : null,
      ]
        .filter(Boolean)
        .join(' ')
    : expiresAt
      ? formatDateTime(expiresAt)
      : undefined

  return (
    <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="icon-tile size-10 shrink-0 [&>svg]:size-5"
            aria-hidden
          >
            <Icon />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-sm">
                {session.device.label}
              </span>
              <Badge variant="success" size="sm">
                This device
              </Badge>
              {session.client.app_label && (
                <Badge variant="muted" size="sm">
                  {session.client.app_label}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              You are signed in on this device right now.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onDetails}>
          View details
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-primary/15 border-t pt-4 sm:grid-cols-3 lg:grid-cols-6">
        <Stat
          icon={<Globe />}
          label="IP address"
          value={session.network.ip_address ?? 'Unknown'}
        />
        <Stat
          icon={<Network />}
          label="Network"
          value={session.network.label}
        />
        <Stat
          icon={<MapPin />}
          label="Location"
          value={session.network.location ?? 'Not available'}
        />
        <Stat
          icon={<LogIn />}
          label="Signed in"
          value={formatRelative(session.created_at)}
          title={formatDateTime(session.created_at)}
        />
        <Stat icon={<Clock />} label="Signed in with" value={method ?? '—'} />
        <Stat
          icon={<Hourglass />}
          label="Session ends"
          title={endsTitle}
          value={endsValue}
        />
      </div>
    </div>
  )
}
