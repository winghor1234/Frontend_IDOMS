import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { NoResults } from '@/modules/common/components/no-results'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { usePeriodCalendar } from '../api/queries'
import { EVENT_TONE, EventLegend } from '../components/event-legend'
import {
  type CalendarEvent,
  calendarEvents,
  monthGrid,
  monthRange,
  shiftMonth,
} from '../model/period.rules'

const WEEK = [1, 2, 3, 4, 5, 6, 7]

/** ປະຕິທິນກຳນົດຊຳລະ (design `Per_Calendar`): a month grid of period and obligation due dates. */
export function CalendarPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const today = todayIso()
  const search = useSearch({ from: '/_app/periods/calendar' })
  const navigate = useNavigate({ from: '/periods/calendar' })
  const month = search.month ?? today.slice(0, 7)
  const range = monthRange(month)
  const cal = usePeriodCalendar(range.from, range.to)
  const events = cal.data ? calendarEvents(cal.data, today) : []
  const go = (patch: { month?: string; day?: number }) =>
    navigate({ search: { month, ...patch }, replace: true })
  const dayDate = search.day
    ? `${month}-${String(search.day).padStart(2, '0')}`
    : null
  const shown = dayDate ? events.filter((e) => e.date === dayDate) : events
  const monthName = `${k(`month.${Number(month.slice(5))}`)} ${month.slice(0, 4)}`

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('calendar')}
        description={k('cal.calSub', { date: dmy(today) })}
        actions={
          <Button asChild variant="outline">
            <Link
              to="/periods/annual"
              search={{ year: Number(month.slice(0, 4)) }}
            >
              <CalendarRange className="mr-2 size-4" />
              {k('cal.yearView')}
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-lg border bg-card">
          <header className="flex flex-wrap items-center gap-2 border-b p-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label={k('cal.prev')}
              onClick={() => go({ month: shiftMonth(month, -1) })}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <b className="min-w-36 text-center">{monthName}</b>
            <Button
              variant="ghost"
              size="icon"
              aria-label={k('cal.next')}
              onClick={() => go({ month: shiftMonth(month, 1) })}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                go({ month: today.slice(0, 7), day: Number(today.slice(8)) })
              }
            >
              {k('cal.today')}
            </Button>
            <div className="ml-auto">
              <EventLegend />
            </div>
          </header>
          <MonthGrid
            month={month}
            today={today}
            selected={dayDate}
            events={events}
            onPick={(day) => go({ day })}
          />
        </section>
        <DayList
          title={
            dayDate
              ? k('cal.dayTitle', { day: search.day, month: monthName })
              : k('cal.monthDues', { n: events.length })
          }
          events={shown}
          onWholeMonth={dayDate ? () => go({ day: undefined }) : undefined}
        />
      </div>
    </div>
  )
}

function MonthGrid({
  month,
  today,
  selected,
  events,
  onPick,
}: {
  month: string
  today: string
  selected: string | null
  events: CalendarEvent[]
  onPick: (day: number) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  return (
    <div className="grid grid-cols-7 text-sm">
      {WEEK.map((d) => (
        <div
          key={d}
          className="border-b px-2 py-1.5 text-center text-muted-foreground text-xs"
        >
          {k(`week.${d}`)}
        </div>
      ))}
      {monthGrid(month).map((c) => {
        const mine = events.filter((e) => e.date === c.date)
        return (
          <button
            key={c.date}
            type="button"
            disabled={!c.inMonth}
            aria-pressed={selected === c.date}
            aria-label={
              mine.length
                ? `${dmy(c.date)} · ${k('cal.hasCount', { n: mine.length })}`
                : dmy(c.date)
            }
            onClick={() => onPick(c.day)}
            className={cn(
              'min-h-20 border-r border-b p-1 text-left align-top last:border-r-0 disabled:bg-muted/40 disabled:text-muted-foreground aria-pressed:bg-(--brand-soft)',
              c.date === today && 'ring-2 ring-primary ring-inset'
            )}
          >
            <span className="block text-xs tabular-nums">{c.day}</span>
            {mine.slice(0, 2).map((e) => (
              <span
                key={e.key}
                className={cn(
                  'mt-0.5 block truncate rounded border px-1 text-[11px]',
                  EVENT_TONE[e.tone]
                )}
              >
                {e.short}
              </span>
            ))}
            {mine.length > 2 && (
              <span className="text-[11px] text-muted-foreground">
                +{mine.length - 2}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Side list: the picked day's (or the whole month's) entries, each linking to its page. */
function DayList({
  title,
  events,
  onWholeMonth,
}: {
  title: string
  events: CalendarEvent[]
  onWholeMonth?: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.cal',
  })
  return (
    <aside className="rounded-lg border bg-card">
      <header className="flex items-center justify-between border-b p-3">
        <b className="text-sm">{title}</b>
        {onWholeMonth && (
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={onWholeMonth}
          >
            {k('wholeMonth')}
          </Button>
        )}
      </header>
      {events.length === 0 ? (
        <NoResults
          icon={CalendarRange}
          title={k('none')}
          text={k('noneHint')}
        />
      ) : (
        <ul className="m-0 list-none space-y-2 p-3">
          {events.map((e) => (
            <li key={e.key}>
              <EventLink e={e} />
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}

function EventLink({ e }: { e: CalendarEvent }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.cal',
  })
  const box = cn(
    'block rounded-md border px-2.5 py-1.5 text-sm',
    EVENT_TONE[e.tone]
  )
  const when = (
    <small className="block tabular-nums opacity-80">{dmy(e.date)}</small>
  )
  if (e.kind === 'period')
    return (
      <Link to="/periods/$periodId" params={{ periodId: e.id }} className={box}>
        <b>{e.label}</b>
        {when}
        <small className="block">
          {k('businesses', { n: e.covered })} ·{' '}
          {e.left ? k('stillOwing', { n: e.left }) : k('paidFull')}
        </small>
      </Link>
    )
  return (
    <Link
      to="/obligations/$obligationId"
      params={{ obligationId: e.id }}
      className={box}
    >
      <b>{e.label}</b>
      {when}
      <small className="block tabular-nums">{kip(e.balance ?? '0')}</small>
    </Link>
  )
}
