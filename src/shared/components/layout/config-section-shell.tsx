import type { ReactNode } from 'react'

import { cn } from '@/core/utils/cn'
import { Section } from '@/shared/components/layout/section'

interface Props {
  index: number
  title: ReactNode
  description?: ReactNode
  className?: string
  children: ReactNode
}

/** A numbered config section — the "① Label dimension & symbology" pattern from the mockup —
 * wrapping the app's own `Section` header rather than reproducing its warm-brown styling; the
 * number badge uses the app's real `--primary` token so it stays correct in dark mode. */
export function ConfigSectionShell({
  index,
  title,
  description,
  className,
  children,
}: Props) {
  return (
    <Section
      title={
        <span className="flex items-center gap-2">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
            {index}
          </span>
          {title}
        </span>
      }
      description={description}
      className={cn('rounded-lg border p-4', className)}
    >
      {children}
    </Section>
  )
}
