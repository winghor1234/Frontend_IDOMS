import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { dmy } from '@/modules/common/model/constants'
import { Checkbox } from '@/shared/components/ui/checkbox'
import type { ComplaintListItem } from '../model/types'
import { DueText, PriorityBadge, StatusChip } from './complaint-chips'

/** ລາຍການຄຳຮ້ອງ (design `Cmp_List`): tick, subject, business, priority, status, officer, due. */
export function ComplaintTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
}: {
  rows: ComplaintListItem[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onToggleAll: (on: boolean) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const allOn = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="w-10 py-2 pl-4">
              <Checkbox
                aria-label={k('list.selectAll')}
                checked={allOn}
                onCheckedChange={(v) => onToggleAll(v === true)}
              />
            </th>
            <th className="px-3 py-2 font-medium">{k('col.title')}</th>
            <th className="px-3 py-2 font-medium">{k('col.business')}</th>
            <th className="px-3 py-2 font-medium">{k('col.priority')}</th>
            <th className="px-3 py-2 font-medium">{k('col.status')}</th>
            <th className="px-3 py-2 font-medium">{k('col.officer')}</th>
            <th className="px-3 py-2 font-medium">{k('col.due')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const on = selected.has(c.id)
            return (
              <tr
                key={c.id}
                className={cn('border-b last:border-b-0', on && 'bg-primary/5')}
              >
                <td className="py-3 pl-4">
                  <Checkbox
                    aria-label={k('list.selectRow', { code: c.code })}
                    checked={on}
                    onCheckedChange={() => onToggle(c.id)}
                  />
                </td>
                <td className="max-w-80 px-3 py-3">
                  <Link
                    to="/complaints/$complaintId"
                    params={{ complaintId: c.id }}
                    className="font-medium text-primary"
                  >
                    {c.title}
                  </Link>
                  <small className="block text-muted-foreground">
                    <span className="font-mono">{c.code}</span> ·{' '}
                    {k(`category.${c.category}`)} ·{' '}
                    {k('list.received', { date: dmy(c.received_date) })}
                  </small>
                </td>
                <td className="px-3 py-3">
                  {c.business?.name ?? k('unknownBusiness')}
                  {c.business?.province && (
                    <small className="block text-muted-foreground">
                      {c.business.province}
                    </small>
                  )}
                </td>
                <td className="px-3 py-3">
                  <PriorityBadge priority={c.priority} />
                </td>
                <td className="px-3 py-3">
                  <StatusChip status={c.status} />
                </td>
                <td className="px-3 py-3">
                  {c.officer?.name ?? (
                    <span className="text-(--tone-warn)">
                      {k('unassigned')}
                    </span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <span className="block tabular-nums">{dmy(c.due_date)}</span>
                  <DueText c={c} className="text-xs" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
