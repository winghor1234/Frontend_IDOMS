import { createFileRoute } from '@tanstack/react-router'

import { parseTasksSearch } from '../model/types'
import { TasksPage } from '../pages/tasks-page'

export const Route = createFileRoute('/_app/dashboard/tasks')({
  validateSearch: parseTasksSearch,
  component: TasksPage,
})
