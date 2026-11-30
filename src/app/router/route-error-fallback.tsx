import { type ErrorComponentProps, useRouter } from '@tanstack/react-router'
import { ErrorState } from '@/shared/components/states/error-state'
import { toErrorMessage } from '@/shared/lib/http/error'

// `JSON.stringify(error)` used to leak raw wire shapes (`{"detail":"...","code":"..."}`)
// straight to the user on a route-load failure — route through the same
// ApiError-aware message extraction every other error surface uses, and only fall
// back to a generic sentence when that yields nothing (e.g. an Error with no message).
function toMessage(error: unknown): string {
  if (!error) return 'Something went wrong'
  const message = toErrorMessage(error)
  return message.trim() ? message : 'Something went wrong'
}

export function RouteErrorFallback({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <ErrorState
      message={toMessage(error)}
      onRetry={() => router.invalidate()}
    />
  )
}
