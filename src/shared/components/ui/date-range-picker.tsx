import { endOfMonth, format, startOfMonth, subDays, subMonths } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/core/utils/cn'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

export interface DateRange {
  from?: Date
  to?: Date
}

/**
 * Labels for the preset rail. Optional and fully defaulted, so the call sites that predate this
 * prop keep their English strings; a translated caller passes `t()`-resolved text instead.
 */
export interface DateRangePickerLabels {
  today?: string
  last7?: string
  last30?: string
  thisMonth?: string
  lastMonth?: string
  last90?: string
  clear?: string
}

interface Props {
  value?: DateRange
  onChange: (range: DateRange | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  labels?: DateRangePickerLabels
  /**
   * Overrides the trigger's display text for a non-empty range — e.g. a localized day/month
   * order for Lao. Falls back to the existing `MMM d – MMM d` / `PPP` English formatting
   * (both fixed `date-fns` formats, not translated) when omitted.
   */
  formatLabel?: (range: { from: Date; to?: Date }) => string
}

interface Preset {
  /** Key into {@link DateRangePickerLabels}; the value here is the English fallback. */
  id: keyof DateRangePickerLabels
  label: string
  range: () => DateRange
}

const PRESETS: Preset[] = [
  {
    id: 'today',
    label: 'Today',
    range: () => {
      const now = new Date()
      return { from: now, to: now }
    },
  },
  {
    id: 'last7',
    label: 'Last 7 days',
    range: () => ({ from: subDays(new Date(), 6), to: new Date() }),
  },
  {
    id: 'last30',
    label: 'Last 30 days',
    range: () => ({ from: subDays(new Date(), 29), to: new Date() }),
  },
  {
    id: 'thisMonth',
    label: 'This month',
    range: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    }),
  },
  {
    id: 'lastMonth',
    label: 'Last month',
    range: () => {
      const prev = subMonths(new Date(), 1)
      return { from: startOfMonth(prev), to: endOfMonth(prev) }
    },
  },
  {
    id: 'last90',
    label: 'Last 90 days',
    range: () => ({ from: subDays(new Date(), 89), to: new Date() }),
  },
]

/**
 * Date-range filter for list pages (audit log, reservations, orders).
 * Provides quick presets on the left rail + an inline two-month calendar
 * on the right. Replaces the previous ad-hoc free-text ISO inputs.
 */
export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Pick a range',
  className,
  disabled,
  labels,
  formatLabel,
}: Props) {
  const [open, setOpen] = useState(false)
  const display = value?.from
    ? formatLabel
      ? formatLabel({ from: value.from, to: value.to })
      : value.to && +value.to !== +value.from
        ? `${format(value.from, 'MMM d')} – ${format(value.to, 'MMM d')}`
        : format(value.from, 'PPP')
    : placeholder

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'w-full justify-start gap-2 font-normal',
            !value?.from && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="size-4" />
          {display}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex w-auto gap-0 p-0" align="start">
        <div className="flex flex-col gap-1 border-r border-border p-2">
          {PRESETS.map((p) => (
            <Button
              key={p.label}
              type="button"
              variant="ghost"
              size="sm"
              className="justify-start"
              onClick={() => {
                onChange(p.range())
                setOpen(false)
              }}
            >
              {labels?.[p.id] ?? p.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-start text-muted-foreground"
            onClick={() => {
              onChange(undefined)
              setOpen(false)
            }}
          >
            {labels?.clear ?? 'Clear'}
          </Button>
        </div>
        <Calendar
          mode="range"
          numberOfMonths={2}
          selected={value as { from: Date | undefined; to: Date | undefined }}
          onSelect={(range) =>
            onChange(range ? { from: range.from, to: range.to } : undefined)
          }
        />
      </PopoverContent>
    </Popover>
  )
}
