import { cn } from '@/core/utils/cn'

/** Chip colours of the prototype (`.c-draft`, `.c-review`, `.c-returned`, `.c-closed` …). */
export const TONE = {
  muted: 'bg-muted text-muted-foreground',
  info: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  bad: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  warn: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  ok: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
} as const

export type Tone = keyof typeof TONE

export function Chip({
  tone,
  children,
  className,
}: {
  tone: Tone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium text-xs',
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  )
}
