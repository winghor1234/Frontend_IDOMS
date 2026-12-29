import {
  AlertTriangle,
  type Bell,
  CheckCircle2,
  CircleDot,
  Info,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { PlatformNotification } from '@/modules/notifications/api/queries'
import {
  notificationHref,
  notificationTitle,
} from '@/modules/notifications/model/notification-titles'
import { useRelativeTime } from '@/modules/platform/me/lib/relative-time'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'

function iconFor(type: string): { Icon: typeof Bell; tint: string } {
  const lower = type.toLowerCase()
  if (lower.includes('invite') || lower.includes('member'))
    return { Icon: UserPlus, tint: 'text-emerald-600 bg-emerald-50' }
  if (lower.includes('alert') || lower.includes('error'))
    return { Icon: AlertTriangle, tint: 'text-rose-600 bg-rose-50' }
  if (lower.includes('feature') || lower.includes('release'))
    return { Icon: Sparkles, tint: 'text-amber-600 bg-amber-50' }
  return { Icon: Info, tint: 'text-sky-600 bg-sky-50' }
}

export function NotificationRow({
  notification,
  onMarkRead,
  onOpen,
}: {
  notification: PlatformNotification
  onMarkRead: () => void
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.notifications.row',
  })
  const relativeTime = useRelativeTime()
  const { Icon, tint } = iconFor(notification.type)
  const isUnread = !notification.read_at
  // A row with somewhere to go is a button over its whole text; one without stays plain text.
  const opensSomewhere = notificationHref(notification.link) !== null
  const text = (
    <>
      <div className="flex items-center gap-2">
        <p className="truncate text-sm font-medium ">
          {notificationTitle(notification, t)}
        </p>
        {isUnread && (
          <Badge variant="default" className="text-[10px]">
            {k('new')}
          </Badge>
        )}
        <Badge variant="outline" className="text-[10px] capitalize">
          {notification.title.replace(/_/g, ' ')}
        </Badge>
      </div>
      {notification.body && (
        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
          {notification.body}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        {relativeTime(notification.created_at)}
      </p>
    </>
  )
  return (
    <div className="flex items-start gap-3 p-4 transition-colors hover:bg-accent/40">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tint}`}
      >
        <Icon className="h-4 w-4" />
      </span>
      {opensSomewhere ? (
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1 ">{text}</div>
      )}
      <NotificationAction isUnread={isUnread} onMarkRead={onMarkRead} />
    </div>
  )
}

function NotificationAction({
  isUnread,
  onMarkRead,
}: {
  isUnread: boolean
  onMarkRead: () => void
}): ReactNode {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.notifications.row',
  })
  if (!isUnread) {
    return (
      <span
        role="img"
        className="mt-2 text-xs text-muted-foreground"
        title={k('alreadyRead')}
        aria-label={k('read')}
      >
        <CheckCircle2 className="h-4 w-4" />
      </span>
    )
  }
  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={onMarkRead}
      aria-label={k('markRead')}
      className="mt-1"
    >
      <CircleDot className="h-4 w-4" />
    </Button>
  )
}
