import { useCallback } from 'react'
import {
  DEFAULT_ME_PREFERENCES,
  getCachedMePreferences,
  useMePreferencesQuery,
} from '@/modules/platform/me/api/preferences-queries'

/**
 * Resolve the locale for number formatting: an explicit argument wins (keeps
 * existing callers working), otherwise the user's `number_locale` preference,
 * otherwise `en-US`.
 */
function resolveNumberLocale(locale?: string): string {
  return (
    locale ??
    getCachedMePreferences()?.number_locale ??
    DEFAULT_ME_PREFERENCES.number_locale
  )
}

export function formatNumber(n: number, locale?: string): string {
  return new Intl.NumberFormat(resolveNumberLocale(locale)).format(n)
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const

/**
 * Bytes as a human-readable size, in binary units (1024), because that is what a storage
 * quota is expressed in.
 *
 * Signed: a storage DELTA can be negative when files were deleted, and clamping that to 0
 * would hide the one direction worth noticing. `-0` is normalised away so a rounded-to-zero
 * negative doesn't print as "-0 B".
 */
export function formatBytes(
  bytes: number,
  fractionDigits = 1,
  locale?: string
): string {
  if (!Number.isFinite(bytes) || bytes === 0) return '0 B'
  const sign = bytes < 0 ? '-' : ''
  const abs = Math.abs(bytes)
  const exp = Math.min(
    BYTE_UNITS.length - 1,
    Math.floor(Math.log(abs) / Math.log(1024))
  )
  const value = abs / 1024 ** exp
  const digits = exp === 0 ? 0 : fractionDigits
  const formatted = new Intl.NumberFormat(resolveNumberLocale(locale), {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(value)
  return `${sign}${formatted} ${BYTE_UNITS[exp]}`
}

/**
 * Signed percent change, or null when there is no ratio to take.
 *
 * Null rather than 0 when the previous period was zero: "no comparison possible" and "no
 * change" are different facts, and rendering the first as the second claims a flat trend
 * that was never measured.
 */
export function percentDelta(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function formatPercent(n: number, locale?: string): string {
  return new Intl.NumberFormat(resolveNumberLocale(locale), {
    style: 'percent',
    minimumFractionDigits: 1,
  }).format(n / 100)
}

/**
 * Reactive counterpart to {@link formatNumber} — re-renders when the user
 * changes their `number_locale` preference. Prefer this inside components.
 */
export function useFormatNumber(): (n: number) => string {
  const { data: prefs } = useMePreferencesQuery()
  const locale = prefs?.number_locale ?? DEFAULT_ME_PREFERENCES.number_locale
  return useCallback(
    (n: number) => new Intl.NumberFormat(locale).format(n),
    [locale]
  )
}
