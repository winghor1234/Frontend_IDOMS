import { queryClient } from '@/app/providers/query-provider'

/**
 * Live refresh: the server sends `data.changed` after any write by anyone in the
 * organization. Every obligation-system screen refetches (all of them share data: one payment
 * moves an obligation, the overview, reports and the approval queue), plus the bell.
 * Returns true when the event was handled, so the caller shows no toast for it.
 */
export function handleLiveRefresh(event: { type: string }): boolean {
  if (event.type !== 'data.changed') return false
  void queryClient.invalidateQueries({
    predicate: (q) =>
      q.queryKey[1] === 'modules' || q.queryKey[0] === 'notifications',
  })
  return true
}
