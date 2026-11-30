import { createFileRoute } from '@tanstack/react-router'
import { UserCreatePage } from '@/modules/platform/users/pages/user-create-page'
import { carryListSearch } from '@/shared/table/list-return-search'

export const Route = createFileRoute('/_app/platform/users/create')({
  search: { middlewares: [carryListSearch('/platform/users')] },
  component: UserCreatePage,
})
