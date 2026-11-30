import { cn } from '@/core/utils/cn'

/**
 * The prototype's `.steps` bar: a coloured top border per step — done steps in the accent
 * colour, the current one bold. `current` is 0-based; pass `steps.length` when all are done.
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
      className={cn('grid gap-1', className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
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
              'border-t-4 pt-2 text-xs sm:text-sm',
              done && 'border-primary text-foreground',
              now && 'border-primary font-bold text-primary',
              !done && !now && 'border-border text-muted-foreground'
            )}
          >
            {label}
          </li>
        )
      })}
    </ol>
  )
}
