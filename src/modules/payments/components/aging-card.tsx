import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { kip } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { agingRows } from '../model/finance.rules'
import type { AgingBucket, FinanceSummary } from '../model/types'

const BAR: Record<AgingBucket, string> = {
  NOT_DUE: 'bg-primary',
  D1_30: 'bg-(--tone-warn)',
  D31_90: 'bg-(--tone-bad)',
  D90_PLUS: 'bg-(--tone-bad)',
}

/** "ອາຍຸຍອດຄ້າງ": open balances by how late they are. */
export function AgingCard({ aging }: { aging: FinanceSummary['aging'] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.overview',
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('aging')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {agingRows(aging).map((r) => (
          <div key={r.bucket} className="space-y-1">
            <div className="flex justify-between gap-2">
              <span>{k(`bucket.${r.bucket}`)}</span>
              <strong className="tabular-nums">{kip(r.amount)}</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn('h-full', BAR[r.bucket])}
                style={{ width: `${r.pct}%` }}
              />
            </div>
          </div>
        ))}
        <small className="block text-muted-foreground">{k('agingNote')}</small>
      </CardContent>
    </Card>
  )
}
