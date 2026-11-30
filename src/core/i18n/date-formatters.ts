import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { isLao, laoDateNames } from './lao-date'

/**
 * Locale-aware date/time renderers shared by every date field.
 *
 * Formatting goes through `Intl` rather than date-fns, which ships no Lao
 * locale — and then Lao is special-cased again because ICU data for `lo` is
 * routinely trimmed out of embedded engines (`Intl.DateTimeFormat('lo')`
 * resolves to `en-US` there, silently rendering an English date, and a 12-hour
 * clock, on a Lao page). See `core/i18n/lao-date`.
 */
export type LocalizedDateFormatters = {
  /** Long human date — `July 23, 2026` / `23 ກໍລະກົດ 2026`. */
  formatDate: (date: Date) => string
  /** Time of day on the locale's own clock — `5:18 PM` / `17:18`. */
  formatTime: (date: Date) => string
  /** True when the locale reads a 12-hour clock. */
  hour12: boolean
  /** Caption/weekday renderers for `<Calendar>`. The wrapper spreads caller
   *  `formatters` after its defaults, so these win. */
  calendarFormatters: {
    formatCaption: (date: Date) => string
    formatMonthDropdown: (date: Date) => string
    formatWeekdayName: (date: Date) => string
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function buildDateFormatters(language: string): LocalizedDateFormatters {
  if (isLao(language)) {
    return {
      formatDate: laoDateNames.longDate,
      formatTime: (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      hour12: false,
      calendarFormatters: {
        formatCaption: laoDateNames.monthYear,
        formatMonthDropdown: laoDateNames.monthShort,
        formatWeekdayName: laoDateNames.weekdayNarrow,
      },
    }
  }
  const long = new Intl.DateTimeFormat(language, { dateStyle: 'long' })
  const time = new Intl.DateTimeFormat(language, {
    hour: 'numeric',
    minute: '2-digit',
  })
  const caption = new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
  })
  const monthShort = new Intl.DateTimeFormat(language, { month: 'short' })
  const weekdayNarrow = new Intl.DateTimeFormat(language, { weekday: 'narrow' })
  return {
    formatDate: (date) => long.format(date),
    formatTime: (date) => time.format(date),
    hour12: time.resolvedOptions().hour12 ?? false,
    calendarFormatters: {
      formatCaption: (date) => caption.format(date),
      formatMonthDropdown: (date) => monthShort.format(date),
      formatWeekdayName: (date) => weekdayNarrow.format(date),
    },
  }
}

/** `buildDateFormatters` bound to the active UI language. */
export function useLocalizedDateFormatters(): LocalizedDateFormatters {
  const { i18n } = useTranslation()
  return useMemo(() => buildDateFormatters(i18n.language), [i18n.language])
}
