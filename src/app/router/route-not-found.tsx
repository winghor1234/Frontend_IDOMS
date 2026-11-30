import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { Compass } from 'lucide-react'
import { ROUTES } from '@/core/constants/routes'
import { Button } from '@/shared/components/ui/button'

// Global fallback for genuinely-unknown URLs. Pathless-layout route ids
// (`/_app/...`, `/_guest/...`) are stripped and redirected in the root route's
// beforeLoad, so they never reach this component.
export function RouteNotFound() {
  const router = useRouter()
  const { pathname } = useLocation()

  return (
    <div className="motion-rise grid min-h-[100dvh] place-items-center px-6">
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground ring-1 ring-border/60">
          <Compass className="size-7" aria-hidden />
        </div>
        <h1 className="font-semibold text-lg tracking-tight">Page not found</h1>
        <p className="mt-1.5 max-w-sm text-pretty text-muted-foreground text-sm leading-relaxed">
          We couldn't find{' '}
          <span className="font-medium text-foreground">{pathname}</span>. It
          may have moved, or the link is incorrect.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="outline" onClick={() => router.history.back()}>
            Go back
          </Button>
          <Button asChild>
            <Link to={ROUTES.DASHBOARD}>Back to dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
