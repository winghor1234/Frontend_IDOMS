import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

/**
 * Redesign detail pattern top: breadcrumb (list › item), a back button, the title with its
 * status chips, one line of context underneath and the page actions on the right.
 */
export function DetailTitle({
  listTo,
  listSearch,
  listLabel,
  trail,
  current,
  backLabel,
  title,
  sub,
  actions,
}: {
  listTo: LinkProps['to']
  /** Search params for the list links (e.g. keep the list's filter). */
  listSearch?: Record<string, unknown>
  listLabel: string
  /** Extra breadcrumb items between the list and the current item. */
  trail?: React.ReactNode
  current: string
  backLabel: string
  title: React.ReactNode
  sub?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <nav
        aria-label="breadcrumb"
        className="flex flex-wrap items-center gap-1 text-muted-foreground text-sm"
      >
        <Link
          to={listTo}
          search={listSearch as never}
          className="hover:text-foreground"
        >
          {listLabel}
        </Link>
        <ChevronRight aria-hidden className="size-3.5" />
        {trail}
        <b className="text-foreground">{current}</b>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="-ml-2 shrink-0"
          >
            <Link
              to={listTo}
              search={listSearch as never}
              aria-label={backLabel}
            >
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="m-0 flex flex-wrap items-center gap-2 font-bold text-xl">
              {title}
            </h1>
            {sub && <p className="m-0 text-muted-foreground text-sm">{sub}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}
