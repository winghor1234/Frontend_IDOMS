import { cn } from '@/core/utils/cn'

export interface SummaryCell {
  label: string
  value: React.ReactNode
  className?: string
}

/** Redesign detail pattern: the one-line summary bar (amount, due, who …) under the title. */
export function SummaryStrip({ cells }: { cells: SummaryCell[] }) {
  return (
    <dl
      className={cn(
        'm-0 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3',
        cells.length > 4 ? 'xl:grid-cols-6' : 'lg:grid-cols-4'
      )}
    >
      {cells.map((c) => (
        <div key={c.label} className="bg-card px-4 py-2.5">
          <dt className="text-muted-foreground text-xs">{c.label}</dt>
          <dd className={cn('m-0 font-semibold tabular-nums', c.className)}>
            {c.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
