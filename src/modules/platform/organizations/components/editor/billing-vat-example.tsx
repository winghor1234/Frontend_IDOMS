import { useTranslation } from 'react-i18next'
import {
  useCurrencyFormatter,
  useFormatCurrencyMinor,
} from '@/core/i18n/currency'

/**
 * A sample price that reads as a real line item in either a zero-decimal currency
 * (LAK — ₭12.00 is nonsense) or a two-decimal one (USD — $50,000 is a car). Derived
 * from the resolved exponent rather than hardcoded. Illustration only, never tenant data.
 */
function sampleItemPriceMinor(decimalDigits: number): number {
  return decimalDigits === 0 ? 50_000 : 12 * 10 ** decimalDigits
}

/**
 * Live "Item ₭50,000 (includes ₭4,545 VAT)" line inside the "Prices include VAT" switch.
 * Inclusive prices split the VAT out of the gross (`gross × bps / (10,000 + bps)`); additive
 * ones add it on top (`net × bps / 10,000`).
 */
export function BillingVatExample({
  bps,
  inclusive,
}: {
  bps: number
  inclusive: boolean
}) {
  const { t } = useTranslation()
  const formatCurrencyMinor = useFormatCurrencyMinor()
  const currencyFormatter = useCurrencyFormatter()

  const digits = currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2
  const sampleGrossMinor = sampleItemPriceMinor(digits)
  const vatMinor = inclusive
    ? Math.floor((sampleGrossMinor * bps) / (10_000 + bps))
    : Math.floor((sampleGrossMinor * bps) / 10_000)
  const sampleTotalMinor = inclusive
    ? sampleGrossMinor
    : sampleGrossMinor + vatMinor

  return (
    <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
      <span>{t('organization.form.displayExample')}:</span>
      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
        {inclusive
          ? t('organization.form.displayExampleInclusive', {
              price: formatCurrencyMinor(sampleGrossMinor),
              vat: formatCurrencyMinor(vatMinor),
            })
          : t('organization.form.displayExampleAdditive', {
              price: formatCurrencyMinor(sampleGrossMinor),
              vat: formatCurrencyMinor(vatMinor),
              total: formatCurrencyMinor(sampleTotalMinor),
            })}
      </span>
    </p>
  )
}
