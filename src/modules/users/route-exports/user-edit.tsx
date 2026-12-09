import { createFileRoute } from '@tanstack/react-router'
import { UserEditPage } from '../pages/user-form-page'

export const Route = createFileRoute('/_app/platform/users/$userId/edit')({
  component: UserEditPage,
})
