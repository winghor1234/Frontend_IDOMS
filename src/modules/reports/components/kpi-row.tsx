import { useTranslation } from 'react-i18next'

import { KpiCard } from '@/modules/common/components/kpi-card'
import { useCellText } from '../hooks/use-cell-text'
import type { Kpi } from '../model/report.rules'

/** The four tiles of a report. */
export function KpiRow({ kpis }: { kpis: Kpi[] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const text = useCellText()
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {kpis.map((x, i) => (
        <KpiCard
          key={x.label}
          label={k(`kpi.${x.label}`)}
          value={text(x.value, { unit: true })}
          note={k(`sub.${x.sub}`, x.params)}
          tone={x.tone}
          highlight={i === 0}
        />
      ))}
    </div>
  )
}
