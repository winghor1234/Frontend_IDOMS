import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { moduleKey } from '@/core/api/query-keys'
import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { errorText } from '../api/queries'
import type { ObligationDetail } from '../model/obligation-types'
import { Chip, type Tone } from './status-chip'

interface Reminder {
  id: string
  offset_days: number
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'APP'
  recipient: string
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED'
  error: string | null
  sent_at: string | null
  created_at: string
}

const TONE: Record<Reminder['status'], Tone> = {
  QUEUED: 'info',
  SENT: 'ok',
  FAILED: 'bad',
  SKIPPED: 'muted',
}

/** Statuses that still get reminders (backend `REMINDABLE`). */
const REMINDABLE = ['NOTIFIED', 'COLLECTING', 'ESCALATED']

const key = (id: string) => [...moduleKey('reminders'), id] as const

/**
 * ການແຈ້ງເຕືອນ — every reminder the scheduler sent (or skipped, with why) for this obligation,
 * and a button to check now. Points: 30 / 15 / 7 days before (per section 5), due day, 1 day late.
 */
export function RemindersCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const k = (s: string, v?: Record<string, unknown>) =>
    t(`modules.reminders.${s}`, v)
  const canRun = useCan('obligations.manage') && REMINDABLE.includes(o.status)
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: key(o.id),
    queryFn: () =>
      apiClient.get<{ items: Reminder[] }>(
        `${endpoints.reminders.list}?obligation_id=${o.id}`
      ),
    staleTime: 15_000,
  })
  const run = useMutation({
    mutationFn: () =>
      apiClient.post<{ sent: number; skipped: number; failed: number }>(
        endpoints.reminders.run,
        { obligation_id: o.id }
      ),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: key(o.id) })
      toast.success(
        r.sent + r.skipped + r.failed
          ? k('ranResult', {
              sent: r.sent,
              skipped: r.skipped,
              failed: r.failed,
            })
          : k('ranNothing')
      )
    },
    onError: (e) =>
      toast.error(errorText(e, t('modules.projects.common.loadError'))),
  })

  const items = q.data?.items ?? []
  if (!canRun && items.length === 0) return null

  const point = (d: number) =>
    d > 0
      ? k('before', { count: d })
      : d === 0
        ? k('onDue')
        : k('late', { count: -d })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        {canRun && (
          <Button
            size="sm"
            variant="outline"
            disabled={run.isPending}
            onClick={() => run.mutate()}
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
                {r.recipient === 'staff'
                  ? k('staff')
                  : r.recipient === '-'
                    ? '—'
                    : r.recipient}{' '}
                · {formatDate(r.sent_at ?? r.created_at)}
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
