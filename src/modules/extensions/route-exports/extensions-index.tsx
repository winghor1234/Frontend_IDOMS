import { createFileRoute } from '@tanstack/react-router'

import { parseExtensionListSearch } from '../model/types'
import { ExtensionsPage } from '../pages/extensions-page'

export const Route = createFileRoute('/_app/extensions/')({
  validateSearch: parseExtensionListSearch,
  component: ExtensionsPage,
})
