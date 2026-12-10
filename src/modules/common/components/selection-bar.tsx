import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

/** "ເລືອກແລ້ວ N ລາຍການ" + the bulk actions + clear. Nothing when no row is ticked. */
export function SelectionBar({
  count,
  onClear,
  children,
}: {
  count: number
  onClear: () => void
  children: ReactNode
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.common.list',
  })
  if (!count) return null
  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-primary/5 px-4 py-2 text-sm">
      <b className="mr-auto">{k('selected', { count })}</b>
      {children}
      <Button size="sm" variant="ghost" onClick={onClear}>
        {k('clearSelection')}
      </Button>
    </div>
  )
}
