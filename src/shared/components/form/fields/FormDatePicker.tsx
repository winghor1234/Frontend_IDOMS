import { format, parse } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useLocalizedDateFormatters } from '@/core/i18n/date-formatters'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Calendar } from '@/shared/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

/** Wire format for a date-only field kept as a `yyyy-MM-dd` string. */
const DATE_ONLY = 'yyyy-MM-dd'

/**
 * Coerce a form value to a valid `Date`, or `undefined` if it can't be one.
 *
 * `field.value` is usually a `Date`, but a restored draft can hand back a string
 * (or, from an older corrupt draft, an empty object). Passing any of those
 * straight to `format()` throws "Invalid time value" and crashes the page, so we
 * normalize here and render the placeholder for anything unparseable.
 */
function toValidDate(value: unknown): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? undefined : parsed
  }
  return undefined
}

/**
 * Read the field value in `yyyy-MM-dd` mode. Parsed with date-fns rather than
 * `new Date(str)` because the latter reads a bare `yyyy-MM-dd` as *UTC* midnight,
 * which renders as the previous day for any negative UTC offset. `parse` gives
 * local midnight, so the day shown is always the day stored.
 */
function fromDateOnly(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !value) return undefined
  const parsed = parse(value, DATE_ONLY, new Date())
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  requiredMark?: boolean
  placeholder?: string
  disabled?: boolean
  className?: string
  captionLayout?:
    | 'label'
    | 'dropdown'
    | 'dropdown-months'
    | 'dropdown-years'
    | undefined
  fromYear?: number
  toYear?: number
  /**
   * Earliest / latest selectable day. Days outside the range render disabled rather than
   * being hidden, so the calendar still shows the month a user expected to find them in.
   * Both are optional — a field with no natural bound keeps the full calendar.
   */
  minDate?: Date
  maxDate?: Date
  /**
   * Shape written back into the form. The default keeps the historical `Date`
   * object. `'yyyy-MM-dd'` is for date-only fields whose API contract is a plain
   * day string: it sidesteps the `toISOString()` off-by-one that a local-midnight
   * `Date` produces, and lets a schema stay `z.string()`. Clearing writes `''`
   * (rather than `undefined`) so the value shape never changes under the resolver.
   */
  valueFormat?: 'date' | 'yyyy-MM-dd'
  /** Render a "clear" action in the popover — the only discoverable way to unset an
   *  optional date (re-clicking the selected day also works, but nobody finds that). */
  clearable?: boolean
  clearLabel?: string
}

export function FormDatePicker({
  name,
  label,
  hint,
  icon,
  requiredMark,
  placeholder = 'Pick a date',
  disabled = false,
  className,
  captionLayout,
  fromYear,
  toYear,
  minDate,
  maxDate,
  valueFormat = 'date',
  clearable = false,
  clearLabel = 'Clear',
}: Props) {
  const { control } = useFormContext()
  const [open, setOpen] = useState(false)
  const error = useFieldError(name)
  const dateOnly = valueFormat === DATE_ONLY

  const outOfRange = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ]

  // Trigger label and calendar captions both come from the shared locale-aware
  // formatters — see `core/i18n/date-formatters` for why `Intl` alone won't do.
  const { formatDate: formatLabel, calendarFormatters: formatters } =
    useLocalizedDateFormatters()

  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      <Controller
        control={control}
        name={name as any}
        render={({ field }) => {
          const selectedDate = dateOnly
            ? fromDateOnly(field.value)
            : toValidDate(field.value)

          const commit = (next: Date | undefined) => {
            if (dateOnly) {
              field.onChange(next ? format(next, DATE_ONLY) : '')
            } else {
              field.onChange(next)
            }
            setOpen(false)
          }

          return (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  id={name}
                  type="button"
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !selectedDate && 'text-muted-foreground',
                    icon && 'pl-9',
                    className
                  )}
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={
                    error
                      ? fieldErrorId(name)
                      : hint
                        ? fieldHintId(name)
                        : undefined
                  }
                >
                  {icon ? (
                    <span className="pointer-events-none mr-2 flex shrink-0 text-muted-foreground [&_svg]:size-4">
                      {icon}
                    </span>
                  ) : (
                    <CalendarIcon className="mr-2 h-4 w-4" />
                  )}
                  {selectedDate ? (
                    formatLabel(selectedDate)
                  ) : (
                    <span>{placeholder}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={commit}
                  autoFocus
                  captionLayout={captionLayout}
                  startMonth={fromYear ? new Date(fromYear, 0, 1) : undefined}
                  endMonth={toYear ? new Date(toYear, 11, 31) : undefined}
                  disabled={outOfRange.length ? outOfRange : undefined}
                  formatters={formatters}
                />
                {clearable ? (
                  <div className="border-t p-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => commit(undefined)}
                    >
                      {clearLabel}
                    </Button>
                  </div>
                ) : null}
              </PopoverContent>
            </Popover>
          )
        }}
      />
    </Field>
  )
}
