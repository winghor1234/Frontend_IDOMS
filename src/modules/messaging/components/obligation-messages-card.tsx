import { Link } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import type { ObligationDetail } from '@/modules/obligations/model/types'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { useMessagesQuery, useRunRules } from '../api/queries'
import { errorKey, laoDate, laoTime } from '../model/messaging.rules'
import { MessageStatusChip } from './message-status-chip'
import { ChannelIcon } from './message-table'

/** Statuses that still get reminders (backend `REMINDABLE`). */
const REMINDABLE = ['NOTIFIED', 'COLLECTING', 'ESCALATED']
const SHOWN = 10

/** Obligation detail tab "ການແຈ້ງເຕືອນ": the messages about it, and "ກວດ ແລະສົ່ງດຽວນີ້". */
export function ObligationMessagesCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canRun = useCan('messaging.send') && REMINDABLE.includes(o.status)
  const list = useMessagesQuery({ obligation_id: o.id, limit: SHOWN })
  const run = useRunRules()
  const items = list.data?.items ?? []

  async function runNow() {
    try {
      const r = await run.mutateAsync(o.id)
      toast.success(
        r.created
          ? k('obligation.ran', { count: r.created })
          : k('obligation.ranNothing')
      )
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('obligation.title')}</CardTitle>
        {canRun && (
          <Button
            size="sm"
            variant="outline"
            disabled={run.isPending}
            onClick={runNow}
          >
            {run.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {k('obligation.runNow')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2.5">
        <p className="m-0 text-muted-foreground text-xs">
          {k('obligation.hint')}
        </p>
        {items.length === 0 ? (
          <p className="m-0 text-muted-foreground text-sm">
            {k('obligation.empty')}
          </p>
        ) : (
          items.map((m) => (
            <div
              key={m.id}
              className="border-b pb-2.5 text-sm last:border-b-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  to="/messaging/history/$messageId"
                  params={{ messageId: m.id }}
                  className="flex items-center gap-1.5 font-medium hover:underline"
                >
                  <ChannelIcon channel={m.channel} />
                  {m.subject || m.body.slice(0, 50)}
                </Link>
                <MessageStatusChip status={m.status} />
              </div>
              <small className="block text-muted-foreground">
                {m.address || '—'} · {laoDate(m.sent_at ?? m.scheduled_at)}{' '}
                {laoTime(m.sent_at ?? m.scheduled_at)}
              </small>
              {m.status === 'FAILED' && (
                <small className="block text-(--tone-bad)">
                  {k(`error.${errorKey(m.error_code)}`)}
                </small>
              )}
            </div>
          ))
        )}
        {(list.data?.total ?? 0) > SHOWN && (
          <Button asChild size="sm" variant="link" className="px-0">
            <Link to="/messaging/history" search={{ q: o.code }}>
              {k('obligation.all')}
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
