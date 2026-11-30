import { Link } from '@tanstack/react-router'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Button } from '@/shared/components/ui/button'
import { DropdownMenuItem } from '@/shared/components/ui/dropdown-menu'
import type { TrashResource } from './types'
import { useTrashCount } from './use-trash-queries'

/**
 * The "Trash" button every list page puts in its header.
 *
 * Renders NOTHING without `modules.restore` — the destination is gated by the same permission,
 * so a visible button would only ever lead to an access-denied screen. That is a deliberate
 * departure from the `PermissionGate` default of showing a disabled control with a tooltip:
 * a disabled Trash button teaches nothing, it just clutters the header for people who cannot use it.
 *
 * The count comes off the cached summary, so fourteen list pages share one request. It is
 * hidden at zero rather than shown as "0" — an empty trash is not news, and a permanent badge
 * reading zero trains people to ignore the badge when it isn't.
 */
export function TrashLinkButton({
  resource,
  to,
  asMenuItem = false,
}: {
  resource: TrashResource
  /** The module's trash route, e.g. `/currencies/trash`. */
  to: string
  /** Render as a `DropdownMenuItem` for a header overflow menu instead of a standalone button. Same gating, same count badge. */
  asMenuItem?: boolean
}) {
  const { t } = useTranslation()
  const canRestore = useCan('modules.restore')
  const count = useTrashCount(resource)

  if (!canRestore) return null

  const countBadge = count > 0 && (
    <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 font-medium text-muted-foreground text-xs tabular-nums">
      {count}
    </span>
  )

  if (asMenuItem) {
    return (
      <DropdownMenuItem asChild>
        <Link to={to}>
          <Trash2Icon className="size-4" />
          <span>{t('trash.open')}</span>
          {countBadge}
        </Link>
      </DropdownMenuItem>
    )
  }

  return (
    <Button asChild size="sm" variant="outline">
      <Link to={to}>
        <Trash2Icon className="size-4" />
        {t('trash.open')}
        {countBadge}
      </Link>
    </Button>
  )
}
