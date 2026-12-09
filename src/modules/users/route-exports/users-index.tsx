import { createFileRoute } from '@tanstack/react-router'
import { parseUserListSearch } from '../model/types'
import { UsersPage } from '../pages/users-page'

export const Route = createFileRoute('/_app/platform/users/')({
  validateSearch: parseUserListSearch,
  component: UsersPage,
})
