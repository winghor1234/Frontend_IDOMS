import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

import {
  type DateRange,
  DateRangePicker,
  type DateRangePickerLabels,
} from '@/shared/components/ui/date-range-picker'

import { Field } from './Field'

/**
 * `DateRangePicker` as a form field.
 *
 * The picker itself has existed for a while (orders and the audit log drive it from local state),
 * but nothing had wired it to react-hook-form, so any form wanting a range was rebuilding the
 * Controller. This is that wiring and nothing else — the value stays the picker's own
 * `{ from?: Date; to?: Date }`, and `undefined` means no range, which is what Clear writes.
 */

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  placeholder?: string
  disabled?: boolean
  className?: string
  labels?: DateRangePickerLabels
}

export function FormDateRange({
  name,
  label,
  hint,
  placeholder,
  disabled,
  className,
  labels,
}: Props) {
  const { control } = useFormContext()

  return (
    <Field name={name} label={label} hint={hint}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <DateRangePicker
            value={(field.value as DateRange | undefined) ?? undefined}
            onChange={(range) => field.onChange(range)}
            placeholder={placeholder}
            disabled={disabled}
            className={className}
            labels={labels}
          />
        )}
      />
    </Field>
  )
}
