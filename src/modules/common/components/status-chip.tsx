import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Hourglass,
  type LucideIcon,
  Wallet,
} from 'lucide-react'
import { cn } from '@/core/utils/cn'

/** Status tones of the UX/UI redesign (`.b-*` badges); colours live in `globals.css`. */
export const TONE = {
  muted:
    'border-[var(--tone-muted-line)] bg-[var(--tone-muted-bg)] text-[var(--tone-muted)]',
  info: 'border-[var(--tone-info-line)] bg-[var(--tone-info-bg)] text-[var(--tone-info)]',
  bad: 'border-[var(--tone-bad-line)] bg-[var(--tone-bad-bg)] text-[var(--tone-bad)]',
  warn: 'border-[var(--tone-warn-line)] bg-[var(--tone-warn-bg)] text-[var(--tone-warn)]',
  ok: 'border-[var(--tone-ok-line)] bg-[var(--tone-ok-bg)] text-[var(--tone-ok)]',
  accent:
    'border-[var(--tone-accent-line)] bg-[var(--tone-accent-bg)] text-[var(--tone-accent)]',
  violet:
    'border-[var(--tone-violet-line)] bg-[var(--tone-violet-bg)] text-[var(--tone-violet)]',
} as const

export type Tone = keyof typeof TONE

/** Every status shows an icon AND a word, so it never depends on colour alone. */
const ICON: Record<Tone, LucideIcon> = {
  muted: Circle,
  info: Hourglass,
  bad: AlertTriangle,
  warn: Clock,
  ok: CheckCircle2,
  accent: CircleDot,
  violet: Wallet,
}

export function Chip({
  tone,
  icon,
  children,
  className,
}: {
  tone: Tone
  /** Overrides the tone's icon when the word needs a more specific one (e.g. a lock). */
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  const Icon = icon ?? ICON[tone]
  return (
    <span
      className={cn(
        'inline-flex min-h-[23px] items-center gap-1 whitespace-nowrap rounded-full border px-2 font-semibold text-xs max-sm:whitespace-normal',
        TONE[tone],
        className
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {children}
    </span>
  )
}
