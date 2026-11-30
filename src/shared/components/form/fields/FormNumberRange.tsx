import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

import { cn } from '@/core/utils/cn'
import { Input } from '@/shared/components/ui/input'

import { Field } from './Field'

/**
 * A min/max pair as ONE form value: `{ min?: number; max?: number }`, where an empty box means the
 * bound is absent — not zero.
 *
 * That distinction is the entire reason this field exists, and neither existing numeric wrapper
 * can express it. `FormNumberInput` clamps an emptied box to its `min` (0 by default) and writes
 * that back through `field.onChange`, so a "price from" filter nobody touched reads as `>= 0` and
 * silently filters. `FormNumber` looks like it handles empty, but it tests `Number.isNaN(val)`
 * against the input's STRING value — `Number.isNaN('')` is `false` — so a cleared box becomes `0`
 * there too.
 *
 * Holding both bounds in one value (rather than two sibling fields) also means the filter engine
 * can ask one question — "is this range set?" — instead of reconciling two half-set inputs.
 */

export interface NumberRangeValue {
  min?: number
  max?: number
}

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  minPlaceholder?: string
  maxPlaceholder?: string
  minLabel?: string
  maxLabel?: string
  step?: number
  disabled?: boolean
  className?: string
}

/** `''` → `undefined`; anything unparseable is left as absent rather than becoming `NaN`. */
function parseBound(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (trimmed === '') return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** `undefined` → `''`, so the input stays controlled across a Reset. */
function boundText(value: number | undefined): string {
  return value === undefined ? '' : String(value)
}

export function FormNumberRange({
  name,
  label,
  hint,
  icon,
  minPlaceholder,
  maxPlaceholder,
  minLabel,
  maxLabel,
  step,
  disabled,
  className,
}: Props) {
  const { control } = useFormContext()

  return (
    <Field name={name} label={label} hint={hint}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const value: NumberRangeValue =
            field.value && typeof field.value === 'object' ? field.value : {}

          const setBound = (key: 'min' | 'max', raw: string) => {
            const next: NumberRangeValue = { ...value, [key]: parseBound(raw) }
            // Drop absent bounds entirely so `{}` is the canonical "range is off" value and a
            // `{ min: undefined }` left behind by typing-then-clearing cannot read as set.
            if (next.min === undefined) delete next.min
            if (next.max === undefined) delete next.max
            field.onChange(next)
          }

          return (
            <div className={cn('flex items-center gap-2', className)}>
              {icon ? (
                <span className="pointer-events-none text-muted-foreground [&_svg]:size-4">
                  {icon}
                </span>
              ) : null}
              <Input
                id={`${name}.min`}
                type="number"
                inputMode="decimal"
                step={step}
                disabled={disabled}
                aria-label={minLabel}
                placeholder={minPlaceholder}
                value={boundText(value.min)}
                onChange={(e) => setBound('min', e.target.value)}
              />
              <span aria-hidden className="text-muted-foreground text-sm">
                –
              </span>
              <Input
                id={`${name}.max`}
                type="number"
                inputMode="decimal"
                step={step}
                disabled={disabled}
                aria-label={maxLabel}
                placeholder={maxPlaceholder}
                value={boundText(value.max)}
                onChange={(e) => setBound('max', e.target.value)}
              />
            </div>
          )
        }}
      />
    </Field>
  )
}
