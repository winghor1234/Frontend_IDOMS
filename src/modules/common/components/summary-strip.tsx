import { cn } from '@/core/utils/cn'

export interface SummaryCell {
  label: string
  value: React.ReactNode
  className?: string
}

/**
 * Redesign detail pattern: the one-line summary bar (amount, due, who …) under the title.
 * Columns follow the strip's OWN width (container query), so it also fits inside a dialog or an aside.
 */
export function SummaryStrip({ cells }: { cells: SummaryCell[] }) {
  return (
    <div className="@container">
      <dl
        className={cn(
          'm-0 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border @lg:grid-cols-3',
          cells.length > 4 ? '@5xl:grid-cols-6' : '@3xl:grid-cols-4'
        )}
      >
        {cells.map((c) => (
          <div key={c.label} className="min-w-0 bg-card px-4 py-2.5">
            <dt className="text-muted-foreground text-xs">{c.label}</dt>
            <dd
              className={cn(
                'm-0 break-words font-semibold tabular-nums',
                c.className
              )}
            >
              {c.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
