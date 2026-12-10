import { cn } from '@/core/utils/cn'

export interface CountTab<T> {
  value: T
  label: string
  /** undefined while the counts load. */
  count: number | undefined
}

/** A card's top tab row, each tab with its count (design list pages: `.tabs` + `.n`). */
export function CountTabs<T extends string | number>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string
  tabs: CountTab<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset
      aria-label={label}
      className="m-0 flex flex-wrap gap-1 border-b px-3"
    >
      {tabs.map((tab) => (
        <button
          key={String(tab.value)}
          type="button"
          aria-pressed={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            '-mb-px border-transparent border-b-2 px-3 py-2.5 font-medium text-muted-foreground text-sm',
            'aria-pressed:border-primary aria-pressed:text-foreground'
          )}
        >
          {tab.label}
          <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
            {tab.count ?? '—'}
          </span>
        </button>
      ))}
    </fieldset>
  )
}
