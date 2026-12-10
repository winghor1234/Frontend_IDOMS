import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import type { DecisionRow } from '../model/types'
import { DecisionChip } from './decision-chip'

const COLS = 'md:grid-cols-[100px_2.2fr_1fr_1.2fr_2fr_90px]'

/** ປະຫວັດການຕັດສິນ: date · request · result · decider · reason · SLA. */
export function HistoryTable({ rows }: { rows: DecisionRow[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.historyPage',
  })
  return (
    <div className="text-sm">
      <div
        className={`hidden gap-3 border-b bg-muted/60 px-4 py-2 font-semibold text-muted-foreground text-xs md:grid ${COLS}`}
      >
        <div>{k('date')}</div>
        <div>{k('request')}</div>
        <div>{k('result')}</div>
        <div>{k('decider')}</div>
        <div>{k('reason')}</div>
        <div>SLA</div>
      </div>
      {rows.map((h) => (
        <Row key={`${h.request_id}:${h.step_no}`} h={h} />
      ))}
    </div>
  )
}

function Row({ h }: { h: DecisionRow }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.historyPage',
  })
  return (
    <div
      className={`grid grid-cols-2 items-center gap-3 border-b px-4 py-3 last:border-b-0 ${COLS}`}
    >
      <div className="tabular-nums">{dmy(h.decided_at.slice(0, 10))}</div>
      <div className="col-span-2 min-w-0 md:col-span-1">
        <Link
          to="/approvals/$requestId"
          params={{ requestId: h.request_id }}
          className="font-medium text-primary"
        >
          {[h.subject, h.company].filter(Boolean).join(' — ') || h.request_id}
        </Link>
        <small className="block text-muted-foreground">
          {h.code ?? h.request_id} · {t(`modules.approvals.type.${h.type}`)}
          {h.step_name ? ` · ${h.step_name}` : ''}
        </small>
      </div>
      <div>
        <DecisionChip status={h.decision} />
      </div>
      <div>{h.actor?.name ?? '—'}</div>
      <div className="col-span-2 text-muted-foreground md:col-span-1">
        {h.comment ?? '—'}
      </div>
      <div>
        {h.due_at ? (
          <Chip tone={h.late ? 'bad' : 'ok'}>
            {h.late ? k('late') : k('onTime')}
          </Chip>
        ) : (
          '—'
        )}
      </div>
    </div>
  )
}
