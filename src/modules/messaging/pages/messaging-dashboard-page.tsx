import { Link } from '@tanstack/react-router'
import { BellRing, Plus, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useMessagingSummary } from '../api/queries'
import { DailyBars } from '../components/daily-bars'
import { ChannelIcon } from '../components/message-table'
import { MessagingNav } from '../components/messaging-nav'
import { Panel } from '../components/panel'
import { laoDate, laoTime } from '../model/messaging.rules'
import { CATEGORIES, CHANNELS, type MessagingSummary } from '../model/types'

/** ການແຈ້ງເຕືອນ ▸ ພາບລວມ (design `Ntf` dashboard). */
export function MessagingDashboardPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canSend = useCan('messaging.send')
  const summary = useMessagingSummary()
  const s = summary.data

  const createButton = canSend && (
    <Button asChild>
      <Link to="/messaging/new">
        <Plus className="mr-2 size-4" />
        {k('create')}
      </Link>
    </Button>
  )

  const body = () => {
    if (summary.isLoading) return <LoadingState />
    if (!s)
      return (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => summary.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      )
    if (!s.any)
      return (
        <NoResults
          icon={BellRing}
          title={k('dashboard.emptyTitle')}
          text={k('dashboard.emptyText')}
          action={
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link to="/messaging/settings">{k('dashboard.toRules')}</Link>
              </Button>
              {createButton}
            </div>
          }
        />
      )
    return <Dashboard s={s} />
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('dashboard.description', {
          date: laoDate(new Date().toISOString()),
        })}
        actions={createButton}
      />
      <MessagingNav />
      {body()}
    </div>
  )
}

function Dashboard({ s }: { s: MessagingSummary }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const topCategory = Math.max(1, ...Object.values(s.by_category))
  const rate = (c: { sent: number; failed: number }) =>
    c.sent + c.failed ? Math.round((c.sent / (c.sent + c.failed)) * 100) : null

  return (
    <>
      {s.failed > 0 && (
        <Banner tone="bad" icon={XCircle}>
          {k('dashboard.failedBanner', { count: s.failed })}{' '}
          <Link
            to="/messaging/history/failed"
            className="font-semibold underline"
          >
            {k('dashboard.failedAction')}
          </Link>
        </Banner>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link to="/messaging/history" search={{ tab: 'sent' }}>
          <KpiCard
            highlight
            label={k('dashboard.kpiSent')}
            value={s.sent}
            note={
              s.success_rate === null
                ? k('dashboard.kpiSentNoteNone')
                : k('dashboard.kpiSentNote', { rate: s.success_rate })
            }
          />
        </Link>
        <Link to="/messaging/history" search={{ tab: 'pending' }}>
          <KpiCard
            tone="info"
            label={k('dashboard.kpiPending')}
            value={s.pending}
            note={k('dashboard.kpiPendingNote')}
          />
        </Link>
        <Link to="/messaging/history/failed">
          <KpiCard
            tone="bad"
            label={k('dashboard.kpiFailed')}
            value={s.failed}
            note={k('dashboard.kpiFailedNote')}
          />
        </Link>
        <Link to="/messaging/history" search={{ tab: 'scheduled' }}>
          <KpiCard
            tone="ink"
            label={k('dashboard.kpiScheduled')}
            value={s.scheduled}
            note={k('dashboard.kpiScheduledNote')}
          />
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Panel title={k('dashboard.days')}>
          <DailyBars days={s.days} />
        </Panel>
        <Panel title={k('dashboard.byCategory')}>
          <ul className="m-0 list-none space-y-3 p-0">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link
                  to="/messaging/history"
                  search={{ category: c }}
                  className="block text-sm hover:underline"
                >
                  <span className="flex justify-between gap-2">
                    <span>{k(`category.${c}`)}</span>
                    <b className="tabular-nums">{s.by_category[c]}</b>
                  </span>
                  <span className="mt-1 block h-1.5 rounded-full bg-muted">
                    <span
                      className="block h-1.5 rounded-full bg-primary"
                      style={{
                        width: `${Math.round((s.by_category[c] / topCategory) * 100)}%`,
                      }}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-4 mb-0 list-none space-y-2 border-t p-0 pt-3 text-sm">
            {CHANNELS.map((c) => {
              const r = rate(s.by_channel[c])
              return (
                <li key={c} className="flex items-center gap-2">
                  <ChannelIcon channel={c} />
                  <b>{k(`channel.${c}`)}</b>
                  <span className="text-muted-foreground">
                    {r === null
                      ? k('dashboard.channelLineNone', {
                          count: s.by_channel[c].total,
                        })
                      : k('dashboard.channelLine', {
                          count: s.by_channel[c].total,
                          rate: r,
                        })}
                  </span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
      <Panel
        title={k('dashboard.upcoming')}
        aside={
          <Button asChild size="sm" variant="link">
            <Link to="/messaging/history" search={{ tab: 'scheduled' }}>
              {k('dashboard.seeAll')}
            </Link>
          </Button>
        }
      >
        {s.upcoming.length === 0 ? (
          <p className="m-0 text-muted-foreground text-sm">
            {k('dashboard.noUpcoming')}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y p-0">
            {s.upcoming.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <Link
                  to="/messaging/history/$messageId"
                  params={{ messageId: m.id }}
                  className="hover:underline"
                >
                  <b className="block font-medium">
                    {m.subject || m.body.slice(0, 60)}
                  </b>
                  <small className="text-muted-foreground">
                    {m.recipient_name} · {k(`channel.${m.channel}`)}
                  </small>
                </Link>
                <span className="whitespace-nowrap text-muted-foreground tabular-nums">
                  {laoDate(m.scheduled_at)} {laoTime(m.scheduled_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}
