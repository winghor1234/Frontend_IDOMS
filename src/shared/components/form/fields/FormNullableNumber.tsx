import type * as React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

import { Input } from '@/shared/components/ui/input'

import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  placeholder?: string
  requiredMark?: boolean
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}

/**
 * A number field whose value may be EMPTY — stored as `null`, never as a placeholder number.
 *
 * `FormNumberInput` coerces a non-finite value to its minimum and writes that back on mount. That
 * is right for a control that always holds a number, and wrong for one where blank is an answer:
 * a review card bound to `pack_count: null` ("not in packs"), `printer_port: null` ("no printer")
 * or `price: null` ("keep the stored price") would rewrite the row to `0` the moment the operator
 * merely expanded it — and then fail its own validation, or post a value nobody typed. Here an
 * empty box IS `null`, and nothing is written back unasked.
 */
export function FormNullableNumber({
  name,
  label,
  hint,
  placeholder,
  requiredMark,
  min,
  max,
  step,
  disabled,
}: Props) {
  const { control } = useFormContext()
  const err = useFieldError(name)

  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Input
            id={name}
            name={name}
            ref={field.ref}
            type="number"
            inputMode="decimal"
            value={
              typeof field.value === 'number' && Number.isFinite(field.value)
                ? field.value
                : ''
            }
            onChange={(e) => {
              const raw = e.target.value.trim()
              if (raw === '') {
                field.onChange(null)
                return
              }
              const parsed = Number(raw)
              field.onChange(Number.isFinite(parsed) ? parsed : null)
            }}
            onBlur={field.onBlur}
            placeholder={placeholder}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-describedby={
              err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
            }
            aria-invalid={err ? true : undefined}
          />
        )}
      />
    </Field>
  )
}
