import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { paidPct } from '../model/period.rules'
import type { PeriodDetail } from '../model/types'
import { PaidBar } from './paid-bar'

/** Detail aside: progress, the plan's advance reminders, and the requests filed in the period. */
export function PeriodAside({ p }: { p: PeriodDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.detail',
  })
  const pct = paidPct(p)
  return (
    <aside className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{k('progress')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="m-0">
            <b className="text-2xl tabular-nums">{pct}%</b>{' '}
            <span className="text-muted-foreground">{k('paidWord')}</span>
          </p>
          <PaidBar pct={pct} status={p.status} label={k('progress')} />
          <small className="text-muted-foreground">
            {k('leftBiz', { n: p.left })}
          </small>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{k('reminders')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
          {p.plan.advance_days.length ? (
            p.plan.advance_days.map((d) => (
              <Chip key={d} tone="accent">
                {k('before', { n: d })}
              </Chip>
            ))
          ) : (
            <small className="text-muted-foreground">{k('noReminders')}</small>
          )}
          {p.plan.grace_days > 0 && (
            <Chip tone="warn">{k('grace', { n: p.plan.grace_days })}</Chip>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{k('requests')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {p.requests.length === 0 && (
            <small className="text-muted-foreground">{k('noRequests')}</small>
          )}
          {p.requests.map((r) => (
            <div key={r.id}>
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: r.obligation_id }}
                className="font-medium text-primary"
              >
                {r.obligation_code} · {r.company}
              </Link>
              <small className="block text-muted-foreground">
                {t(`modules.objections.types.${r.type}`)} ·{' '}
                {t(`modules.objections.status.${r.status}`)}
                {r.new_due_date && ` · ${dmy(r.new_due_date)}`}
              </small>
            </div>
          ))}
        </CardContent>
      </Card>
    </aside>
  )
}
