import { useFormContext } from 'react-hook-form'
import { bpsToPercent } from '@/shared/components/form/fields/FormPercentBps'
import { Button } from '@/shared/components/ui/button'
import type { OrganizationFormValues } from '../../model/schema'

/** Preset VAT rates a merchant is likely to type, in basis points. */
const VAT_RATE_PRESETS_BPS = [0, 500, 1000, 2000]

/**
 * Quick-select chips under the VAT rate input. Plain buttons rather than Radix
 * `ToggleGroup` — a `ToggleGroup` renders as a joined segmented bar (wrong shape for
 * separate presets) and emits `''` on re-clicking the active item.
 */
export function BillingVatRatePresets({ vatRateBps }: { vatRateBps: number }) {
  const { setValue } = useFormContext<OrganizationFormValues>()

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {VAT_RATE_PRESETS_BPS.map((bps) => (
        <Button
          key={bps}
          type="button"
          size="sm"
          variant={vatRateBps === bps ? 'secondary' : 'outline'}
          className="h-7 px-2.5 text-xs tabular-nums"
          onClick={() =>
            setValue('vat_rate_bps', bps, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        >
          {bpsToPercent(bps)}%
        </Button>
      ))}
    </div>
  )
}
