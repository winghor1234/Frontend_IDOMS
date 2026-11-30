import { createFileRoute } from '@tanstack/react-router'
import { UsersExportPage } from '@/modules/platform/users/pages/UsersExportPage'
import { carryListSearch } from '@/shared/table/list-return-search'

export const Route = createFileRoute('/_app/platform/users/export')({
  search: { middlewares: [carryListSearch('/platform/users')] },
  component: UsersExportPage,
})
