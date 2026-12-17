import { createFileRoute } from '@tanstack/react-router'

import { parseJobSearch } from '../model/types'
import { ImportJobPage } from '../pages/import-job-page'

export const Route = createFileRoute('/_app/imports/$jobId')({
  validateSearch: parseJobSearch,
  component: ImportJobPage,
})
