import { Link } from '@tanstack/react-router'
import { CheckCircle2, SearchCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'
import { daysLeft } from '../model/audit.rules'
import type { Finding } from '../model/types'

/** "ຂໍ້ພົບເຫັນ": what must be fixed, by when, by whom; staff confirm a fix or send a reminder. */
export function FindingsList({
  findings,
  canManage,
  busy,
  onResolve,
}: {
  findings: Finding[]
  canManage: boolean
  busy: boolean
  onResolve: (f: Finding) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const today = todayIso()
  if (!findings.length)
    return (
      <EmptyState
        icon={<SearchCheck className="size-6" />}
        title={k('detail.noFindings')}
        description={k('detail.noFindingsHint')}
      />
    )
  return (
    <div>
      {findings.map((f) => {
        const done = f.status === 'RESOLVED'
        const left = daysLeft(f.due_date, today)
        return (
          <div
            key={f.id}
            className="space-y-2 border-b px-4 py-3 last:border-b-0"
          >
            <div className="flex flex-wrap items-start gap-2">
              <Chip tone={f.severity === 'HIGH' ? 'bad' : 'warn'}>
                {k(`severity.${f.severity}`)}
              </Chip>
              <span className="min-w-0 flex-1 font-medium">{f.title}</span>
              <Chip tone={done ? 'ok' : 'warn'}>
                {k(`findingStatus.${f.status}`)}
              </Chip>
            </div>
            <dl className="m-0 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{k('detail.action')}</dt>
              <dd className="m-0">{f.action}</dd>
              <dt className="text-muted-foreground">{k('detail.due')}</dt>
              <dd className="m-0">
                <span className="tabular-nums">{dmy(f.due_date)}</span>{' '}
                {!done && (
                  <small
                    className={
                      left < 0 ? 'text-(--tone-bad)' : 'text-muted-foreground'
                    }
                  >
                    {left < 0
                      ? k('dueLate', { n: -left })
                      : k('dueLeft', { n: left })}
                  </small>
                )}
              </dd>
              <dt className="text-muted-foreground">{k('detail.owner')}</dt>
              <dd className="m-0">{f.owner ?? '—'}</dd>
              {done && (
                <>
                  <dt className="text-muted-foreground">
                    {k('detail.resolved')}
                  </dt>
                  <dd className="m-0">
                    {f.resolved_by?.name ?? '—'} ·{' '}
                    {f.resolved_at ? dmy(f.resolved_at.slice(0, 10)) : ''}
                  </dd>
                </>
              )}
            </dl>
            {!done && canManage && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busy} onClick={() => onResolve(f)}>
                  <CheckCircle2 className="mr-2 size-4" />
                  {k('detail.resolve')}
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/messaging/new">{k('detail.remind')}</Link>
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
