import { createFileRoute } from '@tanstack/react-router'
import { UserCreatePage } from '../pages/user-form-page'

export const Route = createFileRoute('/_app/platform/users/create')({
  component: UserCreatePage,
})
