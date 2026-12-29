import { Bell, CheckCircle2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/modules/notifications/api/queries'
import { useOpenNotification } from '@/modules/notifications/api/use-open-notification'
import { NotificationRow } from '@/modules/notifications/components/notification-row'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'

type Tab = 'all' | 'unread' | 'read'

export function NotificationsPage() {
  const user = authStore((s) => s.user)
  const { data: notifications = [], isLoading } = useNotificationsQuery(
    user?.id
  )
  const markAllRead = useMarkAllNotificationsReadMutation(user?.id)
  const markRead = useMarkNotificationReadMutation(user?.id)
  const openNotification = useOpenNotification(user?.id)
  const [tab, setTab] = useState<Tab>('all')
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.notifications',
  })

  const counts = useMemo(() => {
    return {
      all: notifications.length,
      unread: notifications.filter((n) => !n.read_at).length,
      read: notifications.filter((n) => n.read_at).length,
    }
  }, [notifications])

  const filtered = useMemo(() => {
    if (tab === 'unread') return notifications.filter((n) => !n.read_at)
    if (tab === 'read') return notifications.filter((n) => n.read_at)
    return notifications
  }, [notifications, tab])

  if (isLoading) return <LoadingState />

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={
          counts.unread > 0
            ? k('unread', { n: counts.unread })
            : k('caughtUp')
        }
        actions={
          counts.unread > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  await markAllRead.mutateAsync()
                  toast.success(k('allDone'))
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : k('failed'))
                }
              }}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {k('markAllRead')}
            </Button>
          ) : undefined
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="all">{k('tabs.all', { n: counts.all })}</TabsTrigger>
          <TabsTrigger value="unread">
            {k('tabs.unread', { n: counts.unread })}
          </TabsTrigger>
          <TabsTrigger value="read">{k('tabs.read', { n: counts.read })}</TabsTrigger>
        </TabsList>

        {(['all', 'unread', 'read'] as const).map((view) => (
          <TabsContent key={view} value={view} className="mt-4">
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-10 w-10" />}
                title={k(`empty.${view}Title`)}
                description={
                  view === 'unread' ? k('empty.unreadDesc') : k('empty.otherDesc')
                }
              />
            ) : (
              <Card>
                <CardContent className="divide-y p-0">
                  {filtered.map((n) => (
                    <NotificationRow
                      key={n.id}
                      notification={n}
                      onMarkRead={() => markRead.mutate(n.id)}
                      onOpen={() => openNotification(n)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
