import * as React from 'react'

import { authStore } from '@/core/auth/auth-store'

const DEFAULT_CURRENCY = 'LAK'
const DEFAULT_LOCALE = 'lo-LA'

/** Most decimal places a plain (non-money) quantity is shown with. */
const MAX_QTY_DECIMALS = 5

/**
 * `narrowSymbol`, not the `'symbol'` default.
 *
 * For LAK, `'symbol'` renders the ISO code — "LAK 299,000" — because Intl only reaches for the
 * short glyph when it considers it unambiguous. In a Lao-first product that reads as a currency
 * conversion rather than a price. `narrowSymbol` gives "₭299,000" and leaves USD/THB unchanged.
 */
const CURRENCY_DISPLAY = 'narrowSymbol' as const

export function useCurrencyFormatter(): Intl.NumberFormat {
  const currency = authStore(
    (s) => s.organization?.currency ?? DEFAULT_CURRENCY
  )
  const locale = authStore((s) => s.organization?.locale ?? DEFAULT_LOCALE)
  return React.useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        currencyDisplay: CURRENCY_DISPLAY,
      }),
    [locale, currency]
  )
}

export function useFormatCurrency(): (amount: number) => string {
  const fmt = useCurrencyFormatter()
  return React.useCallback((amount: number) => fmt.format(amount), [fmt])
}

/**
 * Locale-aware formatter for plain (non-money) quantities — counts, capacities.
 * Adds grouping separators so `9000` reads as `9,000` (or the locale equivalent).
 *
 * Caps at `MAX_QTY_DECIMALS` (5) rather than 2 — a 2dp cap silently rounds a value like 0.125
 * to "0.13", disagreeing with an input that accepts more digits.
 */
export function useFormatNumber(): (value: number) => string {
  const locale = authStore((s) => s.organization?.locale ?? DEFAULT_LOCALE)
  return React.useMemo(() => {
    const fmt = new Intl.NumberFormat(locale, {
      maximumFractionDigits: MAX_QTY_DECIMALS,
    })
    return (value: number) => fmt.format(value)
  }, [locale])
}

/**
 * The active org's currency symbol ("₭", "$", "฿") for adorning a money INPUT,
 * where the value is typed raw and `format` cannot be used.
 *
 * Read from the formatter rather than a lookup table so it always agrees with what
 * `useFormatCurrency` renders beside it. Never hardcode a `$` glyph on a money
 * field — the default org currency here is LAK.
 */
export function useCurrencySymbol(): string {
  const fmt = useCurrencyFormatter()
  return React.useMemo(
    () => fmt.formatToParts(0).find((p) => p.type === 'currency')?.value ?? '',
    [fmt]
  )
}

/**
 * Format an integer MINOR-unit amount (the unit the API speaks: `price_sale`, `*_cents`).
 *
 * `useFormatCurrency` hands its argument straight to `Intl.format`, which expects MAJOR units
 * — so passing a minor-unit amount to it renders 2500 as "$2,500.00" instead of "$25.00". The
 * error is invisible for zero-fraction currencies like LAK, where major == minor, and only
 * shows up for USD/THB. Use this whenever the number came off the wire.
 *
 * The exponent is resolved from the active currency itself rather than assumed to be 2, so
 * LAK/JPY (0) and USD/THB (2) both come out right.
 */
export function useFormatCurrencyMinor(): (amountMinor: number) => string {
  const fmt = useCurrencyFormatter()
  return React.useCallback(
    (amountMinor: number) => {
      const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2
      return fmt.format(amountMinor / 10 ** digits)
    },
    [fmt]
  )
}
