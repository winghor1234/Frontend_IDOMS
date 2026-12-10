import { cn } from '@/core/utils/cn'

/**
 * The design's step bar: a numbered circle per step — ✓ once done, filled for the current
 * one. `current` is 0-based; pass `steps.length` when all are done.
 */
export function Stepper({
  steps,
  current,
  className,
}: {
  steps: string[]
  current: number
  className?: string
}) {
  return (
    <ol
      className={cn(
        'm-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0',
        className
      )}
      aria-label="steps"
    >
      {steps.map((label, i) => {
        const done = i < current
        const now = i === current
        return (
          <li
            key={label}
            aria-current={now ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2 text-sm',
              now ? 'font-semibold text-foreground' : 'text-muted-foreground'
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border font-semibold text-xs',
                now && 'border-primary bg-primary text-primary-foreground',
                done &&
                  'border-(--tone-ok-line) bg-(--tone-ok-bg) text-(--tone-ok)',
                !done && !now && 'border-border bg-card'
              )}
            >
              {done ? '✓' : i + 1}
            </span>
            {label}
          </li>
        )
      })}
    </ol>
  )
}
