import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import type { Sla } from '../model/queue.rules'
import type { ApprovalRequest } from '../model/types'
import { RequestTypeChip } from './request-type-chip'
import { SlaBar } from './sla-bar'

export interface QueueRow {
  request: ApprovalRequest
  sla: Sla | null
  /** May be ticked for "ອະນຸມັດທີ່ເລືອກ". */
  selectable: boolean
  canDecide: boolean
}

const COLS = 'md:grid-cols-[28px_2.2fr_1.1fr_1.1fr_1fr_1.2fr_auto]'

/** ຄິວອະນຸມັດ table: tick · request · type · submitter · amount · SLA · open. */
export function QueueTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
}: {
  rows: QueueRow[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onToggleAll: (on: boolean) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.queue',
  })
  const selectable = rows.filter((r) => r.selectable)
  const allOn =
    selectable.length > 0 && selectable.every((r) => selected.has(r.request.id))
  return (
    <div className="text-sm">
      <div
        className={`hidden items-center gap-3 border-b bg-muted/60 px-4 py-2 font-semibold text-muted-foreground text-xs md:grid ${COLS}`}
      >
        <div>
          <Checkbox
            aria-label={k('selectAll')}
            checked={allOn}
            disabled={!selectable.length}
            onCheckedChange={(v) => onToggleAll(v === true)}
          />
        </div>
        <div>{k('request')}</div>
        <div>{k('type')}</div>
        <div>{k('submitter')}</div>
        <div className="text-right">{k('amount')}</div>
        <div>{k('sla')}</div>
        <div className="sr-only">{k('action')}</div>
      </div>
      {rows.map((row) => (
        <Row
          key={row.request.id}
          row={row}
          on={selected.has(row.request.id)}
          onToggle={onToggle}
        />
      ))}
    </div>
  )
}

function Row({
  row: { request: r, sla, selectable, canDecide },
  on,
  onToggle,
}: {
  row: QueueRow
  on: boolean
  onToggle: (id: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.queue',
  })
  const code = r.code ?? r.id
  return (
    <div
      className={`grid grid-cols-[28px_1fr] items-center gap-x-3 gap-y-2 border-b px-4 py-3 last:border-b-0 ${COLS} ${on ? 'bg-primary/5' : ''}`}
    >
      <div>
        <Checkbox
          aria-label={k('select', { code })}
          checked={on}
          disabled={!selectable}
          onCheckedChange={() => onToggle(r.id)}
        />
      </div>
      <div className="min-w-0">
        <Link
          to="/approvals/$requestId"
          params={{ requestId: r.id }}
          className="font-medium text-primary"
        >
          {r.subject ? `${r.subject} — ${r.company ?? ''}` : (r.title ?? code)}
        </Link>
        <small className="block truncate text-muted-foreground">
          {code} · {r.company ?? '—'}
        </small>
      </div>
      <div className="col-start-2 md:col-start-auto">
        <RequestTypeChip type={r.type} />
      </div>
      <div className="col-start-2 md:col-start-auto">
        {r.submitted_by_name ?? '—'}
      </div>
      <div className="col-start-2 font-semibold tabular-nums md:col-start-auto md:text-right">
        {r.amount ? kip(r.amount) : '—'}
      </div>
      <div className="col-start-2 md:col-start-auto">
        <SlaBar sla={sla} />
      </div>
      <div className="col-start-2 md:col-start-auto">
        <Button asChild size="sm" variant={canDecide ? 'default' : 'outline'}>
          <Link to="/approvals/$requestId" params={{ requestId: r.id }}>
            {canDecide ? k('review') : k('view')}
          </Link>
        </Button>
      </div>
    </div>
  )
}
