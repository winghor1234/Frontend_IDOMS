import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

/** Design `Rol` no-access card: only the system administrator manages roles. */
export function RolesNoAccess() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.noAccess',
  })
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border bg-card px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-muted">
        <Lock aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <h2 className="m-0 font-bold text-lg">{k('title')}</h2>
      <p className="m-0 max-w-md text-muted-foreground text-sm">{k('text')}</p>
      <Button asChild className="mt-2">
        <Link to="/dashboard">{k('home')}</Link>
      </Button>
    </div>
  )
}
