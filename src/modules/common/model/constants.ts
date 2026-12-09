/** Days ahead at which a business license counts as "expiring" (prototype: 90). */
export const EXPIRY_WARN_DAYS = 90

export function daysUntil(isoDate: string | null): number | null {
  if (!isoDate) return null
  const ms = new Date(`${isoDate}T00:00:00Z`).getTime() - Date.now()
  return Math.ceil(ms / 86_400_000)
}

/** Today as `YYYY-MM-DD` (UTC), the format of date inputs and the API. */
export const todayIso = (): string => new Date().toISOString().slice(0, 10)

/** `2026-11-20` → `20/11/2026` (the prototype's `dmy`). */
export const dmy = (iso: string | null): string =>
  iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—'

/** `48500000` → `48,500,000 ₭` (prototype `kip`). */
export const kip = (amount: string | number): string =>
  `${Number(amount).toLocaleString('en-US')} ₭`
