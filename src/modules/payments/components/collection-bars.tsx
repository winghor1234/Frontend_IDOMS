import { useTranslation } from 'react-i18next'

import { kip } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { monthBars } from '../model/finance.rules'
import type { FinanceSummary } from '../model/types'

/** "ການເກັບເງິນລາຍເດືອນ": received (brand) under waiting-for-finance (violet), per month. */
export function CollectionBars({
  months,
}: {
  months: FinanceSummary['months']
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.overview',
  })
  const bars = monthBars(months)
  const name = (m: string) => t(`modules.periods.month.${Number(m.slice(5))}`)
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">{k('monthly')}</CardTitle>
        <span className="flex gap-3 text-muted-foreground text-xs">
          <Swatch className="bg-primary" label={k('received')} />
          <Swatch className="bg-(--tone-violet)" label={k('pending')} />
        </span>
      </CardHeader>
      <CardContent className="space-y-2">
        <div
          role="img"
          aria-label={k('monthlyLabel')}
          className="flex h-44 items-end gap-3"
        >
          {bars.map((b) => (
            <div
              key={b.month}
              title={`${name(b.month)} · ${kip(b.total)}`}
              className="flex h-full flex-1 flex-col justify-end"
            >
              <div
                className="flex w-full flex-col overflow-hidden rounded-t"
                style={{ height: `${b.height}%` }}
              >
                <div
                  className="bg-(--tone-violet)"
                  style={{ height: `${100 - b.receivedPct}%` }}
                />
                <div className="flex-1 bg-primary" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-3 text-center text-muted-foreground text-xs">
          {bars.map((b) => (
            <span key={b.month} className="flex-1 truncate">
              {name(b.month)}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function Swatch({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <i
        aria-hidden
        className={`inline-block size-2.5 rounded-sm ${className}`}
      />
      {label}
    </span>
  )
}
