import { History } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/shared/components/states/empty-state'
import { markChange, scoreDelta } from '../model/audit.rules'
import type { AuditDetail } from '../model/types'

const TONE = {
  up: 'text-(--tone-ok)',
  down: 'text-(--tone-bad)',
  same: 'text-muted-foreground',
} as const

/** "ປຽບທຽບ": each criterion against the business's previous sent audit. */
export function CompareTable({ a }: { a: AuditDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const prev = a.previous
  if (!prev)
    return (
      <EmptyState
        icon={<History className="size-6" />}
        title={k('compare.none')}
        description={k('compare.noneHint')}
      />
    )
  const d = scoreDelta(a.score, prev.score)
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className="px-4 py-2 font-medium">{k('compare.criterion')}</th>
            <th className="px-4 py-2 font-medium">{prev.year}</th>
            <th className="px-4 py-2 font-medium">{a.year}</th>
            <th className="px-4 py-2 font-medium">{k('compare.change')}</th>
          </tr>
        </thead>
        <tbody>
          {a.items.map((i) => {
            const before = prev.marks[i.criterion_id] ?? null
            const c = markChange(before, i.result)
            return (
              <tr key={i.id} className="border-b">
                <td className="px-4 py-2.5">
                  {i.code} · {i.name}
                </td>
                <td className="px-4 py-2.5">{k(`mark.${before ?? 'NONE'}`)}</td>
                <td className="px-4 py-2.5">
                  {k(`mark.${i.result ?? 'NONE'}`)}
                </td>
                <td
                  className={`px-4 py-2.5 ${c ? TONE[c] : 'text-muted-foreground'}`}
                >
                  {c ? k(`compare.${c}`) : '—'}
                </td>
              </tr>
            )
          })}
          <tr className="font-semibold">
            <td className="px-4 py-2.5">{k('compare.total')}</td>
            <td className="px-4 py-2.5 tabular-nums">
              {prev.score === null ? '—' : `${prev.score}%`}
            </td>
            <td className="px-4 py-2.5 tabular-nums">
              {a.score === null ? '—' : `${a.score}%`}
            </td>
            <td
              className={`px-4 py-2.5 ${d === null ? '' : d > 0 ? TONE.up : d < 0 ? TONE.down : TONE.same}`}
            >
              {d === null
                ? '—'
                : d > 0
                  ? `▲ +${d}`
                  : d < 0
                    ? `▼ ${d}`
                    : k('compare.same')}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
