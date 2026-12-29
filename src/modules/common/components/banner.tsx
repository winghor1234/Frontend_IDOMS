import type { LucideIcon } from 'lucide-react'

import { cn } from '@/core/utils/cn'

const TONE = {
  bad: 'border-(--tone-bad-line) bg-(--tone-bad-bg) text-(--tone-bad)',
  warn: 'border-(--tone-warn-line) bg-(--tone-warn-bg) text-(--tone-warn)',
  ok: 'border-(--tone-ok-line) bg-(--tone-ok-bg) text-(--tone-ok)',
  info: 'border-(--tone-info-line) bg-(--tone-info-bg) text-(--tone-info)',
} as const

/** Redesign message box: icon + text in a status tone, for things that need attention. */
export function Banner({
  tone,
  icon: Icon,
  children,
  action,
}: {
  tone: keyof typeof TONE
  icon: LucideIcon
  children: React.ReactNode
  /** Optional button at the right end (wraps under the text on narrow screens). */
  action?: React.ReactNode
}) {
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-start gap-2 rounded-lg border px-3 py-2 text-sm',
        TONE[tone]
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 flex-1 self-center">{children}</span>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
