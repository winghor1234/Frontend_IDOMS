import type { ReactNode } from 'react'
import { cn } from '@/core/utils/cn'

export type TimelineTone = 'neutral' | 'success' | 'warning' | 'danger'

interface TimelineItem {
  id: string
  title: string
  description?: string
  timestamp: string
  icon?: ReactNode
  tone?: TimelineTone
}

const DOT_TONE: Record<TimelineTone, string> = {
  neutral: 'bg-muted-foreground/40',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
}

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative border-l border-muted">
      {items.map((item) => (
        <li key={item.id} className="mb-6 ml-4 last:mb-0">
          {item.icon ? (
            <span className="-left-3 absolute flex size-6 items-center justify-center rounded-full border border-background bg-card text-muted-foreground [&_svg]:size-3.5">
              {item.icon}
            </span>
          ) : (
            <div
              className={cn(
                '-left-1.5 absolute mt-1.5 h-3 w-3 rounded-full border border-background',
                DOT_TONE[item.tone ?? 'neutral']
              )}
            />
          )}
          <p className="text-sm font-semibold">{item.title}</p>
          {item.description && (
            <p className="text-xs text-muted-foreground">{item.description}</p>
          )}
          <time className="text-xs text-muted-foreground">
            {item.timestamp}
          </time>
        </li>
      ))}
    </ol>
  )
}
