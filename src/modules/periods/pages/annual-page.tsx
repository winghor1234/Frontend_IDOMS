import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { CalendarDays, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Pills } from '@/modules/common/components/pills'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePeriodCalendar } from '../api/queries'
import { EVENT_TONE, EventLegend } from '../components/event-legend'
import { type CalendarEvent, calendarEvents } from '../model/period.rules'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const pad = (m: number) => String(m).padStart(2, '0')

/** ປະຕິທິນປະຈຳປີ (design `Per_Annual`): the periods falling due in each month of a year. */
export function AnnualPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const today = todayIso()
  const thisYear = Number(today.slice(0, 4))
  const { year = thisYear } = useSearch({ from: '/_app/periods/annual' })
  const navigate = useNavigate({ from: '/periods/annual' })
  const cal = usePeriodCalendar(`${year}-01-01`, `${year}-12-31`)
  const periods = cal.data
    ? calendarEvents({ periods: cal.data.periods, obligations: [] }, today)
    : []

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('cal.annualTitle', { year })}
        description={k('cal.annualSub')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/periods/calendar">
                <CalendarDays className="mr-2 size-4" />
                {k('cal.monthView')}
              </Link>
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 size-4" />
              {k('cal.print')}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pills
          label={k('form.year')}
          value={year}
          onChange={(y) => navigate({ search: { year: y }, replace: true })}
          options={[thisYear - 1, thisYear, thisYear + 1].map((y) => ({
            value: y,
            label: String(y),
          }))}
        />
        <EventLegend />
      </div>
      {cal.isLoading ? (
        <LoadingState />
      ) : (
        <div className="print-area grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {MONTHS.map((m) => (
            <MonthCard
              key={m}
              month={`${year}-${pad(m)}`}
              events={periods.filter(
                (e) =>
                  Number(e.date.slice(5, 7)) === m &&
                  e.date.startsWith(String(year))
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function MonthCard({
  month,
  events,
}: {
  month: string
  events: CalendarEvent[]
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  return (
    <section className="flex flex-col rounded-lg border bg-card p-3">
      <header className="mb-2 flex items-center justify-between">
        <b>{k(`month.${Number(month.slice(5))}`)}</b>
        <small className="text-muted-foreground">
          {events.length ? k('cal.dues', { n: events.length }) : k('cal.noDue')}
        </small>
      </header>
      <ul className="m-0 flex-1 list-none space-y-1.5 p-0">
        {events.map((e) => (
          <li key={e.key}>
            <Link
              to="/periods/$periodId"
              params={{ periodId: e.id }}
              className={cn(
                'block rounded-md border px-2 py-1 text-xs',
                EVENT_TONE[e.tone]
              )}
            >
              <b className="tabular-nums">{dmy(e.date)}</b> · {e.label}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/periods/calendar"
        search={{ month }}
        className="mt-2 text-primary text-xs print:hidden"
      >
        {k('cal.openMonth')} →
      </Link>
    </section>
  )
}
