import { createFileRoute } from '@tanstack/react-router'
import { UserImportPage } from '@/modules/platform/users/pages/UserImportPage'
import { carryListSearch } from '@/shared/table/list-return-search'

export const Route = createFileRoute('/_app/platform/users/import')({
  search: { middlewares: [carryListSearch('/platform/users')] },
  component: UserImportPage,
})
