import { createFileRoute } from '@tanstack/react-router'

import { parseWorkflowSearch } from '../model/workflow.types'
import { WorkflowPage } from '../pages/workflow-page'

export const Route = createFileRoute('/_app/approval-workflows/')({
  validateSearch: parseWorkflowSearch,
  component: WorkflowPage,
})
