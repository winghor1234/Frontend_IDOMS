import { Link } from '@tanstack/react-router'
import { HandCoins, MoreHorizontal, Pencil, Scale } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { cn } from '@/core/utils/cn'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { dueNote, holderOf } from '../model/detail.rules'
import { rowActions } from '../model/list.rules'
import type { ObligationListItem } from '../model/types'
import { ObligationStatusChip } from './obligation-status-chip'

/** Design `Obl` list table: tick, business, amount, due, status, holder, actions. */
export function OblTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
  desc,
  onSort,
}: {
  rows: ObligationListItem[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onToggleAll: (on: boolean) => void
  desc: boolean
  onSort: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.list',
  })
  const allOn = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10 pl-4">
            <Checkbox
              aria-label={t('modules.common.list.selectAll')}
              checked={allOn}
              onCheckedChange={(v) => onToggleAll(v === true)}
            />
          </TableHead>
          <TableHead>{k('col.business')}</TableHead>
          <TableHead className="text-right">{k('col.amount')}</TableHead>
          <TableHead aria-sort={desc ? 'descending' : 'ascending'}>
            <button type="button" className="font-semibold" onClick={onSort}>
              {k('col.due')} {desc ? '▼' : '▲'}
            </button>
          </TableHead>
          <TableHead>{k('col.status')}</TableHead>
          <TableHead>{k('col.holder')}</TableHead>
          <TableHead>{k('col.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((o) => (
          <OblRow
            key={o.id}
            o={o}
            on={selected.has(o.id)}
            onToggle={onToggle}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function OblRow({
  o,
  on,
  onToggle,
}: {
  o: ObligationListItem
  on: boolean
  onToggle: (id: string) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations',
  })
  return (
    <TableRow className={cn(on && 'bg-primary/5')}>
      <TableCell className="pl-4">
        <Checkbox
          aria-label={t('modules.common.list.select', { name: o.code })}
          checked={on}
          onCheckedChange={() => onToggle(o.id)}
        />
      </TableCell>
      <TableCell className="max-w-72 whitespace-normal">
        <Link
          to="/obligations/$obligationId"
          params={{ obligationId: o.id }}
          className="font-semibold hover:underline"
        >
          {o.company.name}
        </Link>
        <Sub>
          {o.code} · {o.type.name}
          {o.auto && ` · ${k('auto')}`}
        </Sub>
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">
        {kip(o.amount)}
      </TableCell>
      <TableCell>
        <span className="tabular-nums">{dmy(o.due_date)}</span>
        <DueNote o={o} />
      </TableCell>
      <TableCell>
        <ObligationStatusChip status={o.status} />
      </TableCell>
      <TableCell className="text-sm">
        {k(`detail.holderName.${holderOf(o)}`)}
      </TableCell>
      <TableCell>
        <RowMenu o={o} />
      </TableCell>
    </TableRow>
  )
}

/** "ເຫຼືອ N ມື້" / "ເກີນ N ມື້" while money is owed. */
function DueNote({ o }: { o: ObligationListItem }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail',
  })
  const note = dueNote(o, todayIso())
  if (!note) return null
  return (
    <Sub>
      <span className={cn(note.kind !== 'left' && 'text-(--tone-bad)')}>
        {note.kind === 'today' ? k('dueToday') : k(note.kind, { n: note.days })}
      </span>
    </Sub>
  )
}

/** ເບິ່ງ + ແກ້ໄຂ / ບັນທຶກການຊຳລະ / ຂໍຜ່ອນຜັນ (the last two open on the detail page). */
function RowMenu({ o }: { o: ObligationListItem }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.list',
  })
  const canManage = useCan('obligations.manage')
  const canRecord = useCan('payments.record')
  const fits = rowActions(o)
  const items = {
    edit: canManage && fits.edit,
    payment: canRecord && fits.payment,
    objection: canManage && fits.objection,
  }
  const params = { obligationId: o.id }
  return (
    <div className="flex items-center gap-1">
      <Button asChild size="sm" variant="outline">
        <Link to="/obligations/$obligationId" params={params}>
          {k('view')}
        </Link>
      </Button>
      {Object.values(items).some(Boolean) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" aria-label={k('more')}>
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {items.edit && (
              <DropdownMenuItem asChild>
                <Link to="/obligations/$obligationId/edit" params={params}>
                  <Pencil className="size-4" />
                  {k('edit')}
                </Link>
              </DropdownMenuItem>
            )}
            {items.payment && (
              <DropdownMenuItem asChild>
                <Link
                  to="/obligations/$obligationId"
                  params={params}
                  search={{ act: 'payment' }}
                >
                  <HandCoins className="size-4" />
                  {k('payment')}
                </Link>
              </DropdownMenuItem>
            )}
            {items.objection && (
              <DropdownMenuItem asChild>
                <Link
                  to="/obligations/$obligationId"
                  params={params}
                  search={{ act: 'objection' }}
                >
                  <Scale className="size-4" />
                  {k('objection')}
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}

function Sub({ children }: { children: React.ReactNode }) {
  return <span className="block text-muted-foreground text-xs">{children}</span>
}
