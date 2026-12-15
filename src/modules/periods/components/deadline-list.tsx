import {
  Bell,
  Check,
  FileCheck2,
  Flag,
  Hourglass,
  PlayCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { dmy } from '@/modules/common/model/constants'
import type { Deadline, DeadlineState } from '../model/period.rules'

const ICON = {
  open: PlayCircle,
  remind: Bell,
  due: Flag,
  grace: Hourglass,
  close: FileCheck2,
}

const NODE: Record<DeadlineState, string> = {
  done: 'border-(--tone-ok-line) bg-(--tone-ok-bg) text-(--tone-ok)',
  now: 'border-primary bg-(--brand-soft) text-primary',
  late: 'border-(--tone-bad-line) bg-(--tone-bad-bg) text-(--tone-bad)',
  next: 'border-border bg-card text-muted-foreground',
}

/** "ກຳນົດເວລາ" — the points of a period on a vertical timeline. */
export function DeadlineList({ items }: { items: Deadline[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.deadline',
  })
  return (
    <ol className="m-0 list-none space-y-4 p-4">
      {items.map((d) => {
        const Icon = d.state === 'done' ? Check : ICON[d.key]
        return (
          <li key={`${d.key}${d.days ?? ''}`} className="flex gap-3">
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border',
                NODE[d.state]
              )}
            >
              <Icon aria-hidden className="size-3.5" />
            </span>
            <div>
              <b className="block text-sm">{k(d.key, { n: d.days })}</b>
              <small className="text-muted-foreground tabular-nums">
                {dmy(d.date)}
                {d.key === 'remind' && ` · ${k('auto')}`}
              </small>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
