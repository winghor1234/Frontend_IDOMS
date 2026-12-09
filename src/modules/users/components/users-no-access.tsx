import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

/** Design `Usr` no-access card: only the administrator manages accounts; your own profile is open. */
export function UsersNoAccess() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.noAccess',
  })
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border bg-card px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-muted">
        <Lock aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <h2 className="m-0 font-bold text-lg">{k('title')}</h2>
      <p className="m-0 max-w-md text-muted-foreground text-sm">{k('text')}</p>
      <div className="mt-2 flex gap-2">
        <Button asChild>
          <Link to="/platform/me">{k('mine')}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard">{k('home')}</Link>
        </Button>
      </div>
    </div>
  )
}
