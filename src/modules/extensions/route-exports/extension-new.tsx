import { createFileRoute } from '@tanstack/react-router'

import { parseExtensionNewSearch } from '../model/types'
import { ExtensionCreatePage } from '../pages/extension-create-page'

export const Route = createFileRoute('/_app/extensions/new')({
  validateSearch: parseExtensionNewSearch,
  component: ExtensionCreatePage,
})
