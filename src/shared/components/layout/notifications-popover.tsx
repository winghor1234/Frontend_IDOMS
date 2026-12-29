import { Link } from '@tanstack/react-router'
import { Bell, CheckCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { authStore } from '@/core/auth/auth-store'
import {
  type PlatformNotification,
  useMarkAllNotificationsReadMutation,
  useNotificationsQuery,
} from '@/modules/notifications/api/queries'
import { useOpenNotification } from '@/modules/notifications/api/use-open-notification'
import {
  notificationHref,
  notificationTitle,
} from '@/modules/notifications/model/notification-titles'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'

const MAX_PREVIEW = 8

export function NotificationsPopover() {
  const userId = authStore((s) => s.user?.id)
  const query = useNotificationsQuery(userId)
  const markAll = useMarkAllNotificationsReadMutation(userId)
  const openNotification = useOpenNotification(userId)
  const [open, setOpen] = useState(false)
  const  { t } = useTranslation()

  const items = query.data ?? []
  const unread = useMemo(() => items.filter((n) => !n.read_at).length, [items])
  const previewItems = items.slice(0, MAX_PREVIEW)


  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={
            unread > 0 ? `Notifications (${unread} unread)` : 'Notifications'
          }
          className="relative"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 ? (
            <span
              aria-hidden
              className="-right-0.5 -top-0.5 absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-semibold text-[10px] text-primary-foreground tabular-nums"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 p-0"
        aria-label="Notifications"
      >
        <header className="flex items-center justify-between gap-2 border-b px-4 py-2">
          <h2 className="font-semibold text-sm">{t('topBar.notifications.notification')}</h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending || unread === 0}
            className="h-8 gap-1.5 px-2 text-xs"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {t('topBar.notifications.markAllRead')}
          </Button>
        </header>

        <div className="max-h-96 overflow-y-auto py-1">
          {query.isLoading ? (
            <Empty label="Loading…" />
          ) : query.isError ? (
            <Empty label="Couldn't load notifications" />
          ) : previewItems.length === 0 ? (
            <Empty label="You're all caught up." />
          ) : (
            <ul>
              {previewItems.map((n) => (
                <Row
                  key={n.id}
                  item={n}
                  onOpen={() => {
                    if (openNotification(n)) setOpen(false)
                  }}
                />
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t px-3 py-2 text-center">
          <Button
            asChild
            variant="link"
            size="sm"
            className="h-8 text-muted-foreground hover:text-foreground"
          >
            <Link to="/notifications">{t('topBar.notifications.viewAll')}</Link>
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}

function Row({
  item,
  onOpen,
}: {
  item: PlatformNotification
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const isUnread = !item.read_at
  const opensSomewhere = notificationHref(item.link) !== null
  const text = (
    <>
      <p className="truncate font-medium text-sm">
        {notificationTitle(item, t)}
      </p>
      {item.body ? (
        <p className="line-clamp-2 text-muted-foreground text-xs">
          {item.body}
        </p>
      ) : null}
      <time
        className="mt-1 block text-muted-foreground text-[10px]"
        dateTime={item.created_at}
      >
        {formatRelative(item.created_at, t)}
      </time>
    </>
  )
  return (
    <li className="flex items-start gap-2 px-3 py-2 hover:bg-accent">
      <span
        aria-hidden
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
          isUnread ? 'bg-primary' : 'bg-transparent'
        }`}
      />
      {opensSomewhere ? (
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1">{text}</div>
      )}
    </li>
  )
}

function Empty({ label }: { label: string }) {
  return (
    <p className="py-6 text-center text-muted-foreground text-sm">{label}</p>
  )
}

function formatRelative(iso: string , t: TFunction): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diff = Date.now() - then
  const min = Math.round(diff / 60_000)
  if (min < 1) return t('topBar.notifications.justNow')
  if (min < 60) return t('topBar.notifications.minAgo', { n: min })
  const hr = Math.round(min / 60)
  if (hr < 24) return t('topBar.notifications.hourAgo', { n: hr })
  const day = Math.round(hr / 24)
  if (day < 7) return t('topBar.notifications.dayAgo', { n: day })
  return new Date(iso).toLocaleDateString()
}
