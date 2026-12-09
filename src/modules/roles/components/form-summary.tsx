import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { Progress } from '@/shared/components/ui/progress'
import { useMatrixLabels } from '../hooks/use-matrix-labels'
import {
  allCodes,
  areasReached,
  countIn,
  type MatrixArea,
  roleWarnings,
} from '../model/roles.rules'

/** Editor aside: how much the role holds per area, and the design's two warnings. */
export function FormSummary({
  matrix,
  codes,
}: {
  matrix: MatrixArea[]
  codes: ReadonlySet<string>
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const label = useMatrixLabels()
  const warn = roleWarnings(codes)
  return (
    <aside
      className="h-fit space-y-3 rounded-lg border bg-card p-4"
      aria-live="polite"
    >
      <h3 className="m-0 font-bold text-sm">{k('summary.title')}</h3>
      <p className="m-0">
        <b className="text-2xl tabular-nums">
          {countIn(allCodes(matrix), codes)}
        </b>{' '}
        <span className="text-muted-foreground text-sm">
          {k('summary.of', {
            total: allCodes(matrix).length,
            areas: areasReached(matrix, codes),
          })}
        </span>
      </p>
      {matrix.map((a) => {
        const n = countIn(a.codes, codes)
        return (
          <div key={a.key} className="space-y-1">
            <span className="flex justify-between text-sm">
              <span>{label.area(a.key)}</span>
              <span className="text-muted-foreground tabular-nums">
                {n}/{a.codes.length}
              </span>
            </span>
            <Progress value={(n / a.codes.length) * 100} className="h-1.5" />
          </div>
        )
      })}
      {warn.sensitive && (
        <Banner tone="warn" icon={AlertTriangle}>
          {k('summary.sensitive')}
        </Banner>
      )}
      {warn.makerChecker && (
        <Banner tone="warn" icon={AlertTriangle}>
          {k('summary.makerChecker')}
        </Banner>
      )}
    </aside>
  )
}
