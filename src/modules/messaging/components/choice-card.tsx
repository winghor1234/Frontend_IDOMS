import { cn } from '@/core/utils/cn'

/** A selectable card (radio / checkbox look) — category, audience, channel and time choices. */
export function ChoiceCard({
  pressed,
  onClick,
  title,
  text,
  disabled,
}: {
  pressed: boolean
  onClick: () => void
  title: string
  text?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-lg border bg-card px-3 py-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60',
        'aria-pressed:border-primary aria-pressed:bg-(--brand-soft) aria-pressed:ring-1 aria-pressed:ring-primary'
      )}
    >
      <b className="block font-semibold">{title}</b>
      {text && <small className="text-muted-foreground">{text}</small>}
    </button>
  )
}
