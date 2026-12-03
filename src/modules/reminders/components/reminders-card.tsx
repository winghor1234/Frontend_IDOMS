import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
import { errorText } from '@/modules/common/api/errors'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import type { ObligationDetail } from '@/modules/obligations/model/types'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { useRemindersQuery, useRunReminders } from '../api/queries'
import type { ObligationReminder } from '../model/types'

const TONE: Record<ObligationReminder['status'], Tone> = {
  QUEUED: 'info',
  SENT: 'ok',
  FAILED: 'bad',
  SKIPPED: 'muted',
}

/** Statuses that still get reminders (backend `REMINDABLE`). */
const REMINDABLE = ['NOTIFIED', 'COLLECTING', 'ESCALATED']

/**
 * ການແຈ້ງເຕືອນ — every reminder sent (or skipped, with why) for this obligation, and a
 * button to check now.
 */
export function RemindersCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const k = (s: string, v?: Record<string, unknown>) =>
    t(`modules.reminders.${s}`, v)
  const canRun = useCan('obligations.manage') && REMINDABLE.includes(o.status)
  const { data } = useRemindersQuery(o.id)
  const run = useRunReminders(o.id)
  const items = data?.items ?? []

  if (!canRun && items.length === 0) return null

  async function runNow() {
    try {
      const r = await run.mutateAsync()
      toast.success(
        r.sent + r.skipped + r.failed
          ? k('ranResult', { ...r })
          : k('ranNothing')
      )
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const point = (days: number) =>
    days > 0
      ? k('before', { count: days })
      : days === 0
        ? k('onDue')
        : k('late', { count: -days })

  const recipient = (r: ObligationReminder) =>
    r.recipient === 'staff'
      ? k('staff')
      : r.recipient === '-'
        ? '—'
        : r.recipient

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        {canRun && (
          <Button
            size="sm"
            variant="outline"
            disabled={run.isPending}
            onClick={runNow}
          >
            {run.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {k('runNow')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2.5">
        <p className="m-0 text-muted-foreground text-xs">{k('hint')}</p>
        {items.length === 0 ? (
          <p className="m-0 text-muted-foreground text-sm">{k('empty')}</p>
        ) : (
          items.map((r) => (
            <div
              key={r.id}
              className="border-b pb-2.5 text-sm last:border-b-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <b>{point(r.offset_days)}</b> · {k(`channel.${r.channel}`)}
                </span>
                <Chip tone={TONE[r.status]}>{k(`status.${r.status}`)}</Chip>
              </div>
              <small className="block text-muted-foreground">
                {recipient(r)} · {formatDate(r.sent_at ?? r.created_at)}
              </small>
              {r.error && (
                <small className="block text-amber-700">{r.error}</small>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
