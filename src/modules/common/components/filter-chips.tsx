import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

export interface FilterChip {
  label: string
  onRemove: () => void
}

/** "ຕົວກັ່ນຕອງ:" — one removable chip per active filter, and "clear all". Nothing when empty. */
export function FilterChips({
  chips,
  onClearAll,
}: {
  chips: FilterChip[]
  onClearAll: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.common.list',
  })
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pb-3 text-sm">
      <span className="text-muted-foreground">{k('chipLabel')}</span>
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={c.onRemove}
          className="flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5"
        >
          {c.label}
          <X aria-label={k('removeChip')} className="size-3.5" />
        </button>
      ))}
      <Button size="sm" variant="link" onClick={onClearAll}>
        {k('clearAll')}
      </Button>
    </div>
  )
}
