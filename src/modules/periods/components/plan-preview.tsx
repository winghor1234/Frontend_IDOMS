import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import {
  type CycleDraft,
  type PlanForm,
  planCycles,
} from '../model/period.rules'

/** "ງວດທີ່ຈະຖືກສ້າງ" — the periods the plan will make, each with its due date. */
export function PlanPreview({ form }: { form: PlanForm }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const cycles = planCycles(form)
  const label = (c: CycleDraft) =>
    form.frequency === 'MONTHLY'
      ? k(`month.${c.month + 1}`)
      : form.frequency === 'QUARTERLY'
        ? k('form.quarter', { n: c.month / 3 + 1 })
        : k('form.yearly')

  return (
    <Card className="lg:sticky lg:top-4">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">{k('form.preview')}</CardTitle>
        <Chip tone="accent">{k('form.count', { n: cycles.length })}</Chip>
      </CardHeader>
      <CardContent className="space-y-3">
        <ol className="m-0 max-h-96 list-none space-y-1.5 overflow-y-auto p-0 text-sm">
          {cycles.map((c) => (
            <li
              key={c.start}
              className="flex justify-between gap-2 border-b pb-1.5 last:border-b-0"
            >
              <span>{label(c)}</span>
              <span className="tabular-nums">{c.due ? dmy(c.due) : '—'}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-1.5">
          {form.advance_days.length ? (
            [...form.advance_days]
              .sort((a, b) => b - a)
              .map((d) => (
                <Chip key={d} tone="muted">
                  {k('form.remind', { days: d })}
                </Chip>
              ))
          ) : (
            <small className="text-muted-foreground">
              {k('form.noRemind')}
            </small>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
