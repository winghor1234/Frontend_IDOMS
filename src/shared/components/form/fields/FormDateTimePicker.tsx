import { format, parse } from 'date-fns'
import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useLocalizedDateFormatters } from '@/core/i18n/date-formatters'
import { DateTimePicker } from '@/shared/components/ui/date-time-picker'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

/** Wire format of a `datetime-local` field — local time, no zone, no seconds. */
const DATE_TIME_LOCAL = "yyyy-MM-dd'T'HH:mm"

/**
 * Read the stored value as a `Date`.
 *
 * `datetime-local` strings are parsed with date-fns so a value carrying seconds
 * (`2026-07-23T17:18:00`, as an API round-trip produces) still resolves, via the
 * `new Date` fallback — which reads a zone-less date-time as *local* time, the
 * same instant the string was written from.
 */
function toDate(value: unknown, valueFormat: ValueFormat): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value
  }
  if (typeof value === 'number') {
    const fromNumber = new Date(value)
    return Number.isNaN(fromNumber.getTime()) ? undefined : fromNumber
  }
  if (typeof value !== 'string' || !value) return undefined
  if (valueFormat === 'datetime-local') {
    const parsed = parse(value, DATE_TIME_LOCAL, new Date())
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  const fallback = new Date(value)
  return Number.isNaN(fallback.getTime()) ? undefined : fallback
}

/** Shape written back into the form. Clearing writes `''` for the string
 *  formats (rather than `undefined`) so the value shape never changes under the
 *  resolver. */
function fromDate(
  date: Date | undefined,
  valueFormat: ValueFormat
): Date | string | undefined {
  if (valueFormat === 'date') return date
  if (!date) return ''
  return valueFormat === 'iso'
    ? date.toISOString()
    : format(date, DATE_TIME_LOCAL)
}

type ValueFormat = 'date' | 'datetime-local' | 'iso'

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  requiredMark?: boolean
  placeholder?: string
  disabled?: boolean
  className?: string
  /** Earliest / latest selectable instant — enforced per time slot, not just
   *  per day, so "no earlier than 3pm today" still leaves today pickable. */
  minDate?: Date
  maxDate?: Date
  /** Spacing of the offered time slots, in minutes. */
  minuteStep?: number
  /** `HH:mm` applied when a day is picked before any time has been chosen. */
  defaultTime?: string
  /** Render a "clear" action — the only discoverable way to unset an optional
   *  date-time. */
  clearable?: boolean
  captionLayout?: 'label' | 'dropdown' | 'dropdown-months' | 'dropdown-years'
  /**
   * How the value is stored. `'datetime-local'` (the default) keeps the
   * `yyyy-MM-ddTHH:mm` local-time string that `<input type="datetime-local">`
   * used to produce, so a schema staying on `z.string()` needs no change;
   * `'iso'` stores a UTC instant, `'date'` a `Date` object.
   */
  valueFormat?: ValueFormat
}

/**
 * Date **and** time in one shadcn popover — calendar beside a list of time
 * slots. Replaces `<input type="datetime-local">`, whose picker the browser
 * draws itself: it ignores the app's theme, its language, and its 12/24-hour
 * convention, and can't be styled.
 */
export function FormDateTimePicker({
  name,
  label,
  hint,
  icon,
  requiredMark,
  placeholder,
  disabled = false,
  className,
  minDate,
  maxDate,
  minuteStep = 15,
  defaultTime,
  clearable = false,
  captionLayout,
  valueFormat = 'datetime-local',
}: Props) {
  const { control } = useFormContext()
  const { t } = useTranslation()
  const error = useFieldError(name)
  const { formatDate, formatTime, calendarFormatters } =
    useLocalizedDateFormatters()

  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <DateTimePicker
            id={name}
            value={toDate(field.value, valueFormat)}
            onChange={(next) => field.onChange(fromDate(next, valueFormat))}
            minDate={minDate}
            maxDate={maxDate}
            minuteStep={minuteStep}
            defaultTime={defaultTime}
            clearable={clearable}
            disabled={disabled}
            className={className}
            captionLayout={captionLayout}
            calendarFormatters={calendarFormatters}
            formatDate={formatDate}
            formatTime={formatTime}
            icon={icon}
            labels={{
              placeholder: placeholder ?? t('dateTimePicker.placeholder'),
              time: t('dateTimePicker.time'),
              now: t('dateTimePicker.now'),
              clear: t('dateTimePicker.clear'),
              done: t('dateTimePicker.done'),
              noTimes: t('dateTimePicker.noTimes'),
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
            }
          />
        )}
      />
    </Field>
  )
}
