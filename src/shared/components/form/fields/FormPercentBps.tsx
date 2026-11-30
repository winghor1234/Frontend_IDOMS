/**
 * `<FormPercentBps>` — percentage input bound to a basis-points field.
 *
 * Backend stores VAT rates / discount rates / service-fee rates as **basis points**
 * (integer 0–10000 = 0–100%). The form field works with the human-friendly percent
 * (0–100, two decimals); this component converts at the edge so the form value sent
 * to the API is the integer bps the backend expects.
 *
 * Usage:
 *
 *   <FormPercentBps name="rate_bps" label="VAT rate" hint="0–100%" />
 *
 *   // schema treats the form value as basis points:
 *   z.coerce.number().int().min(0).max(10000)
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { NumberInput } from '@/shared/components/ui/number-Input'
import { useFieldError } from '../core/useFieldError'
import { Field } from './Field'

export type FormPercentBpsProps = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  requiredMark?: boolean
  disabled?: boolean
  /** Minimum percent value. Defaults to 0. */
  minPercent?: number
  /** Maximum percent value. Defaults to 100. */
  maxPercent?: number
  /** Step in percent. Defaults to 0.01 (1 basis point). */
  stepPercent?: number
  className?: string
  /** Optional leading icon (e.g. a tax/landmark glyph) shown inside the field. */
  icon?: React.ReactNode
  /** Muted helper rendered right-aligned on the label row. */
  labelRight?: React.ReactNode
  /** Rendered between the control and the hint — e.g. a row of preset chips. */
  belowControl?: React.ReactNode
}

export const bpsToPercent = (bps: number): number =>
  Number.isFinite(bps) ? Math.round(bps) / 100 : 0

export const percentToBps = (pct: number): number =>
  Number.isFinite(pct) ? Math.round(pct * 100) : 0

/**
 * A bps field is `z.coerce.number()` in every form schema that carries one, so its
 * type through `z.input`/`useWatch` is `unknown`, not `number` — the live watched
 * value can transiently be a raw typed string mid-edit. Coerce defensively rather
 * than asserting; shared here so callers don't each reinvent the same guard.
 */
export const coerceBps = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

export function FormPercentBps({
  name,
  label,
  hint,
  requiredMark,
  disabled,
  minPercent = 0,
  maxPercent = 100,
  stepPercent = 0.01,
  className,
  icon,
  labelRight,
  belowControl,
}: FormPercentBpsProps) {
  const { control } = useFormContext()
  const error = useFieldError(name)

  return (
    <Field
      name={name}
      label={label}
      hint={hint}
      requiredMark={requiredMark}
      labelRight={labelRight}
      belowControl={belowControl}
    >
      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const bpsValue =
            typeof field.value === 'number' && !Number.isNaN(field.value)
              ? field.value
              : percentToBps(minPercent)
          const percent = bpsToPercent(bpsValue)
          return (
            <NumberInput
              ref={field.ref}
              id={name}
              value={percent}
              onChange={(next: number) => field.onChange(percentToBps(next))}
              min={minPercent}
              max={maxPercent}
              step={stepPercent}
              // `NumberInput` defaults to `decimals={0}`, and without this the integer path
              // strips the separator instead of parsing it: typing "2.5" reached `onChange` as
              // 25, so a 2.5% card surcharge was silently saved as 25%. This component has
              // always advertised "0–100, two decimals" — it just never told the input.
              decimals={2}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              prefix={icon}
              suffix="%"
              className={className}
            />
          )
        }}
      />
    </Field>
  )
}
