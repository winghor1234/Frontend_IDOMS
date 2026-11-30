import type React from 'react'
import { useEffect } from 'react'
import {
  Controller,
  type ControllerRenderProps,
  useFormContext,
} from 'react-hook-form'
import { NumberInput } from '@/shared/components/ui/number-Input'
import { useFieldError } from '../core/useFieldError'
import { Field } from './Field'

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  placeholder?: string
  requiredMark?: boolean
  /** Keep the label for screen readers but hide it — for dense rows whose adjacent text
   *  already names the control. Forwarded to `Field`, same as `FormInput`. */
  srOnlyLabel?: boolean
  min?: number
  max?: number
  step?: number
  showThousandsSeparator?: boolean
  /** Fraction digits accepted and displayed. See `NumberInput.decimals`. */
  decimals?: number
  /** Drop trailing fraction zeros from the display. See `NumberInput.trimZeros`. */
  trimZeros?: boolean
  disabled?: boolean
  /** Trailing adornment inside the control — e.g. a unit or currency code. */
  suffix?: React.ReactNode
  /** Drops the −/+ steppers. See `NumberInput.hideSteppers`. */
  hideSteppers?: boolean
  /** DOM id override — see `Field`'s `id` prop. Needed when the same `name` is rendered
   *  more than once on a page (e.g. a branch ledger mirroring the item's own `current_stock`). */
  id?: string
}

function toFiniteNumber(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed === '') return fallback
    const parsed = Number(trimmed)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

type ControlledNumberInputProps = {
  field: ControllerRenderProps
  id: string
  min: number
  max: number
  step: number
  showThousandsSeparator: boolean
  decimals: number
  trimZeros?: boolean
  disabled?: boolean
  ariaInvalid: boolean
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  hideSteppers?: boolean
}

function ControlledNumberInput({
  field,
  id,
  min,
  max,
  step,
  showThousandsSeparator,
  decimals,
  trimZeros,
  disabled,
  ariaInvalid,
  prefix,
  suffix,
  hideSteppers,
}: ControlledNumberInputProps) {
  const fallback = Math.min(max, Math.max(min, 0))
  const value = toFiniteNumber(field.value, fallback)

  // Fires on every mount where field.value isn't a finite number yet, incl. `undefined` while
  // async defaultValues are still loading — gate rendering on real data (see EquipmentRulesForm)
  // rather than relying on a later reset() to beat this write.
  useEffect(() => {
    if (field.value !== value) field.onChange(value)
  }, [field.value, value, field.onChange])

  return (
    <NumberInput
      ref={field.ref}
      id={id}
      value={value}
      onChange={field.onChange}
      min={min}
      max={max}
      step={step}
      showThousandsSeparator={showThousandsSeparator}
      decimals={decimals}
      trimZeros={trimZeros}
      disabled={disabled}
      aria-invalid={ariaInvalid}
      prefix={prefix}
      suffix={suffix}
      hideSteppers={hideSteppers}
    />
  )
}

export function FormNumberInput({
  name,
  label,
  hint,
  icon,
  requiredMark,
  srOnlyLabel,
  min = 0,
  max = 100000000000,
  step = 1,
  showThousandsSeparator = true,
  decimals = 0,
  trimZeros,
  disabled,
  suffix,
  hideSteppers,
  id = name,
}: Props) {
  const { control } = useFormContext()
  const error = useFieldError(name)

  return (
    <Field
      name={name}
      id={id}
      label={label}
      hint={hint}
      requiredMark={requiredMark}
      srOnlyLabel={srOnlyLabel}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <ControlledNumberInput
            field={field}
            id={id}
            min={min}
            max={max}
            step={step}
            showThousandsSeparator={showThousandsSeparator}
            decimals={decimals}
            trimZeros={trimZeros}
            disabled={disabled}
            ariaInvalid={Boolean(error)}
            prefix={icon}
            suffix={suffix}
            hideSteppers={hideSteppers}
          />
        )}
      />
    </Field>
  )
}
