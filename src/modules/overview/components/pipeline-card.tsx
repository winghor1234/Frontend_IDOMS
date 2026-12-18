import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { useObligationsQuery } from '@/modules/obligations/api/queries'
import {
  ObligationStatusChip,
  STAGE_COLOR,
} from '@/modules/obligations/components/obligation-status-chip'
import { Button } from '@/shared/components/ui/button'
import type { Money, Stage } from '../model/types'

const ROWS = 8
const DAY_MS = 86_400_000
const daysTo = (iso: string) =>
  Math.round((Date.parse(iso) - Date.parse(todayIso())) / DAY_MS)

/** "ວົງຈອນພັນທະ": count + amount per stage; a pressed stage lists its obligations below. */
export function PipelineCard({
  stages,
  open,
}: {
  stages: Money[]
  open: Stage | undefined
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const navigate = useNavigate({ from: '/dashboard/' })
  const active = stages.reduce(
    (a, s, i) => (i > 0 && i < 5 ? a + s.count : a),
    0
  )
  const pick = (i: Stage) =>
    navigate({ search: { stage: open === i ? undefined : i }, replace: true })

  return (
    <section
      aria-labelledby="pipe-h"
      className="overflow-hidden rounded-lg border bg-card"
    >
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <h2 id="pipe-h" className="m-0 font-semibold text-base">
          {k('pipeline')}
        </h2>
        <small className="ml-auto text-muted-foreground">
          {k('pipelineHint', { count: active })}
        </small>
      </header>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {stages.map((s, i) => (
          <button
            key={STAGE_COLOR[i]}
            type="button"
            aria-pressed={open === i}
            onClick={() => pick(i as Stage)}
            style={{ borderTopColor: STAGE_COLOR[i] }}
            className="flex min-w-0 flex-col gap-0.5 border-t-4 border-r border-b bg-card px-3.5 pt-3 pb-3.5 text-left last:border-r-0 hover:bg-muted/50 aria-pressed:bg-primary/10 lg:border-b-0"
          >
            <small className="text-muted-foreground">
              {i + 1}. {k(`stage${i + 1}`)}
            </small>
            <b className="font-bold text-2xl tabular-nums leading-tight">
              {s.count}
            </b>
            <small className="truncate text-muted-foreground tabular-nums">
              {kip(s.amount)}
            </small>
          </button>
        ))}
      </div>
      {open !== undefined && <StageRows stage={open} />}
    </section>
  )
}

function StageRows({ stage }: { stage: Stage }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const q = useObligationsQuery({ stage, limit: ROWS })
  const items = q.data?.items ?? []
  return (
    <div className="border-t px-4">
      {items.length === 0 && !q.isLoading && (
        <p className="m-0 py-4 text-muted-foreground text-sm">
          {k('stageEmpty')}
        </p>
      )}
      <ul className="m-0 list-none divide-y p-0">
        {items.map((o) => {
          const days = daysTo(o.due_date)
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-48 flex-1">
                <Link
                  to="/obligations/$obligationId"
                  params={{ obligationId: o.id }}
                  className="font-medium text-primary text-sm"
                >
                  {o.code} · {o.company.name}
                </Link>
                <small className="block text-muted-foreground">
                  {k('dueLine', { date: dmy(o.due_date) })} ·{' '}
                  {days < 0
                    ? k('lateDays', { n: -days })
                    : k('leftDays', { n: days })}
                </small>
              </span>
              <ObligationStatusChip status={o.status} />
              <b className="text-sm tabular-nums">{kip(o.amount)}</b>
            </li>
          )
        })}
      </ul>
      {(q.data?.total ?? 0) > ROWS && (
        <div className="py-2">
          <Button asChild size="sm" variant="ghost">
            <Link to="/obligations" search={{ stage }}>
              {k('seeAllN', { count: q.data?.total ?? 0 })}
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}
