import { createFileRoute } from '@tanstack/react-router'
import { UserEditPage } from '@/modules/platform/users/pages/user-edit-page'
import { carryListSearch } from '@/shared/table/list-return-search'

export const Route = createFileRoute('/_app/platform/users/$userId/edit')({
  search: { middlewares: [carryListSearch('/platform/users')] },
  // Identity parse for now — the single place P10–P13 flips to a strict int parse.
  params: {
    parse: ({ userId }) => ({ userId }),
    stringify: ({ userId }) => ({ userId: String(userId) }),
  },
  component: function UserEditRoute() {
    const { userId } = Route.useParams()
    return <UserEditPage userId={userId} />
  },
})
