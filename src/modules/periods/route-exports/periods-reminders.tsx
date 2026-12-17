import { createFileRoute, redirect } from '@tanstack/react-router'

/** The reminder settings moved to ການແຈ້ງເຕືອນ ▸ ກຳນົດການ (/messaging/settings) (design `Ntf`); old links still land there. */
export const Route = createFileRoute('/_app/periods/reminders')({
  beforeLoad: () => {
    throw redirect({ to: '/messaging/settings' })
  },
})
