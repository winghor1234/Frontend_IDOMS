import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

/** i18n key under `modules.me.time` + the number, for a moment relative to `now`. */
export type RelativeParts = { key: string; n: number }

const STEPS: Array<[unit: string, seconds: number]> = [
  ['Year', 365 * 86_400],
  ['Month', 30 * 86_400],
  ['Day', 86_400],
  ['Hour', 3_600],
  ['Min', 60],
]

/**
 * date-fns ships no Lao locale, so "3 days ago" is built from i18n keys instead.
 * Past → `dayAgo`, future → `inDay`; under a minute either way → `justNow`.
 */
export function relativeParts(date: Date, now: Date): RelativeParts {
  const diff = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(diff)
  const step = STEPS.find(([, s]) => abs >= s)
  if (!step) return { key: 'justNow', n: 0 }
  const [unit, seconds] = step
  const n = Math.floor(abs / seconds)
  const lower = unit.toLowerCase()
  return { key: diff < 0 ? `${lower}Ago` : `in${unit}`, n }
}

/** "3 ມື້ກ່ອນ" / "3 d ago" in the active language; null for a missing or bad date. */
export function useRelativeTime(): (
  value: string | Date | null | undefined
) => string | null {
  const { t } = useTranslation(undefined, { keyPrefix: 'modules.me.time' })
  return useCallback(
    (value) => {
      if (!value) return null
      const d = new Date(value)
      if (Number.isNaN(d.getTime())) return null
      const { key, n } = relativeParts(d, new Date())
      return t(key, { n })
    },
    [t]
  )
}
