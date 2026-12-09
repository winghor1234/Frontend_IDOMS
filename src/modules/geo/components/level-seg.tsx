import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { GEO_LEVELS, type GeoLevel } from '../model/types'

/** The design's `.seg` control: ແຂວງ | ເມືອງ | ບ້ານ, optionally with a count each. */
export function LevelSeg({
  value,
  onChange,
  label,
  counts,
  disabled,
}: {
  value: GeoLevel
  onChange: (level: GeoLevel) => void
  label: string
  counts?: Partial<Record<GeoLevel, number>>
  disabled?: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo.level' })
  return (
    <fieldset
      aria-label={label}
      className="m-0 inline-flex min-w-0 rounded-lg border bg-muted/50 p-0.5"
    >
      {GEO_LEVELS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={value === l}
          disabled={disabled}
          onClick={() => onChange(l)}
          className={cn(
            'rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm disabled:cursor-not-allowed disabled:opacity-60',
            'aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs'
          )}
        >
          {k(l)}
          {counts?.[l] !== undefined && (
            <span className="ml-1 tabular-nums">{counts[l]}</span>
          )}
        </button>
      ))}
    </fieldset>
  )
}
