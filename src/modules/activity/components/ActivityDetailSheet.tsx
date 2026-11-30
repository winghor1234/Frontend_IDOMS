import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet'

/**
 * The detail pane on anything narrower than `lg`, where the split layout collapses and
 * the detail would otherwise have nowhere to go — tapping a row on a tablet used to
 * visibly do nothing at all. Same content, same component; only the container differs.
 *
 * The CALLER gates this on a media query rather than on `lg:hidden`: a modal sheet that
 * is merely invisible is still open, and Radix locks body scroll and sets
 * `pointer-events: none` while it is — which froze the whole desktop page the moment a
 * row was selected.
 */
export function ActivityDetailSheet({
  open,
  onClose,
  children,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="sr-only">
          <SheetTitle>{t('modules.activity.detail.whatChanged')}</SheetTitle>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  )
}
