import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { KINDS, type ReportKind } from '../model/types'

/** "ພາບລວມ" + the seven reports, as one segmented row. */
export function KindTabs({
  value,
  onChange,
}: {
  value: ReportKind | undefined
  onChange: (kind: ReportKind | undefined) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const tabs: { kind: ReportKind | undefined; label: string }[] = [
    { kind: undefined, label: k('overview') },
    ...KINDS.map((kind) => ({ kind, label: k(`kind.${kind}`) })),
  ]
  return (
    <fieldset
      aria-label={k('title')}
      className="m-0 flex flex-wrap gap-1 rounded-lg border bg-card p-1"
    >
      {tabs.map((tab) => (
        <button
          key={tab.kind ?? 'overview'}
          type="button"
          aria-pressed={value === tab.kind}
          onClick={() => onChange(tab.kind)}
          className={cn(
            'rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm',
            'aria-pressed:bg-primary aria-pressed:text-primary-foreground'
          )}
        >
          {tab.label}
        </button>
      ))}
    </fieldset>
  )
}
