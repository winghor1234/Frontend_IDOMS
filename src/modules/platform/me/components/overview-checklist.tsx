import { CheckCircle2, Circle } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

export interface ChecklistItem {
  key: string
  done: boolean
  title: string
  description: string
  action?: { label: string; onClick: () => void }
}

/** The recommended actions beside the security posture — one row per protection. */
export function OverviewChecklist({ items }: { items: ChecklistItem[] }) {
  return (
    <ul className="min-w-0 flex-1 divide-y">
      {items.map((item) => (
        <li
          key={item.key}
          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            {item.done ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
            ) : (
              <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground/50" />
            )}
            <div className="min-w-0">
              <p className="font-medium text-sm">{item.title}</p>
              <p className="text-pretty text-muted-foreground text-xs">
                {item.description}
              </p>
            </div>
          </div>
          {item.action && (
            <Button
              variant={item.done ? 'ghost' : 'outline'}
              size="sm"
              className="shrink-0"
              onClick={item.action.onClick}
            >
              {item.action.label}
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
