/** Short common list for engines without `Intl.supportedValuesOf`. */
const FALLBACK_ZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'Africa/Cairo',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Vientiane',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
  'Pacific/Auckland',
]

/**
 * Every IANA zone this engine knows, or a short common list where
 * `Intl.supportedValuesOf` is missing.
 *
 * Shared rather than module-local: both the account timezone picker and the
 * organization's regional defaults need the same list, and they live in different
 * modules — which may not import each other's internals.
 */
export function listTimeZones(): string[] {
  const fn = (
    Intl as unknown as { supportedValuesOf?: (key: string) => string[] }
  ).supportedValuesOf
  try {
    const zones = fn?.('timeZone')
    if (zones?.length) return zones
  } catch {
    // fall through
  }
  return FALLBACK_ZONES
}
