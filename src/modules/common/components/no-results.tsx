import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

/** A list with no rows: why (empty or filtered out) and, when filtered, "clear filters". */
export function NoResults({
  icon: Icon,
  title,
  text,
  onClear,
  action,
}: {
  icon: LucideIcon
  title: string
  text: string
  /** Set when filters are on — shows the button that clears them. */
  onClear?: () => void
  /** Where to go instead (e.g. a link) when the list is simply empty. */
  action?: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-muted">
        <Icon aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <h2 className="m-0 font-bold text-base">{title}</h2>
      <p className="m-0 text-muted-foreground text-sm">{text}</p>
      {onClear && (
        <Button variant="outline" onClick={onClear}>
          {t('modules.common.list.clearFilters')}
        </Button>
      )}
      {action}
    </div>
  )
}
