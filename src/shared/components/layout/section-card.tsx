import type { ReactNode } from 'react'

import { cn } from '@/core/utils/cn'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

/**
 * One consistent treatment for every account section: a brand-tinted icon tile, a
 * title + muted description, an optional right-aligned action, then the body. Using
 * this everywhere keeps the account tabs visually in lockstep instead of each card
 * inventing its own header.
 */
export function SectionCard({
  icon,
  title,
  description,
  action,
  children,
  contentClassName,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  contentClassName?: string
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <span
              className="icon-tile mt-0.5 size-9 [&>svg]:size-[1.05rem]"
              aria-hidden
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base/tight">{title}</CardTitle>
            {description && (
              <CardDescription className="text-pretty">
                {description}
              </CardDescription>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </CardHeader>
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
    </Card>
  )
}
