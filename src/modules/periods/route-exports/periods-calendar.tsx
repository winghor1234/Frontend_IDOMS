import { createFileRoute } from '@tanstack/react-router'

import { parseCalendarSearch } from '../model/types'
import { CalendarPage } from '../pages/calendar-page'

export const Route = createFileRoute('/_app/periods/calendar')({
  validateSearch: parseCalendarSearch,
  component: CalendarPage,
})
