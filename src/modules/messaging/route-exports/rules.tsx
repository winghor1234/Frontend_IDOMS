import { createFileRoute } from '@tanstack/react-router'

import { RulesPage } from '../pages/rules-page'

export const Route = createFileRoute('/_app/messaging/settings/')({
  component: RulesPage,
})
