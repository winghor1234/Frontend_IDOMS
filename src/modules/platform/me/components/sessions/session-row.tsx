import { AlertTriangle, Info, LogOut, MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { formatDateTime } from '@/core/utils/date'
import type { Session } from '@/modules/platform/me/api/types'
import { useRelativeTime } from '@/modules/platform/me/lib/relative-time'
import {
  deviceIcon,
  placeLabel,
  revokeReasonLabel,
  type SessionTr,
  STATUS_VARIANT,
} from '@/modules/platform/me/lib/session-format'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

/** "203.0.113.9 · Vientiane, LA · active 10 minutes ago · expires in 29 days" */
function metaLine(
  session: Session,
  k: SessionTr,
  relativeTime: (v: string) => string | null
): string {
  const when =
    session.status !== 'ACTIVE'
      ? (revokeReasonLabel(session.revoked_reason, k) ?? k('row.ended'))
      : session.last_active_at
        ? k('row.active', { when: relativeTime(session.last_active_at) })
        : k('row.started', { when: relativeTime(session.created_at) })
  // The session's real remaining lifetime, straight from the server. Shown for every row
  // because it is a FACT about that session — unlike "ends when the browser closes", which
  // only this browser can know about itself and which is therefore confined to the current
  // -device panel. Guessing it for someone else's row and printing it on a security screen
  // would be worse than saying nothing.
  const expiry =
    session.status === 'ACTIVE' && session.expires_at
      ? k('row.expires', { when: relativeTime(session.expires_at) })
      : null
  return [
    session.network.ip_address ?? k('row.unknownIp'),
    placeLabel(session),
    when,
    expiry,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * One session in the list. Actions live behind a ⋯ menu so the row stays readable at
 * mobile width, matching the quick-actions treatment used across the module tables.
 * `showStatus` is on in the history view, where a row's outcome is the point.
 */
export function SessionRow({
  session,
  showStatus,
  onDetails,
  onRevoke,
  revoking,
}: {
  session: Session
  showStatus?: boolean
  onDetails: () => void
  onRevoke: () => void
  revoking: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.me.sessions',
  })
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const relativeTime = useRelativeTime()
  const Icon = deviceIcon(session.device.type)
  const canRevoke = session.status === 'ACTIVE' && !session.is_current

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-6">
      <button
        type="button"
        onClick={onDetails}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-[1.05rem]"
          aria-hidden
        >
          <Icon />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate font-medium text-sm">
              {session.device.label}
            </span>
            {session.is_current && (
              <Badge variant="success" size="sm">
                {c('thisDevice')}
              </Badge>
            )}
            {showStatus && !session.is_current && (
              <Badge variant={STATUS_VARIANT[session.status]} size="sm">
                {k(`status.${session.status}`)}
              </Badge>
            )}
            {session.client.app_label && (
              <Badge variant="muted" size="sm">
                {session.client.app_label}
              </Badge>
            )}
            {session.is_suspicious && (
              <Badge
                variant="destructive"
                size="sm"
                leadingIcon={<AlertTriangle />}
              >
                {k('row.unusual')}
              </Badge>
            )}
          </div>
          <p
            className="truncate text-muted-foreground text-xs"
            title={formatDateTime(session.last_active_at ?? session.created_at)}
          >
            {metaLine(session, k, relativeTime)}
          </p>
        </div>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            aria-label={k('row.actions', { name: session.device.label })}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onDetails}>
            <Info />
            {c('viewDetails')}
          </DropdownMenuItem>
          {canRevoke && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={revoking}
                onSelect={onRevoke}
              >
                <LogOut />
                {c('signOut')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
