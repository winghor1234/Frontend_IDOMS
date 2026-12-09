import { createFileRoute } from '@tanstack/react-router'
import { parseUserDetailSearch } from '../model/types'
import { UserDetailPage } from '../pages/user-detail-page'

export const Route = createFileRoute('/_app/platform/users/$userId/')({
  validateSearch: parseUserDetailSearch,
  component: UserDetailPage,
})
