'use client'

import { addMinutes, startOfDay } from 'date-fns'
import { CalendarClock, ChevronDownIcon } from 'lucide-react'
import type * as React from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/core/utils/cn'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

export type DateTimePickerLabels = {
  /** Trigger text when nothing is selected yet. */
  placeholder: string
  /** Heading above the time column. */
  time: string
  now: string
  clear: string
  done: string
  /** Shown when `minDate`/`maxDate` rule out every slot on the visible day. */
  noTimes: string
}

const DEFAULT_LABELS: DateTimePickerLabels = {
  placeholder: 'Pick a date & time',
  time: 'Time',
  now: 'Now',
  clear: 'Clear',
  done: 'Done',
  noTimes: 'No times available',
}

/** Minutes since midnight — how a slot is matched against the selected value. */
function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

export type DateTimePickerProps = {
  id?: string
  value?: Date
  onChange: (next: Date | undefined) => void
  /** Earliest / latest selectable instant. Enforced per-slot, not just per-day,
   *  so "today from 3pm" disables this morning's slots but keeps today pickable. */
  minDate?: Date
  maxDate?: Date
  /** Spacing of the generated time slots, in minutes. */
  minuteStep?: number
  /** `HH:mm` applied when a day is picked before any time has been chosen. */
  defaultTime?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
  align?: 'start' | 'center' | 'end'
  captionLayout?: React.ComponentProps<typeof Calendar>['captionLayout']
  calendarFormatters?: React.ComponentProps<typeof Calendar>['formatters']
  /** Locale-aware renderers — supplied by `FormDateTimePicker`; the defaults
   *  here keep the primitive usable on its own. */
  formatDate?: (date: Date) => string
  formatTime?: (date: Date) => string
  labels?: Partial<DateTimePickerLabels>
  /** Leading icon on the trigger. Defaults to a calendar-clock glyph. */
  icon?: React.ReactNode
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * Single popover that picks a day and a time of day together — the in-design
 * replacement for `<input type="datetime-local">`, whose picker is drawn by the
 * browser and ignores both the app's theme and its language.
 *
 * A calendar sits beside a scrollable list of time slots; the list is generated
 * at `minuteStep` and auto-scrolls to the current selection when opened. A value
 * that doesn't land on a step (an existing record saved at 17:18, say) gets its
 * own slot inserted so the selection is always visible in the list.
 */
export function DateTimePicker({
  id,
  value,
  onChange,
  minDate,
  maxDate,
  minuteStep = 15,
  defaultTime = '12:00',
  clearable = false,
  disabled,
  className,
  align = 'start',
  captionLayout,
  calendarFormatters,
  formatDate = (date) => date.toLocaleDateString(),
  formatTime = (date) =>
    date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
  labels: labelOverrides,
  icon,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: DateTimePickerProps) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides }
  const [open, setOpen] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)
  const selectedSlotRef = useRef<HTMLButtonElement | null>(null)

  // Primitive timestamps keep the memo deps stable — a `Date` prop is a fresh
  // object on every render even when the instant it holds hasn't moved.
  const valueMs = value ? value.getTime() : null
  const minMs = minDate ? minDate.getTime() : null
  const maxMs = maxDate ? maxDate.getTime() : null

  /** The day the time column belongs to: the selection, else the earliest
   *  allowed day, else today. */
  const dayStart = useMemo(() => {
    if (valueMs != null) return startOfDay(new Date(valueMs)).getTime()
    if (minMs != null) return startOfDay(new Date(minMs)).getTime()
    return startOfDay(new Date()).getTime()
  }, [valueMs, minMs])

  const selectedMinutes =
    valueMs != null ? minutesOfDay(new Date(valueMs)) : null

  const slots = useMemo(() => {
    const base = new Date(dayStart)
    const count = Math.ceil((24 * 60) / minuteStep)
    const list = Array.from({ length: count }, (_, i) =>
      addMinutes(base, i * minuteStep)
    )
    if (selectedMinutes != null && selectedMinutes % minuteStep !== 0) {
      const odd = addMinutes(base, selectedMinutes)
      const at = list.findIndex((slot) => minutesOfDay(slot) > selectedMinutes)
      list.splice(at === -1 ? list.length : at, 0, odd)
    }
    return list
  }, [dayStart, minuteStep, selectedMinutes])

  const isSlotDisabled = (slot: Date) =>
    (minMs != null && slot.getTime() < minMs) ||
    (maxMs != null && slot.getTime() > maxMs)

  const enabledSlots = slots.filter((slot) => !isSlotDisabled(slot))

  /*
    Scroll the selection into the middle of the list once the popover has
    painted, and again when the day changes — picking a day applies a time, and
    that time should be visible without hunting for it. Keyed on the day rather
    than the value so choosing a time doesn't yank the list under the cursor.
    `scrollTop` is set directly rather than via `scrollIntoView` so the page
    behind the portal never scrolls along with it.
  */
  // biome-ignore lint/correctness/useExhaustiveDependencies: dayStart is the re-scroll trigger, not a value the effect reads.
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      const list = listRef.current
      const slot = selectedSlotRef.current
      if (!list || !slot) return
      list.scrollTop =
        slot.offsetTop - list.clientHeight / 2 + slot.clientHeight / 2
    })
    return () => cancelAnimationFrame(frame)
  }, [open, dayStart])

  /** Keep a merged date inside `[minDate, maxDate]` by snapping it to the
   *  closest still-selectable slot on the same day. */
  const snapIntoRange = (next: Date): Date => {
    if (!isSlotDisabled(next)) return next
    const dayOf = startOfDay(next).getTime()
    const sameDay = slots.filter(
      (slot) => startOfDay(slot).getTime() === dayOf && !isSlotDisabled(slot)
    )
    return sameDay[0] ?? next
  }

  const commitDay = (day: Date | undefined) => {
    if (!day) {
      onChange(undefined)
      return
    }
    const merged = new Date(day)
    if (value) {
      merged.setHours(value.getHours(), value.getMinutes(), 0, 0)
    } else {
      const [hours, minutes] = defaultTime.split(':').map(Number)
      merged.setHours(hours ?? 12, minutes ?? 0, 0, 0)
    }
    onChange(snapIntoRange(merged))
  }

  const commitNow = () => {
    const now = new Date()
    now.setSeconds(0, 0)
    onChange(snapIntoRange(now))
  }

  const outOfRange = [
    ...(minDate ? [{ before: startOfDay(minDate) }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          className={cn(
            'w-full justify-between gap-2 font-normal',
            !value && 'text-muted-foreground',
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">
              {icon ?? <CalendarClock aria-hidden />}
            </span>
            <span className="truncate">
              {value ? (
                <>
                  {formatDate(value)}
                  <span className="text-muted-foreground"> · </span>
                  <span className="font-medium tabular-nums">
                    {formatTime(value)}
                  </span>
                </>
              ) : (
                labels.placeholder
              )}
            </span>
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align={align}>
        <div className="flex flex-col sm:flex-row">
          <Calendar
            mode="single"
            selected={value}
            onSelect={commitDay}
            autoFocus
            captionLayout={captionLayout}
            formatters={calendarFormatters}
            disabled={outOfRange.length ? outOfRange : undefined}
            startMonth={minDate}
            endMonth={maxDate}
          />
          <div className="flex flex-col border-border border-t sm:w-40 sm:border-t-0 sm:border-l">
            <div className="px-3 py-2 font-medium text-muted-foreground text-xs">
              {labels.time}
            </div>
            {enabledSlots.length === 0 ? (
              <p className="px-3 pb-3 text-muted-foreground text-xs">
                {labels.noTimes}
              </p>
            ) : (
              <div
                ref={listRef}
                className="relative max-h-40 overflow-y-auto sm:max-h-[15.5rem]"
              >
                <div className="grid grid-cols-3 gap-1 p-2 sm:grid-cols-1">
                  {slots.map((slot) => {
                    const slotDisabled = isSlotDisabled(slot)
                    const selected = minutesOfDay(slot) === selectedMinutes
                    return (
                      <Button
                        key={slot.getTime()}
                        ref={selected ? selectedSlotRef : undefined}
                        type="button"
                        size="sm"
                        variant={selected ? 'default' : 'ghost'}
                        disabled={slotDisabled}
                        aria-pressed={selected}
                        onClick={() => onChange(new Date(slot))}
                        className="w-full justify-center tabular-nums sm:justify-start"
                      >
                        {formatTime(slot)}
                      </Button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-border border-t p-2">
          <Button type="button" variant="ghost" size="sm" onClick={commitNow}>
            {labels.now}
          </Button>
          <div className="flex items-center gap-1">
            {clearable ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onChange(undefined)
                  setOpen(false)
                }}
              >
                {labels.clear}
              </Button>
            ) : null}
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              {labels.done}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
